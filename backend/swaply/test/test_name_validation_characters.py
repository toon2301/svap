"""Znaky v mene a priezvisku: všetky písmená Unicode, apostrof, bodka a NFC (nález 409, rozhodnutie R106 A).

Testuje pravidlá znakov v `swaply/name_validation.py` a tenký obal `NameValidator.validate_name`. Pravidlá dĺžky (R105)
testuje `test_name_validation.py`. Texty a kódy chýb sa nemenia: neplatný znak vráti `name_invalid_characters` s
pôvodným textom hlášky. Znaky, ktoré sa v editore dajú zameniť s inými (kombinujúce znamienka, apostrof z klávesnice
iPhonu, pevná medzera), sú zapísané escape-sekvenciou `\\u`.
"""

import pytest
from django.core.exceptions import ValidationError

from swaply.name_validation import (
    MAX_NAME_LENGTH,
    MIN_LAST_NAME_LENGTH,
    validate_person_name,
)
from swaply.validators import NameValidator

TEXT_NEPLATNE_ZNAKY_MENO = "Meno môže obsahovať len písmená, čísla, medzery a pomlčky"


def _chyba(volanie):
    """Vráti dvojicu (kód, text) chyby, ktorú volanie vyvolá; ak chyba nevznikne, test zlyhá."""
    with pytest.raises(ValidationError) as info:
        volanie()
    return info.value.code, str(info.value.message)


PLATNE_MENA = [
    pytest.param("Mäsiar", id="ä"),
    pytest.param("Müller", id="ü"),
    pytest.param("Dvořák", id="ř a á"),
    pytest.param("Wałęsa", id="ł a ę"),
    pytest.param("Łukasz", id="veľké Ł"),
    pytest.param("Szűcs", id="ű"),
    pytest.param("Zoë", id="ë"),
    pytest.param("Kováč", id="slovenské písmená"),
    pytest.param("Šťastná", id="Š, ť a á"),
    pytest.param("Žofia", id="Ž"),
    pytest.param("Ľudmila Ďurišová", id="Ľ a Ď"),
    pytest.param("O'Brien", id="apostrof"),
    pytest.param("O\u2019Brien", id="typografický apostrof z klávesnice iPhonu"),
    pytest.param("Jana N.", id="bodka"),
    pytest.param("Ing. Jana Nová", id="titul s bodkou"),
    pytest.param("Anna-Mária", id="pomlčka"),
    pytest.param("Иван Петров", id="azbuka"),
    pytest.param("Γιώργος", id="gréčtina"),
    pytest.param("王芳", id="čínske znaky"),
    pytest.param("\u0938\u0942\u0930\u094d\u092f", id="hindčina so znamienkami písmen"),
    pytest.param("\u0930\u093e\u091c\u093e", id="hindčina so znamienkom kategórie Mc"),
    pytest.param(
        "\u0e2a\u0e21\u0e28\u0e31\u0e01\u0e14\u0e34\u0e4c",
        id="thajčina so znamienkami písmen",
    ),
    pytest.param("Jana 2", id="číslica ostáva povolená"),
    pytest.param("Jana\u00a0Mária", id="pevná medzera z kopírovania"),
    pytest.param("Jana  Mária", id="dve medzery"),
]

NEPLATNE_MENA = [
    pytest.param("Peter!", id="výkričník"),
    pytest.param("John#", id="mriežka"),
    pytest.param("<script>alert(1)</script>", id="HTML značka"),
    pytest.param("a&b", id="ampersand"),
    pytest.param("x;y", id="bodkočiarka"),
    pytest.param("Jana_N", id="podčiarkovník"),
    pytest.param("Jana (N)", id="zátvorky"),
    pytest.param("a/b", id="lomka"),
    pytest.param("a\\b", id="spätná lomka"),
    pytest.param("a@b", id="zavináč"),
    pytest.param("a$b", id="dolár"),
    pytest.param("a%b", id="percento"),
    pytest.param('a"b', id="úvodzovka"),
    pytest.param("a:b", id="dvojbodka"),
    pytest.param("a,b", id="čiarka"),
    pytest.param("a+b", id="plus"),
    pytest.param("a=b", id="rovná sa"),
    pytest.param("a*b", id="hviezdička"),
    pytest.param("a?b", id="otáznik"),
    pytest.param("Jana\U0001f600", id="emoji"),
    pytest.param("Pe\x00ter", id="znak NUL"),
    pytest.param("Pe\u200bter", id="neviditeľná medzera nulovej šírky"),
    pytest.param("Pe\u00adter", id="mäkký rozdeľovač"),
    pytest.param("Jana\u2013Mária", id="typografická pomlčka"),
    pytest.param("Jana\u00b2", id="horný index (nie číslica 0 až 9)"),
    pytest.param("Robert'); DROP TABLE users;--", id="SQL injekcia"),
]


class TestPovoleneZnaky:
    """Písmená všetkých abecied, apostrof, bodka a číslice sa prijmú a vrátia nezmenené."""

    @pytest.mark.parametrize("meno", PLATNE_MENA)
    def test_platne_meno_prejde_a_vrati_sa_nezmenene(self, meno):
        """Meno aj priezvisko (s dolnou hranicou 1 znak) prejde a vráti rovnakú hodnotu."""
        assert validate_person_name(meno) == meno
        assert validate_person_name(meno, "Priezvisko", MIN_LAST_NAME_LENGTH) == meno

    def test_priezvisko_z_jedneho_znaku_inej_abecedy_je_platne(self):
        """Jeden čínsky znak stačí ako priezvisko (R105) a jeden znak ako meno nie."""
        assert validate_person_name("李", "Priezvisko", MIN_LAST_NAME_LENGTH) == "李"
        assert _chyba(lambda: validate_person_name("李"))[0] == "name_too_short"

    def test_bodka_a_apostrof_sa_pocitaju_do_dlzky(self):
        """„N.“ a „O'“ majú po dva znaky, takže prejdú aj ako meno; samotná bodka je jeden znak."""
        assert validate_person_name("N.") == "N."
        assert validate_person_name("O'") == "O'"
        assert _chyba(lambda: validate_person_name("."))[0] == "name_too_short"


