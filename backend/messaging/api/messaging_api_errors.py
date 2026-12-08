"""Chybové odpovede správ s kódom (nález 385, časť 5D).

Text ostáva po slovensky ako doteraz (s diakritikou a bez anglických viet, R98); popri ňom ide `error_code`,
podľa ktorého frontend ukáže preklad v jazyku rozhrania (`apiErrors.<kód>` v katalógoch `frontend/messages`).
Patria sem skupinové konverzácie (`group_views.py`), pripnutie správy, konverzácia so sebou a zdieľanie ponuky
alebo profilu v správe. Kódy štyroch obmedzení počtu požiadaviek pre správy sú v `swaply/rate_limiting.py`.

Staršie odpovede s poľom `code` (`recipient_unavailable`, `message_request_pending` a ďalšie) ostávajú: ich text dodáva
volajúci vo frontende v jazyku rozhrania. Texty výnimiek (`str(exc)`) sa používateľovi neukazujú: neznáma výnimka sa
zaznamená do logov servera a používateľ dostane všeobecnú vetu s kódom `messaging_action_failed`.
"""

from __future__ import annotations

import logging

from rest_framework import status

from accounts.api_errors import error_response
from ..services.group_common import (
    MAX_GROUP_PARTICIPANTS,
    CannotInviteSelf,
    ConversationNotGroup,
    GroupLimitExceeded,
    GroupNameRequired,
    InvitationNotPending,
    NotActiveGroupMember,
    NotGroupOwner,
)

logger = logging.getLogger(__name__)

# Texty `ValueError`, ktoré služby skupín vyvolajú, keď konverzácia alebo pozvánka zmizne medzi vyhľadaním v pohľade a
# zámkom v službe (súbeh dvoch požiadaviek, napríklad zmazanie skupiny počas odpovede na pozvánku).
GROUP_NOT_FOUND_TEXT = "Conversation not found."
INVITATION_NOT_FOUND_TEXT = "Invitation not found."


def group_error_response(exc: Exception):
    """Odpoveď s kódom pre výnimku skupinovej akcie (vytvorenie, úprava, pozvanie, členstvo, zmazanie).

    Známe výnimky služieb skupín (`GroupServiceError` a podtriedy) a `ValueError` zo zámku konverzácie alebo pozvánky
    dostanú vlastný kód a text po slovensky, stavy ostávajú ako doteraz (400 a 403). Akúkoľvek inú výnimku (chyba v
    kóde alebo v databáze) zaznamená do logov servera aj s pôvodnou výnimkou a trasovaním a používateľ dostane len
    všeobecnú vetu `messaging_action_failed`, nie text výnimky.
    """
    if isinstance(exc, GroupNameRequired):
        return error_response(
            "Názov skupiny je povinný.",
            "messaging_group_name_required",
            status.HTTP_400_BAD_REQUEST,
        )
    if isinstance(exc, GroupLimitExceeded):
        return error_response(
            f"Skupina môže mať maximálne {MAX_GROUP_PARTICIPANTS} účastníkov.",
            "messaging_group_limit_exceeded",
            status.HTTP_400_BAD_REQUEST,
            params={"max": MAX_GROUP_PARTICIPANTS},
        )
    if isinstance(exc, CannotInviteSelf):
        return error_response(
            "Nemôžete pozvať samého seba.",
            "messaging_group_invite_self",
            status.HTTP_400_BAD_REQUEST,
        )
    if isinstance(exc, InvitationNotPending):
        return error_response(
            "Pozvánka už nie je čakajúca.",
            "messaging_group_invitation_not_pending",
            status.HTTP_400_BAD_REQUEST,
        )
    if isinstance(exc, NotGroupOwner):
        return error_response(
            "Nemáte oprávnenie.",
            "messaging_group_owner_required",
            status.HTTP_403_FORBIDDEN,
        )
    if isinstance(exc, (ConversationNotGroup, NotActiveGroupMember)):
        return error_response(
            "Nemáte prístup.",
            "messaging_group_access_denied",
            status.HTTP_403_FORBIDDEN,
        )
    if isinstance(exc, ValueError) and str(exc) == GROUP_NOT_FOUND_TEXT:
        return error_response(
            "Skupina už neexistuje.",
            "messaging_group_not_found",
            status.HTTP_400_BAD_REQUEST,
        )
    if isinstance(exc, ValueError) and str(exc) == INVITATION_NOT_FOUND_TEXT:
        return error_response(
            "Pozvánka už neexistuje.",
            "messaging_group_invitation_not_found",
            status.HTTP_400_BAD_REQUEST,
        )
    # Neznáma výnimka: do odpovede ide všeobecná veta, pôvodná výnimka sa zaznamená do logov servera.
    logger.error(
        "Neočakávaná chyba pri akcii so skupinou správ",
        exc_info=exc,
        extra={"exception_type": type(exc).__name__},
    )
    return error_response(
        "Akciu sa nepodarilo dokončiť. Skúste to prosím znova.",
        "messaging_action_failed",
        status.HTTP_400_BAD_REQUEST,
    )


