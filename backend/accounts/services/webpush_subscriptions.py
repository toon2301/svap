from __future__ import annotations

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import Exists, F, OuterRef, Q
from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from accounts.refresh_sessions import session_is_revoked
from accounts.webpush_models import WebPushSubscription

from .settings import get_or_create_user_profile
from .webpush_crypto import (
    encrypt_web_push_value,
    hash_web_push_endpoint,
    normalize_web_push_endpoint,
    normalize_web_push_key,
)


def _normalize_positive_ids(values) -> tuple[int, ...]:
    normalized: list[int] = []
    for value in values or []:
        try:
            parsed = int(value)
        except (TypeError, ValueError):
            continue
        if parsed > 0:
            normalized.append(parsed)
    return tuple(sorted(set(normalized)))


def upsert_web_push_subscription(
    *,
    user,
    endpoint: str,
    p256dh: str,
    auth: str,
    user_agent: str = "",
    device_label: str = "",
    session_id: str,
    session_jti: str,
):
    """
    Uloží odber zariadenia a naviaže ho na reláciu `session_id` s aktuálnym refresh tokenom `session_jti`.

    Väzba sa zapisuje s rovnakým časom ako `last_seen_at`; bez tejto zhody sa na odber nedoručuje (nález 485).
    """
    get_or_create_user_profile(user)
    normalized_endpoint = normalize_web_push_endpoint(endpoint)
    normalized_p256dh = normalize_web_push_key(p256dh, field_name="p256dh")
    normalized_auth = normalize_web_push_key(auth, field_name="auth")
    endpoint_hash = hash_web_push_endpoint(normalized_endpoint)
    now = timezone.now()

    defaults = {
        "user": user,
        "endpoint_encrypted": encrypt_web_push_value(normalized_endpoint),
        "p256dh_encrypted": encrypt_web_push_value(normalized_p256dh),
        "auth_encrypted": encrypt_web_push_value(normalized_auth),
        "user_agent": (user_agent or "").strip()[:512],
        "device_label": (device_label or "").strip()[:120],
        "is_active": True,
        "last_seen_at": now,
        "session_id": session_id,
        "session_jti": session_jti,
        "session_bound_at": now,
        "failure_count": 0,
        "last_failure_at": None,
    }

    for _ in range(2):
        try:
            with transaction.atomic():
                subscription, created = WebPushSubscription.objects.update_or_create(
                    endpoint_hash=endpoint_hash,
                    defaults=defaults,
                )
                return subscription, created
        except IntegrityError:
            continue

    with transaction.atomic():
        subscription = WebPushSubscription.objects.select_for_update().get(
            endpoint_hash=endpoint_hash
        )
        for field, value in defaults.items():
            setattr(subscription, field, value)
        subscription.save(update_fields=[*defaults.keys(), "updated_at"])
        return subscription, False


def lock_user_for_web_push(user_id: int) -> None:
    """
    Zamkne riadok používateľa, aby registrácia a mazanie odberov toho istého účtu nebežali naraz (nález 459).

    Musí bežať v transakcii. `FOR NO KEY UPDATE` nebráni zápisom, ktoré na používateľa iba odkazujú.
    """
    list(
        get_user_model()
        .objects.select_for_update(no_key=True)
        .filter(pk=user_id)
        .values_list("pk", flat=True)
    )


def _bound_session_token():
    """Nezneplatnený token, na ktorý je odber naviazaný, vydaný jeho vlastníkovi (poddotaz nad odberom)."""
    return OutstandingToken.objects.filter(
        jti=OuterRef("session_jti"),
        user_id=OuterRef("user_id"),
        blacklistedtoken__isnull=True,
    )


def delete_web_push_subscriptions_for_session(
    *, user_id: int, session_id: str, endpoint: str | None = None
) -> int:
    """
    Zmaže odbery ukončenej relácie a vráti ich počet (nálezy 485 až 488).

    S `endpoint` zmaže aj odber tohto zariadenia, ak nepatrí inej živej relácii (starší riadok bez väzby alebo po
    skončenej relácii). Odber novšej relácie na tom istom zariadení oneskorené odhlásenie nezasiahne (486).
    """
    with transaction.atomic():
        lock_user_for_web_push(user_id)
        criteria = Q(session_id=session_id)
        if endpoint is not None:
            live = _bound_session_token().filter(expires_at__gt=timezone.now())
            criteria |= Q(endpoint_hash=hash_web_push_endpoint(endpoint)) & ~Exists(live)
        deleted, _ = WebPushSubscription.objects.filter(
            criteria, user_id=user_id
        ).delete()
    return deleted


def refresh_web_push_session(*, user_id: int, session_id: str, session_jti: str) -> None:
    """
    Po obnove tokenu naviaže odbery relácie na nový token a posunie im limit neaktivity (nálezy 463 a 485).

    Presúva len riadky s neporušenou väzbou: riadok zapísaný starším kódom (`session_bound_at` sa nezhoduje
    s `last_seen_at`) sa doručí až po novej registrácii. Pod zámkom používateľa nepredbehne rozbehnutú
    registráciu a medzitým ukončenej relácii nepomôže.
    """
    with transaction.atomic():
        lock_user_for_web_push(user_id)
        if session_is_revoked(user_id, session_id):
            return
        now = timezone.now()
        WebPushSubscription.objects.filter(
            user_id=user_id,
            session_id=session_id,
            session_bound_at=F("last_seen_at"),
        ).update(
            session_jti=session_jti,
            session_bound_at=now,
            last_seen_at=now,
            updated_at=now,
        )


