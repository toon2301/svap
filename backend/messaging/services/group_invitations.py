"""Pozvánky do skupiny: vytvorenie pozvánky a reakcia (accept/decline)."""
from __future__ import annotations

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from accounts.services.notifications import create_group_invitation_notification
from accounts.services.user_blocks import (
    ensure_user_interaction_allowed,
    lock_users_and_ensure_interaction_allowed,
)

from ..models import Conversation, ConversationParticipant, GroupInvitation, Message
from .group_common import (
    MAX_GROUP_PARTICIPANTS,
    CannotInviteSelf,
    GroupInvitationResult,
    GroupLimitExceeded,
    GroupMutationResult,
    InvitationNotPending,
    NotActiveGroupMember,
    _active_or_invited_count,
    _active_participant_user_ids,
    _create_system_message,
    _ensure_group,
    ensure_group_owner,
)
from .push_enqueue import schedule_message_push_delivery


def invite_user_to_group(
    *,
    conversation: Conversation,
    actor,
    invited_user,
    already_locked: bool = False,
) -> GroupInvitationResult:
    """Pozve používateľa do skupiny alebo vráti jeho existujúcu čakajúcu pozvánku."""
    if int(actor.id) == int(invited_user.id):
        raise CannotInviteSelf("Cannot invite yourself.")

    def _perform() -> GroupInvitationResult:
        """Overí členstvo a vybaví pozvanie v uzamknutej skupine."""
        _ensure_group(conversation)
        # Len owner skupiny smie pozývať. Vynucujeme to aj na service vrstve
        # (nielen na API), aby permission check neobišiel žiadny vstupný bod.
        ensure_group_owner(conversation=conversation, user_id=actor.id)

        existing_participant = (
            ConversationParticipant.objects.select_for_update()
            .filter(conversation=conversation, user=invited_user)
            .first()
        )
        if existing_participant and existing_participant.status in (
            ConversationParticipant.Status.ACTIVE,
            ConversationParticipant.Status.INVITED,
        ):
            existing_invitation = (
                GroupInvitation.objects.select_for_update(of=("self",))
                .filter(
                    conversation=conversation,
                    invited_user=invited_user,
                    status=GroupInvitation.Status.PENDING,
                )
                .select_related("message")
                .first()
            )
            if existing_invitation:
                return GroupInvitationResult(
                    invitation=existing_invitation,
                    message=existing_invitation.message,
                    participant_user_ids=_active_participant_user_ids(conversation=conversation)
                    + (invited_user.id,),
                    created=False,
                )
            raise InvitationNotPending("User is already in the group.")

        if _active_or_invited_count(conversation=conversation) >= MAX_GROUP_PARTICIPANTS:
            raise GroupLimitExceeded("Group cannot have more than 50 participants.")

        participant_defaults = {
            "role": ConversationParticipant.Role.MEMBER,
            "status": ConversationParticipant.Status.INVITED,
            "left_at": None,
        }
        if existing_participant:
            for field, value in participant_defaults.items():
                setattr(existing_participant, field, value)
            existing_participant.save(update_fields=["role", "status", "left_at"])
        else:
            ConversationParticipant.objects.create(
                conversation=conversation,
                user=invited_user,
                **participant_defaults,
            )

        now = timezone.now()
        invitation = GroupInvitation.objects.create(
            conversation=conversation,
            invited_user=invited_user,
            invited_by=actor,
            status=GroupInvitation.Status.PENDING,
        )
        message = Message.objects.create(
            conversation=conversation,
            sender=actor,
            text="",
            message_type=Message.Type.GROUP_INVITATION,
            metadata={
                "invitation_id": invitation.id,
                "invited_user_id": invited_user.id,
                "invited_by_id": actor.id,
            },
            created_at=now,
        )
        invitation.message = message
        invitation.save(update_fields=["message", "updated_at"])
        conversation.last_message_at = now
        conversation.save(update_fields=["last_message_at", "updated_at"])

        recipient_user_ids = tuple(
            sorted(set(_active_participant_user_ids(conversation=conversation) + (invited_user.id,)))
        )
        create_group_invitation_notification(invitation=invitation, actor=actor)
        schedule_message_push_delivery(message_id=message.id, recipient_user_ids=recipient_user_ids)
        return GroupInvitationResult(
            invitation=invitation,
            message=message,
            participant_user_ids=recipient_user_ids,
        )

    if already_locked:
        ensure_user_interaction_allowed(
            first_user_id=actor.id,
            second_user_id=invited_user.id,
        )
        return _perform()
    with transaction.atomic():
        lock_users_and_ensure_interaction_allowed(
            first_user_id=actor.id,
            second_user_id=invited_user.id,
        )
        conversation = (
            Conversation.objects.select_for_update()
            .filter(id=conversation.id)
            .first()
        )
        if conversation is None:
            raise ValueError("Conversation not found.")
        return _perform()


