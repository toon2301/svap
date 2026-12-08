from __future__ import annotations

from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from swaply.rate_limiting import api_rate_limit
from accounts.services.user_blocks import BlockedUserInteractionError
from ..models import ConversationParticipant, GroupInvitation
from ..services.groups import (
    create_group_conversation,
    delete_group,
    invite_user_to_group,
    leave_group,
    remove_group_member,
    respond_to_group_invitation,
    update_group_conversation,
)
from . import notification_dispatch
from .messaging_api_errors import group_error_response, invalid_group_action_response
from .serializers import (
    GroupConversationCreateSerializer,
    GroupConversationUpdateSerializer,
    GroupInviteSerializer,
    MessageSerializer,
)
from .view_helpers import (
    _conversation_for_user_or_404,
    _serialize_conversation_for_user,
    unread_payload_for_recipients,
)

User = get_user_model()


def _group_error_response(exc: Exception, *, operation: str):
    """Odpoveď na výnimku skupinovej akcie: blokovanie ide starším kódom, ostatné chyby s `error_code`.

    Blokovaný pár dostane neutrálne `recipient_unavailable` (text dodáva frontend v jazyku rozhrania), ostatné výnimky
    prevedie `group_error_response` (kódy `messaging_*`, neznáme výnimky zaznamená do logov).
    """
    if isinstance(exc, BlockedUserInteractionError):
        return Response(
            {"code": "recipient_unavailable"},
            status=status.HTTP_404_NOT_FOUND,
        )
    return group_error_response(exc, operation=operation)


class GroupConversationCreateView(APIView):
    """Vytvorenie skupinovej konverzácie s pozvánkami pre vybraných používateľov."""

    permission_classes = [IsAuthenticated]

    @method_decorator(api_rate_limit)
    def post(self, request):
        """Vytvorí skupinu (201) a upozorní pozvaných; chyby služby idú cez `_group_error_response`."""
        serializer = GroupConversationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            result = create_group_conversation(
                actor=request.user,
                name=serializer.validated_data["name"],
                invited_user_ids=serializer.validated_data.get("invited_user_ids") or [],
            )
        except Exception as exc:
            return _group_error_response(exc, operation="create_group_conversation")

        data = _serialize_conversation_for_user(
            request=request,
            conversation_id=result.conversation.id,
        )
        notify_ids = ConversationParticipant.objects.filter(
            conversation_id=result.conversation.id,
            status__in=[
                ConversationParticipant.Status.ACTIVE,
                ConversationParticipant.Status.INVITED,
            ],
        ).values_list("user_id", flat=True)
        for participant_id in notify_ids:
            if participant_id != request.user.id:
                notification_dispatch.notify_user(
                    int(participant_id),
                    {
                        "type": "messaging_group_updated",
                        "conversation_id": result.conversation.id,
                    },
                )
        return Response(data, status=status.HTTP_201_CREATED)


class GroupConversationDetailView(APIView):
    """Úprava názvu a zmazanie skupiny; obe akcie smie vykonať len vlastník skupiny."""

    permission_classes = [IsAuthenticated]

    @method_decorator(api_rate_limit)
    def patch(self, request, conversation_id: int):
        """Premenuje skupinu a upozorní jej členov; chyby služby idú cez `_group_error_response`."""
        convo = _conversation_for_user_or_404(conversation_id=conversation_id, user=request.user)
        serializer = GroupConversationUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            result = update_group_conversation(
                conversation=convo,
                actor=request.user,
                name=serializer.validated_data.get("name"),
            )
        except Exception as exc:
            return _group_error_response(exc, operation="update_group_conversation")

        if result.changed:
            event = {
                "type": "messaging_group_updated",
                "conversation_id": result.conversation.id,
            }
            for participant_id in result.participant_user_ids:
                notification_dispatch.notify_user(participant_id, event)

        data = _serialize_conversation_for_user(request=request, conversation_id=conversation_id)
        return Response(data, status=status.HTTP_200_OK)

    @method_decorator(api_rate_limit)
    def delete(self, request, conversation_id: int):
        """Zmaže skupinu (204) a upozorní jej členov; chyby služby idú cez `_group_error_response`."""
        convo = _conversation_for_user_or_404(conversation_id=conversation_id, user=request.user)
        try:
            result = delete_group(conversation=convo, actor=request.user)
        except Exception as exc:
            return _group_error_response(exc, operation="delete_group")

        event = {
            "type": "messaging_group_deleted",
            "conversation_id": conversation_id,
        }
        for participant_id in result.participant_user_ids:
            notification_dispatch.notify_user(participant_id, event)
        return Response(status=status.HTTP_204_NO_CONTENT)


