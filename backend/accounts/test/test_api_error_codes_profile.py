"""Chybové kódy pri uložení profilu (nález 385, 4. oblasť, R96 a R98).

Každá chyba z tohto koncového bodu nesie popri slovenskom texte (`error`, pri poliach zoznam textov) aj stabilný kód,
podľa ktorého frontend zobrazí preklad v jazyku rozhrania. Profil vracia obálku `invalid_data` s kódmi polí v
`error_codes`; chyby fotky avatara nesú navyše `error_field_params` (najväčšia veľkosť, povolené prípony), lebo DRF
hodnoty z chyby poľa zahodí. Hlášky s internými názvami (`individual`, `company`, `reason`) majú nové znenie bez nich.
"""

import os
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import serializers, status
from rest_framework.exceptions import ErrorDetail
from rest_framework.test import APITestCase

from accounts import api_errors
from accounts.serializers import UserProfileSerializer
from swaply.validators import BioValidator, NameValidator, PhoneValidator, URLValidator

User = get_user_model()

INTERNE_NAZVY = ("individual", "company", "reason", "accepted")


def _chyba(text, kod):
    """Chyba poľa tak, ako ju vráti DRF: text s kódom."""
    return ErrorDetail(text, code=kod)


def _pouzivatel(meno, **udaje):
    """Overený používateľ s heslom `StrongPass123`."""
    return User.objects.create_user(
        username=meno,
        email=f"{meno}@example.com",
        password="StrongPass123",
        is_verified=True,
        **udaje,
    )


def _png_so_sumom(rozmer):
    """Platný PNG zo šumu: nedá sa stlačiť, takže zaberie približne `rozmer`² × 3 bajty."""
    buf = BytesIO()
    Image.frombytes("RGB", (rozmer, rozmer), os.urandom(rozmer * rozmer * 3)).save(
        buf, "PNG"
    )
    return SimpleUploadedFile("velka.png", buf.getvalue(), content_type="image/png")


def _bmp():
    """Platný obrázok, ktorého prípona nepatrí medzi povolené prípony fotiek."""
    buf = BytesIO()
    Image.new("RGB", (8, 8), (10, 120, 200)).save(buf, "BMP")
    return SimpleUploadedFile("obrazok.bmp", buf.getvalue(), content_type="image/bmp")


