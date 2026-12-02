"""Chybové kódy pri nahrávaní fotiek ponúk a portfólia (nález 385, 3. oblasť, R96).

Každá chyba z týchto koncových bodov nesie popri texte `error` aj stabilný kód `error_code`, podľa ktorého
frontend zobrazí preklad v jazyku rozhrania. Texty s číslom (najväčšia veľkosť fotky) nesú aj `error_params`.
Slovenský text ostáva rovnaký ako doteraz; zmenili sa len texty portfólia, ktoré boli bez diakritiky
(„Neplatny typ suboru.“), a text odmietnutia moderáciou vo validátore („Obrázok bol zamietnutý…“ je teraz
rovnaký ako pri nahrávaní cez úložisko).
"""

import json
import re
import unittest
from io import BytesIO
from pathlib import Path
from unittest.mock import Mock, patch

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from accounts import api_errors
from accounts.avatar_images import prepare_avatar_upload
from accounts.models import OfferedSkill, OfferedSkillImage
from accounts.offer_image_upload import prepare_offer_image_upload
from portfolio.local_upload import make_local_upload_fields
from portfolio.models import PortfolioImage, PortfolioItem
from swaply.image_moderation import check_image_safety
from swaply.staged_image_moderation import ModerationRejectedError, _decode_to_webp
from swaply.validators import validate_image_file

User = get_user_model()

MESSAGES_DIR = Path(__file__).resolve().parents[3] / "frontend" / "messages"
JAZYKY = ("sk", "cs", "pl", "en", "de", "hu")
ZASTUPNY_ZNAK = re.compile(r"\{(\w+)\}")

TEXT_MODERACIE = "Fotka nebola prijatá kvôli nevhodnému obsahu."
TEXT_KONTROLY = "Kontrola bezpečnosti obrázka zlyhala, skúste neskôr."
TEXT_OBSAHU = "Súbor nie je platný obrázok (neznámy alebo poškodený formát)."
TEXT_NECITATELNY = "Obrázok sa nepodarilo spracovať. Skúste iný formát."


def _platny_jpeg(nazov="foto.jpg"):
    """Platný malý JPEG, ktorý prejde kontrolou obsahu."""
    buf = BytesIO()
    Image.new("RGB", (16, 16), (0, 128, 255)).save(buf, "JPEG")
    return SimpleUploadedFile(nazov, buf.getvalue(), content_type="image/jpeg")


def _s3(*, head=None):
    """Atrapa S3 klienta: podpísaný POST a údaje o nahranom súbore."""
    s3 = Mock()
    s3.generate_presigned_post.return_value = {"url": "https://upload.example", "fields": {"key": "value"}}
    s3.head_object.return_value = head or {"ContentLength": 1024, "ContentType": "image/jpeg"}
    return s3


class PomocnikyOdpovediFotiekTests(SimpleTestCase):
    """Pomocníci z `accounts/api_errors.py`, ktoré používajú fotky ponúk a portfólia."""

    def test_parametre_idu_ako_error_params(self):
        """Odpoveď s `params` nesie `error_params` vedľa textu a kódu."""
        response = api_errors.error_response(
            "Text 5MB.", "image_too_large", status.HTTP_400_BAD_REQUEST, params={"max_mb": 5}
        )
        self.assertEqual(
            response.data,
            {"error": "Text 5MB.", "error_code": "image_too_large", "error_params": {"max_mb": 5}},
        )

    def test_bez_parametrov_pole_error_params_chyba(self):
        """Odpoveď bez parametrov (alebo s prázdnymi) nemá `error_params`, tvar ostáva ako doteraz."""
        for params in (None, {}):
            with self.subTest(params=params):
                response = api_errors.error_response("Text.", "kod", status.HTTP_400_BAD_REQUEST, params=params)
                self.assertEqual(response.data, {"error": "Text.", "error_code": "kod"})

    def test_parametre_su_kopia_a_extra_pole_ostava(self):
        """`extra` sa pridá vedľa chyby a zmena pôvodného slovníka parametrov odpoveď nezmení."""
        params = {"max_mb": 5}
        response = api_errors.error_response("T.", "k", status.HTTP_400_BAD_REQUEST, params=params, verified=False)
        params["max_mb"] = 99
        self.assertEqual(response.data["error_params"], {"max_mb": 5})
        self.assertIs(response.data["verified"], False)

    def test_odmietnutie_moderaciou_nesie_stary_aj_novy_kod(self):
        """Okno ponúk číta staršie `code`, preklad číta `error_code`; obe majú rovnakú hodnotu."""
        response = api_errors.moderation_rejected_response(ModerationRejectedError())
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {"error": TEXT_MODERACIE, "error_code": "image_moderation_rejected", "code": "image_moderation_rejected"},
        )

    def test_vynimka_moderacie_ma_predvoleny_kod_nevhodneho_obsahu(self):
        """Bez vlastného kódu ide o nevhodný obsah, ako doteraz."""
        self.assertEqual(ModerationRejectedError().code, "image_moderation_rejected")
        self.assertEqual(ModerationRejectedError.code, "image_moderation_rejected")

    def test_vynimka_s_vlastnym_kodom_ho_nesie_len_na_instancii(self):
        """Kód nečitateľnej fotky sa nastaví len tej výnimke, ktorá ho dostala; trieda a ďalšie výnimky ostanú."""
        necitatelna = ModerationRejectedError(TEXT_NECITATELNY, code="image_decode_failed")
        self.assertEqual(necitatelna.code, "image_decode_failed")
        self.assertEqual(ModerationRejectedError.code, "image_moderation_rejected")
        self.assertEqual(ModerationRejectedError().code, "image_moderation_rejected")

    def test_odpoved_necitatelnej_fotky_nesie_jej_kod_v_oboch_poliach(self):
        """`error_code` aj staršie `code` majú kód nečitateľnej fotky, nie kód moderácie."""
        response = api_errors.moderation_rejected_response(
            ModerationRejectedError(TEXT_NECITATELNY, code="image_decode_failed")
        )
        self.assertEqual(
            response.data,
            {"error": TEXT_NECITATELNY, "error_code": "image_decode_failed", "code": "image_decode_failed"},
        )

    def test_nepodporovany_alebo_poskodeny_obrazok_dava_kod_image_decode_failed(self):
        """Obrázok, ktorý sa nedá prečítať, sa odmietne s vlastným kódom a staging objekt sa zmaže."""
        s3 = Mock()
        with self.assertRaises(ModerationRejectedError) as ctx:
            _decode_to_webp(b"nie je obrazok", s3, "test-bucket", "uploads/offers/1/foto.jpg")
        self.assertEqual(ctx.exception.code, "image_decode_failed")
        self.assertEqual(ctx.exception.user_message, TEXT_NECITATELNY)
        s3.delete_object.assert_called_once_with(Bucket="test-bucket", Key="uploads/offers/1/foto.jpg")

    def test_odmietnutie_moderaciou_berie_text_z_vynimky(self):
        """Vlastný text výnimky (`user_message`) sa pošle nezmenený."""
        response = api_errors.moderation_rejected_response(ModerationRejectedError("Iný text."))
        self.assertEqual(response.data["error"], "Iný text.")

    def test_chyba_z_django_vynimky_ma_prvy_text_a_jeho_kod(self):
        """Namiesto `str(výnimka)` (`['text']`) ide čistý text a kód výnimky."""
        exc = DjangoValidationError("Text chyby.", code="image_too_large")
        response = api_errors.django_error_response(exc, status.HTTP_400_BAD_REQUEST, "predvoleny")
        self.assertEqual(response.data, {"error": "Text chyby.", "error_code": "image_too_large"})
        self.assertNotIn("[", response.data["error"])

    def test_chyba_z_django_vynimky_bez_kodu_dostane_predvoleny_kod(self):
        """Výnimka bez kódu dostane kód určený volajúcim."""
        response = api_errors.django_error_response(
            DjangoValidationError("Text."), status.HTTP_400_BAD_REQUEST, "image_invalid_content"
        )
        self.assertEqual(response.data["error_code"], "image_invalid_content")

    def test_chyba_z_django_vynimky_s_viac_textami_vezme_prvy(self):
        """Zoznam textov dá prvý z nich."""
        exc = DjangoValidationError(["Prvý text.", "Druhý text."])
        response = api_errors.django_error_response(exc, status.HTTP_400_BAD_REQUEST, "kod")
        self.assertEqual(response.data["error"], "Prvý text.")

    def test_chyba_z_django_vynimky_zachova_stavovy_kod(self):
        """Stavový kód z volania sa použije."""
        response = api_errors.django_error_response(
            DjangoValidationError("T.", code="k"), status.HTTP_500_INTERNAL_SERVER_ERROR, "d"
        )
        self.assertEqual(response.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)


