"""Obnova tokenu nesmie vydať nástupcu, kým starý token nie je zneplatnený v databáze (revízia K97).

`SwaplyRefreshToken.blacklist()` chybu databázy pri odhlásení pohltí, aby odhlásenie nezlyhalo. Obnova tokenu overuje
blacklist len v databáze, takže po pohltenej chybe by ostal starý token platný a k nemu by vznikol nový.

Chyba databázy nie je neplatné prihlásenie: obnova vráti 503, nič nezapíše ani nezmení cookies a klient ju skúsi
neskôr.
"""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import DatabaseError, InterfaceError, OperationalError, connection
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)

from accounts.authentication import RotatingRefreshToken, SwaplyRefreshToken
from accounts.views.token_refresh_cookie import _rl_key

User = get_user_model()


@pytest.fixture(autouse=True)
def isolated_cache(db):
    """Značky relácií a limity nesmú pretekať medzi scenármi."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def refresh_token(db):
    """Refresh token novej relácie overeného účtu."""
    user = User.objects.create_user(
        username="rotacia",
        email="rotacia@example.com",
        password="StrongPass123",
        is_verified=True,
    )
    return str(SwaplyRefreshToken.for_user(user))


def _refresh(token):
    """Obnovenie prihlásenia z cookie s daným tokenom."""
    client = APIClient()
    client.cookies["refresh_token"] = token
    return client.post(reverse("token_refresh"), {}, format="json")


def _outage(kind):
    """Chyba databázy pri obnove: zlyhá dopyt, spojenie alebo až zápis nástupcu po zneplatnení starého tokenu."""
    if kind == "zápis nástupcu":
        return patch.object(
            RotatingRefreshToken,
            "outstand",
            side_effect=OperationalError("zlyhanie"),
        )
    error = InterfaceError if kind == "spojenie" else OperationalError

    def fail(execute, sql, params, many, context):
        """Namiesto vykonania SQL príkazu vyhodí zvolenú chybu databázy."""
        raise error("zlyhanie")

    return connection.execute_wrapper(fail)


def test_zlyhany_zapis_do_blacklistu_nevyda_nastupcu(refresh_token):
    """Chyba databázy pri zneplatnení starého tokenu obnovu odmietne a nič nové nevydá."""
    issued = OutstandingToken.objects.count()

    with patch.object(
        BlacklistedToken.objects, "get_or_create", side_effect=DatabaseError("zlyhanie")
    ):
        response = _refresh(refresh_token)

    assert response.status_code == 503
    assert "refresh_token" not in response.cookies
    assert "access_token" not in response.cookies
    assert OutstandingToken.objects.count() == issued


def test_po_zotaveni_databazy_sa_tym_istym_tokenom_da_obnovit(refresh_token):
    """Odmietnutá obnova starý token nezneplatní, takže ďalší pokus prejde."""
    with patch.object(
        BlacklistedToken.objects, "get_or_create", side_effect=DatabaseError("zlyhanie")
    ):
        _refresh(refresh_token)

    response = _refresh(refresh_token)

    assert response.status_code == 200
    assert response.cookies["refresh_token"].value != refresh_token


@pytest.mark.parametrize("kind", ["dopyt", "spojenie", "zápis nástupcu"])
def test_vypadok_databazy_vrati_503_a_relacia_ostane(refresh_token, kind):
    """Aj s prístupovou cookie: cookies sa nezmenia a po zotavení sa obnoví tým istým tokenom."""
    client = APIClient()
    client.cookies["refresh_token"] = refresh_token
    client.cookies["access_token"] = str(SwaplyRefreshToken(refresh_token).access_token)
    # Bez vyrovnávacej pamäte by overenie prístupovej cookie muselo siahnuť do databázy.
    cache.clear()

    with _outage(kind):
        response = client.post(reverse("token_refresh"), {}, format="json")

    assert response.status_code == 503
    assert "refresh_token" not in response.cookies
    assert "access_token" not in response.cookies
    assert _refresh(refresh_token).status_code == 200


@override_settings(RATE_LIMITING_ENABLED=True, RATE_LIMIT_DISABLED=False)
def test_vypadok_databazy_sa_nepocita_medzi_zlyhane_pokusy(refresh_token):
    """Opakované pokusy počas výpadku nevyčerpajú limit zlyhaných obnov."""
    with _outage("dopyt"):
        statuses = [_refresh(refresh_token).status_code for _ in range(6)]

    assert statuses == [503] * 6
    assert cache.get(_rl_key(ip="127.0.0.1", action="token_refresh_failed")) is None


@override_settings(CSRF_ENFORCE_API=True)
def test_obnova_bez_platneho_csrf_tokenu_je_odmietnuta(refresh_token):
    """Endpoint neoveruje prístupovú cookie, CSRF však middleware vynucuje ďalej."""
    client = APIClient(enforce_csrf_checks=True)
    client.cookies["refresh_token"] = refresh_token
    client.cookies["csrftoken"] = "a" * 32

    response = client.post(reverse("token_refresh"), {}, format="json")

    assert response.status_code == 403
    assert not BlacklistedToken.objects.exists()
