from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from swaply.validators import CAPTCHAValidator, EmailValidator, URLValidator

from .models import (
    EmailVerification,
    User,
    UserProfile,
    UserType,
    decrypt_mfa_secret,
)
from .name_normalization import (
    normalize_profile_name_fields,
    validate_company_name_length,
)


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializátor pre registráciu používateľa"""

    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    captcha_token = serializers.CharField(write_only=True, required=True)
    website = serializers.CharField(required=False, allow_blank=True, max_length=200)

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "password",
            "password_confirm",
            "first_name",
            "last_name",
            "user_type",
            "phone",
            "company_name",
            "website",
            "captcha_token",
        ]
        extra_kwargs = {
            "username": {"required": True},
            "email": {"required": True},
            "first_name": {"required": False},
            "last_name": {"required": False},
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # V DEBUG režime sprav captcha nepovinnú; inak podľa nastavenia
        required = (
            False
            if getattr(settings, "DEBUG", False)
            else bool(getattr(settings, "CAPTCHA_ENABLED", True))
        )
        if "captcha_token" in self.fields:
            self.fields["captcha_token"].required = required

        # Odstrániť Django validátor z username field, lebo povolujeme medzery
        # Django UnicodeUsernameValidator neumožňuje medzery
        if "username" in self.fields:
            # Odstrániť všetky validátory z username field (vrátane Django UnicodeUsernameValidator)
            self.fields["username"].validators = []

        # Jedinečnosť emailu kontroluje `validate_email` s vlastným textom a kódom; predvolený
        # validátor DRF by ju zachytil skôr, s textom „Používateľ s týmto E-mail už existuje.“
        # a kódom `unique`, ktorý frontend nevie preložiť (nález 385).
        if "email" in self.fields:
            self.fields["email"].validators = [
                validator
                for validator in self.fields["email"].validators
                if not isinstance(validator, UniqueValidator)
            ]

    def validate(self, attrs):
        """Validácia hesiel a business logiky"""
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                "Heslá sa nezhodujú.", code="register_passwords_mismatch"
            )

        # Validácia CAPTCHA
        captcha_token = attrs.get("captcha_token")
        if captcha_token:
            CAPTCHAValidator.validate_captcha(captcha_token)

        # Username (display name) – povolíme medzery a validujeme dĺžku v validate_username()

        # Validácia pre firmy
        if attrs.get("user_type") == UserType.COMPANY:
            if not attrs.get("company_name"):
                raise serializers.ValidationError(
                    "Názov firmy je povinný.", code="register_company_name_required"
                )
            validate_company_name_length(attrs["company_name"])

        normalized_names = normalize_profile_name_fields(
            user_type=attrs.get("user_type", UserType.INDIVIDUAL),
            first_name=attrs.get("first_name", ""),
            last_name=attrs.get("last_name", ""),
            company_name=attrs.get("company_name", ""),
        )
        attrs.update(normalized_names)

        return attrs

    def validate_email(self, value):
        """Validácia emailu"""
        # Formátová validácia (EmailValidator = allowlist regex + dĺžka) je skutočný
        # guard. Neblokujeme legitímne emaily s bežnými slovami (napr. update@x.sk) –
        # SQL injekcia nehrozí, ORM používa parametrizované dotazy.
        value = EmailValidator.validate_email(value)

        # Unikátnosť
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "Používateľ s týmto emailom už existuje.", code="register_email_taken"
            )
        return value

    def validate_username(self, value):
        """Validácia username - povolené medzery, limit 35 znakov"""
        # Pozn.: username zámerne nemá znakový allowlist (povoľujeme medzery aj
        # diakritiku). Neblokujeme bežné slová ani apostrofy (napr. "O'Brien") –
        # SQL injekcia nehrozí (parametrizované dotazy) a zobrazenie escapuje
        # frontend. Skutočné guardy sú prázdnosť, dĺžka a unikátnosť nižšie.
        value = value.strip() if isinstance(value, str) else ""

        # Nesmie byť prázdne ani len biele znaky (povolené medzery vnútri).
        if not value:
            raise serializers.ValidationError(
                "Používateľské meno je povinné.", code="register_username_required"
            )

        # Limit 35 znakov (vrátane medzier)
        if len(value) > 35:
            raise serializers.ValidationError(
                "Používateľské meno môže mať maximálne 35 znakov vrátane medzier.",
                code="register_username_too_long",
            )

        # Unikátnosť (model má unikátny username)
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "Používateľské meno je už obsadené.", code="register_username_taken"
            )

        return value

    def validate_website(self, value):
        """Normalizácia webu pri registrácii (doplní https:// ak chýba schéma)"""
        if value:
            # URLValidator (povolené schémy + platná http(s) URL) je skutočný guard;
            # neblokujeme URL s bežným slovom v ceste (napr. /update).
            return URLValidator.normalize_url(value, "Webová stránka")
        return value

    def create(self, validated_data):
        """Vytvorenie nového používateľa"""
        validated_data.pop("password_confirm", None)
        validated_data.pop("captcha_token", None)  # Odstráň CAPTCHA token ak existuje

        password = validated_data.pop("password")
        email_verification_required = getattr(
            settings,
            "EMAIL_VERIFICATION_REQUIRED",
            False,
        )
        validated_data["is_verified"] = not email_verification_required

        # Vytvorenie používateľa s configurable email verification.
        # Vytvoriť User objekt bez volania full_clean() (ktorý validuje username)
        user = User(**validated_data)
        user.is_verified = not email_verification_required
        # Nastaviť heslo pomocou set_password (hashuje heslo)
        user.set_password(password)
        user.save()

        # Vytvorenie profilu
        UserProfile.objects.create(user=user)

        if email_verification_required:
            EmailVerification.objects.create(user=user)

        # Vymazanie hesla z validated_data pre bezpečnosť
        validated_data.pop("password", None)

        return user


# O koľko 30-sekundových okien sa smie 2FA kód líšiť od aktuálneho (1 = predošlé a nasledujúce okno, teda ±30 s).
# Hodiny telefónu a servera nikdy nesedia presne a kód sa často zadáva na konci okna; s oknom 0 sa správny kód
# odmietal (nález 179). Širšie okno ako 1 sa nepoužíva: každé ďalšie predĺži čas, v ktorom platí už videný kód.
TOTP_VALID_WINDOW = 1


def verify_login_totp(user, totp_code):
    """Over 2FA kód (TOTP) pri prihlásení; pri neúspechu vyhodí `ValidationError` s hláškou podľa príčiny.

    Hlášky: "2FA nie je správne nastavené." (zapnuté, ale chýba secret), "Neplatný 2FA kód." (zlý alebo
    expirovaný kód) a "Chyba pri overovaní 2FA." len pre skutočné technické zlyhanie (neplatný šifrovací kľúč,
    poškodený secret, chýbajúca knižnica). Všeobecná hláška sa predtým omylom ukazovala aj pri zlom kóde (nález 234),
    lebo ju zachytil spoločný `except Exception`. Kód sa porovnáva v konštantnom čase (`pyotp`), do hlášok sa
    nikdy nedostane kód ani secret.
    """
    try:
        import pyotp

        raw = getattr(getattr(user, "profile", None), "mfa_secret", None)
        mfa_secret = decrypt_mfa_secret(raw) if raw else None
        code_is_valid = bool(mfa_secret) and pyotp.TOTP(mfa_secret).verify(
            totp_code, valid_window=TOTP_VALID_WINDOW
        )
    except Exception:
        raise serializers.ValidationError("Chyba pri overovaní 2FA.")
    if not mfa_secret:
        raise serializers.ValidationError("2FA nie je správne nastavené.")
    if not code_is_valid:
        raise serializers.ValidationError("Neplatný 2FA kód.")


class UserLoginSerializer(serializers.Serializer):
    """Serializátor pre prihlásenie"""

    email = serializers.EmailField()
    password = serializers.CharField()
    totp = serializers.CharField(write_only=True, required=False, allow_blank=True)

    def validate(self, attrs):
        """Validácia prihlasovacích údajov"""
        email = attrs.get("email")
        password = attrs.get("password")

        if email and password:
            user = authenticate(username=email, password=password)
            if not user:
                raise serializers.ValidationError(
                    "Neplatné prihlasovacie údaje.", code="login_invalid_credentials"
                )
            if not user.is_active:
                raise serializers.ValidationError(
                    "Účet je deaktivovaný.", code="login_account_disabled"
                )
            # Overenie emailu sa dá dočasne vypnúť počas testovania aplikácie.
            email_verification_required = getattr(
                settings,
                "EMAIL_VERIFICATION_REQUIRED",
                not getattr(settings, "ALLOW_UNVERIFIED_LOGIN", False),
            )
            if email_verification_required and not getattr(
                settings,
                "ALLOW_UNVERIFIED_LOGIN",
                False,
            ):
                if not getattr(user, "is_verified", False):
                    raise serializers.ValidationError(
                        "Účet nie je overený. Skontrolujte si email a kliknite na verifikačný odkaz.",
                        code="login_account_not_verified",
                    )
            # 2FA: ak má používateľ zapnuté 2FA, vyžaduj TOTP
            if getattr(getattr(user, "profile", None), "mfa_enabled", False):
                totp_code = (self.initial_data.get("totp") or "").strip()
                if not totp_code:
                    raise serializers.ValidationError("Vyžaduje sa 2FA kód.")
                # Secret je v profile (`user.profile.mfa_secret`, zašifrovaný), viď `verify_login_totp`.
                verify_login_totp(user, totp_code)
            attrs["user"] = user
        else:
            raise serializers.ValidationError(
                "Musí byť zadaný email a heslo.", code="login_credentials_required"
            )

        return attrs


class LogoutContextSerializer(serializers.Serializer):
    """Voliteľné údaje k odhláseniu: pre ktorý účet ho používateľ žiadal a ako dávno (nálezy 466 a 471)."""

    expected_user_id = serializers.IntegerField(required=False, min_value=1)
    intent_age_ms = serializers.IntegerField(required=False, min_value=0)


class VerificationTokenField(serializers.UUIDField):
    """UUID verifikačného tokenu: nesprávny tvar dostane rovnaký text a kód ako neznámy token.

    Predvolená hláška DRF („Must be a valid UUID.“) je anglická a bez vlastného kódu (nález 385).
    """

    def to_internal_value(self, data):
        try:
            return super().to_internal_value(data)
        except serializers.ValidationError:
            raise serializers.ValidationError(
                "Neplatný token.", code="verify_token_invalid"
            )


class EmailVerificationSerializer(serializers.Serializer):
    """Serializátor pre email verifikáciu"""

    token = VerificationTokenField()
    captcha_token = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )

    def validate_token(self, value):
        """Validácia tokenu"""
        try:
            verification = EmailVerification.objects.get(token=value)
            if verification.is_used:
                raise serializers.ValidationError(
                    "Token už bol použitý.", code="verify_token_used"
                )
            if verification.is_expired():
                raise serializers.ValidationError(
                    "Token expiroval.", code="verify_token_expired"
                )
            return value
        except EmailVerification.DoesNotExist:
            raise serializers.ValidationError(
                "Neplatný token.", code="verify_token_invalid"
            )

    def verify(self):
        """Overenie tokenu"""
        # Voliteľná CAPTCHA validácia (zapínateľná v settings), nesmie rozbiť existujúce testy
        captcha = self.initial_data.get("captcha_token")
        try:
            if captcha is not None:
                CAPTCHAValidator.validate_captcha(captcha)
        except Exception:
            # Ak CAPTCHA zlyhá a bola poslaná, nechaj to prepadnúť ako validačná chyba vyššie v view
            raise
        verification = EmailVerification.objects.get(token=self.validated_data["token"])
        return verification.verify()


class ResendVerificationSerializer(serializers.Serializer):
    """Serializátor pre znovu odoslanie verifikačného emailu"""

    email = serializers.EmailField()

    def validate_email(self, value):
        """Validácia emailu"""
        # Formátová validácia (EmailValidator = allowlist regex + dĺžka) je skutočný
        # guard; neblokujeme legitímne emaily s bežnými slovami.
        value = EmailValidator.validate_email(value)

        # Kontrola, či používateľ existuje
        if not User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "Používateľ s týmto emailom neexistuje.", code="resend_email_unknown"
            )

        return value
