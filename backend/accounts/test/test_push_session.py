"""Odbery push pri odhlásení, obnove hesla a prepnutí účtu (nález 459).

Odber patrí zariadeniu, no odhlásenie ani obnova hesla ho nerušili, takže na spoločnom zariadení chodili
upozornenia cudzieho účtu ďalej. Odhlásenie teraz zruší odber zariadenia, obnova hesla všetky odbery účtu a
registrácia vyžaduje platnú reláciu účtu, pre ktorý frontend registruje.
"""

from unittest.mock import patch

from cryptography.fernet import Fernet
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.db import DatabaseError, connection, transaction
from django.db.models.query import QuerySet
from django.test import override_settings
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from accounts.authentication import SwaplyRefreshToken
from accounts.authentication_helpers import blacklist_user_tokens
from accounts.models import WebPushSubscription

User = get_user_model()

PUSH_SETTINGS = {
    "WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY": Fernet.generate_key().decode("utf-8"),
}
NOVE_HESLO = "Nove-Heslo-459-xyz"


def _endpoint(zariadenie):
    """Endpoint odberu daného zariadenia."""
    return f"https://push.example.test/subscriptions/{zariadenie}"


def _prihlaseny(user):
    """Klient s novou reláciou účtu v cookies, ako po prihlásení v prehliadači."""
    client = APIClient()
    refresh = SwaplyRefreshToken.for_user(user)
    client.cookies["access_token"] = str(refresh.access_token)
    client.cookies["refresh_token"] = str(refresh)
    return client


def _kopia(client):
    """Kópia cookies pred odhlásením: požiadavka odoslaná skôr, ktorá príde neskôr."""
    stary = APIClient()
    for name, cookie in client.cookies.items():
        stary.cookies[name] = cookie.value
    return stary


def _registruj(client, user, zariadenie):
    """Registrácia odberu zariadenia pre účet `user`."""
    return client.post(
        reverse("accounts:push_subscriptions"),
        {
            "subscription": {
                "endpoint": _endpoint(zariadenie),
                "keys": {"p256dh": "p256dh-test-key", "auth": "auth-test-key"},
            },
            "expected_user_id": user.pk,
        },
        format="json",
    )


def _odhlas(client, telo=None):
    """Odhlásenie, ako ho posiela frontend."""
    return client.post(reverse("accounts:logout"), telo or {}, format="json")


def _obnov_heslo(user):
    """Potvrdenie obnovy hesla odkazom z e-mailu."""
    url = reverse(
        "accounts:password_reset_confirm",
        kwargs={
            "uidb64": urlsafe_base64_encode(force_bytes(user.pk)),
            "token": default_token_generator.make_token(user),
        },
    )
    return APIClient().post(url, {"password": NOVE_HESLO}, format="json")


def _zive_tokeny(user):
    """Počet refresh tokenov účtu, ktoré ešte neboli zneplatnené."""
    return OutstandingToken.objects.filter(
        user=user, blacklistedtoken__isnull=True
    ).count()


def _odbery(user):
    """Endpointy, na ktoré má účet uložený odber."""
    return sorted(
        odber.endpoint for odber in WebPushSubscription.objects.filter(user=user)
    )


class _DvaUctyMixin:
    """Dva účty a čistá cache (obmedzovače požiadaviek)."""

    def setUp(self):
        """Pripraví dva účty."""
        cache.clear()
        self.peter = self._ucet("push-459-peter")
        self.jana = self._ucet("push-459-jana")

    def tearDown(self):
        """Vyčistí cache."""
        cache.clear()

    def _ucet(self, name):
        """Overený účet s heslom."""
        return User.objects.create_user(
            username=name,
            email=f"{name}@example.com",
            password="StrongPass123",
            is_verified=True,
        )


