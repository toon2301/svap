"""Zápis z karty, ktorá zobrazuje iný účet než prihlásený, server odmietne (nález 480)."""

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APIClient

from accounts.authentication import SwaplyRefreshToken

User = get_user_model()


@pytest.fixture(autouse=True)
def isolated_cache(db):
    """Limity a vyrovnávacia pamäť prihlásenia nesmú pretekať medzi scenármi."""
    cache.clear()
    yield
    cache.clear()


def _account(name):
    """Overený účet."""
    return User.objects.create_user(
        username=name, email=f"{name}@example.com", password="StrongPass123"
    )


def _signed_in(user):
    """Klient s cookies prihláseného účtu."""
    client = APIClient()
    refresh = SwaplyRefreshToken.for_user(user)
    client.cookies["access_token"] = str(refresh.access_token)
    client.cookies["refresh_token"] = str(refresh)
    return client


def _update_bio(client, account_header=None):
    """Zápis do profilu; `account_header` je účet, ktorý karta zobrazuje."""
    extra = {}
    if account_header is not None:
        extra["HTTP_X_SVAPLY_ACCOUNT"] = str(account_header)
    return client.patch(
        reverse("accounts:update_profile"), {"bio": "zmena"}, format="json", **extra
    )


@pytest.fixture
def account_a(db):
    """Účet, ktorý zobrazuje karta."""
    return _account("karta-a")


@pytest.fixture
def account_b(db):
    """Účet prihlásený v prehliadači."""
    return _account("karta-b")


def test_zapis_z_karty_s_inym_uctom_sa_neprijme(account_a, account_b):
    """Zápis z karty s účtom A pri prihlásenom účte B skončí 409 a profil sa nezmení."""
    response = _update_bio(_signed_in(account_b), account_header=account_a.pk)

    assert response.status_code == 409
    assert response.json()["error_code"] == "account_mismatch"
    account_b.refresh_from_db()
    assert not account_b.bio


@pytest.mark.parametrize("hlavicka", ["vlastny", None])
def test_zapis_vlastneho_uctu_aj_bez_hlavicky_prejde(account_a, hlavicka):
    """Zhodná alebo chýbajúca hlavička zápis neobmedzí."""
    response = _update_bio(
        _signed_in(account_a),
        account_header=account_a.pk if hlavicka == "vlastny" else None,
    )

    assert response.status_code == 200
    account_a.refresh_from_db()
    assert account_a.bio == "zmena"


def test_nezmyselna_hlavicka_zapis_odmietne(account_a):
    """Nečitateľná hlavička sa berie ako nezhoda účtu."""
    response = _update_bio(_signed_in(account_a), account_header="niekto")

    assert response.status_code == 409


def test_citanie_s_inym_uctom_v_hlavicke_prejde(account_a, account_b):
    """Čítanie sa neobmedzuje; odpoveď patrí prihlásenému účtu."""
    response = _signed_in(account_b).get(
        reverse("accounts:me"), HTTP_X_SVAPLY_ACCOUNT=str(account_a.pk)
    )

    assert response.status_code == 200
    assert response.json()["id"] == account_b.pk


def test_cors_povoli_hlavicku_uctu(settings):
    """Prehliadač smie hlavičku účtu poslať aj z inej domény."""
    assert "x-svaply-account" in settings.CORS_ALLOW_HEADERS
    assert "x-csrftoken" in settings.CORS_ALLOW_HEADERS
