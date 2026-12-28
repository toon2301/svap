"""
WebSocket po zmene hesla a deaktivácii účtu (nálezy 492, 456, 493 a časť 454 pre WebSocket).

Účet a odtlačok hesla sa overujú priamo v databáze pri pripojení aj pred každou udalosťou, takže ochrana nezávisí od
vynúteného odpojenia, ktoré sa môže stratiť alebo sa vôbec neposiela. Testy idú cez skutočný middleware, consumer
a kanálovú vrstvu v pamäti; dopyty servera bežia v inom vlákne, preto potrebujú `transaction=True`.
"""

import json
import logging
from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlparse

import pytest
from asgiref.sync import async_to_sync
from channels.db import database_sync_to_async
from channels.layers import get_channel_layer
from channels.routing import URLRouter
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import OperationalError
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from accounts.authentication import (
    PASSWORD_CLAIM,
    SwaplyRefreshToken,
    warm_user_auth_cache,
)
from accounts.consumers import NotificationConsumer
from accounts.models import EmailVerification
from swaply.routing import websocket_urlpatterns
from swaply.ws_auth import JwtAuthMiddleware

User = get_user_model()

pytestmark = pytest.mark.django_db(transaction=True)

PASSWORD = "StrongPass123"
NEW_PASSWORD = "NewStrong123"
# Text simulovanej chyby databázy; do logu sa nesmie dostať.
DB_ERROR_TEXT = "nedostupny-server-db.internal"

APP = JwtAuthMiddleware(URLRouter(websocket_urlpatterns))


@pytest.fixture(autouse=True)
def cista_cache():
    """Stav prihlásenia a limitov nesmie pretekať medzi scenármi."""
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def ucet():
    """Overený účet, ktorému sa v testoch mení heslo alebo aktivita."""
    return User.objects.create_user(
        username="ws-ucet",
        email="ws-ucet@example.com",
        password=PASSWORD,
        is_verified=True,
    )


def _access(user):
    """Prístupový token novej relácie, ako ho vydáva prihlásenie."""
    return str(SwaplyRefreshToken.for_user(user).access_token)


def _zmen_heslo(user):
    """Zmení heslo v databáze bez akéhokoľvek odpojenia."""
    stored = User.objects.get(pk=user.pk)
    stored.set_password(NEW_PASSWORD)
    stored.save(update_fields=["password"])


def _deaktivuj_bez_signalov(user):
    """Deaktivácia priamym zápisom: žiadne vynútené odpojenie, ako keď sa stratí (nález 456)."""
    User.objects.filter(pk=user.pk).update(is_active=False)


def _deaktivuj_ako_administracia(user):
    """Deaktivácia cez `save()`, ktorá vynútené odpojenie neposiela (nález 493)."""
    stored = User.objects.get(pk=user.pk)
    stored.is_active = False
    stored.save()


def _vypadok_databazy():
    """Každý dopyt zlyhá tak, ako pri nedostupnej databáze."""
    return patch(
        "django.db.backends.utils.CursorWrapper._execute_with_wrappers",
        side_effect=OperationalError(DB_ERROR_TEXT),
    )


def _spojenie(token):
    """Skúšobné spojenie s middleware a consumerom; token ide v prístupovej cookie ako z prehliadača."""
    headers = [(b"cookie", f"access_token={token}".encode())]
    return WebsocketCommunicator(APP, "/ws/notifications/", headers=headers)


async def _posli_udalost(user_id, n=1):
    """Pošle skúšobnú udalosť s číslom `n` do skupiny účtu, rovnako ako `notify_user`."""
    await get_channel_layer().group_send(
        f"user_{user_id}",
        {"type": "notify", "event": {"type": "skuska", "n": n}},
    )


def _sa_pripoji(token):
    """Či server spojenie s daným tokenom prijme."""

    async def scenar():
        """Skúsi sa pripojiť a hneď sa odpojí; vráti, či server spojenie prijal."""
        spojenie = _spojenie(token)
        pripojene, _ = await spojenie.connect()
        await spojenie.disconnect()
        return pripojene

    return async_to_sync(scenar)()


def _po_zmene(user, token, zmena):
    """
    Pripojí sa, vykoná `zmena` a pošle dve udalosti. Vráti prvý výstup servera a potvrdí, že po zatvorení už žiadny
    ďalší nepríde.
    """

    async def scenar():
        """Pripojenie, zmena účtu a udalosti po nej; vráti prvú odpoveď servera."""
        spojenie = _spojenie(token)
        pripojene, _ = await spojenie.connect()
        assert pripojene
        await database_sync_to_async(zmena)(user)
        await _posli_udalost(user.pk, 1)
        vystup = await spojenie.receive_output(timeout=1)
        if vystup["type"] == "websocket.close":
            await _posli_udalost(user.pk, 2)
            assert await spojenie.receive_nothing(timeout=0.3)
        await spojenie.disconnect()
        return vystup

    return async_to_sync(scenar)()


