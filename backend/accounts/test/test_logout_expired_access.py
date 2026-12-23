"""Odhlásenie bez platného prístupového tokenu (nález 464).

Prístupový token platí 15 minút. Keď odhlásenie vyžadovalo prihlásenie, po jeho vypršaní ho server odmietol,
rozhranie aj tak ukázalo odhlásený stav a refresh cookie ostala platná, takže sa relácia dala obnoviť.
Odhlásenie preto stavia len na refresh cookie; proti odhláseniu z cudzej stránky ostáva CSRF.
"""

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from accounts.authentication import SwaplyRefreshToken

User = get_user_model()


def _auth_cookies_cleared(response):
    """Obe prihlasovacie cookies odpoveď nastavila prázdne a okamžite vypršané."""
    return all(
        name in response.cookies
        and response.cookies[name].value == ""
        and int(response.cookies[name]["max-age"]) == 0
        for name in ("access_token", "refresh_token")
    )


class OdhlasenieBezPristupovehoTokenuTests(APITestCase):
    """Odhlásenie s vypršaným alebo chýbajúcim prístupovým tokenom."""

    def setUp(self):
        """Účet s vydaným refresh tokenom, akoby bol prihlásený."""
        self.user = User.objects.create_user(
            username="odhlasenie-464",
            email="odhlasenie-464@example.com",
            password="StrongPass123",
            is_verified=True,
        )
        self.refresh = str(SwaplyRefreshToken.for_user(self.user))
        self.logout_url = reverse("accounts:logout")

    def _odhlasit(self, client, **extra):
        """Zavolá odhlásenie ako frontend (prázdne JSON telo)."""
        return client.post(self.logout_url, {}, format="json", **extra)

    def _obnova(self, refresh_token):
        """Skúsi z cookie vydať nový prístupový token."""
        client = APIClient()
        client.cookies["refresh_token"] = refresh_token
        return client.post(reverse("token_refresh"), {}, format="json")

    def test_len_refresh_cookie_stacit_na_odhlasenie_a_token_sa_zneplatni(self):
        """Bez access cookie sa relácia zruší a skopírovaná refresh cookie ju neoživí."""
        self.client.cookies["refresh_token"] = self.refresh

        response = self._odhlasit(self.client)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(_auth_cookies_cleared(response))
        self.assertEqual(response["Clear-Site-Data"], '"cookies"')
        self.assertEqual(self._obnova(self.refresh).status_code, 401)

    def test_vyprsany_pristupovy_token_odhlasenie_nezablokuje(self):
        """Presne stav po 15 minútach nečinnosti: access cookie je vypršaná, refresh platná."""
        access = AccessToken.for_user(self.user)
        access.set_exp(lifetime=timedelta(seconds=-1))
        self.client.cookies["access_token"] = str(access)
        self.client.cookies["refresh_token"] = self.refresh

        response = self._odhlasit(self.client)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(_auth_cookies_cleared(response))
        self.assertEqual(self._obnova(self.refresh).status_code, 401)

    def test_neplatna_refresh_cookie_cookies_aj_tak_zmaze(self):
        """Poškodený token sa nedá zneplatniť, ale prehliadač oň príde."""
        self.client.cookies["refresh_token"] = "nezmysel"

        response = self._odhlasit(self.client)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(_auth_cookies_cleared(response))

    @override_settings(CSRF_ENFORCE_API=True)
    def test_bez_csrf_tokenu_403_a_nic_sa_nezneplatni(self):
        """Cudzia stránka, ktorá pošle len cookies, používateľa neodhlási."""
        client = APIClient(enforce_csrf_checks=True)
        client.cookies["refresh_token"] = self.refresh

        response = self._odhlasit(client)

        self.assertEqual(response.status_code, 403)
        self.assertNotIn("refresh_token", response.cookies)
        # Token ostal platný: jeho overenie (podpis, platnosť aj blacklist) prejde bez výnimky.
        SwaplyRefreshToken(self.refresh)

    @override_settings(CSRF_ENFORCE_API=True)
    def test_s_csrf_tokenom_a_bez_pristupoveho_tokenu_odhlasi(self):
        """Frontend po zlyhaní zoberie nový CSRF token; vypršaný prístup mu už neprekáža."""
        client = APIClient(enforce_csrf_checks=True)
        token = client.get(reverse("accounts:get_csrf_token")).cookies["csrftoken"].value
        client.cookies["refresh_token"] = self.refresh

        response = self._odhlasit(client, HTTP_X_CSRFTOKEN=token)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(_auth_cookies_cleared(response))
