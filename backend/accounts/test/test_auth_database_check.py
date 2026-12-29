"""
HTTP overuje účet z databázy pri každej požiadavke (nález 454).

Predtým sa verilo vyrovnávacej pamäti prihlásenia, ktorú zmena mimo signálov, zlyhanie jej zmazania pri výpadku Redisu
alebo zmena hesla nezneplatnili. Zmeny sa tu preto robia surovým SQL, teda mimo ORM, signálov aj cache.
"""

import logging

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.db import connection
from django.urls import reverse
from rest_framework.test import APIClient, APIRequestFactory
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.authentication import (
    PASSWORD_CLAIM,
    SwaplyOptionalJWTAuthentication,
    SwaplyRefreshToken,
)

User = get_user_model()
HESLO = "StrongPass123"
NOVE_HESLO = "Nove-Heslo-454-xyz"


@pytest.fixture
def ucet(db):
    """Overený účet, na ktorom sa mení stav alebo heslo."""
    return User.objects.create_user(
        username="overenie",
        email="overenie@example.com",
        password=HESLO,
        is_verified=True,
    )


def _prihlaseny(user):
    """Klient s cookies novej relácie účtu, ako po prihlásení v prehliadači."""
    client = APIClient()
    refresh = SwaplyRefreshToken.for_user(user)
    client.cookies["access_token"] = str(refresh.access_token)
    client.cookies["refresh_token"] = str(refresh)
    return client


def _me(client):
    """Stavový kód čítania vlastného účtu."""
    return client.get(reverse("accounts:me")).status_code


def _v_databaze(user, sql, hodnota):
    """Zmení účet priamo v databáze, teda bez signálov, aktualizačných metód a cache."""
    with connection.cursor() as cursor:
        cursor.execute(
            f"UPDATE {User._meta.db_table} SET {sql} = %s WHERE id = %s",
            [hodnota, user.pk],
        )


def _deaktivuj_v_databaze(user):
    """Deaktivácia, o ktorej aplikácia nevie (napríklad ručný zásah v databáze)."""
    _v_databaze(user, "is_active", False)


def _deaktivuj_cez_save(user):
    """Deaktivácia uložením modelu, ako v administrácii."""
    user.is_active = False
    user.save()


def _deaktivuj_cez_update(user):
    """Deaktivácia hromadnou aktualizáciou bez `save()`."""
    User.objects.filter(pk=user.pk).update(is_active=False)


def _zmen_heslo_v_databaze(user):
    """Nové heslo bez zneplatnenia čohokoľvek v aplikácii."""
    _v_databaze(user, "password", make_password(NOVE_HESLO))


def _zmaz(user):
    """Zmazanie účtu z databázy."""
    User.objects.filter(pk=user.pk).delete()


@pytest.mark.parametrize(
    "deaktivuj",
    [_deaktivuj_cez_save, _deaktivuj_cez_update, _deaktivuj_v_databaze],
    ids=["cez save()", "cez update()", "priamo v databáze"],
)
def test_deaktivovany_ucet_neprecita_ani_nezapise(ucet, deaktivuj):
    """Prvá požiadavka prejde, po deaktivácii neprejde čítanie ani zápis a údaje ostanú nezmenené."""
    client = _prihlaseny(ucet)
    assert _me(client) == 200

    deaktivuj(ucet)

    assert _me(client) == 401
    zapis = client.patch(
        reverse("accounts:update_profile"), {"bio": "po deaktivácii"}, format="json"
    )
    assert zapis.status_code == 401
    ucet.refresh_from_db()
    assert ucet.bio != "po deaktivácii"


def test_pristupovy_token_po_zmene_hesla_neplati_a_novy_ano(ucet):
    """Token vydaný pred zmenou hesla neplatí hneď, nie až po vypršaní; nové prihlásenie funguje."""
    client = _prihlaseny(ucet)
    assert _me(client) == 200

    _zmen_heslo_v_databaze(ucet)

    assert _me(client) == 401
    ucet.refresh_from_db()
    assert _me(_prihlaseny(ucet)) == 200


def test_pristupovy_token_bez_odtlacku_hesla_sa_neprijme(ucet):
    """Bez odtlačku hesla nemá server podľa čoho overiť, že token patrí k aktuálnemu heslu."""
    token = RefreshToken.for_user(ucet).access_token
    assert PASSWORD_CLAIM not in token.payload
    client = APIClient()
    client.cookies["access_token"] = str(token)

    assert _me(client) == 401


def test_stara_relacia_ma_platny_pristupovy_token_uz_po_prvej_obnove(ucet):
    """Relácia spred nálezu 469 sa po nasadení neodhlási: prvá obnova vydá token, ktorý HTTP prijme."""
    client = APIClient()
    client.cookies["refresh_token"] = str(RefreshToken.for_user(ucet))

    assert client.post(reverse("token_refresh"), {}, format="json").status_code == 200

    assert _me(client) == 200


@pytest.mark.parametrize(
    "zmen",
    [_deaktivuj_v_databaze, _zmen_heslo_v_databaze, _zmaz],
    ids=["deaktivovaný účet", "zmenené heslo", "zmazaný účet"],
)
def test_ocakavane_odmietnutie_sa_neloguje_ako_chyba(ucet, caplog, zmen):
    """Odmietnutie neplatného prihlásenia nie je chyba servera a nesmie zakladať hlásenia v Sentry."""
    client = _prihlaseny(ucet)
    zmen(ucet)

    with caplog.at_level(logging.DEBUG):
        assert _me(client) == 401

    chyby = [r for r in caplog.records if r.levelno >= logging.ERROR]
    assert chyby == []


def test_verejne_cesty_z_emailu_funguju_so_zastaranou_cookie(ucet):
    """Po zmene hesla inde nesmie stará cookie zablokovať overenie adresy ani opätovné poslanie."""
    client = _prihlaseny(ucet)
    _zmen_heslo_v_databaze(ucet)

    poslanie = client.post(
        reverse("accounts:resend_verification"), {"email": ucet.email}, format="json"
    )
    overenie = client.get(reverse("accounts:verify_email"), {"token": "neplatny"})

    assert poslanie.status_code == 200
    assert overenie.status_code == 400


def test_nepovinne_overenie_pozna_platnu_relaciu_a_neplatnu_berie_ako_neprihlasenu(
    ucet,
):
    """Platná relácia ostáva prihlásená (limity idú na účet), neplatný token nevyhodí chybu."""
    request = APIRequestFactory().get("/")
    request.COOKIES["access_token"] = str(
        SwaplyRefreshToken.for_user(ucet).access_token
    )
    user, _ = SwaplyOptionalJWTAuthentication().authenticate(request)
    assert user.pk == ucet.pk

    request.COOKIES["access_token"] = "neplatny"
    assert SwaplyOptionalJWTAuthentication().authenticate(request) is None
