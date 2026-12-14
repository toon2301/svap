"""Chybové kódy kontaktného formulára (nález 385, časť 5G, K80, R112).

Chyby polí (400) ostávajú ako doteraz (`{"message": [text]}`) a navyše nesú `error_codes` s kódmi, podľa ktorých
frontend ukáže vetu v jazyku rozhrania: prázdna správa, správa len z medzier a správa po vyčistení prázdna
`contact_message_required`, správa nad 2000 znakov `contact_message_too_long`, neplatná adresa `email_invalid` (kód
z validátora e-mailu). Zlyhanie odoslania e-mailu (500)
nesie `error_code: "contact_send_failed"`. Úspešná odpoveď a odpoveď na vyplnenú pascu (honeypot) sa nemenia.

Zlyhanie odoslania nesmie do logu ani do Sentry poslať adresu odosielateľa ani text správy (nález 418, K83, R116).
"""

import json
import logging
from unittest.mock import patch

import sentry_sdk
from django.core import mail
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from sentry_sdk.integrations.django import DjangoIntegration

from accounts import contact_serializers

POTVRDENIE = {"message": "Ďakujeme. Vaša správa bola odoslaná."}


@override_settings(
    CAPTCHA_ENABLED=False,
    RATE_LIMITING_ENABLED=False,
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    SUPPORT_EMAIL="podpora@example.com",
)
class KontaktneChybyTests(APITestCase):
    """Kontaktný formulár: kódy chýb polí a chyby odoslania."""

    def setUp(self):
        """Adresa kontaktného formulára a základná platná požiadavka."""
        self.url = reverse("contact")
        self.platna = {
            "email": "meno@example.com",
            "message": "Potrebujem pomoc s účtom.",
        }

    def _posli(self, **zmeny):
        """Odošle platnú požiadavku s prepísanými poľami."""
        return self.client.post(self.url, {**self.platna, **zmeny}, format="json")

    def test_sprava_po_vycisteni_prazdna_vrati_kod_a_nic_neodosle(self):
        """Správa zložená len z tagov sa po čistení vyprázdni: 400 s kódom `contact_message_required`."""
        for text in ("<script></script>", "<div></div>", "   <br>  "):
            with self.subTest(sprava=text):
                odpoved = self._posli(message=text)

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                telo = odpoved.json()
                self.assertEqual(telo["message"], ["Správa je povinná."])
                self.assertEqual(
                    telo["error_codes"], {"message": ["contact_message_required"]}
                )
        self.assertEqual(len(mail.outbox), 0)

    def test_prazdna_sprava_a_sprava_len_z_medzier_vrati_kod_a_nic_neodosle(self):
        """Prázdna správa aj správa len z medzier a bielych znakov: 400 s kódom `contact_message_required`, nie `blank`."""
        for text in ("", "   ", "\t \n ", " "):
            with self.subTest(dlzka=len(text)):
                odpoved = self._posli(message=text)

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                telo = odpoved.json()
                self.assertEqual(telo["message"], ["Správa je povinná."])
                self.assertEqual(
                    telo["error_codes"], {"message": ["contact_message_required"]}
                )
        self.assertEqual(len(mail.outbox), 0)

    def test_pole_spravy_ostava_povinne_chybajuci_kluc_aj_null(self):
        """Povolenie prázdneho reťazca nerobí pole voliteľným: chýbajúci kľúč aj `null` sa odmietnu a nič sa neodošle."""
        telo_bez_spravy = {"email": "meno@example.com"}
        telo_s_null = {"email": "meno@example.com", "message": None}
        for nazov, telo in (("bez_kluca", telo_bez_spravy), ("null", telo_s_null)):
            with self.subTest(pripad=nazov):
                odpoved = self.client.post(self.url, telo, format="json")

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn("message", odpoved.json())
        self.assertEqual(len(mail.outbox), 0)

    def test_sprava_nad_dvetisic_znakov_vrati_kod_a_nic_neodosle(self):
        """Správa s 2001 znakmi: 400 s kódom `contact_message_too_long` a doterajšou vetou po slovensky."""
        odpoved = self._posli(message="a" * 2001)

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        telo = odpoved.json()
        self.assertEqual(telo["message"], ["Správa môže mať maximálne 2000 znakov."])
        self.assertEqual(telo["error_codes"], {"message": ["contact_message_too_long"]})
        self.assertEqual(len(mail.outbox), 0)

    def test_hranica_dvetisic_znakov_prejde_aj_s_medzerami_okolo(self):
        """Správa s presne 2000 znakmi (aj s medzerami okolo, ktoré sa orežú) sa odošle."""
        for text in ("a" * 2000, "  " + "a" * 2000 + "  "):
            with self.subTest(dlzka=len(text)):
                mail.outbox.clear()
                odpoved = self._posli(message=text)

                self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
                self.assertEqual(len(mail.outbox), 1)

    def test_velmi_dlha_sprava_sa_odmietne_pred_cistenim_cez_bleach(self):
        """Kontrola dĺžky ide pred čistením, takže obrovská správa nezaťaží `bleach` (ochrana pred zahltením)."""
        with patch.object(contact_serializers.bleach, "clean") as cistenie:
            odpoved = self._posli(message="a" * 300_000)

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            odpoved.json()["error_codes"], {"message": ["contact_message_too_long"]}
        )
        cistenie.assert_not_called()

    def test_neplatny_email_vrati_kod_z_validatora(self):
        """Adresa, ktorú validátor e-mailu odmietne (napr. diakritika v doméne), nesie jeho kód `email_invalid`."""
        for adresa in ("not-an-email", "meno@škola.sk"):
            with self.subTest(adresa=adresa):
                odpoved = self._posli(email=adresa)

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                telo = odpoved.json()
                self.assertEqual(telo["email"], ["Zadajte platnú emailovú adresu"])
                self.assertEqual(telo["error_codes"], {"email": ["email_invalid"]})
        self.assertEqual(len(mail.outbox), 0)

    def test_zlyhanie_odoslania_vrati_500_s_kodom(self):
        """Zlyhanie odoslania e-mailu: 500 s doterajšou vetou a `error_code` `contact_send_failed`."""
        with patch(
            "accounts.views.contact._send_contact_email",
            side_effect=Exception("chyba odoslania"),
        ):
            odpoved = self._posli()

        self.assertEqual(odpoved.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertEqual(
            odpoved.json(),
            {
                "error": "Chyba pri odosielaní správy. Skúste to neskôr.",
                "error_code": "contact_send_failed",
            },
        )

    def test_zlyhanie_zaznamena_len_typ_vynimky_bez_textu_a_tracebacku(self):
        """Log zlyhania nesie len typ výnimky, nie jej text ani traceback (nález 418, vzor `79e57b86`)."""
        citlivy_text = "citlivy-test@example.invalid"
        with patch(
            "accounts.views.contact._send_contact_email",
            side_effect=RuntimeError(citlivy_text),
        ):
            with self.assertLogs("accounts.views.contact", level="ERROR") as zaznamy:
                odpoved = self._posli()

        self.assertEqual(odpoved.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertEqual(len(zaznamy.records), 1)
        zaznam = zaznamy.records[0]
        self.assertIsNone(zaznam.exc_info)
        self.assertEqual(zaznam.exception_type, "RuntimeError")
        naformatovany = logging.Formatter().format(zaznam)
        self.assertIn("RuntimeError", naformatovany)
        self.assertNotIn(citlivy_text, naformatovany)
        self.assertNotIn("Traceback", naformatovany)

    def test_zlyhanie_neposle_do_sentry_email_ani_text_spravy(self):
        """Skutočná Sentry udalosť zo zlyhania nesmie niesť adresu ani text správy (nález 418).

        Vlastný klient s rovnakými nastaveniami ako produkcia (`settings.py`, nález 418) a `transport`, ktorý
        udalosť len uloží do zoznamu namiesto odoslania; izolovaný scope nemení globálny stav SDK.
        """
        events = []
        client = sentry_sdk.Client(
            dsn="https://public@example.invalid/1",
            transport=events.append,
            integrations=[DjangoIntegration(cache_spans=True)],
            send_default_pii=False,
            include_local_variables=False,
            max_request_body_size="never",
        )
        self.addCleanup(client.close)
        citlivy_email = "citlivy-udalost@example.invalid"
        citliva_sprava = (
            "Neopakovateľný text správy pre test úniku do Sentry (nález 418)."
        )

        with sentry_sdk.isolation_scope() as scope:
            scope.set_client(client)
            with patch(
                "accounts.views.contact._send_contact_email",
                # Text výnimky nesie adresu naschvál (napr. chyba knižnice na odosielanie môže adresu príjemcu
                # zopakovať vo svojej správe) – `include_local_variables` ju v premenných neukáže, ale samotnú
                # hodnotu výnimky skryje až to, že sa `exc_info` do logu vôbec neposiela (oprava v `contact.py`).
                side_effect=RuntimeError(f"SMTP odmietlo adresu {citlivy_email}"),
            ):
                odpoved = self._posli(email=citlivy_email, message=citliva_sprava)

        self.assertEqual(odpoved.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertEqual(len(events), 1)
        # ensure_ascii=False: s predvoleným True by sa diakritika v citliva_sprava zapísala
        # ako únikové \uXXXX sekvencie a nasledujúca asercia by prešla aj pri skutočnom úniku.
        text_udalosti = json.dumps(events[0], ensure_ascii=False)
        self.assertNotIn(citlivy_email, text_udalosti)
        self.assertNotIn(citliva_sprava, text_udalosti)

    def test_uspech_a_vyplnena_pasca_ostavaju_bez_zmeny(self):
        """Úspešné odoslanie aj vyplnená pasca (honeypot) vrátia rovnakú odpoveď 200 bez chybového kódu."""
        uspech = self._posli()
        pasca = self._posli(website="https://spam.example.com")

        self.assertEqual(uspech.status_code, status.HTTP_200_OK)
        self.assertEqual(uspech.json(), POTVRDENIE)
        self.assertEqual(pasca.status_code, status.HTTP_200_OK)
        self.assertEqual(pasca.json(), POTVRDENIE)
        self.assertEqual(len(mail.outbox), 1)