def _udalost(vystup):
    """Obsah doručenej udalosti; test zlyhá, ak server namiesto správy poslal niečo iné."""
    assert vystup["type"] == "websocket.send"
    return json.loads(vystup["text"])


# --------------------------------------------------------------------------- #
# Pripojenie
# --------------------------------------------------------------------------- #
def test_prihlaseny_ucet_sa_pripoji_a_dostane_udalost(ucet):
    """Platné prihlásenie bez zmeny účtu: spojenie sa prijme a udalosť sa doručí."""
    vystup = _po_zmene(ucet, _access(ucet), lambda user: None)

    assert _udalost(vystup) == {"type": "skuska", "n": 1}


def test_token_bez_odtlacku_hesla_sa_nepripoji(ucet):
    """Token vydaný pred nasadením odtlačok nemá; po obnove prihlásenia ho už dostane."""
    token = RefreshToken.for_user(ucet).access_token
    assert PASSWORD_CLAIM not in token.payload

    assert _sa_pripoji(str(token)) is False


def test_token_vydany_pred_zmenou_hesla_sa_nepripoji(ucet):
    """Po zmene hesla starý prístupový token neotvorí nové spojenie, hoci ešte nevypršal (nález 492)."""
    token = _access(ucet)
    _zmen_heslo(ucet)

    assert _sa_pripoji(token) is False


def test_deaktivovany_ucet_sa_nepripoji_ani_so_zastaranou_cache(ucet):
    """Vyrovnávacia pamäť prihlásenia ešte hovorí „aktívny“; rozhoduje databáza."""
    token = _access(ucet)
    assert warm_user_auth_cache(ucet) is True
    _deaktivuj_bez_signalov(ucet)

    assert _sa_pripoji(token) is False


def test_vypadok_databazy_pri_pripojeni_spojenie_odmietne(ucet, caplog):
    """Keď sa účet nedá overiť, spojenie sa neprijme a do logu ide len typ chyby; po obnovení sa token pripojí."""
    token = _access(ucet)
    caplog.set_level(logging.INFO, logger="swaply.ws_auth")

    with _vypadok_databazy():
        assert _sa_pripoji(token) is False

    assert "error=OperationalError" in caplog.text
    assert DB_ERROR_TEXT not in caplog.text
    # Po obnovení databázy sa ten istý token pripojí.
    assert _sa_pripoji(token) is True


# --------------------------------------------------------------------------- #
# Doručovanie
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize(
    "zmena",
    [_zmen_heslo, _deaktivuj_bez_signalov, _deaktivuj_ako_administracia],
    ids=["zmena-hesla", "strateny-force-logout", "deaktivacia-v-administracii"],
)
def test_po_zmene_udalost_nedoruci_a_spojenie_zavrie(ucet, zmena):
    """Po zmene hesla alebo deaktivácii sa ďalšia udalosť nedoručí a spojenie sa zavrie 4401 (492, 456, 493)."""
    vystup = _po_zmene(ucet, _access(ucet), zmena)

    assert vystup == {"type": "websocket.close", "code": 4401}


def test_vypadok_databazy_pri_dorucovani_nic_neposle_a_zavrie(ucet, caplog):
    """Keď sa účet nedá overiť, udalosť sa nedoručí a klient sa pripojí znova."""
    token = _access(ucet)

    async def scenar():
        """Prvá udalosť príde počas výpadku databázy, druhá po jeho skončení."""
        spojenie = _spojenie(token)
        pripojene, _ = await spojenie.connect()
        assert pripojene
        with _vypadok_databazy():
            await _posli_udalost(ucet.pk, 1)
            prvy = await spojenie.receive_output(timeout=1)
        # Databáza je späť, ale zatvorené spojenie už nič nedoručí.
        await _posli_udalost(ucet.pk, 2)
        assert await spojenie.receive_nothing(timeout=0.3)
        await spojenie.disconnect()
        return prvy

    vystup = async_to_sync(scenar)()

    assert vystup == {"type": "websocket.close", "code": 4503}
    assert "WS delivery check unavailable: OperationalError" in caplog.text
    assert DB_ERROR_TEXT not in caplog.text


def test_po_vynutenom_odpojeni_uz_nic_nedoruci(ucet):
    """Udalosť, ktorá príde po `force_logout`, sa zahodí aj vtedy, keď by účet kontrolou prešiel."""
    token = _access(ucet)

    async def scenar():
        """Vynútené odpojenie a po ňom ešte jedna udalosť."""
        spojenie = _spojenie(token)
        pripojene, _ = await spojenie.connect()
        assert pripojene
        await get_channel_layer().group_send(
            f"user_{ucet.pk}", {"type": "force_logout"}
        )
        prvy = await spojenie.receive_output(timeout=1)
        await _posli_udalost(ucet.pk)
        assert await spojenie.receive_nothing(timeout=0.3)
        await spojenie.disconnect()
        return prvy

    assert async_to_sync(scenar)() == {"type": "websocket.close", "code": 4401}


