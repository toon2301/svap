"""Chyby Google prihlásenia sa neposielajú ako JSON, ale ako presmerovanie okna na frontendový callback (nález 395).

Okno prihlásenia je popup: JSON s chybou by v ňom bol surový text. Štart (`google_login_view`) preto pri zlyhaní
presmeruje na `<callback>?error=<kód>`, rovnako ako to už robí callback (`google_callback_view`), a frontend kód
preloží do jazyka rozhrania. Test overuje tri chyby štartu, zrušené prihlásenie u Google (`no_code`, predtým pevná
adresa `localhost`) a ochranu pred presmerovaním na cudziu adresu.
"""

from unittest.mock import patch
from urllib.parse import parse_qsl, urlparse

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework import status

from accounts.views.google_oauth_simple import _OAUTH_STATE_COOKIE_NAME

FRONTEND = "https://app.svaply.test/auth/callback"
NASTAVENIA = {
    "GOOGLE_OAUTH2_CLIENT_ID": "id",
    "GOOGLE_OAUTH2_SECRET": "secret",
    "FRONTEND_CALLBACK_URL": FRONTEND,
    "BACKEND_CALLBACK_URL": "https://api.svaply.test/api/oauth/google/callback/",
}


def _je_presmerovanie_s_chybou(test, odpoved, adresa, kod):
    """Odpoveď je presmerovanie na `adresa?error=kod`, nie JSON s chybou."""
    test.assertEqual(odpoved.status_code, status.HTTP_302_FOUND)
    test.assertEqual(odpoved["Location"], f"{adresa}?error={kod}")
    test.assertNotIn("application/json", odpoved["Content-Type"])
    test.assertEqual(odpoved.content, b"")


