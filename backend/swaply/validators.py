"""
Centralizované validátory pre Swaply aplikáciu
"""

import re
import logging
import requests
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _
from django.conf import settings
from django.core.validators import URLValidator as _DjangoURLValidator
import bleach

logger = logging.getLogger("swaply")


class EmailValidator:
    """Validátor pre email adresy"""

    EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")

    @classmethod
    def validate_email(cls, email):
        """Validuje email adresu"""
        if not email:
            raise ValidationError(_("Email je povinný"), code="email_required")

        if not cls.EMAIL_REGEX.match(email):
            raise ValidationError(
                _("Zadajte platnú emailovú adresu"), code="email_invalid"
            )

        # Kontrola dĺžky
        if len(email) > 254:
            raise ValidationError(_("Email je príliš dlhý"), code="email_too_long")

        return email


class PasswordValidator:
    """Validátor pre heslá"""

    @classmethod
    def validate_password(cls, password):
        """Validuje heslo podľa bezpečnostných požiadaviek"""
        if not password:
            raise ValidationError(_("Heslo je povinné"))

        if len(password) < 8:
            raise ValidationError(_("Heslo musí mať aspoň 8 znakov"))

        if len(password) > 128:
            raise ValidationError(_("Heslo je príliš dlhé"))

        # Kontrola komplexity
        if not re.search(r"[A-Z]", password):
            raise ValidationError(_("Heslo musí obsahovať aspoň jedno veľké písmeno"))

        if not re.search(r"[a-z]", password):
            raise ValidationError(_("Heslo musí obsahovať aspoň jedno malé písmeno"))

        if not re.search(r"\d", password):
            raise ValidationError(_("Heslo musí obsahovať aspoň jedno číslo"))

        # Kontrola bežných hesiel
        common_passwords = [
            "password",
            "123456",
            "123456789",
            "qwerty",
            "abc123",
            "password123",
            "admin",
            "letmein",
            "welcome",
            "monkey",
        ]

        if password.lower() in common_passwords:
            raise ValidationError(_("Heslo je príliš jednoduché"))

        return password


class NameValidator:
    """Validátor pre mená a priezviská"""

    @classmethod
    def validate_name(cls, name, field_name="Meno"):
        """Validuje meno alebo priezvisko"""
        if not name:
            raise ValidationError(_(f"{field_name} je povinné"), code="name_required")
        if len(name.strip()) < 2:
            raise ValidationError(
                _(f"{field_name} musí mať aspoň 2 znaky"), code="name_too_short"
            )
        if len(name.strip()) > 50:
            raise ValidationError(
                _(f"{field_name} môže mať maximálne 50 znakov"), code="name_too_long"
            )

        # Kontrola na neplatné znaky (písmená, čísla, medzery, pomlčky)
        if not re.match(
            r"^[a-zA-Z0-9áčďéěíĺľňóôŕšťúýžÁČĎÉĚÍĹĽŇÓÔŔŠŤÚÝŽ\s-]+$", name.strip()
        ):
            raise ValidationError(
                _(f"{field_name} môže obsahovať len písmená, čísla, medzery a pomlčky"),
                code="name_invalid_characters",
            )

        return name.strip()


class PhoneValidator:
    """Validátor pre telefónne čísla"""

    PHONE_REGEX = re.compile(r"^[\+]?[0-9\s\-\(\)]{9,}$")

    @classmethod
    def validate_phone(cls, phone):
        """Validuje telefónne číslo"""
        if not phone:
            return None  # Telefón je voliteľný

        # Odstráň všetky medzery a pomlčky
        clean_phone = re.sub(r"[\s\-]", "", phone)

        if not cls.PHONE_REGEX.match(clean_phone):
            raise ValidationError(
                _("Zadajte platné telefónne číslo"), code="phone_invalid"
            )

        # Kontrola dĺžky
        if len(clean_phone) < 9 or len(clean_phone) > 15:
            raise ValidationError(
                _("Telefónne číslo má neplatnú dĺžku"), code="phone_invalid_length"
            )

        return phone


