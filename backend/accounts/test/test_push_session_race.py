"""Súbeh registrácie odberu push s odhlásením, obnovou hesla a zmazaním účtu (nálezy 459 a 467).

Registrácia pod zámkom riadku používateľa overí reláciu a zapíše odber. Odhlásenie najprv zneplatní token a potom
pod tým istým zámkom odber zmaže. Obnova hesla pod tým zámkom v jednej transakcii zneplatní tokeny a zmaže odbery:
odber zrušenej relácie po nich neostane a relácia prihlásená po zneplatnení o svoj nepríde, nech prídu v
akomkoľvek poradí. Poradie vlákien sa vynucuje udalosťami: čakanie druhého vlákna na zámok prejaví sa
tým, že neskončí, kým prvé nepokračuje. SQLite riadky nezamyká, preto testy bežia len na PostgreSQL
(`backend-postgres`).
"""

import threading
import unittest
from unittest import mock

from cryptography.fernet import Fernet
from django.core.cache import cache
from django.db import connection, connections
from django.test import TransactionTestCase, override_settings
from django.urls import reverse
from rest_framework_simplejwt.tokens import RefreshToken

from accounts import account_deletion
from accounts.models import WebPushSubscription
from accounts.services import webpush_subscriptions
from accounts.views import password_reset as password_reset_views
from accounts.views import push as push_views

from .test_push_session import (
    PUSH_SETTINGS,
    User,
    _endpoint,
    _kopia,
    _odbery,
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

    def _spusti_pocas_registracie(self, akcia, *, najprv_cakaj_na=None):
        """
        Zastaví registráciu po kontrole relácie (pred zápisom), spustí `akcia` v druhom vlákne a registráciu
        pustí, až keď `akcia` skončí alebo vyprší čakanie. Vráti výsledky oboch.

        `najprv_cakaj_na` je udalosť, ktorú musí `akcia` ohlásiť ešte pred meraním tohto čakania; ak ju
        neohlási, test zlyhá, aby neprešiel bez toho, že sa operácie stretli.
        """
        skontrolovana = threading.Event()
        akcia_hotova = threading.Event()
        registracia_hotova = threading.Event()
        results = {}
        stretli_sa = []
        original = push_views.upsert_web_push_subscription

        def pozastaveny_zapis(**kwargs):
            """Zápis odberu až po tom, čo druhé vlákno dostalo šancu predbehnúť ho."""
            skontrolovana.set()
            if najprv_cakaj_na is not None:
                stretli_sa.append(najprv_cakaj_na.wait(START_TIMEOUT_SECONDS))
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
        if najprv_cakaj_na is not None:
            self.assertEqual(
                stretli_sa, [True], "Druhá operácia sa s registráciou nestretla."
            )
        return results

    def _spusti_pocas_obnovy(self, akcia, *, pred_zneplatnenim):
        """
        Zastaví obnovu hesla tesne pred zneplatnením tokenov alebo hneď po ňom, spustí `akcia` v druhom vlákne a
        obnovu pustí, až keď `akcia` skončí alebo vyprší čakanie. Vráti výsledky oboch.
        """
        zastavena = threading.Event()
        akcia_hotova = threading.Event()
        obnova_hotova = threading.Event()
        results = {}
        original = password_reset_views.blacklist_user_tokens

        def pozastavene_zneplatnenie(user_id):
            """Zneplatnenie so zastávkou, počas ktorej môže druhé vlákno vojsť do obnovy."""
            if not pred_zneplatnenim:
                original(user_id)
            zastavena.set()
            akcia_hotova.wait(HANDOVER_TIMEOUT_SECONDS)
            if pred_zneplatnenim:
                original(user_id)

        def pocas_obnovy():
            """Druhé vlákno štartuje, keď obnova stojí na zastávke."""
            zastavena.wait(START_TIMEOUT_SECONDS)
            return akcia()

        with mock.patch.object(
            password_reset_views, "blacklist_user_tokens", pozastavene_zneplatnenie
        ):
            obnova = threading.Thread(
                target=_vo_vlakne,
                args=(results, "obnova", lambda: _obnov_heslo(self.user), obnova_hotova),
            )
            druhe = threading.Thread(
                target=_vo_vlakne, args=(results, "akcia", pocas_obnovy, akcia_hotova)
            )
            obnova.start()
            druhe.start()
            obnova.join()
            druhe.join()
        return results

    def test_nova_relacia_pocas_obnovy_o_odber_nepride(self):
        """Relácia prihlásená po zneplatnení tokenov sa zaregistruje až po zmazaní, takže odber ostane (467)."""
        _registruj(self.client_zariadenia, self.user, "telefon")

        # Prihlásenie číta účet z databázy, kde je nové heslo už potvrdené; starý objekt by dal odtlačok
        # pôvodného hesla (nález 469).
        results = self._spusti_pocas_obnovy(
            lambda: _registruj(
                _prihlaseny(User.objects.get(pk=self.user.pk)), self.user, "tablet"
            ),
            pred_zneplatnenim=False,
        )

        self.assertEqual(results, {"obnova": 200, "akcia": 201})
        self.assertEqual(_odbery(self.user), [_endpoint("tablet")])

    def test_stara_relacia_pred_zneplatnenim_nic_nezanecha(self):
        """Registrácia starej relácie, ktorá príde tesne pred zneplatnením, po obnove neostane (459)."""
        results = self._spusti_pocas_obnovy(
            lambda: _registruj(self.client_zariadenia, self.user, "telefon"),
            pred_zneplatnenim=True,
        )

        self.assertEqual(results["obnova"], 200)
        # Nové heslo je už uložené, takže starý prístupový token neprejde ani overením (401, nález 454).
        # Zámok pri obnove počas rozbehnutej registrácie overuje `test_obnova_hesla_pocas_registracie_odber_nezanecha`.
        self.assertEqual(results["akcia"], 401)
        self.assertFalse(WebPushSubscription.objects.exists())

    def test_obnova_tokenu_pocas_registracie_vazbu_presunie(self):
        """Obnova počká na zámok registrácie a presunie odber na nový token, nie na ten z registrácie (485)."""
        obnovenie = _kopia(self.client_zariadenia)
        novy = {}

        def obnov():
            """Obnoví token v druhom klientovi a zapamätá si `jti` nového."""
            response = obnovenie.post(reverse("token_refresh"), {}, format="json")
            novy["jti"] = RefreshToken(
                response.cookies["refresh_token"].value, verify=False
            )["jti"]
            return response

        pri_zamku = threading.Event()
        zamkni = webpush_subscriptions.lock_user_for_web_push

        def zamkni_s_ohlasenim(user_id):
            """Ohlási, že presun väzby došiel k zámku používateľa, a až potom oň požiada."""
            pri_zamku.set()
            zamkni(user_id)

        # Registrácia má vlastný odkaz na zámok vo `views/push.py`, ohlasuje sa len presun väzby.
        with mock.patch.object(
            webpush_subscriptions, "lock_user_for_web_push", zamkni_s_ohlasenim
        ):
            results = self._spusti_pocas_registracie(obnov, najprv_cakaj_na=pri_zamku)

        self.assertEqual(results, {"registracia": 201, "akcia": 200})
        self.assertEqual(WebPushSubscription.objects.get().session_jti, novy["jti"])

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
