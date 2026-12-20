"""
Global public search endpoint:
- returns both users and offers
- isolated from existing /api/auth/search/ implementation
"""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.db.models import Avg, Case, Count, IntegerField, Q, Value, When
from rest_framework import serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from swaply.rate_limiting import search_rate_limit

from ..models import OfferedSkill
from ..search_visibility import searchable_user_q
from ..services.user_blocks import exclude_blocked_users
from ..serializers import OfferedSkillSearchSerializer
from .search_api_errors import (
    SEARCH_MAX_QUERY_LENGTH,
    invalid_search_parameter_response,
    search_query_too_long_response,
)
from .search_query_builders import (
    capped_count,
    catalog_names_q,
    parse_catalog_search_names,
)
from .search_word_groups import company_with_name_q, user_name_term_q
from .dashboard_views.utils import (
    _build_accent_insensitive_pattern,
    _sanitize_search_term,
    accent_insensitive_contains_q,
)

User = get_user_model()

DEFAULT_USERS_PAGE_SIZE = 24
MAX_USERS_PAGE_SIZE = 50
DEFAULT_OFFERS_PAGE_SIZE = 20
MAX_OFFERS_PAGE_SIZE = 50
MAX_Q_LEN = SEARCH_MAX_QUERY_LENGTH


class SearchUserResultSerializer(serializers.ModelSerializer):
    """Jeden používateľ vo výsledkoch globálneho vyhľadávania: meno, slug, lokalita, sociálne siete a fotka."""

    display_name = serializers.CharField(read_only=True)
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "display_name",
            "slug",
            "user_type",
            "location",
            "district",
            "is_verified",
            "avatar_url",
            "facebook",
            "instagram",
            "linkedin",
            "youtube",
        ]

    def get_avatar_url(self, obj):
        """Vráti úplnú adresu fotky používateľa, alebo `None`, keď fotku nemá alebo sa nedá načítať."""
        try:
            if getattr(obj, "avatar", None) and hasattr(obj.avatar, "url"):
                request = self.context.get("request")
                url = obj.avatar.url
                return request.build_absolute_uri(url) if request else url
        except Exception:
            return None
        return None


def _split_terms(q: str) -> list[str]:
    """Rozdelí hľadaný výraz na slová (čiarka sa berie ako medzera)."""
    return [term for term in q.replace(",", " ").split() if term]


def _parse_page_param(val: str | None, default: int = 1) -> int:
    """Prevedie číslo stránky z adresy na celé číslo od 1; neplatná hodnota dá `default`."""
    try:
        n = int(val or default)
        return max(1, n)
    except (TypeError, ValueError):
        return default


def _parse_page_size(val: str | None, default: int, max_val: int) -> int:
    """Prevedie veľkosť stránky z adresy na celé číslo od 1 do `max_val`; neplatná hodnota dá `default`."""
    try:
        n = int(val or default)
        return min(max_val, max(1, n))
    except (TypeError, ValueError):
        return default


