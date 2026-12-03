"""Chybové kódy pri zmazaní účtu a nahlásení používateľa (nález 385, 4. oblasť, R96 a R98).

Každá chyba z týchto koncových bodov nesie popri nezmenenom slovenskom texte (`error`) aj stabilný kód `error_code`,
podľa ktorého frontend zobrazí preklad v jazyku rozhrania. Staršie pole `code` ostáva tam, kde ho klienti už čítajú
(`password_not_set` pri zmazaní účtu bez hesla, `description_required` pri nahlásení). Hláška o dôvode nahlásenia má nové
znenie bez názvu poľa „reason“.
"""

from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import AccountDeletionRequest, UserReport

User = get_user_model()


def _pouzivatel(meno):
    """Overený používateľ s heslom `StrongPass123`."""
    return User.objects.create_user(
        username=meno,
        email=f"{meno}@example.com",
        password="StrongPass123",
        is_verified=True,
    )


class ZmazanieUctuKodyTests(APITestCase):
    """Zmazanie účtu s heslom a potvrdenie odkazom z e-mailu: `error_code` pri každej chybe."""

    def setUp(self):
        """Používateľ s heslom a adresy koncových bodov."""
        self.pouzivatel = _pouzivatel("zmazanie-kody")
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:delete_account")
        self.potvrdenie = reverse("accounts:confirm_account_deletion")

    def _over(self, response, stav, kod, text):
        """Odpoveď má stav, `error_code` a nezmenený slovenský text."""
        self.assertEqual(response.status_code, stav)
        self.assertEqual(response.data["error_code"], kod)
        self.assertEqual(response.data["error"], text)

    def test_nespravne_alebo_chybajuce_heslo_vrati_account_password_wrong(self):
        """Zlé heslo aj chýbajúce heslo: 403 s rovnakým kódom a účet ostáva."""
        for telo in ({"password": "WrongPass999"}, {}):
            with self.subTest(telo=telo):
                self._over(
                    self.client.post(self.url, telo, format="json"),
                    status.HTTP_403_FORBIDDEN,
                    "account_password_wrong",
                    "Nesprávne heslo.",
                )
        self.pouzivatel.refresh_from_db()
        self.assertTrue(self.pouzivatel.is_active)

    def test_ucet_bez_hesla_vrati_novy_aj_stary_kod(self):
        """Účet z Google nemá heslo: `error_code` pre preklad a staršie `code`, ktoré číta okno zmazania účtu."""
        bez_hesla = User.objects.create_user(
            username="zmazanie-google", email="zmazanie-google@example.com"
        )
        self.client.force_authenticate(user=bez_hesla)
        response = self.client.post(self.url, {"password": "cokolvek"}, format="json")
        self._over(
            response,
            status.HTTP_400_BAD_REQUEST,
            "account_password_not_set",
            "Účet nemá heslo. Použite potvrdenie cez email.",
        )
        self.assertEqual(response.data["code"], "password_not_set")

    def test_spravne_heslo_zmaze_ucet_bez_chybovych_poli(self):
        """Úspech sa nezmenil: 200 so správou, bez kódov chýb."""
        response = self.client.post(
            self.url, {"password": "StrongPass123"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"message": "Účet bol zmazaný."})

    def test_potvrdenie_bez_tokenu_vrati_account_deletion_token_missing(self):
        """Prázdny aj chýbajúci token: 400 s kódom `account_deletion_token_missing`."""
        for telo in ({}, {"token": "  "}):
            with self.subTest(telo=telo):
                self._over(
                    self.client.post(self.potvrdenie, telo, format="json"),
                    status.HTTP_400_BAD_REQUEST,
                    "account_deletion_token_missing",
                    "Chýba token.",
                )

    def test_neplatny_token_vrati_account_deletion_link_invalid(self):
        """Token, ktorý nie je UUID, aj neznámy UUID: ten istý kód odkazu."""
        for token in ("nie-je-uuid", "00000000-0000-0000-0000-000000000000"):
            with self.subTest(token=token):
                self._over(
                    self.client.post(self.potvrdenie, {"token": token}, format="json"),
                    status.HTTP_400_BAD_REQUEST,
                    "account_deletion_link_invalid",
                    "Neplatný alebo expirovaný odkaz.",
                )

    def test_pouzity_a_expirovany_odkaz_vrati_account_deletion_link_used(self):
        """Už použitý odkaz aj odkaz starší ako 48 hodín: kód `account_deletion_link_used`, účet ostáva."""
        pouzity = AccountDeletionRequest.objects.create(
            user=self.pouzivatel, is_used=True
        )
        expirovany = AccountDeletionRequest.objects.create(user=self.pouzivatel)
        AccountDeletionRequest.objects.filter(pk=expirovany.pk).update(
            created_at=timezone.now() - timezone.timedelta(hours=49)
        )
        for nazov, ziadost in (("pouzity", pouzity), ("expirovany", expirovany)):
            with self.subTest(odkaz=nazov):
                self._over(
                    self.client.post(
                        self.potvrdenie, {"token": str(ziadost.token)}, format="json"
                    ),
                    status.HTTP_400_BAD_REQUEST,
                    "account_deletion_link_used",
                    "Odkaz expiroval alebo už bol použitý.",
                )
        self.pouzivatel.refresh_from_db()
        self.assertTrue(self.pouzivatel.is_active)

    def test_zlyhanie_pri_zmazani_vrati_account_deletion_failed_a_odkaz_ostane_nepouzity(
        self,
    ):
        """Chyba pri anonymizácii: 500 s kódom `account_deletion_failed`; celá transakcia sa vráti, odkaz platí ďalej."""
        ziadost = AccountDeletionRequest.objects.create(user=self.pouzivatel)
        with patch(
            "accounts.views.account_deletion.anonymize_user",
            side_effect=RuntimeError("zlyhanie"),
        ):
            response = self.client.post(
                self.potvrdenie, {"token": str(ziadost.token)}, format="json"
            )
        self._over(
            response,
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "account_deletion_failed",
            "Zmazanie účtu zlyhalo. Skúste to znova neskôr.",
        )
        ziadost.refresh_from_db()
        self.assertFalse(ziadost.is_used)


