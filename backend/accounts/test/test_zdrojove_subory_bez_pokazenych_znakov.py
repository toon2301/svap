"""Zdrojové súbory backendu a katalógy prekladov neobsahujú pokazené znaky (nález 411).

Pokazený znak vznikne, keď sa text v UTF-8 prečíta ako cp1252 alebo latin-1 a uloží znova: písmeno „á“ (bajty C3 A1)
sa potom zapíše ako dvojica znakov U+00C3 U+00A1, „ž“ ako U+00C5 U+00BE, „ľ“ ako U+00C4 U+00BE a pomlčka „–“ ako
U+00E2 U+20AC U+201C. Presne to sa stalo v odpovediach obľúbených používateľov
(`accounts/views/dashboard_views/favorites.py`) a nik si to nevšimol, lebo testy kontrolovali len prítomnosť poľa,
nie jeho znenie.

Test prejde súbory `.py`, `.html` a `.txt` v backende a šesť katalógov `frontend/messages/*.json` a vypíše súbor
s číslom riadku (nikdy nie obsah riadku). Vzor sa skladá z kódových bodov, aby test nenašiel sám seba.

Zámerné výnimky sú v `VYNIMKY` s dôvodom a s presným počtom pokazených riadkov: nové pokazenie v takom súbore test
zachytí a po oprave treba výnimku upraviť alebo zmazať.
"""

import os
import re
from pathlib import Path
from unittest import skipUnless

from django.test import SimpleTestCase

KOREN_BACKENDU = Path(__file__).resolve().parents[2]
ADRESAR_PREKLADOV = KOREN_BACKENDU.parent / "frontend" / "messages"
JAZYKY = ("sk", "cs", "pl", "en", "de", "hu")
PRIPONY = (".py", ".html", ".txt")

# Adresáre, ktoré nepatria do zdrojov projektu (prostredie, výstupy nástrojov, statické súbory tretích strán).
VYNECHANE_ADRESARE = frozenset(
    {
        "venv",
        ".venv",
        "env",
        "htmlcov",
        "__pycache__",
        "node_modules",
        ".git",
        "site-packages",
        "staticfiles",
        "static",
        ".pytest_cache",
    }
)

# Pokazenú dvojicu tvorí prvý znak U+00C3, U+00C4 alebo U+00C5 (UTF-8 bajty C3, C4, C5 slovenskej, českej, poľskej a
# maďarskej diakritiky prečítané ako cp1252) a za ním obraz bajtu 0x80 až 0xBF: znak U+0080 až U+00BF alebo typografický
# znak, na ktorý cp1252 mapuje bajty 0x80 až 0x9F (napr. U+201A, U+2026, U+02C6). Ďalej sa hľadá pokazená typografia
# (U+00E2 U+20AC: pomlčky a úvodzovky) a samotný riadiaci znak C1 (U+0080 až U+009F), ktorý sa v texte nikdy nepoužíva.
# Vzor sa skladá z kódových bodov (`chr`), nie z escape-sekvencií ani z priamych znakov: tak ho nik nepokazí pri
# ukladaní súboru a test nenájde sám seba.
_PRVY_ZNAK = "".join(chr(kod) for kod in (0xC3, 0xC4, 0xC5))
_TYPOGRAFICKE_ZNAKY = bytes(range(0x80, 0xA0)).decode("cp1252", errors="ignore")
_DRUHY_ZNAK = chr(0x80) + "-" + chr(0xBF) + _TYPOGRAFICKE_ZNAKY
_POKAZENA_TYPOGRAFIA = chr(0xE2) + chr(0x20AC)
_RIADIACI_ZNAK_C1 = chr(0x80) + "-" + chr(0x9F)
POKAZENE_ZNAKY = re.compile(f"[{_PRVY_ZNAK}][{_DRUHY_ZNAK}]|{_POKAZENA_TYPOGRAFIA}|[{_RIADIACI_ZNAK_C1}]")