@api_view(["GET"])
@permission_classes([AllowAny])
@search_rate_limit
def global_search_view(request):
    """
    GET /api/auth/search/global/?q=...&users_page=1&users_page_size=24&offers_page=1&offers_page_size=8

    Optional params: users_page, users_page_size, offers_page, offers_page_size, include_offers (default true)

    Voliteľný parameter `catalog_names` (JSON pole uložených názvov kategórií a podkategórií; nález
    388, R92) umožní nájsť ponuku podľa prekladu názvu v jazyku rozhrania: názvy sa porovnávajú
    presne a len s poľami `category` a `subcategory` ponúk, vyhľadávanie používateľov sa nemení.
    """
    q = (request.query_params.get("q") or "").strip()
    if len(q) > MAX_Q_LEN:
        return search_query_too_long_response(MAX_Q_LEN)

    try:
        catalog_names = parse_catalog_search_names(
            request.query_params.get("catalog_names")
        )
    except ValueError:
        return invalid_search_parameter_response()

    if not q:
        return Response(
            {
                "users": [],
                "offers": [],
                "users_count": 0,
                "offers_count": 0,
                "users_is_capped": False,
                "offers_is_capped": False,
                "users_total_pages": 0,
                "users_page": 1,
            },
            status=status.HTTP_200_OK,
        )

    users_page = _parse_page_param(request.query_params.get("users_page"), 1)
    users_page_size = _parse_page_size(
        request.query_params.get("users_page_size"),
        DEFAULT_USERS_PAGE_SIZE,
        MAX_USERS_PAGE_SIZE,
    )
    include_offers = str(request.query_params.get("include_offers", "true")).lower() not in ("false", "0")
    q_pattern = _build_accent_insensitive_pattern(_sanitize_search_term(q))

    terms = _split_terms(q)

    # =========================
    # Users search (public + active only)
    # =========================
    users_qs = User.objects.filter(searchable_user_q())
    viewer_user_id = (
        request.user.id
        if getattr(request.user, "is_authenticated", False)
        else None
    )
    users_qs = exclude_blocked_users(
        users_qs,
        viewer_user_id=viewer_user_id,
    )
    if terms:
        uq = Q()
        for term in terms:
            term_pattern = _build_accent_insensitive_pattern(_sanitize_search_term(term))
            uq |= (
                user_name_term_q(term)
                | accent_insensitive_contains_q("slug", term)
                | Q(location__iregex=term_pattern)
                | Q(district__iregex=term_pattern)
            )
        users_qs = users_qs.filter(uq)

    # `username` sa do zhody ani relevancie nezapočítava (nález 435): po premenovaní ostáva navždy pôvodné
    # (pri Google prihlásení časť emailu pred @), takže by vyhľadávanie vracalo zastarané/súkromné údaje.
    # Meno sa berie podľa typu účtu (nález 440): firma s názvom podľa `company_name`, ostatní podľa mena a
    # priezviska; zastaraný `first_name` firmy sa nečíta, zhodne s filtrom vyššie.
    firma_s_nazvom = company_with_name_q()
    users_qs = users_qs.annotate(
        relevance=Case(
            When(slug__iregex=q_pattern, then=Value(3)),
            When(firma_s_nazvom & Q(company_name__iregex=q_pattern), then=Value(3)),
            When(~firma_s_nazvom & Q(first_name__iregex=q_pattern), then=Value(2)),
            When(~firma_s_nazvom & Q(last_name__iregex=q_pattern), then=Value(2)),
            When(location__iregex=q_pattern, then=Value(1)),
            When(district__iregex=q_pattern, then=Value(1)),
            default=Value(0),
            output_field=IntegerField(),
        )
    ).order_by("-relevance", "-is_verified", "-updated_at")

    users_count, users_is_capped = capped_count(users_qs)
    users_total_pages = max(1, (users_count + users_page_size - 1) // users_page_size)
    page = min(users_page, users_total_pages)
    offset = (page - 1) * users_page_size
    users = list(users_qs[offset : offset + users_page_size])
    users_data = SearchUserResultSerializer(
        users, many=True, context={"request": request}
    ).data

    # =========================
    # Offers search (optional, for tab "all" preview)
    # =========================
    offers_data = []
    offers_count = 0
    offers_is_capped = False

    if include_offers:
        offers_page = _parse_page_param(request.query_params.get("offers_page"), 1)
        offers_page_size = _parse_page_size(
            request.query_params.get("offers_page_size"),
            DEFAULT_OFFERS_PAGE_SIZE,
            MAX_OFFERS_PAGE_SIZE,
        )
        offers_qs = (
            OfferedSkill.objects.filter(is_hidden=False)
            .filter(searchable_user_q("user__"))
            .select_related("user")
            .prefetch_related("images")
        )
        if q:
            offers_qs = offers_qs.filter(
                accent_insensitive_contains_q("category", q)
                | accent_insensitive_contains_q("subcategory", q)
                | accent_insensitive_contains_q("description", q)
                | Q(detailed_description__iregex=q_pattern)
                | Q(tags__icontains=q)
                | catalog_names_q(catalog_names)
            )
        # Zhoda cez uložený názov katalógu sa počíta ako zhoda kategórie alebo podkategórie
        # (jedna podmienka na pole, takže zhoda textom aj názvom neráta body dvakrát).
        subcategory_match = Q(subcategory__iregex=q_pattern)
        category_match = Q(category__iregex=q_pattern)
        if catalog_names:
            subcategory_match |= Q(subcategory__in=catalog_names)
            category_match |= Q(category__in=catalog_names)
        offers_qs = offers_qs.annotate(
            _avg_rating=Avg("reviews__rating"),
            _reviews_count=Count("reviews", distinct=True),
            _likes_count=Count("offer_likes", distinct=True),
            relevance_score=(
                Case(When(tags__icontains=q, then=Value(3)), default=Value(0), output_field=IntegerField())
                + Case(
                    When(subcategory_match, then=Value(2)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
                + Case(When(category_match, then=Value(2)), default=Value(0), output_field=IntegerField())
                + Case(
                    When(description__iregex=q_pattern, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
                + Case(
                    When(detailed_description__iregex=q_pattern, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
            )
        ).order_by("-relevance_score", "-created_at")
        if request.user and request.user.is_authenticated:
            offers_qs = offers_qs.exclude(user_id=request.user.id)
            offers_qs = exclude_blocked_users(
                offers_qs,
                viewer_user_id=request.user.id,
                user_id_field="user_id",
            )
        offers_count, offers_is_capped = capped_count(offers_qs)
        offers_total_pages = max(1, (offers_count + offers_page_size - 1) // offers_page_size)
        op = min(offers_page, offers_total_pages)
        ooffset = (op - 1) * offers_page_size
        offers = list(offers_qs[ooffset : ooffset + offers_page_size])
        offer_ids = [offer.id for offer in offers]
        from .skills import _skills_list_context

        offers_data = OfferedSkillSearchSerializer(
            offers,
            many=True,
            context={"request": request, **_skills_list_context(request, offer_ids)},
        ).data

    return Response(
        {
            "users": users_data,
            "offers": offers_data,
            "users_count": users_count,
            "offers_count": offers_count,
            "users_is_capped": users_is_capped,
            "offers_is_capped": offers_is_capped,
            "users_total_pages": users_total_pages,
            "users_page": page,
        },
        status=status.HTTP_200_OK,
    )

