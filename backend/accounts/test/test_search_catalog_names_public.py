"""Hľadanie podľa preloženého názvu kategórie a podkategórie na stránke výsledkov `/search`
(nález 388, rozhodnutie R92; rovnaký princíp ako pri paneli hľadania v nálezoch 386 a R90).

Stránka výsledkov volá verejné endpointy `/auth/search/` a `/auth/search/global/`. Frontend previedol
preložený názov z jazyka rozhrania na uložený názov z katalógu a posiela ho v parametri
`catalog_names`. Server ho porovná presne a len s poľami `category` a `subcategory` ponúk, nikdy ho
nehľadá v popisoch ani medzi používateľmi.
"""

import json
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import OfferedSkill

User = get_user_model()

# Uložený identifikátor podkategórie (R87): líši sa od zobrazeného názvu „Vernostné programy“.
STORED_LOYALTY = "Věrnostné programy"
STORED_CATEGORY = "Marketing a obchod"


class _CatalogNamesPublicSearchTests:
    """Spoločné skúšky oboch verejných endpointov; potomok určuje `url_name` a čítanie ponúk z odpovede."""

    url_name = None

    def setUp(self):
        """Vytvorí ponuky, v ktorých text „loy“ nikde nie je, takže ich nájde len uložený názov katalógu."""
        cache.clear()
        self.sequence = 0
        self.loyalty = self._skill(
            category=STORED_CATEGORY,
            subcategory=STORED_LOYALTY,
            description="Zákaznícke karty a body",
        )
        self.seo = self._skill(
            category=STORED_CATEGORY,
            subcategory="SEO",
            description="Optimalizácia pre vyhľadávače",
        )
        self.noise_words = self._skill(
            category="IT a technológie",
            subcategory="Programovanie",
            description="Písanie programy a skriptov",
        )
        self.noise_conjunction = self._skill(
            category="Krása a zdravie",
            subcategory="Masáže",
            description="Relax a oddych",
        )

    def _owner(self):
        """Vytvorí verejného vlastníka bez textu, ktorý by náhodou zodpovedal hľadaniu."""
        self.sequence += 1
        return User.objects.create_user(
            username=f"vlastnik_{self.sequence}",
            email=f"vlastnik-{self.sequence}@example.com",
            password=None,
            is_public=True,
        )

    def _skill(self, **overrides):
        """Vytvorí jednu ponuku s predvolenými poľami, ktoré nie sú v hľadaní."""
        return OfferedSkill.objects.create(
            **{
                "user": self._owner(),
                "category": "Craft",
                "subcategory": "Speciality",
                "description": "",
                "detailed_description": "",
                "country_code": "SK",
                "district_code": "nitra",
                "district": "Nitra",
                "location": "",
                "price_from": Decimal("20.00"),
                **overrides,
            }
        )

    def _offer_ids(self, response):
        """ID ponúk z odpovede daného endpointu."""
        raise NotImplementedError

    def _response(self, names=None, **params):
        """Zavolá skutočný endpoint; `names` sa pošlú ako JSON pole v `catalog_names`."""
        if names is not None:
            params["catalog_names"] = json.dumps(names, ensure_ascii=False)
        return self.client.get(reverse(self.url_name), params)

    def _ids(self, names=None, **params):
        """Vráti ID ponúk z úspešnej odpovede."""
        response = self._response(names, **params)
        self.assertEqual(response.status_code, 200, response.data)
        return self._offer_ids(response)

    def test_ulozeny_nazov_najde_ponuku_ktoru_samotny_text_nenajde(self):
        """Bez názvu katalógu sa „loy“ nenájde nikde, s ním sa nájde práve ponuka podkategórie."""
        self.assertEqual(self._ids(q="loy"), [])
        self.assertEqual(self._ids([STORED_LOYALTY], q="loy"), [self.loyalty.id])

    def test_nazov_katalogu_nehlada_v_popisoch_a_nepridava_nesuvisiace_ponuky(self):
        """Slová „programy“ a „a“ z názvu sa nehľadajú v popisoch ponúk."""
        ids = self._ids([STORED_LOYALTY], q="loy")
        self.assertNotIn(self.noise_words.id, ids)
        self.assertNotIn(self.noise_conjunction.id, ids)

    def test_nazov_kategorie_najde_vsetky_ponuky_kategorie(self):
        """Uložený názov kategórie vráti ponuky všetkých jej podkategórií a žiadne cudzie."""
        self.assertCountEqual(
            self._ids([STORED_CATEGORY], q="loy"), [self.loyalty.id, self.seo.id]
        )

    def test_viac_nazvov_sa_spoji_ako_alternativy(self):
        """Dva uložené názvy vrátia ponuky oboch podkategórií."""
        self.assertCountEqual(
            self._ids([STORED_LOYALTY, "SEO"], q="loy"), [self.loyalty.id, self.seo.id]
        )

    def test_nazvy_sa_porovnavaju_presne_s_ulozenym_identifikatorom(self):
        """Zobrazený názov „Vernostné programy“ nie je uložený identifikátor (R87)."""
        self.assertEqual(self._ids(["Vernostné programy"], q="loy"), [])

    def test_zhoda_cez_nazov_katalogu_ma_vyssiu_relevanciu_ako_zhoda_v_popise(self):
        """Ponuka nájdená cez názov katalógu je pred novšou ponukou nájdenou len v popise."""
        described = self._skill(
            category="Craft", subcategory="Speciality 2", description="loy v popise"
        )
        self.assertEqual(
            self._ids([STORED_LOYALTY], q="loy"), [self.loyalty.id, described.id]
        )

    def test_zhoda_cez_nazov_kategorie_ma_vyssiu_relevanciu_ako_zhoda_v_popise(self):
        """Ponuky nájdené cez názov kategórie (dva body) sú pred novšou ponukou nájdenou len v popise
        (jeden bod)."""
        described = self._skill(
            category="Craft", subcategory="Speciality 2", description="loy v popise"
        )
        ids = self._ids([STORED_CATEGORY], q="loy")
        self.assertEqual(ids[-1], described.id)
        self.assertCountEqual(ids[:-1], [self.loyalty.id, self.seo.id])

    def test_zhoda_textom_aj_nazvom_nerata_body_dvakrat(self):
        """Podkategória nájdená textom aj názvom má dva body ako pri samotnom texte: pred ňou ostáva
        ponuka so štítkom (tri body), ktorú by dvojnásobný súčet (štyri body) predbehol."""
        tagged = self._skill(
            category="Craft", subcategory="Speciality 3", tags=["loy"]
        )
        both = self._skill(category="Craft", subcategory="Loyalty programs")
        self.assertEqual(
            self._ids(["Loyalty programs"], q="loy"), [tagged.id, both.id]
        )

    def test_slovensky_text_funguje_dalej_bez_parametra(self):
        """Hľadanie podľa slovenského textu bez diakritiky ostáva rovnaké ako predtým."""
        self.assertEqual(self._ids(q="vernostne"), [self.loyalty.id])

    def test_bez_hladaneho_textu_sa_nazvy_katalogu_ignoruju(self):
        """Prázdny dopyt vráti prázdny výsledok aj s názvami katalógu (anti-scraping ostáva)."""
        self.assertEqual(self._ids([STORED_LOYALTY], q=""), [])
        self.assertEqual(self._ids([STORED_LOYALTY]), [])

    def test_neplatny_parameter_vrati_400(self):
        """Poškodený, nadmerný alebo nebezpečný parameter skončí chybou 400, nie chybou servera."""
        too_many = json.dumps([f"n{i}" for i in range(61)])
        for raw in (
            "{not json}",
            '{"a": 1}',
            "[1]",
            too_many,
            json.dumps(["x" * 121]),
            "[" * 2000 + "]" * 2000,
            json.dumps(["SEO\u0000"]),
            '["\\ud800"]',
        ):
            with self.subTest(raw=raw[:12]):
                response = self.client.get(
                    reverse(self.url_name), {"q": "loy", "catalog_names": raw}
                )
                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.data,
                    {
                        "error": "Neplatný parameter vyhľadávania.",
                        "error_code": "search_parameter_invalid",
                    },
                )

    def test_neplatny_parameter_vrati_400_aj_bez_hladaneho_textu(self):
        """Parameter sa kontroluje vždy, nielen keď sa použije."""
        response = self.client.get(reverse(self.url_name), {"catalog_names": "[1]"})
        self.assertEqual(response.status_code, 400)


