"""Všeobecná obálka chýb servera (nález 385, časť 5J, K80, rozhodnutie R112).

Každú chybu, ktorú DRF vie spracovať (400, 401, 403, 404, 405 a ďalšie), zabalí `custom_exception_handler` do obálky
s textom `error` po slovensky. Popri ňom teraz ide aj `error_code`: `invalid_data` pri 400 a `request_failed` pri
ostatných stavoch, aby rozhranie ukázalo preklad v jazyku používateľa. Slovenské vety (`Neplatné údaje`,
`Došlo k chybe pri spracovaní požiadavky`) a staršie polia obálky (`message`, `code`, `details`, `timestamp`,
`validation_errors`) ostali bez zmeny (R112, otázka 2, možnosť A).
"""

import json
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.http import Http404
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    MethodNotAllowed,
    NotAcceptable,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    Throttled,
    UnsupportedMediaType,
    ValidationError,
)
from rest_framework.test import APIRequestFactory, APITestCase

from swaply.middleware import custom_exception_handler, get_error_code

User = get_user_model()

KATALOG_SK = Path(__file__).resolve().parents[2] / "frontend" / "messages" / "sk.json"

TEXT_NEPLATNE_UDAJE = "Neplatné údaje"
TEXT_VSEOBECNA_CHYBA = "Došlo k chybe pri spracovaní požiadavky"

