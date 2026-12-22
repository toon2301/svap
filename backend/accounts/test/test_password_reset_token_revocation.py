"""Obnova hesla cez e-mail zneplatní refresh tokeny účtu (nález 457).

`password_reset_confirm_view` po úspešnej zmene hesla zneplatní všetky živé refresh
tokeny používateľa, takže zariadenie s ukradnutým alebo cudzím prihlásením sa po
zmene hesla nedokáže obnovovať ďalej. Zneplatnenie je best-effort: jeho výpadok
obnovu hesla neblokuje, lebo heslo je v tom okamihu už zmenené a odkaz spotrebovaný.

Prístupový (access) token ostáva platný do vypršania (najviac 15 minút) a otvorené
spojenie WebSocket je mimo tejto záruky (nálezy 454 až 456), preto to tu netestujeme.
"""

import logging
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.db import DatabaseError
from django.db.models.query import QuerySet
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)

User = get_user_model()

PASSWORD = "StrongPass123"
NEW_PASSWORD = "NewStrong123"
HELPER_LOGGER = "accounts.authentication_helpers"


@pytest.fixture(autouse=True)
def isolated_cache(db):
    """Stav prihlásenia a limitov nesmie pretekať medzi scenármi."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def account(db):
    """Overený účet, ktorému sa v testoch obnovuje heslo."""
    return User.objects.create_user(
        username="reset-revocation",
        email="reset-revocation@example.com",
        password=PASSWORD,
        is_verified=True,
    )


@pytest.fixture
def other_account(db):
    """Cudzí účet: obnova hesla účtu `account` sa jeho prihlásení nesmie dotknúť."""
    return User.objects.create_user(
        username="reset-bystander",
        email="reset-bystander@example.com",
        password=PASSWORD,
        is_verified=True,
    )


def _device(email, password=PASSWORD):
    """Nové zariadenie s vlastnými cookies, prihlásené cez verejné API."""
    client = APIClient()
    response = client.post(
        reverse("accounts:login"),
        {"email": email, "password": password},
        format="json",
    )
    assert response.status_code == 200
    return client


def _refresh(device):
    """Obnovenie prihlásenia z refresh cookie zariadenia (cookie sa pri úspechu otočí)."""
    return device.post(reverse("token_refresh"), {}, format="json")


def _reset_url(account):
    """Adresa odkazu na obnovu hesla s platným tokenom, ako ju používateľ dostane e-mailom."""
    return reverse(
        "accounts:password_reset_confirm",
        kwargs={
            "uidb64": urlsafe_base64_encode(force_bytes(account.pk)),
            "token": default_token_generator.make_token(account),
        },
    )


def _confirm(url, password=NEW_PASSWORD):
    """Potvrdenie obnovy hesla z odkazu (bez prihlásenia, ako v e-maile)."""
    return APIClient().post(url, {"password": password}, format="json")


def _blacklisted_count(account):
    """Počet zneplatnených refresh tokenov účtu."""
    return BlacklistedToken.objects.filter(token__user=account).count()


def test_reset_blocks_every_captured_refresh_cookie(account):
    """Po obnove hesla sa už žiadne zariadenie s doterajším refresh cookie neobnoví."""
    never_refreshed = _device(account.email)
    rotated_once = _device(account.email)
    assert _refresh(rotated_once).status_code == 200  # kontrola pred obnovou hesla

    assert _confirm(_reset_url(account)).status_code == 200

    for device in (never_refreshed, rotated_once):
        response = _refresh(device)
        assert response.status_code == 401
        assert response.data["detail"] == "Invalid authentication credentials"


def test_reset_blacklists_exactly_the_live_tokens_of_the_account(account):
    """Zneplatnia sa práve živé tokeny účtu: po rotácii jeden na zariadenie."""
    _device(account.email)
    rotated = _device(account.email)
    assert _refresh(rotated).status_code == 200
    live_before = OutstandingToken.objects.filter(
        user=account, blacklistedtoken__isnull=True
    ).count()
    assert live_before == 2

    assert _confirm(_reset_url(account)).status_code == 200

    assert not OutstandingToken.objects.filter(
        user=account, blacklistedtoken__isnull=True
    ).exists()


def test_new_login_works_right_after_the_reset(account):
    """Prihlásenie novým heslom hneď po obnove funguje a jeho tokeny sa nezneplatnia."""
    _device(account.email)
    assert _confirm(_reset_url(account)).status_code == 200

    fresh = _device(account.email, NEW_PASSWORD)

    assert fresh.get(reverse("accounts:me")).status_code == 200
    assert _refresh(fresh).status_code == 200
    assert _refresh(fresh).status_code == 200  # aj rotovaný token ďalej funguje


def test_old_password_stops_working_after_the_reset(account):
    """Staré heslo po obnove nefunguje (kontrola, že sa heslo naozaj zmenilo)."""
    assert _confirm(_reset_url(account)).status_code == 200

    response = APIClient().post(
        reverse("accounts:login"),
        {"email": account.email, "password": PASSWORD},
        format="json",
    )

    assert response.status_code != 200
    account.refresh_from_db()
    assert account.check_password(NEW_PASSWORD)


def test_other_accounts_keep_their_sessions(account, other_account):
    """Tokeny iného používateľa sa pri obnove cudzieho hesla nedotknú."""
    _device(account.email)
    bystander = _device(other_account.email)
    assert _blacklisted_count(other_account) == 0

    assert _confirm(_reset_url(account)).status_code == 200

    assert _blacklisted_count(account) == 1
    assert _blacklisted_count(other_account) == 0
    assert _refresh(bystander).status_code == 200


def test_blacklist_outage_does_not_block_the_reset(account, caplog):
    """Výpadok zneplatnenia obnovu hesla nezablokuje: heslo sa zmení a zachytí sa varovanie."""
    _device(account.email)
    url = _reset_url(account)

    with caplog.at_level(logging.WARNING, logger=HELPER_LOGGER):
        with patch.object(
            QuerySet, "_batched_insert", side_effect=DatabaseError("simulovaný výpadok")
        ):
            response = _confirm(url)

    assert response.status_code == 200
    account.refresh_from_db()
    assert account.check_password(NEW_PASSWORD)
    assert "Token blacklist failed" in caplog.text


def test_weak_password_changes_nothing_and_keeps_sessions(account):
    """Odmietnuté slabé heslo nezneplatní tokeny ani nezmení heslo."""
    device = _device(account.email)

    response = _confirm(_reset_url(account), password="123")

    assert response.status_code == 400
    assert _blacklisted_count(account) == 0
    account.refresh_from_db()
    assert account.check_password(PASSWORD)
    assert _refresh(device).status_code == 200


def test_invalid_link_changes_nothing_and_keeps_sessions(account):
    """Neplatný odkaz nezneplatní tokeny."""
    device = _device(account.email)
    url = reverse(
        "accounts:password_reset_confirm",
        kwargs={
            "uidb64": urlsafe_base64_encode(force_bytes(account.pk)),
            "token": "neplatny-token",
        },
    )

    response = _confirm(url)

    assert response.status_code == 400
    assert _blacklisted_count(account) == 0
    assert _refresh(device).status_code == 200


def test_inactive_account_reset_blacklists_nothing(account):
    """Odkaz vydaný pred deaktiváciou účtu nič nezneplatní (účet je neaktívny)."""
    _device(account.email)
    url = _reset_url(account)
    account.is_active = False
    account.save(update_fields=["is_active"])
    before = _blacklisted_count(account)

    response = _confirm(url)

    assert response.status_code == 400
    assert _blacklisted_count(account) == before


def test_second_confirmation_with_same_link_keeps_new_tokens(account):
    """Neskoré druhé potvrdenie rovnakého odkazu zlyhá a nezneplatní nové prihlásenie."""
    url = _reset_url(account)
    assert _confirm(url).status_code == 200
    fresh = _device(account.email, NEW_PASSWORD)

    second = _confirm(url, password="AnotherStrong123")

    assert second.status_code == 400
    assert _refresh(fresh).status_code == 200


def test_account_without_tokens_is_reset_without_error(account):
    """Účet, ktorý sa nikdy neprihlásil, má obnovu hesla bez chyby a bez zápisu do blacklistu."""
    assert not OutstandingToken.objects.filter(user=account).exists()

    assert _confirm(_reset_url(account)).status_code == 200

    assert not BlacklistedToken.objects.exists()


def test_failed_password_save_returns_500_and_keeps_sessions(account):
    """Ak sa heslo nepodarí uložiť, odpoveď je 500 a tokeny ostávajú platné (nič sa nezmenilo)."""
    device = _device(account.email)
    url = _reset_url(account)

    with patch.object(User, "save", side_effect=DatabaseError("simulovaný výpadok")):
        response = _confirm(url)

    assert response.status_code == 500
    assert response.json()["error_code"] == "reset_password_failed"
    assert _blacklisted_count(account) == 0
    assert _refresh(device).status_code == 200
