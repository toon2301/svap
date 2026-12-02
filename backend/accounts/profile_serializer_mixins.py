"""
Mixiny pre UserProfileSerializer (vyčlenené z profile_serializers.py kvôli dĺžke).

- ProfileComputedFieldsMixin: SerializerMethodField gettery + timing helper.
- ProfilePrivacyMixin: to_representation (object-aware privacy filter pre non-ownerov).
- ProfileValidationMixin: per-field validate_* + globálna validate(); od nálezu 385 (4. oblasť) je v
  `profile_validation_mixin.py` kvôli dĺžke súboru a odtiaľto sa len znovu exportuje.

Field-deklarácie a Meta ostávajú na UserProfileSerializer (DRF metaclass zbiera
declared fields len z tried s _declared_fields), tieto mixiny nesú iba metódy.
MRO: UserProfileSerializer(ProfileValidationMixin, ProfilePrivacyMixin,
ProfileComputedFieldsMixin, ModelSerializer) — super() vo validate()/to_representation()
korektne dosiahne ModelSerializer.
"""

from time import perf_counter

from django.db.models import Q

from .models import (
    FavoriteUser,
    Notification,
    NotificationType,
    ProfileLike,
    SkillRequest,
    SkillRequestStatus,
)
from .profile_validation_mixin import ProfileValidationMixin
from .services.entitlements import get_entitlements_for_user

# `ProfileValidationMixin` sa odtiaľto len znovu exportuje (spätná kompatibilita importov).
__all__ = [
    "ProfileComputedFieldsMixin",
    "ProfilePrivacyMixin",
    "ProfileValidationMixin",
]


class ProfileComputedFieldsMixin:
    """SerializerMethodField gettery + timing helper pre /me serializáciu."""

    def _record_me_serializer_timing(self, name, started_at):
        try:
            context = getattr(self, "context", None)
            if not isinstance(context, dict):
                return
            bucket = context.setdefault("_me_serializer_timing", {})
            if not isinstance(bucket, dict):
                return
            bucket[name] = (perf_counter() - started_at) * 1000.0
        except Exception:
            pass

    def get_completed_cooperations_count(self, obj):
        t0 = perf_counter()
        sent_count = getattr(obj, "_completed_sent_count", None)
        received_count = getattr(obj, "_completed_received_count", None)
        if sent_count is not None and received_count is not None:
            result = int(sent_count) + int(received_count)
            self._record_me_serializer_timing("me_serialize_completed_count", t0)
            return result
        result = SkillRequest.objects.filter(
            status=SkillRequestStatus.COMPLETED
        ).filter(
            Q(requester=obj) | Q(recipient=obj)
        ).count()
        self._record_me_serializer_timing("me_serialize_completed_count", t0)
        return result

    def get_unread_skill_request_count(self, obj):
        unread_count = getattr(obj, "_unread_skill_request_count", None)
        if unread_count is not None:
            return int(unread_count)
        return Notification.objects.filter(
            user=obj,
            type=NotificationType.SKILL_REQUEST,
            is_read=False,
        ).count()

    def get_entitlements(self, obj):
        return get_entitlements_for_user(obj)

    def get_has_password(self, obj):
        """True ak má účet použiteľné heslo (False pre OAuth účty bez hesla)."""
        try:
            return bool(obj.has_usable_password())
        except Exception:
            return True

    def get_mobile_onboarding(self, obj):
        return {
            "version": 1,
            "status": getattr(obj, "mobile_onboarding_status", "in_progress"),
            "step": getattr(obj, "mobile_onboarding_step", "home"),
        }

    def get_desktop_onboarding(self, obj):
        return {
            "version": 1,
            "status": getattr(obj, "desktop_onboarding_status", "in_progress"),
            "step": getattr(obj, "desktop_onboarding_step", "navigation"),
        }

    def get_mobile_card_flip_hint(self, obj):
        return {
            "version": 1,
            "own_completed": bool(
                getattr(obj, "mobile_card_flip_hint_own_completed", False)
            ),
            "foreign_completed": bool(
                getattr(obj, "mobile_card_flip_hint_foreign_completed", False)
            ),
        }

    def get_desktop_card_flip_hint(self, obj):
        return {
            "version": 1,
            "own_completed": bool(
                getattr(obj, "desktop_card_flip_hint_own_completed", False)
            ),
            "foreign_completed": bool(
                getattr(obj, "desktop_card_flip_hint_foreign_completed", False)
            ),
        }

    def get_avatar_url(self, obj):
        """Vráti plnú URL k avataru (ak existuje)."""
        t0 = perf_counter()
        try:
            if obj.avatar and hasattr(obj.avatar, "url"):
                request = self.context.get("request")
                url = obj.avatar.url
                if request:
                    result = request.build_absolute_uri(url)
                    self._record_me_serializer_timing("me_serialize_avatar_url", t0)
                    return result
                self._record_me_serializer_timing("me_serialize_avatar_url", t0)
                return url
        except Exception:
            self._record_me_serializer_timing("me_serialize_avatar_url", t0)
            return None
        self._record_me_serializer_timing("me_serialize_avatar_url", t0)
        return None

    def get_profile_likes_count(self, obj):
        annotated_count = getattr(obj, "_profile_likes_count", None)
        if annotated_count is not None:
            return max(0, int(annotated_count))
        return ProfileLike.objects.filter(profile_user_id=getattr(obj, "id", None)).count()

    def get_is_profile_liked_by_me(self, obj):
        request = (
            self.context.get("request")
            if isinstance(getattr(self, "context", None), dict)
            else None
        )
        viewer = getattr(request, "user", None) if request is not None else None
        if not getattr(viewer, "is_authenticated", False):
            return False
        if getattr(viewer, "id", None) == getattr(obj, "id", None):
            return False

        annotated = getattr(obj, "_is_profile_liked_by_me", None)
        if annotated is not None:
            return bool(annotated)

        return ProfileLike.objects.filter(
            profile_user_id=getattr(obj, "id", None),
            user_id=getattr(viewer, "id", None),
        ).exists()

    def get_is_favorited(self, obj):
        request = (
            self.context.get("request")
            if isinstance(getattr(self, "context", None), dict)
            else None
        )
        viewer = getattr(request, "user", None) if request is not None else None
        if not getattr(viewer, "is_authenticated", False):
            return False
        if getattr(viewer, "id", None) == getattr(obj, "id", None):
            return False

        annotated = getattr(obj, "_is_favorited", None)
        if annotated is not None:
            return bool(annotated)

        return FavoriteUser.objects.filter(
            user_id=getattr(viewer, "id", None),
            favorite_user_id=getattr(obj, "id", None),
        ).exists()