class ParametreChybPoliTests(SimpleTestCase):
    """`field_error_params_of` a obálka `validation_envelope_response` s kľúčom `error_field_params`."""

    def test_chyba_bez_parametrov_nema_ziadne_parametre(self):
        """Chyba, ktorá v texte nemá číslo ani zoznam, parametre nenesie."""
        errors = {
            "first_name": [_chyba("Meno musí mať aspoň 2 znaky", "name_too_short")]
        }
        self.assertEqual(api_errors.field_error_params_of(errors), {})

    @override_settings(IMAGE_MAX_SIZE_MB=7)
    def test_velkost_fotky_sa_berie_z_nastavenia(self):
        """Najväčšia veľkosť je rovnaká hodnota, akú porovnáva `validate_image_file`."""
        errors = {
            "avatar": [
                _chyba(
                    "Obrázok je príliš veľký. Maximálna veľkosť je 7MB.",
                    "image_too_large",
                )
            ]
        }
        self.assertEqual(
            api_errors.field_error_params_of(errors), {"avatar": [{"max_mb": 7}]}
        )

    @override_settings(ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".PNG"])
    def test_povolene_pripony_idu_ako_jeden_zoznam_malymi_pismenami(self):
        """Zoznam prípon je text s čiarkami, v rovnakom tvare ako v texte zo servera."""
        errors = {"avatar": [_chyba("Neplatný typ súboru.", "image_type_not_allowed")]}
        self.assertEqual(
            api_errors.field_error_params_of(errors),
            {"avatar": [{"allowed": ".jpg, .png"}]},
        )

    @override_settings(IMAGE_MAX_SIZE_MB=5)
    def test_parametre_su_v_poradi_kodov_a_none_pri_chybe_bez_parametrov(self):
        """Hodnoty ležia na rovnakej pozícii ako kódy v `error_codes`, aby frontend vedel priradiť text k hodnotám."""
        errors = {
            "avatar": [
                _chyba("Súbor nie je obrázok.", "invalid_image"),
                _chyba("Veľký.", "image_too_large"),
            ],
            "bio": [_chyba("Dlhé.", "bio_too_long")],
        }
        self.assertEqual(
            api_errors.field_error_params_of(errors), {"avatar": [None, {"max_mb": 5}]}
        )

    def test_nezoznam_a_nemapovanie_sa_ignoruju(self):
        """Pokazený vstup nič nepokazí: výsledok je prázdny."""
        for errors in (
            None,
            "text",
            ["chyba"],
            {"avatar": "image_too_large"},
            {"avatar": None},
        ):
            with self.subTest(errors=errors):
                self.assertEqual(api_errors.field_error_params_of(errors), {})

    @override_settings(IMAGE_MAX_SIZE_MB=5)
    def test_obalka_nesie_error_field_params_len_ak_su_parametre(self):
        """Obálka má `error_field_params` vedľa `error_codes`; bez parametrov kľúč v odpovedi nie je."""
        s_parametrami = api_errors.validation_envelope_response(
            "Neplatné údaje",
            "invalid_data",
            {"avatar": [_chyba("Veľký.", "image_too_large")]},
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            s_parametrami.data["error_codes"], {"avatar": ["image_too_large"]}
        )
        self.assertEqual(
            s_parametrami.data["error_field_params"], {"avatar": [{"max_mb": 5}]}
        )
        bez_parametrov = api_errors.validation_envelope_response(
            "Neplatné údaje",
            "invalid_data",
            {"bio": [_chyba("Dlhé.", "bio_too_long")]},
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertNotIn("error_field_params", bez_parametrov.data)
        self.assertEqual(bez_parametrov.data["error_code"], "invalid_data")
        self.assertEqual(
            bez_parametrov.data["details"], bez_parametrov.data["validation_errors"]
        )


class ValidatoryProfiluKodyTests(SimpleTestCase):
    """Každý validátor, ktorý používa profil, nesie kód v `ValidationError.code`."""

    def _kod_a_text(self, volanie):
        """Zavolá validátor, ktorý má zlyhať, a vráti kód a text výnimky."""
        with self.assertRaises(DjangoValidationError) as ctx:
            volanie()
        return ctx.exception.code, ctx.exception.messages[0]

    def test_validatory_mena_telefonu_a_bio(self):
        """Meno, telefón a bio: kód aj nezmenený slovenský text."""
        pripady = (
            (
                lambda: NameValidator.validate_name("", "Meno"),
                "name_required",
                "Meno je povinné",
            ),
            (
                lambda: NameValidator.validate_name("A", "Meno"),
                "name_too_short",
                "Meno musí mať aspoň 2 znaky",
            ),
            (
                lambda: NameValidator.validate_name("A" * 51, "Priezvisko"),
                "name_too_long",
                "Priezvisko môže mať maximálne 50 znakov",
            ),
            (
                lambda: NameValidator.validate_name("Peter!", "Meno"),
                "name_invalid_characters",
                "Meno môže obsahovať len písmená, čísla, medzery a pomlčky",
            ),
            (
                lambda: PhoneValidator.validate_phone("abc"),
                "phone_invalid",
                "Zadajte platné telefónne číslo",
            ),
            (
                lambda: PhoneValidator.validate_phone("1234567890123456"),
                "phone_invalid_length",
                "Telefónne číslo má neplatnú dĺžku",
            ),
            (
                lambda: BioValidator.validate_bio("a" * 151),
                "bio_too_long",
                "Bio môže mať maximálne 150 znakov",
            ),
        )
        for volanie, kod, text in pripady:
            with self.subTest(kod=kod):
                self.assertEqual(self._kod_a_text(volanie), (kod, text))

    def test_validatory_adries_nesu_kod_aj_v_kratkej_podobe(self):
        """`validate_url` (sociálne siete) má rovnaké kódy ako `normalize_url` (weby)."""
        pripady = (
            (
                lambda: URLValidator.validate_url("ftp://a.example", "LinkedIn"),
                "url_scheme_required",
                "LinkedIn musí začínať s http:// alebo https://",
            ),
            (
                lambda: URLValidator.validate_url("https://" + "x" * 200, "LinkedIn"),
                "url_too_long",
                "LinkedIn je príliš dlhá",
            ),
            (
                lambda: URLValidator.normalize_url(
                    "javascript:alert(1)", "Webová stránka"
                ),
                "url_scheme_unsupported",
                "Webová stránka obsahuje nepodporovanú schému",
            ),
            (
                lambda: URLValidator.normalize_url(
                    "https://" + "x" * 200, "Webová stránka"
                ),
                "url_too_long",
                "Webová stránka je príliš dlhá (max. 200 znakov)",
            ),
        )
        for volanie, kod, text in pripady:
            with self.subTest(kod=kod, text=text):
                self.assertEqual(self._kod_a_text(volanie), (kod, text))


class VetvyProfiluBezCestyCezDrfTests(SimpleTestCase):
    """Vetvy, ktoré DRF pri uložení profilu predbehne vlastnou kontrolou, ale validátor ich má (kód v každej z nich)."""

    def setUp(self):
        """Serializér bez inštancie: `validate_*` sa volajú priamo."""
        self.serializer = UserProfileSerializer()

    def _kod_a_text(self, volanie):
        """Zavolá `validate_*`, ktoré má zlyhať, a vráti kód a text prvej chyby."""
        with self.assertRaises(serializers.ValidationError) as ctx:
            volanie()
        chyba = ctx.exception.detail[0]
        return chyba.code, str(chyba)

    def test_typ_uctu_mimo_povolenych_hodnot_ma_nove_znenie_bez_internych_nazvov(self):
        """R98: namiesto „individual“ a „company“ je „osobný alebo firemný“, ako v štítkoch rozhrania."""
        kod, text = self._kod_a_text(
            lambda: self.serializer.validate_user_type("admin")
        )
        self.assertEqual(kod, "profile_user_type_invalid")
        self.assertEqual(text, "Typ účtu môže byť iba osobný alebo firemný.")
        for nazov in INTERNE_NAZVY:
            self.assertNotIn(nazov, text)

    def test_lokacia_okres_a_profesia_nad_limit_maju_vlastny_kod(self):
        """Dĺžka lokácie, okresu a profesie sa kontroluje aj vo validátore polí (model má vlastné, zhodné limity)."""
        pripady = (
            (
                lambda: self.serializer.validate_location("L" * 26),
                "location_too_long",
                "Lokácia môže mať maximálne 25 znakov",
            ),
            (
                lambda: self.serializer.validate_district("D" * 101),
                "district_too_long",
                "Okres môže mať maximálne 100 znakov",
            ),
            (
                lambda: self.serializer.validate_job_title("J" * 26),
                "job_title_too_long",
                "Profesia môže mať maximálne 25 znakov",
            ),
        )
        for volanie, kod, text in pripady:
            with self.subTest(kod=kod):
                self.assertEqual(self._kod_a_text(volanie), (kod, text))


class UlozenieProfiluKodyTests(APITestCase):
    """`PATCH /api/auth/profile/`: obálka `invalid_data` s kódmi polí v `error_codes`."""

    def setUp(self):
        """Prihlásený používateľ s osobným účtom."""
        self.pouzivatel = _pouzivatel("profil-kody")
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:update_profile")

    def _uloz(self, udaje, format="json"):
        """Odošle zmenu profilu."""
        return self.client.patch(self.url, udaje, format=format)

    def _over(self, response, pole, kod, text):
        """Obálka má celkový text a kód, chybu poľa s textom a jej kód; `details` a `validation_errors` sú rovnaké."""
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error"], "Neplatné údaje")
        self.assertEqual(response.data["error_code"], "invalid_data")
        self.assertEqual(response.data["details"][pole], [text])
        self.assertEqual(response.data["validation_errors"], response.data["details"])
        self.assertEqual(response.data["error_codes"][pole], [kod])

    def test_chyby_poli_nesu_kod_a_nezmeneny_text(self):
        """Každá chyba poľa, ktorú validátor vráti, má svoj kód v `error_codes` pod rovnakým poľom."""
        pripady = (
            (
                {"first_name": "A"},
                "first_name",
                "name_too_short",
                "Meno musí mať aspoň 2 znaky",
            ),
            (
                {"first_name": "A" * 51},
                "first_name",
                "name_too_long",
                "Meno môže mať maximálne 50 znakov",
            ),
            (
                {"first_name": "Peter!"},
                "first_name",
                "name_invalid_characters",
                "Meno môže obsahovať len písmená, čísla, medzery a pomlčky",
            ),
            (
                {"last_name": "B" * 51},
                "last_name",
                "name_too_long",
                "Priezvisko môže mať maximálne 50 znakov",
            ),
            (
                {"phone": "abc"},
                "phone",
                "phone_invalid",
                "Zadajte platné telefónne číslo",
            ),
            (
                {"bio": "a" * 151},
                "bio",
                "bio_too_long",
                "Bio môže mať maximálne 150 znakov",
            ),
            (
                {"job_title": "J" * 26},
                "job_title",
                "job_title_too_long",
                "Profesia môže mať maximálne 25 znakov",
            ),
            (
                {"ico": "abc12345"},
                "ico",
                "ico_not_numeric",
                "IČO môže obsahovať iba číslice",
            ),
            (
                {"ico": "1234567"},
                "ico",
                "ico_invalid_length",
                "IČO musí mať 8 až 14 číslic",
            ),
            (
                {"website": "javascript:alert(1)"},
                "website",
                "url_scheme_unsupported",
                "Webová stránka obsahuje nepodporovanú schému",
            ),
            (
                {"linkedin": "ftp://a.example/x"},
                "linkedin",
                "url_scheme_required",
                "LinkedIn musí začínať s http:// alebo https://",
            ),
        )
        for udaje, pole, kod, text in pripady:
            with self.subTest(pole=pole, kod=kod):
                response = self._uloz(udaje)
                self._over(response, pole, kod, text)
                self.assertNotIn("error_field_params", response.data)

    def test_celkove_meno_nad_35_znakov_ma_kod_na_poli_first_name(self):
        """Meno a priezvisko spolu nad 35 znakov: chyba je pri `first_name`, ako doteraz, s vlastným kódom."""
        response = self._uloz({"first_name": "A" * 20, "last_name": "B" * 20})
        self._over(
            response,
            "first_name",
            "full_name_too_long",
            "Celé meno (meno a priezvisko) môže mať maximálne 35 znakov vrátane medzier.",
        )

    def test_firemny_ucet_bez_nazvu_firmy_ma_kod_na_poli_company_name(self):
        """Prepnutie na firemný účet s prázdnym názvom firmy: chyba je pri `company_name` s vlastným kódom."""
        response = self._uloz({"user_type": "company", "company_name": ""})
        self._over(
            response, "company_name", "company_name_required", "Názov firmy je povinný."
        )

    def test_firma_potrebuje_dva_znaky(self):
        """Pri prepnutí aj úprave firmy sa overí názov zaslaný samostatne."""
        self._over(
            self._uloz({"user_type": "company", "company_name": " A "}),
            "company_name",
            "company_name_too_short",
            "Názov firmy musí mať aspoň 2 znaky.",
        )
        self.assertEqual(
            self._uloz({"user_type": "company", "company_name": "AB"}).status_code, 200
        )
        self._over(
            self._uloz({"company_name": "A", "last_name": ""}),
            "company_name",
            "company_name_too_short",
            "Názov firmy musí mať aspoň 2 znaky.",
        )

    def test_povodny_kratky_nazov_firmy_neblokuje_zmenu_bio(self):
        """Starý účet môže zmeniť iný údaj, kým upravený názov už musí splniť minimum."""
        self.pouzivatel.user_type = "company"
        self.pouzivatel.company_name = "A"
        self.pouzivatel.save(update_fields=["user_type", "company_name"])
        self.assertEqual(self._uloz({"bio": "Nový opis"}).status_code, 200)
        self.pouzivatel.refresh_from_db()
        self.assertEqual(self.pouzivatel.company_name, "A")

    def test_dlhy_druhy_web_ma_kod_na_rovnakom_indexe(self):
        """Obálka zachová pozíciu neplatnej adresy v texte aj kóde."""
        response = self._uloz(
            {
                "additional_websites": [
                    "https://a.example",
                    "https://b.example/" + "a" * 190,
                ]
            }
        )
        self.assertEqual(response.status_code, 400)
        telo = response.json()
        self.assertEqual(
            telo["error_codes"]["additional_websites"], {"1": ["max_length"]}
        )
        self.assertTrue(telo["validation_errors"]["additional_websites"]["1"][0])

    def test_viac_ako_pat_webov_ma_kod_na_poli_additional_websites(self):
        """Hlavný web a päť ďalších je šesť odkazov: chyba je pri `additional_websites` s vlastným kódom."""
        response = self._uloz(
            {
                "website": "https://a.example",
                "additional_websites": [f"https://w{i}.example" for i in range(5)],
            }
        )
        self._over(
            response,
            "additional_websites",
            "websites_limit_reached",
            "Maximálny počet webových odkazov je 5 (hlavný web + dodatočné).",
        )

    def test_viac_poli_naraz_ma_kod_pri_kazdom_z_nich(self):
        """Dve chybné polia: oba kódy sú v `error_codes` pod svojimi poľami."""
        response = self._uloz({"first_name": "A", "bio": "a" * 151})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["error_codes"],
            {"first_name": ["name_too_short"], "bio": ["bio_too_long"]},
        )

    def test_predvolene_hlasky_drf_nesu_svoj_kod_a_text_ostava(self):
        """Pole, ktoré predbehne DRF (najväčšia dĺžka z modelu), má kód DRF; text a tvar odpovede sa nemenia."""
        response = self._uloz({"location": "L" * 26})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "invalid_data")
        self.assertEqual(response.data["error_codes"], {"location": ["max_length"]})
        self.assertEqual(
            response.data["details"]["location"],
            ["Uistite sa, že toto pole nemá viac ako 25 znakov."],
        )

    def test_uspesne_ulozenie_nema_ziadne_chybove_polia(self):
        """Platná zmena ostáva bez zmeny: 200, správa a používateľ, bez kódov chýb."""
        response = self._uloz({"bio": "Nové bio"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["message"], "Profil bol úspešne aktualizovaný")
        for kluc in ("error", "error_code", "error_codes", "error_field_params"):
            self.assertNotIn(kluc, response.data)

    @override_settings(IMAGE_MAX_SIZE_MB=1)
    def test_prilis_velky_avatar_nesie_najvacsiu_velkost_v_error_field_params(self):
        """Veľkosť zo servera ide vedľa kódu: preklad `{max_mb}` ju dosadí do textu v jazyku rozhrania."""
        response = self._uloz({"avatar": _png_so_sumom(700)}, format="multipart")
        self._over(
            response,
            "avatar",
            "image_too_large",
            "Obrázok je príliš veľký. Maximálna veľkosť je 1MB.",
        )
        self.assertEqual(
            response.data["error_field_params"], {"avatar": [{"max_mb": 1}]}
        )

    @override_settings(ALLOWED_IMAGE_EXTENSIONS=[".jpg", ".png"])
    def test_nepovolena_pripona_avatara_nesie_zoznam_povolenych_v_error_field_params(
        self,
    ):
        """Zoznam prípon zo servera ide vedľa kódu: preklad `{allowed}` ho dosadí do textu."""
        response = self._uloz({"avatar": _bmp()}, format="multipart")
        self._over(
            response,
            "avatar",
            "image_type_not_allowed",
            "Neplatný typ súboru. Povolené sú: .jpg, .png.",
        )
        self.assertEqual(
            response.data["error_field_params"], {"avatar": [{"allowed": ".jpg, .png"}]}
        )

    def test_nepodporovany_obsah_avatara_nema_parametre(self):
        """Súbor, ktorý nie je obrázok, nemá v texte číslo, takže `error_field_params` v odpovedi nie je."""
        response = self._uloz(
            {
                "avatar": SimpleUploadedFile(
                    "falosny.jpg", b"to nie je obrazok", content_type="image/jpeg"
                )
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        # Predvolený kód DRF `invalid_image` sa premenil na kód fotiek (K81); podrobnosti sú v novom súbore testov.
        self.assertEqual(
            response.data["error_codes"], {"avatar": ["image_invalid_content"]}
        )
        self.assertNotIn("error_field_params", response.data)
