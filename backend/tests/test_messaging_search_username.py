"""Hľadanie v správach nezhoduje interné `username` (nález 444, rozhodnutie R132).

`username` je technické meno účtu, ktoré sa po premenovaní už nemení a pri prihlásení cez Google je to časť
e-mailu pred `@`. Rozhranie správ ho nikde neukazuje, takže zhoda podľa neho vracala účty z dôvodu, ktorý
používateľ nevidí. Výber členov skupiny aj zoznam konverzácií teraz hľadajú podľa mena, priezviska a názvu
firmy; meno a priezvisko nájdu účet ako doteraz.
"""

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from messaging.models import Message
from messaging.services.conversations import open_or_create_direct_conversation

User = get_user_model()


def _vytvor_pouzivatela(username, **polia):
    """Vytvorí aktívneho, overeného a verejného používateľa so syntetickými údajmi."""
    return User.objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password=None,
        is_verified=True,
        is_active=True,
        is_public=True,
        **polia,
    )


class HladanieVSpravachBezUsernameTests(APITestCase):
    """Technické `username` ani časť e-mailu účet nenájde, meno a priezvisko áno."""

    def setUp(self):
        """Vytvorí hľadajúceho a kolegu s technickým menom, ktoré sa líši od zobrazovaného mena."""
        cache.clear()
        self.hladajuci = _vytvor_pouzivatela(
            "hladajuci", first_name="Hana", last_name="Hľadá"
        )
        self.kolega = _vytvor_pouzivatela(
            "technickekoleg", first_name="Jana", last_name="Biela"
        )
        self.firma = _vytvor_pouzivatela(
            "technickafirma",
            first_name="Starýnázov",
            company_name="Novýnázov",
            user_type="company",
        )

    def _kandidati(self, q):
        """ID kandidátov do skupiny pre zadané hľadanie."""
        self.client.force_authenticate(user=self.hladajuci)
        response = self.client.get(
            reverse("accounts:messaging_group_member_candidates"), {"q": q}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        return [item["id"] for item in response.data["results"]]

    def _konverzacie(self, search):
        """ID konverzácií v zozname pre zadané hľadanie."""
        self.client.force_authenticate(user=self.hladajuci)
        response = self.client.get(
            reverse("accounts:messaging_list_conversations"), {"search": search}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        return [item["id"] for item in response.data["results"]]

    def _konverzacia_s_kolegom(self, kolega):
        """Priama konverzácia s jednou správou, aby sa zobrazila v zozname."""
        konverzacia = open_or_create_direct_conversation(
            actor=self.hladajuci, target=kolega
        ).conversation
        teraz = timezone.now()
        Message.objects.create(
            conversation=konverzacia,
            sender=self.hladajuci,
            text="Ahoj",
            created_at=teraz,
        )
        konverzacia.last_message_at = teraz
        konverzacia.save(update_fields=["last_message_at", "updated_at"])
        return konverzacia

    def test_vyber_clenov_skupiny_nenajde_ucet_podla_username(self):
        """Časť technického mena účtu nenájde nikoho (nález 444)."""
        self.assertNotIn(self.kolega.id, self._kandidati("technickekoleg"))
        self.assertNotIn(self.kolega.id, self._kandidati("technicke"))

    def test_vyber_clenov_skupiny_nenajde_ucet_podla_casti_e_mailu(self):
        """E-mail sa nikdy nehľadal; test to drží, aby sa to nezmenilo pri úprave `username`."""
        self.assertNotIn(self.kolega.id, self._kandidati("example.com"))

    def test_vyber_clenov_skupiny_nasiel_meno_a_priezvisko_ako_doteraz(self):
        """Meno a priezvisko ostávajú: „Jana“ aj „Biela“ nájdu kolegu, aj bez diakritiky a veľkých písmen."""
        self.assertIn(self.kolega.id, self._kandidati("Jana"))
        self.assertIn(self.kolega.id, self._kandidati("biela"))
        self.assertIn(self.kolega.id, self._kandidati("Jana Biela"))

    def test_vyber_clenov_skupiny_nasiel_firmu_podla_company_name(self):
        """Názov firmy ostáva v hľadaní; technické meno firmy ju nenájde."""
        self.assertIn(self.firma.id, self._kandidati("Novýnázov"))
        self.assertNotIn(self.firma.id, self._kandidati("technickafirma"))

    def test_zoznam_konverzacii_nenajde_konverzaciu_podla_username(self):
        """Konverzácia s kolegom sa nenájde podľa jeho technického mena (nález 444)."""
        konverzacia = self._konverzacia_s_kolegom(self.kolega)
        self.assertIn(konverzacia.id, self._konverzacie(""))
        self.assertNotIn(konverzacia.id, self._konverzacie("technickekoleg"))
        self.assertNotIn(konverzacia.id, self._konverzacie("technicke"))

    def test_zoznam_konverzacii_nasiel_meno_a_priezvisko_ako_doteraz(self):
        """Konverzácia sa nájde podľa mena aj priezviska protistrany."""
        konverzacia = self._konverzacia_s_kolegom(self.kolega)
        self.assertIn(konverzacia.id, self._konverzacie("Jana"))
        self.assertIn(konverzacia.id, self._konverzacie("Biela"))

    def test_zoznam_konverzacii_nasiel_firmu_podla_company_name(self):
        """Konverzácia s firmou sa nájde podľa jej názvu, nie podľa technického mena."""
        konverzacia = self._konverzacia_s_kolegom(self.firma)
        self.assertIn(konverzacia.id, self._konverzacie("Novýnázov"))
        self.assertNotIn(konverzacia.id, self._konverzacie("technickafirma"))