class ValidatorFotiekKodyTests(SimpleTestCase):
    """`validate_image_file`, kontrola moderácie a príprava fotiek: každé odmietnutie nesie kód."""

    def _kod_a_text(self, volanie):
        """Zavolá `volanie`, ktoré musí vyhodiť `ValidationError`, a vráti jeho kód a text."""
        with self.assertRaises(DjangoValidationError) as ctx:
            volanie()
        return ctx.exception.code, ctx.exception.messages[0]

    @override_settings(IMAGE_MAX_SIZE_MB=1)
    def test_prilis_velka_fotka_ma_kod_a_text_s_cislom(self):
        """Fotka nad limitom z nastavení: kód `image_too_large` a text s dosadeným číslom."""
        subor = SimpleUploadedFile("velka.jpg", b"0" * (1024 * 1024 + 1), content_type="image/jpeg")
        kod, text = self._kod_a_text(lambda: validate_image_file(subor))
        self.assertEqual(kod, "image_too_large")
        self.assertEqual(text, "Obrázok je príliš veľký. Maximálna veľkosť je 1MB.")

    @override_settings(ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".png"])
    def test_nepovoleny_typ_ma_kod_a_zoznam_pripon_v_texte(self):
        """Typ mimo povolených: kód `image_type_not_allowed` a text so zoznamom povolených prípon."""
        subor = SimpleUploadedFile("program.exe", b"MZ", content_type="application/octet-stream")
        kod, text = self._kod_a_text(lambda: validate_image_file(subor))
        self.assertEqual(kod, "image_type_not_allowed")
        self.assertEqual(text, "Neplatný typ súboru. Povolené sú: .jpg, .png.")

    def test_obsah_ktory_nie_je_obrazok_ma_kod(self):
        """Prípona .jpg, ale obsah spustiteľného súboru: kód `image_invalid_content`."""
        subor = SimpleUploadedFile("falosne.jpg", b"MZ" + b"\x00" * 64, content_type="image/jpeg")
        kod, text = self._kod_a_text(lambda: validate_image_file(subor))
        self.assertEqual(kod, "image_invalid_content")
        self.assertEqual(text, TEXT_OBSAHU)

    @override_settings(SAFESEARCH_ENABLED=True, SAFESEARCH_FAIL_OPEN=False, DEBUG=False)
    def test_zlyhanie_kontroly_bezpecnosti_pri_zakazanom_prepusteni_ma_kod(self):
        """Technická chyba kontroly pri `SAFESEARCH_FAIL_OPEN=False` fotku odmietne s kódom `image_moderation_failed`."""
        with patch("swaply.image_moderation.check_image_safety", side_effect=RuntimeError("výpadok")):
            kod, text = self._kod_a_text(lambda: validate_image_file(_platny_jpeg()))
        self.assertEqual(kod, "image_moderation_failed")
        self.assertEqual(text, TEXT_KONTROLY)

    @override_settings(SAFESEARCH_ENABLED=True, SAFESEARCH_FAIL_OPEN=True, DEBUG=False)
    def test_zlyhanie_kontroly_bezpecnosti_pri_povolenom_prepusteni_fotku_prepusti(self):
        """Pri `SAFESEARCH_FAIL_OPEN=True` ostáva správanie ako doteraz: fotka prejde, nič sa nehlási."""
        with patch("swaply.image_moderation.check_image_safety", side_effect=RuntimeError("výpadok")):
            subor = _platny_jpeg()
            self.assertIs(validate_image_file(subor), subor)

    @override_settings(
        SAFESEARCH_ENABLED=True,
        SAFESEARCH_FAIL_OPEN=False,
        SAFESEARCH_MIN_ADULT="VERY_LIKELY",
        SAFESEARCH_MIN_VIOLENCE="VERY_LIKELY",
        SAFESEARCH_MIN_RACY="LIKELY",
    )
    def test_nevhodny_obsah_ma_kod_a_rovnaky_text_ako_pri_nahravani_cez_uloziste(self):
        """Moderácia odmietne fotku textom, ktorý je rovnaký ako pri nahrávaní cez úložisko."""
        anotacia = Mock(adult=5, violence=1, racy=1)
        odpoved = Mock(error=Mock(message=""), safe_search_annotation=anotacia)
        klient = Mock()
        klient.safe_search_detection.return_value = odpoved
        with patch("swaply.image_moderation._get_client", return_value=klient):
            kod, text = self._kod_a_text(lambda: check_image_safety(BytesIO(b"obrazok")))
        self.assertEqual(kod, "image_moderation_rejected")
        self.assertEqual(text, TEXT_MODERACIE)
        self.assertEqual(text, ModerationRejectedError().user_message)

    @override_settings(SAFESEARCH_ENABLED=True, SAFESEARCH_FAIL_OPEN=False, DEBUG=False, SAFESEARCH_DEBUG_LOG=False)
    def test_zlyhanie_klienta_moderacie_ma_kod_image_moderation_failed(self):
        """Výnimka klienta pri `SAFESEARCH_FAIL_OPEN=False`: kód `image_moderation_failed` a text bez technických údajov."""
        with patch("swaply.image_moderation._get_client", side_effect=RuntimeError("tajný údaj")):
            kod, text = self._kod_a_text(lambda: check_image_safety(BytesIO(b"obrazok")))
        self.assertEqual(kod, "image_moderation_failed")
        self.assertEqual(text, TEXT_KONTROLY)

    def test_poskodena_fotka_ponuky_ma_kod(self):
        """Fotka ponuky, z ktorej sa nedajú odstrániť metadáta, sa odmietne s kódom `image_invalid_content`."""
        subor = SimpleUploadedFile("poskodene.png", b"nie je obrazok", content_type="image/png")
        kod, text = self._kod_a_text(lambda: prepare_offer_image_upload(subor))
        self.assertEqual(kod, "image_invalid_content")
        self.assertEqual(text, TEXT_OBSAHU)

    def test_poskodeny_avatar_ma_kod(self):
        """Avatar, ktorý sa nedá bezpečne spracovať, sa odmietne s kódom `image_invalid_content`."""
        subor = SimpleUploadedFile("poskodeny.png", b"nie je obrazok", content_type="image/png")
        kod, text = self._kod_a_text(lambda: prepare_avatar_upload(subor))
        self.assertEqual(kod, "image_invalid_content")
        self.assertEqual(text, TEXT_OBSAHU)


