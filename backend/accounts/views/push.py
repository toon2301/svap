import logging

from django.core.exceptions import ImproperlyConfigured
from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings as jwt_settings

from accounts.api_errors import error_response
from accounts.authentication import SwaplyRefreshToken
from accounts.push_serializers import (
    PushPreferencesSerializer,
    WebPushSubscriptionCreateSerializer,
    WebPushSubscriptionDeleteSerializer,
)
from accounts.refresh_sessions import session_id_of
from accounts.services.settings import (
    get_notification_preferences,
    update_notification_preferences,
)
from accounts.services.webpush_crypto import get_web_push_vapid_public_key
from accounts.services.webpush_subscriptions import (
    delete_web_push_subscriptions_for_session,
    delete_web_push_subscriptions_for_user,
    lock_user_for_web_push,
    upsert_web_push_subscription,
)
from swaply.rate_limiting import api_rate_limit

logger = logging.getLogger(__name__)


def _push_unavailable_response() -> Response:
    """Odpoveď 503, keď push upozornenia nie sú správne nastavené."""
    return Response(
        {"error": "Push notifikácie momentálne nie sú dostupné."},
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def push_vapid_public_key_view(request):
    """Verejný VAPID kľúč na odber push; pri chybnom nastavení vráti 503."""
    try:
        public_key = get_web_push_vapid_public_key()
    except ImproperlyConfigured:
        logger.exception("Web push VAPID public key is not configured correctly")
        return _push_unavailable_response()

    return Response({"public_key": public_key}, status=status.HTTP_200_OK)


def _live_session_token(request, expected_user_id: int):
    """
    Overený refresh token relácie, ktorá odber registruje; `None`, ak nepatrí účtu, pre ktorý frontend registruje,
    alebo je relácia zrušená.

    `expected_user_id` zabráni, aby stará karta po prepnutí účtu priradila zariadenie inému účtu. Refresh cookie
    sa overuje preto, že kópia prístupového tokenu po odhlásení ešte chvíľu platí (nález 459).
    """
    if expected_user_id != request.user.pk:
        return None
    try:
        token = SwaplyRefreshToken(request.COOKIES.get("refresh_token") or "")
    except TokenError:
        return None
    if str(token.get(jwt_settings.USER_ID_CLAIM)) != str(request.user.pk):
        return None
    return token


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def push_subscriptions_view(request):
    """Zaregistruje odber push tohto zariadenia pre prihlásený účet."""
    serializer = WebPushSubscriptionCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {"error": "Neplatné údaje", "details": serializer.errors, "validation_errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    payload = serializer.validated_data["subscription"]

    try:
        with transaction.atomic():
            # Zámok drží od kontroly relácie po zápis, aby medzi ne nevošlo odhlásenie ani obnova hesla (459).
            lock_user_for_web_push(request.user.pk)
            token = _live_session_token(
                request, serializer.validated_data["expected_user_id"]
            )
            if token is None:
                return error_response(
                    "Prihlásenie sa medzitým zmenilo. Skúste to znova.",
                    "push_session_mismatch",
                    status.HTTP_403_FORBIDDEN,
                )
            _, created = upsert_web_push_subscription(
                user=request.user,
                endpoint=payload["endpoint"],
                p256dh=payload["keys"]["p256dh"],
                auth=payload["keys"]["auth"],
                user_agent=request.META.get("HTTP_USER_AGENT", ""),
                device_label=serializer.validated_data.get("device_label", ""),
                session_id=session_id_of(token.payload),
                session_jti=token[jwt_settings.JTI_CLAIM],
            )
    except ValueError as exc:
        return Response(
            {"error": "Neplatné údaje", "details": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )
    except ImproperlyConfigured:
        logger.exception("Web push subscription could not be stored")
        return _push_unavailable_response()

    return Response(
        {"ok": True, "created": created},
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )


# POZN.: POST (nie DELETE) zámerne. Endpoint identifikuje subscription cez
# `endpoint` URL v tele requestu – DELETE s telom je v reálnych prehliadačoch
# nespoľahlivé (request "visí" do timeoutu), POST s telom funguje spoľahlivo
# (rovnaký vzor ako pri zmazaní účtu).
@api_view(["POST"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def push_subscription_current_view(request):
    """Zmaže odber prihláseného účtu s daným `endpoint` (vypnutie push); cudzí odber nezmaže a opakovanie je neškodné."""
    serializer = WebPushSubscriptionDeleteSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {"error": "Neplatné údaje", "details": serializer.errors, "validation_errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        deleted = delete_web_push_subscriptions_for_user(
            user_id=request.user.pk,
            endpoint=serializer.validated_data["endpoint"],
        )
    except ValueError:
        return Response(
            {"error": "Neplatné údaje", "details": serializer.errors, "validation_errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    return Response(
        {"ok": True, "deleted": bool(deleted)},
        status=status.HTTP_200_OK,
    )


def _logout_push_endpoint(request):
    """Platná adresa odberu z tela odhlásenia; `None`, ak ju telo nemá alebo sa nedá prečítať."""
    try:
        serializer = WebPushSubscriptionDeleteSerializer(
            data={"endpoint": request.data.get("push_endpoint")}
        )
        return serializer.validated_data["endpoint"] if serializer.is_valid() else None
    except Exception:
        return None


def remove_push_subscription_on_logout(request, refresh_token) -> bool:
    """
    Zruší odbery push odhlasovanej relácie aj odber tohto zariadenia (nálezy 459, 485 až 487).

    Odbery viazané na reláciu overeného refresh tokenu sa zmažú aj bez adresy od prehliadača. S `push_endpoint`
    sa zmaže aj odber zariadenia, ktorý nepatrí inej živej relácii. Volá sa po zneplatnení tokenu a chybu
    nevyhodí. `False` znamená, že sa odbery zmazať nepodarilo; volajúci rozhodne, či sa odhlásenie má zopakovať.
    """
    try:
        delete_web_push_subscriptions_for_session(
            user_id=int(refresh_token[jwt_settings.USER_ID_CLAIM]),
            session_id=session_id_of(refresh_token.payload),
            endpoint=_logout_push_endpoint(request),
        )
    except Exception as exc:
        # Stačí typ chyby: endpoint je tajná adresa zariadenia a do logu nepatrí.
        logger.warning(
            "Push subscription removal on logout failed: %s", type(exc).__name__
        )
        return False
    return True


def remove_push_subscriptions_of_replaced_session(claims) -> None:
    """Zmaže odbery relácie, ktorú v prehliadači nahrádza prihlásenie alebo overenie e-mailu (nálezy 485, 488)."""
    try:
        delete_web_push_subscriptions_for_session(
            user_id=int(claims[jwt_settings.USER_ID_CLAIM]),
            session_id=session_id_of(claims),
        )
    except Exception as exc:
        logger.warning(
            "Push subscription removal for replaced session failed: %s",
            type(exc).__name__,
        )


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def push_preferences_view(request):
    """
    GET: všetkých sedem volieb upozornení (dva hlavné vypínače a päť kategórií).

    PATCH: zmena ľubovoľnej podmnožiny z nich; každý neznámy kľúč požiadavku
    odmietne (400) a nič sa neuloží. Odpoveď má vždy všetkých sedem hodnôt.
    """
    if request.method == "GET":
        return Response(
            get_notification_preferences(request.user),
            status=status.HTTP_200_OK,
        )

    serializer = PushPreferencesSerializer(data=request.data, partial=True)
    if not serializer.is_valid():
        # `invalid_data`: ten istý kód a veta ako pri prihlásení, profile a všeobecnej obálke chýb (nález 385, časť 5H).
        return Response(
            {
                "error": "Neplatné údaje",
                "error_code": "invalid_data",
                "details": serializer.errors,
                "validation_errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    preferences = update_notification_preferences(
        request.user, **serializer.validated_data
    )
    return Response(preferences, status=status.HTTP_200_OK)
