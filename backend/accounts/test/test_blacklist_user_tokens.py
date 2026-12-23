"""Testy pomocníka `blacklist_user_tokens` (nález 457, opravy po nezávislej kontrole R136).

Pomocník zneplatňuje refresh tokeny pri anonymizácii účtu, hromadnej deaktivácii
(`UserQuerySet.update()`, nález 349) a po obnove hesla cez e-mail (nález 457).
Overuje sa, že zapisuje len živé a ešte nezneplatnené tokeny jednou dávkou, že cena
nezávisí od počtu starých záznamov, že znesie súbežné zneplatnenie toho istého
tokenu a že zlyhanie zápisu v okolitej transakcii (anonymizácia, hromadný update)
túto transakciu nepoškodí.
"""

import logging
import uuid
from datetime import timedelta
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import DatabaseError, connection, transaction
from django.db.models.query import QuerySet
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)

from accounts.account_deletion import anonymize_user
from accounts.authentication_helpers import blacklist_user_tokens

User = get_user_model()

LOGGER = "accounts.authentication_helpers"
LIVE = timedelta(days=3)
EXPIRED = timedelta(seconds=-1)


@pytest.fixture
def user(db):
    """Hlavný overený používateľ, ktorého tokeny sa v testoch zneplatňujú."""
    return User.objects.create_user(
        username="blacklist-user",
        email="blacklist-user@example.com",
        password="StrongPass123",
        is_verified=True,
    )


@pytest.fixture
def other(db):
    """Cudzí používateľ: zneplatnenie tokenov účtu `user` sa ho nesmie dotknúť."""
    return User.objects.create_user(
        username="blacklist-other",
        email="blacklist-other@example.com",
        password="StrongPass123",
        is_verified=True,
    )


def _outstanding_rows(owner, count, expires_in):
    """Neuložené záznamy outstanding tokenov so syntetickými hodnotami."""
    now = timezone.now()
    return [
        OutstandingToken(
            user=owner,
            jti=uuid.uuid4().hex,
            token=f"syntetický-token-{uuid.uuid4().hex}",
            created_at=now - timedelta(days=1),
            expires_at=now + expires_in,
        )
        for _ in range(count)
    ]


def _outstanding(owner, expires_in=LIVE, blacklisted=False):
    """Jeden uložený outstanding token (voliteľne už zneplatnený)."""
    token = OutstandingToken.objects.create(
        **{
            field: getattr(_outstanding_rows(owner, 1, expires_in)[0], field)
            for field in ("user", "jti", "token", "created_at", "expires_at")
        }
    )
    if blacklisted:
        BlacklistedToken.objects.create(token=token)
    return token


def _blacklisted_ids():
    """Id outstanding tokenov, ktoré už majú záznam v blackliste."""
    return set(BlacklistedToken.objects.values_list("token_id", flat=True))


def _record_batches():
    """Zachytáva, ktoré tokeny sa posielajú do hromadného zápisu do blacklistu."""
    batches = []
    original = QuerySet.bulk_create

    def spy(self, objs, *args, **kwargs):
        """Zapíše tokeny idúce do blacklistu a hromadný zápis nechá prebehnúť bezo zmeny."""
        if self.model is BlacklistedToken:
            batches.append([obj.token_id for obj in objs])
        return original(self, objs, *args, **kwargs)

    return batches, patch.object(QuerySet, "bulk_create", spy)


def test_blacklists_every_live_token_of_the_user(user):
    """Všetky živé tokeny používateľa dostanú záznam v blackliste."""
    first, second = _outstanding(user), _outstanding(user)

    blacklist_user_tokens(user.pk)

    assert _blacklisted_ids() == {first.pk, second.pk}


def test_batch_contains_only_live_unblacklisted_tokens_of_the_user(user, other):
    """Do dávky sa nedostane vypršaný, už zneplatnený ani cudzí token."""
    live = [_outstanding(user), _outstanding(user)]
    _outstanding(user, EXPIRED)
    already = _outstanding(user, blacklisted=True)
    _outstanding(other)
    blacklisted_at = BlacklistedToken.objects.get(token=already).blacklisted_at
    batches, spy = _record_batches()

    with spy:
        blacklist_user_tokens(user.pk)

    assert [sorted(batch) for batch in batches] == [sorted(token.pk for token in live)]
    assert _blacklisted_ids() == {live[0].pk, live[1].pk, already.pk}
    assert BlacklistedToken.objects.get(token=already).blacklisted_at == blacklisted_at


def test_second_call_changes_nothing(user):
    """Opakované volanie je bezpečné: nič nepridá a nezlyhá."""
    _outstanding(user)
    blacklist_user_tokens(user.pk)
    before = _blacklisted_ids()

    blacklist_user_tokens(user.pk)

    assert _blacklisted_ids() == before


@pytest.mark.parametrize("missing_id", [None, 0])
def test_missing_user_id_does_nothing_and_asks_no_query(
    db, missing_id, django_assert_num_queries
):
    """Bez ID používateľa pomocník nepíše ani nečíta."""
    with django_assert_num_queries(0):
        blacklist_user_tokens(missing_id)