@override_settings(
    AWS_STORAGE_BUCKET_NAME="test-bucket",
    IMAGE_MAX_SIZE_MB=5,
    ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".jpeg", ".png", ".webp"],
    SAFESEARCH_ENABLED=False,
)
class NahravanieFotiekPonukKodyTests(APITestCase):
    """Nahrávanie fotiek ponúk cez úložisko (`upload-init`, `upload-complete`) a pomocné koncové body."""

    def setUp(self):
        """Vlastník s jednou ponukou a cudzí používateľ."""
        self.vlastnik = User.objects.create_user(
            username="fotky-vlastnik", email="fotky-vlastnik@example.com", password="StrongPass123", is_verified=True
        )
        self.cudzi = User.objects.create_user(
            username="fotky-cudzi", email="fotky-cudzi@example.com", password="StrongPass123", is_verified=True
        )
        self.ponuka = OfferedSkill.objects.create(user=self.vlastnik, category="IT", subcategory="Web")
        self.client.force_authenticate(user=self.vlastnik)
        self.init = reverse("accounts:skill_images_upload_init", args=[self.ponuka.id])
        self.dokoncit = reverse("accounts:skill_images_upload_complete", args=[self.ponuka.id])
        self.kluc = f"uploads/offers/{self.ponuka.id}/foto.jpg"

    def _odpoved_init(self, **udaje):
        """Zavolá `upload-init` s platnými údajmi, ktoré prepíšu `udaje`."""
        telo = {"filename": "foto.jpg", "content_type": "image/jpeg", "size_bytes": 1024}
        telo.update(udaje)
        return self.client.post(self.init, telo, format="json")

    def _odpoved_complete(self, **udaje):
        """Zavolá `upload-complete` s platným kľúčom, ktorý prepíšu `udaje`."""
        telo = {"key": self.kluc, "filename": "foto.jpg"}
        telo.update(udaje)
        return self.client.post(self.dokoncit, telo, format="json")

    def _over(self, response, stav, kod, text=None, params=None):
        """Odpoveď má stav, `error_code`, voliteľne text a `error_params`."""
        self.assertEqual(response.status_code, stav)
        self.assertEqual(response.data["error_code"], kod)
        if text is not None:
            self.assertEqual(response.data["error"], text)
        self.assertEqual(response.data.get("error_params"), params)

    def _plny_zoznam_fotiek(self):
        """Ponuka má šesť fotiek, teda najviac."""
        for poradie in range(6):
            OfferedSkillImage.objects.create(
                skill=self.ponuka, order=poradie, status=OfferedSkillImage.Status.APPROVED, approved_key=f"media/{poradie}.webp"
            )

    # --- upload-init ---

    def test_init_cudzej_ponuky_vrati_skill_not_found(self):
        """Ponuka iného používateľa sa nenájde: 404 s kódom `skill_not_found`."""
        self.client.force_authenticate(user=self.cudzi)
        self._over(self._odpoved_init(), status.HTTP_404_NOT_FOUND, "skill_not_found", "Zručnosť nebola nájdená")

    def test_init_pri_plnom_zozname_vrati_skill_images_limit_reached(self):
        """Šiesta fotka je posledná: ďalšia sa odmietne kódom `skill_images_limit_reached`."""
        self._plny_zoznam_fotiek()
        self._over(
            self._odpoved_init(),
            status.HTTP_400_BAD_REQUEST,
            "skill_images_limit_reached",
            "Maximálny počet obrázkov je 6",
        )

    def test_init_bez_nazvu_alebo_velkosti_vrati_image_invalid_file(self):
        """Chýbajúci názov súboru alebo nulová veľkosť: `image_invalid_file`."""
        for udaje in ({"filename": ""}, {"size_bytes": 0}, {"size_bytes": "abc"}):
            with self.subTest(udaje=udaje):
                self._over(
                    self._odpoved_init(**udaje), status.HTTP_400_BAD_REQUEST, "image_invalid_file", "Neplatný súbor."
                )

    @override_settings(IMAGE_MAX_SIZE_MB=3)
    def test_init_prilis_velkeho_suboru_nesie_najvacsiu_velkost_v_parametroch(self):
        """Nad limitom z nastavení: `image_too_large`, text s číslom a `error_params.max_mb` s tým istým číslom."""
        self._over(
            self._odpoved_init(size_bytes=3 * 1024 * 1024 + 1),
            status.HTTP_400_BAD_REQUEST,
            "image_too_large",
            "Obrázok je príliš veľký. Maximálna veľkosť je 3MB.",
            {"max_mb": 3},
        )

    def test_init_nepovoleneho_typu_vrati_image_invalid_type(self):
        """Prípona mimo povolených: `image_invalid_type`."""
        self._over(
            self._odpoved_init(filename="program.exe"),
            status.HTTP_400_BAD_REQUEST,
            "image_invalid_type",
            "Neplatný typ súboru.",
        )

    @override_settings(AWS_STORAGE_BUCKET_NAME="")
    def test_init_bez_uloziska_vrati_storage_not_configured(self):
        """Bez nastaveného bucketu: 500 s kódom `storage_not_configured`; podľa kódu sa pozná vývojová záloha."""
        self._over(
            self._odpoved_init(),
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "storage_not_configured",
            "Storage nie je nakonfigurované.",
        )

    def test_init_pri_zlyhani_podpisu_vrati_upload_prepare_failed(self):
        """Výnimka pri príprave podpísaného POST: 500 s kódom `upload_prepare_failed`."""
        s3 = _s3()
        s3.generate_presigned_post.side_effect = RuntimeError("výpadok")
        with patch("accounts.views.skills_upload._get_s3_client", return_value=s3):
            self._over(
                self._odpoved_init(),
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "upload_prepare_failed",
                "Nepodarilo sa pripraviť upload.",
            )

    def test_init_uspesne_nema_chybove_polia(self):
        """Úspešná odpoveď ostáva bez `error`, `error_code` a `error_params`."""
        with patch("accounts.views.skills_upload._get_s3_client", return_value=_s3()):
            response = self._odpoved_init()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(set(response.data) & {"error", "error_code", "error_params"}, set())

    # --- upload-complete ---

    def test_complete_cudzej_ponuky_vrati_skill_not_found(self):
        """Dokončenie cudzej ponuky: 404 s kódom `skill_not_found`."""
        self.client.force_authenticate(user=self.cudzi)
        self._over(self._odpoved_complete(), status.HTTP_404_NOT_FOUND, "skill_not_found")

    def test_complete_pri_plnom_zozname_vrati_skill_images_limit_reached(self):
        """Dokončenie nahrávania pri šiestich fotkách: `skill_images_limit_reached`."""
        self._plny_zoznam_fotiek()
        self._over(self._odpoved_complete(), status.HTTP_400_BAD_REQUEST, "skill_images_limit_reached")

    def test_complete_bez_kluca_vrati_upload_key_missing(self):
        """Prázdny kľúč: `upload_key_missing`."""
        self._over(self._odpoved_complete(key=""), status.HTTP_400_BAD_REQUEST, "upload_key_missing", "Chýba key.")

    def test_complete_s_cudzim_prefixom_vrati_upload_key_invalid(self):
        """Kľúč mimo priečinka tejto ponuky: `upload_key_invalid`."""
        self._over(
            self._odpoved_complete(key="uploads/offers/999999/foto.jpg"),
            status.HTTP_400_BAD_REQUEST,
            "upload_key_invalid",
            "Neplatný key.",
        )

    def test_complete_s_nepovolenou_priponou_vrati_image_invalid_type(self):
        """Kľúč s príponou mimo povolených: `image_invalid_type`."""
        self._over(
            self._odpoved_complete(key=f"uploads/offers/{self.ponuka.id}/program.exe"),
            status.HTTP_400_BAD_REQUEST,
            "image_invalid_type",
            "Neplatný typ súboru.",
        )

    @override_settings(AWS_STORAGE_BUCKET_NAME="")
    def test_complete_bez_uloziska_vrati_storage_not_configured(self):
        """Bez nastaveného bucketu: 500 s kódom `storage_not_configured`."""
        self._over(
            self._odpoved_complete(), status.HTTP_500_INTERNAL_SERVER_ERROR, "storage_not_configured"
        )

    def test_complete_ak_subor_v_ulozisku_nie_je_vrati_upload_not_found(self):
        """Súbor, ktorý v úložisku nie je: `upload_not_found`."""
        s3 = _s3()
        s3.head_object.side_effect = RuntimeError("404")
        with patch("accounts.views.skills_upload._get_s3_client", return_value=s3):
            self._over(
                self._odpoved_complete(), status.HTTP_400_BAD_REQUEST, "upload_not_found", "Upload nebol nájdený."
            )

    @override_settings(SKILL_IMAGE_MAX_BYTES=2048)
    def test_complete_prilis_velkeho_suboru_vrati_file_too_large(self):
        """Súbor nad `SKILL_IMAGE_MAX_BYTES`: `file_too_large` (bez čísla v texte, teda bez parametrov)."""
        s3 = _s3(head={"ContentLength": 4096, "ContentType": "image/jpeg"})
        with patch("accounts.views.skills_upload._get_s3_client", return_value=s3):
            self._over(
                self._odpoved_complete(),
                status.HTTP_400_BAD_REQUEST,
                "file_too_large",
                "Súbor je príliš veľký.",
            )

    @override_settings(SAFESEARCH_ENABLED=True)
    def test_complete_pri_odmietnuti_moderaciou_nesie_stary_aj_novy_kod_a_zmaze_subor(self):
        """Moderácia odmietne fotku: `error_code` aj staršie `code` (číta ho okno ponúk) a súbor sa zmaže z úložiska."""
        s3 = _s3()
        with (
            patch("accounts.views.skills_upload._get_s3_client", return_value=s3),
            patch("swaply.staged_image_moderation.moderate_staged_s3_image", side_effect=ModerationRejectedError()),
        ):
            response = self._odpoved_complete()
        self._over(response, status.HTTP_400_BAD_REQUEST, "image_moderation_rejected", TEXT_MODERACIE)
        self.assertEqual(response.data["code"], "image_moderation_rejected")
        s3.delete_object.assert_called_once_with(Bucket="test-bucket", Key=self.kluc)
        self.assertEqual(OfferedSkillImage.objects.count(), 0)

    @override_settings(SAFESEARCH_ENABLED=True)
    def test_complete_s_necitatelnou_fotkou_vrati_image_decode_failed_nie_moderaciu(self):
        """Fotka, ktorá sa nedá prečítať, nie je nevhodný obsah: vlastný kód v oboch poliach, súbor sa zmaže a záznam nevznikne."""
        s3 = _s3()
        chyba = ModerationRejectedError(TEXT_NECITATELNY, code="image_decode_failed")
        with (
            patch("accounts.views.skills_upload._get_s3_client", return_value=s3),
            patch("swaply.staged_image_moderation.moderate_staged_s3_image", side_effect=chyba),
        ):
            response = self._odpoved_complete()
        self._over(response, status.HTTP_400_BAD_REQUEST, "image_decode_failed", TEXT_NECITATELNY)
        self.assertEqual(response.data["code"], "image_decode_failed")
        s3.delete_object.assert_called_once_with(Bucket="test-bucket", Key=self.kluc)
        self.assertEqual(OfferedSkillImage.objects.count(), 0)

    # --- detail ponuky a zmazanie fotky ---

    def test_detail_neexistujucej_ponuky_vrati_skill_not_found(self):
        """GET, PUT aj DELETE neexistujúcej ponuky: 404 s kódom `skill_not_found`."""
        adresa = reverse("accounts:skills_detail", args=[999999])
        for metoda in ("get", "put", "delete"):
            with self.subTest(metoda=metoda):
                response = getattr(self.client, metoda)(adresa, {}, format="json")
                self._over(response, status.HTTP_404_NOT_FOUND, "skill_not_found", "Zručnosť nebola nájdená")

    def test_cudzia_skryta_ponuka_sa_ukaze_ako_nenajdena(self):
        """Skrytú ponuku iného používateľa cudzí používateľ nevidí: 404 s kódom `skill_not_found`."""
        self.ponuka.is_hidden = True
        self.ponuka.save(update_fields=["is_hidden"])
        self.client.force_authenticate(user=self.cudzi)
        response = self.client.get(reverse("accounts:skills_detail", args=[self.ponuka.id]))
        self._over(response, status.HTTP_404_NOT_FOUND, "skill_not_found")

    def test_cudzia_ponuka_sa_neda_upravit_ani_zmazat(self):
        """PUT a DELETE cudzej ponuky: 404 s kódom `skill_not_found`."""
        self.client.force_authenticate(user=self.cudzi)
        adresa = reverse("accounts:skills_detail", args=[self.ponuka.id])
        for metoda in ("put", "delete"):
            with self.subTest(metoda=metoda):
                response = getattr(self.client, metoda)(adresa, {}, format="json")
                self._over(response, status.HTTP_404_NOT_FOUND, "skill_not_found")
        self.assertTrue(OfferedSkill.objects.filter(id=self.ponuka.id).exists())

    def test_zoznam_fotiek_cudzej_ponuky_vrati_skill_not_found(self):
        """GET zoznamu fotiek cudzej ponuky: `skill_not_found`."""
        self.client.force_authenticate(user=self.cudzi)
        response = self.client.get(reverse("accounts:skill_images", args=[self.ponuka.id]))
        self._over(response, status.HTTP_404_NOT_FOUND, "skill_not_found")

    def test_zmazanie_fotky_cudzej_ponuky_vrati_skill_not_found(self):
        """DELETE fotky cudzej ponuky: `skill_not_found`."""
        self.client.force_authenticate(user=self.cudzi)
        response = self.client.delete(reverse("accounts:skill_image_detail", args=[self.ponuka.id, 1]))
        self._over(response, status.HTTP_404_NOT_FOUND, "skill_not_found")

    def test_zmazanie_neexistujucej_fotky_vrati_skill_image_not_found(self):
        """DELETE fotky, ktorá neexistuje: `skill_image_not_found`."""
        response = self.client.delete(reverse("accounts:skill_image_detail", args=[self.ponuka.id, 999999]))
        self._over(response, status.HTTP_404_NOT_FOUND, "skill_image_not_found", "Obrázok nebol nájdený")


