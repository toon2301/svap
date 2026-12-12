"""Predvolené chyby DRF pri fotke profilu a fotke v správe (nález 385, časť 5N, K81, R114).

Pri zlom súbore posiela DRF a Django chyby s vlastnými kódmi (`invalid_image`, `empty`, `invalid_extension`), ktoré
katalógy `apiErrors` nepoznajú, takže v inom jazyku než slovenčina ostala slovenská veta zo servera. Server ich teraz
premení na kódy, ktoré fotky v katalógoch už majú: súbor, ktorý nie je obrázok, a prázdny súbor sú
`image_invalid_content`, neznáma prípona je `image_type_not_allowed` (so zoznamom povolených prípon v parametroch).
Nepribudli nové texty ani preklady. Veta zo servera je tá istá slovenská veta ako pri nepovolenom obsahu a type fotky.

Iné chyby poľa (napr. `max_length` pri názve súboru avatara dlhšom ako 100 znakov) ostávajú bez zmeny.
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
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.exceptions import ErrorDetail
from rest_framework.test import APITestCase

from accounts.api_errors import (
    DRF_IMAGE_ERROR_CODES,
    IMAGE_INVALID_CONTENT_TEXT,
    map_drf_image_errors,
)
from messaging.models import Conversation, Message
from messaging.services.conversations import open_or_create_direct_conversation
from swaply.test.image_samples import NOT_AN_IMAGE, make_image
from swaply.validators import validate_image_file

User = get_user_model()

MESSAGES = Path(__file__).resolve().parents[2] / "frontend" / "messages"
JAZYKY = ("sk", "cs", "pl", "en", "de", "hu")

POVOLENE_PRIPONY = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif"]
POVOLENE_PRIPONY_TEXT = ".jpg, .jpeg, .png, .gif, .webp, .heic, .heif"
TEXT_TYP_NEPOVOLENY = f"Neplatný typ súboru. Povolené sú: {POVOLENE_PRIPONY_TEXT}."

#: Obsah, ktorý nie je platný obrázok, a názov, pod ktorým ho klient môže nahrať.
SUBORY_BEZ_OBRAZKA = (
    ("falosny.jpg", NOT_AN_IMAGE),
    ("dokument.pdf", b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n"),
    ("obrazok.svg", b'<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    ("prazdny.jpg", b""),
)


def _png():
    """Bajty malého platného PNG."""
    buffer = io.BytesIO()
    Image.new("RGB", (16, 16), (1, 2, 3)).save(buffer, format="PNG")
    return buffer.getvalue()


#: Platný obrázok pod príponou, ktorú nepozná Pillow, a pod názvom bez prípony.
SUBORY_S_NEZNAMOU_PRIPONOU = (
    ("fotka.xyz", _png()),
    ("fotka.txt", _png()),
    ("fotka", _png()),
)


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


def _katalog(jazyk):
    """Katalóg `apiErrors` daného jazyka z frontendu."""
    return json.loads((MESSAGES / f"{jazyk}.json").read_text(encoding="utf-8"))[
        "apiErrors"
    ]


def _chyba(text, kod):
    """Chyba poľa tak, ako ju vráti DRF: text s kódom."""
    return ErrorDetail(text, code=kod)


@override_settings(
    SAFESEARCH_ENABLED=False,
    DEBUG=False,
    IMAGE_MAX_SIZE_MB=5,
    ALLOWED_IMAGE_EXTENSIONS=POVOLENE_PRIPONY,
)
class PremenaChybFotkyTests(SimpleTestCase):
    """`map_drf_image_errors`: len tri predvolené kódy DRF pri pomenovaných poliach a nič iné."""

    def test_predvolene_kody_sa_premenia_na_kody_fotiek(self):
        """`invalid_image` a `empty` sú `image_invalid_content`, `invalid_extension` je `image_type_not_allowed`."""
        pripady = (
            ("invalid_image", "image_invalid_content", IMAGE_INVALID_CONTENT_TEXT),
            ("empty", "image_invalid_content", IMAGE_INVALID_CONTENT_TEXT),
            ("invalid_extension", "image_type_not_allowed", TEXT_TYP_NEPOVOLENY),
        )
        for povodny, kod, text in pripady:
            with self.subTest(povodny=povodny):
                vysledok = map_drf_image_errors(
                    {"avatar": [_chyba("Text od DRF.", povodny)]}, ("avatar",)
                )

                self.assertEqual(vysledok, {"avatar": [text]})
                self.assertEqual(vysledok["avatar"][0].code, kod)

    def test_mapovanie_ma_presne_tri_polozky(self):
        """Zoznam premenených kódov sa nerozširuje potichu: každý ďalší kód potrebuje vlastné rozhodnutie."""
        self.assertEqual(
            DRF_IMAGE_ERROR_CODES,
            {
                "invalid_image": "image_invalid_content",
                "empty": "image_invalid_content",
                "invalid_extension": "image_type_not_allowed",
            },
        )

    @override_settings(ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".PNG"])
    def test_povolene_pripony_sa_beru_z_nastavenia(self):
        """Zoznam prípon vo vete je rovnaký, aký je v nastavení: malými písmenami a oddelený čiarkami."""
        vysledok = map_drf_image_errors(
            {"avatar": [_chyba("Text od DRF.", "invalid_extension")]}, ("avatar",)
        )

        self.assertEqual(
            vysledok["avatar"][0], "Neplatný typ súboru. Povolené sú: .jpg, .png."
        )

    def test_ine_kody_ostavaju_bez_zmeny(self):
        """Kódy, ktoré nie sú v mapovaní (aj kódy fotiek), sa nechajú ten istý objekt chyby."""
        for kod in (
            "max_length",
            "invalid",
            "no_name",
            "required",
            "null",
            "blank",
            "image_too_large",
            "image_type_not_allowed",
            "image_invalid_content",
            "image_moderation_rejected",
            "image_moderation_failed",
        ):
            with self.subTest(kod=kod):
                chyba = _chyba("Text.", kod)

                vysledok = map_drf_image_errors({"avatar": [chyba]}, ("avatar",))

                self.assertIs(vysledok["avatar"][0], chyba)

    def test_premenia_sa_len_pole_zo_zoznamu(self):
        """Rovnaký kód pri inom poli (napr. `empty` pri zozname) a pole mimo zoznamu sa nemenia."""
        zoznam_prazdny = _chyba("Tento zoznam nemôže byť prázdny.", "empty")
        fotka = _chyba("Text od DRF.", "invalid_image")
        vstup = {"tags": [zoznam_prazdny], "avatar": [fotka]}

        vysledok = map_drf_image_errors(vstup, ("image",))

        self.assertIs(vysledok["tags"][0], zoznam_prazdny)
        self.assertIs(vysledok["avatar"][0], fotka)
        self.assertEqual(
            map_drf_image_errors(vstup, ("avatar",))["tags"], [zoznam_prazdny]
        )

    def test_pole_ktore_nie_je_zoznam_ani_chyba_pole_nic_nepokazi(self):
        """Slovník (chyby položiek), text, `None` aj chýbajúce pole ostanú bez zmeny a bez výnimky."""
        for hodnota in ({"0": ["x"]}, "invalid_image", None):
            with self.subTest(hodnota=hodnota):
                vysledok = map_drf_image_errors({"avatar": hodnota}, ("avatar",))

                self.assertEqual(vysledok, {"avatar": hodnota})
        self.assertEqual(map_drf_image_errors({"bio": []}, ("avatar",)), {"bio": []})

    def test_chyby_pola_v_n_tici_sa_premenia_na_zoznam(self):
        """DRF posiela zoznamy, ale n-tica chýb sa spracuje rovnako; výsledok je zoznam."""
        chyba = _chyba("Text od DRF.", "invalid_image")

        vysledok = map_drf_image_errors({"avatar": (chyba,)}, ("avatar",))

        self.assertIsInstance(vysledok["avatar"], list)
        self.assertEqual(
            [prvok.code for prvok in vysledok["avatar"]], ["image_invalid_content"]
        )

    def test_vstup_sa_nemeni_a_poradie_aj_pocet_chyb_ostavaju(self):
        """Výsledok je nový slovník; pri viacerých chybách poľa ostane poradie a každá chyba sa spracuje zvlášť."""
        prva = _chyba("Text od DRF.", "invalid_image")
        druha = _chyba("Veľké.", "image_too_large")
        vstup = {"avatar": [prva, druha], "bio": [_chyba("Dlhé.", "bio_too_long")]}

        vysledok = map_drf_image_errors(vstup, ("avatar",))

        self.assertEqual(
            [chyba.code for chyba in vysledok["avatar"]],
            ["image_invalid_content", "image_too_large"],
        )
        self.assertIs(vysledok["avatar"][1], druha)
        self.assertEqual(vysledok["bio"], vstup["bio"])
        self.assertEqual(
            [chyba.code for chyba in vstup["avatar"]],
            ["invalid_image", "image_too_large"],
        )
        self.assertIsNot(vysledok, vstup)

    def test_vstup_ktory_nie_je_slovnik_sa_vrati_nezmeneny(self):
        """Zoznam, text a `None` (chyby bez polí) prejdú tak, ako prišli."""
        for vstup in (["chyba"], "chyba", None):
            with self.subTest(vstup=vstup):
                self.assertIs(map_drf_image_errors(vstup, ("avatar",)), vstup)

    def test_vety_su_rovnake_ako_z_validatora_fotky(self):
        """Veta zo servera je tá istá, akú pošle `validate_image_file`: pri zmene vety validátora test upozorní na rozdiel."""
        pripady = (
            ("fotka.jpg", make_image("TIFF"), IMAGE_INVALID_CONTENT_TEXT),
            ("fotka.bmp", make_image("BMP"), TEXT_TYP_NEPOVOLENY),
        )
        for nazov, obsah, ocakavany_text in pripady:
            with self.subTest(subor=nazov):
                with self.assertRaises(DjangoValidationError) as kontext:
                    validate_image_file(SimpleUploadedFile(nazov, obsah))

                self.assertEqual(kontext.exception.messages, [ocakavany_text])

    def test_kody_aj_vety_sedia_s_katalogmi_vo_vsetkych_jazykoch(self):
        """Oba kódy majú preklad v šiestich jazykoch (typ so zástupným `{allowed}`) a slovenský katalóg má vetu zo servera."""
        for jazyk in JAZYKY:
            with self.subTest(jazyk=jazyk):
                katalog = _katalog(jazyk)

                self.assertTrue(katalog["image_invalid_content"].strip())
                self.assertIn("{allowed}", katalog["image_type_not_allowed"])
        sk = _katalog("sk")
        self.assertEqual(sk["image_invalid_content"], IMAGE_INVALID_CONTENT_TEXT)
        self.assertEqual(
            sk["image_type_not_allowed"].format(allowed=POVOLENE_PRIPONY_TEXT),
            TEXT_TYP_NEPOVOLENY,
        )


@override_settings(
    SAFESEARCH_ENABLED=False,
    DEBUG=False,
    IMAGE_MAX_SIZE_MB=5,
    ALLOWED_IMAGE_EXTENSIONS=POVOLENE_PRIPONY,
    RATE_LIMITING_ENABLED=False,
)
class FotkaProfiluPredvoleneKodyTests(APITestCase):
    """`PATCH /api/auth/profile/` so zlým súborom v poli `avatar`: obálka `invalid_data` s kódmi fotiek."""

    def setUp(self):
        """Prihlásený používateľ a dočasné úložisko súborov."""
        cache.clear()
        self.addCleanup(cache.clear)
        priecinok = tempfile.TemporaryDirectory()
        self.addCleanup(priecinok.cleanup)
        media = override_settings(MEDIA_ROOT=priecinok.name)
        media.enable()
        self.addCleanup(media.disable)
        self.pouzivatel = _pouzivatel("fotka-profilu-kody")
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:update_profile")

    def _nahraj(self, nazov, obsah):
        """Odošle súbor ako novú fotku profilu (multipart)."""
        fotka = SimpleUploadedFile(
            nazov, obsah, content_type="application/octet-stream"
        )
        return self.client.patch(self.url, {"avatar": fotka}, format="multipart")

    def _over(self, odpoved, kod, text, parametre=None):
        """Obálka: celkový text a kód `invalid_data`, chyba poľa `avatar` s kódom fotky a parametrami (ak majú byť)."""
        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        telo = odpoved.json()
        self.assertEqual(telo["error"], "Neplatné údaje")
        self.assertEqual(telo["error_code"], "invalid_data")
        self.assertEqual(telo["validation_errors"], {"avatar": [text]})
        self.assertEqual(telo["details"], telo["validation_errors"])
        self.assertEqual(telo["error_codes"], {"avatar": [kod]})
        if parametre is None:
            self.assertNotIn("error_field_params", telo)
        else:
            self.assertEqual(telo["error_field_params"], {"avatar": [parametre]})

    def test_subor_ktory_nie_je_obrazok_vrati_kod_obsahu_fotky(self):
        """Text, PDF, SVG aj prázdny súbor: `image_invalid_content`, veta z katalógu a bez parametrov."""
        for nazov, obsah in SUBORY_BEZ_OBRAZKA:
            with self.subTest(subor=nazov):
                self._over(
                    self._nahraj(nazov, obsah),
                    "image_invalid_content",
                    IMAGE_INVALID_CONTENT_TEXT,
                )

    def test_neznama_pripona_vrati_typ_s_povolenymi_priponami(self):
        """Platný obrázok pod príponou `.xyz`, `.txt` alebo bez prípony: `image_type_not_allowed` a zoznam prípon v `error_field_params`."""
        for nazov, obsah in SUBORY_S_NEZNAMOU_PRIPONOU:
            with self.subTest(subor=nazov):
                self._over(
                    self._nahraj(nazov, obsah),
                    "image_type_not_allowed",
                    TEXT_TYP_NEPOVOLENY,
                    {"allowed": POVOLENE_PRIPONY_TEXT},
                )

    def test_kody_validatora_fotky_sa_nezmenili(self):
        """Fotky, ktoré odmietol už validátor (TIFF pod `.jpg`, BMP), majú tie isté kódy a vety ako doteraz."""
        self._over(
            self._nahraj("fotka.jpg", make_image("TIFF")),
            "image_invalid_content",
            IMAGE_INVALID_CONTENT_TEXT,
        )
        self._over(
            self._nahraj("fotka.bmp", make_image("BMP")),
            "image_type_not_allowed",
            TEXT_TYP_NEPOVOLENY,
            {"allowed": POVOLENE_PRIPONY_TEXT},
        )

    def test_dlhy_nazov_suboru_platnej_fotky_sa_uz_neodmieta(self):
        """Nález 421 (oprava): dlhý názov (300 znakov) platnej fotky už neodmietne kód `max_length` – server názov aj tak
        premenuje (`avatar_upload_to`), pôvodný sa nikdy neuloží."""
        odpoved = self._nahraj("a" * 296 + ".png", _png())

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        for kluc in ("error", "error_code", "error_codes", "error_field_params"):
            self.assertNotIn(kluc, odpoved.json())

    def test_dlhy_nazov_suboru_neplatnej_fotky_sa_stale_odmietne_podla_obsahu(self):
        """Nález 421 (oprava): dlhý názov (300 znakov) neplatnej fotky sa stále odmietne, no podľa obsahu, nie dĺžky názvu."""
        self._over(
            self._nahraj("a" * 296 + ".jpg", NOT_AN_IMAGE),
            "image_invalid_content",
            IMAGE_INVALID_CONTENT_TEXT,
        )

    def test_platna_fotka_sa_ulozi(self):
        """Platná fotka profilu prejde a odpoveď nemá chybové polia."""
        odpoved = self._nahraj("fotka.png", _png())

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        for kluc in ("error", "error_code", "error_codes", "error_field_params"):
            self.assertNotIn(kluc, odpoved.json())

    def test_vety_zo_servera_sedia_so_slovenskym_katalogom(self):
        """Veta zo servera je slovenská veta z katalógu (s dosadenými príponami): frontend ju v slovenčine ukáže bez prekladu."""
        katalog = _katalog("sk")
        obsah = self._nahraj("falosny.jpg", NOT_AN_IMAGE).json()
        typ = self._nahraj("fotka.xyz", _png()).json()

        self.assertEqual(
            obsah["validation_errors"]["avatar"], [katalog["image_invalid_content"]]
        )
        self.assertEqual(
            typ["validation_errors"]["avatar"],
            [
                katalog["image_type_not_allowed"].format(
                    **typ["error_field_params"]["avatar"][0]
                )
            ],
        )


@override_settings(
    SAFESEARCH_ENABLED=False,
    DEBUG=False,
    IMAGE_MAX_SIZE_MB=5,
    ALLOWED_IMAGE_EXTENSIONS=POVOLENE_PRIPONY,
    RATE_LIMITING_ENABLED=False,
)
class FotkaSpravyPredvoleneKodyTests(APITestCase):
    """Odoslanie správy a začatie konverzácie so zlým súborom v poli `image`: `error` s kódom fotky."""

    def setUp(self):
        """Dvaja používatelia, priama konverzácia, vypnuté push správy a dočasné úložisko fotiek."""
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
        self.prvy = _pouzivatel("fotka-spravy-kody-prvy")
        self.druhy = _pouzivatel("fotka-spravy-kody-druhy")
        self.konverzacia = open_or_create_direct_conversation(
            actor=self.prvy, target=self.druhy
        ).conversation
        self.client.force_authenticate(user=self.prvy)
        self.url_odoslania = reverse(
            "accounts:messaging_send_message",
            kwargs={"conversation_id": self.konverzacia.id},
        )
        self.url_zaciatku = reverse("accounts:messaging_send_direct_message")

    def _subor(self, nazov, obsah):
        """Súbor, ako ho pošle klient."""
        return SimpleUploadedFile(nazov, obsah, content_type="application/octet-stream")

    def _over(self, odpoved, kod, text, parametre=None):
        """Telo odmietnutia: `error`, `error_code`, voliteľné `error_params` a nič iné (bez `validation_errors`)."""
        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        ocakavane = {"error": text, "error_code": kod}
        if parametre:
            ocakavane["error_params"] = parametre
        self.assertEqual(odpoved.json(), ocakavane)

    def test_subor_ktory_nie_je_obrazok_vrati_kod_obsahu_fotky(self):
        """Text, PDF, SVG aj prázdny súbor pri odoslaní správy: `image_invalid_content` a správa sa neuloží."""
        for nazov, obsah in SUBORY_BEZ_OBRAZKA:
            with self.subTest(subor=nazov):
                odpoved = self.client.post(
                    self.url_odoslania,
                    {"image": self._subor(nazov, obsah)},
                    format="multipart",
                )

                self._over(odpoved, "image_invalid_content", IMAGE_INVALID_CONTENT_TEXT)
        self.assertEqual(Message.objects.count(), 0)

    def test_neznama_pripona_vrati_typ_s_povolenymi_priponami(self):
        """Platný obrázok pod príponou `.xyz`, `.txt` alebo bez prípony: `image_type_not_allowed` s príponami v `error_params`."""
        for nazov, obsah in SUBORY_S_NEZNAMOU_PRIPONOU:
            with self.subTest(subor=nazov):
                odpoved = self.client.post(
                    self.url_odoslania,
                    {"image": self._subor(nazov, obsah)},
                    format="multipart",
                )

                self._over(
                    odpoved,
                    "image_type_not_allowed",
                    TEXT_TYP_NEPOVOLENY,
                    {"allowed": POVOLENE_PRIPONY_TEXT},
                )
        self.assertEqual(Message.objects.count(), 0)

    def test_zaciatok_konverzacie_so_zlym_suborom_dostane_rovnake_kody(self):
        """Prvá správa s fotkou (začiatok konverzácie) má rovnaké telo a konverzácia nevznikne."""
        treti = _pouzivatel("fotka-spravy-kody-treti")
        pocet_konverzacii = Conversation.objects.count()
        pripady = (
            (
                "falosny.jpg",
                NOT_AN_IMAGE,
                "image_invalid_content",
                IMAGE_INVALID_CONTENT_TEXT,
                None,
            ),
            (
                "fotka.xyz",
                _png(),
                "image_type_not_allowed",
                TEXT_TYP_NEPOVOLENY,
                {"allowed": POVOLENE_PRIPONY_TEXT},
            ),
        )
        for nazov, obsah, kod, text, parametre in pripady:
            with self.subTest(subor=nazov):
                odpoved = self.client.post(
                    self.url_zaciatku,
                    {"target_user_id": treti.id, "image": self._subor(nazov, obsah)},
                    format="multipart",
                )

                self._over(odpoved, kod, text, parametre)
        self.assertEqual(Conversation.objects.count(), pocet_konverzacii)

    def test_zly_subor_s_textom_je_stale_odmietnuty(self):
        """Správa s textom a zlým súborom sa neodošle: fotka sa kontroluje aj vtedy, keď správa nesie text."""
        odpoved = self.client.post(
            self.url_odoslania,
            {"image": self._subor("falosny.jpg", NOT_AN_IMAGE), "text": "Ahoj"},
            format="multipart",
        )

        self._over(odpoved, "image_invalid_content", IMAGE_INVALID_CONTENT_TEXT)
        self.assertEqual(Message.objects.count(), 0)

    def test_dlhy_nazov_suboru_sa_v_sprave_prijme(self):
        """Fotka v správe nemá limit na názov súboru: názov nad 100 znakov prejde (nález 421: od opravy aj avatar)."""
        odpoved = self.client.post(
            self.url_odoslania,
            {"image": self._subor("b" * 296 + ".png", _png())},
            format="multipart",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_201_CREATED)

    def test_vety_zo_servera_sedia_so_slovenskym_katalogom(self):
        """Veta zo servera je slovenská veta z katalógu (s dosadenými príponami), rovnako ako pri fotke profilu."""
        katalog = _katalog("sk")
        obsah = self.client.post(
            self.url_odoslania,
            {"image": self._subor("falosny.jpg", NOT_AN_IMAGE)},
            format="multipart",
        ).json()
        typ = self.client.post(
            self.url_odoslania,
            {"image": self._subor("fotka.xyz", _png())},
            format="multipart",
        ).json()

        self.assertEqual(obsah["error"], katalog["image_invalid_content"])
        self.assertEqual(
            typ["error"],
            katalog["image_type_not_allowed"].format(**typ["error_params"]),
        )