# Súbor (cesta od koreňa backendu) -> (presný počet riadkov s pokazenými znakmi, dôvod výnimky).
VYNIMKY = {
    "accounts/models/reports.py": (
        10,
        "popisy a názvy modelu FavoriteUser (docstring, verbose_name, __str__) vidieť len v administrácii; zmena "
        "verbose_name vyžaduje novú migráciu, rieši sa samostatne",
    ),
    "accounts/models/skills.py": (
        17,
        "názvy verbose_name modelu projekcie vyhľadávania vidieť len v administrácii; zmena vyžaduje novú migráciu, "
        "rieši sa samostatne",
    ),
    "accounts/migrations/0054_dashboard_skill_search_projection.py": (
        17,
        "história migrácií sa spätne nemení; zodpovedá modelu v accounts/models/skills.py",
    ),
    "accounts/migrations/0058_favoriteuser.py": (
        5,
        "história migrácií sa spätne nemení; zodpovedá modelu v accounts/models/reports.py",
    ),
    "swaply/test/test_name_validation_characters.py": (
        1,
        "popis testu hovorí o veľkom písmene A s dvoma bodkami v úvodzovkách: písmeno so zatváracou úvodzovkou nie je "
        "pokazenie, len sa tak vzor tvári",
    ),
}


def pokazene_riadky(text):
    """Čísla riadkov (od 1), ktoré obsahujú pokazený znak."""
    return [cislo for cislo, riadok in enumerate(text.split("\n"), 1) if POKAZENE_ZNAKY.search(riadok)]


def zdrojove_subory_backendu():
    """Dvojice (cesta od koreňa backendu s lomkami, absolútna cesta) pre každý sledovaný súbor."""
    for adresar, podadresare, subory in os.walk(KOREN_BACKENDU):
        podadresare[:] = sorted(d for d in podadresare if d not in VYNECHANE_ADRESARE)
        for meno in sorted(subory):
            if meno.endswith(PRIPONY):
                absolutna = Path(adresar) / meno
                yield absolutna.relative_to(KOREN_BACKENDU).as_posix(), absolutna


def _pokaz_ako_cp1252(text):
    """Text tak, ako ho pokazí čítanie UTF-8 bajtov ako cp1252 (nedefinovaný bajt ostane ako riadiaci znak C1)."""
    znaky = []
    for bajt in text.encode("utf-8"):
        try:
            znaky.append(bytes([bajt]).decode("cp1252"))
        except UnicodeDecodeError:
            znaky.append(chr(bajt))
    return "".join(znaky)


def _pokaz_ako_latin1(text):
    """Text tak, ako ho pokazí čítanie UTF-8 bajtov ako latin-1."""
    return text.encode("utf-8").decode("latin-1")


def _vypis(nalezy):
    """Riadky `súbor:číslo` pre výpis chyby; nikdy nie obsah riadkov."""
    return [f"{cesta}:{cislo}" for cesta, cisla in sorted(nalezy.items()) for cislo in cisla]


class ZdrojoveSuboryBezPokazenychZnakovTests(SimpleTestCase):
    """Backend a katalógy prekladov nemajú pokazené znaky; výnimky sú zámerné a presne spočítané."""

    @classmethod
    def setUpClass(cls):
        """Prečíta všetky sledované súbory backendu raz pre celú triedu."""
        super().setUpClass()
        cls.nalezy = {}
        cls.nie_utf8 = []
        for cesta, absolutna in zdrojove_subory_backendu():
            try:
                cisla = pokazene_riadky(absolutna.read_text(encoding="utf-8"))
            except UnicodeDecodeError:
                cls.nie_utf8.append(cesta)
                continue
            if cisla:
                cls.nalezy[cesta] = cisla

    def test_sledovane_subory_su_v_utf8(self):
        """Každý sledovaný súbor sa dá prečítať ako UTF-8."""
        self.assertEqual(self.nie_utf8, [])

    def test_backend_nema_pokazene_znaky_mimo_vynimiek(self):
        """Žiadny sledovaný súbor mimo `VYNIMKY` nemá riadok s pokazenými znakmi (výpis: súbor a číslo riadku)."""
        mimo_vynimok = {cesta: cisla for cesta, cisla in self.nalezy.items() if cesta not in VYNIMKY}

        self.assertEqual(_vypis(mimo_vynimok), [])

    def test_vynimky_maju_dovod_a_presny_pocet_pokazenych_riadkov(self):
        """Výnimka má dôvod a presný počet: nové pokazenie ani oprava (výnimku treba zmazať) neprejde potichu."""
        for cesta, (pocet, dovod) in VYNIMKY.items():
            with self.subTest(subor=cesta):
                self.assertTrue((KOREN_BACKENDU / cesta).is_file(), "súbor výnimky už neexistuje, zmaž výnimku")
                self.assertGreater(len(dovod.strip()), 20)
                self.assertEqual(
                    len(self.nalezy.get(cesta, [])),
                    pocet,
                    "počet pokazených riadkov sa zmenil: oprav nové pokazenie alebo uprav či zmaž výnimku",
                )

    @skipUnless(ADRESAR_PREKLADOV.is_dir(), "Katalógy frontendu nie sú v tomto prostredí k dispozícii.")
    def test_katalogy_prekladov_nemaju_pokazene_znaky(self):
        """Žiadny zo šiestich katalógov `frontend/messages/*.json` nemá pokazený znak (výpis: súbor a číslo riadku)."""
        nalezy = {}
        for jazyk in JAZYKY:
            cesta = ADRESAR_PREKLADOV / f"{jazyk}.json"
            cisla = pokazene_riadky(cesta.read_text(encoding="utf-8"))
            if cisla:
                nalezy[f"frontend/messages/{jazyk}.json"] = cisla

        self.assertEqual(_vypis(nalezy), [])


