from channels.middleware import BaseMiddleware
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.db import DatabaseError, InterfaceError
from django.utils.crypto import constant_time_compare
from rest_framework_simplejwt.settings import api_settings as jwt_settings
import logging

from accounts.authentication import (
    PASSWORD_CLAIM,
    SwaplyJWTAuthentication,
    password_fingerprint,
)

# Údaje z overeného tokenu v scope, podľa ktorých consumer pred každou udalosťou znova overí účet.
WS_CLAIMS_KEY = "ws_auth_claims"


def ws_session_user(user_id, claimed):
    """
    Účet, ktorému spojenie WebSocket s týmito údajmi z tokenu stále patrí: je aktívny a má to isté heslo ako pri
    vydaní tokenu (nálezy 492, 456 a 493). Inak `None`, aj pre token bez odtlačku hesla.

    Číta priamo z databázy, bez vyrovnávacej pamäte. Chyby databázy prepustí, aby ich volajúci odlíšil od
    neplatného prihlásenia.
    """
    if user_id is None or claimed is None:
        return None
    user = (
        get_user_model()
        .objects.filter(**{jwt_settings.USER_ID_FIELD: user_id}, is_active=True)
        .only("password", "is_active")
        .first()
    )
    if user is None or not constant_time_compare(
        str(claimed), password_fingerprint(user.password)
    ):
        return None
    return user


def _get_cookie(headers, name: str) -> str | None:
    """Hodnota cookie `name` z hlavičiek ASGI spojenia; `None`, ak chýba alebo sa hlavička nedá prečítať."""
    try:
        cookie_header = None
        for k, v in headers:
            if k == b"cookie":
                cookie_header = v.decode("utf-8", errors="ignore")
                break
        if not cookie_header:
            return None
        parts = [p.strip() for p in cookie_header.split(";") if p.strip()]
        for p in parts:
            if "=" not in p:
                continue
            k, val = p.split("=", 1)
            if k.strip() == name:
                return val.strip()
    except Exception:
        return None
    return None


class JwtAuthMiddleware(BaseMiddleware):
    """
    JWT auth pre WebSocket (Channels).

    Čistý cookie auth model:
    - akceptuj iba cookie `access_token=...`
    """

    def __init__(self, inner):
        """Pripraví overovanie prístupového tokenu; `inner` je aplikácia, ktorá dostane doplnený `scope`."""
        super().__init__(inner)
        self._auth = SwaplyJWTAuthentication()
        self._logger = logging.getLogger(__name__)

    async def __call__(self, scope, receive, send):
        """
        Overí prístupovú cookie a účet z nej ešte pred prijatím spojenia.

        Platné prihlásenie nastaví `scope["user"]` a uloží ID účtu a odtlačok hesla (`WS_CLAIMS_KEY`), podľa ktorých
        consumer účet overuje pred každou udalosťou. Inak ostane anonymný používateľ a dôvod je v `ws_auth_error`,
        pri chybe databázy len jej typ. Spojenie zatvára až consumer.
        """
        scope = dict(scope)
        user = AnonymousUser()
        auth_error = None

        try:
            token = _get_cookie(scope.get("headers") or [], "access_token")

            if token:
                # get_validated_token overí podpis a platnosť tokenu; účet a odtlačok hesla overí
                # dopyt do databázy, preto beží mimo async event loop.
                validated = self._auth.get_validated_token(token)
                claims = (
                    validated.get(jwt_settings.USER_ID_CLAIM),
                    validated.get(PASSWORD_CLAIM),
                )
                account = await database_sync_to_async(ws_session_user)(*claims)
                if account is None:
                    auth_error = "session_not_valid"
                else:
                    user = account
                    scope[WS_CLAIMS_KEY] = claims
            else:
                auth_error = "missing_token"
        except (DatabaseError, InterfaceError) as e:
            user = AnonymousUser()
            # Text chyby databázy môže obsahovať údaje o serveri, do logu ide len typ.
            auth_error = type(e).__name__
        except Exception as e:
            user = AnonymousUser()
            auth_error = f"{type(e).__name__}: {e}"

        scope["user"] = user
        # len pre debug / troubleshooting (nepoužíva sa v produkcii logike)
        scope["ws_auth_error"] = auth_error

        # Debug log v DEV: pomôže zistiť prečo WS končí WSREJECT
        try:
            path = scope.get("path")
            uid = (
                getattr(user, "id", None)
                if getattr(user, "is_authenticated", False)
                else None
            )
            self._logger.info(
                "WS auth: path=%s authenticated=%s user_id=%s error=%s",
                path,
                getattr(user, "is_authenticated", False),
                uid,
                auth_error,
            )
        except Exception:
            pass
        return await super().__call__(scope, receive, send)
