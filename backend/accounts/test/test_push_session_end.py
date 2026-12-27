"""
Koniec relácie zmaže jej odbery push (nálezy 485 až 488).

Odhlásenie (aj odložené a bez adresy od prehliadača), prihlásenie heslom či cez Google namiesto relácie a overenie
e-mailu zmažú odbery ukončenej alebo nahradenej relácie; iné zariadenia a novšiu reláciu nechajú.
"""

from datetime import timedelta
from unittest.mock import patch

from django.db import DatabaseError
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import EmailVerification, WebPushSubscription
from accounts.views.google_oauth_helpers import (
    _end_previous_session,
    _remember_previous_session,
)

from .test_push_session import (
    PUSH_SETTINGS,
    User,
    _DvaUctyMixin,
    _endpoint,
    _kopia,
    _odbery,
    _odhlas,
    _prihlaseny,
    _registruj,
)


def _jti(client):
    """`jti` refresh cookie klienta."""
    return RefreshToken(client.cookies["refresh_token"].value, verify=False)["jti"]


def _da_sa_obnovit(cookie):
    """Či sa relácia s touto refresh cookie ešte dá obnoviť."""
    client = APIClient()
    client.cookies["refresh_token"] = cookie
    return client.post(reverse("token_refresh"), {}, format="json").status_code == 200


class _DveZariadeniaMixin(_DvaUctyMixin):
    """Peter prihlásený na telefóne aj na počítači, obe zariadenia majú odber."""

    def setUp(self):
        """Dve relácie jedného účtu s odbermi."""
        super().setUp()
        self.telefon = _prihlaseny(self.peter)
        self.pocitac = _prihlaseny(self.peter)
        _registruj(self.telefon, self.peter, "telefon")
        _registruj(self.pocitac, self.peter, "pocitac")

    def _prihlas_heslom(self, client, user):
        """Prihlásenie heslom cez verejné API."""
        return client.post(
            reverse("accounts:login"),
            {"email": user.email, "password": "StrongPass123"},
            format="json",
        )


@override_settings(**PUSH_SETTINGS)
class OdhlasenieZmazeOdberyRelacieTests(_DveZariadeniaMixin, APITestCase):
    """Odhlásenie zmaže odbery svojej relácie, nie cudzie ani novšie."""

    def test_odhlasenie_s_neplatnym_telom_zmaze_odber_relacie(self):
        """Nečitateľná adresa (telo ako zoznam) mazanie podľa relácie nezastaví."""
        response = self.telefon.post(reverse("accounts:logout"), ["zoznam"], format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_odlozene_odhlasenie_bez_adresy_zmaze_odber_relacie(self):
        """Odhlásenie zopakované neskôr (bez adresy) zmaže odber svojej relácie."""
        self.assertEqual(_odhlas(self.telefon, {"intent_age_ms": 0}).status_code, 200)

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_odhlasenie_bez_uspesneho_zneplatnenia_odber_aj_tak_zmaze(self):
        """Mazanie nezávisí od zápisu do blacklistu."""
        with patch("accounts.views.auth.end_session", side_effect=DatabaseError("db")):
            self.assertEqual(_odhlas(self.telefon).status_code, 200)

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_odhlasenie_s_adresou_zmaze_aj_riadok_bez_vazby(self):
        """Riadok zapísaný starším kódom (bez väzby) na odhlasovanom zariadení neostane."""
        WebPushSubscription.objects.filter(session_jti=_jti(self.telefon)).update(
            session_id=None, session_jti=None, session_bound_at=None
        )

        _odhlas(self.telefon, {"push_endpoint": _endpoint("telefon")})

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_odhlasenie_s_adresou_zmaze_odber_skoncenej_starsej_relacie(self):
        """Odber relácie, ktorá medzitým vypršala, na zariadení po odhlásení novej neostane."""
        stary = _prihlaseny(self.peter)
        _registruj(stary, self.peter, "stary")
        OutstandingToken.objects.filter(jti=_jti(stary)).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )

        _odhlas(self.telefon, {"push_endpoint": _endpoint("stary")})

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_oneskorene_stare_odhlasenie_novy_odber_nezmaze(self):
        """Požiadavka so starou cookie spracovaná po novom prihlásení nezmaže odber novej relácie (486)."""
        stare = _kopia(self.telefon)
        _odhlas(self.telefon)
        nove = _prihlaseny(self.peter)
        _registruj(nove, self.peter, "telefon")

        response = _odhlas(stare, {"push_endpoint": _endpoint("telefon")})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            _odbery(self.peter), [_endpoint("pocitac"), _endpoint("telefon")]
        )


@override_settings(**PUSH_SETTINGS)
class NahradenaRelaciaPrideOOdberyTests(_DveZariadeniaMixin, APITestCase):
    """Nové prihlásenie alebo overenie e-mailu v prehliadači zmaže odbery doterajšej relácie."""

    def test_prihlasenie_ineho_uctu_zmaze_odbery_nahradenej_relacie(self):
        """Druhé zariadenie pôvodného účtu ostane."""
        self.assertEqual(self._prihlas_heslom(self.telefon, self.jana).status_code, 200)

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_prihlasenie_zmaze_odbery_aj_ked_ukoncenie_relacie_zlyha(self):
        """Mazanie odberov nezávisí od zneplatnenia tokenov."""
        with patch("accounts.authentication.end_session", side_effect=DatabaseError("db")):
            self.assertEqual(self._prihlas_heslom(self.telefon, self.jana).status_code, 200)

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_google_prihlasenie_zmaze_odbery_zaznamenanej_relacie(self):
        """Relácia zaznamenaná pri začatí Google prihlásenia príde o odbery po jeho dokončení."""
        _remember_previous_session("stav", self.telefon.cookies["refresh_token"].value)

        _end_previous_session("stav")

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_overenie_emailu_zmaze_odbery_relacie_z_cookie_a_neukonci_ju(self):
        """Odkaz na overenie cudzieho účtu nahradí cookies: odbery doterajšej relácie zmiznú (488)."""
        novy = User.objects.create_user(
            username="push-488", email="push-488@example.com", password="StrongPass123"
        )
        overenie = EmailVerification.objects.create(user=novy)
        doterajsia = self.telefon.cookies["refresh_token"].value

        response = self.telefon.post(
            reverse("accounts:verify_email"), {"token": str(overenie.token)}, format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])
        self.assertTrue(_da_sa_obnovit(doterajsia))

    def test_chyba_mazania_nezhodi_prihlasenie_ani_overenie(self):
        """Nové prihlásenie prejde, aj keď sa odbery doterajšej relácie nepodarí zmazať."""
        novy = User.objects.create_user(
            username="push-488b", email="push-488b@example.com", password="StrongPass123"
        )
        overenie = EmailVerification.objects.create(user=novy)
        with patch(
            "accounts.views.push.delete_web_push_subscriptions_for_session",
            side_effect=DatabaseError("db"),
        ) as mazanie:
            prihlasenie = self._prihlas_heslom(self.telefon, self.jana)
            overenie_odpoved = self.pocitac.post(
                reverse("accounts:verify_email"), {"token": str(overenie.token)}, format="json"
            )

        self.assertEqual(mazanie.call_count, 2)
        self.assertEqual((prihlasenie.status_code, overenie_odpoved.status_code), (200, 200))
        self.assertIn("refresh_token", overenie_odpoved.cookies)
