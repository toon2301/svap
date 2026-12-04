"""Chybové kódy pri prihlásení, registrácii, overení emailu a obnove hesla (nález 385, 2. oblasť, R96).

Každá chyba z týchto koncových bodov nesie popri textu `error` aj stabilný kód `error_code` (pri chybách
polí `error_codes`), podľa ktorého frontend zobrazí preklad v jazyku rozhrania. Slovenský text ostáva
rovnaký ako doteraz; zmenili sa len dve hlášky: obsadený email (namiesto predvoleného textu DRF sa ukáže
text napísaný v kóde) a nesprávny tvar tokenu overenia (namiesto anglického „Must be a valid UUID.“).
Hlášky dvojfázového overenia (R12), Google prihlásenia a koncového bodu `ping` ostávajú bez kódu.
"""

from datetime import timedelta
from unittest.mock import patch

import requests
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.exceptions import ValidationError as DjangoValidationError
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from rest_framework import serializers, status
from rest_framework.test import APITestCase

from accounts import api_errors
from accounts.auth_serializers import (
    EmailVerificationSerializer,
    UserLoginSerializer,
    UserRegistrationSerializer,
)
from accounts.models import EmailVerification
from swaply.validators import CAPTCHAValidator, EmailValidator, URLValidator

User = get_user_model()

HESLO = "Silne-Heslo-2026x"


def _registracia(**zmeny):
    """Platné údaje registrácie; `zmeny` prepíšu jednotlivé polia."""
    udaje = {
        "username": "Novy Pouzivatel",
        "email": "novy@example.com",
        "password": HESLO,
        "password_confirm": HESLO,
        "user_type": "individual",
        "captcha_token": "test_captcha_token",
    }
    udaje.update(zmeny)
    return udaje


class PomocnikyAuthOdpovediTests(SimpleTestCase):
    """Pomocníci z `accounts/api_errors.py` pre prihlásenie, registráciu a obnovu hesla."""

    def test_odpoved_s_textom_moze_niest_dalsie_polia(self):
        """`extra` pribudne vedľa `error` a `error_code` (klient čítal napr. `verified`)."""
        response = api_errors.error_response(
            "Text.", "kod", status.HTTP_400_BAD_REQUEST, verified=False
        )
        self.assertEqual(
            response.data, {"error": "Text.", "error_code": "kod", "verified": False}
        )

    def test_odpoved_json_response_ma_rovnaky_tvar(self):
        """Pohľady s `JsonResponse` (reset hesla) dostanú rovnaký tvar ako pohľady s DRF `Response`."""
        response = api_errors.json_error_response(
            "Text.", "kod", status.HTTP_400_BAD_REQUEST, valid=False
        )
        self.assertEqual(response.status_code, 400)
        self.assertJSONEqual(
            response.content,
            {"error": "Text.", "error_code": "kod", "valid": False},
        )

    def test_obalka_validacie_nesie_text_kod_chyby_poli_a_ich_kody(self):
        """Chyby polí ostávajú v `details` aj `validation_errors`, kódy sú v `error_codes`."""

        class Maly(serializers.Serializer):
            meno = serializers.CharField()

            def validate(self, attrs):
                raise serializers.ValidationError("Celok.", code="kod_celku")

        zly = Maly(data={})
        self.assertFalse(zly.is_valid())
        response = api_errors.validation_envelope_response(
            "Neplatné údaje", "invalid_data", zly.errors, status.HTTP_400_BAD_REQUEST
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["error"], "Neplatné údaje")
        self.assertEqual(response.data["error_code"], "invalid_data")
        self.assertEqual(response.data["details"], {"meno": ["Toto pole je povinné."]})
        self.assertEqual(response.data["validation_errors"], response.data["details"])
        self.assertEqual(response.data["error_codes"], {"meno": ["required"]})


