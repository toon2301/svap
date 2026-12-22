"""
Realtime helpers (Django Channels).

Tento modul držíme malý a bezpečný:
- ak channel layer nie je dostupný, funkcie fail-open (nezhodia request).
"""

import logging

from asgiref.sync import async_to_sync

logger = logging.getLogger(__name__)


def notify_user(user_id: int, event: dict) -> None:
    """
    Pošli event cez WS do groupy pre používateľa.

    event je čistý dict, ktorý sa serializuje do JSON v consumerovi.
    """
    try:
        from channels.layers import get_channel_layer
    except Exception:
        return

    try:
        channel_layer = get_channel_layer()
        if not channel_layer:
            return
        async_to_sync(channel_layer.group_send)(
            f"user_{int(user_id)}",
            {"type": "notify", "event": event},
        )
    except Exception:
        # fail-open: notifikácia je best-effort, nech nespadne API request
        return


def force_disconnect_user(user_id: int) -> None:
    """
    Núteným zatvorením WS spojenia (kód 4401) odhlás všetky zariadenia
    deaktivovaného používateľa naraz (nález 349) – group_send zasiahne
    KAŽDÉ pripojenie v skupine user_<id> (NotificationConsumer.connect()
    robí group_add pre každé pripojenie zvlášť – rovnaký mechanizmus, akým
    notify_user doručuje bežné notifikácie na všetky zariadenia).

    Rovnaký kód 4401 ako bežný auth-reject: frontend už pri ňom skúsi
    obnoviť access token, a keďže refresh token je v tomto bode už
    zablacklistovaný (volá sa až po blacklist_user_tokens –
    schedule_deactivation_side_effects v authentication_helpers.py), obnova
    zlyhá a frontend sa podľa vlastnej logiky znova nepripojí – žiadna zmena
    na frontende nie je potrebná.

    Na rozdiel od notify_user() si zlyhanie ZALOGUJE: volá sa len cez
    transaction.on_commit(..., robust=True), ktoré inak nemá čo
    zachytiť/zalogovať (Django naopak zaloguje samo, len keď funkcia skutočne
    zhodí výnimku).
    """
    try:
        from channels.layers import get_channel_layer
    except Exception as exc:
        logger.warning(
            "Force-disconnect failed (channels import) for user_id=%s: %s",
            user_id,
            exc,
        )
        return

    try:
        channel_layer = get_channel_layer()
        if not channel_layer:
            return
        async_to_sync(channel_layer.group_send)(
            f"user_{int(user_id)}",
            {"type": "force_logout"},
        )
    except Exception as exc:
        logger.warning("Force-disconnect failed for user_id=%s: %s", user_id, exc)
