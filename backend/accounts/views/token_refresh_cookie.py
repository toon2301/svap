"""
Token refresh endpoint, ktorý podporuje refresh token aj v HttpOnly cookie.
"""

from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.settings import api_settings as jwt_settings
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings
from django.core.cache import cache
from django.db import DatabaseError, InterfaceError, transaction
from django.utils import timezone
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
import hashlib
import logging
from time import perf_counter

from ..authentication import RotatingRefreshToken
from ..refresh_sessions import session_id_of
from ..services.webpush_subscriptions import refresh_web_push_session

logger = logging.getLogger(__name__)

_GENERIC_INVALID_CREDENTIALS_DETAIL = "Invalid authentication credentials"


class CookieRefreshSerializer(TokenRefreshSerializer):
    """
    Obnova overuje aj vydáva náš token, ktorý nesie odtlačok hesla (nález 469). Nástupcu vydá, len keď sa starý token
    podarilo zneplatniť.
    """

    token_class = RotatingRefreshToken


def _invalid_credentials_response():
    return Response(
        {"detail": _GENERIC_INVALID_CREDENTIALS_DETAIL},
        status=status.HTTP_401_UNAUTHORIZED,
    )


def _refresh_unavailable_response():
    """Výpadok databázy nie je neplatné prihlásenie: cookies ostanú a klient skúsi obnovu neskôr."""
    return Response(
        {"detail": "Token refresh temporarily unavailable"},
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


def _move_push_subscriptions(new_refresh: str) -> None:
    """Odbery push relácie prejdú na nový token; ich chyba obnovu prihlásenia nezastaví."""
    try:
        claims = RefreshToken(new_refresh, verify=False).payload
        refresh_web_push_session(
            user_id=int(claims[jwt_settings.USER_ID_CLAIM]),
            session_id=session_id_of(claims),
            session_jti=claims[jwt_settings.JTI_CLAIM],
        )
    except Exception as exc:
        # ERROR, lebo z varovania Sentry udalosť nevytvorí a zariadenie by bez stopy ostalo bez upozornení.
        # Len typ chyby: text výnimky môže niesť hodnoty z databázy.
        logger.error("Push subscription refresh failed: %s", type(exc).__name__)


def _rl_key(*, ip: str, action: str) -> str:
    # Hash len na skrátenie key; neslúži na kryptografickú bezpečnosť.
    ident = f"ip:{ip}"
    digest = hashlib.md5(ident.encode(), usedforsecurity=False).hexdigest()
    return f"fin_rl:{action}:{digest}"


def _rate_limit_fail_closed(*, ip: str, action: str, max_attempts: int, window_seconds: int):
    """
    Fintech-level: ak limiter (cache) zlyhá, request sa zablokuje (fail-closed).
    Fixed window: max_attempts per window_seconds.
    """
    key = _rl_key(ip=ip, action=action)
    now = timezone.now()
    try:
        data = cache.get(key)
    except Exception as e:
        logger.error("Rate limiter cache.get failed (fail-closed)", exc_info=e)
        return False, None

    if not data or not isinstance(data, dict):
        data = {"attempts": 1, "first_attempt": now}
        try:
            cache.set(key, data, timeout=window_seconds)
        except Exception as e:
            logger.error("Rate limiter cache.set failed (init, fail-closed)", exc_info=e)
            return False, None
        return True, max_attempts - 1

    first = data.get("first_attempt") or now
    attempts = int(data.get("attempts") or 0)

    if (now - first).total_seconds() > window_seconds:
        data = {"attempts": 1, "first_attempt": now}
        try:
            cache.set(key, data, timeout=window_seconds)
        except Exception as e:
            logger.error("Rate limiter cache.set failed (reset, fail-closed)", exc_info=e)
            return False, None
        return True, max_attempts - 1

    if attempts >= max_attempts:
        remaining = 0
        return False, remaining

    data["attempts"] = attempts + 1
    try:
        cache.set(key, data, timeout=window_seconds)
    except Exception as e:
        logger.error("Rate limiter cache.set failed (increment, fail-closed)", exc_info=e)
        return False, None

    return True, max(0, max_attempts - data["attempts"])


def _get_client_ip(request) -> str:
    try:
        from swaply.rate_limiting import get_client_ip

        return (get_client_ip(request) or "").strip() or "unknown"
    except Exception:
        return (request.META.get("REMOTE_ADDR") or "").strip() or "unknown"


def _enforce_refresh_rate_limits(request):
    """
    Limity:
    - 10 pokusov / min / IP (všetky pokusy)
    - 5 zlyhaní / min / IP (počítané pri neplatnom/missing refresh tokene)
    """
    # Rešpektuj globálne toggles (v testoch je rate limit vypnutý)
    if not getattr(settings, "RATE_LIMITING_ENABLED", True) or getattr(
        settings, "RATE_LIMIT_DISABLED", False
    ):
        return None

    ip = _get_client_ip(request)
    ok, remaining = _rate_limit_fail_closed(
        ip=ip, action="token_refresh", max_attempts=10, window_seconds=60
    )
    if ok:
        return None

    try:
        from swaply.audit_logger import AuditLog

        AuditLog.log_security_event(
            event_type="token_refresh_rate_limited",
            details={"scope": "all", "remaining": remaining},
            ip_address=ip,
            user_agent=request.META.get("HTTP_USER_AGENT", ""),
            user=getattr(request, "user", None),
        )
    except Exception:
        pass

    return Response(
        {"detail": "Too many refresh attempts"},
        status=status.HTTP_429_TOO_MANY_REQUESTS,
    )


def _count_failed_refresh_attempt(request, *, reason: str, token_fingerprint: str | None):
    if not getattr(settings, "RATE_LIMITING_ENABLED", True) or getattr(
        settings, "RATE_LIMIT_DISABLED", False
    ):
        return None

    ip = _get_client_ip(request)
    ok, remaining = _rate_limit_fail_closed(
        ip=ip, action="token_refresh_failed", max_attempts=5, window_seconds=60
    )

    try:
        from swaply.audit_logger import AuditLog

        AuditLog.log_security_event(
            event_type="token_refresh_failed",
            details={
                "reason": reason,
                "token_fp": token_fingerprint,
                "remaining_failed_budget": remaining,
            },
            ip_address=ip,
            user_agent=request.META.get("HTTP_USER_AGENT", ""),
            user=getattr(request, "user", None),
        )
    except Exception:
        pass

    if ok:
        return None

    # Neodhaľuj klientovi, že ide o rate-limit (anti-enumeration).
    return _invalid_credentials_response()


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def token_refresh_cookie_view(request):
    """
    Vráti nový access token; pri ROTATE_REFRESH_TOKENS môže vydať aj nový refresh token.
    - Čistý cookie model: použi iba request.COOKIES["refresh_token"]
    - Prístupovú cookie neoveruje: chyba databázy by sa pri tom zmenila na 401 a klient by sa odhlásil.
    - Pri chybe databázy vráti 503; rotácia je jedna transakcia, takže doterajší token platí ďalej.
    """
    rl_resp = _enforce_refresh_rate_limits(request)
    if rl_resp is not None:
        return rl_resp

    refresh_str = None
    try:
        refresh_str = request.COOKIES.get("refresh_token")

        if not refresh_str:
            failed_rl = _count_failed_refresh_attempt(
                request, reason="missing_refresh_cookie", token_fingerprint=None
            )
            if failed_rl is not None:
                return failed_rl
            return _invalid_credentials_response()

        serializer = CookieRefreshSerializer(data={"refresh": refresh_str})
        # Zneplatnenie starého a zápis nástupcu spolu: pri chybe sa nezapíše nič.
        with transaction.atomic():
            serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        access = data.get("access")
        new_refresh_str = data.get("refresh")
        if new_refresh_str:
            # Až po rotácii a vo vlastnej transakcii: v tej istej by sa zámok zacyklil s obnovou hesla.
            _move_push_subscriptions(str(new_refresh_str))

        try:
            from django.contrib.auth import get_user_model
            from rest_framework_simplejwt.tokens import AccessToken

            from .auth import _record_auth_view_timing
            from ..authentication import warm_user_auth_cache_with_timing
            from ..viewer_location_cache import warm_viewer_location_snapshot_cache

            access_token = AccessToken(str(access))
            user_id = int(access_token.get("user_id") or 0)
            if user_id > 0:
                user_model = get_user_model()
                cache_user = (
                    user_model.objects.only(
                        "id",
                        "is_active",
                        "is_staff",
                        "is_superuser",
                        "location",
                        "district",
                    ).get(pk=user_id)
                )
                warm_auth = warm_user_auth_cache_with_timing(cache_user)
                t_viewer0 = perf_counter()
                warm_viewer_ok = warm_viewer_location_snapshot_cache(cache_user)
                warm_viewer_ms = (perf_counter() - t_viewer0) * 1000.0
                _record_auth_view_timing(
                    request,
                    auth_user_cache_warm=float(warm_auth["duration_ms"]),
                    auth_user_cache_warm_ok=1.0 if warm_auth["ok"] else 0.0,
                    auth_user_cache_warm_verify=float(warm_auth["verify_ms"]),
                    auth_user_cache_warm_verify_ok=1.0
                    if warm_auth["verify_ok"]
                    else 0.0,
                    viewer_location_cache_warm=warm_viewer_ms,
                    viewer_location_cache_warm_ok=1.0 if warm_viewer_ok else 0.0,
                )
        except Exception:
            pass

        resp = Response({"status": "ok"}, status=status.HTTP_200_OK)

        # Nastav cookies: access vždy, refresh len ak sme vydali nový
        try:
            from accounts.views.auth import (
                _set_auth_cookies,
                _auth_cookie_kwargs,
                _set_auth_session_headers,
            )

            if access:
                if new_refresh_str:
                    _set_auth_cookies(
                        resp, access=str(access), refresh=str(new_refresh_str)
                    )
                else:
                    # iba access
                    kwargs = _auth_cookie_kwargs()
                    resp.set_cookie(
                        "access_token", str(access), max_age=15 * 60, **kwargs
                    )
        except Exception as e:
            if getattr(settings, "DEBUG", False):
                logger.error(f"Failed to set refresh cookies: {e}")
            else:
                logger.error("Failed to set refresh cookies")

        _set_auth_session_headers(resp)
        return resp
    except (DatabaseError, InterfaceError) as e:
        # Nie je to zlyhaný pokus o prihlásenie: nezapočíta sa a cookies sa nemenia.
        logger.error("Token refresh unavailable: %s", type(e).__name__)
        return _refresh_unavailable_response()
    except Exception as e:
        token_fp = None
        try:
            # Nezaloguj samotný token, len fingerprint
            if refresh_str:
                token_fp = hashlib.sha256(str(refresh_str).encode()).hexdigest()[:12]
        except Exception:
            token_fp = None

        reason = "invalid_refresh_token"
        try:
            msg = (str(e) or "").lower()
            if "expired" in msg:
                reason = "expired_refresh_token"
        except Exception:
            pass

        failed_rl = _count_failed_refresh_attempt(
            request, reason=reason, token_fingerprint=token_fp
        )
        if failed_rl is not None:
            return failed_rl

        log_extra = {"reason": reason}
        expected_auth_failure = isinstance(e, (AuthenticationFailed, InvalidToken, TokenError))
        if expected_auth_failure:
            if getattr(settings, "DEBUG", False):
                logger.warning(f"Token refresh rejected: {e}", extra=log_extra)
            else:
                logger.warning("Token refresh rejected", extra=log_extra)
        elif getattr(settings, "DEBUG", False):
            logger.error(f"Token refresh failed: {e}", extra=log_extra)
        else:
            logger.error("Token refresh failed", extra=log_extra)
        return _invalid_credentials_response()