@override_settings(RATE_LIMITING_ENABLED=False)
class RegistraciaKodyTests(APITestCase):
    """Chyby registrácie: text sa nemení, pribudnú kódy."""

    def setUp(self):
        cache.clear()
        self.url = reverse("accounts:register")
        User.objects.create_user(
            username="Existujuci", email="existuje@example.com", password=HESLO
        )

    def _chyba(self, **zmeny):
        """Odošle registráciu s `zmenami` a vráti telo odpovede 400."""
        response = self.client.post(self.url, _registracia(**zmeny), format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        return response.data

    def test_obalka_chyby_validacie_ma_kod_invalid_data(self):
        """Text „Neplatné údaje“ ostáva, pribudne `error_code` a `error_codes`."""
        data = self._chyba(email="existuje@example.com")
        self.assertEqual(data["error"], "Neplatné údaje")
        self.assertEqual(data["error_code"], "invalid_data")
        self.assertEqual(data["details"], data["validation_errors"])

    def test_obsadeny_email_ma_vlastny_text_a_kod(self):
        """Predvolený validátor DRF už nezachytí duplicitu skôr („Používateľ s týmto E-mail už existuje.“, kód `unique`)."""
        data = self._chyba(email="existuje@example.com")
        self.assertEqual(
            data["validation_errors"]["email"],
            ["Používateľ s týmto emailom už existuje."],
        )
        self.assertEqual(data["error_codes"]["email"], ["register_email_taken"])

    def test_obsadene_meno_ma_kod(self):
        data = self._chyba(username="Existujuci")
        self.assertEqual(
            data["validation_errors"]["username"], ["Používateľské meno je už obsadené."]
        )
        self.assertEqual(data["error_codes"]["username"], ["register_username_taken"])

    def test_meno_nad_35_znakov_ma_kod(self):
        data = self._chyba(username="x" * 36)
        self.assertEqual(
            data["validation_errors"]["username"],
            ["Používateľské meno môže mať maximálne 35 znakov vrátane medzier."],
        )
        self.assertEqual(data["error_codes"]["username"], ["register_username_too_long"])

    def test_prazdne_meno_ma_kod_aj_ked_cez_api_zasiahne_skor_pravidlo_drf(self):
        """Cez API zasiahne skôr prázdne pole z DRF (`blank`); validátor ostáva poistkou."""
        with self.assertRaises(serializers.ValidationError) as ctx:
            UserRegistrationSerializer().validate_username("   ")
        self.assertEqual(
            str(ctx.exception.detail[0]), "Používateľské meno je povinné."
        )
        self.assertEqual(ctx.exception.get_codes(), ["register_username_required"])

    def test_nezhoda_hesiel_ma_kod_v_chybach_bez_pola(self):
        data = self._chyba(password_confirm="Ine-Heslo-2026x")
        self.assertEqual(
            data["validation_errors"]["non_field_errors"], ["Heslá sa nezhodujú."]
        )
        self.assertEqual(
            data["error_codes"]["non_field_errors"], ["register_passwords_mismatch"]
        )

    def test_firma_s_jednoznakovym_nazvom_ma_kod_na_poli(self):
        """Registrácia nemôže uložiť jednoznakový názov ani pri platnom používateľskom mene."""
        data = self._chyba(user_type="company", company_name="A")
        self.assertEqual(
            data["error_codes"]["company_name"], ["company_name_too_short"]
        )

    def test_firma_bez_nazvu_ma_kod(self):
        data = self._chyba(user_type="company")
        self.assertEqual(
            data["validation_errors"]["non_field_errors"], ["Názov firmy je povinný."]
        )
        self.assertEqual(
            data["error_codes"]["non_field_errors"], ["register_company_name_required"]
        )

    def test_dovody_zamietnutia_hesla_nesu_kody_djanga(self):
        """Texty ostávajú z Djanga (slovenčina), kódy sú stabilné: `password_too_common` a ďalšie."""
        data = self._chyba(password="Password123", password_confirm="Password123")
        self.assertEqual(
            data["validation_errors"]["password"],
            ["Toto heslo je používané príliš často."],
        )
        self.assertEqual(data["error_codes"]["password"], ["password_too_common"])
        data = self._chyba(password="Ab1", password_confirm="Ab1")
        self.assertEqual(data["error_codes"]["password"], ["password_too_short"])
        data = self._chyba(password="12345678901", password_confirm="12345678901")
        self.assertEqual(
            data["error_codes"]["password"],
            ["password_too_common", "password_entirely_numeric"],
        )

    def test_web_s_nebezpecnou_schemou_ma_kod(self):
        data = self._chyba(website="javascript:alert(1)")
        self.assertEqual(
            data["validation_errors"]["website"],
            ["Webová stránka obsahuje nepodporovanú schému"],
        )
        self.assertEqual(data["error_codes"]["website"], ["url_scheme_unsupported"])

    def test_web_pre_vlastnu_schemu_ma_kod(self):
        data = self._chyba(website="ftp2://example.com")
        self.assertEqual(
            data["validation_errors"]["website"],
            ["Webová stránka musí začínať s http:// alebo https://"],
        )
        self.assertEqual(data["error_codes"]["website"], ["url_scheme_required"])

    def test_web_ktory_je_po_doplneni_schemy_dlhsi_ako_200_znakov_ma_kod(self):
        data = self._chyba(website="a" * 193 + ".sk")
        self.assertEqual(
            data["validation_errors"]["website"],
            ["Webová stránka je príliš dlhá (max. 200 znakov)"],
        )
        self.assertEqual(data["error_codes"]["website"], ["url_too_long"])

    def test_web_bez_platnej_adresy_ma_kod(self):
        data = self._chyba(website="http://")
        self.assertEqual(
            data["validation_errors"]["website"],
            ["Webová stránka nie je platná URL adresa"],
        )
        self.assertEqual(data["error_codes"]["website"], ["url_invalid"])

    @patch("accounts.views.auth_registration_views.UserRegistrationSerializer.save")
    def test_chyba_pri_vytvarani_uctu_ma_kod(self, mock_save):
        mock_save.side_effect = RuntimeError("zlyhanie")
        response = self.client.post(self.url, _registracia(), format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {"error": "Chyba pri vytváraní účtu", "error_code": "register_failed"},
        )


class DjangoValidatoryHeslaKodyTests(SimpleTestCase):
    """Dôvody zamietnutia hesla pochádzajú z Djanga (`AUTH_PASSWORD_VALIDATORS`); frontend ich prekladá podľa kódu."""

    def _kody(self, heslo, pouzivatel=None):
        with self.assertRaises(DjangoValidationError) as ctx:
            validate_password(heslo, user=pouzivatel)
        return [chyba.code for chyba in ctx.exception.error_list]

    def test_bezne_heslo(self):
        self.assertEqual(self._kody("password"), ["password_too_common"])

    def test_prilis_kratke_heslo(self):
        self.assertEqual(self._kody("ab"), ["password_too_short"])

    def test_heslo_len_z_cislic(self):
        self.assertIn("password_entirely_numeric", self._kody("48215390716"))

    def test_heslo_podobne_udajom_uctu(self):
        """Podobnosť sa porovnáva len keď Django pozná používateľa (obnova hesla, nie registrácia)."""
        pouzivatel = User(username="sonda", email="sonda@example.com")
        self.assertIn(
            "password_too_similar", self._kody("sonda@example.com", pouzivatel)
        )


class CaptchaKodyTests(SimpleTestCase):
    """Chyby CAPTCHA z validátora: text sa nemení, pribudne kód."""

    NASTAVENIA = dict(
        CAPTCHA_ENABLED=True,
        CAPTCHA_SKIP_IN_TESTS=False,
        CAPTCHA_VERIFY_URL="https://captcha.invalid/verify",
        CAPTCHA_SECRET_KEY="tajne",
    )

    def _chyba(self, token="platny"):
        with self.assertRaises(DjangoValidationError) as ctx:
            CAPTCHAValidator.validate_captcha(token)
        chyba = ctx.exception.error_list[0]
        return str(chyba.message), chyba.code

    @override_settings(**NASTAVENIA)
    def test_chybajuci_token_ma_kod(self):
        self.assertEqual(self._chyba(""), ("CAPTCHA je povinná", "captcha_required"))

    @override_settings(**NASTAVENIA)
    @patch("swaply.validators.requests.post")
    def test_vypadok_sluzby_ma_kod(self, mock_post):
        mock_post.side_effect = requests.RequestException("vypadok")
        self.assertEqual(
            self._chyba(), ("Chyba pri validácii CAPTCHA", "captcha_unavailable")
        )

    @override_settings(**NASTAVENIA)
    @patch("swaply.validators.requests.post")
    def test_neuspesne_overenie_konci_neplatnou_captcha(self, mock_post):
        """Vnútorné hlášky („validácia zlyhala“, „skóre je príliš nízke“) zachytí všeobecný `except`
        a prepíše ich na „Neplatná CAPTCHA“; kód to zachová."""
        mock_post.return_value.json.return_value = {"success": False}
        self.assertEqual(self._chyba(), ("Neplatná CAPTCHA", "captcha_invalid"))
        mock_post.return_value.json.return_value = {"success": True, "score": 0.1}
        self.assertEqual(self._chyba(), ("Neplatná CAPTCHA", "captcha_invalid"))


class EmailValidatorKodyTests(SimpleTestCase):
    """Chyby validátora emailu majú kód."""

    def _chyba(self, email):
        with self.assertRaises(DjangoValidationError) as ctx:
            EmailValidator.validate_email(email)
        chyba = ctx.exception.error_list[0]
        return str(chyba.message), chyba.code

    def test_prazdny_email(self):
        self.assertEqual(self._chyba(""), ("Email je povinný", "email_required"))

    def test_nespravny_tvar_emailu(self):
        self.assertEqual(
            self._chyba("zly"), ("Zadajte platnú emailovú adresu", "email_invalid")
        )

    def test_prilis_dlhy_email(self):
        self.assertEqual(
            self._chyba("a" * 250 + "@x.sk"), ("Email je príliš dlhý", "email_too_long")
        )

    def test_url_validator_nesie_nazov_pola_v_texte_a_kod_nezavisly_od_nazvu(self):
        """Text obsahuje názov poľa (profil používa aj „Web 2“ či „LinkedIn“), kód je pre všetky rovnaký."""
        with self.assertRaises(DjangoValidationError) as ctx:
            URLValidator.normalize_url("javascript:x", "Web 2")
        chyba = ctx.exception.error_list[0]
        self.assertEqual(str(chyba.message), "Web 2 obsahuje nepodporovanú schému")
        self.assertEqual(chyba.code, "url_scheme_unsupported")


@override_settings(
    RATE_LIMITING_ENABLED=False,
    EMAIL_VERIFICATION_REQUIRED=True,
    ALLOW_UNVERIFIED_LOGIN=False,
)
class PrihlasenieKodyTests(APITestCase):
    """Chyby prihlásenia: text sa nemení, pribudnú kódy."""

    def setUp(self):
        cache.clear()
        self.url = reverse("accounts:login")
        self.pouzivatel = User.objects.create_user(
            username="prihlaseny",
            email="prihlaseny@example.com",
            password=HESLO,
            is_verified=True,
        )

    def _prihlas(self, **udaje):
        return self.client.post(self.url, udaje, format="json")

    def test_nespravne_heslo_ma_kod_obalky_aj_kod_chyby_bez_pola(self):
        response = self._prihlas(email="prihlaseny@example.com", password="zle")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error"], "Neplatné prihlasovacie údaje")
        self.assertEqual(response.data["error_code"], "login_failed")
        self.assertEqual(
            response.data["validation_errors"]["non_field_errors"],
            ["Neplatné prihlasovacie údaje."],
        )
        self.assertEqual(
            response.data["error_codes"]["non_field_errors"],
            ["login_invalid_credentials"],
        )

    def test_neoverene_konto_ma_kod_pre_ktory_frontend_nepouzije_text(self):
        """Frontend podľa kódu `login_account_not_verified` ukáže výzvu na overenie emailu."""
        User.objects.create_user(
            username="neoverene",
            email="neoverene@example.com",
            password=HESLO,
            is_verified=False,
        )
        response = self._prihlas(email="neoverene@example.com", password=HESLO)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["validation_errors"]["non_field_errors"],
            ["Účet nie je overený. Skontrolujte si email a kliknite na verifikačný odkaz."],
        )
        self.assertEqual(
            response.data["error_codes"]["non_field_errors"],
            ["login_account_not_verified"],
        )

    def test_deaktivovany_ucet_ma_kod_aj_ked_cez_api_zasiahne_skor_overenie_hesla(self):
        """Django nepustí neaktívneho používateľa cez `authenticate`; hláška ostáva poistkou."""
        with patch("accounts.auth_serializers.authenticate") as mock_auth:
            mock_auth.return_value = User(
                username="x", email="x@example.com", is_active=False
            )
            serializer = UserLoginSerializer(
                data={"email": "x@example.com", "password": HESLO}
            )
            self.assertFalse(serializer.is_valid())
        self.assertEqual(
            [str(e) for e in serializer.errors["non_field_errors"]],
            ["Účet je deaktivovaný."],
        )
        self.assertEqual(
            serializer.errors["non_field_errors"][0].code, "login_account_disabled"
        )

    def test_chybajuce_udaje_ma_kod_aj_ked_cez_api_zasiahne_skor_pole_drf(self):
        """Cez API zasiahne skôr `required` z DRF; kontrola v `validate()` ostáva poistkou."""
        with self.assertRaises(serializers.ValidationError) as ctx:
            UserLoginSerializer().validate({})
        self.assertEqual(str(ctx.exception.detail[0]), "Musí byť zadaný email a heslo.")
        self.assertEqual(ctx.exception.get_codes(), ["login_credentials_required"])

    @patch("accounts.views.auth.register_login_failure", return_value=True)
    def test_dociasne_zablokovany_ucet_ma_kod(self, _mock):
        response = self._prihlas(email="prihlaseny@example.com", password="zle")
        self.assertEqual(response.status_code, 423)
        self.assertEqual(
            response.data,
            {
                "error": "Účet je dočasne zablokovaný kvôli viacerým neúspešným pokusom. Skúste to neskôr.",
                "error_code": "login_account_locked",
            },
        )

    def test_chyba_pri_odhlaseni_ma_kod(self):
        self.client.force_authenticate(self.pouzivatel)
        with patch("accounts.views.auth.Response", side_effect=RuntimeError("zlyhanie")):
            response = self.client.post(reverse("accounts:logout"), {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {"error": "Chyba pri odhlasovaní", "error_code": "logout_failed"},
        )


@override_settings(RATE_LIMITING_ENABLED=False)
class OverenieEmailuKodyTests(APITestCase):
    """Chyby overenia emailu a opätovného odoslania."""

    def setUp(self):
        cache.clear()
        self.url = reverse("accounts:verify_email")
        self.pouzivatel = User.objects.create_user(
            username="overovany",
            email="overovany@example.com",
            password=HESLO,
            is_verified=False,
        )

    def _chyba(self, token):
        response = self.client.post(self.url, {"token": token}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        return response.data

    def test_neznamy_token_ma_kod(self):
        data = self._chyba("11111111-1111-1111-1111-111111111111")
        self.assertEqual(data["error"], "Neplatné údaje")
        self.assertEqual(data["error_code"], "invalid_data")
        self.assertEqual(data["validation_errors"]["token"], ["Neplatný token."])
        self.assertEqual(data["error_codes"]["token"], ["verify_token_invalid"])

    def test_token_v_nespravnom_tvare_ma_rovnaky_text_a_kod_ako_neznamy_token(self):
        """Predvolená hláška DRF bola anglická („Must be a valid UUID.“) a bez vlastného kódu."""
        data = self._chyba("nie-je-uuid")
        self.assertEqual(data["validation_errors"]["token"], ["Neplatný token."])
        self.assertEqual(data["error_codes"]["token"], ["verify_token_invalid"])

    def test_pouzity_token_ma_kod(self):
        overenie = EmailVerification.objects.create(user=self.pouzivatel, is_used=True)
        data = self._chyba(str(overenie.token))
        self.assertEqual(data["validation_errors"]["token"], ["Token už bol použitý."])
        self.assertEqual(data["error_codes"]["token"], ["verify_token_used"])

    def test_expirovany_token_ma_kod(self):
        overenie = EmailVerification.objects.create(user=self.pouzivatel)
        EmailVerification.objects.filter(pk=overenie.pk).update(
            created_at=timezone.now() - timedelta(hours=49)
        )
        data = self._chyba(str(overenie.token))
        self.assertEqual(data["validation_errors"]["token"], ["Token expiroval."])
        self.assertEqual(data["error_codes"]["token"], ["verify_token_expired"])

    def test_overenie_ktore_nevyjde_ma_kod_a_zachovava_pole_verified(self):
        overenie = EmailVerification.objects.create(user=self.pouzivatel)
        with patch.object(EmailVerificationSerializer, "verify", return_value=False):
            response = self.client.post(
                self.url, {"token": str(overenie.token)}, format="json"
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {
                "error": "Token je neplatný alebo expiroval",
                "error_code": "verify_token_invalid_or_expired",
                "verified": False,
            },
        )

    def test_technicka_chyba_pri_overeni_ma_kod(self):
        overenie = EmailVerification.objects.create(user=self.pouzivatel)
        with patch.object(
            EmailVerificationSerializer, "verify", side_effect=RuntimeError("zlyhanie")
        ):
            response = self.client.post(
                self.url, {"token": str(overenie.token)}, format="json"
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {"error": "Chyba pri overovaní emailu", "error_code": "verify_failed"},
        )

    def test_opatovne_odoslanie_pre_neznamy_email_ma_kod(self):
        response = self.client.post(
            reverse("accounts:resend_verification"),
            {"email": "nikto@example.com"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "invalid_data")
        self.assertEqual(
            response.data["validation_errors"]["email"],
            ["Používateľ s týmto emailom neexistuje."],
        )
        self.assertEqual(response.data["error_codes"]["email"], ["resend_email_unknown"])

    def test_neodoslany_email_neohlasi_uspech(self):
        with patch.object(EmailVerification, "send_verification_email", return_value=False):
            response = self.client.post(
                reverse("accounts:resend_verification"),
                {"email": "overovany@example.com"},
                format="json",
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "resend_failed")
        self.assertNotIn("email_sent", response.data)

    def test_opatovne_odoslanie_ktore_zlyha_ma_kod(self):
        with patch.object(
            EmailVerification, "send_verification_email", side_effect=RuntimeError("x")
        ):
            response = self.client.post(
                reverse("accounts:resend_verification"),
                {"email": "overovany@example.com"},
                format="json",
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {
                "error": "Chyba pri odosielaní verifikačného emailu",
                "error_code": "resend_failed",
            },
        )


@override_settings(RATE_LIMITING_ENABLED=False)
class ObnovaHeslaKodyTests(APITestCase):
    """Chyby obnovy hesla (odpovede `JsonResponse`)."""

    def setUp(self):
        cache.clear()
        self.pouzivatel = User.objects.create_user(
            username="zabudnuty", email="zabudnuty@example.com", password=HESLO
        )
        self.uid = urlsafe_base64_encode(force_bytes(self.pouzivatel.pk))
        self.token = default_token_generator.make_token(self.pouzivatel)

    def _potvrdenie(self, uid=None, token=None, **telo):
        url = reverse(
            "accounts:password_reset_confirm",
            kwargs={"uidb64": uid or self.uid, "token": token or self.token},
        )
        return self.client.post(url, telo, format="json")

    def test_ziadost_bez_emailu_ma_kod(self):
        response = self.client.post(
            reverse("accounts:password_reset_request"), {}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(), {"error": "Email je povinný", "error_code": "email_required"}
        )

    def test_ziadost_s_nespravnym_emailom_ma_kod(self):
        response = self.client.post(
            reverse("accounts:password_reset_request"), {"email": "zly"}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {"error": "Zadajte platnú emailovú adresu", "error_code": "email_invalid"},
        )

    def test_potvrdenie_bez_hesla_ma_kod(self):
        response = self._potvrdenie()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {"error": "Heslo je povinné", "error_code": "password_required"},
        )

    def test_neplatny_odkaz_ma_kod(self):
        response = self._potvrdenie(uid="nie-je-uid", password=HESLO)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {
                "error": "Neplatný odkaz na reset hesla",
                "error_code": "reset_link_invalid",
            },
        )

    def test_neplatny_alebo_expirovany_token_ma_kod(self):
        response = self._potvrdenie(token="zly-token", password=HESLO)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {
                "error": "Odkaz na reset hesla vypršal alebo je neplatný",
                "error_code": "reset_link_expired",
            },
        )

    def test_zamietnute_heslo_nesie_dovody_s_kodmi_v_poradi_textov(self):
        response = self._potvrdenie(password="Password123")
        self.assertEqual(response.status_code, 400)
        data = response.json()
        self.assertEqual(data["error"], "Heslo nespĺňa bezpečnostné požiadavky")
        self.assertEqual(data["error_code"], "reset_password_rejected")
        self.assertEqual(data["details"], ["Toto heslo je používané príliš často."])
        self.assertEqual(data["error_codes"], {"password": ["password_too_common"]})

    def test_viac_dovodov_zamietnutia_ma_kody_v_rovnakom_poradi_ako_texty(self):
        response = self._potvrdenie(password="12345678901")
        data = response.json()
        self.assertEqual(
            data["details"],
            [
                "Toto heslo je používané príliš často.",
                "Toto heslo pozostáva iba z číslic.",
            ],
        )
        self.assertEqual(
            data["error_codes"],
            {"password": ["password_too_common", "password_entirely_numeric"]},
        )

    def test_technicka_chyba_pri_zmene_hesla_ma_kod(self):
        with patch.object(User, "save", side_effect=RuntimeError("zlyhanie")):
            response = self._potvrdenie(password=HESLO + "-nove")
        self.assertEqual(response.status_code, 500)
        self.assertEqual(
            response.json(),
            {
                "error": "Chyba pri zmene hesla. Skúste to neskôr.",
                "error_code": "reset_password_failed",
            },
        )

    def test_overenie_odkazu_zachovava_pole_valid_a_nesie_kod(self):
        url = reverse(
            "accounts:password_reset_verify",
            kwargs={"uidb64": "nie-je-uid", "token": self.token},
        )
        response = self.client.get(url)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json(),
            {
                "error": "Neplatný odkaz na reset hesla",
                "error_code": "reset_link_invalid",
                "valid": False,
            },
        )
        url = reverse(
            "accounts:password_reset_verify",
            kwargs={"uidb64": self.uid, "token": "zly-token"},
        )
        response = self.client.get(url)
        self.assertEqual(
            response.json(),
            {
                "error": "Odkaz na reset hesla vypršal alebo je neplatný",
                "error_code": "reset_link_expired",
                "valid": False,
            },
        )


@override_settings(RATE_LIMITING_ENABLED=False)
class KontrolaEmailuKodyTests(APITestCase):
    """Chyby kontroly dostupnosti emailu pri registrácii."""

    def test_nespravny_tvar_emailu_ma_kod_a_zachovava_pole_available(self):
        response = self.client.get(reverse("accounts:check_email", kwargs={"email": "zly"}))
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.data,
            {
                "error": "Neplatný formát emailu.",
                "error_code": "email_check_invalid_format",
                "available": False,
            },
        )

    def test_technicka_chyba_ma_kod_a_zachovava_pole_available(self):
        with patch(
            "accounts.views.email_check.EmailValidator.validate_email",
            side_effect=RuntimeError("zlyhanie"),
        ):
            response = self.client.get(
                reverse("accounts:check_email", kwargs={"email": "a@example.com"})
            )
        self.assertEqual(response.status_code, 500)
        self.assertEqual(
            response.data,
            {
                "error": "Chyba pri kontrole dostupnosti emailu",
                "error_code": "email_check_failed",
                "available": False,
            },
        )
