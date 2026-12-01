"""Viacslovné hľadanie v dashboarde: vyhovieť musia všetky slová (nález 389, rozhodnutie R95).

Dashboardové hľadanie predtým hľadalo každé slovo osobitne ako alternatívu ALEBO, takže
`loyalty prog` ukázalo okrem „Věrnostné programy“ aj nesúvisiacu ponuku „Embedded systems
programming“ (slovo „prog“ je aj v jej názve). Teraz platí A medzi slovami (slovo spolu so
synonymami je jedna skupina, v ktorej stačí jedno) pri ponukách aj pri používateľoch.
"""

import json
from contextlib import nullcontext
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import DatabaseError
from django.db.models import Q
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import OfferedSkill
from accounts.views import search_query_builders as builders
from accounts.views import search_word_groups as groups

User = get_user_model()

# Uložený identifikátor podkategórie (R87); frontend ho pošle v `catalog_names`, keď preložený
# názov „Loyalty programs“ vyhovie všetkým zadaným slovám.
STORED_LOYALTY = "Věrnostné programy"


class SkupinySlovTests(SimpleTestCase):
    """Čisté funkcie, ktoré rozdelia hľadaný text na skupiny a zložia podmienku A/ALEBO."""

    def test_slovo_tvori_skupinu_so_synonymami_a_poradie_sa_zachova(self):
        """Každé slovo je jedna skupina: slovo a jeho synonymá (kľúč malými písmenami)."""
        result = groups.group_search_words(
            ["Auto", "gitara"], {"auto": ["auto", "autoservis", "mechanik"]}
        )
        self.assertEqual(result, (("Auto", "autoservis", "mechanik"), ("gitara",)))

    def test_opakovane_slovo_a_slovo_s_inou_velkostou_pismen_je_jedna_skupina(self):
        """Opakovanie slova výsledok nemení, preto sa nehľadá dvakrát."""
        result = groups.group_search_words(["Gitara", "gitara", "GITARA", "klavir"], {})
        self.assertEqual(result, (("Gitara",), ("klavir",)))

    def test_prazdne_slova_a_prazdny_vstup_nedaju_ziadnu_skupinu(self):
        """Medzery a prázdne texty sa preskočia."""
        self.assertEqual(groups.group_search_words(["", "  ", None], {}), ())
        self.assertEqual(groups.group_search_words([], {}), ())

    def test_synonymum_sa_neopakuje_ani_ked_ma_inu_velkost_pismen(self):
        """Slovo „Auto“ a synonymum „auto“ sú jeden výraz."""
        result = groups.group_search_words(["Auto"], {"auto": ["auto", "Autá", "autá"]})
        self.assertEqual(result, (("Auto", "Autá"),))

    def test_ponukove_skupiny_pouzivaju_smart_search_synonyma(self):
        """Pre ponuky sa k slovu „auto“ pridajú synonymá zo smart search."""
        (group,) = builders.build_search_word_groups(["auto"])
        self.assertEqual(group[0], "auto")
        self.assertIn("autoservis", group)
        self.assertIn("mechanik", group)

    def test_podmienka_je_a_medzi_skupinami_a_alebo_v_skupine(self):
        """Dve skupiny sa spoja cez A, výrazy v skupine cez ALEBO; bez skupín je `Q()` prázdne."""
        q = groups.all_groups_q([("a", "b"), ("c",)], lambda term: Q(name=term))
        self.assertEqual(
            str(q), "(AND: (OR: ('name', 'a'), ('name', 'b')), ('name', 'c'))"
        )
        self.assertFalse(groups.all_groups_q([], lambda term: Q(name=term)))

    def test_hladanie_pouzivatelov_nema_bez_slov_ziadnu_podmienku(self):
        """Bez slov aj bez výrazov miesta sa používatelia nefiltrujú."""
        self.assertFalse(groups.build_user_search_query([], []))
        self.assertFalse(groups.build_user_search_query([" "], [""]))


