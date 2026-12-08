"""Všeobecný kód odpovede 429 (nález 385, časť 5J, K80, R112).

Obmedzenie počtu požiadaviek, ktoré nemá vlastný kód (štyri obmedzenia správ ho majú, časť 5D, a vyhľadávanie), posiela
v odpovedi 429 `error_code: "rate_limited"` a jednu všeobecnú vetu po slovensky. Frontend ju v iných jazykoch než
slovenčina nahradí prekladom `apiErrors.rate_limited`. Test overí všetky pripravené obmedzenia zo
`swaply/rate_limiting.py` (zoznam sa číta zo zdroja stromom `ast`, aby sa nový dekorátor nedal zabudnúť) a skutočné
koncové body: prihlásenie, kontaktný formulár, nahlásenie chyby a vyhľadávanie. Prihlásenie, kontakt a nahlásenie
chyby mali predtým vlastné vety, ktoré používateľ v rozhraní nevidí (frontend pre ne ukazuje pevné vety), takže sa
zjednotili. Veta vyhľadávania sa ukazuje na stránke vyhľadávania, preto si drží doterajšie znenie a má vlastný kód
`search_rate_limited`.
"""

import ast
import json
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from swaply import rate_limiting
from swaply.rate_limiting import rate_limit

User = get_user_model()

VSEOBECNA_VETA = "Príliš veľa pokusov. Skúste to znovu neskôr."
VETA_VYHLADAVANIA = "Príliš veľa vyhľadávaní. Skúste to prosím o chvíľu."
KLUCE_ODPOVEDE_429 = {
    "error",
    "error_code",
    "message",
    "code",
    "remaining_attempts",
    "reset_time",
    "timestamp",
}
# Štyri obmedzenia správ majú vlastný kód aj vetu (ich odpoveď overuje `test_api_error_codes_messaging_other.py`),
# vyhľadávanie si drží doterajšiu vetu s kódom `search_rate_limited`.
OBMEDZENIA_S_VLASTNYM_KODOM = [
    "messaging_mark_read_rate_limit",
    "messaging_open_rate_limit",
    "messaging_request_action_rate_limit",
    "messaging_send_rate_limit",
    "search_rate_limit",
]
# Obmedzenia bez vlastného kódu, ktoré mali predtým vlastnú vetu (jednotná veta je ich zmena) alebo ju mali vždy
# všeobecnú (`api_rate_limit`).
OBMEDZENIA_BEZ_KODU_S_PREDTYM_VLASTNOU_VETOU = [
    "login_rate_limit",
    "contact_form_rate_limit",
    "bug_report_rate_limit",
    "api_rate_limit",
]


def _limit_jedna(akcia):
    """Nastavenia, pri ktorých akcia povolí jedinú požiadavku a ďalšia dostane 429."""
    return {
        "RATE_LIMITING_ENABLED": True,
        "RATE_LIMIT_DISABLED": False,
        "RATE_LIMIT_ALLOW_PATHS": [],
        "RATE_LIMIT_OVERRIDES": {
            akcia: {"max_attempts": 1, "window_minutes": 1, "block_minutes": 1},
        },
    }


def pripravene_obmedzenia():
    """`{názov: (akcia, má_vlastný_kód)}` pripravených obmedzení `xxx_rate_limit = rate_limit(…)` zo zdroja modulu."""
    strom = ast.parse(Path(rate_limiting.__file__).read_text(encoding="utf-8"))
    vysledok = {}
    for uzol in strom.body:
        if not (isinstance(uzol, ast.Assign) and isinstance(uzol.value, ast.Call)):
            continue
        volanie = uzol.value
        if not (isinstance(volanie.func, ast.Name) and volanie.func.id == "rate_limit"):
            continue
        kwargs = {k.arg: k.value for k in volanie.keywords}
        vysledok[uzol.targets[0].id] = (kwargs["action"].value, "error_code" in kwargs)
    return vysledok


