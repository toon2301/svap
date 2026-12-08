"""Hľadanie podľa preloženého názvu kategórie a podkategórie (nález 386, R90).

Frontend previedol preložený názov z jazyka rozhrania na uložený názov z katalógu a posiela ho
v parametri `catalog_names`. Server ho porovná presne a len s poľami `category` a `subcategory`;
nesmie ho rozdeliť na slová ani hľadať v popisoch ponúk, inak by spojka „a“ alebo slovo
„programy“ priniesli nesúvisiace výsledky.
"""

import json
from contextlib import nullcontext
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import DatabaseError
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import OfferedSkill
from accounts.views import search_query_builders as builders

User = get_user_model()

# Uložený identifikátor podkategórie (R87): líši sa od zobrazeného názvu „Vernostné programy“.
STORED_LOYALTY = "Věrnostné programy"
STORED_CATEGORY = "Marketing a obchod"


class ParseCatalogSearchNamesTests(SimpleTestCase):
    """Parameter `catalog_names` sa číta prísne, aby nerozšíril dopyt mimo katalógu."""

    def test_chybajuci_a_prazdny_vstup_da_prazdnu_n_ticu(self):
        """Bez parametra, s prázdnym textom aj s prázdnym poľom nie je čo hľadať."""
        for raw in (None, "", "   ", "[]"):
            with self.subTest(raw=raw):
                self.assertEqual(builders.parse_catalog_search_names(raw), ())

    def test_nazvy_su_jedinecne_orezane_a_v_povodnom_poradi(self):
        """Opakovaný názov, medzery okolo názvu a prázdny názov sa upravia."""
        raw = json.dumps(["B", " A ", "B", "", "  "])
        self.assertEqual(builders.parse_catalog_search_names(raw), ("B", "A"))

    def test_diakritika_sa_zachova_presne(self):
        """Uložený identifikátor s diakritikou sa nesmie zmeniť."""
        raw = json.dumps([STORED_LOYALTY], ensure_ascii=False)
        self.assertEqual(builders.parse_catalog_search_names(raw), (STORED_LOYALTY,))

    def test_neplatny_vstup_vyvola_chybu(self):
        """Nie je pole, nie je JSON, položka nie je text alebo je hodnota príliš veľká."""
        too_many = json.dumps([f"n{i}" for i in range(61)])
        too_long_name = json.dumps(["x" * 121])
        too_long_param = json.dumps(["x" * 100] * 200)
        for raw in (
            "{not json}",
            '{"a": 1}',
            '"text"',
            "[1, 2]",
            '[["vnorene"]]',
            "[null]",
            too_many,
            too_long_name,
            too_long_param,
        ):
            with self.subTest(raw=raw[:30]):
                with self.assertRaises(ValueError):
                    builders.parse_catalog_search_names(raw)

    def test_hlboko_vnorene_pole_je_neplatny_vstup_a_nie_neosetrena_vynimka(self):
        """2000 vnorených polí má len 4001 znakov a prejde kontrolou dĺžky, no dekodér JSON pri nich
        skončí výnimkou `RecursionError`, ktorá nie je `ValueError` (view by vrátil chybu servera)."""
        raw = "[" * 2000 + "]" * 2000
        self.assertLess(len(raw), builders.MAX_CATALOG_SEARCH_PARAM_LENGTH)
        with self.assertRaises(ValueError):
            builders.parse_catalog_search_names(raw)

    def test_nazov_so_znakom_nul_alebo_osamotenym_surrogatom_je_neplatny_vstup(self):
        """Znak NUL aj osamotený surrogát (JSON `\\ud800`) by databázový ovládač odmietol až pri dopyte
        (chyba servera namiesto 400)."""
        for raw in (
            json.dumps(["SEO\u0000"]),
            json.dumps(["\u0000"]),
            json.dumps(["a\u0000b", "SEO"]),
            '["\\ud800"]',
            '["SEO", "x\\udfffy"]',
        ):
            with self.subTest(raw=raw):
                with self.assertRaises(ValueError):
                    builders.parse_catalog_search_names(raw)

    def test_platny_par_surrogatov_je_jeden_znak_mimo_zakladnej_roviny(self):
        """Dvojica `\\ud83d\\ude00` je platný znak (emoji), takže sa prijme a zachová."""
        self.assertEqual(
            builders.parse_catalog_search_names('["Kaviaren \\ud83d\\ude00"]'),
            ("Kaviaren \U0001f600",),
        )

    def test_hranice_su_este_platne(self):
        """Presne 60 názvov a názov s 120 znakmi sa ešte prijmú."""
        names = [f"n{i}" for i in range(60)]
        self.assertEqual(
            builders.parse_catalog_search_names(json.dumps(names)), tuple(names)
        )
        long_name = "x" * 120
        self.assertEqual(
            builders.parse_catalog_search_names(json.dumps([long_name])),
            (long_name,),
        )


