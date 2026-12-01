from django.db.models import prefetch_related_objects
from rest_framework import serializers

from .models import Review


class ReviewListSerializer(serializers.ListSerializer):
    """Zoznam recenzií: recenzovaný používateľ sa načíta JEDNÝM dotazom.

    ``reviewed_user_slug`` číta vzťah ``reviewed_user``; bez prednačítania by
    zoznam robil dotaz na každú recenziu. Už načítané vzťahy (``select_related``
    v detaile) sa znova nenačítavajú.
    """

    def to_representation(self, data):
        items = list(data.all() if hasattr(data, "all") else data)
        prefetch_related_objects(items, "reviewed_user")
        return super().to_representation(items)


class ReviewSerializer(serializers.ModelSerializer):
    """Serializer pre recenzie ponúk"""

    reviewer_id = serializers.IntegerField(source="reviewer.id", read_only=True)
    reviewer_display_name = serializers.CharField(
        source="reviewer.display_name", read_only=True
    )
    reviewer_avatar_url = serializers.SerializerMethodField()
    # Denormalizovaný vlastník pôvodnej ponuky. Číta priamo FK stĺpec (bez joinu),
    # aby FE vedel presmerovať na profil recenzovaného aj keď bola ponuka zmazaná
    # (offer=None). Pozri Fáza 1 – Review.reviewed_user.
    reviewed_user_id = serializers.IntegerField(read_only=True)
    # Slug toho istého používateľa – FE podľa neho presmeruje na profil slugom,
    # rovnako ako všade inde v appke; ID ostáva ako záloha.
    reviewed_user_slug = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    is_liked_by_me = serializers.SerializerMethodField()

    class Meta:
        model = Review
        list_serializer_class = ReviewListSerializer
        fields = [
            "id",
            "reviewer_id",
            "reviewer_display_name",
            "reviewer_avatar_url",
            "reviewed_user_id",
            "reviewed_user_slug",
            "offer",
            "rating",
            "text",
            "pros",
            "cons",
            "owner_response",
            "owner_responded_at",
            "likes_count",
            "is_liked_by_me",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "reviewer_id",
            "reviewer_display_name",
            "reviewer_avatar_url",
            "reviewed_user_id",
            "reviewed_user_slug",
            "offer",
            "owner_responded_at",
            "likes_count",
            "is_liked_by_me",
            "created_at",
            "updated_at",
        ]

    def get_reviewer_avatar_url(self, obj):
        """Vráti URL avatara recenzenta"""
        if obj.reviewer.avatar:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(obj.reviewer.avatar.url)
            return obj.reviewer.avatar.url
        return None

    def get_reviewed_user_slug(self, obj):
        """Slug recenzovaného; ``None`` pri chýbajúcom alebo anonymizovanom účte.

        Anonymizovaný účet (``is_active=False``) má slug nahradený technickým
        ``deleted-user-…`` – nevracia sa, rovnako ako ``actor`` v notifikáciách.
        """
        if not obj.reviewed_user_id:
            return None
        reviewed_user = obj.reviewed_user
        if reviewed_user is None or not getattr(reviewed_user, "is_active", True):
            return None
        return (getattr(reviewed_user, "slug", None) or "").strip() or None

    def get_likes_count(self, obj):
        annotated_count = getattr(obj, "likes_count", None)
        if annotated_count is not None:
            return int(annotated_count)
        return obj.likes.count()

    def get_is_liked_by_me(self, obj):
        annotated_value = getattr(obj, "is_liked_by_me", None)
        if annotated_value is not None:
            return bool(annotated_value)

        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user is None or not getattr(user, "is_authenticated", False):
            return False
        return obj.likes.filter(user=user).exists()

    def validate_rating(self, value):
        """Validácia ratingu"""
        if value < 0 or value > 5:
            raise serializers.ValidationError(
                "Hodnotenie musí byť medzi 0.0 a 5.0.", code="review_rating_range"
            )
        # Kontrola krokov 0.5
        if float(value) % 0.5 != 0:
            raise serializers.ValidationError(
                "Hodnotenie musí byť v krokoch 0.5 (napr. 3.5, 4.0).",
                code="review_rating_step",
            )
        return value

    def validate_pros(self, value):
        """Validácia plusov"""
        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Plusy musia byť zoznam.", code="review_pros_not_list"
            )
        if len(value) > 10:
            raise serializers.ValidationError(
                "Môžeš pridať maximálne 10 plusov.", code="review_pros_too_many"
            )
        for i, pro in enumerate(value):
            if not isinstance(pro, str):
                raise serializers.ValidationError(
                    f"Plus #{i+1} musí byť text.", code="review_pro_not_text"
                )
            if len(pro) > 120:
                raise serializers.ValidationError(
                    f"Plus #{i+1} môže mať maximálne 120 znakov.",
                    code="review_pro_too_long",
                )
        return value

    def validate_cons(self, value):
        """Validácia minusov"""
        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Minusy musia byť zoznam.", code="review_cons_not_list"
            )
        if len(value) > 10:
            raise serializers.ValidationError(
                "Môžeš pridať maximálne 10 minusov.", code="review_cons_too_many"
            )
        for i, con in enumerate(value):
            if not isinstance(con, str):
                raise serializers.ValidationError(
                    f"Mínus #{i+1} musí byť text.", code="review_con_not_text"
                )
            if len(con) > 120:
                raise serializers.ValidationError(
                    f"Mínus #{i+1} môže mať maximálne 120 znakov.",
                    code="review_con_too_long",
                )
        return value

    def validate_text(self, value):
        """Validácia textu recenzie"""
        if len(value) > 300:
            raise serializers.ValidationError(
                "Text recenzie môže mať maximálne 300 znakov.",
                code="review_text_too_long",
            )
        return value

    def validate(self, attrs):
        """Validácia na úrovni objektu"""
        # Pros a cons musia byť zoznamy (už validované v validate_pros/cons, ale pre istotu)
        pros = attrs.get("pros", [])
        cons = attrs.get("cons", [])

        if not isinstance(pros, list):
            raise serializers.ValidationError(
                {"pros": "Plusy musia byť zoznam."}, code="review_pros_not_list"
            )
        if not isinstance(cons, list):
            raise serializers.ValidationError(
                {"cons": "Minusy musia byť zoznam."}, code="review_cons_not_list"
            )

        return attrs