def invalid_group_action_response():
    """Odpoveď 400 s kódom `messaging_group_action_invalid` pre inú akciu než `accept` a `decline` pri pozvánke.

    Rozhranie posiela len platné akcie, takže odpoveď vyvolá ručne upravená adresa alebo priame volanie API.
    """
    return error_response(
        "Neplatná akcia.",
        "messaging_group_action_invalid",
        status.HTTP_400_BAD_REQUEST,
    )


def pinned_message_deleted_response():
    """Odpoveď 400 s kódom `messaging_pin_deleted_message`: zmazanú správu nie je možné pripnúť.

    Používateľ ju vidí, keď správu, ktorú práve pripína, medzitým niekto zmazal pre všetkých.
    """
    return error_response(
        "Zmazanú správu nie je možné pripnúť.",
        "messaging_pin_deleted_message",
        status.HTTP_400_BAD_REQUEST,
    )


def self_conversation_response():
    """Odpoveď 400 s kódom `messaging_self_conversation`: konverzáciu so sebou nie je možné začať.

    Rozhranie ponúka správu len inému používateľovi, takže odpoveď vyvolá ručne upravená adresa alebo priame volanie API.
    """
    return error_response(
        "Nemôžete začať konverzáciu sami so sebou.",
        "messaging_self_conversation",
        status.HTTP_400_BAD_REQUEST,
    )


def shared_offer_unavailable_response():
    """Odpoveď 404 s kódom `messaging_shared_offer_unavailable`: zdieľaná ponuka už nie je dostupná.

    Text je zámerne neutrálny a blokovanie nespomína, aby sa z neho nedalo zistiť, že ponuku vylúčilo blokovanie.
    Odpoveď vznikne len v súbehu, keď ponuka alebo vzťah dvoch používateľov zmizne po vyhľadaní ponuky v pohľade;
    skrytú, zmazanú alebo vopred zablokovanú ponuku odmietne pohľad všeobecným 404 (časť 5J).
    """
    return error_response(
        "Ponuka už nie je dostupná.",
        "messaging_shared_offer_unavailable",
        status.HTTP_404_NOT_FOUND,
    )


def shared_profile_unavailable_response():
    """Odpoveď 404 s kódom `messaging_shared_profile_unavailable`: zdieľaný profil už nie je dostupný.

    Text je zámerne neutrálny a blokovanie nespomína (rovnako ako pri ponuke). Odpoveď vznikne len v súbehu, keď profil
    alebo vzťah používateľov zmizne po vyhľadaní profilu v pohľade; inak dáva pohľad všeobecné 404 (časť 5J).
    """
    return error_response(
        "Profil už nie je dostupný.",
        "messaging_shared_profile_unavailable",
        status.HTTP_404_NOT_FOUND,
    )