class SearchViewCatalogNamesTests(_CatalogNamesPublicSearchTests, APITestCase):
    """`/auth/search/`: výsledky ponúk stránky (karta Ponuky)."""

    url_name = "accounts:search"

    def _offer_ids(self, response):
        return [item["id"] for item in response.data["results"]]

    def test_nazvy_nemenia_ostatne_filtre(self):
        """Názov katalógu nenahradí filter typu ponuky: hľadané ponuky nie sú „hľadám“."""
        self.assertEqual(self._ids([STORED_LOYALTY], q="loy", type="seeking"), [])
        self.assertEqual(
            self._ids([STORED_LOYALTY], q="loy", type="offer"), [self.loyalty.id]
        )


class GlobalSearchViewCatalogNamesTests(_CatalogNamesPublicSearchTests, APITestCase):
    """`/auth/search/global/`: náhľad ponúk a používateľov (karta Všetko, počet na karte Ľudia)."""

    url_name = "accounts:search_global"

    def _offer_ids(self, response):
        return [item["id"] for item in response.data["offers"]]

    def test_pouzivatelia_sa_nemenia_a_nazvy_sa_nehladaju_medzi_nimi(self):
        """Používateľ nájdený textom ostáva a názov katalógu nepridá žiadneho ďalšieho."""
        self._owner()
        loyal = User.objects.create_user(
            username="loyalita",
            email="loyalita@example.com",
            password=None,
            is_public=True,
        )
        bez_nazvov = self._response(q="loy")
        s_nazvami = self._response([STORED_LOYALTY, STORED_CATEGORY], q="loy")
        self.assertEqual(s_nazvami.status_code, 200)
        self.assertEqual(
            [user["id"] for user in s_nazvami.data["users"]],
            [user["id"] for user in bez_nazvov.data["users"]],
        )
        self.assertIn(loyal.id, [user["id"] for user in s_nazvami.data["users"]])
        self.assertEqual(
            s_nazvami.data["users_count"], bez_nazvov.data["users_count"]
        )

    def test_pocet_ponuk_zahrna_ponuky_najdene_cez_nazov(self):
        """`offers_count` sedí s nájdenými ponukami (karta Všetko zobrazuje súčet ľudí a ponúk)."""
        response = self._response([STORED_CATEGORY], q="loy")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["offers_count"], 2)

    def test_bez_ponuk_sa_nazvy_nepouziju(self):
        """Karta Ľudia žiada len používateľov (`include_offers=false`): ponuky ostanú prázdne."""
        response = self._response([STORED_LOYALTY], q="loy", include_offers="false")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["offers"], [])
