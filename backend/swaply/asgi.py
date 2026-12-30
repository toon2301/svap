"""
ASGI config for swaply project.

It exposes the ASGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/asgi/
"""

import os
import logging

from django.core.asgi import get_asgi_application
from django.core.handlers.asgi import ASGIHandler
from django.core.signals import request_finished
from django.db import connections

logger = logging.getLogger(__name__)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "swaply.settings")

# HTTP aplikácia (Django)
django_asgi_app = get_asgi_application()


def close_db_connections_after_http_request(**kwargs):
    """Po HTTP požiadavke pod daphne zavrie databázové spojenia jej vlákna (nález 497).

    Django pod ASGI spracuje každú požiadavku vo vlastnom vlákne, takže trvalé spojenie
    (`DB_CONN_MAX_AGE`) sa nikdy nepoužije znova a ostávalo otvorené, až kým databáza neprestala
    prijímať ďalšie. Gunicorn (WSGI) tento modul nenačíta a WebSocket tento signál neposiela.
    """
    for connection in connections.all(initialized_only=True):
        # Spojenie v rozrobenej transakcii sa nezatvára (napr. testy Djanga).
        if not connection.in_atomic_block:
            connection.close()


request_finished.connect(
    close_db_connections_after_http_request,
    sender=ASGIHandler,
    dispatch_uid="swaply.asgi.close_db_connections",
)

try:
    from channels.routing import ProtocolTypeRouter, URLRouter
    from channels.security.websocket import OriginValidator
    from swaply.routing import websocket_urlpatterns
    from swaply.ws_auth import JwtAuthMiddleware
    from swaply.ws_origins import get_websocket_allowed_origins

    logger.info("✅ Channels loaded successfully - WebSocket support enabled")
    logger.info(f"📡 WebSocket routes: {len(websocket_urlpatterns)} pattern(s)")

    # CSWSH ochrana: over Origin hlavičku PRED autentifikáciou. Povolené originy
    # vychádzajú z CORS_ALLOWED_ORIGINS / FRONTEND_ORIGIN (frontend domény), nie
    # z ALLOWED_HOSTS – inak by sa cross-site FE spojenie odmietlo.
    allowed_ws_origins = get_websocket_allowed_origins()
    logger.info(f"🔒 WebSocket allowed origins: {allowed_ws_origins}")
    websocket_application = OriginValidator(
        JwtAuthMiddleware(URLRouter(websocket_urlpatterns)),
        allowed_ws_origins,
    )

    application = ProtocolTypeRouter(
        {
            "http": django_asgi_app,
            "websocket": websocket_application,
        }
    )
    logger.info("🚀 ASGI application initialized with HTTP + WebSocket support")
except Exception as e:
    # Fail-open: ak Channels nie je dostupné, nech aspoň beží HTTP.
    logger.error(f"❌ Channels failed to load: {e}", exc_info=True)
    logger.warning("⚠️  Falling back to HTTP-only (no WebSocket support)")
    application = django_asgi_app
