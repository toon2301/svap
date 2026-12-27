"""Odhlásenie a nové prihlásenie ukončia celú reláciu, ktorej sa týkajú, a nič iné (nálezy 466 a 471).

Relácia je reťaz refresh tokenov z jedného prihlásenia. Odhlásenie tokenom, ktorý medzitým vymenila rotácia v inej
karte, predtým neukončilo nič. Odhlásenie, ktoré prišlo na server neskoro alebo z karty s iným účtom, zase zmazalo
cookies novej relácie. Prihlásenie inak starú reláciu v prehliadači neukončilo.

Odložené odhlásenie posiela `intent_age_ms`, teda pred koľkými milisekundami oň používateľ požiadal.
"""

from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlparse

import pytest
from cryptography.fernet import Fernet
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import DatabaseError
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from accounts.authentication import SwaplyRefreshToken
from accounts.refresh_sessions import SESSION_ID_CLAIM, SESSION_START_CLAIM
from accounts.services.webpush_subscriptions import upsert_web_push_subscription

User = get_user_model()

PASSWORD = "StrongPass123"
HOUR_MS = 60 * 60 * 1000


@pytest.fixture(autouse=True)
def isolated_cache(db):
    """Značky relácií a limity nesmú pretekať medzi scenármi."""
    cache.clear()
    yield
    cache.clear()


def _account(name):
    """Overený účet so známym heslom."""
    return User.objects.create_user(
        username=name, email=f"{name}@example.com", password=PASSWORD, is_verified=True
    )


@pytest.fixture
def account_a(db):
    """Prvý overený účet; jeho relácie sa v scenároch odhlasujú."""
    return _account("relacia-a")


@pytest.fixture
def account_b(db):
    """Druhý overený účet v tom istom prehliadači."""
    return _account("relacia-b")


def _login(client, user):
    """Prihlásenie heslom cez verejné API; vráti vydaný refresh token."""
    response = client.post(
        reverse("accounts:login"),
        {"email": user.email, "password": PASSWORD},
        format="json",
    )
    assert response.status_code == 200
    return client.cookies["refresh_token"].value


def _with_refresh(token):
    """Prehliadač, ktorý má len tento refresh token."""
    client = APIClient()
    client.cookies["refresh_token"] = str(token)
    return client


def _rotate(token):
    """Obnovenie prihlásenia (ako v inej karte); vráti nový refresh token."""
    client = _with_refresh(token)
    response = client.post(reverse("token_refresh"), {}, format="json")
    assert response.status_code == 200
    return client.cookies["refresh_token"].value


def _can_refresh(token):
    """Či sa relácia tohto tokenu ešte dá obnoviť."""
    return (
        _with_refresh(token)
        .post(reverse("token_refresh"), {}, format="json")
        .status_code
        == 200
    )


def _logout(client, body=None):
    """Odhlásenie cez verejné API s voliteľným telom požiadavky."""
    return client.post(reverse("accounts:logout"), body or {}, format="json")


def _claims(token):
    """Obsah refresh tokenu bez overenia blacklistu."""
    return RefreshToken(str(token), verify=False).payload


def _cleared_cookies(response):
    """Názvy cookies, ktoré odpoveď maže."""
    return {name for name, cookie in response.cookies.items() if cookie.value == ""}


def test_prihlasenie_oznaci_relaciu_len_v_refresh_tokene(account_a):
    """Identita a začiatok relácie sú len v refresh tokene, nie v prístupovom."""
    client = APIClient()
    refresh = _login(client, account_a)

    assert _claims(refresh)[SESSION_ID_CLAIM] == _claims(refresh)["jti"]
    assert _claims(refresh)[SESSION_START_CLAIM] > 0
    access = AccessToken(client.cookies["access_token"].value, verify=False).payload
    assert SESSION_ID_CLAIM not in access
    assert SESSION_START_CLAIM not in access


def test_rotacia_prenesie_identitu_aj_zaciatok_relacie(account_a):
    """Obnovený token patrí tej istej relácii so začiatkom z prihlásenia."""
    first = _login(APIClient(), account_a)

    second = _rotate(first)

    assert _claims(second)[SESSION_ID_CLAIM] == _claims(first)[SESSION_ID_CLAIM]
    assert _claims(second)[SESSION_START_CLAIM] == _claims(first)[SESSION_START_CLAIM]
    assert _claims(second)["jti"] != _claims(first)["jti"]