class VzorPokazenychZnakovTests(SimpleTestCase):
    """Samotný vzor: pozná pokazenie každého písmena abecedy aj typografie a nehlási správny text."""

    PISMENA = "áäčďéíĺľňóôŕšťúýžÁČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ"
    TYPOGRAFIA = "„“”‚‘’–—…"
    SPRAVNE_TEXTY = (
        "Používateľ nebol nájdený.",
        "Příliš žluťoučký kůň úpěl ďábelské ódy.",
        "Zażółć gęślą jaźń. Wystąpił nieoczekiwany błąd.",
        "Árvíztűrő tükörfúrógép. Váratlan hiba történt.",
        "Grüße aus Köln: Es ist ein unerwarteter Fehler aufgetreten, ß.",
        "SÃO PAULO a naïve café – „úvodzovky“ a … výpustka.",
        "",
    )

    def test_pokazene_pismeno_je_nahlasene_pri_oboch_druhoch_pokazenia(self):
        """Každé písmeno slovenskej a českej abecedy pokazené ako cp1252 aj ako latin-1 vzor nájde."""
        for pismeno in self.PISMENA:
            for nazov, pokazit in (("cp1252", _pokaz_ako_cp1252), ("latin-1", _pokaz_ako_latin1)):
                with self.subTest(pismeno=pismeno, pokazenie=nazov):
                    self.assertTrue(POKAZENE_ZNAKY.search(f"x {pokazit(pismeno)} y"))

    def test_poskodene_polske_slovo_zostane_na_povodnom_riadku(self):
        """Latin-1 pokazenie slova „są“ nesmie rozdeliť riadok ani posunúť čísla ďalších nálezov."""
        pokazene = _pokaz_ako_latin1("są")
        self.assertEqual(pokazene_riadky(f"są\n{pokazene}\nsą\n{pokazene}"), [2, 4])

    def test_pokazena_typografia_je_nahlasena(self):
        """Pomlčky, úvodzovky a výpustka pokazené ako cp1252 aj ako latin-1 vzor nájde."""
        for znak in self.TYPOGRAFIA:
            for nazov, pokazit in (("cp1252", _pokaz_ako_cp1252), ("latin-1", _pokaz_ako_latin1)):
                with self.subTest(znak=znak, pokazenie=nazov):
                    self.assertTrue(POKAZENE_ZNAKY.search(f"x {pokazit(znak)} y"))

    def test_spravny_text_nie_je_nahlaseny(self):
        """Správny text so slovenskou, českou, poľskou, maďarskou a nemeckou diakritikou vzor nenájde."""
        for text in self.SPRAVNE_TEXTY:
            with self.subTest(text=text[:20]):
                self.assertEqual(pokazene_riadky(text), [])

    def test_vypis_obsahuje_len_subor_a_cislo_riadku(self):
        """Výpis chyby nenesie obsah riadku, len `súbor:číslo`."""
        self.assertEqual(_vypis({"a/b.py": [3, 9], "c.txt": [1]}), ["a/b.py:3", "a/b.py:9", "c.txt:1"])