class DashboardAllWordsSearchTests(APITestCase):
    """Skutočný endpoint `/auth/dashboard/search/` s projekciou aj so záložným dopytom."""

    def setUp(self):
        """Vytvorí hľadajúceho a ponuky, v ktorých sú slová rozložené do rôznych polí."""
        cache.clear()
        self.sequence = 0
        self.viewer = self._owner(username="hladajuci")
        self.client.force_authenticate(user=self.viewer)
        self.url = reverse("accounts:dashboard_search")

        self.loyalty = self._skill(
            category="Marketing a obchod",
            subcategory=STORED_LOYALTY,
            description="Zákaznícke karty a body",
        )
        self.embedded = self._skill(
            category="IT a technológie",
            subcategory="Embedded systems programming",
            description="Firmvér pre mikrokontroléry",
        )
        self.gitara_zilina = self._skill(
            category="Hudba",
            subcategory="Gitara",
            description="Individuálne hodiny",
            district="Žilina",
            district_code="zilina",
        )
        self.gitara_nitra = self._skill(
            category="Hudba",
            subcategory="Gitara",
            description="Skupinové hodiny",
            district="Nitra",
            district_code="nitra",
        )
        self.klavir_zilina = self._skill(
            category="Hudba",
            subcategory="Klavír",
            description="Individuálne hodiny",
            district="Žilina",
            district_code="zilina",
        )
        self.auto_so_servisom = self._skill(
            category="Vozidlá",
            subcategory="Mechanik",
            description="Údržba a výmena oleja",
        )
        self.auto_bez_servisu = self._skill(
            category="Vozidlá",
            subcategory="Mechanik",
            description="Brzdy a pneumatiky",
        )

    def _owner(self, **overrides):
        """Vytvorí verejného používateľa; bez zadania mena nemá meno, ktoré by hľadanie našlo."""
        self.sequence += 1
        return User.objects.create_user(
            **{
                "username": f"vlastnik_{self.sequence}",
                "email": f"vlastnik-{self.sequence}@example.com",
                "password": None,
                "is_public": True,
                **overrides,
            }
        )

    def _skill(self, **overrides):
        """Vytvorí jednu ponuku s predvolenými poľami, ktoré v hľadaní nezavadzajú."""
        return OfferedSkill.objects.create(
            **{
                "user": self._owner(),
                "category": "Remeslo",
                "subcategory": "Špeciálne",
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
        """Zavolá endpoint, voliteľne cez záložný dopyt bez projekcie."""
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

    def test_nesuvisiaca_ponuka_so_spolocnym_zaciatkom_slova_sa_neukaze(self):
        """Pôvodná chyba: `loyalty prog` s názvom katalógu nájde len „Věrnostné programy“, lebo
        slovo „loyalty“ nevyhovie ponuke „Embedded systems programming“."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="loyalty prog", names=[STORED_LOYALTY], legacy=legacy),
                    [self.loyalty.id],
                )

    def test_poradie_slov_nehra_rolu(self):
        """`prog loyalty` vráti to isté ako `loyalty prog`."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="prog loyalty", names=[STORED_LOYALTY], legacy=legacy),
                    [self.loyalty.id],
                )

    def test_jedno_slovo_vrati_ponuky_ako_doteraz(self):
        """Pri jednom slove sa nič nemení: „prog“ nájde obe ponuky s týmto slovom v názve."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertCountEqual(
                    self._ids(q="prog", legacy=legacy),
                    [self.loyalty.id, self.embedded.id],
                )

    def test_slovo_ktore_nikde_nie_je_zuzi_vysledok_na_nic(self):
        """`loyalty xyz` aj `prog xyz` nevrátia nič: vyhovieť musí aj slovo bez zhody."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(self._ids(q="loyalty xyz", legacy=legacy), [])
                self.assertEqual(self._ids(q="prog xyz", legacy=legacy), [])

    def test_bez_nazvu_katalogu_slovo_len_v_preklade_nenajde_nic(self):
        """Bez `catalog_names` je „loyalty“ len v preloženom názve, v uložených dátach nie je."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(self._ids(q="loyalty prog", legacy=legacy), [])

    def test_slova_v_roznych_poliach_sa_spoja_cez_a_bez_ohladu_na_diakritiku(self):
        """Podkategória a okres: „gitara zilina“ nájde len žilinskú gitaru."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="gitara zilina", legacy=legacy),
                    [self.gitara_zilina.id],
                )
                self.assertEqual(
                    self._ids(q="Žilina Gitara", legacy=legacy),
                    [self.gitara_zilina.id],
                )
                self.assertEqual(
                    self._ids(q="gitara nitra", legacy=legacy),
                    [self.gitara_nitra.id],
                )

    def test_kategoria_a_popis_sa_spoja_cez_a(self):
        """Kategória a popis: „hudba individualne“ vráti obe žilinské ponuky, nie skupinovú."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertCountEqual(
                    self._ids(q="hudba individualne", legacy=legacy),
                    [self.gitara_zilina.id, self.klavir_zilina.id],
                )

    def test_synonymum_slova_vyhovie_za_cele_slovo(self):
        """„auto“ vyhovie ponuke „Mechanik“ cez synonymum a „oprava“ cez synonymum „údržba“;
        ponuka bez synonyma druhého slova sa nenájde."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertCountEqual(
                    self._ids(q="auto", legacy=legacy),
                    [self.auto_so_servisom.id, self.auto_bez_servisu.id],
                )
                self.assertEqual(
                    self._ids(q="auto oprava", legacy=legacy),
                    [self.auto_so_servisom.id],
                )

    def test_opakovane_slovo_vysledok_nemeni(self):
        """Opakované slovo a slovo s inou veľkosťou písmen nezúži ani nerozšíri výsledok."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                expected = [self.gitara_zilina.id, self.gitara_nitra.id]
                self.assertCountEqual(self._ids(q="gitara", legacy=legacy), expected)
                self.assertCountEqual(
                    self._ids(q="gitara Gitara GITARA", legacy=legacy), expected
                )

    def test_ciarka_oddeluje_slova_rovnako_ako_medzera(self):
        """Čiarky sa pri hľadaní berú ako medzery, takže „gitara,zilina“ je dve slová."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(q="gitara,zilina", legacy=legacy),
                    [self.gitara_zilina.id],
                )

    def test_miesto_z_parametrov_ostava_alternativou_ako_doteraz(self):
        """R95 sa týka slov z `q`: parameter `district` sa k nim stále pridáva ako alternatíva
        ALEBO (frontend ho neposiela), takže „klavir“ s okresom Trnava vráti aj ponuku z Trnavy.
        """
        trnava = self._skill(
            category="Remeslo",
            subcategory="Kováčstvo",
            district="Trnava",
            district_code="trnava",
        )
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertCountEqual(
                    self._ids(q="klavir", district="Trnava", legacy=legacy),
                    [self.klavir_zilina.id, trnava.id],
                )

    def test_viacslovny_vyraz_s_nazvom_katalogu_a_dalsim_slovom(self):
        """Názov katalógu platí za zhodu celého výrazu: `loyalty programs` vráti len podkategóriu
        aj vtedy, keď slovo „loyalty“ nie je v žiadnej ponuke."""
        for legacy in (False, True):
            with self.subTest(legacy=legacy):
                self.assertEqual(
                    self._ids(
                        q="loyalty programs", names=[STORED_LOYALTY], legacy=legacy
                    ),
                    [self.loyalty.id],
                )


