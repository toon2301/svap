"""
Zdieľané query buildery pre vyhľadávanie zručností (dashboard + legacy fallback).

Vyčlenené z ``dashboard_views/search.py`` (kvôli dĺžke súboru a znovupoužiteľnosti).
Funkcie sú čisté (berú queryset/parametre, vracajú queryset/Q) – bez väzby na
view/request, takže ich logika ostáva identická naprieč volajúcimi.
"""

from __future__ import annotations

import json

from django.db.models import Case, IntegerField, Q, When

from ..models import DashboardSkillSearchProjection, OfferedSkill
from ..search_visibility import searchable_projection_filters, searchable_user_q
from .dashboard_views.smart_search import SMART_KEYWORD_GROUPS
from .dashboard_views.utils import (
    _build_accent_insensitive_pattern,
    _remove_diacritics,
    _sanitize_search_term,
)
from .search_word_groups import all_groups_q, group_search_words

# Verejné search endpointy počítajú výsledky max do tejto hranice (capped count) –
# presné číslo do CAP, nad ňou frontend zobrazí "CAP+" (napr. "500+"). Vyhne sa
# drahému COUNT(*) na neindexovanom/veľkom výsledku.
SEARCH_COUNT_CAP = 500

# Hľadanie podľa preloženého názvu kategórie alebo podkategórie (nález 386, R90): frontend vie
# preložený názov previesť na uložený názov z katalógu a pošle ich v parametri `catalog_names`
# (JSON pole textov). Server ich porovná výlučne s poľami `category` a `subcategory`, nikdy ich
# nerozdelí na slová ani nehľadá v popisoch ponúk či medzi používateľmi (inak by napr. spojka „a“
# alebo slovo „programy“ priniesli nesúvisiace výsledky). Rovnaké hranice sú vo frontende
# (`MAX_CATALOG_SEARCH_NAMES`): dlhší zoznam znamená príliš všeobecný výraz a klient ho neposiela.
MAX_CATALOG_SEARCH_NAMES = 60
MAX_CATALOG_SEARCH_NAME_LENGTH = 120
MAX_CATALOG_SEARCH_PARAM_LENGTH = 16000


def parse_catalog_search_names(raw_value) -> tuple[str, ...]:
    """Prečíta parameter `catalog_names`: JSON pole uložených názvov kategórií a podkategórií.

    Vráti n-ticu jedinečných neprázdnych názvov v pôvodnom poradí; chýbajúci alebo prázdny vstup dá
    prázdnu n-ticu. Neplatný vstup (nie je JSON pole textov, JSON je vnorený tak hlboko, že ho
    dekodér nezvládne, má viac než MAX_CATALOG_SEARCH_NAMES položiek, názov je dlhší než
    MAX_CATALOG_SEARCH_NAME_LENGTH znakov, obsahuje znak NUL alebo osamotený surrogát, alebo je celý
    parameter dlhší než MAX_CATALOG_SEARCH_PARAM_LENGTH) vyvolá ValueError, aby ho view vrátilo ako
    neplatný parameter.
    """
    text = (raw_value or "").strip()
    if not text:
        return ()
    if len(text) > MAX_CATALOG_SEARCH_PARAM_LENGTH:
        raise ValueError("catalog_names is too long")
    try:
        parsed = json.loads(text)
    except (ValueError, RecursionError) as exc:
        # RecursionError nie je ValueError: hlboko vnorené pole (2000 `[` je len 2000 znakov) by inak
        # skončilo ako chyba servera namiesto neplatného parametra.
        raise ValueError("catalog_names is not valid JSON") from exc
    if not isinstance(parsed, list) or len(parsed) > MAX_CATALOG_SEARCH_NAMES:
        raise ValueError("catalog_names must be a short list")
    names: list[str] = []
    for item in parsed:
        if not isinstance(item, str):
            raise ValueError("catalog_names must contain only text")
        name = item.strip()
        if len(name) > MAX_CATALOG_SEARCH_NAME_LENGTH:
            raise ValueError("catalog_names contains a too long name")
        if not _is_storable_catalog_name(name):
            raise ValueError("catalog_names contains an unsupported character")
        if name and name not in names:
            names.append(name)
    return tuple(names)


