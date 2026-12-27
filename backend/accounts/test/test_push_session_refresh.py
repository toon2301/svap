"""
Obnova prihlásenia presunie odbery push svojej relácie na nový refresh token (nálezy 463 a 485).

Bez toho by po prvej obnove ukazovali na zneplatnený token a doručovanie by ich vynechalo. Zároveň posunie limit
neaktivity. Chyba pri odberoch obnovu nezhodí a ukončenú reláciu neoživí.
"""

from datetime import timedelta
from unittest.mock import patch

from django.db import OperationalError
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import WebPushSubscription
from accounts.refresh_sessions import end_session
from accounts.services.webpush_subscriptions import refresh_web_push_session

from .test_push_session import PUSH_SETTINGS, _DvaUctyMixin, _prihlaseny, _registruj


def _claims(client):
    """Obsah refresh cookie klienta."""
    return RefreshToken(client.cookies["refresh_token"].value, verify=False).payload


def _obnov(client):
    """Obnova prihlásenia, ako ju posiela frontend (cookies sa v klientovi vymenia)."""
    return client.post(reverse("token_refresh"), {}, format="json")


def _zostar(dni):
    """Posunie väzbu všetkých odberov o `dni` do minulosti (ako keby sa appka tak dlho neotvorila)."""
    kedy = timezone.now() - timedelta(days=dni)
    WebPushSubscription.objects.update(last_seen_at=kedy, session_bound_at=kedy)
    return kedy


@override_settings(**PUSH_SETTINGS)
class ObnovaPresunieOdberyRelacieTests(_DvaUctyMixin, APITestCase):
    """Po obnove tokenu patrí odber relácie novému tokenu a limit neaktivity sa posunie."""

    def setUp(self):
        """Dve relácie jedného účtu, každá na svojom zariadení."""
        super().setUp()
        self.telefon = _prihlaseny(self.peter)
        self.pocitac = _prihlaseny(self.peter)
        _registruj(self.telefon, self.peter, "telefon")
        _registruj(self.pocitac, self.peter, "pocitac")

    def _odber(self, zariadenie):
        """Odber daného zariadenia."""
        return next(
            odber
            for odber in WebPushSubscription.objects.all()
            if odber.endpoint.endswith(zariadenie)
        )

    def test_po_dvoch_obnovach_ukazuje_odber_na_posledny_token(self):
        """Väzba nasleduje každú rotáciu a posunie `last_seen_at`."""
        stary_cas = _zostar(29)

        self.assertEqual(_obnov(self.telefon).status_code, 200)
        self.assertEqual(_obnov(self.telefon).status_code, 200)

        odber = self._odber("telefon")
        self.assertEqual(odber.session_jti, _claims(self.telefon)["jti"])
        self.assertEqual(odber.session_bound_at, odber.last_seen_at)
        self.assertGreater(odber.last_seen_at, stary_cas + timedelta(days=28))

    def test_obnova_nepohne_odberom_inej_relacie(self):
        """Druhé zariadenie ostane so svojím tokenom a časom."""
        stary_cas = _zostar(10)
        povodny = self._odber("pocitac").session_jti

        _obnov(self.telefon)

        pocitac = self._odber("pocitac")
        self.assertEqual(
            (pocitac.session_jti, pocitac.last_seen_at), (povodny, stary_cas)
        )

    def test_chyba_pri_odberoch_obnovu_nezhodi(self):
        """Nová cookie platí, aj keď sa odbery nepodarilo presunúť."""
        with patch(
            "accounts.views.token_refresh_cookie.refresh_web_push_session",
            side_effect=OperationalError("db down"),
        ) as presun:
            response = _obnov(self.telefon)

        presun.assert_called_once()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(_obnov(self.telefon).status_code, 200)
        # Ďalšia obnova väzbu dobehne: presúva sa podľa relácie, nie podľa starého tokenu.
        self.assertEqual(
            self._odber("telefon").session_jti, _claims(self.telefon)["jti"]
        )

    def test_zlyhany_presun_hlasi_chybu_len_s_jej_typom(self):
        """ERROR vytvorí udalosť v Sentry; neobsahuje text výnimky ani jej zásobník."""
        pohlad = "accounts.views.token_refresh_cookie"
        chyba = OperationalError("tajna-hodnota@example.com")

        with self.assertLogs(pohlad, level="ERROR") as zaznamy:
            with patch(f"{pohlad}.refresh_web_push_session", side_effect=chyba):
                self.assertEqual(_obnov(self.telefon).status_code, 200)

        self.assertEqual(
            zaznamy.output,
            [f"ERROR:{pohlad}:Push subscription refresh failed: OperationalError"],
        )
        self.assertIsNone(zaznamy.records[0].exc_info)

    def test_ukoncenej_relacii_sa_vazba_nepresunie(self):
        """Obnova bežiaca súbežne s odhlásením nesmie odber vrátiť do hry."""
        claims = _claims(self.telefon)
        povodny = self._odber("telefon").session_jti
        end_session(claims)

        refresh_web_push_session(
            user_id=self.peter.pk, session_id=claims["sid"], session_jti="novy-token"
        )

        self.assertEqual(self._odber("telefon").session_jti, povodny)