def test_odhlasenie_vymenenym_tokenom_ukonci_aj_nastupcu(account_a):
    """Iná karta medzitým obnovila prihlásenie, odhlásenie nesie ešte predošlý token."""
    first = _login(APIClient(), account_a)
    second = _rotate(first)

    response = _logout(_with_refresh(first))

    assert response.status_code == 200
    assert not _can_refresh(second)
    # Zápis v databáze platí aj pri výpadku cache so značkou.
    assert BlacklistedToken.objects.filter(token__jti=_claims(second)["jti"]).exists()


def test_odhlasenie_neukonci_druhu_relaciu_toho_isteho_uctu(account_a):
    """Odhlásenie na jednom zariadení nechá druhé zariadenie prihlásené."""
    phone = _login(APIClient(), account_a)
    desktop = _rotate(_login(APIClient(), account_a))

    assert _logout(_with_refresh(phone)).status_code == 200

    assert _can_refresh(desktop)


def test_rotacia_ktora_zapise_token_az_po_odhlaseni_neprejde(account_a):
    """Súbeh: nástupca vznikne až po zápise do blacklistu, odmietne ho značka relácie."""
    first = _login(APIClient(), account_a)
    successor = SwaplyRefreshToken(first)

    assert _logout(_with_refresh(first)).status_code == 200

    successor.set_jti()
    successor.set_exp()
    successor.set_iat()
    successor.outstand()
    assert not BlacklistedToken.objects.filter(token__jti=successor["jti"]).exists()
    with pytest.raises(TokenError):
        SwaplyRefreshToken(str(successor))


def test_bez_cache_ukonci_relaciu_databaza(account_a):
    """Nedostupná cache: značka sa nezapíše ani neprečíta, rozhodne blacklist v databáze."""
    first = _login(APIClient(), account_a)
    second = _rotate(first)

    with patch("accounts.refresh_sessions.cache") as broken:
        broken.set.side_effect = ConnectionError
        broken.get.side_effect = ConnectionError
        assert _logout(_with_refresh(first)).status_code == 200
        assert not _can_refresh(second)


def test_starsi_token_bez_claimov_dostane_identitu_a_ukonci_sa_cela_relacia(account_a):
    """Token spred nasadenia: nástupca zdedí jeho `jti` ako reláciu, takže ho odhlásenie starým tokenom ukončí."""
    legacy = RefreshToken.for_user(account_a)

    second = _rotate(legacy)

    assert _claims(second)[SESSION_ID_CLAIM] == legacy["jti"]
    assert SESSION_START_CLAIM not in _claims(second)
    assert _logout(_with_refresh(legacy)).status_code == 200
    assert not _can_refresh(second)


def test_odhlasenie_z_karty_s_inym_uctom_nechá_reláciu_aj_cookies(account_a, account_b):
    """Žiadosť o odhlásenie účtu A nesmie ukončiť reláciu účtu B."""
    client = APIClient()
    refresh_b = _login(client, account_b)

    response = _logout(client, {"expected_user_id": account_a.pk})

    assert response.status_code == 200
    assert response.data["session_kept"] is True
    assert _cleared_cookies(response) == set()
    assert "Clear-Site-Data" not in response
    assert _can_refresh(refresh_b)


def test_odhlasenie_so_spravnym_uctom_odhlasi_ako_doteraz(account_a):
    """Zhodný účet sa odhlási so zmazaním cookies."""
    client = APIClient()
    refresh = _login(client, account_a)

    response = _logout(client, {"expected_user_id": account_a.pk})

    assert "session_kept" not in response.data
    assert {"access_token", "refresh_token"} <= _cleared_cookies(response)
    assert response["Clear-Site-Data"] == '"cookies"'
    assert not _can_refresh(refresh)