class GroupInviteView(APIView):
    """Pozvanie používateľa do skupiny; pozývať smie len vlastník skupiny."""

    permission_classes = [IsAuthenticated]

    @method_decorator(api_rate_limit)
    def post(self, request, conversation_id: int):
        """Pozve používateľa (201, pri existujúcej čakajúcej pozvánke 200); chyby idú cez `_group_error_response`."""
        convo = _conversation_for_user_or_404(conversation_id=conversation_id, user=request.user)
        serializer = GroupInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        target = get_object_or_404(
            User,
            id=serializer.validated_data["user_id"],
            is_active=True,
            is_public=True,
            is_staff=False,
            is_superuser=False,
        )

        try:
            result = invite_user_to_group(
                conversation=convo,
                actor=request.user,
                invited_user=target,
            )
        except Exception as exc:
            return _group_error_response(exc, operation="invite_user_to_group")

        event = {
            "type": "messaging_message",
            "conversation_id": convo.id,
            "message_id": result.message.id if result.message is not None else None,
            "sender_id": request.user.id,
            "created_at": result.message.created_at.isoformat() if result.message else "",
        }
        unread_by_user = unread_payload_for_recipients(
            conversation_id=convo.id, recipient_user_ids=result.participant_user_ids
        )
        for participant_id in result.participant_user_ids:
            notification_dispatch.notify_user(
                participant_id,
                {**event, **unread_by_user[participant_id]},
            )

        return Response(
            MessageSerializer(result.message, context={"request": request}).data
            if result.message is not None
            else {},
            status=status.HTTP_201_CREATED if result.created else status.HTTP_200_OK,
        )


class GroupInvitationResponseView(APIView):
    """Prijatie alebo odmietnutie pozvánky do skupiny pozvaným používateľom."""

    permission_classes = [IsAuthenticated]

    @method_decorator(api_rate_limit)
    def post(self, request, invitation_id: int, action: str):
        """Prijme (`accept`) alebo odmietne (`decline`) pozvánku; iná akcia dá 400 s kódom `messaging_group_action_invalid`."""
        invitation = get_object_or_404(GroupInvitation, id=invitation_id)
        if action not in {"accept", "decline"}:
            return invalid_group_action_response()
        try:
            result = respond_to_group_invitation(
                invitation=invitation,
                actor=request.user,
                accept=action == "accept",
            )
        except Exception as exc:
            return _group_error_response(exc, operation="respond_to_group_invitation")

        event = {
            "type": "messaging_group_invitation_updated",
            "conversation_id": result.conversation.id,
            "invitation_id": invitation_id,
            "accepted": action == "accept",
        }
        for participant_id in result.participant_user_ids:
            notification_dispatch.notify_user(participant_id, event)
        return Response(
            _serialize_conversation_for_user(
                request=request,
                conversation_id=result.conversation.id,
            ),
            status=status.HTTP_200_OK,
        )


class GroupMemberDetailView(APIView):
    """Odstránenie člena zo skupiny; smie ho vykonať len vlastník skupiny."""

    permission_classes = [IsAuthenticated]

    @method_decorator(api_rate_limit)
    def delete(self, request, conversation_id: int, user_id: int):
        """Odstráni člena alebo pozvaného (204) a upozorní skupinu; chyby služby idú cez `_group_error_response`."""
        convo = _conversation_for_user_or_404(conversation_id=conversation_id, user=request.user)
        try:
            result = remove_group_member(
                conversation=convo,
                actor=request.user,
                user_id=user_id,
            )
        except Exception as exc:
            return _group_error_response(exc, operation="remove_group_member")

        event = {
            "type": "messaging_group_members_updated",
            "conversation_id": conversation_id,
        }
        for participant_id in result.participant_user_ids + (user_id,):
            notification_dispatch.notify_user(participant_id, event)
        return Response(status=status.HTTP_204_NO_CONTENT)


class GroupLeaveView(APIView):
    """Opustenie skupiny aktívnym členom; vlastník skupinu opustiť nemôže."""

    permission_classes = [IsAuthenticated]

    @method_decorator(api_rate_limit)
    def post(self, request, conversation_id: int):
        """Opustí skupinu (200) a upozorní ostatných členov; chyby služby idú cez `_group_error_response`."""
        convo = _conversation_for_user_or_404(conversation_id=conversation_id, user=request.user)
        try:
            result = leave_group(conversation=convo, actor=request.user)
        except Exception as exc:
            return _group_error_response(exc, operation="leave_group")

        event = {
            "type": "messaging_group_members_updated",
            "conversation_id": conversation_id,
        }
        for participant_id in result.participant_user_ids + (request.user.id,):
            notification_dispatch.notify_user(participant_id, event)
        return Response(status=status.HTTP_200_OK)