def test_user_without_tokens_writes_nothing(user):
    """Používateľ bez tokenov: žiadny zápis, žiadna chyba."""
    with CaptureQueriesContext(connection) as queries:
        blacklist_user_tokens(user.pk)

    assert not BlacklistedToken.objects.exists()
    assert not any(
        q["sql"].lstrip().upper().startswith("INSERT") for q in queries.captured_queries
    )


def test_cost_does_not_depend_on_the_number_of_tokens(user, other):
    """Počet dotazov je rovnaký pre 10 aj 300 tokenov (predtým 4 dotazy na každý)."""
    OutstandingToken.objects.bulk_create(_outstanding_rows(user, 10, LIVE))
    OutstandingToken.objects.bulk_create(_outstanding_rows(other, 300, LIVE))

    with CaptureQueriesContext(connection) as small:
        blacklist_user_tokens(user.pk)
    with CaptureQueriesContext(connection) as large:
        blacklist_user_tokens(other.pk)

    assert len(small.captured_queries) == len(large.captured_queries)
    assert len(large.captured_queries) <= 6
    assert BlacklistedToken.objects.filter(token__user=other).count() == 300


def test_old_tokens_do_not_slow_the_call_down(user):
    """Tisíce vypršaných a zneplatnených záznamov nezvyšujú počet dotazov."""
    OutstandingToken.objects.bulk_create(_outstanding_rows(user, 200, EXPIRED))
    expired_rows = _outstanding_rows(user, 200, LIVE)
    OutstandingToken.objects.bulk_create(expired_rows)
    BlacklistedToken.objects.bulk_create(
        [
            BlacklistedToken(token=row)
            for row in OutstandingToken.objects.filter(
                user=user, expires_at__gt=timezone.now()
            )
        ]
    )
    live = _outstanding(user)

    with CaptureQueriesContext(connection) as queries:
        blacklist_user_tokens(user.pk)

    assert len(queries.captured_queries) <= 6
    assert live.pk in _blacklisted_ids()


def test_token_blacklisted_concurrently_does_not_break_the_batch(user, caplog):
    """Súbežná rotácia či odhlásenie zneplatní token medzi čítaním a zápisom: dávka prejde."""
    first, second = _outstanding(user), _outstanding(user)
    original = QuerySet.bulk_create

    def with_concurrent_blacklisting(self, objs, *args, **kwargs):
        """Pred zápisom zneplatní prvý token inou cestou, ako súbežná rotácia či odhlásenie."""
        if self.model is BlacklistedToken:
            BlacklistedToken.objects.get_or_create(token_id=objs[0].token_id)
        return original(self, objs, *args, **kwargs)

    with caplog.at_level(logging.WARNING, logger=LOGGER):
        with patch.object(QuerySet, "bulk_create", with_concurrent_blacklisting):
            blacklist_user_tokens(user.pk)

    assert _blacklisted_ids() == {first.pk, second.pk}
    assert "Token blacklist failed" not in caplog.text


def test_write_failure_inside_outer_transaction_keeps_it_usable(user, caplog):
    """Zlyhanie zápisu sa vráti späť len v pomocníkovi, okolitá transakcia ostane použiteľná."""
    _outstanding(user)

    with caplog.at_level(logging.WARNING, logger=LOGGER):
        with transaction.atomic():
            user.first_name = "Zmenené"
            user.save(update_fields=["first_name"])
            with patch.object(
                QuerySet,
                "_batched_insert",
                side_effect=DatabaseError("simulovaný výpadok"),
            ):
                blacklist_user_tokens(user.pk)

            assert connection.needs_rollback is False
            assert User.objects.filter(pk=user.pk, first_name="Zmenené").exists()

    user.refresh_from_db()
    assert user.first_name == "Zmenené"
    assert not BlacklistedToken.objects.exists()
    assert "Token blacklist failed" in caplog.text


def test_failed_read_is_logged_and_swallowed(user, caplog):
    """Zlyhanie čítania tokenov sa zaloguje a výnimka sa neprepustí (best-effort)."""
    with caplog.at_level(logging.WARNING, logger=LOGGER):
        with patch.object(
            QuerySet, "values_list", side_effect=DatabaseError("simulovaný výpadok")
        ):
            blacklist_user_tokens(user.pk)

    assert "Token blacklist failed" in caplog.text


def test_bulk_deactivation_blacklists_live_tokens_with_real_helper(user):
    """Hromadná deaktivácia cez `update()` zneplatní živé tokeny skutočným pomocníkom."""
    live, expired = _outstanding(user), _outstanding(user, EXPIRED)

    User.objects.filter(pk=user.pk).update(is_active=False)

    assert _blacklisted_ids() == {live.pk}
    assert not BlacklistedToken.objects.filter(token=expired).exists()


def test_anonymization_with_expired_and_live_tokens_succeeds(user):
    """Anonymizácia s vypršaným aj živým tokenom prejde a zneplatní len živý."""
    live, expired = _outstanding(user), _outstanding(user, EXPIRED)

    anonymize_user(user)

    user.refresh_from_db()
    assert user.is_active is False
    assert _blacklisted_ids() == {live.pk}
    assert not BlacklistedToken.objects.filter(token=expired).exists()
