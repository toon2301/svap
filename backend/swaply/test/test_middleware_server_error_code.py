"""Neočakávaná chyba servera (stav 500) nesie kód `server_error` pre preklad vo frontende (nález 412).

Pred opravou posielal server `error: "Internal server error"` (anglická veta), ktorú frontend zobrazil v každom jazyku
rozhrania, lebo `error` číta skôr než `message`. Teraz ide slovenský text s kódom `server_error`; preklad do ostatných
jazykov je v katalógoch `frontend/messages/*.json` (`apiErrors.server_error`).
"""

import json
from pathlib import Path
from unittest import skipUnless
from unittest.mock import patch

from django.test import Client, RequestFactory, SimpleTestCase, TestCase, override_settings
from django.urls import path

from swaply.middleware import GlobalErrorHandlingMiddleware

TEXT_CHYBY = "Došlo k neočakávanej chybe. Skúste to znovu neskôr."
MESSAGES_DIR = Path(__file__).resolve().parents[3] / "frontend" / "messages"
JAZYKY = ("sk", "cs", "pl", "en", "de", "hu")


def pad_pohladu(request):
    """Pohľad, ktorý spadne výnimkou, ktorú nič neošetrí."""
    raise RuntimeError("tajny-obsah-vynimky")


# Skúšobné adresy pre skúšku s celým zásobníkom middleware (jedna pod /api/, druhá mimo neho).
urlpatterns = [
    path("api/skusobny-pad/", pad_pohladu),
    path("skusobny-pad-mimo-api/", pad_pohladu),
]


class NeocakavanaChybaServeraTests(SimpleTestCase):
    """Odpoveď middleware na neošetrenú výnimku v API."""

    def setUp(self):
        """Pripraví továreň požiadaviek a middleware na obsluhu chýb."""
        self.factory = RequestFactory()
        self.middleware = GlobalErrorHandlingMiddleware(lambda r: None)

    def _odpoved(self, cesta="/api/auth/skills/"):
        """Odpoveď middleware na výnimku pri danej ceste (hlásenie do Sentry sa nahradí atrapou)."""
        with patch("swaply.middleware.capture_reportable_exception"):
            return self.middleware.process_exception(self.factory.get(cesta), RuntimeError("tajny-obsah-vynimky"))

    def test_odpoved_500_nesie_slovensky_text_a_kod_server_error(self):
        """`error` je text po slovensky a `error_code` je `server_error`."""
        odpoved = self._odpoved()

        self.assertEqual(odpoved.status_code, 500)
        telo = json.loads(odpoved.content)
        self.assertEqual(telo["error"], TEXT_CHYBY)
        self.assertEqual(telo["error_code"], "server_error")

    def test_starsie_polia_ostavaju(self):
        """`message`, `code` a `timestamp` ostávajú ako doteraz (číta ich aj kontrola hlásenia do Sentry)."""
        telo = json.loads(self._odpoved().content)

        self.assertEqual(telo["message"], TEXT_CHYBY)
        self.assertEqual(telo["code"], "INTERNAL_ERROR")
        self.assertTrue(telo["timestamp"])

    def test_odpoved_neobsahuje_anglicku_vetu_ani_text_vynimky(self):
        """Používateľ nedostane anglickú vetu a text výnimky (môže obsahovať interné údaje) sa neprezradí."""
        obsah = self._odpoved().content.decode("utf-8")

        self.assertNotIn("Internal server error", obsah)
        self.assertNotIn("tajny-obsah-vynimky", obsah)

    def test_mimo_api_necha_chybu_djangu(self):
        """Mimo adresy `/api/` middleware nič nevracia a chybu spracuje Django."""
        self.assertIsNone(self._odpoved("/admin/"))


@override_settings(ROOT_URLCONF=__name__, DEBUG=False)
class ChybaServeraCezCelyZasobnikTests(TestCase):
    """Skutočná cesta: výnimka v pohľade prejde celým zásobníkom middleware ako v produkcii."""

    def setUp(self):
        """Klient, ktorý výnimku nevyhodí do testu, ale vráti odpoveď, akú dostane prehliadač."""
        self.klient = Client(raise_request_exception=False)

    def test_padnutie_pohladu_v_api_vrati_json_s_kodom(self):
        """Pohľad pod `/api/` spadne: prehliadač dostane 500 s JSON, slovenským textom a kódom `server_error`."""
        with patch("swaply.middleware.capture_reportable_exception"):
            odpoved = self.klient.get("/api/skusobny-pad/")

        self.assertEqual(odpoved.status_code, 500)
        self.assertEqual(odpoved["Content-Type"], "application/json")
        telo = json.loads(odpoved.content)
        self.assertEqual(telo["error"], TEXT_CHYBY)
        self.assertEqual(telo["error_code"], "server_error")
        self.assertNotIn("tajny-obsah-vynimky", odpoved.content.decode("utf-8"))

    def test_padnutie_pohladu_mimo_api_nevracia_json_s_kodom(self):
        """Pohľad mimo `/api/` spadne: odpoveď nie je JSON s kódom (stránku rieši Django)."""
        odpoved = self.klient.get("/skusobny-pad-mimo-api/")

        self.assertEqual(odpoved.status_code, 500)
        self.assertNotIn("application/json", odpoved["Content-Type"])


@skipUnless(MESSAGES_DIR.is_dir(), "Katalógy frontendu nie sú v tomto prostredí k dispozícii.")
class KatalogyChybyServeraTests(SimpleTestCase):
    """Kód z odpovede má preklad vo všetkých šiestich jazykoch."""

    def setUp(self):
        """Prečíta sekciu `apiErrors` všetkých šiestich katalógov."""
        self.katalogy = {
            jazyk: json.loads((MESSAGES_DIR / f"{jazyk}.json").read_text(encoding="utf-8")).get("apiErrors", {})
            for jazyk in JAZYKY
        }

    def test_kod_server_error_ma_preklad_vo_vsetkych_siestich_jazykoch(self):
        """Katalóg každého jazyka má neprázdny `server_error`."""
        for jazyk, katalog in self.katalogy.items():
            self.assertTrue(str(katalog.get("server_error", "")).strip(), jazyk)

    def test_slovensky_katalog_opakuje_text_zo_servera(self):
        """Preklad do ostatných jazykov vychádza zo slovenského textu, ktorý posiela server."""
        self.assertEqual(self.katalogy["sk"]["server_error"], TEXT_CHYBY)
