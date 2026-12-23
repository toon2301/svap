"""Súbeh registrácie odberu push s odhlásením, obnovou hesla a zmazaním účtu (nález 459).

Registrácia pod zámkom riadku používateľa overí reláciu a zapíše odber. Odhlásenie a obnova hesla najprv
zneplatnia token a potom pod tým istým zámkom odber zmažú, takže po nich žiadny neostane, nech prídu v
akomkoľvek poradí. Poradie vlákien sa vynucuje udalosťami: čakanie druhého vlákna na zámok prejaví sa tým, že
neskončí, kým prvé nepokračuje. SQLite riadky nezamyká, preto testy bežia len na PostgreSQL (`backend-postgres`).
"""

import threading
import unittest
from unittest import mock

from cryptography.fernet import Fernet
from django.core.cache import cache
from django.db import connection, connections
from django.test import TransactionTestCase, override_settings

from accounts import account_deletion
from accounts.models import WebPushSubscription
from accounts.views import push as push_views

from .test_push_session import (
    PUSH_SETTINGS,
    User,
    _endpoint,
    _kopia,
    _obnov_heslo,
    _odhlas,
    _prihlaseny,
    _registruj,
)

# Ako dlho prvé vlákno čaká, či druhé skončí. So zámkom druhé čaká naň, takže čas vyprší; bez zámku skončí hneď.
HANDOVER_TIMEOUT_SECONDS = 1.5
# Poistka pred zaseknutím testu.
START_TIMEOUT_SECONDS = 10.0


def _vo_vlakne(results, key, akcia, done):
    """Vykoná `akcia` vo vlákne, zapíše stavový kód (alebo typ výnimky) a zavrie spojenie s databázou."""
    try:
        response = akcia()
        results[key] = getattr(response, "status_code", None)
    except Exception as exc:  # 500 sa v teste prejaví aj ako výnimka klienta
        results[key] = type(exc).__name__
    finally:
        done.set()
        connections.close_all()


@unittest.skipUnless(
    connection.vendor == "postgresql",
    "Zámok riadku sa dá overiť len na PostgreSQL (SQLite riadky nezamyká).",
)
@override_settings(**PUSH_SETTINGS)
class RegistraciaASubeznaZrusenieRelacieTests(TransactionTestCase):
    """TransactionTestCase: vlákna musia vidieť skutočne potvrdené dáta."""

    def setUp(self):
        """Prihlásený účet so zariadením, ktoré sa práve registruje."""
        cache.clear()
        self.user = User.objects.create_user(
            username="push-459-subeh",
            email="push-459-subeh@example.com",
            password="StrongPass123",
            is_verified=True,
        )
        self.client_zariadenia = _prihlaseny(self.user)

    def tearDown(self):
        """Vyčistí cache."""
        cache.clear()

    def _spusti_pocas_registracie(self, akcia):
        """
        Zastaví registráciu po kontrole relácie (pred zápisom), spustí `akcia` v druhom vlákne a registráciu
        pustí, až keď `akcia` skončí alebo vyprší čakanie. Vráti výsledky oboch.
        """
        skontrolovana = threading.Event()
        akcia_hotova = threading.Event()
        registracia_hotova = threading.Event()
        results = {}
        original = push_views.upsert_web_push_subscription

        def pozastaveny_zapis(**kwargs):
            """Zápis odberu až po tom, čo druhé vlákno dostalo šancu predbehnúť ho."""
            skontrolovana.set()
            akcia_hotova.wait(HANDOVER_TIMEOUT_SECONDS)
            return original(**kwargs)

        def po_kontrole():
            """Druhé vlákno štartuje, keď registrácia prešla kontrolou relácie."""
            skontrolovana.wait(START_TIMEOUT_SECONDS)
            return akcia()

        with mock.patch.object(push_views, "upsert_web_push_subscription", pozastaveny_zapis):
            registracia = threading.Thread(
                target=_vo_vlakne,
                args=(
                    results,
                    "registracia",
                    lambda: _registruj(self.client_zariadenia, self.user, "telefon"),
                    registracia_hotova,
                ),
            )
            druhe = threading.Thread(
                target=_vo_vlakne, args=(results, "akcia", po_kontrole, akcia_hotova)
            )
            registracia.start()
            druhe.start()
            registracia.join()
            druhe.join()
        return results

    def test_odhlasenie_pocas_registracie_odber_nezanecha(self):
        """Odhlásenie počká na zámok a zmaže aj odber, ktorý sa práve ukladal."""
        odhlasenie = _kopia(self.client_zariadenia)

        results = self._spusti_pocas_registracie(
            lambda: _odhlas(odhlasenie, {"push_endpoint": _endpoint("telefon")})
        )

        self.assertEqual(results, {"registracia": 201, "akcia": 200})
        self.assertFalse(WebPushSubscription.objects.exists())

    def test_obnova_hesla_pocas_registracie_odber_nezanecha(self):
        """Obnova hesla počká na registráciu a zmaže všetky odbery."""
        results = self._spusti_pocas_registracie(lambda: _obnov_heslo(self.user))

        self.assertEqual(results, {"registracia": 201, "akcia": 200})
        self.assertFalse(WebPushSubscription.objects.exists())

    def test_registracia_pocas_zmazania_uctu_je_odmietnuta(self):
        """Registrácia čaká na zámok anonymizácie a po nej už relácia neplatí; nevznikne zablokovanie."""
        zamknute = threading.Event()
        registracia_hotova = threading.Event()
        anonymizacia_hotova = threading.Event()
        results = {}
        original = account_deletion._delete_owned_content

        def pozastavene_mazanie(user):
            """Anonymizácia drží zámok používateľa, kým registrácia nedostane šancu predbehnúť ju."""
            zamknute.set()
            registracia_hotova.wait(HANDOVER_TIMEOUT_SECONDS)
            return original(user)

        def registracia():
            """Registrácia sa spustí, keď je účet zamknutý."""
            zamknute.wait(START_TIMEOUT_SECONDS)
            return _registruj(self.client_zariadenia, self.user, "telefon")

        with mock.patch.object(account_deletion, "_delete_owned_content", pozastavene_mazanie):
            mazanie = threading.Thread(
                target=_vo_vlakne,
                args=(
                    results,
                    "mazanie",
                    lambda: account_deletion.anonymize_user(self.user),
                    anonymizacia_hotova,
                ),
            )
            druhe = threading.Thread(
                target=_vo_vlakne,
                args=(results, "registracia", registracia, registracia_hotova),
            )
            mazanie.start()
            druhe.start()
            mazanie.join()
            druhe.join()

        self.assertEqual(results, {"mazanie": None, "registracia": 403})
        self.assertFalse(WebPushSubscription.objects.exists())