def delete_web_push_subscriptions_for_user(
    *, user_id: int, endpoint: str | None = None
) -> int:
    """
    Zmaže odbery účtu (všetky, alebo len odber zariadenia s daným `endpoint`) a vráti ich počet.

    Volá sa po odhlásení a obnove hesla, až po zneplatnení tokenov: pod zámkom používateľa sa registrácia, ktorá
    reláciu skontrolovala skôr, dokončí pred týmto zmazaním, a neskoršia už kontrolou neprejde (nález 459).
    """
    with transaction.atomic():
        lock_user_for_web_push(user_id)
        queryset = WebPushSubscription.objects.filter(user_id=user_id)
        if endpoint is not None:
            queryset = queryset.filter(
                endpoint_hash=hash_web_push_endpoint(endpoint)
            )
        deleted, _ = queryset.delete()
    return deleted


# Relácia sa musela registrovať alebo obnoviť aspoň raz za tento čas, inak push nechodí (nález 463).
WEB_PUSH_MAX_INACTIVITY = timedelta(days=30)


def get_active_web_push_subscriptions_for_users(
    *,
    user_ids,
    subscription_ids=None,
):
    """
    Vráti aktívne odbery, na ktoré sa smie doručiť push.

    Odber musí byť naviazaný na nezneplatnený refresh token svojho vlastníka, a to väzbou z tej istej registrácie
    alebo obnovy ako `last_seen_at` (nálezy 485 a 463), najviac pred `WEB_PUSH_MAX_INACTIVITY`. Po odhlásení či
    obnove hesla token neplatí a riadok zapísaný starším kódom väzbu nezosúladí. Po `flushexpiredtokens` (dnes sa
    nespúšťa) by vypadli aj odbery relácií starších než refresh token.

    Deaktivovaný účet push nedostane (nález 465). Po deaktivácii cez admin sa po opätovnej aktivácii doručovanie
    obnoví. Hromadné `update(is_active=False)` zneplatní aj ešte platné tokeny, po ňom teda až po novom prihlásení;
    odber naviazaný na už vypršaný token sa po aktivácii doručuje ďalej (najviac `WEB_PUSH_MAX_INACTIVITY`).
    """
    normalized_user_ids = _normalize_positive_ids(user_ids)
    if not normalized_user_ids:
        return WebPushSubscription.objects.none()

    queryset = WebPushSubscription.objects.filter(
        Exists(_bound_session_token()),
        user_id__in=normalized_user_ids,
        is_active=True,
        user__is_active=True,
        user__profile__push_notifications=True,
        last_seen_at__gte=timezone.now() - WEB_PUSH_MAX_INACTIVITY,
        session_bound_at=F("last_seen_at"),
    ).only(
        "id",
        "user_id",
        "endpoint_encrypted",
        "p256dh_encrypted",
        "auth_encrypted",
        "is_active",
        "last_failure_at",
        "last_success_at",
        "failure_count",
    )

    if subscription_ids is not None:
        normalized_subscription_ids = _normalize_positive_ids(subscription_ids)
        if not normalized_subscription_ids:
            return WebPushSubscription.objects.none()
        queryset = queryset.filter(id__in=normalized_subscription_ids)

    return queryset.order_by("id")


def _save_delivery_state(subscription: WebPushSubscription, **fields) -> None:
    """
    Zapíše výsledok doručenia do odberu.

    Odber mohlo počas odosielania zmazať odhlásenie alebo zmazanie účtu. `save(update_fields=...)` by vtedy
    vyhodil `DatabaseError` a ďalšie zariadenia by push nedostali, `update()` chýbajúci riadok preskočí.
    """
    for field, value in fields.items():
        setattr(subscription, field, value)
    WebPushSubscription.objects.filter(pk=subscription.pk).update(
        **fields, updated_at=timezone.now()
    )


def mark_web_push_delivery_success(*, subscription: WebPushSubscription) -> None:
    """Zaznamená úspešné doručenie a vynuluje počítadlo zlyhaní."""
    _save_delivery_state(
        subscription,
        last_success_at=timezone.now(),
        last_failure_at=None,
        failure_count=0,
    )


def mark_web_push_delivery_failure(
    *,
    subscription: WebPushSubscription,
    deactivate: bool = False,
) -> None:
    """Zaznamená zlyhanie doručenia; pri zrušenom odbere (`deactivate`) ho vypne."""
    fields = {
        "last_failure_at": timezone.now(),
        "failure_count": int(subscription.failure_count or 0) + 1,
    }
    if deactivate and subscription.is_active:
        fields["is_active"] = False
    _save_delivery_state(subscription, **fields)