class PripraveneObmedzeniaTests(SimpleTestCase):
    """Skutočné dekorátory zo `swaply/rate_limiting.py`: bez vlastného kódu posielajú všeobecný kód a vetu."""

    def setUp(self):
        """Čistá vyrovnávacia pamäť (obmedzenia sa počítajú v nej), upratanie aj po teste."""
        cache.clear()
        self.addCleanup(cache.clear)

    def test_zdroj_ma_dvanast_obmedzeni_bez_kodu_a_pat_s_vlastnym_kodom(self):
        """Čítanie zdroja nájde pripravené obmedzenia: päť s vlastným kódom (správy a vyhľadávanie), ostatné bez kódu."""
        obmedzenia = pripravene_obmedzenia()
        s_kodom = sorted(nazov for nazov, (_, ma_kod) in obmedzenia.items() if ma_kod)
        bez_kodu = sorted(
            nazov for nazov, (_, ma_kod) in obmedzenia.items() if not ma_kod
        )

        self.assertEqual(s_kodom, OBMEDZENIA_S_VLASTNYM_KODOM)
        self.assertEqual(len(bez_kodu), 12)
        self.assertTrue(
            set(OBMEDZENIA_BEZ_KODU_S_PREDTYM_VLASTNOU_VETOU) <= set(bez_kodu)
        )

    def test_kazde_obmedzenie_bez_vlastneho_kodu_posiela_vseobecny_kod_a_vetu(self):
        """Po prekročení limitu pošle každé obmedzenie bez vlastného kódu `rate_limited` a jednu všeobecnú vetu."""
        for nazov, (akcia, ma_kod) in pripravene_obmedzenia().items():
            if ma_kod:
                continue
            with self.subTest(obmedzenie=nazov):
                cache.clear()

                def pohlad(request):
                    """Skúšobný pohľad, ktorý vždy odpovie 200."""
                    return HttpResponse("ok")

                obalene = getattr(rate_limiting, nazov)(pohlad)
                zadost = RequestFactory().post("/api/skuska-obmedzenia/")
                with self.settings(**_limit_jedna(akcia)):
                    prva = obalene(zadost)
                    druha = obalene(zadost)

                self.assertEqual(prva.status_code, status.HTTP_200_OK)
                self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
                telo = json.loads(druha.content)
                self.assertEqual(telo["error_code"], "rate_limited")
                self.assertEqual(telo["error"], VSEOBECNA_VETA)
                self.assertEqual(telo["message"], VSEOBECNA_VETA)
                self.assertEqual(telo["code"], "RATE_LIMITED")
                self.assertEqual(set(telo), KLUCE_ODPOVEDE_429)

    def test_vlastny_kod_bez_vlastnej_vety_pouzije_vseobecnu_vetu(self):
        """Obmedzenie so zadaným kódom, ale bez vety, pošle svoj kód a všeobecnú vetu (nie prázdny text)."""

        @rate_limit(
            max_attempts=5,
            window_minutes=10,
            block_minutes=10,
            action="kody_rate_limit_vlastny_kod",
            error_code="kod_zo_skusky",
        )
        def pohlad(request):
            """Skúšobný pohľad, ktorý vždy odpovie 200."""
            return HttpResponse("ok")

        zadost = RequestFactory().get("/api/kody-rate-limit-vlastny-kod")
        with self.settings(**_limit_jedna("kody_rate_limit_vlastny_kod")):
            pohlad(zadost)
            druha = pohlad(zadost)

        telo = json.loads(druha.content)
        self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(telo["error_code"], "kod_zo_skusky")
        self.assertEqual(telo["error"], VSEOBECNA_VETA)
        self.assertEqual(telo["message"], VSEOBECNA_VETA)

    def test_obmedzenie_vyhladavania_drzi_doterajsie_znenie_a_vlastny_kod(self):
        """Obmedzenie vyhľadávania pošle `search_rate_limited` a vetu o vyhľadávaní, nie všeobecnú vetu."""

        def pohlad(request):
            """Skúšobný pohľad, ktorý vždy odpovie 200."""
            return HttpResponse("ok")

        obalene = rate_limiting.search_rate_limit(pohlad)
        zadost = RequestFactory().get("/api/skuska-vyhladavania/")
        with self.settings(**_limit_jedna("search")):
            obalene(zadost)
            druha = obalene(zadost)

        telo = json.loads(druha.content)
        self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(telo["error_code"], "search_rate_limited")
        self.assertEqual(telo["error"], VETA_VYHLADAVANIA)
        self.assertEqual(telo["message"], VETA_VYHLADAVANIA)
        self.assertEqual(set(telo), KLUCE_ODPOVEDE_429)

    def test_obmedzenie_so_stvorkou_sprav_nezmeni_vlastny_kod_ani_vetu(self):
        """Obmedzenie správ posiela svoj kód a svoju vetu, nie všeobecné (všeobecný kód je len predvolený)."""
        zadost = RequestFactory().post("/api/skuska-obmedzenia-sprav/")

        def pohlad(request):
            """Skúšobný pohľad, ktorý vždy odpovie 200."""
            return HttpResponse("ok")

        obalene = rate_limiting.messaging_send_rate_limit(pohlad)
        with self.settings(**_limit_jedna("messaging_send")):
            obalene(zadost)
            druha = obalene(zadost)

        telo = json.loads(druha.content)
        self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(telo["error_code"], "messaging_send_rate_limited")
        self.assertNotEqual(telo["error"], VSEOBECNA_VETA)


