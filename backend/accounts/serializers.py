"""Compatibility exports for account serializers.

Serializers live in domain-specific modules so each file stays small and focused.
Keep importing from accounts.serializers for backwards compatibility.
"""

from .auth_serializers import (
    EmailVerificationSerializer,
    LogoutContextSerializer,
    ResendVerificationSerializer,
    UserLoginSerializer,
    UserRegistrationSerializer,
)
from .notification_serializers import NotificationSerializer
from .offer_serializers import OfferedSkillSearchSerializer, OfferedSkillSerializer
from .profile_serializers import UserProfileSerializer
from .review_serializers import ReviewSerializer
from .skill_request_serializers import (
    SkillRequestCreateSerializer,
    SkillRequestSerializer,
    SkillRequestTerminateSerializer,
)

__all__ = [
    "EmailVerificationSerializer",
    "LogoutContextSerializer",
    "NotificationSerializer",
    "OfferedSkillSearchSerializer",
    "OfferedSkillSerializer",
    "ResendVerificationSerializer",
    "ReviewSerializer",
    "SkillRequestCreateSerializer",
    "SkillRequestSerializer",
    "SkillRequestTerminateSerializer",
    "UserLoginSerializer",
    "UserProfileSerializer",
    "UserRegistrationSerializer",
]
