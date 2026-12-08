"""Chybové kódy obľúbených, lajku profilu, načítania cudzieho profilu a vyhľadávania (nález 385, časť 5E, K78).

Každá chyba z týchto koncových bodov nesie popri slovenskom texte (`error`) aj stabilný kód `error_code`, podľa
ktorého frontend ukáže preklad v jazyku rozhrania (kľúč `apiErrors.<kód>`). Odpoveď 404 pri profile, ktorý sa divákovi
nesmie ukázať (neexistuje, je neaktívny, súkromný alebo blokovaný), je pre všetky tieto prípady rovnaká do písmena,
aby sa z nej nedalo zistiť, ktorý nastal. Úspešné odpovede kód chyby nenesú a ich tvar sa nezmenil.
"""

import json
from pathlib import Path
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from accounts.models import FavoriteUser, ProfileLike, UserBlock
from accounts.views.search_api_errors import (
    SEARCH_MAX_QUERY_LENGTH,
    invalid_search_parameter_response,
    search_query_too_long_response,
)

User = get_user_model()

KATALOG_SK = Path(__file__).resolve().parents[3] / "frontend" / "messages" / "sk.json"

TELO_NENAJDENY = {"error": "Používateľ nebol nájdený.", "error_code": "user_not_found"}
TELO_NEPLATNY_PARAMETER = {
    "error": "Neplatný parameter vyhľadávania.",
    "error_code": "search_parameter_invalid",
}


def _pouzivatel(meno, **polia):
    """Verejný aktívny používateľ s jednoduchými údajmi; `polia` prepíšu predvolené hodnoty."""
    udaje = {
        "username": meno,
        "email": f"{meno}@example.com",
        "password": "StrongPass123",
        "first_name": "Jan",
        "user_type": "individual",
        "is_public": True,
        "slug": meno,
    }
    udaje.update(polia)
    return User.objects.create_user(**udaje)


