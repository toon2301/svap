"""Texty odpovedí obľúbených používateľov sú čitateľné po slovensky (nález 411).

Pred opravou boli v odpovediach servera pokazené znaky: text v UTF-8, ktorý niekto prečítal ako cp1252 a uložil znova,
takže namiesto diakritiky stáli dvojice znakov. Používateľ by ich videl v hláške, lebo pri chybe pridania do obľúbených
z cudzieho profilu aplikácia zobrazí text servera (`profileActionErrorMessage`). Staré testy (`test_dashboard_views.py`)
kontrolujú len prítomnosť poľa `error` a `message`, preto si pokazenia nevšimli; tento súbor kontroluje presné znenie
každého textu v odpovedi, ako ju dostane prehliadač (JSON).
"""

from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import FavoriteUser, UserBlock

User = get_user_model()

TEXT_NENAJDENY = "Používateľ nebol nájdený."
TEXT_VLASTNY_PROFIL = "Nemôžeš si pridať vlastný profil do obľúbených."
TEXT_PRIDANY = "Používateľ bol pridaný do obľúbených."
TEXT_ODSTRANENY = "Používateľ bol odstránený z obľúbených."
TEXT_NEPODPOROVANY_TYP = "Medzi obľúbené sa dajú pridať iba používatelia."


class OblubeniChybovyTextTests(APITestCase):
    """Presné znenie textov v odpovediach `dashboard/favorites/` a `dashboard/favorites/<id>/`."""

    def setUp(self):
        """Dvaja verejní používatelia; prihlásený je `pouzivatel`."""
        cache.clear()
        self.pouzivatel = self._vytvor("oblubeny-pouzivatel")
        self.cudzi = self._vytvor("oblubeny-cudzi")
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:dashboard_favorites")

    def tearDown(self):
        """Po každom teste vyčistí vyrovnávaciu pamäť, aby jej obsah neovplyvnil ďalší test."""
        cache.clear()

    @staticmethod
    def _vytvor(meno):
        """Verejný aktívny používateľ s jednoduchými údajmi."""
        return User.objects.create_user(
            username=meno,
            email=f"{meno}@example.com",
            password="testpass123",
            first_name="Jan",
            user_type="individual",
            is_public=True,
            slug=meno,
        )

    def test_neexistujuci_pouzivatel_vrati_404_so_slovenskym_textom(self):
        """Neznáme ID: 404 a text s diakritikou."""
        odpoved = self.client.post(self.url, {"type": "user", "id": 999999}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json()["error"], TEXT_NENAJDENY)

    def test_zablokovany_pouzivatel_vrati_rovnaky_text_ako_neexistujuci(self):
        """Blokovaný protivník sa tvári ako neexistujúci: rovnaký stav aj text, nič sa neuloží."""
        UserBlock.objects.create(blocker=self.cudzi, blocked_user=self.pouzivatel)

        odpoved = self.client.post(self.url, {"type": "user", "id": self.cudzi.id}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json()["error"], TEXT_NENAJDENY)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_blokovanie_zachytene_po_zamku_vrati_rovnaky_text(self):
        """Blokovanie, ktoré vznikne medzi prvým overením a zámkom dvojice, dá tú istú odpoveď 404."""
        with patch("accounts.views.dashboard_views.favorites.user_block_exists_between", return_value=True):
            odpoved = self.client.post(self.url, {"type": "user", "id": self.cudzi.id}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json()["error"], TEXT_NENAJDENY)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_vlastny_profil_vrati_400_so_slovenskym_textom(self):
        """Pridanie samého seba: 400 a text s diakritikou."""
        odpoved = self.client.post(self.url, {"type": "user", "id": self.pouzivatel.id}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json()["error"], TEXT_VLASTNY_PROFIL)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_pridanie_vrati_201_a_opakovane_200_s_rovnakym_slovenskym_textom(self):
        """Prvé pridanie vytvorí záznam (201), opakované ho nezdvojí (200); text správy je v oboch prípadoch rovnaký."""
        prve = self.client.post(self.url, {"type": "user", "id": self.cudzi.id}, format="json")
        opakovane = self.client.post(self.url, {"type": "user", "id": self.cudzi.id}, format="json")

        self.assertEqual(prve.status_code, status.HTTP_201_CREATED)
        self.assertEqual(prve.json()["message"], TEXT_PRIDANY)
        self.assertEqual(opakovane.status_code, status.HTTP_200_OK)
        self.assertEqual(opakovane.json()["message"], TEXT_PRIDANY)
        self.assertEqual(FavoriteUser.objects.filter(user=self.pouzivatel, favorite_user=self.cudzi).count(), 1)

    def test_odstranenie_cez_telo_vrati_slovensky_text(self):
        """Odstránenie s telom (typ a ID): správa s diakritikou, záznam zmizne."""
        FavoriteUser.objects.create(user=self.pouzivatel, favorite_user=self.cudzi)

        odpoved = self.client.delete(self.url, {"type": "user", "id": self.cudzi.id}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertEqual(odpoved.json()["message"], TEXT_ODSTRANENY)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_odstranenie_cez_adresu_ma_rovnaky_text_ako_odstranenie_cez_telo(self):
        """Čisté DELETE na adrese s ID vracia presne ten istý text ako odstránenie s telom (jeden zdroj pravdy)."""
        FavoriteUser.objects.create(user=self.pouzivatel, favorite_user=self.cudzi)
        adresa = reverse("accounts:dashboard_favorite_user_detail", kwargs={"user_id": self.cudzi.id})

        odpoved = self.client.delete(adresa)

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertEqual(odpoved.json()["message"], TEXT_ODSTRANENY)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_nepodporovany_typ_vrati_400_so_slovenskym_textom(self):
        """Vetva pre iný typ než „user“: serializér iný typ odmietne skôr, preto sa k nej test dostane len s náhradou.

        Vetva je dnes nedostupná; text ale musí byť čitateľný hneď, ako sa do serializéra pridá ďalší typ.
        """
        serializer = MagicMock()
        serializer.validated_data = {"type": "skill", "id": 5}
        with patch("accounts.views.dashboard_views.favorites.FavoriteMutationSerializer", return_value=serializer):
            odpoved = self.client.post(self.url, {"type": "skill", "id": 5}, format="json")

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json()["error"], TEXT_NEPODPOROVANY_TYP)