class URLValidator:
    """Validátor pre URL adresy"""

    _BLOCKED_SCHEMES = (
        "javascript", "data", "ftp", "ftps", "mailto",
        "vbscript", "file", "blob",
    )

    @classmethod
    def normalize_url(cls, value, field_name="URL"):
        """Normalizuje URL: doplní https:// ak chýba schéma, odmietne nebezpečné schémy."""
        if not value:
            return ""

        url = value.strip()
        if not url:
            return ""

        lower = url.lower()
        for scheme in cls._BLOCKED_SCHEMES:
            if lower.startswith(f"{scheme}:"):
                raise ValidationError(
                    _(f"{field_name} obsahuje nepodporovanú schému"),
                    code="url_scheme_unsupported",
                )

        if "://" not in url:
            url = "https://" + url

        scheme = url.split("://")[0].lower()
        if scheme not in ("http", "https"):
            raise ValidationError(
                _(f"{field_name} musí začínať s http:// alebo https://"),
                code="url_scheme_required",
            )

        if len(url) > 200:
            raise ValidationError(
                _(f"{field_name} je príliš dlhá (max. 200 znakov)"), code="url_too_long"
            )

        try:
            _DjangoURLValidator()(url)
        except Exception:
            raise ValidationError(
                _(f"{field_name} nie je platná URL adresa"), code="url_invalid"
            )

        return url

    @classmethod
    def validate_url(cls, url, field_name="URL"):
        """Validuje URL adresu"""
        if not url:
            return None  # URL je voliteľné

        if not url.startswith(("http://", "https://")):
            raise ValidationError(
                _(f"{field_name} musí začínať s http:// alebo https://"),
                code="url_scheme_required",
            )

        if len(url) > 200:
            raise ValidationError(_(f"{field_name} je príliš dlhá"), code="url_too_long")

        return url


class BioValidator:
    """Validátor pre bio text"""

    @classmethod
    def validate_bio(cls, bio):
        """Validuje bio text"""
        if not bio:
            return None  # Bio je voliteľné

        if len(bio.strip()) > 150:
            raise ValidationError(
                _("Bio môže mať maximálne 150 znakov"), code="bio_too_long"
            )

        return bio.strip()


class HtmlSanitizer:
    """Sanitizácia HTML obsahu (odfiltrovanie nebezpečných tagov/atribútov)"""

    ALLOWED_TAGS = ["b", "i", "em", "strong", "u", "p", "ul", "ol", "li", "br", "span"]
    ALLOWED_ATTRIBUTES = {
        "a": ["href", "title", "rel"],
        "span": ["class"],
    }

    @classmethod
    def sanitize_html(cls, html: str) -> str:
        if not isinstance(html, str) or not html:
            return html
        cleaned = bleach.clean(
            html, tags=cls.ALLOWED_TAGS, attributes=cls.ALLOWED_ATTRIBUTES, strip=True
        )
        return cleaned


class SecurityValidator:
    """Bezpečnostné validátory"""

    @classmethod
    def validate_input_safety(cls, input_data):
        """Validuje vstupné údaje na bezpečnostné hrozby"""
        if not isinstance(input_data, str):
            return input_data

        # Kontrola na SQL injection patterns
        sql_patterns = [
            r"(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)",
            r"(\b(OR|AND)\s+\d+\s*=\s*\d+)",
            r"(\'|\"|;|--|\/\*|\*\/)",
        ]

        for pattern in sql_patterns:
            if re.search(pattern, input_data, re.IGNORECASE):
                logger.warning("Potential SQL injection attempt detected")
                raise ValidationError(_("Neplatné znaky v vstupných údajoch"))

        # Kontrola na XSS patterns
        xss_patterns = [
            r"<script[^>]*>.*?</script>",
            r"javascript:",
            r"on\w+\s*=",
            r"<iframe[^>]*>",
        ]

        # Najprv očistíme bežné skript tagy, ale nevyhadzujme 400 pre bežný obsah – sanitizácia prebehne v serializeri
        for pattern in xss_patterns:
            if re.search(pattern, input_data, re.IGNORECASE):
                logger.warning("Potential XSS attempt detected")
                # ponechaj validáciu na vyššej vrstve (sanitizér), tu už nevyhadzuj výnimku
                return input_data

        return input_data


class RateLimitValidator:
    """Validátor pre rate limiting"""

    @classmethod
    def validate_rate_limit(cls, request, action, limit_key):
        """Validuje rate limit pre danú akciu"""
        from .rate_limiting import get_client_ip

        # IP je dostupná pre prípadné budúce rozšírenie (aktuálne riešia rate limit dekorátory)
        _ip_address = get_client_ip(request)

        # Tu by sa mohla pridať logika pre kontrolu rate limitu
        # Momentálne je to riešené cez dekorátory

        return True


