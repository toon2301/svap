"""Dĺžka mena a priezviska pri uložení profilu (nález 408, rozhodnutie R105).

Priezvisko z jedného písmena (napríklad „Jana B“) sa uloží, meno z jedného písmena („A“) sa odmietne kódom
`name_too_short`, priezvisko nad 50 znakov kódom `name_too_long`. Frontend pri záverečnom uložení posiela
`first_name` aj `last_name` naraz, preto sa testuje `PATCH` s oboma poľami.
"""

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class DlzkaMenaPriUlozeniProfiluTests(APITestCase):
    """`PATCH /api/auth/profile/` s menom a priezviskom rôznej dĺžky."""

    def setUp(self):
        """Prihlásený používateľ s osobným účtom a uloženým menom Jana Nováková."""
        self.pouzivatel = User.objects.create_user(
            username="dlzka-mena",
            email="dlzka-mena@example.com",
            password="StrongPass123",
            is_verified=True,
            first_name="Jana",
            last_name="Nováková",
        )
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:update_profile")

    def _uloz(self, meno, priezvisko):
        """Odošle meno aj priezvisko tak, ako ich posiela záverečné uloženie profilu."""
        return self.client.patch(
            self.url, {"first_name": meno, "last_name": priezvisko}, format="json"
        )

    def _ulozene(self):
        """Dvojica (meno, priezvisko) z databázy."""
        self.pouzivatel.refresh_from_db()
        return self.pouzivatel.first_name, self.pouzivatel.last_name

    def test_priezvisko_z_jedneho_pismena_sa_ulozi(self):
        """„Jana B“ prejde: odpoveď je 200 a priezvisko „B“ je uložené aj vrátené."""
        response = self._uloz("Jana", "B")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["last_name"], "B")
        self.assertEqual(self._ulozene(), ("Jana", "B"))

    def test_meno_z_jedneho_pismena_sa_odmietne_a_nic_sa_nezmeni(self):
        """Meno „A“ vráti 400 s kódom `name_too_short` pri poli `first_name` a uložené meno ostane."""
        response = self._uloz("A", "Nováková")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["error_codes"], {"first_name": ["name_too_short"]}
        )
        self.assertEqual(
            response.data["details"]["first_name"], ["Meno musí mať aspoň 2 znaky"]
        )
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))

    def test_meno_aj_priezvisko_z_jedneho_pismena_vrati_len_chybu_mena(self):
        """Pri „A B“ je chybné len meno; priezvisko „B“ chybu nevyvolá."""
        response = self._uloz("A", "B")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["error_codes"], {"first_name": ["name_too_short"]}
        )
        self.assertNotIn("last_name", response.data["details"])
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))

    def test_priezvisko_nad_50_znakov_sa_odmietne(self):
        """Horná hranica priezviska ostáva: 51 znakov vráti `name_too_long` pri `last_name`."""
        response = self._uloz("Jana", "B" * 51)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_codes"], {"last_name": ["name_too_long"]})
        self.assertEqual(
            response.data["details"]["last_name"],
            ["Priezvisko môže mať maximálne 50 znakov"],
        )
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))

    def test_priezvisko_z_dvoch_pismen_ostava_platne(self):
        """Dvojpísmenové priezvisko (pôvodná hranica) sa uloží ako doteraz."""
        response = self._uloz("Jana", "Bo")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._ulozene(), ("Jana", "Bo"))
