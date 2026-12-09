"""
Serializers pre kontaktný formulár.
"""

from django.conf import settings
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from swaply.validators import CAPTCHAValidator, EmailValidator
import bleach


class ContactFormSerializer(serializers.Serializer):
    """Vstup kontaktného formulára: e-mail odosielateľa, správa, CAPTCHA a skrytá pasca.

    Chyby polí nesú kód (`email_invalid`, `contact_message_required`,
    `contact_message_too_long`), podľa ktorého frontend ukáže vetu v jazyku rozhrania.
    """

    email = serializers.CharField(max_length=254)
    # Prázdnu správu aj správu len z medzier odmieta `validate_message` s kódom `contact_message_required`; preto
    # `allow_blank=True`: inak by ich pole odmietlo skôr s predvoleným kódom `blank`, ktorý frontend nepreloží.
    # Najviac 2000 znakov kontroluje `validate_message` (s kódom `contact_message_too_long`), a to pred čistením cez bleach.
    message = serializers.CharField(allow_blank=True)
    captcha_token = serializers.CharField(
        required=False, allow_blank=True, write_only=True
    )
    # Honeypot – musí zostať prázdne
    website = serializers.CharField(
        required=False, allow_blank=True, write_only=True
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        required = (
            False
            if getattr(settings, "DEBUG", False)
            else bool(getattr(settings, "CAPTCHA_ENABLED", True))
        )
        if "captcha_token" in self.fields:
            self.fields["captcha_token"].required = required

    def validate_email(self, value):
        return EmailValidator.validate_email(value.strip())

    def validate_message(self, value):
        """Overí a vyčistí správu: je povinná, má najviac 2000 znakov a neobsahuje HTML značky.

        Dĺžka sa kontroluje pred čistením cez bleach, aby ho veľmi dlhý vstup nezaťažil.
        """
        value = value.strip() if isinstance(value, str) else ""
        if not value:
            raise serializers.ValidationError(
                _("Správa je povinná."), code="contact_message_required"
            )
        if len(value) > 2000:
            raise serializers.ValidationError(
                _("Správa môže mať maximálne 2000 znakov."),
                code="contact_message_too_long",
            )
        # Sanitizácia HTML/XSS cez bleach (tags=[] odstráni všetky tagy vrátane
        # <script>). Neblokujeme legitímny text s bežnými slovami ako
        # "update"/"select" – SQL injekcia nehrozí, ORM používa parametrizované
        # dotazy.
        cleaned = bleach.clean(value, tags=[], strip=True).strip()
        # Po sanitizácii nesmie ostať prázdny text – vstup zložený len z tagov
        # (napr. "<script></script>" alebo "<div></div>") sa odstráni celý a
        # nepredstavuje platnú správu.
        if not cleaned:
            raise serializers.ValidationError(
                _("Správa je povinná."), code="contact_message_required"
            )
        return cleaned

    def validate(self, attrs):
        website = (attrs.get("website") or "").strip()
        if website:
            attrs["_honeypot"] = True
            return attrs

        captcha_token = attrs.get("captcha_token")
        if captcha_token:
            CAPTCHAValidator.validate_captcha(captcha_token)
        elif self.fields["captcha_token"].required:
            raise serializers.ValidationError(
                {"captcha_token": [_("CAPTCHA je povinná.")]}
            )

        return attrs
