"""
Pamäťová cache blacklistu prístupových tokenov, zneplatnenie tokenov a účinky deaktivácie účtu
(vyčlenené z authentication.py kvôli dĺžke).

Triedy (SwaplyJWTAuthentication/SwaplyRefreshToken) ostávajú v authentication.py a tieto helpery
odtiaľ importujú.
"""

import logging
import os
import threading
import time
from collections import OrderedDict

logger = logging.getLogger(__name__)


def _env_int(name: str, default: int) -> int:
    """int() z env s fallbackom – nečíselná hodnota nesmie zhodiť import (Railway)."""
    raw = os.getenv(name)
    if raw is None or str(raw).strip() == "":
        return default
    try:
        return int(str(raw).strip())
    except ValueError:
        logger.warning("Invalid %s=%r; using default %s", name, raw, default)
        return default


_BLACKLIST_CACHE_TTL_SECONDS = _env_int("AUTH_BLACKLIST_CACHE_TTL_SECONDS", 60)
_BLACKLIST_CACHE_MAX = _env_int("AUTH_BLACKLIST_CACHE_MAX", 20000)
_BLACKLIST_CACHE_LOCK = threading.Lock()
_BLACKLIST_CACHE: "OrderedDict[str, tuple[float, bool]]" = OrderedDict()


def _bl_cache_get(jti: str) -> bool | None:
    """Výsledok kontroly blacklistu pre `jti` z pamäte procesu.

    `None`, ak tam nie je, vypršal alebo je táto cache vypnutá.
    """
    if _BLACKLIST_CACHE_TTL_SECONDS <= 0 or _BLACKLIST_CACHE_MAX <= 0:
        return None
    now = time.time()
    key = str(jti)
    with _BLACKLIST_CACHE_LOCK:
        item = _BLACKLIST_CACHE.get(key)
        if not item:
            return None
        exp, val = item
        if exp < now:
            try:
                _BLACKLIST_CACHE.pop(key, None)
            except Exception:
                pass
            return None
        try:
            _BLACKLIST_CACHE.move_to_end(key)
        except Exception:
            pass
        return bool(val)


def _bl_cache_set(jti: str, val: bool) -> None:
    """Uloží výsledok kontroly pre `jti`; nad kapacitou zahodí najdlhšie nepoužité."""
    if _BLACKLIST_CACHE_TTL_SECONDS <= 0 or _BLACKLIST_CACHE_MAX <= 0:
        return
    now = time.time()
    key = str(jti)
    with _BLACKLIST_CACHE_LOCK:
        _BLACKLIST_CACHE[key] = (now + float(_BLACKLIST_CACHE_TTL_SECONDS), bool(val))
        try:
            _BLACKLIST_CACHE.move_to_end(key)
        except Exception:
            pass
        while len(_BLACKLIST_CACHE) > _BLACKLIST_CACHE_MAX:
            try:
                _BLACKLIST_CACHE.popitem(last=False)
            except Exception:
                break


def blacklist_user_tokens(user_id: int | None) -> None:
    """
    Best-effort zneplatnenie všetkých živých refresh tokenov používateľa.

    DB zápis – volať priamo (nie cez transaction.on_commit), aby pri rollbacku
    okolitej transakcie zanikol spolu so zvyškom zmeny. Zdieľané medzi
    account_deletion.py (anonymize_user), UserQuerySet.update() (nález 349)
    a obnovou hesla cez e-mail (nález 457).

    Zneplatní len tokeny, ktoré ešte nevypršali a nie sú v blackliste: vypršaný
    token odmietne už samotná kontrola platnosti, takže zápis by nič nezmenil,
    a tabuľka outstanding tokenov sa nečistí (rastie s každým obnovením). Zápis
    je jedna dávka (`ignore_conflicts`, takže je idempotentný aj voči súbežnému
    zápisu), cena teda nezávisí od počtu starých záznamov.

    Beží vo vlastnom `atomic()`: vo väčšej transakcii (anonymize_user,
    UserQuerySet.update()) z neho vznikne savepoint a zlyhanie zápisu sa vráti
    späť len tu. `bulk_create` sám savepoint nerobí – bez neho by prehltnutá
    výnimka označila celú okolitú transakciu na vrátenie a zmena účtu by sa
    pri jej konci potichu stratila. Prístupové (access) tokeny sa do blacklistu
    nezapisujú: HTTP aj WebSocket ich po deaktivácii účtu či zmene hesla odmietnu
    pri čítaní účtu z databázy (nálezy 454 a 492).
    """

    if not user_id:
        return

    try:
        from django.db import transaction
        from django.utils import timezone
        from rest_framework_simplejwt.token_blacklist.models import (
            BlacklistedToken,
            OutstandingToken,
        )

        with transaction.atomic():
            live_token_ids = list(
                OutstandingToken.objects.filter(
                    user_id=user_id,
                    expires_at__gt=timezone.now(),
                    blacklistedtoken__isnull=True,
                ).values_list("pk", flat=True)
            )
            BlacklistedToken.objects.bulk_create(
                [BlacklistedToken(token_id=pk) for pk in live_token_ids],
                ignore_conflicts=True,
            )
    except Exception as exc:
        logger.warning("Token blacklist failed for user_id=%s: %s", user_id, exc)


def schedule_ws_disconnect(user_id: int | None) -> None:
    """
    Zaregistruje nútené odpojenie WebSocketu deaktivovaného účtu AŽ PO úspešnom
    commite okolitej transakcie (nález 349): pri rollbacku deaktivácie by inak
    o spojenie prišiel používateľ, ktorého účet ostal aktívny. `robust=True`:
    zlyhanie odpojenia Django zaloguje a nezruší ostatné on_commit úlohy.
    """

    if not user_id:
        return

    from django.db import transaction

    from .realtime import force_disconnect_user

    transaction.on_commit(lambda: force_disconnect_user(user_id), robust=True)
