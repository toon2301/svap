"""Testy pre UserQuerySet.update() – bezpečnostná poistka pri hromadnej (de)aktivácii (nález 349).

QuerySet.update() na rozdiel od save() nevyvolá post_save signál – bez tejto
poistky by auth cache aj refresh tokeny deaktivovaného účtu ostali platné až
do vypršania TTL a aktívne WS spojenia by sa neodpojili, keby niekto v
budúcnosti použil hromadný update namiesto anonymize_user (ktorý ide cez
save() a rieši si to sám).
"""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import models, transaction
from django.db.models import F, Value

User = get_user_model()


def _make_user(**kwargs):
    """Vytvorí testovacieho User-a s rozumnými predvolenými hodnotami."""
    defaults = dict(
        username="queryset1",
        email="queryset1@example.com",
        password="StrongPass123",
    )
    defaults.update(kwargs)
    return User.objects.create_user(**defaults)


@pytest.mark.django_db
class TestUserQuerySetUpdate:
    """Testy bezpečnostnej poistky UserQuerySet.update() pri is_active (nález 349)."""

    def test_non_is_active_update_skips_side_effects(self):
        """ensure_slug() a podobné interné update() volania bez is_active
        nesmú spúšťať blacklist ani plánovanie cache/WS (žiadna réžia navyše)."""
        user = _make_user()

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            User.objects.filter(pk=user.pk).update(slug="ine-ako-bolo")

        mock_bl.assert_not_called()
        mock_sched.assert_not_called()

    def test_deactivation_blacklists_and_schedules_cache_and_disconnect(self):
        """update(is_active=False) musí zablacklistovať tokeny a naplánovať
        cache invalidáciu aj odpojenie WS pre dotknutého používateľa."""
        user = _make_user()

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            rows = User.objects.filter(pk=user.pk).update(is_active=False)

        assert rows == 1
        mock_bl.assert_called_once_with(user.pk)
        mock_sched.assert_called_once_with(user.pk, disconnect=True)

    def test_reactivation_schedules_cache_without_disconnect_and_does_not_blacklist(
        self,
    ):
        """update(is_active=True) smie naplánovať iba cache invalidáciu –
        bez blacklistu tokenov a bez núteného odpojenia WS."""
        user = _make_user(is_active=False)

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            User.objects.filter(pk=user.pk).update(is_active=True)

        mock_bl.assert_not_called()
        mock_sched.assert_called_once_with(user.pk, disconnect=False)

    def test_is_active_combined_with_other_field_still_triggers_side_effects(self):
        """Hraničný vstup (R103 bod 5): is_active spolu s iným poľom v tom
        istom update() musí stále spustiť poistku aj zapísať obe polia."""
        user = _make_user()

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            User.objects.filter(pk=user.pk).update(is_active=False, bio="nahoda")

        mock_bl.assert_called_once_with(user.pk)
        mock_sched.assert_called_once_with(user.pk, disconnect=True)
        user.refresh_from_db()
        assert user.is_active is False
        assert user.bio == "nahoda"

    def test_bulk_update_covers_every_matched_pk(self):
        """Hromadný update() viacerých PK naraz musí spustiť poistku pre
        KAŽDÉ zasiahnuté PK, nie len pre prvé/posledné."""
        u1 = _make_user(username="bulk1", email="bulk1@example.com")
        u2 = _make_user(username="bulk2", email="bulk2@example.com")

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            rows = User.objects.filter(pk__in=[u1.pk, u2.pk]).update(is_active=False)

        assert rows == 2
        assert {c.args[0] for c in mock_bl.call_args_list} == {u1.pk, u2.pk}
        assert {c.args[0] for c in mock_sched.call_args_list} == {u1.pk, u2.pk}
        assert all(
            c.kwargs.get("disconnect") is True for c in mock_sched.call_args_list
        )

    def test_empty_queryset_is_noop(self):
        """Prázdny queryset (žiadny zhodný riadok) nesmie spustiť poistku."""
        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            rows = User.objects.filter(pk=0).update(is_active=False)

        assert rows == 0
        mock_bl.assert_not_called()
        mock_sched.assert_not_called()

    def test_deactivation_registers_oncommit_cache_invalidation_and_disconnect(
        self, django_capture_on_commit_callbacks
    ):
        """Reálne (nemockované) schedule_deactivation_side_effects – cache aj WS
        odpojenie bežia až po commite, nie priamo (rovnaký dôvod ako nález 453)."""
        user = _make_user()

        with (
            patch(
                "accounts.authentication_helpers.invalidate_user_auth_cache"
            ) as mock_invalidate,
            patch("accounts.realtime.force_disconnect_user") as mock_disconnect,
        ):
            with django_capture_on_commit_callbacks(execute=True):
                User.objects.filter(pk=user.pk).update(is_active=False)
                # Callbacky sú v tomto bode len ZAREGISTROVANÉ, nie spustené –
                # vykonajú sa až pri ukončení bloku (CodeRabbit, PR #378, 3. kolo).
                mock_invalidate.assert_not_called()
                mock_disconnect.assert_not_called()
            mock_invalidate.assert_called_once_with(user.pk)
            mock_disconnect.assert_called_once_with(user.pk)

    def test_reactivation_does_not_register_disconnect(
        self, django_capture_on_commit_callbacks
    ):
        """R93 – reaktivácia musí zneplatniť cache (nová DB hodnota má byť
        viditeľná hneď), ale nesmie nikoho nútene odpojiť."""
        user = _make_user(is_active=False)

        with (
            patch(
                "accounts.authentication_helpers.invalidate_user_auth_cache"
            ) as mock_invalidate,
            patch("accounts.realtime.force_disconnect_user") as mock_disconnect,
        ):
            with django_capture_on_commit_callbacks(execute=True):
                User.objects.filter(pk=user.pk).update(is_active=True)
            mock_invalidate.assert_called_once_with(user.pk)
            mock_disconnect.assert_not_called()

    def test_rollback_discards_cache_and_disconnect_hooks(self):
        """Zlyhanie inej operácie v tej istej transakcii PO update(is_active=False)
        zruší aj jeho on_commit hooky (rollback) – k invalidácii cache ani k
        odpojeniu WS vôbec nedôjde (rovnaký mechanizmus ako nález 453)."""
        user = _make_user()

        with (
            patch(
                "accounts.authentication_helpers.invalidate_user_auth_cache"
            ) as mock_invalidate,
            patch("accounts.realtime.force_disconnect_user") as mock_disconnect,
        ):
            with pytest.raises(RuntimeError):
                with transaction.atomic():
                    User.objects.filter(pk=user.pk).update(is_active=False)
                    raise RuntimeError("boom")

        mock_invalidate.assert_not_called()
        mock_disconnect.assert_not_called()

    def test_bulk_update_with_mixed_states_dispatches_per_actual_row_state(self):
        """CodeRabbit/Codex (PR #378): bulk_update() odovzdá update() výraz
        Case/When, nie doslovný bool – kwargs.get("is_active") is False by
        preto neodhalilo ani jednu z dvoch riadkov. Poistka musí po zápise
        reagovať na SKUTOČNÝ výsledný stav KAŽDÉHO riadku zvlášť."""
        u1 = _make_user(username="caseA", email="casea@example.com")
        u2 = _make_user(username="caseB", email="caseb@example.com", is_active=False)
        u1.is_active = False
        u2.is_active = True

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            User.objects.bulk_update([u1, u2], ["is_active"])

        mock_bl.assert_called_once_with(u1.pk)
        calls_by_pk = {
            c.args[0]: c.kwargs.get("disconnect") for c in mock_sched.call_args_list
        }
        assert calls_by_pk == {u1.pk: True, u2.pk: False}

    def test_filter_on_is_active_itself_still_dispatches_side_effects(self):
        """Codex (PR #378, 2. kolo): ``filter(is_active=True).update(is_active=False)``
        malo po zápise čítať cez `self`/`locked`, teda znova aj s podmienkou
        ``is_active=True`` – tá už po zápise nesedí so žiadnym riadkom a poistka
        by sa nespustila vôbec. Spätné čítanie musí ísť len cez pk__in."""
        active = _make_user(username="bolAktivny", email="bola@example.com")
        inactive = _make_user(
            username="bolNeaktivny", email="bolne@example.com", is_active=False
        )

        with (
            patch("accounts.models.user.blacklist_user_tokens") as mock_bl,
            patch(
                "accounts.models.user.schedule_deactivation_side_effects"
            ) as mock_sched,
        ):
            rows = User.objects.filter(is_active=True).update(is_active=False)

        assert rows == 1
        mock_bl.assert_called_once_with(active.pk)
        mock_sched.assert_called_once_with(active.pk, disconnect=True)
        active.refresh_from_db()
        inactive.refresh_from_db()
        assert active.is_active is False
        assert inactive.is_active is False

    def test_update_clears_result_cache_on_self(self):
        """CodeRabbit (PR #378, 2. kolo): zápis teraz beží cez samostatný
        queryset (`affected`), nie `self` – základné `QuerySet.update()` na
        konci čistí `_result_cache` na `self`, toto musí robiť to isté, inak
        by už vyhodnotený (zacachovaný) `self` vrátil zastaranú hodnotu."""
        user = _make_user()
        qs = User.objects.filter(pk=user.pk)
        list(qs)

        with (
            patch("accounts.models.user.blacklist_user_tokens"),
            patch("accounts.models.user.schedule_deactivation_side_effects"),
        ):
            qs.update(is_active=False)

        assert qs._result_cache is None
        assert list(qs)[0].is_active is False

    def test_update_with_alias_on_self_resolves_in_kwargs(self):
        """CodeRabbit (PR #378, 3. kolo): `affected` je nový queryset – bez
        prenesenia aliasov zo `self.alias(...)` by `F("alias")` v kwargs
        zlyhal na FieldError, lebo `affected` o aliase nevie."""
        _make_user()
        qs = User.objects.all().alias(
            target_active=Value(False, output_field=models.BooleanField())
        )

        with (
            patch("accounts.models.user.blacklist_user_tokens"),
            patch("accounts.models.user.schedule_deactivation_side_effects"),
        ):
            rows = qs.update(is_active=F("target_active"))

        assert rows == 1
        assert User.objects.get().is_active is False

    def test_update_with_values_annotation_named_like_field_does_not_raise(self):
        """CodeRabbit (PR #378, 4. kolo): anotácia pomenovaná ako reálne pole
        (napr. `is_active`) je platná na querysete zúženom cez `values()` –
        bezpodmienečný prenos cez `affected.alias(**self.query.annotations)`
        (bez `values()`) by na ňu vyhodil ValueError "conflicts with a field
        on the model", hoci kwargs túto anotáciu vôbec nepoužíva."""
        _make_user()
        qs = User.objects.values("pk").annotate(
            is_active=Value(True, output_field=models.BooleanField())
        )

        with (
            patch("accounts.models.user.blacklist_user_tokens"),
            patch("accounts.models.user.schedule_deactivation_side_effects"),
        ):
            rows = qs.update(is_active=False)

        assert rows == 1
        assert User.objects.get().is_active is False

    def test_update_on_sliced_queryset_raises_typeerror(self):
        """CodeRabbit (PR #378, 4. kolo): `affected` sa stavia nanovo z PK,
        nie cez `super().update()` na `self` – Djangova vlastná kontrola
        orezaného querysetu (na začiatku `QuerySet.update()`) by sa tak
        nikdy nespustila a orezaný queryset by sa potichu zapísal."""
        _make_user()

        with pytest.raises(TypeError):
            User.objects.all()[:1].update(is_active=False)

    def test_create_user_and_create_superuser_still_work(self):
        """UserManager.from_queryset(UserQuerySet) nesmie stratiť metódy UserManager."""
        user = User.objects.create_user(
            username="plainuser",
            email="plainuser@example.com",
            password="StrongPass123",
        )
        assert user.is_active is True
        assert user.is_staff is False

        admin = User.objects.create_superuser(
            username="adminuser",
            email="adminuser@example.com",
            password="StrongPass123",
        )
        assert admin.is_staff is True
        assert admin.is_superuser is True