class NahlasenieUzivatelaKodyTests(APITestCase):
    """`POST /api/auth/users/<id>/report/`: `error_code` pri každej chybe a nové znenie textu o dôvode (R98)."""

    def setUp(self):
        """Ten, kto nahlasuje, a ten, koho nahlasuje."""
        self.nahlasujuci = _pouzivatel("nahlas-kody")
        self.ciel = _pouzivatel("nahlas-ciel")
        self.client.force_authenticate(user=self.nahlasujuci)
        self.url = reverse("accounts:user_report", args=[self.ciel.id])

    def _over(self, response, stav, kod, text):
        """Odpoveď má stav, `error_code` a nezmenený slovenský text."""
        self.assertEqual(response.status_code, stav)
        self.assertEqual(response.data["error_code"], kod)
        self.assertEqual(response.data["error"], text)

    def test_neznamy_a_neaktivny_pouzivatel_vrati_user_report_user_not_found(self):
        """Neexistujúce ID aj deaktivovaný účet: 404 s kódom `user_report_user_not_found`."""
        neaktivny = _pouzivatel("nahlas-neaktivny")
        User.objects.filter(pk=neaktivny.pk).update(is_active=False)
        for user_id in (999999, neaktivny.id):
            with self.subTest(user_id=user_id):
                self._over(
                    self.client.post(
                        reverse("accounts:user_report", args=[user_id]),
                        {"reason": "spam"},
                        format="json",
                    ),
                    status.HTTP_404_NOT_FOUND,
                    "user_report_user_not_found",
                    "Používateľ nebol nájdený",
                )

    def test_nahlasenie_seba_vrati_user_report_self(self):
        """Vlastný profil sa nahlásiť nedá: 403 s kódom `user_report_self`."""
        self._over(
            self.client.post(
                reverse("accounts:user_report", args=[self.nahlasujuci.id]),
                {"reason": "spam"},
            ),
            status.HTTP_403_FORBIDDEN,
            "user_report_self",
            "Nemôžeš nahlásiť sám seba.",
        )

    def test_druhe_nahlasenie_toho_isteho_vrati_user_report_duplicate(self):
        """Prvé nahlásenie prejde (201), druhé má kód `user_report_duplicate` a v databáze ostane jedno."""
        self.assertEqual(
            self.client.post(self.url, {"reason": "spam"}, format="json").status_code,
            status.HTTP_201_CREATED,
        )
        self._over(
            self.client.post(self.url, {"reason": "spam"}, format="json"),
            status.HTTP_400_BAD_REQUEST,
            "user_report_duplicate",
            "Tohoto používateľa si už nahlásil.",
        )
        self.assertEqual(UserReport.objects.count(), 1)

    def test_chybajuci_alebo_prazdny_dovod_ma_nove_znenie_bez_nazvu_pola(self):
        """R98: namiesto „Pole reason je povinné…“ je „Dôvod je povinný a nesmie byť prázdny.“"""
        for telo in ({}, {"reason": None}, {"reason": "   "}):
            with self.subTest(telo=telo):
                response = self.client.post(self.url, telo, format="json")
                self._over(
                    response,
                    status.HTTP_400_BAD_REQUEST,
                    "user_report_reason_required",
                    "Dôvod je povinný a nesmie byť prázdny.",
                )
                self.assertNotIn("reason", response.data["error"])

    def test_dlhy_dovod_a_dlhy_popis_maju_vlastne_kody(self):
        """Dôvod nad 100 znakov a popis nad 2000 znakov: každý má svoj kód a text."""
        self._over(
            self.client.post(self.url, {"reason": "d" * 101}, format="json"),
            status.HTTP_400_BAD_REQUEST,
            "user_report_reason_too_long",
            "Dôvod môže mať maximálne 100 znakov.",
        )
        self._over(
            self.client.post(
                self.url, {"reason": "spam", "description": "p" * 2001}, format="json"
            ),
            status.HTTP_400_BAD_REQUEST,
            "user_report_description_too_long",
            "Popis môže mať maximálne 2000 znakov.",
        )
        self.assertEqual(UserReport.objects.count(), 0)

    def test_povinny_popis_pri_dovode_ine_ostava_so_starym_kodom(self):
        """`description_required` je starší kód, ktorý číta okno nahlásenia; nový `error_code` pri ňom nie je."""
        response = self.client.post(
            self.url, {"reason": "other", "description": " "}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["code"], "description_required")
        self.assertNotIn("error_code", response.data)

    def test_uspesne_nahlasenie_nema_chybove_polia(self):
        """Úspech sa nezmenil: 201 so správou."""
        response = self.client.post(
            self.url, {"reason": "spam", "description": "Popis"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data, {"message": "Používateľ bol nahlásený."})
