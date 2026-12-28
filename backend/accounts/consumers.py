import json
import logging

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth.models import AnonymousUser

from swaply.ws_auth import WS_CLAIMS_KEY, ws_session_user

logger = logging.getLogger(__name__)


class NotificationConsumer(AsyncWebsocketConsumer):
    """
    Spojenie WebSocket jedného prihláseného zariadenia; doručuje mu udalosti skupiny `user_<id>` jeho účtu.

    Pred každou udalosťou sa účet a heslo overia znova. Ak kontrola už vidí zmenené heslo alebo deaktivovaný
    účet, udalosť sa nedoručí a spojenie sa zavrie. Udalosť, ktorej kontrola prebehla tesne pred zápisom zmeny,
    sa ešte môže doručiť.
    """

    # Po zatvorení spojenia serverom sa ďalšie udalosti z kanála zahadzujú.
    _closing = False

    async def connect(self):
        """Prijme len prihlásené spojenie a zaradí ho do skupiny účtu; ostatné zavrie kódom 4401."""

        # Channels `scope` je dict, nie objekt – user je uložený pod kľúčom 'user'
        user = self.scope.get("user")
        if (
            not user
            or isinstance(user, AnonymousUser)
            or not getattr(user, "is_authenticated", False)
        ):
            # Debug prečo auth zlyhal (nastavené v JwtAuthMiddleware)
            try:
                logger.warning(
                    "WS reject: unauthenticated. path=%s error=%s",
                    self.scope.get("path"),
                    self.scope.get("ws_auth_error"),
                )
            except Exception:
                pass
            await self.close(code=4401)
            return

        self.user_id = int(user.id)
        self.group_name = f"user_{self.user_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        """Vyradí spojenie zo skupiny účtu; chybu pri tom ignoruje, spojenie sa aj tak končí."""
        try:
            if hasattr(self, "group_name"):
                await self.channel_layer.group_discard(
                    self.group_name, self.channel_name
                )
        except Exception:
            return

    async def notify(self, event):
        """
        Doručí udalosť zo skupiny účtu, ak ju spojenie ešte smie dostať; inak spojenie zavrie.

        Účet a heslo sa overia pred každým doručením (nálezy 492, 456 a 493). Vynútené odpojenie sa môže stratiť a po
        obnove hesla ani po deaktivácii v administrácii sa neposiela, ochrana od neho nezávisí.
        """
        if self._closing:
            return
        close_code = await self._delivery_close_code()
        if close_code is not None:
            await self._close_from_server(close_code)
            return
        payload = event.get("event") or {}
        await self.send(text_data=json.dumps(payload))

    async def _delivery_close_code(self):
        """Kód, ktorým treba spojenie zavrieť namiesto doručenia udalosti; `None`, ak ju smie dostať."""
        claims = self.scope.get(WS_CLAIMS_KEY)
        if claims is None:
            return 4401
        try:
            account = await database_sync_to_async(ws_session_user)(*claims)
        except Exception as exc:
            logger.error("WS delivery check unavailable: %s", type(exc).__name__)
            # 1011 server poslať nesmie; na kód mimo 4401 sa klient pripojí znova s odstupom.
            return 4503
        return None if account is not None else 4401

    async def _close_from_server(self, code):
        """
        Zavrie spojenie kódom `code`.

        Najprv ho označí ako zatvorené, aby udalosti, ktoré z kanála ešte prídu, už nič neoverovali ani neposielali.
        """
        self._closing = True
        await self.close(code=code)

    async def force_logout(self, event):
        """Ukončí spojenie deaktivovaného účtu (nález 349) kódom 4401 –
        rovnakým ako bežný auth-reject vyššie. Frontend naň už reaguje
        (reconnect po refreshi), ktorý so zablacklistovaným tokenom zlyhá
        (realtime.py)."""

        await self._close_from_server(4401)