@override_settings(AWS_STORAGE_BUCKET_NAME="", SAFESEARCH_ENABLED=False, IMAGE_MAX_SIZE_MB=1)
class VyvojovaZalohaNahravaniaFotiekPonukKodyTests(APITestCase):
    """Starý multipart koncový bod (vývojová záloha bez úložiska): chyby majú kód a čistý text."""

    def setUp(self):
        """Vlastník s ponukou a adresa zoznamu fotiek."""
        self.vlastnik = User.objects.create_user(
            username="zaloha-vlastnik", email="zaloha-vlastnik@example.com", password="StrongPass123", is_verified=True
        )
        self.ponuka = OfferedSkill.objects.create(user=self.vlastnik, category="IT", subcategory="Web")
        self.client.force_authenticate(user=self.vlastnik)
        self.adresa = reverse("accounts:skill_images", args=[self.ponuka.id])

    def _odosli(self, subor):
        """Odošle `subor` v poli `image`."""
        return self.client.post(self.adresa, {"image": subor}, format="multipart")

    def test_nahravanie_pri_nastavenom_buckete_vrati_skill_images_use_storage(self):
        """S nastaveným bucketom sa fotka cez tento koncový bod nenahrá; kód `skill_images_use_storage`."""
        with override_settings(AWS_STORAGE_BUCKET_NAME="test-bucket"):
            response = self._odosli(_platny_jpeg())
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "skill_images_use_storage")
        self.assertIn("úložisko", response.data["error"])

    def test_bez_pola_image_vrati_skill_image_field_required(self):
        """Bez poľa `image`: `skill_image_field_required`."""
        response = self.client.post(self.adresa, {}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "skill_image_field_required")
        self.assertEqual(response.data["error"], 'Pole "image" je povinné')

    def test_pri_plnom_zozname_vrati_skill_images_limit_reached(self):
        """Siedma fotka: `skill_images_limit_reached`."""
        for poradie in range(6):
            OfferedSkillImage.objects.create(skill=self.ponuka, order=poradie, approved_key=f"media/{poradie}.webp")
        response = self._odosli(_platny_jpeg())
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "skill_images_limit_reached")

    def test_chyba_validatora_ma_kod_a_text_bez_hranatych_zatvoriek(self):
        """Príliš veľká fotka: kód z validátora a čistý text (predtým `['text']` z `str(výnimka)`)."""
        subor = SimpleUploadedFile("velka.jpg", b"0" * (1024 * 1024 + 1), content_type="image/jpeg")
        response = self._odosli(subor)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "image_too_large")
        self.assertEqual(response.data["error"], "Obrázok je príliš veľký. Maximálna veľkosť je 1MB.")
        self.assertEqual(response.data["error_params"], {"max_mb": 1})

    @override_settings(ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".png"])
    def test_nepovolena_pripona_vrati_formaty_pre_preklad(self):
        """Multipart odpoveď obsahuje rovnaké povolené prípony v texte aj v parametroch."""
        response = self._odosli(SimpleUploadedFile("poznamka.txt", b"text", content_type="text/plain"))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {
            "error": "Neplatný typ súboru. Povolené sú: .jpg, .png.",
            "error_code": "image_type_not_allowed",
            "error_params": {"allowed": ".jpg, .png"},
        })

    def test_obsah_ktory_nie_je_obrazok_vrati_image_invalid_content(self):
        """Falošný .jpg: kód `image_invalid_content`."""
        subor = SimpleUploadedFile("falosne.jpg", b"MZ" + b"\x00" * 64, content_type="image/jpeg")
        response = self._odosli(subor)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "image_invalid_content")
        self.assertEqual(response.data["error"], TEXT_OBSAHU)

    def test_chyba_validatora_bez_kodu_dostane_predvoleny_kod(self):
        """Výnimka validátora bez kódu (napríklad z novej kontroly) dostane predvolený kód `image_invalid_content`."""
        with patch("swaply.validators.validate_image_file", side_effect=DjangoValidationError("Text bez kódu.")):
            response = self._odosli(_platny_jpeg())
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"error": "Text bez kódu.", "error_code": "image_invalid_content"})

    def test_chyba_pri_vytvoreni_zaznamu_dostane_kod_vynimky_alebo_predvoleny(self):
        """Výnimka pri vytvorení záznamu fotky: vlastný kód výnimky, bez neho predvolený `image_invalid_content`."""
        with patch.object(OfferedSkillImage.objects, "create", side_effect=DjangoValidationError("Text bez kódu.")):
            bez_kodu = self._odosli(_platny_jpeg())
        with patch.object(
            OfferedSkillImage.objects, "create", side_effect=DjangoValidationError("Iný text.", code="image_invalid_type")
        ):
            s_kodom = self._odosli(_platny_jpeg())
        self.assertEqual(bez_kodu.data, {"error": "Text bez kódu.", "error_code": "image_invalid_content"})
        self.assertEqual(s_kodom.data, {"error": "Iný text.", "error_code": "image_invalid_type"})
        self.assertEqual(OfferedSkillImage.objects.count(), 0)

    def test_chyba_pripravy_fotky_vrati_kod_image_invalid_content(self):
        """Fotka, ktorá prejde validátorom, ale nedá sa očistiť od metadát: kód `image_invalid_content`."""
        with patch(
            "accounts.views.skills.prepare_offer_image_upload",
            side_effect=DjangoValidationError("Nejaký text."),
        ):
            response = self._odosli(_platny_jpeg())
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"error": "Nejaký text.", "error_code": "image_invalid_content"})


