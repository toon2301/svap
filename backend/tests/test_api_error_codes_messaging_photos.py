"""Dôvody odmietnutia fotky v správe (nález 385, časť 5D, K80, R112).

Fotku správy kontroluje `validate_image_file`. Odmietnutú fotku server pošle ako `error` s `error_code` (pri veľkosti
a prípone aj s `error_params`) a bez `validation_errors.image`, aby frontend ukázal preklad podľa kódu a nie slovenský
text. Slovenské vety sa nemenia a kódy sú tie isté, aké fotky už majú v katalógoch (`apiErrors`). Predvolené chyby poľa
`image`, ktoré posiela DRF (súbor, ktorý nie je obrázok, prázdny súbor, neznáma prípona), sa od K81 premenia na tie isté
kódy (podrobné testy sú v `test_api_error_codes_image_defaults.py`); chýbajúci text aj fotka ostáva v obálke
`invalid_data` ako doteraz.
"""

import io
import json
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.exceptions import ErrorDetail, ValidationError
from rest_framework.test import APITestCase

from messaging.api.message_image_errors import message_image_rejection
from messaging.api.serializers import SendMessageSerializer
from messaging.models import Conversation, Message
from messaging.services.conversations import open_or_create_direct_conversation
from swaply.test.image_samples import NOT_AN_IMAGE, make_image

User = get_user_model()

KATALOG_SK = Path(__file__).resolve().parents[2] / "frontend" / "messages" / "sk.json"

POVOLENE_PRIPONY = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif"]
POVOLENE_PRIPONY_TEXT = ".jpg, .jpeg, .png, .gif, .webp, .heic, .heif"

TEXT_MODERACIA_ODMIETLA = "Fotka nebola prijatá kvôli nevhodnému obsahu."
TEXT_MODERACIA_ZLYHALA = "Kontrola bezpečnosti obrázka zlyhala, skúste neskôr."
TEXT_NEPLATNY_OBSAH = "Súbor nie je platný obrázok (neznámy alebo poškodený formát)."


def _pouzivatel(meno):
    """Overený aktívny verejný používateľ."""
    return User.objects.create_user(
        username=meno,
        email=f"{meno}@example.com",
        password="StrongPass123",
        is_active=True,
        is_verified=True,
        is_public=True,
    )


def _png(navyse=0):
    """Bajty malého platného PNG; `navyse` pridá nulové bajty na koniec (zväčší súbor, obrázok ostane čitateľný)."""
    buffer = io.BytesIO()
    Image.new("RGB", (16, 16), (1, 2, 3)).save(buffer, format="PNG")
    return buffer.getvalue() + b"\0" * navyse


def _katalog_sk():
    """Slovenský katalóg `apiErrors` z frontendu."""
    return json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]