# Stav, výnimka DRF a očakávaný text s kódom obálky.
PRIPADY = (
    (
        400,
        ValidationError({"pole": ["Povinné pole."]}),
        TEXT_NEPLATNE_UDAJE,
        "invalid_data",
    ),
    (400, ValidationError(["Neplatná hodnota."]), TEXT_NEPLATNE_UDAJE, "invalid_data"),
    (401, NotAuthenticated(), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (403, PermissionDenied(), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (404, NotFound(), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (404, Http404(), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (405, MethodNotAllowed("PUT"), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (406, NotAcceptable(), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (415, UnsupportedMediaType("text/plain"), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (429, Throttled(), TEXT_VSEOBECNA_CHYBA, "request_failed"),
    (500, APIException("Chyba servera"), TEXT_VSEOBECNA_CHYBA, "request_failed"),
)


def _pouzivatel(meno):
    """Overený aktívny verejný používateľ s daným menom."""
    return User.objects.create_user(
        username=meno,
        email=f"{meno}@example.com",
        password="StrongPass123",
        is_active=True,
        is_verified=True,
        is_public=True,
    )


class ObalkaSpracovatelaVynimiekTests(APITestCase):
    """`custom_exception_handler` priamo: kód a text obálky podľa stavu a nezmenené staršie polia."""

    def _obalka(self, vynimka):
        """Obálka, ktorú spracovateľ vytvorí pre výnimku (hlásenie do Sentry sa nahradí prázdnymi záplatami)."""
        kontext = {"request": APIRequestFactory().get("/api/skuska/")}
        with (
            patch("swaply.middleware.capture_reportable_exception"),
            patch("swaply.middleware.log_handled_api_exception"),
        ):
            return custom_exception_handler(vynimka, kontext)

    def test_kazda_chyba_nesie_kod_a_text_podla_stavu(self):
        """400 dá `invalid_data` s textom „Neplatné údaje“, ostatné stavy `request_failed` so všeobecnou vetou."""
        for stav, vynimka, text, kod in PRIPADY:
            with self.subTest(stav=stav, vynimka=type(vynimka).__name__):
                odpoved = self._obalka(vynimka)

                self.assertEqual(odpoved.status_code, stav)
                self.assertEqual(odpoved.data["error"], text)
                self.assertEqual(odpoved.data["error_code"], kod)
                self.assertEqual(odpoved.data["message"], text)

    def test_starsie_polia_obalky_ostali_bez_zmeny(self):
        """`code` je trieda HTTP chyby, `details` bez ladenia `None`, `timestamp` je text; kód obálky nie je `code`."""
        for stav, vynimka, _text, kod in PRIPADY:
            with self.subTest(stav=stav, vynimka=type(vynimka).__name__):
                data = self._obalka(vynimka).data

                self.assertEqual(data["code"], get_error_code(stav))
                self.assertNotEqual(data["code"], kod)
                self.assertIsNone(data["details"])
                self.assertIsInstance(data["timestamp"], str)

    def test_validation_errors_su_len_pri_400_so_slovnikom(self):
        """Chyby polí ostávajú v `validation_errors` pri 400 so slovníkom; pri 400 so zoznamom a pri iných stavoch ich niet."""
        s_poliami = self._obalka(ValidationError({"pole": ["Povinné pole."]})).data
        so_zoznamom = self._obalka(ValidationError(["Neplatná hodnota."])).data
        nenajdene = self._obalka(NotFound()).data

        self.assertEqual(s_poliami["validation_errors"], {"pole": ["Povinné pole."]})
        self.assertNotIn("validation_errors", so_zoznamom)
        self.assertNotIn("validation_errors", nenajdene)

    @override_settings(DEBUG=True)
    def test_podrobnosti_su_len_pri_ladeni(self):
        """Pri zapnutom ladení nesie obálka `details` s pôvodnou odpoveďou DRF, kód a text sa nemenia."""
        data = self._obalka(NotFound()).data

        self.assertIn("detail", data["details"])
        self.assertEqual(data["error"], TEXT_VSEOBECNA_CHYBA)
        self.assertEqual(data["error_code"], "request_failed")

    def test_neocakavana_chyba_nie_je_apiexception_a_obalku_nedostane(self):
        """Iná výnimka než z DRF vráti `None`: spracuje ju `GlobalErrorHandlingMiddleware` (kód `server_error`)."""
        self.assertIsNone(self._obalka(ValueError("neočakávaná chyba")))


class ObalkaVReálnychEndpointochTests(APITestCase):
    """Skutočné endpointy: obálka s kódom prejde celým reťazcom DRF, nielen priamym volaním spracovateľa."""

    def setUp(self):
        """Prihlásený používateľ a čistá vyrovnávacia pamäť."""
        cache.clear()
        self.addCleanup(cache.clear)
        self.pouzivatel = _pouzivatel("obalka-chyb")

    def test_zmizly_pouzivatel_pri_otvoreni_konverzacie_dostane_404_s_kodom(self):
        """Otvorenie konverzácie s neexistujúcim používateľom: všeobecné 404 s kódom `request_failed`."""
        self.client.force_authenticate(user=self.pouzivatel)

        odpoved = self.client.post(
            reverse("accounts:messaging_open"),
            {"target_user_id": 987654321},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        telo = odpoved.json()
        self.assertEqual(telo["error"], TEXT_VSEOBECNA_CHYBA)
        self.assertEqual(telo["error_code"], "request_failed")
        self.assertEqual(telo["code"], "NOT_FOUND")

    def test_zmizla_pozvanka_do_skupiny_dostane_404_s_kodom(self):
        """Prijatie pozvánky, ktorá medzitým zmizla: všeobecné 404 s kódom `request_failed`."""
        self.client.force_authenticate(user=self.pouzivatel)

        odpoved = self.client.post(
            reverse(
                "accounts:messaging_group_invitation_response",
                kwargs={"invitation_id": 987654321, "action": "accept"},
            ),
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        telo = odpoved.json()
        self.assertEqual(telo["error"], TEXT_VSEOBECNA_CHYBA)
        self.assertEqual(telo["error_code"], "request_failed")

    def test_nepovolena_metoda_dostane_405_s_kodom(self):
        """GET na endpoint, ktorý prijíma len POST (otvorenie konverzácie): 405 s kódom `request_failed`."""
        self.client.force_authenticate(user=self.pouzivatel)

        odpoved = self.client.get(reverse("accounts:messaging_open"))

        self.assertEqual(odpoved.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        telo = odpoved.json()
        self.assertEqual(telo["error"], TEXT_VSEOBECNA_CHYBA)
        self.assertEqual(telo["error_code"], "request_failed")
        self.assertEqual(telo["code"], "METHOD_NOT_ALLOWED")

    def test_neprihlaseny_pouzivatel_dostane_401_s_kodom(self):
        """Bez prihlásenia: 401 s kódom `request_failed` (rozhranie obnovuje prihlásenie a text samo nezobrazuje)."""
        odpoved = self.client.post(
            reverse("accounts:messaging_open"), {"target_user_id": 1}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_401_UNAUTHORIZED)
        telo = odpoved.json()
        self.assertEqual(telo["error"], TEXT_VSEOBECNA_CHYBA)
        self.assertEqual(telo["error_code"], "request_failed")

    def test_neplatne_telo_dostane_400_s_kodom_a_chybami_poli(self):
        """Prázdne telo: 400 s kódom `invalid_data`, textom „Neplatné údaje“ a chybou poľa v `validation_errors`."""
        self.client.force_authenticate(user=self.pouzivatel)

        odpoved = self.client.post(
            reverse("accounts:messaging_open"), {}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        telo = odpoved.json()
        self.assertEqual(telo["error"], TEXT_NEPLATNE_UDAJE)
        self.assertEqual(telo["error_code"], "invalid_data")
        self.assertIn("target_user_id", telo["validation_errors"])


class KatalogVseobecnychChybTests(APITestCase):
    """Slovenský katalóg frontendu opakuje presné vety obálky (preklady ostatných jazykov z nich vychádzajú)."""

    def test_slovensky_katalog_obsahuje_vety_obalky(self):
        """`apiErrors.invalid_data` a `apiErrors.request_failed` sa zhodujú s textom, ktorý posiela server."""
        katalog = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]

        self.assertEqual(katalog["invalid_data"], TEXT_NEPLATNE_UDAJE)
        self.assertEqual(katalog["request_failed"], TEXT_VSEOBECNA_CHYBA)