@override_settings(
    AWS_STORAGE_BUCKET_NAME="test-bucket",
    IMAGE_MAX_SIZE_MB=5,
    ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".jpeg", ".png", ".webp"],
    SAFESEARCH_ENABLED=False,
)
class NahravanieFotiekPortfolioKodyTests(APITestCase):
    """Nahrávanie fotiek portfólia: chyby majú `error_code`, texty sú s diakritikou."""

    def setUp(self):
        """Vlastník s položkou portfólia a cudzí používateľ."""
        self.vlastnik = User.objects.create_user(
            username="portfolio-fotky-vlastnik", email="portfolio-fotky-vlastnik@example.com", password="StrongPass123"
        )
        self.cudzi = User.objects.create_user(
            username="portfolio-fotky-cudzi", email="portfolio-fotky-cudzi@example.com", password="StrongPass123"
        )
        self.polozka = PortfolioItem.objects.create(
            owner=self.vlastnik, title="Rekonštrukcia", category="Craft", description="Obklady."
        )
        self.client.force_authenticate(user=self.vlastnik)
        self.init = reverse("accounts:portfolio_image_upload_init", args=[self.polozka.id])
        self.dokoncit = reverse("accounts:portfolio_image_upload_complete", args=[self.polozka.id])
        self.kluc = f"uploads/portfolio/{self.polozka.id}/praca.jpg"

    def _odpoved_init(self, **udaje):
        """Zavolá `upload-init` s platnými údajmi, ktoré prepíšu `udaje`."""
        telo = {"filename": "praca.jpg", "content_type": "image/jpeg", "size_bytes": 1024}
        telo.update(udaje)
        return self.client.post(self.init, telo, format="json")

    def _odpoved_complete(self, **udaje):
        """Zavolá `upload-complete` s platným kľúčom, ktorý prepíšu `udaje`."""
        telo = {"key": self.kluc, "filename": "praca.jpg"}
        telo.update(udaje)
        return self.client.post(self.dokoncit, telo, format="json")

    def _over(self, response, stav, kod, text=None, params=None):
        """Odpoveď má stav, `error_code`, voliteľne text a `error_params`."""
        self.assertEqual(response.status_code, stav)
        self.assertEqual(response.data["error_code"], kod)
        if text is not None:
            self.assertEqual(response.data["error"], text)
        self.assertEqual(response.data.get("error_params"), params)

    def test_starsie_chyby_portfolia_ostavaju_na_poli_code(self):
        """Neexistujúca položka a plný zoznam majú staršie pole `code` (preklad `portfolio.*`) a nemajú `error_code`."""
        self.client.force_authenticate(user=self.cudzi)
        response = self._odpoved_init()
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data["code"], "portfolio_item_not_found")
        self.assertNotIn("error_code", response.data)

    def test_init_bez_nazvu_alebo_velkosti_vrati_image_invalid_file(self):
        """Chýbajúci názov alebo nulová veľkosť: `image_invalid_file` s diakritikou."""
        for udaje in ({"filename": ""}, {"size_bytes": 0}):
            with self.subTest(udaje=udaje):
                self._over(
                    self._odpoved_init(**udaje), status.HTTP_400_BAD_REQUEST, "image_invalid_file", "Neplatný súbor."
                )

    @override_settings(IMAGE_MAX_SIZE_MB=2)
    def test_init_prilis_velkeho_suboru_nesie_najvacsiu_velkost_v_parametroch(self):
        """Nad limitom: `image_too_large`, text s číslom a `error_params.max_mb`."""
        self._over(
            self._odpoved_init(size_bytes=2 * 1024 * 1024 + 1),
            status.HTTP_400_BAD_REQUEST,
            "image_too_large",
            "Obrázok je príliš veľký. Maximálna veľkosť je 2MB.",
            {"max_mb": 2},
        )

    def test_init_nepovoleneho_typu_vrati_image_invalid_type(self):
        """Prípona mimo povolených: `image_invalid_type`."""
        self._over(
            self._odpoved_init(filename="program.exe"),
            status.HTTP_400_BAD_REQUEST,
            "image_invalid_type",
            "Neplatný typ súboru.",
        )

    @override_settings(AWS_STORAGE_BUCKET_NAME="", DEBUG=False)
    def test_init_bez_uloziska_mimo_vyvoja_vrati_storage_not_configured(self):
        """Bez bucketu mimo vývoja: 500 s kódom `storage_not_configured`."""
        self._over(
            self._odpoved_init(),
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "storage_not_configured",
            "Storage nie je nakonfigurované.",
        )

    def test_init_pri_zlyhani_podpisu_vrati_upload_prepare_failed(self):
        """Výnimka pri príprave podpísaného POST: `upload_prepare_failed`."""
        s3 = _s3()
        s3.generate_presigned_post.side_effect = RuntimeError("výpadok")
        with patch("portfolio.image_views._get_s3_client", return_value=s3):
            self._over(
                self._odpoved_init(),
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "upload_prepare_failed",
                "Nepodarilo sa pripraviť upload.",
            )

    def test_complete_bez_kluca_vrati_upload_key_missing(self):
        """Prázdny kľúč: `upload_key_missing`, text opravený z „Chyba key.“ na „Chýba key.“."""
        self._over(self._odpoved_complete(key=""), status.HTTP_400_BAD_REQUEST, "upload_key_missing", "Chýba key.")

    def test_complete_s_cudzim_prefixom_vrati_upload_key_invalid(self):
        """Kľúč mimo priečinka tejto položky: `upload_key_invalid`."""
        self._over(
            self._odpoved_complete(key="uploads/portfolio/999999/praca.jpg"),
            status.HTTP_400_BAD_REQUEST,
            "upload_key_invalid",
            "Neplatný key.",
        )

    def test_complete_s_nepovolenou_priponou_vrati_image_invalid_type(self):
        """Prípona mimo povolených: `image_invalid_type`."""
        self._over(
            self._odpoved_complete(key=f"uploads/portfolio/{self.polozka.id}/program.exe"),
            status.HTTP_400_BAD_REQUEST,
            "image_invalid_type",
        )

    def test_complete_ak_subor_v_ulozisku_nie_je_vrati_upload_not_found(self):
        """Súbor, ktorý v úložisku nie je: `upload_not_found`."""
        s3 = _s3()
        s3.head_object.side_effect = RuntimeError("404")
        with patch("portfolio.image_views._get_s3_client", return_value=s3):
            self._over(
                self._odpoved_complete(), status.HTTP_400_BAD_REQUEST, "upload_not_found", "Upload nebol nájdený."
            )

    @override_settings(AWS_STORAGE_BUCKET_NAME="", DEBUG=True)
    def test_complete_v_vyvoji_ak_lokalny_subor_nie_je_vrati_upload_not_found(self):
        """Vývojová záloha bez bucketu: súbor, ktorý v lokálnom úložisku nie je, dá `upload_not_found`."""
        self._over(self._odpoved_complete(), status.HTTP_400_BAD_REQUEST, "upload_not_found")

    @override_settings(AWS_STORAGE_BUCKET_NAME="", DEBUG=False)
    def test_complete_bez_uloziska_mimo_vyvoja_vrati_storage_not_configured(self):
        """Bez bucketu mimo vývoja: 500 s kódom `storage_not_configured`."""
        self._over(self._odpoved_complete(), status.HTTP_500_INTERNAL_SERVER_ERROR, "storage_not_configured")

    def test_complete_s_prazdnym_suborom_vrati_image_invalid_file(self):
        """Súbor s nulovou veľkosťou v úložisku: `image_invalid_file` a súbor sa zmaže."""
        s3 = _s3(head={"ContentLength": 0, "ContentType": "image/jpeg"})
        with (
            patch("portfolio.image_views._get_s3_client", return_value=s3),
            patch("portfolio.image_views.delete_storage_keys") as zmazat,
        ):
            self._over(self._odpoved_complete(), status.HTTP_400_BAD_REQUEST, "image_invalid_file", "Neplatný súbor.")
        zmazat.assert_called_once_with([self.kluc])

    @override_settings(SAFESEARCH_ENABLED=True)
    def test_complete_pri_odmietnuti_moderaciou_nesie_stary_aj_novy_kod(self):
        """Moderácia odmietne fotku: `error_code` aj staršie `code` a v databáze nevznikne záznam."""
        with (
            patch("portfolio.image_views._get_s3_client", return_value=_s3()),
            patch("swaply.staged_image_moderation.moderate_staged_s3_image", side_effect=ModerationRejectedError()),
            patch("portfolio.image_views.delete_storage_keys") as zmazat,
        ):
            response = self._odpoved_complete()
        self._over(response, status.HTTP_400_BAD_REQUEST, "image_moderation_rejected", TEXT_MODERACIE)
        self.assertEqual(response.data["code"], "image_moderation_rejected")
        zmazat.assert_called_once_with([self.kluc])
        self.assertEqual(PortfolioImage.objects.count(), 0)

    @override_settings(SAFESEARCH_ENABLED=True)
    def test_complete_s_necitatelnou_fotkou_vrati_image_decode_failed_nie_moderaciu(self):
        """Fotka, ktorá sa nedá prečítať, nie je nevhodný obsah: vlastný kód v oboch poliach a v databáze nevznikne záznam."""
        chyba = ModerationRejectedError(TEXT_NECITATELNY, code="image_decode_failed")
        with (
            patch("portfolio.image_views._get_s3_client", return_value=_s3()),
            patch("swaply.staged_image_moderation.moderate_staged_s3_image", side_effect=chyba),
            patch("portfolio.image_views.delete_storage_keys") as zmazat,
        ):
            response = self._odpoved_complete()
        self._over(response, status.HTTP_400_BAD_REQUEST, "image_decode_failed", TEXT_NECITATELNY)
        self.assertEqual(response.data["code"], "image_decode_failed")
        zmazat.assert_called_once_with([self.kluc])
        self.assertEqual(PortfolioImage.objects.count(), 0)

    def test_titulna_fotka_ktora_nie_je_schvalena_vrati_portfolio_cover_not_approved(self):
        """Titulnou nemôže byť fotka čakajúca na spracovanie: `portfolio_cover_not_approved` s diakritikou."""
        fotka = PortfolioImage.objects.create(
            item=self.polozka, order=0, status=PortfolioImage.Status.PENDING, pending_key=self.kluc
        )
        response = self.client.patch(
            reverse("accounts:portfolio_image_cover", args=[self.polozka.id, fotka.id]), {}, format="json"
        )
        self._over(
            response,
            status.HTTP_400_BAD_REQUEST,
            "portfolio_cover_not_approved",
            "Titulná fotka musí byť schválená.",
        )


