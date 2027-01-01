"""Tokeny z e-mailových odkazov idú na server v tele požiadavky, nie v adrese (nález 508, fáza F1).

Adresy s tokenom sa zapisujú do logov (gunicorn, daphne, `django.request`) a do Sentry. Nové cesty
`password-reset/check/` a `password-reset/confirm/` ho preto berú z tela; overenie e-mailu už POST mal.
Staré cesty ostávajú (otvorené karty a staršia verzia frontendu), odstráni ich až F3.
"""

import datetime
from unittest import mock

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from accounts.authentication import SwaplyRefreshToken
from accounts.models import EmailVerification

User = get_user_model()

CHECK_URL = "/api/auth/password-reset/check/"
CONFIRM_URL = "/api/auth/password-reset/confirm/"
NEW_PASSWORD = "NoveSilneHeslo9"


class ObnovaHeslaPostomTest(APITestCase):
    """Kontrola a potvrdenie odkazu na obnovu hesla s údajmi v tele požiadavky."""

    def setUp(self):
        """Aktívny účet a platný odkaz na obnovu hesla."""
        cache.clear()
        self.user = User.objects.create_user(
            username="reset-post", email="reset-post@example.com", password="StareHeslo123", is_verified=True
        )
        self.uid = urlsafe_base64_encode(force_bytes(self.user.pk))
        self.token = default_token_generator.make_token(self.user)

    def _telo(self, **zmeny):
        """Telo potvrdenia s platnými údajmi; `zmeny` prepíšu jednotlivé polia."""
        return {"uid": self.uid, "token": self.token, "password": NEW_PASSWORD, **zmeny}

    def test_kontrola_platneho_odkazu(self):
        """Platný odkaz z tela je platný a v adrese nie je ani uid, ani token."""
        response = self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {"valid": True})

    def test_potvrdenie_zmeni_heslo(self):
        """Potvrdenie s údajmi v tele nastaví nové heslo a odkaz spotrebuje."""
        response = self.client.post(CONFIRM_URL, self._telo(), format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(NEW_PASSWORD))
        znova = self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")
        self.assertEqual(znova.json()["error_code"], "reset_link_expired")

    def test_neplatny_token_je_vyprsany_a_neaktivny_ucet_neplatny(self):
        """Nové cesty vracajú rovnaké kódy ako staré."""
        zly = self.client.post(CHECK_URL, {"uid": self.uid, "token": "zly-token"}, format="json")
        self.assertEqual((zly.status_code, zly.json()["error_code"]), (400, "reset_link_expired"))
        self.assertIs(zly.json()["valid"], False)

        potvrdenie = self.client.post(CONFIRM_URL, self._telo(token="zly-token"), format="json")
        self.assertEqual((potvrdenie.status_code, potvrdenie.json()["error_code"]), (400, "reset_link_expired"))

        self.user.is_active = False
        self.user.save(update_fields=["is_active"])
        neaktivny = self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")
        self.assertEqual((neaktivny.status_code, neaktivny.json()["error_code"]), (400, "reset_link_invalid"))
        neaktivny = self.client.post(CONFIRM_URL, self._telo(), format="json")
        self.assertEqual((neaktivny.status_code, neaktivny.json()["error_code"]), (400, "reset_link_invalid"))

    def test_potvrdenie_zneplatni_relacie(self):
        """Nová cesta ukončí doterajšie relácie rovnako ako stará (nález 457)."""
        SwaplyRefreshToken.for_user(self.user)

        self.client.post(CONFIRM_URL, self._telo(), format="json")

        zive = OutstandingToken.objects.filter(user=self.user, blacklistedtoken__isnull=True)
        self.assertEqual(zive.count(), 0)

    def test_slabe_heslo_sa_zamietne_s_dovodmi(self):
        """Kontrola sily hesla platí aj na novej ceste."""
        response = self.client.post(CONFIRM_URL, self._telo(password="123"), format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.json()["error_code"], "reset_password_rejected")

    def test_telo_zleho_tvaru_je_neplatny_odkaz(self):
        """Zoznam, reťazec, chýbajúce polia ani iný typ nespôsobia chybu 500."""
        zle_tela = [
            [1, 2],
            "text",
            {},
            {"uid": self.uid},
            {"token": self.token},
            {"uid": 5, "token": self.token},
            {"uid": self.uid, "token": ["a"]},
            {"uid": self.uid, "token": {"a": 1}},
            {"uid": "  ", "token": self.token},
        ]
        for telo in zle_tela:
            with self.subTest(telo=telo):
                response = self.client.post(CHECK_URL, telo, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(response.json()["error_code"], "reset_link_invalid")
                potvrdenie = self.client.post(
                    CONFIRM_URL,
                    {**telo, "password": NEW_PASSWORD} if isinstance(telo, dict) else telo,
                    format="json",
                )
                self.assertEqual(potvrdenie.status_code, status.HTTP_400_BAD_REQUEST)

    def test_surogat_v_udajoch_odkazu_nie_je_500(self):
        """Osamotený surogát (v JSON ide zapísať) vráti 400; porovnanie tokenu by inak skončilo chybou 500."""
        for uid, token in ((self.uid, "abc-\\ud800"), ("\\ud800", "abc-def")):
            telo = '{"uid": "%s", "token": "%s", "password": "%s"}' % (uid, token, NEW_PASSWORD)
            for url in (CHECK_URL, CONFIRM_URL):
                with self.subTest(url=url, token=token):
                    response = self.client.post(url, telo, content_type="application/json")
                    self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                    self.assertEqual(response.json()["error_code"], "reset_link_invalid")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("StareHeslo123"))

    def test_heslo_zleho_typu_nie_je_500(self):
        """Číslo alebo zoznam namiesto hesla vráti 400, na novej aj starej ceste."""
        stara = reverse("accounts:password_reset_confirm", kwargs={"uidb64": self.uid, "token": self.token})
        for heslo in (12345678901, ["NoveSilneHeslo9"], {"a": 1}):
            for url, telo in ((CONFIRM_URL, self._telo(password=heslo)), (stara, {"password": heslo})):
                with self.subTest(url=url, heslo=heslo):
                    response = self.client.post(url, telo, format="json")
                    self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                    self.assertEqual(response.json()["error_code"], "password_required")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("StareHeslo123"))

    def test_stara_cesta_s_telom_zleho_tvaru_nie_je_500(self):
        """Stará cesta potvrdenia so zoznamom v tele vráti 400."""
        stara = reverse("accounts:password_reset_confirm", kwargs={"uidb64": self.uid, "token": self.token})

        response = self.client.post(stara, [1], format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_logy_ziadnej_vetvy_nenesu_token_ani_heslo(self):
        """Odmietnutie, zlyhaný zápis ani úspech nezapíšu do žiadneho loggera token ani nové heslo."""
        zly_token = "TAJNY-TOKEN-123"

        with self.assertLogs(level="DEBUG") as logy:
            self.client.post(CHECK_URL, {"uid": self.uid, "token": zly_token}, format="json")
            self.client.post(CONFIRM_URL, self._telo(token=zly_token), format="json")
            self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")
            with mock.patch.object(User, "save", side_effect=RuntimeError("zápis zlyhal")):
                zlyhanie = self.client.post(CONFIRM_URL, self._telo(), format="json")
            uspech = self.client.post(CONFIRM_URL, self._telo(), format="json")

        self.assertEqual(zlyhanie.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertEqual(uspech.status_code, status.HTTP_200_OK)
        vystup = "\n".join(logy.output)
        self.assertIn(CHECK_URL, vystup)
        for tajomstvo in (zly_token, self.token, NEW_PASSWORD):
            self.assertNotIn(tajomstvo, vystup)

    def test_cudzia_stara_cookie_neblokuje(self):
        """Verejné cesty ignorujú neplatnú prístupovú cookie iného účtu."""
        self.client.cookies["access_token"] = "nezmysel"

        response = self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    @override_settings(CSRF_ENFORCE_API=True)
    def test_bez_csrf_tokenu_403_so_spravnym_200(self):
        """V produkcii chráni nové cesty CSRF; frontend si token vypýta vopred."""
        client = APIClient(enforce_csrf_checks=True)
        bez = client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")
        self.assertEqual(bez.status_code, status.HTTP_403_FORBIDDEN)

        token = client.get(reverse("accounts:get_csrf_token")).cookies["csrftoken"].value
        s_tokenom = client.post(
            CHECK_URL, {"uid": self.uid, "token": self.token}, format="json", HTTP_X_CSRFTOKEN=token
        )
        self.assertEqual(s_tokenom.status_code, status.HTTP_200_OK)

    @override_settings(
        RATE_LIMITING_ENABLED=True,
        RATE_LIMIT_DISABLED=False,
        RATE_LIMIT_ALLOW_PATHS=[],
        RATE_LIMIT_OVERRIDES={"password_reset_verify": {"max_attempts": 2}},
    )
    def test_kontrola_zdiela_limit_so_starou_cestou(self):
        """Nová cesta nesmie obísť limit: počíta sa spolu so starou."""
        stara = reverse("accounts:password_reset_verify", kwargs={"uidb64": self.uid, "token": self.token})
        self.assertEqual(self.client.get(stara).status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json").status_code,
            status.HTTP_200_OK,
        )

        treti = self.client.post(CHECK_URL, {"uid": self.uid, "token": self.token}, format="json")

        self.assertEqual(treti.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    @override_settings(
        RATE_LIMITING_ENABLED=True,
        RATE_LIMIT_DISABLED=False,
        RATE_LIMIT_ALLOW_PATHS=[],
        RATE_LIMIT_OVERRIDES={"password_reset_confirm": {"max_attempts": 1}},
    )
    def test_potvrdenie_zdiela_limit_so_starou_cestou(self):
        """Potvrdenie má rovnaký limit ako stará cesta."""
        stara = reverse("accounts:password_reset_confirm", kwargs={"uidb64": self.uid, "token": "zly"})
        self.client.post(stara, {"password": NEW_PASSWORD}, format="json")

        response = self.client.post(CONFIRM_URL, self._telo(), format="json")

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("StareHeslo123"))


class OverenieEmailuTest(APITestCase):
    """Overenie e-mailu POSTom: zlé telo a odkazy pre už overený účet (R175)."""

    def setUp(self):
        """Neoverený účet s dvomi overovacími odkazmi (starším a novším)."""
        cache.clear()
        self.user = User.objects.create_user(
            username="overenie-post", email="overenie-post@example.com", password="StareHeslo123", is_verified=False
        )
        self.starsi = EmailVerification.objects.create(user=self.user)
        self.novsi = EmailVerification.objects.create(user=self.user)
        self.url = reverse("accounts:verify_email")

    def _over(self, verification):
        """Pošle overenie POSTom s tokenom v tele."""
        return self.client.post(self.url, {"token": str(verification.token)}, format="json")

    def _assert_bez_prihlasenia(self, response):
        """Odpoveď o už overenom účte nenesie údaje účtu ani prihlasovacie cookies."""
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIs(response.data["verified"], True)
        self.assertIs(response.data["already_verified"], True)
        self.assertNotIn("user", response.data)
        self.assertNotIn("access_token", response.cookies)
        self.assertNotIn("refresh_token", response.cookies)

    def test_starsi_nepouzity_odkaz_overeneho_uctu_neprihlasi(self):
        """Po overení novším odkazom starší už neprihlási a nespotrebuje sa."""
        self.assertIn("access_token", self._over(self.novsi).cookies)
        self.client.cookies.clear()

        response = self._over(self.starsi)

        self._assert_bez_prihlasenia(response)
        self.starsi.refresh_from_db()
        self.assertFalse(self.starsi.is_used)

    def test_ten_isty_odkaz_druhykrat_bez_udajov_o_ucte(self):
        """Opakované kliknutie na použitý odkaz neprezradí nič o účte."""
        self._over(self.novsi)
        self.client.cookies.clear()

        self._assert_bez_prihlasenia(self._over(self.novsi))

    def test_vyprsany_odkaz_overeneho_uctu_povie_ze_je_overeny(self):
        """Aj po vypršaní platnosti sa pre overený účet neukáže chyba."""
        self._over(self.novsi)
        self.client.cookies.clear()
        EmailVerification.objects.filter(pk=self.starsi.pk).update(
            created_at=timezone.now() - datetime.timedelta(hours=72)
        )

        self._assert_bez_prihlasenia(self._over(self.starsi))

    def test_starsi_odkaz_cez_get_tiez_neprihlasi(self):
        """Stará cesta GET (staršia verzia frontendu) sa správa rovnako."""
        self._over(self.novsi)
        self.client.cookies.clear()

        response = self.client.get(self.url, {"token": str(self.starsi.token)})

        self._assert_bez_prihlasenia(response)

    def test_telo_zleho_tvaru_nie_je_500(self):
        """Zoznam alebo reťazec namiesto objektu vráti 400 s obálkou neplatných údajov."""
        for telo in ([1, 2], "text", 5):
            with self.subTest(telo=telo):
                response = self.client.post(self.url, telo, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(response.data["error_code"], "invalid_data")