class CAPTCHAValidator:
    """Validátor pre Google reCAPTCHA"""

    @classmethod
    def validate_captcha(cls, captcha_token):
        """Validuje CAPTCHA token cez Google reCAPTCHA API"""
        # DEBUG: log len bezpečné meta informácie (nikdy nie secret/token)
        if getattr(settings, "DEBUG", False):
            logger.info("🔍 DEBUG CAPTCHA: Starting validation")
            logger.info(
                f"🔍 DEBUG CAPTCHA: CAPTCHA_ENABLED = {getattr(settings, 'CAPTCHA_ENABLED', True)}"
            )
            logger.info(
                f"🔍 DEBUG CAPTCHA: CAPTCHA_VERIFY_URL is set = {bool(getattr(settings, 'CAPTCHA_VERIFY_URL', None))}"
            )

        # Skontroluj, či je CAPTCHA povolená
        if not getattr(settings, "CAPTCHA_ENABLED", True):
            logger.info("🔍 DEBUG CAPTCHA: CAPTCHA is disabled, skipping validation")
            return True

        # V testoch preskoč validáciu ak je to povolené
        if getattr(settings, "CAPTCHA_SKIP_IN_TESTS", True):
            import sys

            if "pytest" in sys.modules or "test" in sys.argv:
                logger.info("🔍 DEBUG CAPTCHA: Running in tests, skipping validation")
                return True

        if not captcha_token:
            logger.error("🔍 DEBUG CAPTCHA: Token is empty!")
            raise ValidationError(_("CAPTCHA je povinná"), code="captcha_required")

        if getattr(settings, "DEBUG", False):
            logger.info(
                f"🔍 DEBUG CAPTCHA: Token received (length: {len(captcha_token)})"
            )

        # Validuj token cez Google API
        try:
            verify_data = {
                "secret": settings.CAPTCHA_SECRET_KEY,
                "response": captcha_token,
            }

            logger.info(
                "🔍 DEBUG CAPTCHA: Sending verification request to Google API..."
            )

            response = requests.post(
                settings.CAPTCHA_VERIFY_URL, data=verify_data, timeout=10
            )

            if getattr(settings, "DEBUG", False):
                logger.info(
                    f"🔍 DEBUG CAPTCHA: Google API response status: {response.status_code}"
                )

            result = response.json()
            if getattr(settings, "DEBUG", False):
                logger.info("🔍 DEBUG CAPTCHA: Google API response received")

            if not result.get("success", False):
                error_codes = result.get("error-codes", [])
                if getattr(settings, "DEBUG", False):
                    logger.error("🔍 DEBUG CAPTCHA: Validation FAILED!")
                    logger.error(f"🔍 DEBUG CAPTCHA: Error codes: {error_codes}")
                logger.warning(
                    "CAPTCHA validation failed",
                    extra={"error_codes": error_codes},
                )
                raise ValidationError(
                    _("CAPTCHA validácia zlyhala"), code="captcha_failed"
                )

            # Kontrola skóre (pre reCAPTCHA v3)
            score = result.get("score", 1.0)
            if getattr(settings, "DEBUG", False):
                logger.info(f"🔍 DEBUG CAPTCHA: Score: {score}")

            if score < 0.5:
                if getattr(settings, "DEBUG", False):
                    logger.error(f"🔍 DEBUG CAPTCHA: Score too low: {score}")
                logger.warning(f"CAPTCHA score too low: {score}")
                raise ValidationError(
                    _("CAPTCHA skóre je príliš nízke"), code="captcha_score_low"
                )

            if getattr(settings, "DEBUG", False):
                logger.info("🔍 DEBUG CAPTCHA: Validation SUCCESS! ✅")
            return True

        except requests.RequestException as e:
            logger.error(f"🔍 DEBUG CAPTCHA: Request exception: {e}")
            logger.error(f"CAPTCHA API request failed: {e}")
            raise ValidationError(
                _("Chyba pri validácii CAPTCHA"), code="captcha_unavailable"
            )
        except Exception as e:
            logger.error(f"🔍 DEBUG CAPTCHA: General exception: {e}")
            logger.error(f"CAPTCHA validation error: {e}")
            raise ValidationError(_("Neplatná CAPTCHA"), code="captcha_invalid")


