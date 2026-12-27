"""Výpadok databázy pri overení prístupového tokenu je 503, nie neplatné prihlásenie (nález 463)."""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import InterfaceError, OperationalError
from rest_framework.test import APIClient
from rest_framework_simplejwt.exceptions import InvalidToken

from accounts.authentication import (
    AuthenticationUnavailable,
    SwaplyJWTAuthentication,
    SwaplyRefreshToken,
)

User = get_user_model()

ME_URL = "/api/auth/me/"


@pytest.fixture
def user(db):
    """Bežný aktívny účet s prázdnou cache prihlásenia."""
    cache.clear()
    return User.objects.create_user(
        username="outage", email="outage@example.com", password="StrongPass123", is_active=True
    )


def _client_with_access(user) -> APIClient:
    """Klient s platnou prístupovou cookie daného účtu."""
    client = APIClient()
    client.cookies["access_token"] = str(SwaplyRefreshToken.for_user(user).access_token)
    return client


@pytest.mark.parametrize("error", [OperationalError("db down"), InterfaceError("closed")])
def test_vypadok_databazy_pri_overeni_tokenu_je_503(user, error):
    """Chyba spojenia s databázou nesmie klienta odhlásiť: odpoveď je 503, nie 401."""
    client = _client_with_access(user)

    with patch.object(User.objects, "get", side_effect=error):
        response = client.get(ME_URL)

    assert response.status_code == 503
    assert response.data["error_code"] == "request_failed"


def test_vypadok_databazy_nepusti_detaily_do_odpovede_ani_do_logu(user, caplog):
    """Do odpovede ani do logu neprejde text chyby databázy (môže obsahovať hostiteľa)."""
    client = _client_with_access(user)

    with patch.object(User.objects, "get", side_effect=OperationalError("tajny-host")):
        response = client.get(ME_URL)

    assert "tajny-host" not in response.content.decode()
    assert "tajny-host" not in caplog.text


def test_neaktivny_ucet_ostava_neplatnym_prihlasenim(user):
    """Vypnutý účet sa naďalej odmietne ako neplatný token (401)."""
    client = _client_with_access(user)
    User.objects.filter(pk=user.pk).update(is_active=False)
    cache.clear()

    response = client.get(ME_URL)

    assert response.status_code == 401


def test_zmazany_ucet_ostava_neplatnym_prihlasenim(user):
    """Neexistujúci účet je naďalej neplatný token, nie výpadok služby."""
    with pytest.raises(InvalidToken):
        SwaplyJWTAuthentication().get_user({"user_id": user.pk + 1000, "token_type": "access"})


def test_get_user_pri_vypadku_nevyhodi_invalid_token(user):
    """Samotná metóda hlási výpadok osobitnou výnimkou, ktorú WebSocket aj API odmietnu."""
    with patch.object(User.objects, "get", side_effect=OperationalError("db down")):
        with pytest.raises(AuthenticationUnavailable) as excinfo:
            SwaplyJWTAuthentication().get_user({"user_id": user.pk, "token_type": "access"})

    assert not isinstance(excinfo.value, InvalidToken)