def test_odlozene_odhlasenie_nechá_reláciu_ktorá_vznikla_po_ňom(account_a):
    """Používateľ klikol na odhlásenie pred hodinou bez pripojenia a medzitým sa prihlásil znova."""
    client = APIClient()
    refresh = _login(client, account_a)

    response = _logout(
        client, {"expected_user_id": account_a.pk, "intent_age_ms": HOUR_MS}
    )

    assert response.data["session_kept"] is True
    assert _cleared_cookies(response) == set()
    assert _can_refresh(refresh)


def test_odlozene_odhlasenie_ukonci_reláciu_spred_kliknutia(account_a):
    """Relácia, ktorá existovala pri kliknutí, sa po obnovení pripojenia ukončí."""
    client = APIClient()
    refresh = _login(client, account_a)

    response = _logout(client, {"expected_user_id": account_a.pk, "intent_age_ms": 0})

    assert "session_kept" not in response.data
    assert {"access_token", "refresh_token"} <= _cleared_cookies(response)
    assert not _can_refresh(refresh)


def test_odlozene_odhlasenie_ukonci_starsi_token_bez_zaciatku(account_a):
    """Token bez `sst` vznikol pred nasadením, teda pred každým zapamätaným kliknutím."""
    legacy = RefreshToken.for_user(account_a)

    response = _logout(_with_refresh(legacy), {"intent_age_ms": HOUR_MS})

    assert "session_kept" not in response.data
    assert not _can_refresh(legacy)


def test_odlozene_odhlasenie_bez_pouzitelnej_cookie_nic_nezmaze(account_a):
    """Bez čitateľného tokenu odložené odhlásenie cookies nemaže; mohli by patriť novšej relácii."""
    for client in (APIClient(), _with_refresh("neplatny-token")):
        response = _logout(
            client, {"expected_user_id": account_a.pk, "intent_age_ms": 1}
        )

        assert response.status_code == 200
        assert _cleared_cookies(response) == set()
        assert "Clear-Site-Data" not in response


def test_okamzite_odhlasenie_bez_cookie_maze_cookies_ako_doteraz(db):
    """Okamžité odhlásenie bez cookie ostáva úspešné a cookies zmaže."""
    response = _logout(APIClient())

    assert {"access_token", "refresh_token"} <= _cleared_cookies(response)
    assert response["Clear-Site-Data"] == '"cookies"'


@pytest.mark.parametrize(
    "body",
    [{"expected_user_id": "abc", "intent_age_ms": -5}, ["expected_user_id"]],
    ids=["neplatné hodnoty", "telo nie je objekt"],
)
def test_neplatne_udaje_sa_ignoruju_a_odhlasi_sa_ako_doteraz(account_a, body):
    """Nečitateľné voliteľné údaje odhlásenie nezablokujú."""
    client = APIClient()
    refresh = _login(client, account_a)

    response = client.post(reverse("accounts:logout"), body, format="json")

    assert response.status_code == 200
    assert {"access_token", "refresh_token"} <= _cleared_cookies(response)
    assert not _can_refresh(refresh)


def test_chyba_zapisu_pri_odlozenom_odhlaseni_vrati_chybu_a_cookies_ostanu(account_a):
    """Klient si záznam ponechá a odhlásenie zopakuje; cookies sa preto nesmú zmazať."""
    client = APIClient()
    _login(client, account_a)

    with patch(
        "accounts.views.auth.end_session", side_effect=DatabaseError("zlyhanie")
    ):
        response = _logout(client, {"intent_age_ms": 0})

    assert response.status_code == 400
    assert response.data["error_code"] == "logout_failed"
    assert _cleared_cookies(response) == set()


def test_chyba_zapisu_pri_okamzitom_odhlaseni_cookies_aj_tak_zmaze(account_a):
    """Výpadok zápisu nezabráni prehliadaču, aby sa odhlásil."""
    client = APIClient()
    _login(client, account_a)

    with patch(
        "accounts.views.auth.end_session", side_effect=DatabaseError("zlyhanie")
    ):
        response = _logout(client)

    assert response.status_code == 200
    assert {"access_token", "refresh_token"} <= _cleared_cookies(response)


