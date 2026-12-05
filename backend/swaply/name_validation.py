"""
Kontrola mena a priezviska používateľa (vyčlenené zo `swaply/validators.py`).

Pravidlá dĺžky (rozhodnutie majiteľa R105, nález 408):
- meno musí mať aspoň 2 znaky (jedno písmeno „A“ sa odmieta),
- priezvisko môže mať aj 1 znak (napríklad „Jana B“),
- obe najviac 50 znakov.

Pravidlá znakov (rozhodnutie majiteľa R106 A, nález 409): povolené sú všetky písmená
Unicode (aj ä, ř, ů, ł, ő, ű, azbuka či čínske znaky), medzera, pomlčka, apostrof a bodka;
číslice ostávajú povolené ako doteraz (len ASCII 0 až 9). Text sa pred kontrolou zjednotí
na NFC, takže „ä“ zadané ako `a` s kombinujúcim znakom sa berie ako jedno písmeno.

Texty a kódy chýb sa nemenia: `name_required`, `name_too_short`, `name_too_long`
a `name_invalid_characters`. Frontend ich prekladá podľa kódu (`apiErrors.*`).
"""

import unicodedata

from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

MIN_FIRST_NAME_LENGTH = 2
MIN_LAST_NAME_LENGTH = 1
MAX_NAME_LENGTH = 50

# Povolené nepísmenové znaky: pomlčka, apostrof (U+0027) a typografický apostrof (U+2019, ktorý
# klávesnica iPhonu dosadí za apostrof) a bodka (napríklad „Jana N.“).
_ALLOWED_PUNCTUATION = frozenset("-'\u2019.")
# Číslice len ASCII 0 až 9 ako doteraz; `str.isdigit()` by pustilo aj horné indexy (²).
_ASCII_DIGITS = frozenset("0123456789")
# Znamienka písmen (napríklad samohláskové znamienka v hindčine a thajčine), ktoré sa nedajú
# zložiť do jedného znaku; bez nich by sa mená v týchto písmach nedali uložiť.
_COMBINING_MARK_CATEGORIES = frozenset({"Mn", "Mc"})


def _is_allowed_name_char(char):
    """Vráti, či je znak v mene povolený.

    Povolené sú písmená Unicode, znamienka písmen, ASCII číslice, biele znaky, pomlčka,
    apostrof a bodka. Všetko ostatné (`< > & " ; # ! _`, emoji, NUL) nie.
    """
    return (
        char.isalpha()
        or char.isspace()
        or char in _ASCII_DIGITS
        or char in _ALLOWED_PUNCTUATION
        or unicodedata.category(char) in _COMBINING_MARK_CATEGORIES
    )


def _chars_word(count):
    """Správny tvar slova „znak“ pre počet (1 znak, 2 až 4 znaky, inak znakov)."""
    if count == 1:
        return "znak"
    if 2 <= count <= 4:
        return "znaky"
    return "znakov"


def validate_person_name(name, field_name="Meno", min_length=MIN_FIRST_NAME_LENGTH):
    """Validuje meno alebo priezvisko a vráti ho orezané o medzery na okrajoch a zjednotené na NFC."""
    if not name:
        raise ValidationError(_(f"{field_name} je povinné"), code="name_required")

    # NFC: rozložená diakritika (`a` + kombinujúci znak) sa berie ako jedno písmeno a do
    # databázy ide jeden tvar, takže hľadanie a porovnávanie mien neroztrhnú dva zápisy.
    trimmed = unicodedata.normalize("NFC", name.strip())
    if len(trimmed) < min_length:
        raise ValidationError(
            _(f"{field_name} musí mať aspoň {min_length} {_chars_word(min_length)}"),
            code="name_too_short",
        )
    if len(trimmed) > MAX_NAME_LENGTH:
        raise ValidationError(
            _(f"{field_name} môže mať maximálne {MAX_NAME_LENGTH} znakov"),
            code="name_too_long",
        )

    # Kontrola na neplatné znaky (písmená Unicode, čísla, medzery, pomlčka, apostrof, bodka)
    if not all(_is_allowed_name_char(char) for char in trimmed):
        raise ValidationError(
            _(f"{field_name} môže obsahovať len písmená, čísla, medzery a pomlčky"),
            code="name_invalid_characters",
        )

    return trimmed
