"""
Maskovanie tokenov z e-mailových odkazov v udalostiach Sentry (nález 508).

Odkazy na overenie e-mailu, obnovu hesla a zmazanie účtu nesú token v parametri (`?token=`), vo fragmente
(`#token=`) alebo v ceste (`/reset-password/<uid>/<token>`, staršie API). Do udalosti sa dostane cez adresu,
breadcrumbs, správu logu, značku alebo hlavičku, preto sa prechádzajú všetky jej reťazce.

Rovnaké vzory používa `frontend/src/lib/sentryEmailLinkScrubbing.ts`.
"""

import re

# `&amp;` je `&` v HTML tele e-mailu; bez neho by token z fragmentovej adresy v takom reťazci ostal.
_TOKEN_PARAM_RE = re.compile(r"((?:^|[?&#]|&amp;)token=)[^&#\s\"']+")
# Šablóny ciest (`{token}`, `[token]`, `<str:token>`) ostávajú čitateľné.
_RESET_PATH_RE = re.compile(r"(/(?:reset-password|password-reset(?:-verify)?)/[^/\s?#]+/)[^/\s?#\"'{\[<]+")


def scrub_email_link_secrets(value: str) -> str:
    """Nahradí tokeny z odkazov v jednom reťazci textom `:token`."""
    return _RESET_PATH_RE.sub(r"\1:token", _TOKEN_PARAM_RE.sub(r"\1:token", value))


def scrub_sentry_event(value):
    """Kópia udalosti (alebo jej časti) s maskovanými tokenmi vo všetkých reťazcoch."""
    if isinstance(value, str):
        return scrub_email_link_secrets(value)
    if isinstance(value, dict):
        return {key: scrub_sentry_event(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [scrub_sentry_event(item) for item in value]
    return value
