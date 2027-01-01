"""Verejné API endpointy pre bezpečný reset hesla."""

import logging
from collections.abc import Mapping

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.http import JsonResponse
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny

from swaply.rate_limiting import (
    password_reset_confirm_rate_limit,
    password_reset_rate_limit,
    password_reset_verify_rate_limit,
)

from ..api_errors import json_error_response
from ..authentication_helpers import blacklist_user_tokens
from ..models import User
from ..services.webpush_subscriptions import (
    delete_web_push_subscriptions_for_user,
    lock_user_for_web_push,
)

logger = logging.getLogger(__name__)

PASSWORD_RESET_REQUEST_MESSAGE = (
    "Ak účet s touto emailovou adresou existuje a je aktívny, "
    "pošleme vám odkaz na reset hesla."
)


def _password_reset_request_response() -> JsonResponse:
    """Vráti neutrálnu odpoveď, ktorá neprezrádza stav ani existenciu účtu."""
    return JsonResponse(
        {"message": PASSWORD_RESET_REQUEST_MESSAGE},
        status=status.HTTP_200_OK,
    )


def _enqueue_password_reset_email(*, user_id: int) -> None:
    """Zaradí odoslanie e-mailu na pozadie; nikdy nevyhodí výnimku.

    Zlyhanie fronty (výpadok brokera) NESMIE ovplyvniť odpoveď: keby sa z neho
    stala chyba 500, líšila by sa od neutrálnej odpovede pri neexistujúcom účte
    a útočník by z toho vyčítal, že účet existuje. Používateľ preto dostane
    rovnakú vetu vždy a stopa po probléme ostáva len v logu.
    """
    try:
        # Lokálny import drží view nezávislé od Celery pri štarte (rovnaký vzor
        # ako `services.bug_reports.schedule_bug_report_notification`).
        from accounts.password_reset_tasks import send_password_reset_email_task

        send_password_reset_email_task.delay(user_id=user_id)
    except Exception:
        logger.warning(
            "Password reset email could not be enqueued.", exc_info=True
        )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@password_reset_rate_limit
def password_reset_request_view(request):
    """Pošle reset aktívnemu účtu a ostatným vráti rovnakú neutrálnu odpoveď."""
    email = request.data.get("email")

    if not isinstance(email, str) or not email.strip():
        return json_error_response(
            "Email je povinný", "email_required", status.HTTP_400_BAD_REQUEST
        )

    email = email.strip()
    try:
        validate_email(email)
    except DjangoValidationError:
        return json_error_response(
            "Zadajte platnú emailovú adresu",
            "email_invalid",
            status.HTTP_400_BAD_REQUEST,
        )

    # Neaktívny a neexistujúci účet musia mať navonok totožné správanie.
    #
    # Odoslanie e-mailu beží MIMO tohto requestu: synchrónne odosielanie cez
    # SMTP trvalo pri existujúcom účte rádovo dlhšie než odmietnutie
    # neexistujúceho, takže samo o sebe prezrádzalo existenciu účtu – a jeho
    # zlyhanie navyše vracalo 500 tam, kde neexistujúci účet dostal 200.
    # Odteraz je odpoveď za VŠETKÝCH okolností tá istá (účet existuje /
    # neexistuje / je neaktívny / odoslanie zlyhá) a čokoľvek sa stane na
    # pozadí, deje sa to až po nej.
    user = User.objects.filter(email__iexact=email, is_active=True).only("pk").first()
    if user is not None:
        _enqueue_password_reset_email(user_id=user.pk)

    return _password_reset_request_response()


def _revoke_sessions_and_push(user_id):
    """
    Po obnove hesla zneplatní refresh tokeny účtu a zruší všetky jeho odbery push.

    Oboje beží v jednej transakcii pod zámkom používateľa, takže relácia prihlásená po zneplatnení zaregistruje
    odber až po zmazaní a nepríde oň (nález 467). Mazanie je posledný krok a chybu neprehĺta: pokazená transakcia
    sa preto prejaví výnimkou, nie tichým vrátením. Vtedy prebehne oboje samostatne; nič z toho nevyhodí výnimku.
    Táto záložná vetva zámok nemá, takže zmaže aj odber, ktorý medzitým zaregistrovala nová relácia; radšej zmazať
    navyše než nechať starý. Zariadenie so súhlasom a povolenými upozorneniami sa pri ďalšom spustení aplikácie
    po prihlásení zaregistruje znova.
    """
    try:
        with transaction.atomic():
            lock_user_for_web_push(user_id)
            blacklist_user_tokens(user_id)
            delete_web_push_subscriptions_for_user(user_id=user_id)
    except Exception as exc:
        logger.warning(
            "Session cleanup after password reset failed, running separately: %s",
            type(exc).__name__,
        )
        blacklist_user_tokens(user_id)
        try:
            delete_web_push_subscriptions_for_user(user_id=user_id)
        except Exception as retry_exc:
            logger.warning(
                "Push subscriptions removal after password reset failed: %s",
                type(retry_exc).__name__,
            )


def _invalid_link_response(**extra) -> JsonResponse:
    """Odpoveď na odkaz, ktorý nemá platný tvar alebo nepatrí aktívnemu účtu."""
    return json_error_response(
        "Neplatný odkaz na reset hesla",
        "reset_link_invalid",
        status.HTTP_400_BAD_REQUEST,
        **extra,
    )