class OblubeniKodyTests(APITestCase):
    """Pridanie a odobratie obľúbeného: `error_code` pri každej chybe, úspešné odpovede bez neho."""

    def setUp(self):
        """Dvaja verejní používatelia; prihlásený je `pouzivatel`."""
        cache.clear()
        self.pouzivatel = _pouzivatel("oblubeni-kody-pouzivatel")
        self.cudzi = _pouzivatel("oblubeni-kody-cudzi")
        self.client.force_authenticate(user=self.pouzivatel)
        self.url = reverse("accounts:dashboard_favorites")

    def tearDown(self):
        """Vyčistí vyrovnávaciu pamäť, aby jej obsah neovplyvnil ďalší test."""
        cache.clear()

    def _pridaj(self, id_pouzivatela):
        """POST na pridanie používateľa s daným ID do obľúbených."""
        return self.client.post(
            self.url, {"type": "user", "id": id_pouzivatela}, format="json"
        )

    def test_neznamy_pouzivatel_vrati_user_not_found(self):
        """Neznáme ID: 404, kód `user_not_found` a text bez `error_params`."""
        odpoved = self._pridaj(999999)

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json(), TELO_NENAJDENY)

    def test_skryty_pouzivatel_ma_rovnaku_odpoved_ako_neexistujuci(self):
        """Blokovaný (v oboch smeroch), neaktívny, súkromný aj správcovský účet: rovnaké telo 404 a nič sa neuloží."""
        blokujuci = _pouzivatel("oblubeni-kody-blokujuci")
        blokovany = _pouzivatel("oblubeni-kody-blokovany")
        UserBlock.objects.create(blocker=blokujuci, blocked_user=self.pouzivatel)
        UserBlock.objects.create(blocker=self.pouzivatel, blocked_user=blokovany)
        pripady = {
            "blokuje ma": blokujuci,
            "blokujem ho": blokovany,
            "neaktivny": _pouzivatel("oblubeni-kody-neaktivny", is_active=False),
            "sukromny": _pouzivatel("oblubeni-kody-sukromny", is_public=False),
            "spravca": _pouzivatel("oblubeni-kody-spravca", is_staff=True),
        }

        for nazov, ucet in pripady.items():
            with self.subTest(pripad=nazov):
                odpoved = self._pridaj(ucet.id)

                self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
                self.assertEqual(odpoved.json(), TELO_NENAJDENY)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_blokovanie_zachytene_po_zamku_vrati_user_not_found(self):
        """Blokovanie, ktoré vznikne až po prvom overení, dá rovnakú odpoveď 404 a nič sa neuloží."""
        with patch(
            "accounts.views.dashboard_views.favorites.user_block_exists_between",
            return_value=True,
        ):
            odpoved = self._pridaj(self.cudzi.id)

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json(), TELO_NENAJDENY)
        self.assertFalse(FavoriteUser.objects.exists())

    def test_vlastny_profil_vrati_favorite_own_profile(self):
        """Pridanie samého seba: 400, kód `favorite_own_profile` a text v tykaní."""
        odpoved = self._pridaj(self.pouzivatel.id)

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            odpoved.json(),
            {
                "error": "Nemôžeš si pridať vlastný profil do obľúbených.",
                "error_code": "favorite_own_profile",
            },
        )
        self.assertFalse(FavoriteUser.objects.exists())

    def test_iny_typ_odmietne_serializer_skor_a_kod_favorite_type_unsupported_ma_len_nahradna_vetva(
        self,
    ):
        """Iný typ než „user“ odmietne serializér ešte pred vetvou s kódom `favorite_type_unsupported`.

        Vetva je dnes nedostupná: kód sa s ňou posiela preto, aby chyba po pridaní ďalšieho typu do serializéra
        nebola bez kódu. Test skúša oboje: skutočný serializér (chyba bez kódu vetvy) aj jeho náhradu (kód z vetvy).
        """
        skutocna = self.client.post(self.url, {"type": "skill", "id": 5}, format="json")
        self.assertEqual(skutocna.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotEqual(
            skutocna.json().get("error_code"), "favorite_type_unsupported"
        )

        serializer = MagicMock()
        serializer.validated_data = {"type": "skill", "id": 5}
        with patch(
            "accounts.views.dashboard_views.favorites.FavoriteMutationSerializer",
            return_value=serializer,
        ):
            nahradna = self.client.post(
                self.url, {"type": "skill", "id": 5}, format="json"
            )

        self.assertEqual(nahradna.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            nahradna.json(),
            {
                "error": "Medzi obľúbené sa dajú pridať iba používatelia.",
                "error_code": "favorite_type_unsupported",
            },
        )

    def test_uspesne_pridanie_a_odstranenie_nema_kod_chyby(self):
        """Pridanie (201), opakované pridanie (200), odstránenie telom aj adresou (200): bez `error` a `error_code`."""
        odpovede = [
            self._pridaj(self.cudzi.id),
            self._pridaj(self.cudzi.id),
            self.client.delete(
                self.url, {"type": "user", "id": self.cudzi.id}, format="json"
            ),
            self.client.delete(
                reverse(
                    "accounts:dashboard_favorite_user_detail",
                    kwargs={"user_id": self.cudzi.id},
                )
            ),
        ]

        self.assertEqual([o.status_code for o in odpovede], [201, 200, 200, 200])
        for odpoved in odpovede:
            self.assertNotIn("error", odpoved.json())
            self.assertNotIn("error_code", odpoved.json())


class LajkProfiluKodyTests(APITestCase):
    """Lajk profilu a jeho zrušenie: `error_code` pri každej chybe, úspešné odpovede bez neho."""

    def setUp(self):
        """Vlastník profilu a divák, ktorý je prihlásený."""
        cache.clear()
        self.vlastnik = _pouzivatel("lajk-kody-vlastnik")
        self.divak = _pouzivatel("lajk-kody-divak")
        self.client.force_authenticate(user=self.divak)

    def tearDown(self):
        """Vyčistí vyrovnávaciu pamäť, aby jej obsah neovplyvnil ďalší test."""
        cache.clear()

    @staticmethod
    def _url(id_pouzivatela):
        """Adresa lajku profilu používateľa s daným ID."""
        return reverse("accounts:dashboard_user_profile_like", args=[id_pouzivatela])

    def test_vlastny_profil_vrati_profile_like_own_pri_lajku_aj_pri_zruseni(self):
        """POST aj DELETE na vlastný profil: 400, kód `profile_like_own` a slovenský text; lajk sa neuloží."""
        self.client.force_authenticate(user=self.vlastnik)

        for metoda in ("post", "delete"):
            with self.subTest(metoda=metoda):
                odpoved = getattr(self.client, metoda)(self._url(self.vlastnik.id))

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(
                    odpoved.json(),
                    {
                        "error": "Nemôžeš označiť vlastný profil ako páči sa mi.",
                        "error_code": "profile_like_own",
                    },
                )
        self.assertFalse(ProfileLike.objects.exists())

    def test_neviditelny_profil_vrati_pre_kazdy_pripad_rovnake_user_not_found(self):
        """Neexistujúci, neaktívny, súkromný aj blokovaný profil: rovnaké telo 404, lajk sa neuloží."""
        blokujuci = _pouzivatel("lajk-kody-blokujuci")
        UserBlock.objects.create(blocker=blokujuci, blocked_user=self.divak)
        blokovany = _pouzivatel("lajk-kody-blokovany")
        UserBlock.objects.create(blocker=self.divak, blocked_user=blokovany)
        pripady = {
            "neexistuje": 999999,
            "neaktivny": _pouzivatel("lajk-kody-neaktivny", is_active=False).id,
            "sukromny": _pouzivatel("lajk-kody-sukromny", is_public=False).id,
            "blokuje ma": blokujuci.id,
            "blokujem ho": blokovany.id,
        }

        for nazov, id_pouzivatela in pripady.items():
            for metoda in ("post", "delete"):
                with self.subTest(pripad=nazov, metoda=metoda):
                    odpoved = getattr(self.client, metoda)(self._url(id_pouzivatela))

                    self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
                    self.assertEqual(odpoved.json(), TELO_NENAJDENY)
        self.assertFalse(ProfileLike.objects.exists())

    def test_blokovanie_zachytene_po_zamku_vrati_user_not_found(self):
        """Blokovanie, ktoré vznikne až po prvom overení, dá rovnakú odpoveď 404 a lajk sa neuloží."""
        with patch(
            "accounts.views.profile_likes.user_block_exists_between", return_value=True
        ):
            odpoved = self.client.post(self._url(self.vlastnik.id))

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json(), TELO_NENAJDENY)
        self.assertFalse(ProfileLike.objects.exists())

    def test_uspesny_lajk_a_zrusenie_nemaju_kod_chyby(self):
        """Lajk (201), opakovaný lajk (200) a zrušenie (200) vrátia stav lajku bez `error` a `error_code`."""
        odpovede = [
            self.client.post(self._url(self.vlastnik.id)),
            self.client.post(self._url(self.vlastnik.id)),
            self.client.delete(self._url(self.vlastnik.id)),
        ]

        self.assertEqual([o.status_code for o in odpovede], [201, 200, 200])
        for odpoved in odpovede:
            self.assertEqual(odpoved.json()["profile_user_id"], self.vlastnik.id)
            self.assertNotIn("error", odpoved.json())
            self.assertNotIn("error_code", odpoved.json())