def respond_to_group_invitation(*, invitation: GroupInvitation, actor, accept: bool) -> GroupMutationResult:
    # Participants are set at invitation creation and never reassigned, so the
    # ids on the caller-provided instance are safe to use for the user lock
    # taken below (same field access pattern as lock_skill_request_for_transition).
    invited_by_id = invitation.invited_by_id
    invited_user_id = invitation.invited_user_id

    with transaction.atomic():
        # Lock the user pair before the invitation row, matching the lock
        # order create_user_block uses, and re-check the block state as a
        # second guard against a block created concurrently with this response
        # (the invitation is already cancelled on block, so this mainly closes
        # the race window between that cancellation and an in-flight accept).
        lock_users_and_ensure_interaction_allowed(
            first_user_id=invited_by_id,
            second_user_id=invited_user_id,
        )
        invitation = (
            GroupInvitation.objects.select_for_update()
            .select_related("conversation", "invited_user", "invited_by")
            .filter(id=invitation.id)
            .first()
        )
        if invitation is None:
            raise ValueError("Invitation not found.")
        if invitation.invited_user_id != actor.id:
            raise NotActiveGroupMember("Only the invited user can respond.")
        if invitation.status != GroupInvitation.Status.PENDING:
            raise InvitationNotPending("Invitation is not pending.")

        conversation = (
            Conversation.objects.select_for_update()
            .filter(id=invitation.conversation_id)
            .first()
        )
        if conversation is None:
            raise ValueError("Conversation not found.")
        _ensure_group(conversation)

        participant = (
            ConversationParticipant.objects.select_for_update()
            .filter(conversation=conversation, user=actor)
            .first()
        )
        if participant is None:
            raise NotActiveGroupMember("Invitation participant is missing.")

        now = timezone.now()
        invitation.status = (
            GroupInvitation.Status.ACCEPTED if accept else GroupInvitation.Status.DECLINED
        )
        invitation.responded_at = now
        invitation.save(update_fields=["status", "responded_at", "updated_at"])

        participant.status = (
            ConversationParticipant.Status.ACTIVE if accept else ConversationParticipant.Status.REMOVED
        )
        participant.left_at = None if accept else now
        participant.save(update_fields=["status", "left_at"])

        text = (
            f"{actor.display_name or actor.username} prijal/a pozvánku do skupiny."
            if accept
            else f"{actor.display_name or actor.username} odmietol/a pozvánku do skupiny."
        )
        message = _create_system_message(
            conversation=conversation,
            actor=actor,
            text=text,
            metadata={"event": "group_invitation_accepted" if accept else "group_invitation_declined"},
        )
        recipient_user_ids = _active_participant_user_ids(conversation=conversation)
        schedule_message_push_delivery(message_id=message.id, recipient_user_ids=recipient_user_ids)
        return GroupMutationResult(
            conversation=conversation,
            participant_user_ids=recipient_user_ids,
        )


def close_open_group_invitations_for_blocked_pair(
    *, blocker_id: int, blocked_user_id: int
) -> int:
    """Cancel pending group invitations between a blocked pair.

    Mirrors close_open_skill_requests_for_blocked_pair: the caller must hold
    both user rows locked (create_user_block does this before calling here),
    so this only needs to serialize against the invitation rows themselves.
    Existing active members are untouched — only invitations still awaiting a
    response are affected.
    """
    if blocker_id == blocked_user_id:
        return 0

    pair_filter = Q(invited_by_id=blocker_id, invited_user_id=blocked_user_id) | Q(
        invited_by_id=blocked_user_id,
        invited_user_id=blocker_id,
    )
    invitations = list(
        GroupInvitation.objects.select_for_update(of=("self",))
        .filter(pair_filter, status=GroupInvitation.Status.PENDING)
        .order_by("pk")
    )
    if not invitations:
        return 0

    now = timezone.now()
    for invitation in invitations:
        invitation.status = GroupInvitation.Status.CANCELLED
        invitation.responded_at = now
        invitation.save(update_fields=["status", "responded_at", "updated_at"])

        ConversationParticipant.objects.filter(
            conversation_id=invitation.conversation_id,
            user_id=invitation.invited_user_id,
            status=ConversationParticipant.Status.INVITED,
        ).update(status=ConversationParticipant.Status.REMOVED, left_at=now)

    return len(invitations)