@override_settings(DEBUG=True, AWS_STORAGE_BUCKET_NAME="", IMAGE_MAX_SIZE_MB=1, ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".png"])
class LokalneNahravanieFotiekPortfolioKodyTests(APITestCase):
    """Vývojové lokálne nahrávanie fotiek portfólia (bez bucketu): chyby majú kód."""

    def setUp(self):
        """Položka portfólia, ku ktorej patrí lokálny kľúč."""
        self.vlastnik = User.objects.create_user(
            username="portfolio-lokalne", email="portfolio-lokalne@example.com", password="StrongPass123"
        )
        self.polozka = PortfolioItem.objects.create(
            owner=self.vlastnik, title="Lokálna položka", category="Craft", description="Test."
        )
        self.adresa = reverse("accounts:portfolio_image_local_upload")
        self.kluc = f"uploads/portfolio/{self.polozka.id}/lokalna.jpg"

    def _odosli(self, subor=None, *, kluc=None, velkost=1024, token=None):
        """Odošle lokálne nahrávanie s platným tokenom (alebo vlastným)."""
        kluc = kluc or self.kluc
        polia = make_local_upload_fields(item_id=self.polozka.id, key=kluc, size_bytes=velkost)
        telo = {"key": kluc, "token": token if token is not None else polia["token"]}
        if subor is not None:
            telo["file"] = subor
        return self.client.post(self.adresa, telo, format="multipart")

    def _over(self, response, stav, kod, text):
        """Odpoveď má stav, `error_code` a text."""
        self.assertEqual(response.status_code, stav)
        self.assertEqual(response.data["error_code"], kod)
        self.assertEqual(response.data["error"], text)

    def test_zly_token_vrati_upload_invalid(self):
        """Nepodpísaný alebo cudzí token: `upload_invalid`."""
        self._over(
            self._odosli(SimpleUploadedFile("lokalna.jpg", b"x" * 1024), token="zly-token"),
            status.HTTP_400_BAD_REQUEST,
            "upload_invalid",
            "Neplatný upload.",
        )

    def test_bez_suboru_vrati_image_invalid_file(self):
        """Chýbajúci súbor: `image_invalid_file`."""
        self._over(self._odosli(), status.HTTP_400_BAD_REQUEST, "image_invalid_file", "Neplatný súbor.")

    def test_subor_inej_velkosti_ako_v_tokene_vrati_image_invalid_file(self):
        """Veľkosť súboru sa nezhoduje s veľkosťou v tokene: `image_invalid_file`."""
        self._over(
            self._odosli(SimpleUploadedFile("lokalna.jpg", b"x" * 512), velkost=1024),
            status.HTTP_400_BAD_REQUEST,
            "image_invalid_file",
            "Neplatný súbor.",
        )

    def test_prilis_velky_subor_vrati_file_too_large(self):
        """Súbor nad limitom z nastavení: `file_too_large`."""
        velkost = 1024 * 1024 + 1
        self._over(
            self._odosli(SimpleUploadedFile("lokalna.jpg", b"x" * velkost), velkost=velkost),
            status.HTTP_400_BAD_REQUEST,
            "file_too_large",
            "Súbor je príliš veľký.",
        )

    def test_nepovolena_pripona_vrati_image_invalid_type(self):
        """Kľúč s príponou mimo povolených: `image_invalid_type`."""
        kluc = f"uploads/portfolio/{self.polozka.id}/program.exe"
        self._over(
            self._odosli(SimpleUploadedFile("program.exe", b"x" * 1024), kluc=kluc),
            status.HTTP_400_BAD_REQUEST,
            "image_invalid_type",
            "Neplatný typ súboru.",
        )

    def test_zlyhanie_ulozenia_vrati_upload_save_failed(self):
        """Súbor sa nepodarilo uložiť: 500 s kódom `upload_save_failed`."""
        with patch("portfolio.local_upload_views.save_local_upload", return_value=False):
            self._over(
                self._odosli(SimpleUploadedFile("lokalna.jpg", b"x" * 1024)),
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "upload_save_failed",
                "Nepodarilo sa uložiť upload.",
            )