class TestZakazaneZnaky:
    """Znaky mimo pravidla sa odmietnu kódom `name_invalid_characters` s pôvodným textom."""

    @pytest.mark.parametrize("meno", NEPLATNE_MENA)
    def test_neplatny_znak_sa_odmietne(self, meno):
        """Kód aj text hlášky ostávajú také, ako boli pred zmenou pravidla."""
        kod, text = _chyba(lambda: validate_person_name(meno))
        assert kod == "name_invalid_characters"
        assert text == TEXT_NEPLATNE_ZNAKY_MENO

    def test_text_hlasky_nesie_nazov_pola(self):
        """Pri priezvisku je v hláške slovo „Priezvisko“, kód je rovnaký."""
        kod, text = _chyba(
            lambda: validate_person_name("Nová<b>", "Priezvisko", MIN_LAST_NAME_LENGTH)
        )
        assert kod == "name_invalid_characters"
        assert text == "Priezvisko môže obsahovať len písmená, čísla, medzery a pomlčky"

    def test_neplatny_znak_sa_odmietne_aj_po_orezani_medzier_na_okrajoch(self):
        """Medzery na okrajoch sa orežú, ale neplatný znak pred nimi ostáva dôvodom na odmietnutie."""
        assert _chyba(lambda: validate_person_name(" Jana! "))[0] == (
            "name_invalid_characters"
        )
        assert validate_person_name(" Jana ") == "Jana"


class TestNfc:
    """Text sa pred kontrolou zjednotí na NFC a dĺžka sa počíta po zložení."""

    def test_rozlozena_diakritika_sa_vrati_v_zlozenom_tvare(self):
        """„Mäsiar“ zapísané ako `a` a kombinujúce dve bodky sa uloží ako jeden znak „ä“."""
        vysledok = validate_person_name("Ma\u0308siar")
        assert vysledok == "M\u00e4siar"
        assert len(vysledok) == 6

    def test_rozlozene_pismeno_ako_meno_je_prilis_kratke(self):
        """Rozložené „Ä“ je po zložení jeden znak, takže ako meno neprejde."""
        kod, text = _chyba(lambda: validate_person_name("A\u0308"))
        assert kod == "name_too_short"
        assert text == "Meno musí mať aspoň 2 znaky"

    def test_rozlozene_pismeno_ako_priezvisko_je_platne(self):
        """Rozložené „Á“ ako priezvisko prejde a vráti sa zložené."""
        assert (
            validate_person_name("A\u0301", "Priezvisko", MIN_LAST_NAME_LENGTH)
            == "\u00c1"
        )

    def test_rozlozene_meno_z_dvoch_pismen_je_platne(self):
        """Rozložené „Ál“ má po zložení dva znaky."""
        assert validate_person_name("A\u0301l") == "\u00c1l"

    def test_dlzka_sa_pocita_po_zlozeni(self):
        """50 rozložených písmen (100 kódových bodov) je po zložení 50 znakov: prejde; 51 nie."""
        hranica = "a\u0308" * MAX_NAME_LENGTH
        assert validate_person_name(hranica) == "\u00e4" * MAX_NAME_LENGTH
        kod, _text = _chyba(lambda: validate_person_name(hranica + "a\u0308"))
        assert kod == "name_too_long"

    def test_ligatura_sa_nerozklada_na_dve_pismena(self):
        """Ligatúra fi (U+FB01) je jedno písmeno: NFC ju nerozkladá (NFKC áno), takže ako meno je príliš krátka."""
        kod, _text = _chyba(lambda: validate_person_name("\ufb01"))
        assert kod == "name_too_short"
        assert validate_person_name("\ufb01a") == "\ufb01a"

    def test_znamienka_pisma_bez_zlozeneho_tvaru_ostavaju(self):
        """Hindčina nemá zložené tvary, takže NFC znamienka nezmení ani neodstráni."""
        meno = "\u0938\u0942\u0930\u094d\u092f"
        assert validate_person_name(meno) == meno
        assert len(validate_person_name(meno)) == 5


class TestObalNameValidator:
    """`NameValidator.validate_name` dáva rovnaký výsledok ako modul."""

    @pytest.mark.parametrize("meno", ["Mäsiar", "O'Brien", "Jana N.", "Ma\u0308ria"])
    def test_obal_prijme_nove_znaky_a_zlozi_text(self, meno):
        """Obal vráti hodnotu zloženú na NFC, rovnako ako `validate_person_name`."""
        assert NameValidator.validate_name(meno) == validate_person_name(meno)

    def test_obal_odmietne_neplatny_znak_s_povodnym_kodom(self):
        """„Peter!“ ostáva neplatné aj cez obal."""
        kod, text = _chyba(lambda: NameValidator.validate_name("Peter!"))
        assert (kod, text) == ("name_invalid_characters", TEXT_NEPLATNE_ZNAKY_MENO)