def _is_storable_catalog_name(name: str) -> bool:
    """Povie, či názov prijme aj databázový ovládač: znak NUL a osamotený surrogát (JSON `\\ud800`)
    by odmietol až pri vykonaní dopytu, takže by namiesto odpovede 400 vznikla chyba servera."""
    if "\x00" in name:
        return False
    try:
        name.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True


def catalog_names_q(catalog_names) -> Q:
    """Vráti podmienku, ktorú spĺňa ponuka s uloženým názvom kategórie alebo podkategórie z
    `catalog_names` (presná zhoda, nič sa nerozdeľuje na slová); bez názvov prázdne `Q()`, ktoré
    dopyt nemení (`Q() | x` je `x`)."""
    if not catalog_names:
        return Q()
    return Q(category__in=catalog_names) | Q(subcategory__in=catalog_names)


def _catalog_relevance_cases(catalog_names) -> list:
    """Vráti vetvy relevancie pre uložené názvy katalógu (rovnaká váha ako zhoda kategórie alebo
    podkategórie); bez názvov prázdny zoznam, takže dopyt ostáva rovnaký ako predtým."""
    if not catalog_names:
        return []
    return [
        When(category__in=catalog_names, then=3),
        When(subcategory__in=catalog_names, then=3),
    ]


def capped_count(queryset) -> tuple[int, bool]:
    """Spočíta výsledky max do SEARCH_COUNT_CAP+1 a vráti (count, is_capped).

    LIMIT CAP+1 zastaví počítanie hneď ako je jasné, že výsledkov je viac než CAP,
    takže náklad je ohraničený namiesto plného skenu. Zachováva sémantiku
    `queryset.count()` (vrátane prípadných agregátov/group-by), len ohraničenú.
    """
    counted = queryset[: SEARCH_COUNT_CAP + 1].count()
    if counted > SEARCH_COUNT_CAP:
        return SEARCH_COUNT_CAP, True
    return counted, False


# Index pre smart search synonymá – mapuje slovo (s aj bez diakritiky) na skupinu.
SMART_KEYWORD_INDEX: dict[str, list[str]] = {}
for group in SMART_KEYWORD_GROUPS:
    lowered = [w.lower() for w in group]
    for word in lowered:
        # Mapuj aj diakriticke aj bezdiakriticke verzie na tu istu skupinu.
        SMART_KEYWORD_INDEX[word] = lowered
        no_accents = _remove_diacritics(word)
        SMART_KEYWORD_INDEX[no_accents] = lowered


def build_search_word_groups(words) -> tuple[tuple[str, ...], ...]:
    """Skupiny hľadaných slov pre ponuky: slovo a jeho synonymá zo smart search (nález 389, R95).

    Ponuka musí vyhovieť každej skupine (A medzi slovami); v rámci skupiny stačí jeden výraz
    (ALEBO medzi slovom a jeho synonymami)."""
    return group_search_words(words, SMART_KEYWORD_INDEX)


def _build_only_my_location_filters(location_snapshot):
    """Build the existing profile/card location alternatives for legacy search."""
    user_loc_q = Q()
    skill_loc_q = Q()

    if location_snapshot[0]:
        user_loc_q |= Q(location__icontains=location_snapshot[0])
        skill_loc_q |= Q(location__icontains=location_snapshot[0]) | Q(
            user__location__icontains=location_snapshot[0]
        )
    if location_snapshot[1]:
        user_loc_q |= Q(district__icontains=location_snapshot[1])
        skill_loc_q |= Q(district__icontains=location_snapshot[1]) | Q(
            user__district__icontains=location_snapshot[1]
        )

    return user_loc_q, skill_loc_q


def _build_projection_only_my_location_filters(location_snapshot):
    """Apply the same location alternatives to flattened projection fields."""
    skill_loc_q = Q()

    if location_snapshot[0]:
        skill_loc_q |= Q(skill_location__icontains=location_snapshot[0]) | Q(
            user_location__icontains=location_snapshot[0]
        )
    if location_snapshot[1]:
        skill_loc_q |= Q(skill_district__icontains=location_snapshot[1]) | Q(
            user_district__icontains=location_snapshot[1]
        )

    return skill_loc_q


