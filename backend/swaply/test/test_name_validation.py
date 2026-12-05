"""Kontrola mena a priezviska: priezvisko od 1 znaku, meno od 2 znakov (nález 408, rozhodnutie R105).

Testuje samotné pravidlá v `swaply/name_validation.py` a tenký obal `NameValidator.validate_name`, ktorý ich volá
(volajú ho validácie profilu). Kódy chýb a ich texty sa nemenia, mení sa len dolná hranica dĺžky priezviska.
"""

import pytest
from django.core.exceptions import ValidationError

from swaply.name_validation import (
    MAX_NAME_LENGTH,
    MIN_FIRST_NAME_LENGTH,
    MIN_LAST_NAME_LENGTH,
    validate_person_name,
)
from swaply.validators import NameValidator


def _chyba(volanie):
    """Vráti dvojicu (kód, text) chyby, ktorú volanie vyvolá; ak chyba nevznikne, test zlyhá."""
    with pytest.raises(ValidationError) as info:
        volanie()
    return info.value.code, str(info.value.message)


class TestHraniceDlzky:
    """Dolná a horná hranica dĺžky podľa R105."""

    def test_konstanty_zodpovedaju_rozhodnutiu_r105(self):
        """Meno aspoň 2 znaky, priezvisko aspoň 1 znak, obe najviac 50 znakov."""
        assert MIN_FIRST_NAME_LENGTH == 2
        assert MIN_LAST_NAME_LENGTH == 1
        assert MAX_NAME_LENGTH == 50

    @pytest.mark.parametrize("dlzka", [1, 2, 3, 50])
    def test_priezvisko_od_jedneho_znaku_je_platne(self, dlzka):
        """Priezvisko „B“ (a dlhšie až po 50 znakov) prejde bez chyby."""
        priezvisko = "B" * dlzka
        assert (
            validate_person_name(priezvisko, "Priezvisko", MIN_LAST_NAME_LENGTH)
            == priezvisko
        )

    def test_priezvisko_nad_50_znakov_je_prilis_dlhe(self):
        """Horná hranica ostáva: 51 znakov odmietne kód `name_too_long`."""
        kod, text = _chyba(
            lambda: validate_person_name("B" * 51, "Priezvisko", MIN_LAST_NAME_LENGTH)
        )
        assert kod == "name_too_long"
        assert text == "Priezvisko môže mať maximálne 50 znakov"

    def test_meno_z_jedneho_znaku_je_prilis_kratke(self):
        """Jedno písmeno „A“ ako meno sa odmieta so zachovaným kódom aj textom."""
        kod, text = _chyba(lambda: validate_person_name("A"))
        assert kod == "name_too_short"
        assert text == "Meno musí mať aspoň 2 znaky"

    @pytest.mark.parametrize("dlzka", [2, 3, 50])
    def test_meno_od_dvoch_znakov_je_platne(self, dlzka):
        """Meno od 2 znakov po 50 znakov prejde bez chyby."""
        meno = "A" * dlzka
        assert validate_person_name(meno) == meno

    def test_meno_nad_50_znakov_je_prilis_dlhe(self):
        """Horná hranica mena je rovnaká ako pri priezvisku."""
        kod, text = _chyba(lambda: validate_person_name("A" * 51))
        assert kod == "name_too_long"
        assert text == "Meno môže mať maximálne 50 znakov"

    @pytest.mark.parametrize("hodnota", ["", None])
    def test_prazdne_meno_a_priezvisko_su_povinne(self, hodnota):
        """Prázdna hodnota má kód `name_required` aj pri nižšej hranici priezviska."""
        kod, text = _chyba(lambda: validate_person_name(hodnota))
        assert (kod, text) == ("name_required", "Meno je povinné")
        kod, text = _chyba(
            lambda: validate_person_name(hodnota, "Priezvisko", MIN_LAST_NAME_LENGTH)
        )
        assert (kod, text) == ("name_required", "Priezvisko je povinné")