def test_odlozene_odhlasenie_s_nezmazanym_push_odberom_sa_da_zopakovat(
    account_a, settings
):
    """Bez zmazaného odberu by upozornenia chodili ďalej, preto si klient musí záznam s adresou ponechať."""
    settings.WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY = Fernet.generate_key().decode()
    endpoint = "https://push.example.test/zariadenie"
    client = APIClient()
    refresh = _login(client, account_a)
    upsert_web_push_subscription(
        user=account_a,
        endpoint=endpoint,
        p256dh="p256dh-test",
        auth="auth-test",
        session_id=_claims(refresh)[SESSION_ID_CLAIM],
        session_jti=_claims(refresh)["jti"],
    )
    body = {"intent_age_ms": 0, "push_endpoint": endpoint}

    with patch(
        "accounts.views.push.delete_web_push_subscriptions_for_session",
        side_effect=DatabaseError("zlyhanie"),
    ) as delete:
        response = _logout(client, body)

    delete.assert_called_once()
    assert response.status_code == 400
    assert response.data["error_code"] == "logout_failed"
    assert _cleared_cookies(response) == set()
    assert not _can_refresh(refresh)
    assert account_a.webpush_subscriptions.count() == 1

    # Opakovanie so zneplatneným tokenom z tej istej cookie odber naozaj zmaže.
    retried = _logout(client, body)
    assert retried.status_code == 200
    assert {"access_token", "refresh_token"} <= _cleared_cookies(retried)
    assert account_a.webpush_subscriptions.count() == 0


def test_okamzite_odhlasenie_s_nezmazanym_push_odberom_odhlasi(account_a):
    """Pri okamžitom odhlásení prehliadač odber zrušil sám, takže chyba servera odhlásenie nezastaví."""
    client = APIClient()
    _login(client, account_a)

    with patch(
        "accounts.views.push.delete_web_push_subscriptions_for_session",
        side_effect=DatabaseError("zlyhanie"),
    ) as delete:
        response = _logout(
            client, {"push_endpoint": "https://push.example.test/zariadenie"}
        )

    delete.assert_called_once()
    assert response.status_code == 200
    assert {"access_token", "refresh_token"} <= _cleared_cookies(response)


def test_prihlasenie_ukonci_doterajsiu_relaciu_prehliadaca(account_a, account_b):
    """Prehliadač s reláciou A sa prihlási ako B; relácia A sa už nedá obnoviť ani vymeneným tokenom."""
    client = APIClient()
    first = _login(client, account_a)
    second = _rotate(first)

    _login(client, account_b)

    assert not _can_refresh(second)


def test_neuspesne_prihlasenie_doterajsiu_relaciu_nechá(account_a, account_b):
    """Zlé heslo doterajšiu reláciu neukončí."""
    client = APIClient()
    refresh = _login(client, account_a)

    response = client.post(
        reverse("accounts:login"),
        {"email": account_b.email, "password": "zle-heslo"},
        format="json",
    )

    assert response.status_code == 400
    assert _can_refresh(refresh)


def test_chyba_pri_ukonceni_doterajsej_relacie_prihlasenie_nezastavi(
    account_a, account_b
):
    """Nové prihlásenie uspeje, aj keď sa doterajšiu reláciu nepodarí ukončiť."""
    client = APIClient()
    _login(client, account_a)

    with patch(
        "accounts.authentication.end_session", side_effect=DatabaseError("zlyhanie")
    ):
        _login(client, account_b)


def _break_after_verification(point):
    """Zlyhanie po overení údajov: pri vydaní tokenu alebo pri nastavení cookies."""
    if point == "vydanie tokenu":
        return patch.object(
            SwaplyRefreshToken, "for_user", side_effect=RuntimeError("zlyhanie")
        )
    return patch(
        "accounts.views.auth._set_auth_cookies", side_effect=RuntimeError("zlyhanie")
    )


@pytest.mark.parametrize("point", ["vydanie tokenu", "nastavenie cookies"])
def test_prihlasenie_bez_novych_cookies_doterajsiu_relaciu_nechá(
    account_a, account_b, point
):
    """Keď prehliadač nedostane nové cookies, jeho doterajšia relácia neskončí."""
    client = APIClient(raise_request_exception=False)
    refresh = _login(client, account_a)

    with _break_after_verification(point):
        response = client.post(
            reverse("accounts:login"),
            {"email": account_b.email, "password": PASSWORD},
            format="json",
        )

    assert "refresh_token" not in response.cookies
    assert _can_refresh(refresh)


