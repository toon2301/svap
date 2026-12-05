"""Znaky v mene a priezvisku pri uložení profilu (nález 409, rozhodnutie R106 A).

Celá cesta z nálezu: účet zaregistrovaný s menom „Jana Mäsiar“ vie uložiť zmenu profilu (pred opravou server vrátil
400 s kódom `name_invalid_characters`, lebo „ä“ nebolo v zozname povolených znakov). Ďalej sa kontroluje, že
apostrof, bodka a rozložená diakritika prejdú a ukladajú sa zložené (NFC), a že neplatný znak sa odmietne s pôvodným
kódom a textom hlášky. Frontend pri záverečnom uložení posiela `first_name` aj `last_name` naraz.
"""

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class ZnakyMenaPriUlozeniProfiluTests(APITestCase):
    """Registrácia a `PATCH /api/auth/profile/` s menom a priezviskom s rôznymi znakmi."""

    def setUp(self):
        """Prihlásený používateľ s osobným účtom a uloženým menom Jana Nováková."""
        self.pouzivatel = User.objects.create_user(
            username="znaky-mena",
            email="znaky-mena@example.com",
            password="StrongPass123",
            is_verified=True,
            first_name="Jana",
            last_name="Nováková",
        )
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:update_profile")

    def _uloz(self, meno, priezvisko, **dalsie):
        """Odošle meno aj priezvisko tak, ako ich posiela záverečné uloženie profilu."""
        return self.client.patch(
            self.url,
            {"first_name": meno, "last_name": priezvisko, **dalsie},
            format="json",
        )

    def _ulozene(self):
        """Dvojica (meno, priezvisko) z databázy."""
        self.pouzivatel.refresh_from_db()
        return self.pouzivatel.first_name, self.pouzivatel.last_name

    @override_settings(EMAIL_VERIFICATION_REQUIRED=False)
    def test_ucet_zaregistrovany_s_diakritikou_vie_ulozit_zmenu_profilu(self):
        """Registrácia s „Jana Mäsiar“ prejde a následné uloženie so zmenou popisu vráti 200.

        Overenie e-mailu je vypnuté, aby registrácia nespúšťala vedľajšie vlákno na odoslanie správy.
        """
        registracia = self.client.post(
            reverse("accounts:register"),
            {
                "username": "jana-masiar",
                "email": "jana-masiar@example.com",
                "password": "Strongpass123",
                "password_confirm": "Strongpass123",
                "user_type": "individual",
                "captcha_token": "test_captcha_token",
                "first_name": "Jana Mäsiar",
            },
            format="json",
        )
        self.assertEqual(registracia.status_code, status.HTTP_201_CREATED)
        registrovany = User.objects.get(email="jana-masiar@example.com")
        self.assertEqual(registrovany.first_name, "Jana Mäsiar")

        self.client.force_authenticate(user=registrovany)
        response = self.client.patch(
            self.url,
            {"first_name": "Jana Mäsiar", "last_name": "", "bio": "Nový popis"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        registrovany.refresh_from_db()
        self.assertEqual(registrovany.first_name, "Jana Mäsiar")
        self.assertEqual(registrovany.bio, "Nový popis")

    def test_priezvisko_s_diakritikou_a_apostrofom_sa_ulozi(self):
        """„Dvořák“ a „O’Brien“ (apostrof z klávesnice iPhonu) prejdú a uložia sa nezmenené."""
        for priezvisko in ("Dvořák", "O\u2019Brien", "O'Brien", "Łukasz"):
            with self.subTest(priezvisko=priezvisko):
                response = self._uloz("Jana", priezvisko)

                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data["user"]["last_name"], priezvisko)
                self.assertEqual(self._ulozene(), ("Jana", priezvisko))

    def test_meno_s_bodkou_a_titulom_sa_ulozi(self):
        """„Jana N.“ a „Ing. Jana“ ako meno prejdú."""
        for meno in ("Jana N.", "Ing. Jana"):
            with self.subTest(meno=meno):
                response = self._uloz(meno, "Nováková")

                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(self._ulozene(), (meno, "Nováková"))

    def test_meno_v_inej_abecede_sa_ulozi(self):
        """Azbuka a čínske znaky prejdú aj ako meno, aj ako priezvisko z jedného znaku."""
        response = self._uloz("Иван", "李")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._ulozene(), ("Иван", "李"))

    def test_rozlozena_diakritika_sa_ulozi_zlozena(self):
        """„Mária“ so samostatným kombinujúcim znakom sa do databázy uloží ako jeden tvar (NFC)."""
        response = self._uloz("Ma\u0301ria", "Kova\u0301c\u030c")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._ulozene(), ("M\u00e1ria", "Kov\u00e1\u010d"))

    def test_neplatny_znak_v_mene_sa_odmietne_s_povodnym_kodom_a_textom(self):
        """„Peter!“ vráti 400, kód `name_invalid_characters` a nezmenený text hlášky; meno ostane."""
        response = self._uloz("Peter!", "Nováková")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["error_codes"], {"first_name": ["name_invalid_characters"]}
        )
        self.assertEqual(
            response.data["details"]["first_name"],
            ["Meno môže obsahovať len písmená, čísla, medzery a pomlčky"],
        )
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))

    def test_neplatny_znak_v_priezvisku_sa_odmietne_a_meno_ostane(self):
        """HTML značka v priezvisku vráti 400 pri `last_name`; nič sa neuloží."""
        response = self._uloz("Jana", "Nová<b>")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["error_codes"], {"last_name": ["name_invalid_characters"]}
        )
        self.assertEqual(
            response.data["details"]["last_name"],
            ["Priezvisko môže obsahovať len písmená, čísla, medzery a pomlčky"],
        )
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))

    def test_emoji_sa_odmietne_s_kodom_neplatnych_znakov(self):
        """Emoji nie je písmeno ani povolený znak: kód `name_invalid_characters`, meno ostane."""
        response = self._uloz("Jana\U0001f600", "Nováková")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["error_codes"], {"first_name": ["name_invalid_characters"]}
        )
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))

    def test_znak_nul_sa_odmietne_a_meno_ostane(self):
        """Znak NUL odmietne aj skoršia vrstva (iný kód), preto sa tu kontroluje len stav a nezmenené meno."""
        response = self._uloz("Ja\x00na", "Nováková")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("first_name", response.data["error_codes"])
        self.assertEqual(self._ulozene(), ("Jana", "Nováková"))
