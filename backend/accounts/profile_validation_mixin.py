"""
Validácia profilu používateľa (vyčlenené z profile_serializer_mixins.py kvôli dĺžke súboru).

- ProfileValidationMixin: per-field validate_* + globálna validate() pre UserProfileSerializer.

Mixin nesie iba metódy (DRF metaclass zbiera declared fields len z tried s _declared_fields).
Z `profile_serializer_mixins` sa dá importovať aj naďalej.
"""

from rest_framework import serializers

from swaply.name_validation import MIN_LAST_NAME_LENGTH
from swaply.validators import (
    BioValidator,
    HtmlSanitizer,
    NameValidator,
    PhoneValidator,
    URLValidator,
)

from .avatar_images import prepare_avatar_upload
from .models import UserType
from .name_normalization import (
    build_individual_display_name,
    carry_display_name_on_type_switch,
    clean_name_value,
    normalize_profile_name_fields,
    validate_company_name_length,
)


class ProfileValidationMixin:
    """Per-field validate_* + globálna validate() pre profil."""

    def validate_first_name(self, value):
        """Validácia mena"""
        if value:
            # NameValidator je allowlist (písmená Unicode, čísla, medzery, pomlčka,
            # apostrof a bodka; R106 A) – nebezpečné znaky pre HTML/SQL injekciu sám
            # odmietne. Neblokujeme legitímne mená kvôli zhode s SQL kľúčovým slovom.
            return NameValidator.validate_name(value, "Meno")
        return value

    def validate_last_name(self, value):
        """Validácia priezviska (aj jedno písmeno, R105; meno musí mať aspoň 2 znaky)."""
        if value:
            return NameValidator.validate_name(
                value, "Priezvisko", min_length=MIN_LAST_NAME_LENGTH
            )
        return value

    def validate_user_type(self, value):
        """Povoľuje len individual alebo company – bezpečnostná validácia pre produkciu."""
        if value not in (UserType.INDIVIDUAL, UserType.COMPANY):
            raise serializers.ValidationError(
                "Typ účtu môže byť iba osobný alebo firemný.",
                code="profile_user_type_invalid",
            )
        return value

    def validate(self, attrs):
        """Globálna validácia pre závislé polia (meno + limit počtu webov).

        Požiadavka, ktorá mení iba `user_type` (bez mena), prenesie zobrazené meno
        cez `carry_display_name_on_type_switch`; ak nesie aj mená, ide o úpravu
        používateľa a mená sa normalizujú podľa nového typu.
        """
        validated = super().validate(attrs)
        instance = getattr(self, "instance", None)
        current_user_type = getattr(instance, "user_type", UserType.INDIVIDUAL)
        next_user_type = validated.get(
            "user_type",
            current_user_type,
        )
        current_first = (
            validated.get("first_name")
            if "first_name" in validated
            else (getattr(instance, "first_name", "") if instance else "")
        )
        current_last = (
            validated.get("last_name")
            if "last_name" in validated
            else (getattr(instance, "last_name", "") if instance else "")
        )
        current_company = (
            validated.get("company_name")
            if "company_name" in validated
            else (getattr(instance, "company_name", "") if instance else "")
        )
        is_type_switch_only = (
            instance is not None
            and "user_type" in validated
            and next_user_type != current_user_type
            and not any(
                field in validated
                for field in ("first_name", "last_name", "company_name")
            )
        )
        if is_type_switch_only:
            # Samotná zmena typu účtu nesmie meniť zobrazené meno (a tým ani odkaz
            # na profil): meno sa prenesie a nič sa nemaže ani neodvodzuje z iných polí.
            normalized_names = carry_display_name_on_type_switch(
                to_type=next_user_type,
                first_name=current_first,
                last_name=current_last,
                company_name=current_company,
            )
        else:
            if (
                next_user_type == UserType.COMPANY
                and current_user_type != UserType.COMPANY
                and "company_name" not in validated
            ):
                current_company = ""
            normalized_names = normalize_profile_name_fields(
                user_type=next_user_type,
                first_name=current_first,
                last_name=current_last,
                company_name=current_company,
            )
        if next_user_type == UserType.COMPANY and not clean_name_value(
            normalized_names["company_name"]
        ):
            raise serializers.ValidationError(
                {"company_name": "Názov firmy je povinný."},
                code="company_name_required",
            )

        # Starý názov neblokuje úpravu nesúvisiaceho poľa.
        if next_user_type == UserType.COMPANY and (
            instance is None
            or next_user_type != current_user_type
            or "company_name" in validated
            or normalized_names["company_name"]
            != clean_name_value(getattr(instance, "company_name", ""))
        ):
            validate_company_name_length(normalized_names["company_name"])

        # Ak sa mení first_name alebo last_name, skontroluj celkovú dĺžku
        if next_user_type == UserType.INDIVIDUAL and (
            "first_name" in validated or "last_name" in validated
        ):
            current_first = (
                validated.get("first_name")
                if "first_name" in validated
                else (getattr(instance, "first_name", "") if instance else "")
            )
            current_last = (
                validated.get("last_name")
                if "last_name" in validated
                else (getattr(instance, "last_name", "") if instance else "")
            )

            full_name = build_individual_display_name(current_first, current_last)
            if len(full_name) > 35:
                raise serializers.ValidationError(
                    {
                        "first_name": "Celé meno (meno a priezvisko) môže mať maximálne 35 znakov vrátane medzier."
                    },
                    code="full_name_too_long",
                )

        # Limit počtu webov (hlavný web + dodatočné)
        website = validated.get("website")
        if website is None and instance is not None:
            website = getattr(instance, "website", "")
        additional = validated.get("additional_websites")
        if additional is None and instance is not None:
            additional = getattr(instance, "additional_websites", [])
        additional = additional or []
        additional = [w for w in additional if (w or "").strip()]
        total_websites = (1 if (website or "").strip() else 0) + len(additional)
        if total_websites > 5:
            raise serializers.ValidationError(
                {
                    "additional_websites": "Maximálny počet webových odkazov je 5 (hlavný web + dodatočné)."
                },
                code="websites_limit_reached",
            )

        # Kategória a podkategória odstránené – ignorujeme prípadné vstupy
        if "category" in validated:
            validated.pop("category", None)
        if "category_sub" in validated:
            validated.pop("category_sub", None)

        name_or_type_changed = "user_type" in validated or any(
            field in validated for field in ("first_name", "last_name", "company_name")
        )
        if name_or_type_changed:
            validated.update(normalized_names)
        return validated

    def validate_avatar(self, value):
        """Normalizuj avatar po štandardnej validácii typu, veľkosti a obsahu."""
        return prepare_avatar_upload(value)

    def validate_phone(self, value):
        """Validácia telefónu"""
        if value:
            # PhoneValidator povolí len číslice/+/-/()/medzery – iné znaky odmietne.
            return PhoneValidator.validate_phone(value)
        return value

    def validate_website(self, value):
        """Validácia a normalizácia webovej stránky (doplní https:// ak chýba schéma)"""
        if value:
            # URLValidator je skutočný guard: blokuje nebezpečné schémy
            # (javascript:, data:, …) a vyžaduje platnú http(s) URL. Legitímnu URL
            # s bežným slovom v ceste (napr. /update) už neblokujeme.
            return URLValidator.normalize_url(value, "Webová stránka")
        return value

    def validate_additional_websites(self, value):
        """Validácia a normalizácia dodatočných webov"""
        if not value:
            return value
        normalized = []
        for i, url in enumerate(value):
            url = (url or "").strip()
            if not url:
                continue
            url = URLValidator.normalize_url(url, f"Web {i + 2}")
            normalized.append(url)
        return normalized

    def validate_linkedin(self, value):
        """Validácia LinkedIn URL"""
        if value:
            return URLValidator.validate_url(value, "LinkedIn")
        return value

    def validate_facebook(self, value):
        """Validácia Facebook URL"""
        if value:
            return URLValidator.validate_url(value, "Facebook")
        return value

    def validate_instagram(self, value):
        """Validácia Instagram URL"""
        if value:
            return URLValidator.validate_url(value, "Instagram")
        return value

    def validate_youtube(self, value):
        """Validácia YouTube URL"""
        if value:
            return URLValidator.validate_url(value, "YouTube")
        return value

    def validate_bio(self, value):
        """Validácia bio textu"""
        if value:
            # Sanitizácia HTML/XSS cez bleach (odstráni <script>, nebezpečné tagy).
            # Neblokujeme legitímny text s bežnými slovami ako "update"/"select" –
            # SQL injekcia nehrozí, ORM používa parametrizované dotazy.
            sanitized = HtmlSanitizer.sanitize_html(value)
            return BioValidator.validate_bio(sanitized)
        return value

    def validate_location(self, value):
        """Validácia lokácie"""
        if value:
            # Sanitizácia HTML/XSS namiesto blokovania bežných slov (viď validate_bio).
            value = HtmlSanitizer.sanitize_html(value)
            if len(value.strip()) > 25:
                raise serializers.ValidationError(
                    "Lokácia môže mať maximálne 25 znakov", code="location_too_long"
                )
            return value.strip()
        return value

    def validate_district(self, value):
        """Validácia okresu v profile používateľa"""
        if value:
            # Sanitizácia HTML/XSS namiesto blokovania bežných slov (viď validate_bio).
            value = HtmlSanitizer.sanitize_html(value)
            # Okres je voľné textové pole, ale obmedzíme dĺžku kvôli UI / DB
            if len(value.strip()) > 100:
                raise serializers.ValidationError(
                    "Okres môže mať maximálne 100 znakov", code="district_too_long"
                )
            return value.strip()
        return value

    def validate_job_title(self, value):
        """Validácia profesie (len pre osobný účet) – max 25 znakov"""
        if value:
            value = (value or "").strip()
            if len(value) > 25:
                raise serializers.ValidationError(
                    "Profesia môže mať maximálne 25 znakov", code="job_title_too_long"
                )
            return value
        return value

    def validate_ico(self, value):
        """Validácia IČO"""
        if value:
            # Odstránenie medzier a čiarky
            value = value.replace(" ", "").replace(",", "").strip()
            # Dĺžka: povolené 8 až 14 číslic
            if not value.isdigit():
                raise serializers.ValidationError(
                    "IČO môže obsahovať iba číslice", code="ico_not_numeric"
                )
            if len(value) < 8 or len(value) > 14:
                raise serializers.ValidationError(
                    "IČO musí mať 8 až 14 číslic", code="ico_invalid_length"
                )
            return value
        return value
