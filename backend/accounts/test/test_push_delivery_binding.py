"""
Doručuje sa len na odber naviazaný na žijúcu reláciu svojho vlastníka (nálezy 485 a 463).

Pokrýva odhlásenie so zlyhaným mazaním, zápisy staršieho kódu počas nasadenia alebo po návrate na starú verziu,
priamu zmenu vlastníka riadka a limit neaktivity.
"""

from datetime import timedelta
from unittest.mock import patch

from django.db import DatabaseError
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from accounts.models import WebPushSubscription
from accounts.services.webpush_crypto import (
    encrypt_web_push_value,
    hash_web_push_endpoint,
)
from accounts.services.webpush_subscriptions import (
    get_active_web_push_subscriptions_for_users,
)

from .test_push_session import (
    PUSH_SETTINGS,
    _DvaUctyMixin,
    _endpoint,
    _odhlas,
    _prihlaseny,
    _registruj,
)


def _stary_zapis(user, zariadenie):
    """Zápis odberu presne ako kód pred väzbou na reláciu (`update_or_create` bez nových stĺpcov)."""
    return WebPushSubscription.objects.update_or_create(
        endpoint_hash=hash_web_push_endpoint(_endpoint(zariadenie)),
        defaults={
            "user": user,
            "endpoint_encrypted": encrypt_web_push_value(_endpoint(zariadenie)),
            "p256dh_encrypted": encrypt_web_push_value("p256dh-test-key"),
            "auth_encrypted": encrypt_web_push_value("auth-test-key"),
            "user_agent": "",
            "device_label": "",
            "is_active": True,
            "last_seen_at": timezone.now(),
            "failure_count": 0,
            "last_failure_at": None,
        },
    )


PETROV = _endpoint("telefon")
JANIN = _endpoint("janin-telefon")


@override_settings(**PUSH_SETTINGS)
class DorucovanieLenNaZivuRelaciuTests(_DvaUctyMixin, APITestCase):
    """Výber príjemcov po udalostiach, ktoré odber nezmazali."""

    def setUp(self):
        """
        Peter aj Jana zaregistrovali telefón; kladná kontrola, že sa na oba doručuje. Bez vlastného odberu by Jane
        nešlo nič ani z cudzieho riadka (nemá profil s upozorneniami).
        """
        super().setUp()
        self.telefon = _prihlaseny(self.peter)
        _registruj(self.telefon, self.peter, "telefon")
        _registruj(_prihlaseny(self.jana), self.jana, "janin-telefon")
        self.assertEqual(self._dorucene(), [JANIN, PETROV])

    def _dorucene(self):
        """Endpointy, na ktoré by správa pre Petra alebo Janu teraz odišla."""
        odbery = get_active_web_push_subscriptions_for_users(
            user_ids=[self.peter.pk, self.jana.pk]
        )
        return sorted(odber.endpoint for odber in odbery)

    def _odhlas_so_zlyhanym_mazanim(self):
        """Okamžité odhlásenie, pri ktorom sa odber nepodarí zmazať (riadok ostane)."""
        with patch(
            "accounts.views.push.delete_web_push_subscriptions_for_session",
            side_effect=DatabaseError("db"),
        ):
            self.assertEqual(_odhlas(self.telefon).status_code, 200)
        self.assertTrue(WebPushSubscription.objects.filter(user=self.peter).exists())

    def test_po_odhlaseni_sa_nedorucuje_ani_ked_mazanie_zlyhalo(self):
        """Rozhoduje zneplatnený token, nie zmazaný riadok."""
        self._odhlas_so_zlyhanym_mazanim()

        self.assertEqual(self._dorucene(), [JANIN])

    def test_stary_zapis_po_odhlaseni_reaktivaciu_nedorucuje(self):
        """Starý kód riadok znova zapne (nová `last_seen_at`), väzba na zrušenú reláciu nepomôže."""
        self._odhlas_so_zlyhanym_mazanim()

        _stary_zapis(self.peter, "telefon")

        self.assertEqual(self._dorucene(), [JANIN])

    def test_stary_zapis_na_iny_ucet_nedorucuje(self):
        """Starý kód riadok prepíše na Janu a nechá Petrovu väzbu."""
        _stary_zapis(self.jana, "telefon")

        self.assertEqual(self._dorucene(), [JANIN])

    def test_stary_zapis_odber_odpoji_kym_ho_novy_kod_nezaregistruje(self):
        """Aj bez odhlásenia: zápis bez väzby push zastaví, registrácia nového kódu ho obnoví."""
        _stary_zapis(self.peter, "telefon")
        self.assertEqual(self._dorucene(), [JANIN])

        _registruj(self.telefon, self.peter, "telefon")

        self.assertEqual(self._dorucene(), [JANIN, PETROV])

    def test_obnova_tokenu_odpojeny_riadok_nepripoji(self):
        """Obnova tej istej relácie zápis bez väzby neoživí; doručuje sa až po registrácii (nález 485)."""
        _stary_zapis(self.peter, "telefon")

        obnova = self.telefon.post(reverse("token_refresh"), {}, format="json")

        self.assertEqual(obnova.status_code, 200)
        self.assertEqual(self._dorucene(), [JANIN])

        _registruj(self.telefon, self.peter, "telefon")

        self.assertEqual(self._dorucene(), [JANIN, PETROV])

    def test_riadok_zapisany_starym_kodom_sa_nedorucuje(self):
        """Nové zariadenie registrované starým kódom nemá väzbu vôbec."""
        _stary_zapis(self.peter, "pocitac")

        self.assertEqual(self._dorucene(), [JANIN, PETROV])

    def test_priama_zmena_vlastnika_riadka_nedorucuje(self):
        """Riadok prepísaný na iný účet (admin) nesie token pôvodného vlastníka."""
        WebPushSubscription.objects.filter(user=self.peter).update(user=self.jana)

        self.assertEqual(self._dorucene(), [JANIN])

    def test_limit_neaktivity_pocita_od_poslednej_registracie_alebo_obnovy(self):
        """Vypršaná relácia (nie zneplatnená) doručuje do 30 dní, potom nie."""
        OutstandingToken.objects.filter(user=self.peter).update(
            expires_at=timezone.now() - timedelta(days=1)
        )
        for dni, ocakavane in ((29, [JANIN, PETROV]), (31, [JANIN])):
            with self.subTest(dni=dni):
                kedy = timezone.now() - timedelta(days=dni)
                WebPushSubscription.objects.filter(user=self.peter).update(
                    last_seen_at=kedy, session_bound_at=kedy
                )

                self.assertEqual(self._dorucene(), ocakavane)

    def test_po_obnovach_tokenu_sa_dorucuje_dalej(self):
        """Rotácia staré tokeny zneplatní, väzba sa presunie na nový."""
        for _ in range(2):
            self.assertEqual(
                self.telefon.post(reverse("token_refresh"), {}, format="json").status_code,
                200,
            )

        self.assertEqual(self._dorucene(), [JANIN, PETROV])

    def test_po_hromadnej_deaktivacii_sa_dorucuje_az_po_novom_prihlaseni(self):
        """`update(is_active=False)` zneplatní tokeny; po aktivácii pôvodná relácia neplatí."""
        type(self.peter).objects.filter(pk=self.peter.pk).update(is_active=False)
        type(self.peter).objects.filter(pk=self.peter.pk).update(is_active=True)

        self.assertEqual(self._dorucene(), [JANIN])