class NacitanieCudzehoProfiluKodyTests(APITestCase):
    """Detail profilu a zoznam jeho ponúk (podľa ID aj podľa slugu): chyba 404 nesie `user_not_found`."""

    def setUp(self):
        """Verejný profil a prihlásený divák."""
        cache.clear()
        self.profil = _pouzivatel("profil-kody-profil")
        self.divak = _pouzivatel("profil-kody-divak")
        self.client.force_authenticate(user=self.divak)

    def tearDown(self):
        """Vyčistí vyrovnávaciu pamäť, aby jej obsah neovplyvnil ďalší test."""
        cache.clear()

    def _adresy(self, ucet=None, *, id_pouzivatela=None, slug=None):
        """Štyri adresy načítania profilu: detail a ponuky podľa ID a podľa slugu (účet alebo zadané ID a slug)."""
        id_pouzivatela = ucet.id if ucet is not None else id_pouzivatela
        slug = ucet.slug if ucet is not None else slug
        return {
            "detail podľa ID": reverse(
                "accounts:dashboard_user_profile_detail", args=[id_pouzivatela]
            ),
            "detail podľa slugu": reverse(
                "accounts:dashboard_user_profile_detail_by_slug", kwargs={"slug": slug}
            ),
            "ponuky podľa ID": reverse(
                "accounts:dashboard_user_skills", args=[id_pouzivatela]
            ),
            "ponuky podľa slugu": reverse(
                "accounts:dashboard_user_skills_by_slug", kwargs={"slug": slug}
            ),
        }

    def test_verejny_profil_sa_nacita_bez_kodu_chyby(self):
        """Verejný profil: všetky štyri adresy vrátia 200 a v odpovedi nie je `error_code`."""
        for nazov, adresa in self._adresy(self.profil).items():
            with self.subTest(adresa=nazov):
                odpoved = self.client.get(adresa)

                self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
                telo = odpoved.json()
                self.assertFalse(isinstance(telo, dict) and "error_code" in telo)

    def test_neexistujuci_profil_vrati_user_not_found_na_vsetkych_adresach(self):
        """Neznáme ID aj neznámy slug: 404 s kódom `user_not_found` na všetkých štyroch adresách."""
        for nazov, adresa in self._adresy(
            id_pouzivatela=999999, slug="takyto-profil-neexistuje"
        ).items():
            with self.subTest(adresa=nazov):
                odpoved = self.client.get(adresa)

                self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
                self.assertEqual(odpoved.json(), TELO_NENAJDENY)

    def test_sukromny_neaktivny_a_blokovany_profil_maju_rovnaku_odpoved_ako_neexistujuci(
        self,
    ):
        """Súkromný, neaktívny aj blokovaný profil sa tvária ako neexistujúce: rovnaké telo 404 na všetkých adresách."""
        blokovany = _pouzivatel("profil-kody-blokovany")
        UserBlock.objects.create(blocker=blokovany, blocked_user=self.divak)
        ucty = {
            "sukromny": _pouzivatel("profil-kody-sukromny", is_public=False),
            "neaktivny": _pouzivatel("profil-kody-neaktivny", is_active=False),
            "blokovany": blokovany,
        }

        for nazov_uctu, ucet in ucty.items():
            for nazov, adresa in self._adresy(ucet).items():
                with self.subTest(ucet=nazov_uctu, adresa=nazov):
                    odpoved = self.client.get(adresa)

                    self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
                    self.assertEqual(odpoved.json(), TELO_NENAJDENY)