def _expired_link_response(**extra) -> JsonResponse:
    """Odpoveď na odkaz, ktorého token už neplatí."""
    return json_error_response(
        "Odkaz na reset hesla vypršal alebo je neplatný",
        "reset_link_expired",
        status.HTTP_400_BAD_REQUEST,
        **extra,
    )


def _link_from_body(data) -> tuple[str, str] | None:
    """uid a token z tela požiadavky; `None`, ak telo nemá očakávaný tvar (nie objekt alebo nie texty)."""
    if not isinstance(data, Mapping):
        return None
    uidb64, token = data.get("uid"), data.get("token")
    if not isinstance(uidb64, str) or not isinstance(token, str):
        return None
    uidb64, token = uidb64.strip(), token.strip()
    # Token Django je ASCII; iný (napr. osamotený surogát z JSON) by pri porovnaní skončil chybou 500.
    return (uidb64, token) if uidb64 and token and token.isascii() else None


def _active_user_for_uid(uidb64: str):
    """Aktívny používateľ zo zakódovaného uid; `None`, ak uid nejde prečítať alebo účet nevyhovuje."""
    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        return User.objects.get(pk=uid, is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None


def _confirm_reset(data, uidb64: str, token: str) -> JsonResponse:
    """
    Nastaví nové heslo iba aktívnemu používateľovi s platným tokenom.

    Po zmene hesla zneplatní všetky refresh tokeny účtu (nález 457) a zruší jeho
    odbery push (nález 459), takže sa ostatné zariadenia prihlásia novým heslom.
    Upratovanie je best-effort: jeho výpadok obnovu hesla neblokuje (heslo je už
    zmenené a odkaz spotrebovaný).
    Starý prístupový token prestane platiť hneď: HTTP aj nové spojenie WebSocket
    ho porovnajú s heslom v databáze (nálezy 454 a 492). Otvorené spojenie
    nedostane udalosť overenú až po zápise nového hesla (nález 456).
    """
    new_password = data.get("password")

    if not isinstance(new_password, str) or not new_password:
        return json_error_response(
            "Heslo je povinné", "password_required", status.HTTP_400_BAD_REQUEST
        )

    user = _active_user_for_uid(uidb64)
    if user is None:
        return _invalid_link_response()

    # Skontroluj token
    if not default_token_generator.check_token(user, token):
        return _expired_link_response()

    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as exc:
        return json_error_response(
            "Heslo nespĺňa bezpečnostné požiadavky",
            "reset_password_rejected",
            status.HTTP_400_BAD_REQUEST,
            details=list(exc.messages),
            # Kódy dôvodov (napr. `password_too_common`) v rovnakom poradí ako texty v `details`.
            error_codes={"password": [error.code for error in exc.error_list]},
        )

    try:
        # Nastav nové heslo
        user.set_password(new_password)
        user.save()
    except Exception as e:
        if getattr(settings, "DEBUG", False):
            logger.error(f"Error resetting password: {e}")
        else:
            logger.error("Password reset failed")
        return json_error_response(
            "Chyba pri zmene hesla. Skúste to neskôr.",
            "reset_password_failed",
            status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    if getattr(settings, "DEBUG", False):
        logger.info(f"Password reset successful for user {user.email}")
    else:
        logger.info("Password reset successful")

    # Mimo `try` vyššie: heslo je už zmenené a odkaz spotrebovaný (hash hesla je v
    # ňom), takže žiadna chyba pri upratovaní nesmie vrátiť 500.
    _revoke_sessions_and_push(user.pk)

    return JsonResponse(
        {"message": "Heslo bolo úspešne zmenené. Môžete sa prihlásiť s novým heslom."},
        status=status.HTTP_200_OK,
    )


def _check_reset_link(uidb64: str, token: str) -> JsonResponse:
    """Overí token len pre účet, ktorý je v čase kontroly stále aktívny."""
    user = _active_user_for_uid(uidb64)
    if user is None:
        return _invalid_link_response(valid=False)

    # Skontroluj token
    if not default_token_generator.check_token(user, token):
        return _expired_link_response(valid=False)

    return JsonResponse({"valid": True}, status=status.HTTP_200_OK)


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
@password_reset_verify_rate_limit
def password_reset_verify_token_view(request, uidb64, token):
    """Staršia cesta s tokenom v adrese; ostáva pre otvorené karty a staršiu verziu frontendu (F3 ju odstráni)."""
    return _check_reset_link(uidb64, token)


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@password_reset_verify_rate_limit
def password_reset_check_view(request):
    """Overí odkaz s uid a tokenom v tele požiadavky, aby sa token nedostal do logov (nález 508)."""
    link = _link_from_body(request.data)
    if link is None:
        return _invalid_link_response(valid=False)
    return _check_reset_link(*link)


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@password_reset_confirm_rate_limit
def password_reset_confirm_view(request, uidb64, token):
    """Staršia cesta s tokenom v adrese; ostáva pre otvorené karty a staršiu verziu frontendu (F3 ju odstráni)."""
    data = request.data if isinstance(request.data, Mapping) else {}
    return _confirm_reset(data, uidb64, token)


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@password_reset_confirm_rate_limit
def password_reset_confirm_by_body_view(request):
    """Nastaví heslo s uid a tokenom v tele požiadavky, aby sa token nedostal do logov (nález 508)."""
    link = _link_from_body(request.data)
    if link is None:
        return _invalid_link_response()
    return _confirm_reset(request.data, *link)
