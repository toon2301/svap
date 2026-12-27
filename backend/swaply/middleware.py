"""
Custom middleware pre Swaply
"""

import logging
import time
from django.http import JsonResponse
from django.conf import settings
from django.utils.deprecation import MiddlewareMixin
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import exception_handler
from django.middleware.csrf import CsrfViewMiddleware
from django.http import HttpResponseForbidden

from accounts.request_account import AccountMismatch
from swaply.sentry_reporting import (
    capture_reportable_exception,
    log_handled_api_exception,
)

logger = logging.getLogger(__name__)


ROUTINE_API_AUTH_STATUSES = frozenset({401, 403})
CRITICAL_API_4XX_RESPONSES = frozenset()


def _normalize_request_path(path: str) -> str:
    normalized = (path or "").split("?", 1)[0] or "/"
    return normalized if normalized.endswith("/") else f"{normalized}/"


def is_api_request(request) -> bool:
    path = _normalize_request_path(str(getattr(request, "path", "") or ""))
    return path.startswith("/api/")


def is_critical_api_4xx_response(request, status_code: int) -> bool:
    if status_code < 400 or status_code >= 500 or request is None:
        return False

    method = str(getattr(request, "method", "") or "").upper()
    path = _normalize_request_path(str(getattr(request, "path", "") or ""))
    return (method, path, status_code) in CRITICAL_API_4XX_RESPONSES


def should_report_api_error_to_sentry(request, status_code: int) -> bool:
    if status_code >= 500:
        return True
    if status_code < 400:
        return False
    if status_code < 500 and is_critical_api_4xx_response(request, status_code):
        return True
    if is_api_request(request) and status_code in ROUTINE_API_AUTH_STATUSES:
        return False
    return False