class DashboardAllWordsUsersTests(APITestCase):
    """Hľadanie používateľov: každé slovo musí vyhovieť menu, priezvisku, prezývke alebo miestu."""

    def setUp(self):
        """Vytvorí hľadajúceho a troch používateľov so spoločným krstným menom a priezviskom."""
        cache.clear()
        self.viewer = self._user("hladajuci", "", "", "")
        self.client.force_authenticate(user=self.viewer)
        self.url = reverse("accounts:dashboard_search")
        self.jan_novak = self._user("jn", "Ján", "Novák", "Bratislava")
        self.jan_kovac = self._user("jk", "Ján", "Kováč", "Žilina")
        self.peter_novak = self._user("pn", "Peter", "Novák", "Nitra")

    def _user(self, username, first_name, last_name, location):
        """Vytvorí verejného používateľa s daným menom a mestom."""
        return User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password=None,
            is_public=True,
            first_name=first_name,
            last_name=last_name,
            location=location,
        )

    def _user_ids(self, **params):
        """Vráti ID používateľov z odpovede."""
        response = self.client.get(self.url, params)
        self.assertEqual(response.status_code, 200, response.data)
        return [item["id"] for item in response.data["users"]]

    def test_meno_a_priezvisko_nenajdu_kazdeho_z_mien_osobitne(self):
        """„Ján Novák“ nájde len Jána Nováka, nie každého Jána a každého Nováka."""
        self.assertEqual(self._user_ids(q="Jan Novak"), [self.jan_novak.id])
        self.assertEqual(self._user_ids(q="Novák Ján"), [self.jan_novak.id])

    def test_meno_a_mesto_sa_spoja_cez_a(self):
        """Meno a mesto: „Jan Zilina“ nájde Jána Kováča, nie Jána Nováka z Bratislavy."""
        self.assertEqual(self._user_ids(q="Jan Zilina"), [self.jan_kovac.id])
        self.assertEqual(self._user_ids(q="Jan Bratislava"), [self.jan_novak.id])

    def test_jedno_slovo_vrati_pouzivatelov_ako_doteraz(self):
        """Jedno slovo sa nemení: „Jan“ nájde oboch Jánov a „Novak“ oboch Novákovcov."""
        self.assertCountEqual(
            self._user_ids(q="Jan"), [self.jan_novak.id, self.jan_kovac.id]
        )
        self.assertCountEqual(
            self._user_ids(q="Novak"), [self.jan_novak.id, self.peter_novak.id]
        )

    def test_slovo_bez_zhody_zuzi_vysledok_na_nic(self):
        """Ak jedno zo slov nevyhovie nikomu, výsledok je prázdny."""
        self.assertEqual(self._user_ids(q="Jan Xyz"), [])
        self.assertEqual(self._user_ids(q="Xyz Novak"), [])

    def test_opakovane_slovo_vysledok_nemeni(self):
        """Opakovanie slova pri hľadaní používateľov nič nemení."""
        expected = [self.jan_novak.id, self.jan_kovac.id]
        self.assertCountEqual(self._user_ids(q="jan"), expected)
        self.assertCountEqual(self._user_ids(q="jan JAN Ján"), expected)