class VyhladavanieKodyTests(APITestCase):
    """Verejné a dashboardové vyhľadávanie: kód pri dlhom výraze a pri neplatnom parametri."""

    def setUp(self):
        """Anonymný klient pre verejné koncové body a prihlásený pre dashboardové vyhľadávanie."""
        cache.clear()
        self.anonym = APIClient()
        self.divak = _pouzivatel("hladanie-kody-divak")
        self.client.force_authenticate(user=self.divak)
        self.verejne = {
            "search": reverse("accounts:search"),
            "search_global": reverse("accounts:search_global"),
        }
        self.dashboard = reverse("accounts:dashboard_search")

    def tearDown(self):
        """Vyčistí vyrovnávaciu pamäť, aby jej obsah neovplyvnil ďalší test."""
        cache.clear()

    def test_hladany_vyraz_nad_limit_vrati_search_query_too_long_s_cislom(self):
        """101 znakov: 400, kód `search_query_too_long` a `error_params` s číslom 100; text má číslo dosadené."""
        for nazov, adresa in self.verejne.items():
            with self.subTest(koncovy_bod=nazov):
                odpoved = self.anonym.get(
                    adresa, {"q": "a" * (SEARCH_MAX_QUERY_LENGTH + 1)}
                )

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(
                    odpoved.json(),
                    {
                        "error": "Hľadaný výraz môže mať najviac 100 znakov.",
                        "error_code": "search_query_too_long",
                        "error_params": {"max": 100},
                    },
                )

    def test_hladany_vyraz_s_limitom_znakov_prejde_aj_s_medzerami_na_okrajoch(self):
        """Presne 100 znakov prejde; medzery na okrajoch sa pred meraním orežú."""
        for nazov, adresa in self.verejne.items():
            for q in (
                "a" * SEARCH_MAX_QUERY_LENGTH,
                "  " + "a" * SEARCH_MAX_QUERY_LENGTH + "  ",
            ):
                with self.subTest(koncovy_bod=nazov, dlzka=len(q)):
                    odpoved = self.anonym.get(adresa, {"q": q})

                    self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
                    self.assertNotIn("error_code", odpoved.json())

    def test_neplatny_parameter_catalog_names_vrati_search_parameter_invalid_na_vsetkych_troch_koncovych_bodoch(
        self,
    ):
        """Neplatný JSON v `catalog_names`: 400 s rovnakým telom vo verejných aj dashboardovom vyhľadávaní."""
        adresy = {**self.verejne, "dashboard_search": self.dashboard}
        for nazov, adresa in adresy.items():
            klient = self.client if nazov == "dashboard_search" else self.anonym
            with self.subTest(koncovy_bod=nazov):
                odpoved = klient.get(
                    adresa, {"q": "loy", "catalog_names": "toto nie je json"}
                )

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(odpoved.json(), TELO_NEPLATNY_PARAMETER)

    def test_neplatna_krajina_a_okres_v_dashboardovom_vyhladavani_vratia_search_parameter_invalid(
        self,
    ):
        """Neznáma krajina, dlhý kód krajiny, okres bez krajiny, neznámy okres a príliš dlhý kód okresu: rovnaké telo."""
        neplatne = (
            {"country": "ZZ"},
            {"country": "USA"},
            {"district_code": "nitra"},
            {"country": "CZ", "district_code": "nitra"},
            {"country": "SK", "district_code": "n" * 81},
        )

        for parametre in neplatne:
            with self.subTest(parametre=parametre):
                odpoved = self.client.get(self.dashboard, {"q": "Painter", **parametre})

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(odpoved.json(), TELO_NEPLATNY_PARAMETER)

    def test_platne_parametre_dashboardoveho_vyhladavania_nemaju_kod_chyby(self):
        """Platná krajina a okres: 200 bez `error_code`."""
        odpoved = self.client.get(
            self.dashboard, {"q": "Painter", "country": "SK", "district_code": "nitra"}
        )

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertNotIn("error_code", odpoved.json())

    def test_pomocnici_vratia_telo_so_slovenskym_textom_a_kodom(self):
        """Spoloční pomocníci dávajú rovnaké telo ako koncové body; číslo v texte aj v `error_params` je zadaný limit."""
        neplatny = invalid_search_parameter_response()
        dlhy = search_query_too_long_response()
        iny_limit = search_query_too_long_response(50)

        self.assertEqual(neplatny.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(neplatny.data, TELO_NEPLATNY_PARAMETER)
        self.assertEqual(dlhy.data["error_params"], {"max": SEARCH_MAX_QUERY_LENGTH})
        self.assertEqual(
            iny_limit.data["error"], "Hľadaný výraz môže mať najviac 50 znakov."
        )
        self.assertEqual(iny_limit.data["error_params"], {"max": 50})

    def test_slovensky_katalog_ma_rovnaky_text_ako_server_s_dosadenym_cislom(self):
        """Server posiela text s číslom dosadeným; slovenský preklad s `{max}` po dosadení čísla musí dať ten istý text.

        Stráž kódov (`test_api_error_codes_catalogs.py`) texty s číslom nepreveruje, preto sa zhoda kontroluje tu.
        """
        katalog = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]
        odpoved = search_query_too_long_response()

        self.assertEqual(
            katalog["search_query_too_long"].replace(
                "{max}", str(odpoved.data["error_params"]["max"])
            ),
            odpoved.data["error"],
        )
        self.assertEqual(
            katalog["search_parameter_invalid"],
            invalid_search_parameter_response().data["error"],
        )
