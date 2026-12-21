"""Hľadanie firmy po premenovaní: meno sa berie podľa typu účtu (nálezy 440 a 441).

Rozhranie pri premenovaní firmy pošle len `company_name`; `first_name` firmy preto ostane pôvodný názov.
Dashboardové hľadanie porovnávalo len `first_name` a `last_name`, takže premenovanú firmu nenašlo podľa
nového názvu a našlo ju podľa starého. Globálne hľadanie porovnávalo aj `company_name`, ale zároveň čítalo
zastaraný `first_name`, takže firmu našlo podľa nového aj podľa starého názvu. Teraz oba koncové body používajú
jeden spoločný predikát (`user_name_term_q`): firma s názvom sa hľadá podľa `company_name`, osoba podľa mena a
priezviska, mesto a okres sa nemenia.

Testy premenúvajú účty skutočným `PATCH` profilu s kľúčmi, aké posiela rozhranie, nie priamym zápisom do modelu.
"""

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import UserType

User = get_user_model()


def _vytvor_pouzivatela(username, **polia):
    """Vytvorí verejného a overeného používateľa so syntetickými údajmi."""
    return User.objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password=None,
        is_public=True,
        is_verified=True,
        **polia,
    )


class HladanieFirmyZakladTests(APITestCase):
    """Spoločný základ: hľadajúci používateľ, firma vytvorená ako pri registrácii a pomocné volania."""

    def setUp(self):
        """Vytvorí hľadajúceho a firmu tak, ako ju zakladá registrácia (`first_name` sa rovná názvu firmy)."""
        cache.clear()
        self.hladajuci = _vytvor_pouzivatela(
            "hladajuci",
            first_name="Hladač",
            last_name="Iný",
            user_type=UserType.INDIVIDUAL,
        )
        self.firma = _vytvor_pouzivatela(
            "registrovanafirma",
            first_name="Starýnázov",
            last_name="",
            company_name="Starýnázov",
            user_type=UserType.COMPANY,
        )

    def _premenuj_firmu(self, novy_nazov):
        """Premenuje firmu skutočným PATCH profilu s kľúčmi, aké posiela rozhranie (bez `first_name`)."""
        self.client.force_authenticate(user=self.firma)
        response = self.client.patch(
            reverse("accounts:update_profile"),
            {"user_type": "company", "company_name": novy_nazov, "is_public": True},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.firma.refresh_from_db()

    def _nastenka_ids(self, q):
        """ID používateľov z dashboardového hľadania pre prihláseného hľadajúceho."""
        self.client.force_authenticate(user=self.hladajuci)
        response = self.client.get(reverse("accounts:dashboard_search"), {"q": q})
        self.assertEqual(response.status_code, 200, response.data)
        return [item["id"] for item in response.data["users"]]

    def _globalne_ids(self, q):
        """ID používateľov z globálneho hľadania (stránka `/search`) pre prihláseného hľadajúceho."""
        self.client.force_authenticate(user=self.hladajuci)
        response = self.client.get(
            reverse("accounts:search_global"), {"q": q, "include_offers": "false"}
        )
        self.assertEqual(response.status_code, 200, response.data)
        return [item["id"] for item in response.data["users"]]


class NastenkaHladaFirmuPodlaNazvuTests(HladanieFirmyZakladTests):
    """Dashboardové hľadanie (panel „Vyhľadávanie“ v bočnom menu): firma podľa `company_name`."""

    def test_premenovana_firma_sa_najde_podla_noveho_nazvu_a_nie_podla_stareho(self):
        """Po premenovaní sa firma nájde podľa nového názvu a podľa starého už nie (nález 441)."""
        self._premenuj_firmu("Novýnázov")
        self.assertEqual(
            self.firma.first_name, "Starýnázov", "rozhranie `first_name` firmy nemení"
        )
        self.assertIn(self.firma.id, self._nastenka_ids("Novýnázov"))
        self.assertNotIn(self.firma.id, self._nastenka_ids("Starýnázov"))

    def test_firma_sa_najde_bez_diakritiky_a_podla_casti_nazvu(self):
        """Veľkosť písmen ani diakritika nehrajú rolu a stačí časť názvu."""
        self._premenuj_firmu("Novýnázov")
        self.assertIn(self.firma.id, self._nastenka_ids("novynazov"))
        self.assertIn(self.firma.id, self._nastenka_ids("NOVÝ"))

    def test_viacslovny_nazov_firmy_sa_hlada_cez_a(self):
        """Viacslovný názov firmy: musia vyhovieť všetky slová, poradie nehrá rolu."""
        self._premenuj_firmu("Alfa Servis")
        self.assertIn(self.firma.id, self._nastenka_ids("Servis Alfa"))
        self.assertNotIn(self.firma.id, self._nastenka_ids("Alfa Neexistuje"))

    def test_osoba_sa_hlada_podla_mena_a_priezviska_ako_doteraz(self):
        """Osoba sa hľadá podľa mena a priezviska; jej prípadný zvyškový `company_name` sa nepoužije."""
        osoba = _vytvor_pouzivatela(
            "osobanovak",
            first_name="Ján",
            last_name="Novák",
            company_name="Zvyšokfirmy",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertIn(osoba.id, self._nastenka_ids("Jan"))
        self.assertIn(osoba.id, self._nastenka_ids("Novak"))
        self.assertNotIn(osoba.id, self._nastenka_ids("Zvyšokfirmy"))

    def test_starsia_firma_bez_nazvu_sa_hlada_podla_mena_ako_doteraz(self):
        """Staršia firma bez `company_name` sa hľadá podľa mena a priezviska, nezmizne z hľadania."""
        stara = _vytvor_pouzivatela(
            "starafirma",
            first_name="Dávnaživnosť",
            last_name="",
            company_name="",
            user_type=UserType.COMPANY,
        )
        self.assertIn(stara.id, self._nastenka_ids("Davnazivnost"))

    def test_osoba_prepnuta_na_firmu_a_premenovana_sa_nenajde_podla_stareho_mena(self):
        """Osoba prepnutá na firmu dostane názov z mena; po premenovaní platí len nový názov."""
        osoba = _vytvor_pouzivatela(
            "prepnuta",
            first_name="Peter",
            last_name="Svoboda",
            user_type=UserType.INDIVIDUAL,
        )
        self.client.force_authenticate(user=osoba)
        prepnutie = self.client.patch(
            reverse("accounts:update_profile"), {"user_type": "company"}, format="json"
        )
        self.assertEqual(prepnutie.status_code, 200, prepnutie.data)
        self.assertIn(osoba.id, self._nastenka_ids("Svoboda"))

        self.client.force_authenticate(user=osoba)
        premenovanie = self.client.patch(
            reverse("accounts:update_profile"),
            {"user_type": "company", "company_name": "Zelenýservis", "is_public": True},
            format="json",
        )
        self.assertEqual(premenovanie.status_code, 200, premenovanie.data)
        self.assertIn(osoba.id, self._nastenka_ids("Zelenyservis"))
        self.assertNotIn(osoba.id, self._nastenka_ids("Peter"))
        self.assertNotIn(osoba.id, self._nastenka_ids("Svoboda"))

    def test_mesto_firmy_sa_hlada_ako_doteraz(self):
        """Mesto a okres firmy sa nemenia: firma sa nájde podľa mesta aj po premenovaní."""
        self.firma.location = "Žilina"
        self.firma.save(update_fields=["location"])
        self._premenuj_firmu("Novýnázov")
        self.assertIn(self.firma.id, self._nastenka_ids("Zilina"))


class NastenkaRelevanciaFirmyTests(HladanieFirmyZakladTests):
    """Poradie v Nástenke: názov firmy váži ako meno osoby a zastaraný `first_name` firmy sa nepočíta."""

    def test_zhoda_v_nazve_firmy_predbehne_zhodu_v_meste(self):
        """Názov firmy (relevancia 2) je pred mestom (1), aj keď záznam s mestom je novší (nález 441)."""
        self._premenuj_firmu("Alfa Servis")
        mesto = _vytvor_pouzivatela(
            "mestoalfa",
            first_name="Karol",
            last_name="Biely",
            location="Alfaville",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertEqual(self._nastenka_ids("Alfa"), [self.firma.id, mesto.id])

    def test_nazov_firmy_s_diakritikou_ma_plnu_relevanciu_aj_bez_diakritiky(self):
        """Firma „Žltý servis“ nájdená podľa „Zlty“ má relevanciu názvu (2), nie 0, takže je pred mestom (1).

        Filter hľadá bez ohľadu na diakritiku, preto ju musí hodnotiť rovnako aj relevancia (kontrola PR #375).
        """
        self._premenuj_firmu("Žltý servis")
        mesto = _vytvor_pouzivatela(
            "mestozlty",
            first_name="Karol",
            last_name="Biely",
            location="Zltyhrad",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertEqual(self._nastenka_ids("Zlty"), [self.firma.id, mesto.id])

    def test_zastaraly_first_name_firmy_nezvysuje_poradie(self):
        """Firma nájdená len podľa mesta nemá lepšie poradie kvôli zastaranému `first_name`."""
        firma = _vytvor_pouzivatela(
            "firmamesto",
            first_name="Alfazastarala",
            last_name="",
            company_name="Betaservis",
            location="Alfaville",
            user_type=UserType.COMPANY,
        )
        osoba = _vytvor_pouzivatela(
            "osobamesto",
            first_name="Karol",
            last_name="Biely",
            location="Alfaville",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertEqual(self._nastenka_ids("Alfa"), [osoba.id, firma.id])

    def test_relevancia_osoby_sa_nemeni(self):
        """Osoba so zhodou v mene (2) je stále pred osobou so zhodou len v meste (1)."""
        v_meste = _vytvor_pouzivatela(
            "vmeste", first_name="Karol", last_name="Biely", location="Alfaville"
        )
        v_mene = _vytvor_pouzivatela("vmene", first_name="Alfonz", last_name="Čierny")
        self.assertEqual(self._nastenka_ids("Alf"), [v_mene.id, v_meste.id])

    def test_meno_osoby_s_diakritikou_ma_plnu_relevanciu_aj_bez_diakritiky(self):
        """Osoba „Žofia Biela“ nájdená podľa „Zofia“ má relevanciu mena (2), nie 0, takže je pred mestom (1).

        Pred opravou relevancia mena porovnávala `first_name`/`last_name` citlivo na diakritiku, hoci filter
        bol bez ohľadu na ňu – osoba dostala relevanciu 0 a predbehol ju zápis so zhodou len v meste (nález 449).
        """
        osoba = _vytvor_pouzivatela(
            "zofiaosoba",
            first_name="Žofia",
            last_name="Biela",
            user_type=UserType.INDIVIDUAL,
        )
        mesto = _vytvor_pouzivatela(
            "mestozofia",
            first_name="Karol",
            last_name="Biely",
            location="Zofiaville",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertEqual(self._nastenka_ids("Zofia"), [osoba.id, mesto.id])

    def test_mesto_s_diakritikou_ma_relevanciu_1_nie_0_v_poradi(self):
        """Mesto „Žiar nad Hronom“ nájdené podľa „Ziar“ má relevanciu mesta (1), nie 0 (nález 449).

        Samotná prítomnosť vo výsledkoch by opravu nedokázala: filter je bez ohľadu na diakritiku
        už sám osebe (nezávisle od relevancie), takže by test prešiel aj pred opravou. Preto porovnáva
        poradie s druhým účtom rovnakej relevancie 1 (zhoda len v meste „Ziar“ bez diakritiky): pri
        správnej relevancii je pred ním novší účet so „Žiar nad Hronom“; pri chybnej (relevancia 0
        pre diakritiku) by ho predbehol účet „Ziar“ (kontrola CodeRabbit, PR #376).
        """
        mesto_bez_diakritiky = _vytvor_pouzivatela(
            "mestoziar",
            first_name="Karol",
            last_name="Biely",
            location="Ziar",
            user_type=UserType.INDIVIDUAL,
        )
        osoba = _vytvor_pouzivatela(
            "ziarosoba",
            first_name="Jozef",
            last_name="Malý",
            location="Žiar nad Hronom",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertEqual(
            self._nastenka_ids("Ziar"), [osoba.id, mesto_bez_diakritiky.id]
        )


class GlobalneHladaFirmuPodlaNazvuTests(HladanieFirmyZakladTests):
    """Globálne hľadanie (stránka `/search`): firma podľa `company_name`, starý názov ju už nenájde."""

    def test_premenovana_firma_sa_najde_podla_noveho_nazvu_a_nie_podla_stareho(self):
        """Pred opravou globálne hľadanie firmu našlo aj podľa starého názvu z `first_name` (nález 440)."""
        self._premenuj_firmu("Novýnázov")
        self.assertEqual(
            self.firma.first_name, "Starýnázov", "rozhranie `first_name` firmy nemení"
        )
        self.assertIn(self.firma.id, self._globalne_ids("Novýnázov"))
        self.assertNotIn(self.firma.id, self._globalne_ids("Starýnázov"))

    def test_firma_sa_najde_bez_diakritiky_a_podla_casti_nazvu(self):
        """Veľkosť písmen ani diakritika nehrajú rolu a stačí časť názvu."""
        self._premenuj_firmu("Novýnázov")
        self.assertIn(self.firma.id, self._globalne_ids("novynazov"))
        self.assertIn(self.firma.id, self._globalne_ids("NOVÝ"))

    def test_osoba_sa_hlada_podla_mena_a_priezviska_ako_doteraz(self):
        """Osoba sa hľadá podľa mena a priezviska; jej prípadný zvyškový `company_name` sa nepoužije."""
        osoba = _vytvor_pouzivatela(
            "osobanovak",
            first_name="Ján",
            last_name="Novák",
            company_name="Zvyšokfirmy",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertIn(osoba.id, self._globalne_ids("Jan"))
        self.assertIn(osoba.id, self._globalne_ids("Novak"))
        self.assertNotIn(osoba.id, self._globalne_ids("Zvyšokfirmy"))

    def test_starsia_firma_bez_nazvu_sa_hlada_podla_mena_ako_doteraz(self):
        """Staršia firma bez `company_name` sa hľadá podľa mena a priezviska, nezmizne z hľadania."""
        stara = _vytvor_pouzivatela(
            "starafirma",
            first_name="Dávnaživnosť",
            last_name="",
            company_name="",
            user_type=UserType.COMPANY,
        )
        self.assertIn(stara.id, self._globalne_ids("Davnazivnost"))

    def test_slug_a_mesto_sa_hladaju_ako_doteraz(self):
        """Zhoda podľa `slug` a podľa mesta ostáva, aj keď sa nezhoduje názov firmy."""
        self._premenuj_firmu("Novýnázov")
        User.objects.filter(pk=self.firma.pk).update(
            slug="osobitny-slug", location="Žilina"
        )
        self.assertIn(self.firma.id, self._globalne_ids("osobitny"))
        self.assertIn(self.firma.id, self._globalne_ids("Zilina"))

    def test_nazov_firmy_ma_vyssiu_relevanciu_ako_meno_osoby(self):
        """Zhoda v názve firmy (3) je pred menom osoby (2), aj keď záznam osoby je novší.

        `slug` sa odvodzuje z mena a pri zhode má tiež váhu 3, preto sa obom nastaví slug bez zhody.
        """
        self._premenuj_firmu("Alfa Servis")
        osoba = _vytvor_pouzivatela(
            "alfonz",
            first_name="Alfonz",
            last_name="Čierny",
            user_type=UserType.INDIVIDUAL,
        )
        User.objects.filter(pk=self.firma.pk).update(slug="firma-bez-zhody")
        User.objects.filter(pk=osoba.pk).update(slug="osoba-bez-zhody")
        self.assertEqual(self._globalne_ids("Alf"), [self.firma.id, osoba.id])

    def test_zastaraly_first_name_firmy_nezvysuje_poradie(self):
        """Firma nájdená len podľa mesta nemá lepšie poradie kvôli zastaranému `first_name`."""
        firma = _vytvor_pouzivatela(
            "firmamesto",
            first_name="Alfazastarala",
            last_name="",
            company_name="Betaservis",
            location="Alfaville",
            user_type=UserType.COMPANY,
        )
        osoba = _vytvor_pouzivatela(
            "osobamesto",
            first_name="Karol",
            last_name="Biely",
            location="Alfaville",
            user_type=UserType.INDIVIDUAL,
        )
        self.assertEqual(self._globalne_ids("Alfa"), [osoba.id, firma.id])


class OboHladaniaMajuRovnakeMenaTests(HladanieFirmyZakladTests):
    """Panel v Nástenke a globálne hľadanie vrátia pre rovnaké zadanie rovnakých používateľov."""

    def test_rovnake_zadanie_vrati_rovnakych_pouzivatelov(self):
        """Nový aj starý názov, meno, priezvisko, mesto a staršia firma: obe hľadania sa zhodujú."""
        self._premenuj_firmu("Novýnázov")
        _vytvor_pouzivatela(
            "janovak",
            first_name="Ján",
            last_name="Novák",
            location="Žilina",
            user_type=UserType.INDIVIDUAL,
        )
        _vytvor_pouzivatela(
            "starafirma",
            first_name="Dávnaživnosť",
            last_name="",
            company_name="",
            user_type=UserType.COMPANY,
        )
        for zadanie in (
            "Novýnázov",
            "Starýnázov",
            "Novák",
            "Žilina",
            "Dávnaživnosť",
            "Hladač",
        ):
            with self.subTest(zadanie=zadanie):
                self.assertCountEqual(
                    self._nastenka_ids(zadanie), self._globalne_ids(zadanie)
                )