@override_settings(**NASTAVENIA)
class ChybyStartuPrihlaseniaTests(TestCase):
    """Tri chyby štartu, ktoré vracali JSON (`500`), teraz vrátia okno na frontendový callback."""

    def setUp(self):
        """Čistá cache, aby stav z iných testov neovplyvnil štart."""
        cache.clear()
        self.url = reverse("accounts:google_login")

    def test_nenastavene_client_id_presmeruje_s_kodom_google_credentials_not_configured(
        self,
    ):
        """Prázdne, chýbajúce alebo zástupné Client ID: okno ukáže chybu, nie JSON."""
        for hodnota in ("", "   ", None, "dummy-client-id", "your-google-client-id"):
            with self.subTest(client_id=hodnota):
                with override_settings(GOOGLE_OAUTH2_CLIENT_ID=hodnota):
                    odpoved = self.client.get(self.url, {"callback": FRONTEND})
                _je_presmerovanie_s_chybou(
                    self, odpoved, FRONTEND, "google_credentials_not_configured"
                )

    def test_nenastavene_client_id_bez_parametra_callback_pouzije_predvolenu_adresu(
        self,
    ):
        """Bez parametra `callback` ide okno na predvolený frontendový callback zo servera."""
        with override_settings(GOOGLE_OAUTH2_CLIENT_ID=""):
            odpoved = self.client.get(self.url)
        _je_presmerovanie_s_chybou(
            self, odpoved, FRONTEND, "google_credentials_not_configured"
        )

    def test_chyba_ide_na_callback_z_parametra_ak_je_na_povolenej_adrese(self):
        """Callback z parametra na rovnakej schéme a hostiteľovi ako predvolený sa použije aj pre chybu."""
        vlastny = "https://app.svaply.test/prihlasenie/spat"
        with override_settings(GOOGLE_OAUTH2_CLIENT_ID=""):
            odpoved = self.client.get(self.url, {"callback": vlastny})
        _je_presmerovanie_s_chybou(
            self, odpoved, vlastny, "google_credentials_not_configured"
        )

    def test_chyba_zachova_parametre_a_fragment(self):
        """Existujúce chyby nahradí jediný aktuálny kód, aj pri opakovaných a prázdnych parametroch."""
        callback = FRONTEND + "?next=%2Fdashboard&tag=a&error=old&tag=b&empty=&error=older#navrat"
        with override_settings(GOOGLE_OAUTH2_CLIENT_ID=""):
            odpoved = self.client.get(self.url, {"callback": callback})
        self.assertEqual(odpoved.status_code, status.HTTP_302_FOUND)
        adresa = urlparse(odpoved["Location"])
        self.assertEqual(adresa._replace(query="", fragment="").geturl(), FRONTEND)
        self.assertEqual(adresa.fragment, "navrat")
        self.assertEqual(parse_qsl(adresa.query, keep_blank_values=True), [
            ("next", "/dashboard"), ("tag", "a"), ("tag", "b"), ("empty", ""),
            ("error", "google_credentials_not_configured"),
        ])

    def test_cudzi_callback_sa_pri_chybe_nahradi_predvolenym(self):
        """Ochrana pred presmerovaním na cudziu adresu platí aj pre chybu, nielen pre úspešný štart."""
        cudzie = (
            "https://evil.example/auth/callback",
            "http://app.svaply.test/auth/callback",
            "https://app.svaply.test.evil.example/auth/callback",
            "//evil.example/auth/callback",
            "javascript:alert(1)",
        )
        for callback in cudzie:
            with self.subTest(callback=callback):
                with override_settings(GOOGLE_OAUTH2_CLIENT_ID=""):
                    odpoved = self.client.get(self.url, {"callback": callback})
                _je_presmerovanie_s_chybou(
                    self, odpoved, FRONTEND, "google_credentials_not_configured"
                )
                self.assertEqual(
                    urlparse(odpoved["Location"]).hostname, "app.svaply.test"
                )

    @patch("accounts.views.google_oauth_simple._set_oauth_state_cookie")
    def test_chyba_pri_nastaveni_state_cookie_presmeruje_s_kodom_oauth_failed(
        self, nastav_cookie
    ):
        """Zlyhanie podpísanej cookie so stavom: okno nejde na Google, ale späť s chybou, a cookie sa nenastaví."""
        nastav_cookie.side_effect = RuntimeError("cookie")
        odpoved = self.client.get(self.url, {"callback": FRONTEND})
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "oauth_failed")
        self.assertNotIn(_OAUTH_STATE_COOKIE_NAME, odpoved.cookies)
        self.assertNotIn("accounts.google.com", odpoved["Location"])

    @patch("accounts.views.google_oauth_simple._set_oauth_state_cookie")
    @patch("accounts.views.google_oauth_simple.cache")
    def test_chyba_cookie_pri_vypadku_cache_ide_na_predvolenu_adresu(
        self, cache_mock, nastav_cookie
    ):
        """Bez cache sa vlastný callback nezapamätá a štart použije predvolenú adresu, takže aj chyba ide na ňu."""
        cache_mock.set.side_effect = RuntimeError("cache")
        nastav_cookie.side_effect = RuntimeError("cookie")
        vlastny = "https://app.svaply.test/prihlasenie/spat"
        odpoved = self.client.get(self.url, {"callback": vlastny})
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "oauth_failed")

    @patch("accounts.views.google_oauth_simple.secrets.token_urlsafe")
    def test_neocakavana_vynimka_pri_starte_presmeruje_s_kodom_oauth_failed(
        self, token
    ):
        """Akákoľvek neočakávaná výnimka pri štarte skončí chybou v okne, nie JSON a nie 500."""
        token.side_effect = RuntimeError("náhodná hodnota")
        vlastny = "https://app.svaply.test/prihlasenie/spat"
        odpoved = self.client.get(self.url, {"callback": vlastny})
        _je_presmerovanie_s_chybou(self, odpoved, vlastny, "oauth_failed")

    @patch("accounts.views.google_oauth_simple.secrets.token_urlsafe")
    def test_neocakavana_vynimka_s_cudzim_callbackom_ide_na_predvolenu_adresu(
        self, token
    ):
        """Aj chyba z výnimky overí callback z parametra, takže cudzia adresa sa nepoužije."""
        token.side_effect = RuntimeError("náhodná hodnota")
        odpoved = self.client.get(
            self.url, {"callback": "https://evil.example/auth/callback"}
        )
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "oauth_failed")

    def test_uspesny_start_ostava_presmerovanim_na_google_bez_chyby(self):
        """Pri správnom nastavení sa štart nezmenil: presmerovanie na Google a cookie so stavom."""
        odpoved = self.client.get(self.url, {"callback": FRONTEND})
        self.assertEqual(odpoved.status_code, status.HTTP_302_FOUND)
        self.assertTrue(
            odpoved["Location"].startswith(
                "https://accounts.google.com/o/oauth2/v2/auth?"
            )
        )
        self.assertNotIn("error=", odpoved["Location"])
        self.assertIn(_OAUTH_STATE_COOKIE_NAME, odpoved.cookies)