def validate_image_file(value):
    """Validátor pre obrázkové súbory"""
    import os
    from django.core.exceptions import ValidationError
    from .image_moderation import check_image_safety

    # Kontrola veľkosti súboru – čítaj limit zo settings (default 5MB)
    try:
        max_mb = int(getattr(settings, "IMAGE_MAX_SIZE_MB", 5))
    except Exception:
        max_mb = 5
    if value.size > max_mb * 1024 * 1024:
        raise ValidationError(
            f"Obrázok je príliš veľký. Maximálna veľkosť je {max_mb}MB.",
            code="image_too_large",
            params={"max_mb": max_mb},
        )

    # Kontrola typu súboru
    # Povolené prípony – rozšírené o HEIC/HEIF, čitateľné zo settings
    allowed_extensions = [
        ext.strip().lower()
        for ext in getattr(
            settings,
            "ALLOWED_IMAGE_EXTENSIONS",
            [".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif"],
        )
    ]
    ext = os.path.splitext(value.name)[1].lower()

    if ext not in allowed_extensions:
        allowed_list = ", ".join(allowed_extensions)
        raise ValidationError(
            f"Neplatný typ súboru. Povolené sú: {allowed_list}.",
            code="image_type_not_allowed",
            params={"allowed": allowed_list},
        )

    # Overenie reálneho obsahu (magic bytes) – nestačí prípona ani Content-Type,
    # ktoré sa dajú sfalšovať (napr. spustiteľný súbor premenovaný na .jpg).
    # Prejdú len povolené podpisy: BMP a TIFF sa rozpoznajú, no nepovoľujú sa (správa by ich uložila
    # bez odstránenia metadát vrátane polohy GPS).
    # Ak sa hlavička nedá prečítať, kontrola sa preskočí (nezhadzuje validáciu).
    from .image_signature import ALLOWED_SNIFFED_FORMATS, read_file_header, sniff_image_format

    header = read_file_header(value)
    if header is not None and sniff_image_format(header) not in ALLOWED_SNIFFED_FORMATS:
        raise ValidationError(
            _("Súbor nie je platný obrázok (neznámy alebo poškodený formát)."),
            code="image_invalid_content",
        )

    # SafeSearch kontrola – len ak je povolená
    try:
        if getattr(settings, "SAFESEARCH_ENABLED", True):
            enforce_in_debug = getattr(settings, "SAFESEARCH_ENFORCE_IN_DEBUG", False)
            strict_mode = getattr(settings, "SAFESEARCH_STRICT_MODE", False)
            # Ak bežíme v DEBUG a nie je k dispozícii žiadna prístupná konfigurácia,
            # sprav fail-open, aby vývoj nebol blokovaný (iba ak nie je vynútené)
            # POZNÁMKA: Pre produkciu vždy vynútiť moderáciu!
            if getattr(settings, "DEBUG", False) and not (
                enforce_in_debug or strict_mode
            ):
                try:
                    has_json = bool(
                        getattr(settings, "GCP_VISION_SERVICE_ACCOUNT_JSON", None)
                    )
                    # Ak nemáme JSON a nie je ani súborová cesta, fail-open
                    if not has_json and not bool(
                        os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
                    ):
                        # V development prostredí bez GCP konfigurácie preskočiť moderáciu
                        # ale len ak nie je SAFESEARCH_ENFORCE_IN_DEBUG=True
                        logger.warning(
                            "SafeSearch skipped in DEBUG mode (no GCP credentials). Set SAFESEARCH_ENFORCE_IN_DEBUG=True to enforce."
                        )
                        return value
                except Exception:
                    return value
            # Uistime sa, že máme file-like objekt
            file_obj = getattr(value, "file", None) or value
            check_image_safety(file_obj)
    except ValidationError:
        raise
    except Exception as e:
        # Ak by sa čokoľvek pokazilo, riadi sa to režimom FAIL_OPEN/FAIL_CLOSED v image_moderation
        logger.warning(f"SafeSearch wrapper error: {e}")
        if not getattr(settings, "SAFESEARCH_FAIL_OPEN", True):
            raise ValidationError(
                _("Kontrola bezpečnosti obrázka zlyhala, skúste neskôr."),
                code="image_moderation_failed",
            )

    return value
