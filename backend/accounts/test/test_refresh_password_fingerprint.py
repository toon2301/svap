"""Refresh token nesie odtlačok hesla, s ktorým relácia vznikla (nález 469).

Prihlásenie alebo obnova tokenu, ktoré bežia súbežne so zmenou hesla, môžu vydať token až po tom, čo obnova hesla
zneplatnila živé tokeny. Taký token blacklist nezachytí. Odtlačok hesla ho aj tak odmietne pri obnove aj pri
registrácii push. Prístupový (access) token odtlačok nesie kvôli WebSocketu (nález 492); cez HTTP sa neporovnáva,
takže tam platí ešte najviac 15 minút.

Zmenu hesla tu robí priamy zápis bez zneplatnenia tokenov, čo je presne stav po takom súbehu.
"""

from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlparse

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from accounts.authentication import PASSWORD_CLAIM, SwaplyRefreshToken
from accounts.models import WebPushSubscription

User = get_user_model()

PASSWORD = "StrongPass123"
NEW_PASSWORD = "NewStrong123"


@pytest.fixture(autouse=True)
def isolated_cache(db):
    """Stav prihlásenia a limitov nesmie pretekať medzi scenármi."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def account(db):
    """Overený účet, ktorému sa v testoch mení heslo."""
    return User.objects.create_user(
        username="pwd-claim",
        email="pwd-claim@example.com",
        password=PASSWORD,
        is_verified=True,
    )


def _change_password(user):
    """Zmení heslo v databáze bez zneplatnenia tokenov, ako keď token vznikne až po obnove hesla."""
    stored = User.objects.get(pk=user.pk)
    stored.set_password(NEW_PASSWORD)
    stored.save(update_fields=["password"])


def _refresh(token):
    """Obnovenie prihlásenia z refresh cookie s daným tokenom; vracia klienta s cookies po odpovedi a odpoveď."""
    client = APIClient()
    client.cookies["refresh_token"] = str(token)
    return client, client.post(reverse("token_refresh"), {}, format="json")


def _claims(token):
    """Obsah refresh tokenu bez overenia platnosti (podpis sa v teste neskúma)."""
    return RefreshToken(str(token), verify=False).payload


def test_login_stamps_refresh_and_access_token(account):
    """Prihlásenie dá rovnaký odtlačok refresh aj prístupovému tokenu."""
    client = APIClient()
    response = client.post(
        reverse("accounts:login"),
        {"email": account.email, "password": PASSWORD},
        format="json",
    )
    assert response.status_code == 200

    refresh = _claims(client.cookies["refresh_token"].value)
    access = AccessToken(client.cookies["access_token"].value)
    assert access.payload[PASSWORD_CLAIM] == refresh[PASSWORD_CLAIM]


@patch("accounts.views.google_oauth_simple.requests.get")
@patch("accounts.views.google_oauth_simple.requests.post")
def test_google_login_stamps_refresh_token(mock_post, mock_get, account, settings):
    """Aj relácia z Google prihlásenia nesie odtlačok a hneď po vydaní sa dá obnoviť."""
    settings.GOOGLE_OAUTH2_CLIENT_ID = "id"
    settings.GOOGLE_OAUTH2_SECRET = "secret"
    settings.FRONTEND_CALLBACK_URL = "http://localhost:3000/auth/callback"
    settings.BACKEND_CALLBACK_URL = "http://localhost:8000/api/oauth/google/callback/"
    mock_post.return_value = Mock(status_code=200, json=lambda: {"access_token": "at"})
    mock_get.return_value = Mock(
        status_code=200,
        json=lambda: {"email": "google-new@example.com", "given_name": "G"},
    )
    client = APIClient()
    start = client.get(
        reverse("accounts:google_login"),
        {"callback": "http://localhost:3000/auth/callback"},
    )
    query = parse_qs(urlparse(start["Location"]).query)
    path = urlparse(query["redirect_uri"][0]).path

    response = client.get(f"{path}?code=ok&state={query['state'][0]}")

    assert "oauth=success" in response["Location"]
    token = response.cookies["refresh_token"].value
    assert PASSWORD_CLAIM in _claims(token)
    assert _refresh(token)[1].status_code == 200


def test_rotation_keeps_claim_and_password_change_ends_the_session(account):
    """Po rotácii odtlačok ostane; po zmene hesla sa token neobnoví a nevydá nové cookies."""
    client, response = _refresh(SwaplyRefreshToken.for_user(account))
    assert response.status_code == 200
    rotated = client.cookies["refresh_token"].value
    assert PASSWORD_CLAIM in _claims(rotated)

    _change_password(account)

    client, response = _refresh(rotated)
    assert response.status_code == 401
    assert "access_token" not in response.cookies
    assert "refresh_token" not in response.cookies


def test_token_issued_with_old_password_after_the_change_is_rejected(account):
    """Súbeh prihlásenia so zmenou hesla: token vydaný zo starého objektu po zmene neprejde."""
    stale = User.objects.get(pk=account.pk)
    _change_password(account)

    _, response = _refresh(SwaplyRefreshToken.for_user(stale))

    assert response.status_code == 401


def test_token_from_before_deploy_is_accepted_and_stamped_on_rotation(account):
    """Token bez odtlačku nikoho neodhlási; rotácia ho doplní a zmena hesla potom reláciu ukončí."""
    legacy = RefreshToken.for_user(account)
    assert PASSWORD_CLAIM not in legacy.payload

    client, response = _refresh(legacy)

    assert response.status_code == 200
    rotated = client.cookies["refresh_token"].value
    assert PASSWORD_CLAIM in _claims(rotated)

    _change_password(account)
    _, response = _refresh(rotated)
    assert response.status_code == 401


def test_stamp_uses_password_seen_during_verification(account):
    """Zmena hesla medzi overením starého tokenu a jeho rotáciou: doplnený odtlačok patrí starému heslu."""
    token = SwaplyRefreshToken(str(RefreshToken.for_user(account)))
    _change_password(account)

    token.set_jti()
    token.outstand()

    with pytest.raises(TokenError):
        SwaplyRefreshToken(str(token))


def test_token_of_deleted_account_is_rejected(account):
    """Token účtu, ktorý už neexistuje, sa neoverí."""
    token = str(SwaplyRefreshToken.for_user(account))
    User.objects.filter(pk=account.pk).delete()

    with pytest.raises(TokenError):
        SwaplyRefreshToken(token)


def test_push_registration_rejects_session_after_password_change(account, settings):
    """
    Po zmene hesla odber neuloží ani stará relácia (401, nález 454), ani nová prístupová cookie so starou obnovovacou
    (403, nález 469).
    """
    from cryptography.fernet import Fernet

    settings.WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY = Fernet.generate_key().decode(
        "utf-8"
    )
    refresh = SwaplyRefreshToken.for_user(account)
    client = APIClient()
    client.cookies["access_token"] = str(refresh.access_token)
    client.cookies["refresh_token"] = str(refresh)
    _change_password(account)
    data = {
        "subscription": {
            "endpoint": "https://push.example.test/subscriptions/pwd-claim",
            "keys": {"p256dh": "p256dh-test-key", "auth": "auth-test-key"},
        },
        "expected_user_id": account.pk,
    }
    url = reverse("accounts:push_subscriptions")

    stara = client.post(url, data, format="json")
    client.cookies["access_token"] = str(
        SwaplyRefreshToken.for_user(User.objects.get(pk=account.pk)).access_token
    )
    zmiesana = client.post(url, data, format="json")

    assert stara.status_code == 401
    assert zmiesana.status_code == 403
    assert zmiesana.data["error_code"] == "push_session_mismatch"
    assert not WebPushSubscription.objects.filter(user=account).exists()
