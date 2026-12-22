"""
Testy núteného odpojenia WS pri deaktivácii účtu (nález 349, časť WebSocket).

Vzor prebraný z swaply/test/test_ws_security.py – async helper premostený cez
async_to_sync, nie @pytest.mark.asyncio (projekt ho nepoužíva/nemá nastavený).
"""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model

from accounts.consumers import NotificationConsumer
from accounts.realtime import force_disconnect_user

User = get_user_model()


def test_force_disconnect_user_sends_force_logout_to_own_group():
    """Rovnaká skupina (`user_<id>`) a mechanizmus ako notify_user – len iný
    `type`, ktorý consumer smeruje na force_logout() namiesto notify().

    get_channel_layer sa importuje priamo vo funkcii (ako pri notify_user),
    preto sa patchuje na zdroji (channels.layers), nie na accounts.realtime.
    """
    mock_layer = MagicMock()
    mock_layer.group_send = AsyncMock()

    with patch("channels.layers.get_channel_layer", return_value=mock_layer):
        force_disconnect_user(42)

    mock_layer.group_send.assert_called_once_with("user_42", {"type": "force_logout"})


def test_force_disconnect_user_fails_open_without_channel_layer():
    """Chýbajúci channel layer nesmie zhodiť volajúceho (fail-open, rovnako
    ako notify_user)."""
    with patch("channels.layers.get_channel_layer", return_value=None):
        force_disconnect_user(42)  # nesmie zhodiť volajúceho


async def _connect_send_force_logout_and_observe(user):
    """Pripojí sa ako `user`, pošle group_send s `force_logout` do jeho
    skupiny a vráti (connected, prijatá_udalosť_zatvorenia)."""
    communicator = WebsocketCommunicator(
        NotificationConsumer.as_asgi(), "/ws/notifications/"
    )
    communicator.scope["user"] = user
    connected, _ = await communicator.connect()
    if not connected:
        await communicator.disconnect()
        return connected, None

    channel_layer = get_channel_layer()
    await channel_layer.group_send(f"user_{user.id}", {"type": "force_logout"})

    event = await communicator.receive_output(timeout=1)
    await communicator.disconnect()
    return connected, event


@pytest.mark.django_db
def test_force_logout_closes_real_connection_with_4401():
    """End-to-end (reálny in-memory channel layer): group_send s type
    force_logout musí pripojenému klientovi zatvoriť spojenie kódom 4401 –
    rovnakým, aký frontend už vie spracovať (RequestsNotificationsContext)."""
    user = User.objects.create_user(
        username="wsforce", email="wsforce@example.com", password="StrongPass123"
    )

    connected, event = async_to_sync(_connect_send_force_logout_and_observe)(user)

    assert connected is True
    assert event["type"] == "websocket.close"
    assert event["code"] == 4401