class ProfilePrivacyMixin:
    """Object-aware privacy filter: non-owner nevidí citlivé polia."""

    def to_representation(self, instance):
        """
        Object-aware privacy filter:
        - Owner vidí všetko.
        - Ne-owner:
          - nikdy nevracaj: email
          - phone len ak phone_visible=True
          - ico len ak ico_visible=True
          - contact_email len ak contact_email_visible=True (ak flag existuje), inak nikdy
        """
        t_super0 = perf_counter()
        ret = super().to_representation(instance)
        self._record_me_serializer_timing("me_serialize_representation", t_super0)

        t_privacy0 = perf_counter()
        request = self.context.get("request") if isinstance(getattr(self, "context", None), dict) else None
        viewer = getattr(request, "user", None) if request is not None else None
        is_owner = bool(
            viewer
            and getattr(viewer, "is_authenticated", False)
            and getattr(viewer, "id", None) == getattr(instance, "id", None)
        )
        if is_owner:
            self._record_me_serializer_timing("me_serialize_privacy_filter", t_privacy0)
            return ret

        # Never return these fields for non-owners
        ret.pop("email", None)
        ret.pop("has_password", None)
        ret.pop("unread_skill_request_count", None)
        ret.pop("subscription_tier", None)
        ret.pop("entitlements", None)
        ret.pop("mobile_onboarding", None)
        ret.pop("desktop_onboarding", None)
        ret.pop("mobile_card_flip_hint", None)
        ret.pop("desktop_card_flip_hint", None)

        # Conditional fields
        if not getattr(instance, "phone_visible", False):
            ret.pop("phone", None)

        if not getattr(instance, "ico_visible", False):
            ret.pop("ico", None)

        if not getattr(instance, "job_title_visible", False):
            ret.pop("job_title", None)

        if hasattr(instance, "contact_email_visible"):
            if not getattr(instance, "contact_email_visible", False):
                ret.pop("contact_email", None)
        else:
            # No visibility flag exists -> never return contact email for non-owners
            ret.pop("contact_email", None)

        self._record_me_serializer_timing("me_serialize_privacy_filter", t_privacy0)
        return ret