class KoncoveBodyObmedzeniaTests(APITestCase):
    """Skutočné koncové body: odpoveď 429 nesie `rate_limited` a všeobecnú vetu (nie vlastnú vetu obmedzenia)."""

    def setUp(self):
        """Čistá vyrovnávacia pamäť (obmedzenia sa počítajú v nej), upratanie aj po teste."""
        cache.clear()
        self.addCleanup(cache.clear)

    def _over_429(self, odpoved):
        """Overí stav, kód, obe polia s vetou a pole `code` odpovede 429."""
        self.assertEqual(odpoved.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        telo = odpoved.json()
        self.assertEqual(telo["error_code"], "rate_limited")
        self.assertEqual(telo["error"], VSEOBECNA_VETA)
        self.assertEqual(telo["message"], VSEOBECNA_VETA)
        self.assertEqual(telo["code"], "RATE_LIMITED")

    def test_prihlasenie_po_prekroceni_limitu_vrati_vseobecny_kod(self):
        """Druhý pokus o prihlásenie v okne: 429 so všeobecným kódom (predtým „Skúste znova o chvíľu“)."""
        udaje = {
            "email": "limit-prihlasenia@example.com",
            "password": "NespravneHeslo123",
        }
        url = reverse("accounts:login")

        with self.settings(**_limit_jedna("login")):
            prva = self.client.post(url, udaje, format="json")
            druha = self.client.post(url, udaje, format="json")

        self.assertNotEqual(prva.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self._over_429(druha)

    def test_kontaktny_formular_po_prekroceni_limitu_vrati_vseobecny_kod(self):
        """Druhé odoslanie kontaktného formulára v okne: 429 so všeobecným kódom (predtým „Skúste to neskôr“)."""
        url = reverse("contact")

        with self.settings(**_limit_jedna("contact_form")):
            prva = self.client.post(url, {}, format="json")
            druha = self.client.post(url, {}, format="json")

        self.assertNotEqual(prva.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self._over_429(druha)

    def test_nahlasenie_chyby_po_prekroceni_limitu_vrati_vseobecny_kod(self):
        """Druhé nahlásenie chyby v okne: 429 so všeobecným kódom (predtým „Príliš veľa hlásení“)."""
        pouzivatel = User.objects.create_user(
            username="limit-hlasenia",
            email="limit-hlasenia@example.com",
            password="StrongPass123",
            is_active=True,
            is_verified=True,
        )
        self.client.force_authenticate(user=pouzivatel)
        url = reverse("accounts:bug_report_create")

        with self.settings(**_limit_jedna("bug_report")):
            prva = self.client.post(url, {}, format="json")
            druha = self.client.post(url, {}, format="json")

        self.assertNotEqual(prva.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self._over_429(druha)

    def test_vyhladavanie_po_prekroceni_limitu_vrati_vlastny_kod_a_doterajsiu_vetu(
        self,
    ):
        """Druhé vyhľadávanie v okne (ponuky aj globálne): 429 s kódom `search_rate_limited` a vetou o vyhľadávaní."""
        for nazov in ("accounts:search", "accounts:search_global"):
            with self.subTest(koncovy_bod=nazov):
                cache.clear()
                url = reverse(nazov)

                with self.settings(**_limit_jedna("search")):
                    prva = self.client.get(url, {"q": "ab"})
                    druha = self.client.get(url, {"q": "ab"})

                self.assertNotEqual(prva.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
                self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
                telo = druha.json()
                self.assertEqual(telo["error_code"], "search_rate_limited")
                self.assertEqual(telo["error"], VETA_VYHLADAVANIA)
                self.assertEqual(telo["message"], VETA_VYHLADAVANIA)
                self.assertEqual(telo["code"], "RATE_LIMITED")
