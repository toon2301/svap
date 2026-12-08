"""
Isolated public search endpoint (no coupling to existing search views).
"""

from decimal import Decimal, InvalidOperation

from django.db.models import Avg, Case, Count, ExpressionWrapper, FloatField, IntegerField, Q, Value, When
from django.db.models.functions import Coalesce
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from ..models import OfferedSkill
from ..search_visibility import searchable_user_q
from ..services.user_blocks import exclude_blocked_users
from ..serializers import OfferedSkillSearchSerializer
from .dashboard_views.utils import (
    _build_accent_insensitive_pattern,
    _sanitize_search_term,
    accent_insensitive_contains_q,
)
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
from swaply.rate_limiting import search_rate_limit


def _parse_decimal(value: str | None) -> Decimal | None:
    """Prevedie text na `Decimal`; prázdny alebo neplatný vstup dá `None`."""
    if value is None:
        return None
    s = str(value).strip()
    if not s:
        return None
    try:
        return Decimal(s)
    except (InvalidOperation, ValueError):
        return None


def _invalid_param():
    """Vráti odpoveď 400 s kódom `search_parameter_invalid` (spoločná s ostatnými koncovými bodmi vyhľadávania)."""
    return invalid_search_parameter_response()


@api_view(["GET"])
@permission_classes([AllowAny])
@search_rate_limit
def search_view(request):
    """
    GET /api/auth/search/

    Voliteľný parameter `catalog_names` (JSON pole uložených názvov kategórií a podkategórií;
    nález 388, R92) umožní nájsť ponuku podľa prekladu názvu v jazyku rozhrania: názvy sa porovnávajú
    presne a len s poľami `category` a `subcategory` a použijú sa len spolu s neprázdnym `q`.
    """
    qs = (
        OfferedSkill.objects.filter(is_hidden=False)
        .filter(searchable_user_q("user__"))
        .select_related("user")
        .prefetch_related("images")
        .annotate(
            _avg_rating=Avg("reviews__rating"),
            _reviews_count=Count("reviews", distinct=True),
            _likes_count=Count("offer_likes", distinct=True),
        )
    )
    if request.user and request.user.is_authenticated:
        qs = qs.exclude(user_id=request.user.id)
        qs = exclude_blocked_users(
            qs,
            viewer_user_id=request.user.id,
            user_id_field="user_id",
        )

    # q (max 100)
    q = (request.query_params.get("q") or "").strip()
    if len(q) > SEARCH_MAX_QUERY_LENGTH:
        return search_query_too_long_response()

    try:
        catalog_names = parse_catalog_search_names(
            request.query_params.get("catalog_names")
        )
    except ValueError:
        return _invalid_param()

    # Anti-scraping: prázdny/krátky dotaz bez žiadneho zužujúceho filtra by inak
    # vrátil VŠETKY verejné ponuky. Vyžadujeme aspoň 2 znaky v q ALEBO aspoň jeden
    # aktívny filter (type/user_type/price/min_rating). Inak vrátime prázdny
    # výsledok (rovnaký tvar, status 200) – nie chybu. Pozn.: district sa v tomto
    # endpointe používa len na zoradenie (locality_priority), nie ako filter, preto
    # sám osebe scraping neumožní a do podmienky ho nezahŕňame.
    type_param_raw = (request.query_params.get("type") or "").strip().lower()
    user_type_raw = (request.query_params.get("user_type") or "").strip().lower()
    has_active_filter = (
        type_param_raw in ("offer", "seeking")
        or user_type_raw in ("business", "individual")
        or bool((request.query_params.get("price_min") or "").strip())
        or bool((request.query_params.get("price_max") or "").strip())
        or bool((request.query_params.get("min_rating") or "").strip())
    )
    if len(q) < 2 and not has_active_filter:
        return Response(
            {
                "results": [],
                "total": 0,
                "is_capped": False,
                "page": 1,
                "page_size": 12,
                "total_pages": 0,
            },
            status=status.HTTP_200_OK,
        )

    q_pattern = None
    if q:
        q_pattern = _build_accent_insensitive_pattern(_sanitize_search_term(q))
    if q:
        # Accent-insensitive contains na indexovaných poliach (unaccent_lower na PG,
        # regex fallback na sqlite); detailed_description/tags ostávajú nezmenené.
        qs = qs.filter(
            accent_insensitive_contains_q("category", q)
            | accent_insensitive_contains_q("subcategory", q)
            | accent_insensitive_contains_q("description", q)
            | Q(detailed_description__iregex=q_pattern)
            | Q(tags__icontains=q)
            | catalog_names_q(catalog_names)
        )

    # relevance_score (simple scoring for default sort)
    if q:
        # Zhoda cez uložený názov katalógu sa počíta ako zhoda kategórie alebo podkategórie
        # (jedna podmienka na pole, takže zhoda textom aj názvom neráta body dvakrát).
        subcategory_match = Q(subcategory__iregex=q_pattern)
        category_match = Q(category__iregex=q_pattern)
        if catalog_names:
            subcategory_match |= Q(subcategory__in=catalog_names)
            category_match |= Q(category__in=catalog_names)
        relevance_score = ExpressionWrapper(
            Case(
                When(tags__icontains=q, then=Value(3)),
                default=Value(0),
                output_field=IntegerField(),
            )
            + Case(
                When(subcategory_match, then=Value(2)),
                default=Value(0),
                output_field=IntegerField(),
            )
            + Case(
                When(category_match, then=Value(2)),
                default=Value(0),
                output_field=IntegerField(),
            )
            + Case(
                When(description__iregex=q_pattern, then=Value(1)),
                default=Value(0),
                output_field=IntegerField(),
            )
            + Case(
                When(detailed_description__iregex=q_pattern, then=Value(1)),
                default=Value(0),
                output_field=IntegerField(),
            ),
            output_field=IntegerField(),
        )
        qs = qs.annotate(relevance_score=relevance_score)
    else:
        qs = qs.annotate(relevance_score=Value(0, output_field=IntegerField()))

    # type: offer|seeking
    type_param = (request.query_params.get("type") or "").strip().lower()
    if type_param == "offer":
        qs = qs.filter(is_seeking=False)
    elif type_param == "seeking":
        qs = qs.filter(is_seeking=True)

    # user_type: business|individual
    user_type = (request.query_params.get("user_type") or "").strip().lower()
    if user_type == "business":
        qs = qs.filter(user__user_type="company")
    elif user_type == "individual":
        qs = qs.filter(user__user_type="individual")

    # price_min / price_max
    raw_price_min = request.query_params.get("price_min")
    raw_price_max = request.query_params.get("price_max")
    price_min = _parse_decimal(raw_price_min)
    price_max = _parse_decimal(raw_price_max)
    if raw_price_min is not None and price_min is None:
        return _invalid_param()
    if raw_price_max is not None and price_max is None:
        return _invalid_param()
    if price_min is not None:
        qs = qs.filter(price_from__gte=price_min)
    if price_max is not None:
        qs = qs.filter(price_from__lte=price_max)

    # min_rating (optional param; strict parsing if provided)
    raw_min_rating = request.query_params.get("min_rating")
    min_rating = _parse_decimal(raw_min_rating)
    if raw_min_rating is not None and min_rating is None:
        return _invalid_param()
    # Hodnotenie je v rozsahu 0–5; mimo rozsahu je nezmyselný vstup → 400
    # (konzistentné s ostatnými neplatnými parametrami, žiadny tichý no-op filter).
    if min_rating is not None and (min_rating < 0 or min_rating > 5):
        return _invalid_param()

    # district + locality_priority
    district = (request.query_params.get("district") or "").strip()
    if district:
        qs = qs.annotate(
            locality_priority=Case(
                When(district=district, then=Value(0)),
                default=Value(1),
                output_field=IntegerField(),
            )
        )
    else:
        qs = qs.annotate(locality_priority=Value(1, output_field=IntegerField()))

    raw_sort = request.query_params.get("sort")
    sort = (raw_sort or "").strip().lower()
    sort_provided = raw_sort is not None and str(raw_sort).strip() != ""

    needs_avg_rating = sort == "rating_desc" or min_rating is not None
    if needs_avg_rating:
        qs = qs.annotate(
            _avg_rating=Coalesce(
                Avg("reviews__rating"),
                0.0,
                output_field=FloatField(),
            )
        )
        if min_rating is not None:
            qs = qs.filter(_avg_rating__gte=min_rating)

    # sort whitelist
    if sort == "rating_desc":
        qs = qs.order_by("locality_priority", "-_avg_rating")
    elif sort == "newest":
        qs = qs.order_by("locality_priority", "-created_at")
    elif sort == "price_asc":
        qs = qs.order_by("locality_priority", "price_from", "-created_at")
    elif sort == "price_desc":
        qs = qs.order_by("locality_priority", "-price_from", "-created_at")
    else:
        if sort_provided:
            qs = qs.order_by("locality_priority", "-created_at")
        else:
            qs = qs.order_by("locality_priority", "-relevance_score", "-created_at")

    # pagination: page, page_size
    raw_page = request.query_params.get("page")
    if raw_page is None:
        page = 1
    else:
        try:
            page = int(str(raw_page).strip())
        except Exception:
            return _invalid_param()
        if page < 1:
            page = 1
        if page > 100:
            page = 100

    raw_page_size = request.query_params.get("page_size")
    if raw_page_size is None:
        page_size = 12
    else:
        try:
            page_size = int(str(raw_page_size).strip())
        except Exception:
            return _invalid_param()
        if page_size <= 0:
            return _invalid_param()
    if page_size > 50:
        page_size = 50

    # Capped count: presné do SEARCH_COUNT_CAP, nad ňou is_capped=True a total=CAP
    # ("500+" na frontende). Vyhne sa drahému plnému COUNT(*).
    total, is_capped = capped_count(qs)
    total_pages = (total + page_size - 1) // page_size if total else 0
    if total_pages and page > total_pages:
        page = total_pages

    offset = (page - 1) * page_size
    items = list(qs[offset : offset + page_size])
    offer_ids = [item.id for item in items]
    from .skills import _skills_list_context

    serializer = OfferedSkillSearchSerializer(
        items,
        many=True,
        context={"request": request, **_skills_list_context(request, offer_ids)},
    )

    return Response(
        {
            "results": serializer.data,
            "total": total,
            "is_capped": is_capped,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
        },
        status=status.HTTP_200_OK,
    )

