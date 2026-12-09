"""Chybový kód uloženia volieb upozornení (nález 385, časť 5H, K80, R112).

`PATCH /api/auth/push/preferences/` s neznámym kľúčom je 400. Odpoveď nesie okrem doterajších polí aj
`error_code: "invalid_data"` (ten istý kód a veta „Neplatné údaje“ ako pri prihlásení, profile a všeobecnej obálke chýb),
takže frontend ukáže vetu v jazyku rozhrania. Nič sa pritom neuloží.
"""

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile

User = get_user_model()

KLUCE_ODPOVEDE_400 = {"error", "error_code", "details", "validation_errors"}


class UlozenieVoliebUpozorneniTests(APITestCase):
    """Odmietnutie neznámeho kľúča pri uložení volieb upozornení nesie kód `invalid_data`."""

    def setUp(self):
        """Prihlásený používateľ s profilom (voľby sú v profile) a adresa nastavení upozornení."""
        self.pouzivatel = User.objects.create_user(
            username="kody-push-prvy",
            email="kody-push-prvy@example.com",
            password="StrongPass123",
            is_active=True,
            is_verified=True,
        )
        UserProfile.objects.create(user=self.pouzivatel)
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:push_preferences")

    def test_neznamy_kluc_vrati_400_s_kodom_a_nic_nezmeni(self):
        """Neznámy kľúč: 400, `error_code` `invalid_data`, doterajšie polia a žiadna zmena volieb."""
        pred = self.client.get(self.url).json()

        odpoved = self.client.patch(self.url, {"notify_unknown": False}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        telo = odpoved.json()
        self.assertEqual(telo["error"], "Neplatné údaje")
        self.assertEqual(telo["error_code"], "invalid_data")
        self.assertIn("notify_unknown", telo["details"])
        self.assertEqual(telo["details"], telo["validation_errors"])
        self.assertEqual(set(telo), KLUCE_ODPOVEDE_400)
        self.assertEqual(self.client.get(self.url).json(), pred)

    def test_znamy_kluc_popri_neznamom_vrati_kod_a_nic_neulozi(self):
        """Známy kľúč popri neznámom neprejde: 400 s kódom a hodnota známeho kľúča ostáva pôvodná."""
        pred = self.client.get(self.url).json()

        odpoved = self.client.patch(
            self.url,
            {"notify_likes": not pred["notify_likes"], "notify_unknown": True},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json()["error_code"], "invalid_data")
        self.assertEqual(self.client.get(self.url).json(), pred)

    def test_platna_zmena_ostava_bez_chyboveho_kodu(self):
        """Platná zmena je 200 a odpoveď nenesie `error_code` (kód patrí len chybe)."""
        pred = self.client.get(self.url).json()

        odpoved = self.client.patch(
            self.url, {"notify_likes": not pred["notify_likes"]}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertNotIn("error_code", odpoved.json())
        self.assertEqual(odpoved.json()["notify_likes"], not pred["notify_likes"])