@override_settings(**PUSH_SETTINGS)
class RegistraciaOdberuVyzadujeZivuRelaciuTests(_DvaUctyMixin, APITestCase):
    """Server uloží odber len pre účet, ktorého relácia ešte platí."""

    def _assert_odmietnute(self, response):
        """Registrácia skončila kódom, na ktorý frontend raz obnoví reláciu a skúsi znova."""
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["error_code"], "push_session_mismatch")

    def test_platna_relacia_odber_ulozi(self):
        """Bežná registrácia po prihlásení."""
        response = _registruj(_prihlaseny(self.peter), self.peter, "telefon")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(_odbery(self.peter), [_endpoint("telefon")])

    def test_bez_cisla_uctu_sa_neregistruje(self):
        """Starý klient bez `expected_user_id` odber nezaloží."""
        response = _prihlaseny(self.peter).post(
            reverse("accounts:push_subscriptions"),
            {"subscription": {"endpoint": _endpoint("telefon"), "keys": {"p256dh": "a", "auth": "b"}}},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(_odbery(self.peter), [])

    def test_stara_karta_po_prepnuti_uctu_nezaregistruje_cudzi_ucet(self):
        """Karta si pamätá Petra, cookies už patria Jane: Janin účet sa na zariadenie nepripojí."""
        self._assert_odmietnute(_registruj(_prihlaseny(self.jana), self.peter, "telefon"))
        self.assertEqual(_odbery(self.jana), [])
        self.assertEqual(_odbery(self.peter), [])

    def test_bez_refresh_cookie_sa_neregistruje(self):
        """Samotný prístupový token nestačí."""
        client = _prihlaseny(self.peter)
        del client.cookies["refresh_token"]

        self._assert_odmietnute(_registruj(client, self.peter, "telefon"))
        self.assertEqual(_odbery(self.peter), [])

    def test_refresh_cookie_ineho_uctu_sa_neregistruje(self):
        """Prístupový token Petra a refresh cookie Jany sa nezmiešajú."""
        client = _prihlaseny(self.peter)
        client.cookies["refresh_token"] = str(SwaplyRefreshToken.for_user(self.jana))

        self._assert_odmietnute(_registruj(client, self.peter, "telefon"))
        self.assertEqual(_odbery(self.peter), [])

    def test_oneskorena_registracia_po_odhlaseni_neulozi_odber(self):
        """Prístupový token po odhlásení ešte platí, refresh cookie už nie."""
        client = _prihlaseny(self.peter)
        stary = _kopia(client)
        self.assertEqual(_odhlas(client).status_code, 200)

        self._assert_odmietnute(_registruj(stary, self.peter, "telefon"))
        self.assertEqual(_odbery(self.peter), [])

    def test_oneskorena_neplatna_registracia_neprepise_novsiu_platnu(self):
        """Po odhlásení a novom prihlásení príde stará požiadavka: nový odber ostane nedotknutý."""
        prvy = _prihlaseny(self.peter)
        stary = _kopia(prvy)
        _odhlas(prvy)
        self.assertEqual(
            _registruj(_prihlaseny(self.peter), self.peter, "telefon").status_code, 201
        )
        povodny = WebPushSubscription.objects.get()

        self._assert_odmietnute(_registruj(stary, self.peter, "telefon"))
        self.assertEqual(
            list(WebPushSubscription.objects.values_list("pk", "user_id", "is_active")),
            [(povodny.pk, self.peter.pk, True)],
        )

    def test_oneskorena_registracia_neprevezme_zariadenie_noveho_pouzivatela(self):
        """Na tom istom zariadení sa prihlási Jana; Petrova stará požiadavka jej odber neprevezme ani nezmaže."""
        petrov = _prihlaseny(self.peter)
        stary = _kopia(petrov)
        _odhlas(petrov)
        _registruj(_prihlaseny(self.jana), self.jana, "spolocny-telefon")

        self._assert_odmietnute(_registruj(stary, self.peter, "spolocny-telefon"))
        self.assertEqual(_odbery(self.jana), [_endpoint("spolocny-telefon")])
        self.assertEqual(_odbery(self.peter), [])

    def test_oneskorena_registracia_po_obnove_hesla_neulozi_odber(self):
        """Obnova hesla zruší odbery a starú reláciu server už vôbec neoverí (nález 454)."""
        client = _prihlaseny(self.peter)
        _registruj(client, self.peter, "telefon")
        self.assertEqual(_obnov_heslo(self.peter).status_code, 200)

        response = _registruj(client, self.peter, "telefon")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(_odbery(self.peter), [])


@override_settings(**PUSH_SETTINGS)
class OdhlasenieZrusiOdberZariadeniaTests(_DvaUctyMixin, APITestCase):
    """Odhlásenie zruší odber zariadenia, z ktorého prišlo."""

    def setUp(self):
        """Peter má odber na telefóne aj počítači (dve relácie), Jana na svojom telefóne."""
        super().setUp()
        self.petrov = _prihlaseny(self.peter)
        _registruj(self.petrov, self.peter, "telefon")
        _registruj(_prihlaseny(self.peter), self.peter, "pocitac")
        _registruj(_prihlaseny(self.jana), self.jana, "janin-telefon")

    def _assert_odhlaseny(self, response, stary):
        """Odhlásenie prešlo: cookies zmazané a starou refresh cookie sa relácia neobnoví."""
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.cookies["refresh_token"].value, "")
        obnova = stary.post(reverse("token_refresh"), {}, format="json")
        self.assertEqual(obnova.status_code, 401)

    def test_zrusi_len_odber_tohto_zariadenia(self):
        """Ostatné zariadenia účtu aj cudzie účty ostanú."""
        stary = _kopia(self.petrov)

        response = _odhlas(self.petrov, {"push_endpoint": _endpoint("telefon")})

        self._assert_odhlaseny(response, stary)
        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])
        self.assertEqual(_odbery(self.jana), [_endpoint("janin-telefon")])

    def test_cudzi_endpoint_sa_nezmaze(self):
        """Endpoint iného účtu v tele nič nezruší (IDOR)."""
        _odhlas(self.petrov, {"push_endpoint": _endpoint("janin-telefon")})

        self.assertEqual(_odbery(self.jana), [_endpoint("janin-telefon")])
        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])

    def test_bez_endpointu_zmizne_len_odber_odhlasovanej_relacie(self):
        """Odber odhlasovanej relácie zmizne aj bez adresy od prehliadača (č. 485); ostatné ostanú."""
        _odhlas(self.petrov)

        self.assertEqual(_odbery(self.peter), [_endpoint("pocitac")])
        self.assertEqual(_odbery(self.jana), [_endpoint("janin-telefon")])

    def test_neplatne_telo_odhlasenie_nezablokuje(self):
        """Zlý tvar tela sa preskočí, relácia sa zruší."""
        for telo in (
            {"push_endpoint": "http://push.example.test/nezabezpecene"},
            {"push_endpoint": 123},
            ["zoznam"],
        ):
            with self.subTest(telo=telo):
                client = _prihlaseny(self.peter)
                stary = _kopia(client)

                response = client.post(reverse("accounts:logout"), telo, format="json")

                self._assert_odhlaseny(response, stary)
                self.assertEqual(len(_odbery(self.peter)), 2)

    def test_zlyhanie_mazania_odhlasenie_nezablokuje(self):
        """Chyba databázy pri mazaní odberu sa len zapíše do logu."""
        stary = _kopia(self.petrov)

        with patch(
            "accounts.views.push.delete_web_push_subscriptions_for_session",
            side_effect=RuntimeError("databáza"),
        ) as mazanie:
            response = _odhlas(self.petrov, {"push_endpoint": _endpoint("telefon")})

        mazanie.assert_called_once()
        self._assert_odhlaseny(response, stary)
        self.assertEqual(len(_odbery(self.peter)), 2)


