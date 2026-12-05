"""
Kontrola mena a priezviska používateľa (vyčlenené zo `swaply/validators.py`).

Pravidlá dĺžky (rozhodnutie majiteľa R105, nález 408):
- meno musí mať aspoň 2 znaky (jedno písmeno „A“ sa odmieta),
- priezvisko môže mať aj 1 znak (napríklad „Jana B“),
- obe najviac 50 znakov.

Texty a kódy chýb sa nemenia: `name_required`, `name_too_short`, `name_too_long`
a `name_invalid_characters`. Frontend ich prekladá podľa kódu (`apiErrors.*`).
"""

import re

from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

MIN_FIRST_NAME_LENGTH = 2
MIN_LAST_NAME_LENGTH = 1
MAX_NAME_LENGTH = 50

# Povolené znaky: písmená, čísla, medzery a pomlčky (rozšírenie o ďalšie písmená
# rieši nález 409, v tomto module sa zatiaľ nemení).
_ALLOWED_NAME_CHARS = re.compile(r"^[a-zA-Z0-9áčďéěíĺľňóôŕšťúýžÁČĎÉĚÍĹĽŇÓÔŔŠŤÚÝŽ\s-]+$")


def _chars_word(count):
    """Správny tvar slova „znak“ pre počet (1 znak, 2 až 4 znaky, inak znakov)."""
    if count == 1:
        return "znak"
    if 2 <= count <= 4:
        return "znaky"
    return "znakov"


def validate_person_name(name, field_name="Meno", min_length=MIN_FIRST_NAME_LENGTH):
    """Validuje meno alebo priezvisko a vráti ho orezané o medzery na okrajoch."""
    if not name:
        raise ValidationError(_(f"{field_name} je povinné"), code="name_required")

    trimmed = name.strip()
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

    # Kontrola na neplatné znaky (písmená, čísla, medzery, pomlčky)
    if not _ALLOWED_NAME_CHARS.match(trimmed):
        raise ValidationError(
            _(f"{field_name} môže obsahovať len písmená, čísla, medzery a pomlčky"),
            code="name_invalid_characters",
        )

    return trimmed