def _skill_term_q(term, *, projection=False) -> Q:
    """Podmienka jedného výrazu: zhoda v texte karty, v štítkoch alebo v mieste (bez ohľadu na
    diakritiku a veľkosť písmen)."""
    pattern = _build_accent_insensitive_pattern(_sanitize_search_term(term))
    if projection:
        return (
            Q(category__iregex=pattern)
            | Q(subcategory__iregex=pattern)
            | Q(description__iregex=pattern)
            | Q(detailed_description__iregex=pattern)
            | Q(tags_text__icontains=term)
            | Q(skill_location__iregex=pattern)
            | Q(skill_district__iregex=pattern)
            | Q(user_location__iregex=pattern)
            | Q(user_district__iregex=pattern)
        )
    return (
        Q(category__iregex=pattern)
        | Q(subcategory__iregex=pattern)
        | Q(description__iregex=pattern)
        | Q(detailed_description__iregex=pattern)
        | Q(tags__icontains=term)
        | Q(location__iregex=pattern)
        | Q(district__iregex=pattern)
        | Q(user__location__iregex=pattern)
        | Q(user__district__iregex=pattern)
    )


def _build_skill_search_query(
    skill_terms, *, projection=False, catalog_names=(), word_groups=()
):
    """Match sanitized terms across card text and existing location/tag fields.

    `word_groups` (skupiny z `build_search_word_groups`) sú slová hľadaného textu: ponuka musí
    vyhovieť každej skupine (A medzi slovami, nález 389, R95), v skupine stačí slovo alebo
    jeho synonymum. `skill_terms` sú dodatočné výrazy (parametre `location` a `district`), ktoré
    ostávajú alternatívou ALEBO rovnako ako doteraz.

    Uložené názvy katalógu (`catalog_names`, preložený názov z jazyka rozhrania prevedený
    frontendom) sa pridajú ako ďalšia alternatíva, ale porovnávajú sa presne a len s poľami
    `category` a `subcategory`, takže nerozširujú hľadanie v popisoch, štítkoch ani v mieste.
    Frontend ich posiela len pre názov, ktorému vyhoveli všetky zadané slová, preto stačí na
    zhodu celého výrazu aj vtedy, keď uložený (slovenský) text jednotlivé slová neobsahuje.
    """

    def term_q(term):
        return _skill_term_q(term, projection=projection)

    skill_query = Q()
    for term in skill_terms:
        skill_query |= term_q(term)
    skill_query |= all_groups_q(word_groups, term_q)
    skill_query |= catalog_names_q(catalog_names)
    return skill_query


def _apply_skill_geography_filters(qs, *, country_filter, district_filter):
    """Filter cards by their canonical geography, never by owner profile text."""
    if country_filter:
        qs = qs.filter(country_code=country_filter)
    if district_filter:
        qs = qs.filter(district_code=district_filter)
    return qs


def _apply_skill_search_scalar_filters(qs, *, offer_type, price_min, price_max):
    """Constrain card type and optional price bounds without changing ranking."""
    if offer_type == "offer":
        qs = qs.filter(is_seeking=False)
    elif offer_type == "seeking":
        qs = qs.filter(is_seeking=True)

    if price_min is not None:
        qs = qs.filter(price_from__gte=price_min)
    if price_max is not None:
        qs = qs.filter(price_from__lte=price_max)

    return qs


def _slice_page_ids(qs, *, page: int, per_page: int, id_field: str = "id"):
    """
    Slice one page plus one sentinel row to determine whether a next page exists.

    This avoids exact COUNT(*) on the skills branch, which is the main source of
    production latency for dashboard search.
    """

    safe_page = max(int(page or 1), 1)
    safe_per_page = max(int(per_page or 1), 1)
    offset = (safe_page - 1) * safe_per_page
    raw_ids = list(
        qs.values_list(id_field, flat=True)[offset : offset + safe_per_page + 1]
    )
    has_next = len(raw_ids) > safe_per_page
    return raw_ids[:safe_per_page], has_next