class DashboardCatalogNamesSearchTests(APITestCase):
    """Uložené názvy katalógu pridajú len zhodu kategórie a podkategórie."""

    def setUp(self):
        """Vytvorí prihláseného hľadajúceho a ponuky, v ktorých text „loy“ nikde nie je."""
        cache.clear()
        self.sequence = 0
        self.viewer = self._owner()
        self.client.force_authenticate(user=self.viewer)
        self.url = reverse("accounts:dashboard_search")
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
            username=f"catalog_owner_{self.sequence}",
            email=f"catalog-owner-{self.sequence}@example.com",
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

    def _response(self, *, legacy=False, **params):
        """Zavolá skutočný endpoint, voliteľne cez záložný dopyt bez projekcie."""
        fallback = (
            patch(
                "accounts.views.dashboard_views.search._build_projection_skills_page_qs",
                side_effect=DatabaseError("test projection unavailable"),
            )
            if legacy
            else nullcontext()
        )
        with (
            fallback,
            self.assertLogs("swaply", level="WARNING") if legacy else nullcontext(),
        ):
            return self.client.get(self.url, params)

    def _ids(self, *, legacy=False, names=None, **params):
        """Vráti ID ponúk z odpovede; `names` sa pošlú ako JSON pole v `catalog_names`."""
        if names is not None:
            params["catalog_names"] = json.dumps(names, ensure_ascii=False)
        response = self._response(legacy=legacy, **params)
        self.assertEqual(response.status_code, 200, response.data)
        return [item["id"] for item in response.data["skills"]]

    def test_ulozeny_nazov_najde_ponuku_ktoru_samotny_text_nenajde(self):
        """Bez názvu katalógu sa „loy“ nenájde nikde, s ním sa nájde práve ponuka podkategórie."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(self._ids(q="loy", legacy=legacy), [])
                self.assertEqual(
                    self._ids(q="loy", names=[STORED_LOYALTY], legacy=legacy),
                    [self.loyalty.id],
                )

    def test_nazov_katalogu_nehlada_v_popisoch_a_nepridava_nesuvisiace_ponuky(self):
        """Slová „programy“ a „a“ z názvu sa nehľadajú v popisoch ponúk."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                ids = self._ids(q="loy", names=[STORED_LOYALTY], legacy=legacy)
                self.assertNotIn(self.noise_words.id, ids)
                self.assertNotIn(self.noise_conjunction.id, ids)

    def test_pripojenie_slov_k_hladanemu_textu_uz_nevrati_nesuvisiace_ponuky(self):
        """Od R95 (nález 389) musia vyhovieť všetky slová z `q`.

        „loy“ nie je v žiadnej ponuke, takže pripojené slová (aj spojka „a“) nič
        nepridajú; ponuku podkategórie nájde len názov katalógu.
        """
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="loy Věrnostné programy a", legacy=legacy), []
                )
                self.assertEqual(
                    self._ids(q="Věrnostné programy a", legacy=legacy),
                    [self.loyalty.id],
                )

    def test_nazov_kategorie_najde_vsetky_ponuky_kategorie(self):
        """Uložený názov kategórie vráti ponuky všetkých jej podkategórií a žiadne cudzie."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertCountEqual(
                    self._ids(q="loy", names=[STORED_CATEGORY], legacy=legacy),
                    [self.loyalty.id, self.seo.id],
                )

    def test_viac_nazvov_sa_spoji_ako_alternativy(self):
        """Dva uložené názvy vrátia ponuky oboch podkategórií."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertCountEqual(
                    self._ids(q="loy", names=[STORED_LOYALTY, "SEO"], legacy=legacy),
                    [self.loyalty.id, self.seo.id],
                )

    def test_nazvy_sa_porovnavaju_presne_s_ulozenym_identifikatorom(self):
        """Zobrazený názov „Vernostné programy“ nie je uložený identifikátor (R87)."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="loy", names=["Vernostné programy"], legacy=legacy),
                    [],
                )

    def test_zhoda_cez_nazov_katalogu_ma_vyssiu_relevanciu_ako_zhoda_v_strukture(
        self,
    ):
        """Ponuka nájdená cez názov katalógu je pred novšou ponukou nájdenou len v štítku."""
        tagged = self._skill(category="Craft", subcategory="Speciality 2", tags=["loy"])
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                ids = self._ids(q="loy", names=[STORED_LOYALTY], legacy=legacy)
                self.assertEqual(ids, [self.loyalty.id, tagged.id])

    def test_slovensky_text_funguje_dalej_bez_parametra(self):
        """Hľadanie podľa slovenského textu bez diakritiky ostáva rovnaké ako predtým."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="vernostne", legacy=legacy), [self.loyalty.id]
                )

    def test_bez_hladaneho_textu_sa_nazvy_katalogu_ignoruju(self):
        """Prázdny dopyt vráti prázdny výsledok aj s názvami katalógu."""
        response = self._response(q="", catalog_names=json.dumps([STORED_LOYALTY]))
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["skills"], [])

    def test_neplatny_parameter_vrati_400(self):
        """Poškodený alebo nadmerný parameter nezmení výsledok potichu, ale skončí chybou."""
        too_many = json.dumps([f"n{i}" for i in range(61)])
        for raw in ("{not json}", '{"a": 1}', "[1]", too_many, json.dumps(["x" * 121])):
            with self.subTest(raw=raw[:30]):
                response = self._response(q="loy", catalog_names=raw)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.data,
                    {
                        "error": "Neplatný parameter vyhľadávania.",
                        "error_code": "search_parameter_invalid",
                    },
                )

    def test_hlboko_vnorene_pole_znak_nul_a_surrogat_vratia_400_a_nie_chybu_servera(self):
        """Hlboko vnorený JSON, názov so znakom NUL aj s osamoteným surrogátom sú neplatný parameter
        (druhé kolo Rabbitu, PR #351)."""
        for raw in ("[" * 2000 + "]" * 2000, json.dumps(["SEO\u0000"]), '["\\ud800"]'):
            with self.subTest(raw=raw[:12]):
                response = self._response(q="loy", catalog_names=raw)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(
                    response.data,
                    {
                        "error": "Neplatný parameter vyhľadávania.",
                        "error_code": "search_parameter_invalid",
                    },
                )

    def test_nazvy_zuzia_dopyt_aj_ked_text_nema_ziadne_slova(self):
        """`q` zložené len z čiarok nedá žiadne hľadané slová, no názvy katalógu musia dopyt aj tak
        zúžiť; inak by sa vrátili všetky viditeľné ponuky (druhé kolo Rabbitu, PR #351)."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q=",,,", names=[STORED_LOYALTY], legacy=legacy),
                    [self.loyalty.id],
                )