def _google_login(client, settings, *, mock_post, mock_get, email):
    """Celé Google prihlásenie so simulovanou odpoveďou Googlu; vráti odpoveď callbacku."""
    settings.GOOGLE_OAUTH2_CLIENT_ID = "id"
    settings.GOOGLE_OAUTH2_SECRET = "secret"
    settings.FRONTEND_CALLBACK_URL = "http://localhost:3000/auth/callback"
    settings.BACKEND_CALLBACK_URL = "http://localhost:8000/api/oauth/google/callback/"
    mock_post.return_value = Mock(status_code=200, json=lambda: {"access_token": "at"})
    mock_get.return_value = Mock(
        status_code=200, json=lambda: {"email": email, "given_name": "G"}
    )
    start = client.get(
        reverse("accounts:google_login"),
        {"callback": "http://localhost:3000/auth/callback"},
    )
    query = parse_qs(urlparse(start["Location"]).query)
    path = urlparse(query["redirect_uri"][0]).path
    return path, query["state"][0]


@patch("accounts.views.google_oauth_simple.requests.get")
@patch("accounts.views.google_oauth_simple.requests.post")
def test_google_prihlasenie_ukonci_relaciu_zo_zaciatku_aj_bez_cookie_pri_navrate(
    mock_post, mock_get, account_a, settings
):
    """Refresh cookie (`SameSite=Strict`) pri návrate z Googlu nepríde, preto sa relácia zaznamená pri začatí."""
    client = APIClient()
    refresh_a = _login(client, account_a)
    path, state = _google_login(
        client, settings, mock_post=mock_post, mock_get=mock_get, email="g@example.com"
    )
    del client.cookies["refresh_token"]

    response = client.get(f"{path}?code=ok&state={state}")

    assert "oauth=success" in response["Location"]
    assert not _can_refresh(refresh_a)
    assert _can_refresh(response.cookies["refresh_token"].value)


@patch("accounts.views.google_oauth_simple.requests.get")
@patch("accounts.views.google_oauth_simple.requests.post")
def test_zrusene_google_prihlasenie_doterajsiu_relaciu_nechá(
    mock_post, mock_get, account_a, settings
):
    """Zrušenie na strane Googlu doterajšiu reláciu neukončí."""
    client = APIClient()
    refresh_a = _login(client, account_a)
    path, state = _google_login(
        client, settings, mock_post=mock_post, mock_get=mock_get, email="g@example.com"
    )

    response = client.get(f"{path}?error=access_denied&state={state}")

    assert "oauth=success" not in response["Location"]
    assert _can_refresh(refresh_a)


@pytest.mark.parametrize("point", ["vydanie tokenu", "nastavenie cookies"])
@patch("accounts.views.google_oauth_simple.requests.get")
@patch("accounts.views.google_oauth_simple.requests.post")
def test_google_prihlasenie_bez_novych_cookies_doterajsiu_relaciu_nechá(
    mock_post, mock_get, account_a, settings, point
):
    """Ani pri Google prihlásení doterajšia relácia neskončí, kým prehliadač nemá nové cookies."""
    client = APIClient()
    refresh_a = _login(client, account_a)
    path, state = _google_login(
        client, settings, mock_post=mock_post, mock_get=mock_get, email="g@example.com"
    )

    with _break_after_verification(point):
        response = client.get(f"{path}?code=ok&state={state}")

    assert "refresh_token" not in response.cookies
    assert _can_refresh(refresh_a)


def test_ukoncenie_relacie_zneplatni_len_jej_tokeny(account_a):
    """Blacklist dostane všetky živé tokeny relácie, vrátane uloženého tokenu z prihlásenia bez claimov."""
    ended = _login(APIClient(), account_a)
    kept = _login(APIClient(), account_a)

    _logout(_with_refresh(ended))

    blacklisted = set(BlacklistedToken.objects.values_list("token__jti", flat=True))
    assert _claims(ended)["jti"] in blacklisted
    assert _claims(kept)["jti"] not in blacklisted
    assert OutstandingToken.objects.filter(jti=_claims(kept)["jti"]).exists()
