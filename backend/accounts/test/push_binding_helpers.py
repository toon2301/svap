"""Spoločná pomôcka testov push: väzba odberu na skutočnú reláciu (nález 485)."""

from accounts.authentication import SwaplyRefreshToken
from accounts.refresh_sessions import session_id_of


def nova_relacia(user):
    """Nová relácia účtu (ako po prihlásení): argumenty väzby pre `upsert_web_push_subscription`."""
    token = SwaplyRefreshToken.for_user(user)
    return {"session_id": session_id_of(token.payload), "session_jti": token["jti"]}