def test_spojenie_bez_udajov_z_tokenu_nic_nedoruci(ucet):
    """Ak by consumer dostal účet inou cestou než cez middleware, radšej nedoručí nič."""

    async def scenar():
        """Consumer bez middleware, s účtom vloženým rovno do `scope`."""
        spojenie = WebsocketCommunicator(
            NotificationConsumer.as_asgi(), "/ws/notifications/"
        )
        spojenie.scope["user"] = ucet
        pripojene, _ = await spojenie.connect()
        assert pripojene
        await _posli_udalost(ucet.pk)
        vystup = await spojenie.receive_output(timeout=1)
        await spojenie.disconnect()
        return vystup

    assert async_to_sync(scenar)() == {"type": "websocket.close", "code": 4401}


# --------------------------------------------------------------------------- #
# Každá cesta, ktorá vydáva tokeny, dá prístupovému tokenu odtlačok
# --------------------------------------------------------------------------- #
def _over_token_z_odpovede(client, response, user):
    """Prístupová cookie z odpovede sa pripojí a dostane udalosť."""
    assert "access_token" in response.cookies
    token = client.cookies["access_token"].value
    assert PASSWORD_CLAIM in AccessToken(token).payload
    assert _udalost(_po_zmene(user, token, lambda u: None))["n"] == 1


def test_token_z_prihlasenia_sa_pripoji(ucet):
    """Token z prihlásenia e-mailom a heslom nesie odtlačok hesla a spojenie funguje."""
    client = APIClient()
    response = client.post(
        reverse("accounts:login"),
        {"email": ucet.email, "password": PASSWORD},
        format="json",
    )

    assert response.status_code == 200
    _over_token_z_odpovede(client, response, ucet)


def test_token_z_overenia_emailu_sa_pripoji():
    """Token vydaný po overení e-mailu nesie odtlačok hesla a spojenie funguje."""
    user = User.objects.create_user(
        username="ws-novy", email="ws-novy@example.com", password=PASSWORD
    )
    overenie = EmailVerification.objects.create(user=user)
    client = APIClient()

    response = client.post(
        reverse("accounts:verify_email"), {"token": str(overenie.token)}, format="json"
    )

    assert response.status_code == 200
    _over_token_z_odpovede(client, response, user)


@patch("accounts.views.google_oauth_simple.requests.get")
@patch("accounts.views.google_oauth_simple.requests.post")
def test_token_z_google_prihlasenia_sa_pripoji(mock_post, mock_get, ucet, settings):
    """Token z prihlásenia cez Google nesie odtlačok hesla a spojenie funguje (odpovede Google sú nahradené)."""
    settings.GOOGLE_OAUTH2_CLIENT_ID = "id"
    settings.GOOGLE_OAUTH2_SECRET = "secret"
    settings.FRONTEND_CALLBACK_URL = "http://localhost:3000/auth/callback"
    settings.BACKEND_CALLBACK_URL = "http://localhost:8000/api/oauth/google/callback/"
    mock_post.return_value = Mock(status_code=200, json=lambda: {"access_token": "at"})
    mock_get.return_value = Mock(
        status_code=200, json=lambda: {"email": ucet.email, "given_name": "W"}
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
    _over_token_z_odpovede(client, response, ucet)


def test_token_z_obnovy_prihlasenia_sa_pripoji(ucet):
    """Token z obnovy prihlásenia nesie odtlačok hesla a spojenie funguje."""
    client = APIClient()
    client.cookies["refresh_token"] = str(SwaplyRefreshToken.for_user(ucet))

    response = client.post(reverse("token_refresh"), {}, format="json")

    assert response.status_code == 200
    _over_token_z_odpovede(client, response, ucet)


def test_relacia_spred_nasadenia_sa_pripoji_po_druhej_obnove(ucet):
    """Obnovovací token spred nálezu 469 odtlačok nemá; dostane ho pri rotácii a prístupový token o obnovu neskôr."""
    client = APIClient()
    client.cookies["refresh_token"] = str(RefreshToken.for_user(ucet))
    assert client.post(reverse("token_refresh"), {}, format="json").status_code == 200

    response = client.post(reverse("token_refresh"), {}, format="json")

    assert response.status_code == 200
    _over_token_z_odpovede(client, response, ucet)


# --------------------------------------------------------------------------- #
# Nasadená ASGI aplikácia
# --------------------------------------------------------------------------- #
def test_nasadena_aplikacia_obsahuje_websocket():
    """`swaply/asgi.py` pri chybe importu spadne do režimu bez WebSocketu; to sa nesmie stať potichu."""
    from swaply.asgi import application

    assert "websocket" in application.application_mapping
