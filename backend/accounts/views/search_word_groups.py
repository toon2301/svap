"""
Skupiny hľadaných slov pre dashboardové hľadanie (nález 389, rozhodnutie R95).

Viacslovný výraz sa nehľadá ako súbor alternatív ALEBO (slovo „prog“ by samo prinieslo aj
nesúvisiacu ponuku „Embedded systems programming“), ale ako A medzi slovami: každé slovo musí
vyhovieť aspoň jednému poľu ponuky alebo používateľa. Slovo spolu so svojimi synonymami tvorí
jednu skupinu, v ktorej platí ALEBO. Poradie slov nehrá rolu.

Funkcie sú čisté (berú texty, vracajú `Q`), bez väzby na view a request, takže ich môžu
používať buildery ponúk aj hľadanie používateľov.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping, Sequence

from django.db.models import Q

from ..models import UserType
from .dashboard_views.utils import (
    _build_accent_insensitive_pattern,
    _sanitize_search_term,
    accent_insensitive_contains_q,
)


def group_search_words(
    words: Iterable[str], synonyms: Mapping[str, Sequence[str]]
) -> tuple[tuple[str, ...], ...]:
    """Vráti skupiny hľadaných slov: slovo a jeho synonymá z `synonyms` (kľúč je slovo malými písmenami).

    Prázdne slová sa preskočia a slová, ktoré sa líšia len veľkosťou písmen, tvoria jednu
    skupinu, takže opakovanie slova výsledok nezmení. Poradie skupín zodpovedá poradiu slov.
    """
    groups: list[tuple[str, ...]] = []
    seen_words: set[str] = set()
    for word in words:
        normalized = (word or "").strip()
        key = normalized.lower()
        if not normalized or key in seen_words:
            continue
        seen_words.add(key)
        group = [normalized]
        seen_terms = {key}
        for synonym in synonyms.get(key, ()):
            if synonym.lower() not in seen_terms:
                seen_terms.add(synonym.lower())
                group.append(synonym)
        groups.append(tuple(group))
    return tuple(groups)


def all_groups_q(groups: Iterable[Iterable[str]], term_q: Callable[[str], Q]) -> Q:
    """Zloží podmienku „vyhovieť musí každá skupina“: A medzi skupinami, ALEBO medzi výrazmi
    jednej skupiny (slovo a jeho synonymá); `term_q` vráti podmienku jedného výrazu.

    Bez skupín vráti prázdne `Q()`, ktoré dopyt nemení (`Q() | x` aj `Q() & x` je `x`).
    """
    result = Q()
    for group in groups:
        group_q = Q()
        for term in group:
            group_q |= term_q(term)
        result &= group_q
    return result


def company_with_name_q(
    *, user_type_field: str = "user_type", company_name_field: str = "company_name"
) -> Q:
    """Firma s vyplneným názvom (`company_name`): jej zobrazované meno je práve `company_name`.

    `first_name` firmy sa pri premenovaní nemení (rozhranie ho pre firmu neposiela), takže ostáva pôvodný
    názov a pri hľadaní sa nesmie čítať (nálezy 440 a 441). Staršie riadky firmy bez `company_name` sem
    nepatria, hľadajú sa podľa mena a priezviska ako doteraz.

    `user_type_field`/`company_name_field` umožňujú rovnaký predikát aj nad anotovanými aliasmi
    (napr. `other_user_type`/`other_user_company_name` v zozname konverzácií, nález 447).
    """
    return Q(**{user_type_field: UserType.COMPANY}) & ~Q(**{company_name_field: ""})


def user_name_term_q(
    term: str,
    *,
    user_type_field: str = "user_type",
    company_name_field: str = "company_name",
    first_name_field: str = "first_name",
    last_name_field: str = "last_name",
) -> Q:
    """Zhoda výrazu s menom používateľa podľa typu účtu, bez ohľadu na veľkosť písmen a diakritiku.

    Firma s názvom sa hľadá podľa `company_name`. Ostatní (osoby aj staršie firmy bez názvu) sa hľadajú podľa
    mena a priezviska. Pole možno premenovať (pozri `company_with_name_q`) pre dotazy nad anotovanými aliasmi.
    """
    with_name = company_with_name_q(
        user_type_field=user_type_field, company_name_field=company_name_field
    )
    return (with_name & accent_insensitive_contains_q(company_name_field, term)) | (
        ~with_name
        & (
            accent_insensitive_contains_q(first_name_field, term)
            | accent_insensitive_contains_q(last_name_field, term)
        )
    )


def user_term_q(term: str) -> Q:
    """Podmienka jedného výrazu pre používateľa: meno (podľa typu účtu, `user_name_term_q`), mesto alebo okres,
    bez ohľadu na veľkosť písmen a diakritiku. Interný `username` sa zámerne nepoužíva – po premenovaní ostáva
    navždy pôvodné (nález 435), takže by vyhľadávanie vracalo zastarané meno."""
    pattern = _build_accent_insensitive_pattern(_sanitize_search_term(term))
    return (
        user_name_term_q(term)
        | Q(location__iregex=pattern)
        | Q(district__iregex=pattern)
    )


def build_user_search_query(words: Iterable[str], extra_terms: Iterable[str] = ()) -> Q:
    """Podmienka hľadania používateľov: každé zo `words` musí vyhovieť aspoň jednému poľu
    používateľa (A medzi slovami). `extra_terms` (parametre `location` a `district`) ostávajú
    ďalšou alternatívou ALEBO rovnako ako doteraz. Bez slov aj výrazov vráti prázdne `Q()`.
    """
    words_q = all_groups_q(group_search_words(words, {}), user_term_q)
    extra_q = Q()
    for group in group_search_words(extra_terms, {}):
        extra_q |= user_term_q(group[0])
    return words_q | extra_q
