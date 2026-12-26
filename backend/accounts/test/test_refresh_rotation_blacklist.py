"""Obnova tokenu nesmie vydať nástupcu, kým starý token nie je zneplatnený v databáze (revízia K97).

`SwaplyRefreshToken.blacklist()` chybu databázy pri odhlásení pohltí, aby odhlásenie nezlyhalo. Obnova tokenu overuje
blacklist len v databáze, takže po pohltenej chybe by ostal starý token platný a k nemu by vznikol nový.
"""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import DatabaseError
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)

from accounts.authentication import SwaplyRefreshToken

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


def test_zlyhany_zapis_do_blacklistu_nevyda_nastupcu(refresh_token):
    """Chyba databázy pri zneplatnení starého tokenu obnovu odmietne a nič nové nevydá."""
    issued = OutstandingToken.objects.count()

    with patch.object(
        BlacklistedToken.objects, "get_or_create", side_effect=DatabaseError("zlyhanie")
    ):
        response = _refresh(refresh_token)

    assert response.status_code == 401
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