@override_settings(**NASTAVENIA)
class ZrusenePrihlasenieKodTests(TestCase):
    """Google vráti okno bez `code` (používateľ prihlásenie zrušil): `no_code` ide na skutočný frontendový callback."""

    def setUp(self):
        """Čistá cache a adresa callbacku na serveri."""
        cache.clear()
        self.callback_url = reverse("accounts:google_callback")

    def _zacni_prihlasenie(self, callback=FRONTEND):
        """Štart prihlásenia ako v aplikácii; vráti hodnotu `state`, cookie ostane v klientovi."""
        odpoved = self.client.get(
            reverse("accounts:google_login"), {"callback": callback}
        )
        self.assertEqual(odpoved.status_code, status.HTTP_302_FOUND)
        return odpoved["Location"].split("state=")[1].split("&")[0]

    def test_zrusene_prihlasenie_vrati_okno_na_callback_zo_startu(self):
        """Okno sa vráti na callback, s ktorým sa prihlásenie začalo, nie na pevnú adresu localhost."""
        vlastny = "https://app.svaply.test/prihlasenie/spat"
        state = self._zacni_prihlasenie(vlastny)
        odpoved = self.client.get(
            self.callback_url, {"error": "access_denied", "state": state}
        )
        _je_presmerovanie_s_chybou(self, odpoved, vlastny, "no_code")
        self.assertNotIn("localhost", odpoved["Location"])

    def test_zrusenie_zachova_ciel_navratu(self):
        """Po návrate od Googlu majú cieľ a dôvod zrušenia samostatné parametre."""
        state = self._zacni_prihlasenie(FRONTEND + "?next=%2Fdashboard")
        odpoved = self.client.get(self.callback_url, {"error": "access_denied", "state": state})
        self.assertEqual(odpoved.status_code, status.HTTP_302_FOUND)
        self.assertEqual(parse_qsl(urlparse(odpoved["Location"]).query), [
            ("next", "/dashboard"), ("error", "no_code"),
        ])

    def test_bez_state_ide_okno_na_predvoleny_callback(self):
        """Bez `state` sa nedá zistiť callback zo štartu, preto sa použije predvolený zo servera."""
        odpoved = self.client.get(self.callback_url, {"error": "access_denied"})
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "no_code")
        self.assertNotIn("localhost", odpoved["Location"])

    def test_neznamy_state_ide_na_predvoleny_callback(self):
        """Neznámy `state` (nič v cache) nevedie na žiadnu inú adresu než predvolenú."""
        odpoved = self.client.get(
            self.callback_url, {"error": "access_denied", "state": "neznamy-state"}
        )
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "no_code")

    def test_cudzi_callback_v_cache_sa_nahradi_predvolenym(self):
        """Aj keby sa do cache dostala cudzia adresa, okno na ňu nepôjde."""
        cache.set(
            "oauth_state:podstrceny", "https://evil.example/auth/callback", timeout=60
        )
        odpoved = self.client.get(
            self.callback_url, {"error": "access_denied", "state": "podstrceny"}
        )
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "no_code")
        self.assertEqual(urlparse(odpoved["Location"]).hostname, "app.svaply.test")

    def test_cookie_so_stavom_sa_pri_zrusenom_prihlaseni_zmaze(self):
        """Cookie so stavom ostáva len 10 minút, no pri chybe sa zmaže hneď ako pri ostatných chybách."""
        state = self._zacni_prihlasenie()
        odpoved = self.client.get(
            self.callback_url, {"error": "access_denied", "state": state}
        )
        self.assertEqual(odpoved.cookies[_OAUTH_STATE_COOKIE_NAME].value, "")
        self.assertEqual(int(odpoved.cookies[_OAUTH_STATE_COOKIE_NAME]["max-age"]), 0)

    def test_ostatne_chyby_callbacku_sa_nezmenili(self):
        """Chýbajúci `state` pri prítomnom `code` stále vráti `invalid_state` (ostatné chyby ostali ako boli)."""
        odpoved = self.client.get(self.callback_url, {"code": "abc"})
        _je_presmerovanie_s_chybou(self, odpoved, FRONTEND, "invalid_state")