@override_settings(
    SAFESEARCH_ENABLED=False,
    DEBUG=False,
    IMAGE_MAX_SIZE_MB=5,
    ALLOWED_IMAGE_EXTENSIONS=POVOLENE_PRIPONY,
    RATE_LIMITING_ENABLED=False,
)
class OdmietnutaFotkaSpravyTests(APITestCase):
    """Odoslanie správy a začatie konverzácie s fotkou, ktorú odmietla kontrola súboru."""

    def setUp(self):
        """Dvaja používatelia, priama konverzácia, vypnuté odosielanie push správ a dočasné úložisko fotiek."""
        cache.clear()
        self.addCleanup(cache.clear)
        push = patch(
            "messaging.services.push_enqueue.deliver_message_push_task.delay",
            return_value=None,
        )
        push.start()
        self.addCleanup(push.stop)
        priecinok = tempfile.TemporaryDirectory()
        self.addCleanup(priecinok.cleanup)
        media = override_settings(MEDIA_ROOT=priecinok.name)
        media.enable()
        self.addCleanup(media.disable)
        self.prvy = _pouzivatel("fotky-sprav-prvy")
        self.druhy = _pouzivatel("fotky-sprav-druhy")
        self.konverzacia = open_or_create_direct_conversation(
            actor=self.prvy, target=self.druhy
        ).conversation
        self.client.force_authenticate(user=self.prvy)
        self.url_odoslania = reverse(
            "accounts:messaging_send_message",
            kwargs={"conversation_id": self.konverzacia.id},
        )
        self.url_zaciatku = reverse("accounts:messaging_send_direct_message")

    def _odosli(self, nazov, obsah, **polia):
        """Odošle správu s daným súborom ako fotkou (multipart); `polia` pridajú ďalšie polia formulára."""
        fotka = SimpleUploadedFile(
            nazov, obsah, content_type="application/octet-stream"
        )
        return self.client.post(
            self.url_odoslania, {"image": fotka, **polia}, format="multipart"
        )

    def _over_odmietnutie(self, odpoved, kod, text, parametre=None):
        """Overí telo odmietnutia: `error`, `error_code`, voliteľné `error_params` a nič iné (hlavne bez `validation_errors`)."""
        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        ocakavane = {"error": text, "error_code": kod}
        if parametre:
            ocakavane["error_params"] = parametre
        self.assertEqual(odpoved.json(), ocakavane)
        self.assertEqual(Message.objects.count(), 0)

    def test_nepovoleny_typ_vrati_kod_a_zoznam_pripon(self):
        """BMP (Pillow ho číta, aplikácia ho neprijíma): `image_type_not_allowed` s povolenými príponami v parametroch."""
        odpoved = self._odosli("fotka.bmp", make_image("BMP"))

        self._over_odmietnutie(
            odpoved,
            "image_type_not_allowed",
            f"Neplatný typ súboru. Povolené sú: {POVOLENE_PRIPONY_TEXT}.",
            {"allowed": POVOLENE_PRIPONY_TEXT},
        )

    def test_prilis_velka_fotka_vrati_kod_a_najvacsiu_velkost(self):
        """Fotka nad limitom: `image_too_large` s číslom z nastavenia (nie pevne 5)."""
        with self.settings(IMAGE_MAX_SIZE_MB=1):
            odpoved = self._odosli("fotka.png", _png(navyse=2 * 1024 * 1024))

        self._over_odmietnutie(
            odpoved,
            "image_too_large",
            "Obrázok je príliš veľký. Maximálna veľkosť je 1MB.",
            {"max_mb": 1},
        )

    def test_nepovoleny_obsah_pod_priponou_jpg_vrati_kod(self):
        """TIFF schovaný pod `.jpg`: `image_invalid_content` bez parametrov."""
        odpoved = self._odosli("fotka.jpg", make_image("TIFF"))

        self._over_odmietnutie(odpoved, "image_invalid_content", TEXT_NEPLATNY_OBSAH)

    def test_moderacia_odmietla_fotku_vrati_kod(self):
        """Moderácia odmietne nevhodný obsah: `image_moderation_rejected`."""
        with (
            self.settings(SAFESEARCH_ENABLED=True),
            patch(
                "swaply.image_moderation.check_image_safety",
                side_effect=DjangoValidationError(
                    TEXT_MODERACIA_ODMIETLA, code="image_moderation_rejected"
                ),
            ),
        ):
            odpoved = self._odosli("fotka.png", _png())

        self._over_odmietnutie(
            odpoved, "image_moderation_rejected", TEXT_MODERACIA_ODMIETLA
        )

    def test_zlyhanie_moderacie_vrati_kod(self):
        """Kontrola bezpečnosti zlyhala (fail-closed): `image_moderation_failed`."""
        with (
            self.settings(SAFESEARCH_ENABLED=True),
            patch(
                "swaply.image_moderation.check_image_safety",
                side_effect=DjangoValidationError(
                    TEXT_MODERACIA_ZLYHALA, code="image_moderation_failed"
                ),
            ),
        ):
            odpoved = self._odosli("fotka.png", _png())

        self._over_odmietnutie(
            odpoved, "image_moderation_failed", TEXT_MODERACIA_ZLYHALA
        )

    def test_odmietnuta_fotka_s_textom_vrati_rovnaku_odpoved(self):
        """Text správy odmietnutie fotky nezmení: fotka sa kontroluje aj vtedy, keď správa nesie text."""
        odpoved = self._odosli("fotka.jpg", make_image("TIFF"), text="Ahoj")

        self._over_odmietnutie(odpoved, "image_invalid_content", TEXT_NEPLATNY_OBSAH)

    def test_zaciatok_konverzacie_s_odmietnutou_fotkou_vrati_rovnaku_odpoved(self):
        """Prvá správa s fotkou (začiatok priamej konverzácie) dostane rovnaké telo a konverzácia nevznikne."""
        treti = _pouzivatel("fotky-sprav-treti")
        fotka = SimpleUploadedFile(
            "fotka.bmp", make_image("BMP"), content_type="application/octet-stream"
        )
        pocet_konverzacii = Conversation.objects.count()

        odpoved = self.client.post(
            self.url_zaciatku,
            {"target_user_id": treti.id, "image": fotka},
            format="multipart",
        )

        self._over_odmietnutie(
            odpoved,
            "image_type_not_allowed",
            f"Neplatný typ súboru. Povolené sú: {POVOLENE_PRIPONY_TEXT}.",
            {"allowed": POVOLENE_PRIPONY_TEXT},
        )
        self.assertEqual(Conversation.objects.count(), pocet_konverzacii)

    def test_vety_a_kody_sedia_so_slovenskym_katalogom(self):
        """Text odmietnutia je slovenská veta z katalógu s dosadenými parametrami (rovnaká ako doteraz)."""
        katalog = _katalog_sk()
        with self.settings(IMAGE_MAX_SIZE_MB=1):
            velka = self._odosli("fotka.png", _png(navyse=2 * 1024 * 1024)).json()
        typ = self._odosli("fotka.bmp", make_image("BMP")).json()
        obsah = self._odosli("fotka.jpg", make_image("TIFF")).json()

        self.assertEqual(
            velka["error"], katalog["image_too_large"].format(**velka["error_params"])
        )
        self.assertEqual(
            typ["error"],
            katalog["image_type_not_allowed"].format(**typ["error_params"]),
        )
        self.assertEqual(obsah["error"], katalog["image_invalid_content"])
        self.assertEqual(TEXT_MODERACIA_ODMIETLA, katalog["image_moderation_rejected"])
        self.assertEqual(TEXT_MODERACIA_ZLYHALA, katalog["image_moderation_failed"])

    def test_platna_fotka_sa_odosle(self):
        """Platná fotka prejde kontrolou a správa sa uloží (cesta bez odmietnutia sa nezmenila)."""
        odpoved = self._odosli("fotka.png", _png())

        self.assertEqual(odpoved.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Message.objects.count(), 1)

    def test_subor_ktory_nie_je_obrazok_vrati_kod_obsahu_fotky(self):
        """Súbor, ktorý nie je obrázok (predvolená chyba DRF `invalid_image`): `image_invalid_content` ako pri nepovolenom obsahu."""
        odpoved = self._odosli("fotka.jpg", NOT_AN_IMAGE)

        self._over_odmietnutie(odpoved, "image_invalid_content", TEXT_NEPLATNY_OBSAH)

    def test_prazdny_subor_a_neznama_pripona_vratia_kody_fotiek(self):
        """Prázdny súbor (`empty`) je `image_invalid_content`, prípona, ktorú nepozná Pillow (`invalid_extension`), `image_type_not_allowed`."""
        self._over_odmietnutie(
            self._odosli("fotka.jpg", b""), "image_invalid_content", TEXT_NEPLATNY_OBSAH
        )
        self._over_odmietnutie(
            self._odosli("fotka.txt", _png()),
            "image_type_not_allowed",
            f"Neplatný typ súboru. Povolené sú: {POVOLENE_PRIPONY_TEXT}.",
            {"allowed": POVOLENE_PRIPONY_TEXT},
        )

    def test_sprava_bez_textu_aj_fotky_ostava_v_obalke_invalid_data(self):
        """Prázdna správa (ani text, ani fotka) sa nemení: obálka `invalid_data` bez `error_params`."""
        odpoved = self.client.post(self.url_odoslania, {"text": "  "}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        telo = odpoved.json()
        self.assertEqual(telo["error_code"], "invalid_data")
        self.assertIn("non_field_errors", telo["validation_errors"])
        self.assertNotIn("error_params", telo)

    def test_serializer_nesie_kod_validatora_pri_poli_image(self):
        """Serializér správy drží kód z validátora pri texte chyby poľa `image` (podľa neho pohľad odpovedá)."""
        fotka = SimpleUploadedFile(
            "fotka.bmp", make_image("BMP"), content_type="image/bmp"
        )
        serializer = SendMessageSerializer(data={"image": fotka})

        self.assertFalse(serializer.is_valid())
        self.assertEqual(
            [chyba.code for chyba in serializer.errors["image"]],
            ["image_type_not_allowed"],
        )

    def test_odmietnutie_pouziva_len_znamy_kod_fotky(self):
        """Chyba poľa `image` s iným kódom než kódy fotiek sa nepremení na `error_code`, ale vyhodí sa ako doteraz."""

        class SerializerSNeznamouChybou:
            """Serializér s chybou poľa `image`, ktorej kód aplikácia nepozná (napr. `no_name`)."""

            errors = {"image": [ErrorDetail("Nepoznaná chyba.", code="no_name")]}

            def is_valid(self):
                """Dvojník vždy odmietne validáciu, aby `message_image_rejection` dostalo chybu s neznámym kódom."""
                return False

        with self.assertRaises(ValidationError) as kontext:
            message_image_rejection(SerializerSNeznamouChybou())

        self.assertEqual(kontext.exception.get_codes(), {"image": ["no_name"]})