class TestOrezanieMedzier:
    """Dĺžka sa počíta po orezaní medzier na okrajoch."""

    def test_medzery_na_okraji_sa_orezu(self):
        """Vráti sa orezaná hodnota, pri mene aj pri priezvisku."""
        assert validate_person_name(" Jana ") == "Jana"
        assert validate_person_name(" B ", "Priezvisko", MIN_LAST_NAME_LENGTH) == "B"

    def test_meno_z_jedneho_znaku_s_medzerou_je_prilis_kratke(self):
        """„A “ má po orezaní jeden znak, takže ako meno neprejde."""
        assert _chyba(lambda: validate_person_name("A "))[0] == "name_too_short"

    def test_same_medzery_su_prilis_kratke_aj_pre_priezvisko(self):
        """Hodnota z medzier má po orezaní 0 znakov: aj pri hranici 1 je príliš krátka."""
        kod, text = _chyba(
            lambda: validate_person_name("   ", "Priezvisko", MIN_LAST_NAME_LENGTH)
        )
        assert kod == "name_too_short"
        assert text == "Priezvisko musí mať aspoň 1 znak"


class TestTextPodlaPoctuZnakov:
    """Text „aspoň N znakov“ má správny tvar slova podľa dolnej hranice."""

    @pytest.mark.parametrize(
        ("hranica", "slovo"),
        [(1, "znak"), (2, "znaky"), (4, "znaky"), (5, "znakov")],
    )
    def test_slovo_znak_sa_sklonuje_podla_hranice(self, hranica, slovo):
        """1 znak, 2 až 4 znaky, 5 a viac znakov."""
        kratka = "x" * (hranica - 1) if hranica > 1 else "   "
        kod, text = _chyba(lambda: validate_person_name(kratka, "Meno", hranica))
        assert kod == "name_too_short"
        assert text == f"Meno musí mať aspoň {hranica} {slovo}"


class TestZnakyAPoradieKontrol:
    """Kontrola znakov a poradie kontrol sa nezmenili."""

    def test_neplatny_znak_je_nadalej_odmietnuty(self):
        """„Peter!“ ostáva neplatné s pôvodným kódom a textom."""
        kod, text = _chyba(lambda: validate_person_name("Peter!"))
        assert kod == "name_invalid_characters"
        assert text == "Meno môže obsahovať len písmená, čísla, medzery a pomlčky"

    def test_dlzka_sa_kontroluje_pred_znakmi(self):
        """Príliš krátka aj príliš dlhá hodnota s neplatným znakom ohlási dĺžku, nie znaky."""
        assert _chyba(lambda: validate_person_name("!"))[0] == "name_too_short"
        assert _chyba(lambda: validate_person_name("!" * 51))[0] == "name_too_long"


class TestObalNameValidator:
    """`NameValidator.validate_name` je tenký obal nad `validate_person_name`."""

    def test_bez_min_length_plati_pravidlo_pre_meno(self):
        """Bez tretieho argumentu sa žiada aspoň 2 znaky (pôvodné správanie obalu)."""
        assert _chyba(lambda: NameValidator.validate_name("A"))[0] == "name_too_short"
        kod, text = _chyba(lambda: NameValidator.validate_name("B", "Priezvisko"))
        assert (kod, text) == ("name_too_short", "Priezvisko musí mať aspoň 2 znaky")

    def test_s_min_length_jeden_prijme_jedno_pismeno(self):
        """S `min_length=1` prejde priezvisko „B“."""
        assert NameValidator.validate_name("B", "Priezvisko", min_length=1) == "B"

    @pytest.mark.parametrize(
        "hodnota", ["Ján Novák", "Anna-Mária", " Jana ", "A", "B" * 51, "Peter!", ""]
    )
    def test_obal_a_modul_davaju_rovnaky_vysledok(self, hodnota):
        """Pre rovnaké vstupy vráti obal rovnakú hodnotu alebo rovnakú chybu ako modul."""

        def vysledok(funkcia):
            try:
                return ("ok", funkcia(hodnota))
            except ValidationError as chyba:
                return ("chyba", chyba.code, str(chyba.message))

        assert vysledok(NameValidator.validate_name) == vysledok(validate_person_name)
