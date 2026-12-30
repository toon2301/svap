"""Databázové spojenia po HTTP požiadavke pod daphne (nález 497, K101).

Django pod ASGI spracuje každú požiadavku vo vlastnom vlákne, takže s `DB_CONN_MAX_AGE` > 0 ostávalo po každej
požiadavke otvorené spojenie, až kým PostgreSQL neprestal prijímať ďalšie. `swaply.asgi` ho po požiadavke zavrie.

SQLite v pamäti volanie `close()` ignoruje, preto testy sledujú, či sa `close()` zavolalo, a nie stav spojenia.
"""

import threading
from contextlib import contextmanager
from unittest.mock import patch

import pytest
from asgiref.sync import async_to_sync
from channels.testing import HttpCommunicator
from django.contrib.auth import get_user_model
from django.db import connection, connections
from django.db.backends.signals import connection_created
from django.urls import reverse

from accounts.authentication import SwaplyRefreshToken
from swaply.asgi import application, close_db_connections_after_http_request

User = get_user_model()


@contextmanager
def sledovanie_spojeni():
    """Zaznamená nové spojenia a volania `close()` spolu s vláknom, v ktorom nastali."""
    nove, zavrete = [], []
    trieda = type(connections["default"])
    povodne_close = trieda.close

    def close(wrapper):
        """Zapíše, ktoré spojenie a v ktorom vlákne sa zatváralo, a potom ho naozaj zavrie."""
        zavrete.append((wrapper, threading.get_ident()))
        return povodne_close(wrapper)

    def nove_spojenie(sender, connection, **kwargs):
        """Zapíše spojenie otvorené počas sledovania spolu s jeho vláknom."""
        nove.append((connection, threading.get_ident()))

    connection_created.connect(nove_spojenie)
    try:
        with patch.object(trieda, "close", close):
            yield nove, zavrete
    finally:
        connection_created.disconnect(nove_spojenie)


@pytest.fixture
def trvale_spojenia(monkeypatch):
    """Ako v produkcii: spojenie sa po požiadavke nemá samo zavrieť (`DB_CONN_MAX_AGE` 300 s)."""
    monkeypatch.setitem(connections.settings["default"], "CONN_MAX_AGE", 300)


def prihlaseny_pouzivatel():
    """Vytvorí overeného používateľa a vráti jeho platný prístupový token."""
    user = User.objects.create_user(
        username="spojenia",
        email="spojenia@example.com",
        password="StrongPass123",
        is_verified=True,
    )
    return str(SwaplyRefreshToken.for_user(user).access_token)


@async_to_sync
async def poziadavka_cez_daphne(token):
    """Pošle `GET` na vlastný účet celou ASGI aplikáciou ako daphne a vráti stavový kód odpovede."""
    communicator = HttpCommunicator(
        application,
        "GET",
        reverse("accounts:me"),
        headers=[
            (b"host", b"testserver"),
            (b"cookie", f"access_token={token}".encode()),
        ],
    )
    odpoved = await communicator.get_response(timeout=10)
    await communicator.wait(timeout=10)
    return odpoved["status"]


@pytest.mark.django_db(transaction=True)
def test_http_poziadavka_pod_daphne_zavrie_spojenie_svojho_vlakna(trvale_spojenia):
    """Každé spojenie, ktoré si požiadavka otvorila, sa zavrie v tom istom vlákne."""
    token = prihlaseny_pouzivatel()

    with sledovanie_spojeni() as (nove, zavrete):
        assert poziadavka_cez_daphne(token) == 200

    assert nove, "požiadavka si mala otvoriť vlastné spojenie"
    for spojenie in nove:
        assert spojenie in zavrete


@pytest.mark.django_db(transaction=True)
def test_poziadavka_mimo_daphne_si_spojenie_ponecha(client, trvale_spojenia):
    """Pod Gunicornom (WSGI) sa trvalé spojenie používa ďalej, preto ho po požiadavke nezatvárame."""
    client.cookies["access_token"] = prihlaseny_pouzivatel()

    with sledovanie_spojeni() as (_nove, zavrete):
        assert client.get(reverse("accounts:me")).status_code == 200

    assert zavrete == []


@pytest.mark.django_db
def test_spojenie_v_rozrobenej_transakcii_sa_nezavrie():
    """Spojenie s rozrobenou transakciou ostane otvorené, aby sa transakcia neprerušila."""
    assert connection.in_atomic_block

    with sledovanie_spojeni() as (_nove, zavrete):
        # Priamo, nie signálom: ten by spustil aj vlastné upratovanie spojení Djanga.
        close_db_connections_after_http_request()

    assert zavrete == []


@pytest.mark.django_db(transaction=True)
def test_spojenie_mimo_transakcie_sa_zavrie():
    """Otvorené spojenie bez transakcie sa zavrie práve raz a vo vlastnom vlákne."""
    User.objects.count()

    with sledovanie_spojeni() as (_nove, zavrete):
        close_db_connections_after_http_request()

    assert zavrete == [(connections["default"], threading.get_ident())]
