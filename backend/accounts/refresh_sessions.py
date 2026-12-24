"""
Relácie obnovovacích tokenov (nálezy 466 a 471).

Relácia je reťaz refresh tokenov z jedného prihlásenia. Rotácia prenáša claimy `sid` (`jti` prvého tokenu) a `sst`
(čas začiatku v ms). Ukončenie relácie zapíše do blacklistu všetky jej živé tokeny a v cache nechá značku, ktorú
overí aj token vydaný rotáciou bežiacou súbežne so zápisom.
"""

import logging

from django.core.cache import cache
from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.settings import api_settings as jwt_settings
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import RefreshToken

logger = logging.getLogger(__name__)

SESSION_ID_CLAIM = "sid"
SESSION_START_CLAIM = "sst"


def session_id_of(claims) -> str | None:
    """Identita relácie. Token spred nasadenia `sid` nemá: reláciou je jeho `jti` a nástupcovia ho zdedia."""
    return claims.get(SESSION_ID_CLAIM) or claims.get(jwt_settings.JTI_CLAIM)


def _marker_key(user_id, session_id) -> str:
    """Kľúč cache pre ukončenú reláciu."""
    return f"revoked_session:{user_id}:{session_id}"


def session_is_revoked(user_id, session_id) -> bool:
    """Či bola relácia ukončená. Pri nedostupnej cache platí len databázový blacklist."""
    try:
        return cache.get(_marker_key(user_id, session_id)) is not None
    except Exception as exc:
        logger.warning("Session marker check failed: %s", type(exc).__name__)
        return False


def _mark_session_revoked(user_id, session_id) -> None:
    """Zapíše značku na celú životnosť refresh tokenu; zlyhanie cache zápis do databázy nezastaví."""
    try:
        cache.set(
            _marker_key(user_id, session_id),
            True,
            timeout=int(jwt_settings.REFRESH_TOKEN_LIFETIME.total_seconds()),
        )
    except Exception as exc:
        logger.warning("Session marker write failed: %s", type(exc).__name__)


def _belongs_to_session(row, session_id) -> bool:
    """
    Či uložený token patrí relácii. Token z prihlásenia SimpleJWT uloží ešte bez claimov, jeho `jti` je však `sid`;
    rotované tokeny `sid` nesú. Token sme vydali sami, preto sa pri čítaní neoveruje.
    """
    if row.jti == session_id:
        return True
    try:
        return RefreshToken(row.token, verify=False).get(SESSION_ID_CLAIM) == session_id
    except Exception:
        return False


def end_session(claims) -> None:
    """
    Zneplatní reláciu, ktorej refresh token má tieto claimy, aj s tokenmi, ktoré z nej vydala rotácia v inej karte.

    Značka v cache sa zapíše prvá, aby ju videla aj rotácia bežiaca súbežne. Zápis do databázy je jedna atomická
    dávka (`ignore_conflicts` znesie súbežné ukončenie); jeho chybu dostane volajúci.
    """
    user_id = claims.get(jwt_settings.USER_ID_CLAIM)
    session_id = session_id_of(claims)
    if user_id is None or session_id is None:
        return
    _mark_session_revoked(user_id, session_id)
    with transaction.atomic():
        live = OutstandingToken.objects.filter(
            user_id=user_id,
            expires_at__gt=timezone.now(),
            blacklistedtoken__isnull=True,
        ).only("id", "jti", "token")
        BlacklistedToken.objects.bulk_create(
            [
                BlacklistedToken(token=row)
                for row in live
                if _belongs_to_session(row, session_id)
            ],
            ignore_conflicts=True,
        )