def _build_projection_skills_page_qs(
    *,
    viewer_user_id,
    raw_query,
    skill_terms,
    country_filter,
    district_filter,
    offer_type,
    price_min,
    price_max,
    projection_skill_loc_q,
    only_my_location,
    catalog_names=(),
    word_groups=(),
):
    """Return visible projection candidates with unchanged filters and ordering.

    `catalog_names` (uložené názvy katalógu z parametra `catalog_names`) pridajú len zhodu
    s poľami `category` a `subcategory`, vrátane rovnakej váhy relevancie ako pri textovej zhode.
    `word_groups` sú slová hľadaného textu, z ktorých musí vyhovieť každé (nález 389, R95).
    """
    skills_qs = DashboardSkillSearchProjection.objects.filter(
        **searchable_projection_filters()
    )
    skills_qs = skills_qs.exclude(user_id=viewer_user_id)
    skills_qs = skills_qs.filter(is_hidden=False)

    # Názvy katalógu zúžia dopyt aj vtedy, keď `q` (napr. samé čiarky) nedá žiadne hľadané slová.
    if skill_terms or word_groups or catalog_names:
        skills_qs = skills_qs.filter(
            _build_skill_search_query(
                skill_terms,
                projection=True,
                catalog_names=catalog_names,
                word_groups=word_groups,
            )
        )

    skills_qs = _apply_skill_geography_filters(
        skills_qs,
        country_filter=country_filter,
        district_filter=district_filter,
    )

    skills_qs = _apply_skill_search_scalar_filters(
        skills_qs,
        offer_type=offer_type,
        price_min=price_min,
        price_max=price_max,
    )

    if only_my_location and projection_skill_loc_q:
        skills_qs = skills_qs.filter(projection_skill_loc_q)

    if raw_query:
        return skills_qs.annotate(
            relevance=Case(
                When(category__icontains=raw_query, then=3),
                When(subcategory__icontains=raw_query, then=3),
                *_catalog_relevance_cases(catalog_names),
                When(tags_text__icontains=raw_query, then=2),
                When(skill_location__icontains=raw_query, then=1),
                When(skill_district__icontains=raw_query, then=1),
                default=0,
                output_field=IntegerField(),
            )
        ).order_by("-relevance", "-user_is_verified", "-created_at")

    return skills_qs.order_by("-user_is_verified", "-created_at")


def _build_legacy_skills_page_qs(
    *,
    viewer_user,
    raw_query,
    skill_terms,
    country_filter,
    district_filter,
    offer_type,
    price_min,
    price_max,
    skill_loc_q,
    only_my_location,
    catalog_names=(),
    word_groups=(),
):
    """Mirror projection matching/filtering against source cards as a fallback (vrátane `catalog_names`
    a `word_groups`)."""
    skills_qs = OfferedSkill.objects.select_related("user").filter(
        searchable_user_q("user__")
    )
    skills_qs = skills_qs.exclude(user=viewer_user)
    skills_qs = skills_qs.filter(is_hidden=False)

    if skill_terms or word_groups or catalog_names:
        skills_qs = skills_qs.filter(
            _build_skill_search_query(
                skill_terms, catalog_names=catalog_names, word_groups=word_groups
            )
        )

    skills_qs = _apply_skill_geography_filters(
        skills_qs,
        country_filter=country_filter,
        district_filter=district_filter,
    )

    skills_qs = _apply_skill_search_scalar_filters(
        skills_qs,
        offer_type=offer_type,
        price_min=price_min,
        price_max=price_max,
    )

    if only_my_location and skill_loc_q:
        skills_qs = skills_qs.filter(skill_loc_q)

    if raw_query:
        return skills_qs.annotate(
            relevance=Case(
                When(category__icontains=raw_query, then=3),
                When(subcategory__icontains=raw_query, then=3),
                *_catalog_relevance_cases(catalog_names),
                When(tags__icontains=raw_query, then=2),
                When(location__icontains=raw_query, then=1),
                When(district__icontains=raw_query, then=1),
                default=0,
                output_field=IntegerField(),
            )
        ).order_by("-relevance", "-user__is_verified", "-created_at")

    return skills_qs.order_by("-user__is_verified", "-created_at")