@override_settings(**PUSH_SETTINGS)
class ObnovaHeslaZrusiOdberyTests(_DvaUctyMixin, APITestCase):
    """Po obnove hesla nedostáva upozornenia žiadne pôvodné zariadenie účtu."""

    def setUp(self):
        """Peter má dva odbery, Jana jeden."""
        super().setUp()
        _registruj(_prihlaseny(self.peter), self.peter, "telefon")
        _registruj(_prihlaseny(self.peter), self.peter, "pocitac")
        _registruj(_prihlaseny(self.jana), self.jana, "janin-telefon")

    def test_zmaze_vsetky_odbery_uctu(self):
        """Cudzie odbery ostanú."""
        self.assertEqual(_obnov_heslo(self.peter).status_code, 200)

        self.assertEqual(_odbery(self.peter), [])
        self.assertEqual(_odbery(self.jana), [_endpoint("janin-telefon")])

    def test_zlyhanie_mazania_obnovu_nezablokuje(self):
        """Pri chybe mazania odberov sa heslo zmení a tokeny sa zneplatnia."""
        self.assertGreater(_zive_tokeny(self.peter), 0)

        with patch(
            "accounts.views.password_reset.delete_web_push_subscriptions_for_user",
            side_effect=RuntimeError("databáza"),
        ):
            response = _obnov_heslo(self.peter)

        self.assertEqual(response.status_code, 200)
        self.peter.refresh_from_db()
        self.assertTrue(self.peter.check_password(NOVE_HESLO))
        self.assertEqual(_zive_tokeny(self.peter), 0)

    def test_zlyhanie_zneplatnenia_odbery_zmaze(self):
        """Chyba pri zneplatnení tokenov nezabráni zmazaniu odberov."""
        with patch.object(
            QuerySet, "_batched_insert", side_effect=DatabaseError("simulovaný výpadok")
        ):
            response = _obnov_heslo(self.peter)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(_odbery(self.peter), [])
        # Poistka, že simulovaný výpadok naozaj zasiahol zneplatnenie.
        self.assertGreater(_zive_tokeny(self.peter), 0)

    def test_chyba_databazy_pri_mazani_tokeny_aj_tak_zneplatni(self):
        """Skutočná chyba SQL pri mazaní nezruší zmenu hesla ani zneplatnenie tokenov."""

        def pokazeny_zamok(user_id):
            """Dopyt na neexistujúcu tabuľku: na PostgreSQL pokazí transakciu, kým sa nevráti k savepointu."""
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1 FROM neexistujuca_tabulka_467")

        with patch(
            "accounts.services.webpush_subscriptions.lock_user_for_web_push",
            pokazeny_zamok,
        ):
            response = _obnov_heslo(self.peter)

        self.assertEqual(response.status_code, 200)
        self.peter.refresh_from_db()
        self.assertTrue(self.peter.check_password(NOVE_HESLO))
        self.assertEqual(_zive_tokeny(self.peter), 0)
        self.assertEqual(len(_odbery(self.peter)), 2)

    def test_tiche_vratenie_transakcie_upratanie_zopakuje(self):
        """Ak je spoločná transakcia označená na vrátenie, oboje sa urobí znova samostatne."""
        volania = []

        def zneplatnenie(user_id):
            """Prvé volanie po zneplatnení označí transakciu na vrátenie (ako zlyhaný návrat k savepointu)."""
            blacklist_user_tokens(user_id)
            if not volania:
                transaction.set_rollback(True)
            volania.append(user_id)

        with patch(
            "accounts.views.password_reset.blacklist_user_tokens", zneplatnenie
        ):
            response = _obnov_heslo(self.peter)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(_zive_tokeny(self.peter), 0)
        self.assertEqual(_odbery(self.peter), [])
