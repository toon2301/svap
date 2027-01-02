"""Odkazy v e-mailoch nesú token vo fragmente adresy, nie v ceste ani v parametroch (nález 508, fáza F2).

Fragment prehliadač neposiela na server, takže token nie je v prístupovom logu ani v hlavičke `Referer`. Staré
tvary odkazov server aj stránky naďalej prijímajú (už odoslané e-maily); to strážia `test_email_link_tokens.py` a
frontendové testy čítačiek.
"""

import re
from html.parser import HTMLParser
from urllib.parse import parse_qsl, urlsplit

from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import AccountDeletionRequest, EmailVerification, User
from accounts.password_reset_tasks import send_password_reset_email_task
from accounts.services.password_reset_email import send_password_reset_email
from swaply.sentry_scrubbing import scrub_email_link_secrets

FRONTEND = "https://app.example.test"
CHECK_URL = "/api/auth/password-reset/check/"
CONFIRM_URL = "/api/auth/password-reset/confirm/"
NEW_PASSWORD = "NoveSilneHeslo9"


class _Odkazy(HTMLParser):
    """Zbiera ciele odkazov tak, ako ich uvidí e-mailový klient (entity v atribútoch sú už preložené)."""

    def __init__(self):
        """Prázdny zoznam cieľov."""
        super().__init__(convert_charrefs=True)
        self.ciele = []

    def handle_starttag(self, tag, attrs):
        """Zapamätá si `href` každého odkazu."""
        if tag == "a":
            self.ciele.append(dict(attrs).get("href"))


def _adresy(text: str) -> list:
    """Všetky adresy frontendu v texte správy."""
    return re.findall(re.escape(FRONTEND) + r"[^\s\"'<>]+", text)


@override_settings(FRONTEND_URL=FRONTEND)
class OdkazyVoFragmenteTest(APITestCase):
    """Tri e-maily s tokenom: tvar odkazu a to, že token z fragmentu naozaj funguje."""

    def setUp(self):
        """Čistá pošta a limity a overený účet s heslom."""
        cache.clear()
        mail.outbox.clear()
        self.user = User.objects.create_user(
            username="fragment", email="fragment@example.com", password="StareHeslo123", is_verified=True
        )

    def _parametre(self, adresa: str, cesta: str) -> dict:
        """Overí, že adresa vedie na danú cestu bez parametrov, a vráti parametre z fragmentu."""
        casti = urlsplit(adresa)
        self.assertEqual(f"{casti.scheme}://{casti.netloc}", FRONTEND)
        self.assertEqual(casti.path, cesta)
        self.assertEqual(casti.query, "")
        return dict(parse_qsl(casti.fragment, strict_parsing=True))

    def _jedina_adresa(self, text: str) -> str:
        """Jediná adresa frontendu v textovej správe."""
        adresy = _adresy(text)
        self.assertEqual(len(adresy), 1, adresy)
        return adresy[0]

    def test_overovaci_email(self):
        """Odkaz na overenie má token iba vo fragmente a ten účet overí."""
        novy = User.objects.create_user(
            username="fragment-novy", email="novy@example.com", password="Heslo12345x", is_verified=False
        )
        overenie = EmailVerification.objects.create(user=novy)

        self.assertTrue(overenie.send_verification_email())

        parametre = self._parametre(self._jedina_adresa(mail.outbox[0].body), "/verify-email")
        self.assertEqual(parametre, {"token": str(overenie.token)})
        odpoved = self.client.post(reverse("accounts:verify_email"), parametre, format="json")
        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertIs(odpoved.data["verified"], True)

    def test_email_o_zmazani_uctu(self):
        """Odkaz na zmazanie účtu má token iba vo fragmente a potvrdenie ním účet zmaže."""
        ziadost = AccountDeletionRequest.objects.create(user=self.user)

        self.assertTrue(ziadost.send_deletion_email())

        parametre = self._parametre(self._jedina_adresa(mail.outbox[0].body), "/delete-account/confirm")
        self.assertEqual(parametre, {"token": str(ziadost.token)})
        odpoved = self.client.post(reverse("accounts:confirm_account_deletion"), parametre, format="json")
        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_active)

    def test_email_o_obnove_hesla_z_ulohy_workera(self):
        """Úloha workera posiela nový tvar a uid s tokenom z fragmentu nastavia nové heslo."""
        self.assertTrue(send_password_reset_email_task.apply(kwargs={"user_id": self.user.pk}).get())

        parametre = self._parametre(self._jedina_adresa(mail.outbox[0].body), "/reset-password")
        self.assertEqual(set(parametre), {"uid", "token"})
        kontrola = self.client.post(CHECK_URL, parametre, format="json")
        self.assertEqual(kontrola.json(), {"valid": True})
        potvrdenie = self.client.post(CONFIRM_URL, {**parametre, "password": NEW_PASSWORD}, format="json")
        self.assertEqual(potvrdenie.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(NEW_PASSWORD))

    def test_html_verzia_ma_ten_isty_odkaz_s_escapovanym_ampersandom(self):
        """Tlačidlo aj vypísaná adresa vedú na rovnakú adresu ako text; v HTML zdroji je `&` zapísaný ako `&amp;`."""
        self.assertTrue(send_password_reset_email(user_id=self.user.pk))
        sprava = mail.outbox[0]
        adresa = self._jedina_adresa(sprava.body)
        html_telo = sprava.alternatives[0][0]

        rozbor = _Odkazy()
        rozbor.feed(html_telo)
        rozbor.close()

        self.assertEqual(rozbor.ciele, [adresa])
        self.assertNotIn("&token=", html_telo)
        self.assertEqual(html_telo.count("&amp;token="), 2)

    def test_token_z_emailu_sentry_maskuje_v_html_aj_v_texte(self):
        """Ak by sa telo správy dostalo do udalosti Sentry (napríklad v chybe odosielania), token v ňom nebude."""
        self.assertTrue(send_password_reset_email(user_id=self.user.pk))
        sprava = mail.outbox[0]
        token = self._parametre(self._jedina_adresa(sprava.body), "/reset-password")["token"]

        for telo in (sprava.body, sprava.alternatives[0][0]):
            self.assertNotIn(token, scrub_email_link_secrets(telo))