class ServerTimingMiddleware:
    """
    Adds Server-Timing and X-App-Duration-Ms headers.

    Purpose: help diagnose where latency is spent in production (backend vs proxy/network),
    without logging sensitive data.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Initialize timing bucket on the underlying Django request.
        # DRF wraps it into rest_framework.request.Request in views, so storing here
        # ensures we can read it back in middleware.
        try:
            if not isinstance(getattr(request, "_server_timing", None), dict):
                request._server_timing = {}
        except Exception:
            pass

        t0 = time.perf_counter()
        response = self.get_response(request)
        dur_ms = (time.perf_counter() - t0) * 1000.0
        try:
            # Allow views / decorators to contribute their own timings via request._server_timing (ms).
            parts = []
            try:
                extra = getattr(request, "_server_timing", None)
                if isinstance(extra, dict):
                    for k, v in extra.items():
                        if not k:
                            continue
                        try:
                            fv = float(v)
                        except Exception:
                            continue
                        if fv < 0:
                            continue
                        parts.append(f"{k};dur={fv:.1f}")
            except Exception:
                pass

            parts.append(f"app;dur={dur_ms:.1f}")
            entry = ", ".join(parts)
            existing = None
            try:
                existing = response.headers.get("Server-Timing")
            except Exception:
                existing = response.get("Server-Timing")
            if existing:
                response["Server-Timing"] = f"{existing}, {entry}"
            else:
                response["Server-Timing"] = entry
            response["X-App-Duration-Ms"] = str(int(dur_ms))
        except Exception:
            # fail-open: never break responses
            pass
        return response


class GlobalErrorHandlingMiddleware(MiddlewareMixin):
    """
    Middleware pre centrálny error handling
    """

    def process_exception(self, request, exception):
        """
        Zachytáva všetky neodchytané výnimky
        """
        debug = getattr(settings, "DEBUG", False)
        is_api = is_api_request(request)

        # API errors are handled here (JsonResponse), so Sentry must be told explicitly.
        # Non-API errors return None and are reported by DjangoIntegration.
        if is_api:
            capture_reportable_exception(exception, request)

        # V produkcii neloguj user_agent ani celé exception/traceback (môže obsahovať PII).
        if debug:
            logger.exception(
                "Unhandled exception: %s",
                exception,
                extra={
                    "request_path": request.path,
                    "request_method": request.method,
                    "user_id": (
                        getattr(request.user, "id", None)
                        if hasattr(request, "user")
                        else None
                    ),
                },
            )
        else:
            logger.info(
                "Unhandled exception",
                extra={
                    "request_path": request.path,
                    "request_method": request.method,
                    "user_id": (
                        getattr(request.user, "id", None)
                        if hasattr(request, "user")
                        else None
                    ),
                    "exception_type": exception.__class__.__name__,
                },
            )

        # Ak je to API request, vráť JSON response. `error` je text po slovensky a `error_code` kód pre preklad vo
        # frontende (`apiErrors.server_error`, nález 412); bez neho by sa v inom jazyku ukázala anglická veta.
        if is_api:
            return JsonResponse(
                {
                    "error": "Došlo k neočakávanej chybe. Skúste to znovu neskôr.",
                    "error_code": "server_error",
                    "message": "Došlo k neočakávanej chybe. Skúste to znovu neskôr.",
                    "code": "INTERNAL_ERROR",
                    "timestamp": str(timezone.now()),
                },
                status=500,
            )

        # Pre ostatné requesty, nechaj Django spracovať chybu
        return None


def custom_exception_handler(exc, context):
    """
    Custom exception handler pre DRF.

    Chyby, ktoré DRF vie spracovať (400, 401, 403, 404, 405 a ďalšie), zabalí do jednotnej obálky s textom `error` po
    slovensky a kódom `error_code` (`invalid_data` pri 400, inak `request_failed`), podľa ktorého frontend ukáže
    preklad v jazyku rozhrania. Neočakávané chyby (iné než `APIException`, `Http404` a `PermissionDenied`) vráti ako
    `None` a spracuje ich `GlobalErrorHandlingMiddleware`.
    """
    # Získaj štandardnú response
    response = exception_handler(exc, context)

    if response is not None:
        request = context.get("request")
        report_to_sentry = should_report_api_error_to_sentry(request, response.status_code)
        debug = getattr(settings, "DEBUG", False)

        if report_to_sentry:
            capture_reportable_exception(exc, request)
            log_handled_api_exception(
                exc,
                request,
                debug=debug,
                response_status=response.status_code,
                response_data=response.data if debug else None,
            )
        elif debug:
            logger.info(
                "Expected API Error: %s",
                exc,
                extra={
                    "request_path": request.path if request else "unknown",
                    "request_method": request.method if request else "unknown",
                    "user_id": (
                        getattr(request.user, "id", None)
                        if request and hasattr(request, "user")
                        else None
                    ),
                    "response_status": response.status_code,
                    "response_data": response.data,
                },
            )
        else:
            logger.info(
                "Expected API Error",
                extra={
                    "request_path": request.path if request else "unknown",
                    "request_method": request.method if request else "unknown",
                    "user_id": (
                        getattr(request.user, "id", None)
                        if request and hasattr(request, "user")
                        else None
                    ),
                    "response_status": response.status_code,
                    "exception_type": exc.__class__.__name__,
                },
            )

        # Jednotný error tvar (Shape V+): "error" je VŽDY ľudský string.
        # "message" ponechávame ako alias pre spätnú kompatibilitu (FE číta oboje).
        # "validation_errors" sa plní vždy pri 400 (nie len v DEBUG), aby na ňom
        # frontend vedel zobraziť chyby polí aj v produkcii; "details" len v DEBUG.
        # "error_code" (nález 385, časť 5J, R112) je kód pre preklad vo frontende (`apiErrors.<kód>`): `invalid_data` pri
        # 400 a `request_failed` pri ostatných stavoch (404, 403, 405 a ďalšie); bez neho by sa v inom jazyku než
        # slovenčina ukázal slovenský text. Staršie pole "code" (trieda HTTP chyby, napr. NOT_FOUND) ostáva bez zmeny.
        # Dva doslovné slovníky (nie premenná) sú zámer: strážny test katalógov prekladov číta kód aj text z doslovného
        # slovníka odpovede.
        extra = {
            "code": get_error_code(response.status_code),
            "details": response.data if settings.DEBUG else None,
            "timestamp": str(timezone.now()),
        }

        if response.status_code == 400 and isinstance(response.data, dict):
            extra["validation_errors"] = response.data

        if isinstance(exc, AccountMismatch):
            # Karta s iným účtom sa podľa kódu načíta znova (nález 480).
            return Response(
                {
                    "error": "Prihlásenie sa medzitým zmenilo. Stránka sa obnoví.",
                    "error_code": "account_mismatch",
                    "message": "Prihlásenie sa medzitým zmenilo. Stránka sa obnoví.",
                    **extra,
                },
                status=response.status_code,
            )

        if response.status_code == 400:
            return Response(
                {
                    "error": "Neplatné údaje",
                    "error_code": "invalid_data",
                    "message": "Neplatné údaje",
                    **extra,
                },
                status=response.status_code,
            )
        return Response(
            {
                "error": "Došlo k chybe pri spracovaní požiadavky",
                "error_code": "request_failed",
                "message": "Došlo k chybe pri spracovaní požiadavky",
                **extra,
            },
            status=response.status_code,
        )

    return response


def get_error_code(status_code):
    """
    Mapuje HTTP status kódy na naše error kódy
    """
    error_codes = {
        400: "VALIDATION_ERROR",
        401: "UNAUTHORIZED",
        403: "FORBIDDEN",
        404: "NOT_FOUND",
        405: "METHOD_NOT_ALLOWED",
        429: "RATE_LIMITED",
        500: "INTERNAL_ERROR",
        502: "BAD_GATEWAY",
        503: "SERVICE_UNAVAILABLE",
    }
    return error_codes.get(status_code, "UNKNOWN_ERROR")


class SecurityHeadersMiddleware(MiddlewareMixin):
    """
    Middleware pre bezpečnostné hlavičky
    """

    def process_response(self, request, response):
        # Pridaj bezpečnostné hlavičky
        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        response["Referrer-Policy"] = "strict-origin-when-cross-origin"
        # Z historických dôvodov ponecháme X-XSS-Protection kvôli kompatibilite testov
        response["X-XSS-Protection"] = "1; mode=block"

        # HSTS len pre secure požiadavky
        try:
            if request.is_secure():
                response["Strict-Transport-Security"] = (
                    "max-age=31536000; includeSubDomains; preload"
                )
        except Exception:
            pass

        # Neprepíš CORS hlavičky – spravuje ich django-cors-headers
        return response


def _csrf_validation_target(*args, **kwargs):
    """
    Zámerne NON-exempt callback pre CsrfViewMiddleware.process_view.

    DRF `@api_view` views sú označené `csrf_exempt=True`, takže keby sme do
    CsrfViewMiddleware.process_view odovzdali reálny view, validácia by sa
    PRESKOČILA (kontrolovala by sa len prítomnosť tokenu, nie jeho zhoda).
    Tento prázdny, ne-exempt callback zabezpečí, že Django CSRF token reálne
    overí (double-submit: hlavička/forma vs. secret v cookie + Origin check).
    """
    return None


class EnforceCSRFMiddleware(MiddlewareMixin):
    """
    Middleware, ktorý vynúti CSRF aj pre API volania, ak sú konfigurované tak, aby CSRF vyžadovali.
    Umožňuje vypnúť v testoch cez nastavenie.
    """

    def __init__(self, get_response):
        super().__init__(get_response)
        self._csrf_mw = CsrfViewMiddleware(get_response)

    def process_request(self, request):
        from django.conf import settings

        if getattr(settings, "CSRF_ENFORCE_API", True) is False:
            return None
        # Vlastné vynucovanie uplatňuj len pre API cesty; ostatné nech rieši štandardný CsrfViewMiddleware
        if not getattr(request, "path", "").startswith("/api/"):
            return None
        return self._csrf_mw.process_request(request)

    def process_view(self, request, callback, callback_args, callback_kwargs):
        from django.conf import settings

        # V testoch alebo ak je špeciálne vypnuté, nespúšťaj
        if getattr(settings, "CSRF_ENFORCE_API", True) is False:
            return None
        # Uplatni len pre API cesty; pre admin a iné ne-API cesty nechaj defaultný CsrfViewMiddleware
        if not getattr(request, "path", "").startswith("/api/"):
            return None
        # Vynucujeme iba pre metódy, ktoré modifikujú stav – validáciu nech robí CsrfViewMiddleware (form token alebo header)
        if request.method in ("POST", "PUT", "PATCH", "DELETE"):
            # Pre API akceptuj CSRF token z hlavičky alebo cookies
            header_token = request.META.get("HTTP_X_CSRFTOKEN") or request.META.get(
                "HTTP_X_CSRF_TOKEN"
            )
            cookie_token = request.COOKIES.get("csrftoken")

            if not header_token and not cookie_token:
                return HttpResponseForbidden("CSRF token missing")

            # DÔLEŽITÉ: odovzdávame _csrf_validation_target (non-exempt), NIE pôvodný
            # `callback` – ten je u DRF views csrf_exempt a CsrfViewMiddleware by
            # validáciu preskočil. Takto sa token reálne overí (zhoda + Origin).
            return self._csrf_mw.process_view(
                request, _csrf_validation_target, (), {}
            )
        return None