@unittest.skipUnless(MESSAGES_DIR.is_dir(), "Katalógy frontendu nie sú v tomto prostredí k dispozícii.")
class KatalogyTextovSParametramiTests(SimpleTestCase):
    """Preklady textov s číslom alebo zoznamom (`{max_mb}`, `{allowed}`) sedia s tým, čo posiela server."""

    @classmethod
    def setUpClass(cls):
        """Prečíta sekciu `apiErrors` zo šiestich katalógov."""
        super().setUpClass()
        cls.katalogy = {
            jazyk: json.loads((MESSAGES_DIR / f"{jazyk}.json").read_text(encoding="utf-8"))["apiErrors"]
            for jazyk in JAZYKY
        }

    def test_slovensky_preklad_s_dosadenou_velkostou_je_text_zo_servera(self):
        """Server dosadí veľkosť do textu sám; slovenský preklad s rovnakou hodnotou je ten istý text."""
        with override_settings(IMAGE_MAX_SIZE_MB=7):
            subor = SimpleUploadedFile("velka.jpg", b"0" * (7 * 1024 * 1024 + 1), content_type="image/jpeg")
            with self.assertRaises(DjangoValidationError) as ctx:
                validate_image_file(subor)
        self.assertEqual(
            self.katalogy["sk"]["image_too_large"].replace("{max_mb}", "7"), ctx.exception.messages[0]
        )

    def test_slovensky_preklad_so_zoznamom_pripon_je_text_zo_servera(self):
        """Rovnako zoznam povolených prípon: preklad s dosadeným zoznamom je text zo servera."""
        with override_settings(ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".png"]):
            subor = SimpleUploadedFile("program.exe", b"MZ", content_type="application/octet-stream")
            with self.assertRaises(DjangoValidationError) as ctx:
                validate_image_file(subor)
        self.assertEqual(
            self.katalogy["sk"]["image_type_not_allowed"].replace("{allowed}", ".jpg, .png"), ctx.exception.messages[0]
        )

    def test_kazdy_jazyk_ma_rovnake_zastupne_znaky_ako_slovencina(self):
        """Preklad bez `{max_mb}` by zahodil číslo, preklad s iným názvom by ostal v texte nedosadený."""
        for kod, zastupne in (("image_too_large", {"max_mb"}), ("image_type_not_allowed", {"allowed"})):
            for jazyk, katalog in self.katalogy.items():
                with self.subTest(kod=kod, jazyk=jazyk):
                    self.assertEqual(set(ZASTUPNY_ZNAK.findall(katalog[kod])), zastupne)

    def test_ostatne_preklady_fotiek_nemaju_zastupne_znaky(self):
        """Zástupný znak, ktorý server nedosadí (nepošle parameter), by sa ukázal používateľovi v texte."""
        s_parametrami = {"image_too_large", "image_type_not_allowed"}
        for jazyk, katalog in self.katalogy.items():
            for kod in ("file_too_large", "image_invalid_file", "image_invalid_type", "upload_not_found", "skill_not_found"):
                with self.subTest(kod=kod, jazyk=jazyk):
                    self.assertNotIn(kod, s_parametrami)
                    self.assertEqual(ZASTUPNY_ZNAK.findall(katalog[kod]), [])
