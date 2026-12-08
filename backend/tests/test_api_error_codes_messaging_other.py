"""Ostatné chybové kódy správ (nález 385, časť 5D, K79): obmedzenia počtu požiadaviek, pripnutie, konverzácia so sebou
a zdieľanie ponuky alebo profilu.

Štyri obmedzenia počtu požiadaviek pre správy (otvorenie konverzácie, odoslanie správy, označenie ako prečítanej,
vybavenie žiadosti o správu) majú slovenské vety s diakritikou a popri texte nesú v odpovedi 429 aj `error_code`.
Ostatné obmedzenia nesú všeobecný kód `rate_limited` (časť 5J, K80). Pripnutie zmazanej správy, konverzácia so sebou a zdieľanie
ponuky alebo profilu, ktoré medzitým zmizli, nesú kód v odpovedi 400 alebo 404.
"""

import json
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.http import HttpResponse
from django.test import RequestFactory
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import OfferedSkill, UserBlock
from messaging.models import Conversation, Message
from messaging.services.conversations import open_or_create_direct_conversation
from swaply.rate_limiting import rate_limit

User = get_user_model()

KATALOG_SK = Path(__file__).resolve().parents[2] / "frontend" / "messages" / "sk.json"

TELO_PIN_ZMAZANA_SPRAVA = {
    "error": "Zmazanú správu nie je možné pripnúť.",
    "error_code": "messaging_pin_deleted_message",
}
TELO_KONVERZACIA_SO_SEBOU = {
    "error": "Nemôžete začať konverzáciu sami so sebou.",
    "error_code": "messaging_self_conversation",
}
TELO_PONUKA_NEDOSTUPNA = {
    "error": "Ponuka už nie je dostupná.",
    "error_code": "messaging_shared_offer_unavailable",
}
TELO_PROFIL_NEDOSTUPNY = {
    "error": "Profil už nie je dostupný.",
    "error_code": "messaging_shared_profile_unavailable",
}

# Štyri obmedzenia počtu požiadaviek pre správy: akcia v nastaveniach, kód a veta po slovensky.
OBMEDZENIA = {
    "messaging_open": (
        "messaging_open_rate_limited",
        "Príliš veľa pokusov o otvorenie konverzácií. Skúste to prosím znova neskôr.",
    ),
    "messaging_send": (
        "messaging_send_rate_limited",
        "Príliš veľa odoslaných správ. Skúste to prosím znova neskôr.",
    ),
    "messaging_mark_read": (
        "messaging_mark_read_rate_limited",
        "Príliš veľa požiadaviek na označenie správ ako prečítaných. Skúste to prosím znova neskôr.",
    ),
    "messaging_request_action": (
        "messaging_request_action_rate_limited",
        "Príliš veľa pokusov o vybavenie žiadosti o správu. Skúste to prosím znova neskôr.",
    ),
}


def _pouzivatel(meno, **polia):
    """Overený aktívny verejný používateľ; `polia` prepíšu predvolené hodnoty."""
    udaje = {
        "username": meno,
        "email": f"{meno}@example.com",
        "password": "StrongPass123",
        "is_active": True,
        "is_verified": True,
        "is_public": True,
    }
    udaje.update(polia)
    return User.objects.create_user(**udaje)


class SpravyZaklad(APITestCase):
    """Spoločné nastavenie: dvaja používatelia a vypnuté odosielanie push správ."""

    def setUp(self):
        """Dvaja používatelia, záplata push a čistenie vyrovnávacej pamäte (obmedzenia sa počítajú v nej)."""
        cache.clear()
        push = patch(
            "messaging.services.push_enqueue.deliver_message_push_task.delay",
            return_value=None,
        )
        push.start()
        self.addCleanup(push.stop)
        self.addCleanup(cache.clear)
        self.prvy = _pouzivatel("kody-sprav-prvy")
        self.druhy = _pouzivatel("kody-sprav-druhy")

    def _priama_konverzacia(self):
        """Priama konverzácia medzi `prvy` a `druhy`."""
        return open_or_create_direct_conversation(
            actor=self.prvy, target=self.druhy
        ).conversation


class ObmedzeniaPoctuPoziadaviekTests(SpravyZaklad):
    """Štyri obmedzenia pre správy: odpoveď 429 nesie `error_code` a vetu s diakritikou po slovensky."""

    def _s_limitom_jedna(self, akcia):
        """Kontext, v ktorom akcia povolí len jednu požiadavku; ďalšia dostane 429."""
        return self.settings(
            RATE_LIMITING_ENABLED=True,
            RATE_LIMIT_DISABLED=False,
            RATE_LIMIT_ALLOW_PATHS=[],
            RATE_LIMIT_OVERRIDES={
                akcia: {"max_attempts": 1, "window_minutes": 1, "block_minutes": 1},
            },
        )

    def _over_429(self, odpoved, akcia):
        """Overí kód, text, alias `message`, pole `code` a vyčerpané pokusy odpovede 429 pre akciu."""
        kod, text = OBMEDZENIA[akcia]
        self.assertEqual(odpoved.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        telo = odpoved.json()
        self.assertEqual(telo["error_code"], kod)
        self.assertEqual(telo["error"], text)
        self.assertEqual(telo["message"], text)
        self.assertEqual(telo["code"], "RATE_LIMITED")
        self.assertEqual(telo["remaining_attempts"], 0)

    def test_otvorenie_konverzacie_po_prekroceni_limitu_vrati_kod_a_vetu(self):
        """Druhé otvorenie konverzácie v okne: 429, `messaging_open_rate_limited` a veta s diakritikou."""
        self.client.force_authenticate(user=self.prvy)
        url = reverse("accounts:messaging_open")
        treti = _pouzivatel("kody-sprav-treti")

        with self._s_limitom_jedna("messaging_open"):
            prva = self.client.post(
                url, {"target_user_id": self.druhy.id}, format="json"
            )
            druha = self.client.post(url, {"target_user_id": treti.id}, format="json")

        self.assertEqual(prva.status_code, status.HTTP_200_OK)
        self._over_429(druha, "messaging_open")

    def test_odoslanie_spravy_po_prekroceni_limitu_vrati_kod_a_vetu(self):
        """Druhá odoslaná správa v okne: 429, `messaging_send_rate_limited` a veta s diakritikou."""
        konverzacia = self._priama_konverzacia()
        self.client.force_authenticate(user=self.prvy)
        url = reverse(
            "accounts:messaging_send_message",
            kwargs={"conversation_id": konverzacia.id},
        )

        with self._s_limitom_jedna("messaging_send"):
            prva = self.client.post(url, {"text": "Ahoj"}, format="json")
            druha = self.client.post(url, {"text": "Znova"}, format="json")

        self.assertEqual(prva.status_code, status.HTTP_201_CREATED)
        self._over_429(druha, "messaging_send")
        self.assertEqual(Message.objects.filter(conversation=konverzacia).count(), 1)

    def test_oznacenie_ako_precitane_po_prekroceni_limitu_vrati_kod_a_vetu(self):
        """Druhé označenie ako prečítané v okne: 429, `messaging_mark_read_rate_limited` a veta s diakritikou."""
        konverzacia = self._priama_konverzacia()
        self.client.force_authenticate(user=self.druhy)
        odoslanie = self.client.post(
            reverse(
                "accounts:messaging_send_message",
                kwargs={"conversation_id": konverzacia.id},
            ),
            {"text": "Ahoj"},
            format="json",
        )
        self.assertEqual(odoslanie.status_code, status.HTTP_201_CREATED)
        self.client.force_authenticate(user=self.prvy)
        url = reverse(
            "accounts:messaging_mark_read", kwargs={"conversation_id": konverzacia.id}
        )

        with self._s_limitom_jedna("messaging_mark_read"):
            prve = self.client.post(url, {}, format="json")
            druhe = self.client.post(url, {}, format="json")

        self.assertEqual(prve.status_code, status.HTTP_200_OK)
        self._over_429(druhe, "messaging_mark_read")

    def test_prijatie_a_odmietnutie_ziadosti_po_prekroceni_limitu_vrati_kod_a_vetu(
        self,
    ):
        """Prijatie aj odmietnutie žiadosti o správu zdieľajú jedno obmedzenie: druhé volanie dá 429 s kódom."""
        for nazov, nazov_adresy in (
            ("prijatie", "accounts:messaging_accept_message_request"),
            ("odmietnutie", "accounts:messaging_delete_message_request"),
        ):
            with self.subTest(akcia=nazov):
                cache.clear()
                odosielatel = _pouzivatel(f"kody-sprav-odosielatel-{nazov}")
                prijemca = _pouzivatel(f"kody-sprav-prijemca-{nazov}")
                self.client.force_authenticate(user=odosielatel)
                zaciatok = self.client.post(
                    reverse("accounts:messaging_send_direct_message"),
                    {"target_user_id": prijemca.id, "text": "Ahoj"},
                    format="json",
                )
                self.assertEqual(zaciatok.status_code, status.HTTP_201_CREATED)
                url = reverse(
                    nazov_adresy,
                    kwargs={"conversation_id": zaciatok.data["conversation_id"]},
                )
                self.client.force_authenticate(user=prijemca)

                with self._s_limitom_jedna("messaging_request_action"):
                    prve = self.client.post(url, {}, format="json")
                    druhe = self.client.post(url, {}, format="json")

                self.assertEqual(prve.status_code, status.HTTP_200_OK)
                self._over_429(druhe, "messaging_request_action")

    def test_vety_obmedzeni_sedia_s_katalogom_po_slovensky(self):
        """Veta každého obmedzenia je doslova v slovenskom katalógu (rovnaké znenie ako text zo servera)."""
        katalog = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]

        for akcia, (kod, text) in OBMEDZENIA.items():
            with self.subTest(akcia=akcia):
                self.assertEqual(katalog[kod], text)

    def test_obmedzenie_bez_kodu_a_vety_posiela_vseobecny_kod_a_vetu(self):
        """Obmedzenie bez `error_code` a `message` (ostatné koncové body) posiela všeobecný kód `rate_limited`
        a všeobecnú vetu (časť 5J, K80); doterajšie kľúče odpovede ostávajú."""

        @rate_limit(
            max_attempts=5,
            window_minutes=10,
            block_minutes=10,
            action="kody_sprav_bez_kodu",
        )
        def pohlad(request):
            """Skúšobný pohľad, ktorý vždy odpovie 200."""
            return HttpResponse("ok")

        zadost = RequestFactory().get("/api/kody-sprav-bez-kodu")
        with self.settings(
            RATE_LIMITING_ENABLED=True,
            RATE_LIMIT_DISABLED=False,
            RATE_LIMIT_ALLOW_PATHS=[],
            RATE_LIMIT_OVERRIDES={
                "kody_sprav_bez_kodu": {
                    "max_attempts": 1,
                    "window_minutes": 1,
                    "block_minutes": 1,
                },
            },
        ):
            prva = pohlad(zadost)
            druha = pohlad(zadost)

        self.assertEqual(prva.status_code, status.HTTP_200_OK)
        self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        telo = json.loads(druha.content)
        self.assertEqual(telo["error_code"], "rate_limited")
        self.assertEqual(telo["error"], "Príliš veľa pokusov. Skúste to znovu neskôr.")
        self.assertEqual(
            telo["message"], "Príliš veľa pokusov. Skúste to znovu neskôr."
        )
        self.assertEqual(telo["code"], "RATE_LIMITED")
        self.assertEqual(
            set(telo),
            {
                "error",
                "error_code",
                "message",
                "code",
                "remaining_attempts",
                "reset_time",
                "timestamp",
            },
        )

    def test_obmedzenie_s_kodom_chyby_pridava_kluc_bez_zmeny_ostatnych(self):
        """`error_code` zadaný dekorátoru je v 429 navyše k doterajším kľúčom, ktoré ostávajú rovnaké."""

        @rate_limit(
            max_attempts=5,
            window_minutes=10,
            block_minutes=10,
            action="kody_sprav_s_kodom",
            message="Veta s kódom.",
            error_code="kod_zo_skusky",
        )
        def pohlad(request):
            """Skúšobný pohľad, ktorý vždy odpovie 200."""
            return HttpResponse("ok")

        zadost = RequestFactory().get("/api/kody-sprav-s-kodom")
        with self.settings(
            RATE_LIMITING_ENABLED=True,
            RATE_LIMIT_DISABLED=False,
            RATE_LIMIT_ALLOW_PATHS=[],
            RATE_LIMIT_OVERRIDES={
                "kody_sprav_s_kodom": {
                    "max_attempts": 1,
                    "window_minutes": 1,
                    "block_minutes": 1,
                },
            },
        ):
            pohlad(zadost)
            druha = pohlad(zadost)

        telo = json.loads(druha.content)
        self.assertEqual(druha.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(telo["error_code"], "kod_zo_skusky")
        self.assertEqual(
            set(telo),
            {
                "error",
                "message",
                "code",
                "remaining_attempts",
                "reset_time",
                "timestamp",
                "error_code",
            },
        )


class PripnutieKonverzaciaSoSebouTests(SpravyZaklad):
    """Pripnutie zmazanej správy a konverzácia so sebou: odpoveď 400 s kódom."""

    def test_pripnutie_zmazanej_spravy_vrati_kod_a_nepripne_nic(self):
        """Pripnutie správy zmazanej pre všetkých: 400 s kódom a v konverzácii nie je nič pripnuté."""
        konverzacia = self._priama_konverzacia()
        self.client.force_authenticate(user=self.prvy)
        odoslanie = self.client.post(
            reverse(
                "accounts:messaging_send_message",
                kwargs={"conversation_id": konverzacia.id},
            ),
            {"text": "Ahoj"},
            format="json",
        )
        id_spravy = odoslanie.data["id"]
        zmazanie = self.client.post(
            reverse(
                "accounts:messaging_delete_message",
                kwargs={"conversation_id": konverzacia.id, "message_id": id_spravy},
            ),
            {},
            format="json",
        )
        self.assertEqual(zmazanie.status_code, status.HTTP_200_OK)

        odpoved = self.client.post(
            reverse(
                "accounts:messaging_pin_message",
                kwargs={"conversation_id": konverzacia.id},
            ),
            {"message_id": id_spravy},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_PIN_ZMAZANA_SPRAVA)
        konverzacia.refresh_from_db()
        self.assertIsNone(konverzacia.pinned_message_id)

    def test_pripnutie_beznej_spravy_ostava_funkcne_bez_kodu_chyby(self):
        """Pripnutie bežnej správy vráti 200 a nesie `error_code` len pri chybe, nie pri úspechu."""
        konverzacia = self._priama_konverzacia()
        self.client.force_authenticate(user=self.prvy)
        odoslanie = self.client.post(
            reverse(
                "accounts:messaging_send_message",
                kwargs={"conversation_id": konverzacia.id},
            ),
            {"text": "Ahoj"},
            format="json",
        )

        odpoved = self.client.post(
            reverse(
                "accounts:messaging_pin_message",
                kwargs={"conversation_id": konverzacia.id},
            ),
            {"message_id": odoslanie.data["id"]},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertNotIn("error_code", odpoved.json())
        konverzacia.refresh_from_db()
        self.assertEqual(konverzacia.pinned_message_id, odoslanie.data["id"])

    def test_pripnutie_neexistujucej_spravy_ostava_404_bez_tela(self):
        """Neexistujúca správa ostáva odpoveďou 404 bez tela (nie je súčasťou kódov správ)."""
        konverzacia = self._priama_konverzacia()
        self.client.force_authenticate(user=self.prvy)

        odpoved = self.client.post(
            reverse(
                "accounts:messaging_pin_message",
                kwargs={"conversation_id": konverzacia.id},
            ),
            {"message_id": 999999},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)

    def test_otvorenie_konverzacie_so_sebou_vrati_kod_a_nevytvori_konverzaciu(self):
        """Otvorenie konverzácie sám so sebou: 400 s kódom a v databáze nie je nová konverzácia."""
        self.client.force_authenticate(user=self.prvy)

        odpoved = self.client.post(
            reverse("accounts:messaging_open"),
            {"target_user_id": self.prvy.id},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_KONVERZACIA_SO_SEBOU)
        self.assertEqual(Conversation.objects.count(), 0)

    def test_priama_sprava_sebe_vrati_kod_a_nevytvori_spravu(self):
        """Priama správa samému sebe: 400 s kódom a v databáze nie je žiadna správa."""
        self.client.force_authenticate(user=self.prvy)

        odpoved = self.client.post(
            reverse("accounts:messaging_send_direct_message"),
            {"target_user_id": self.prvy.id, "text": "Ahoj"},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_KONVERZACIA_SO_SEBOU)
        self.assertEqual(Message.objects.count(), 0)

    def test_vety_zo_servera_sedia_s_katalogom_po_slovensky(self):
        """Texty kódov z tohto súboru sú doslova v slovenskom katalógu (rovnaké znenie ako text zo servera)."""
        katalog = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]

        for telo in (
            TELO_PIN_ZMAZANA_SPRAVA,
            TELO_KONVERZACIA_SO_SEBOU,
            TELO_PONUKA_NEDOSTUPNA,
            TELO_PROFIL_NEDOSTUPNY,
        ):
            with self.subTest(kod=telo["error_code"]):
                self.assertEqual(katalog[telo["error_code"]], telo["error"])


class ZdielanieNedostupneTests(SpravyZaklad):
    """Zdieľanie ponuky alebo profilu, ktoré medzitým zmizlo alebo ho vylúčilo blokovanie: 404 s neutrálnym kódom."""

    def test_ponuka_vylucena_blokovanim_po_zamku_vrati_kod_a_nevytvori_spravu(self):
        """Blokovanie vzniklo až po zámku používateľov: 404 s kódom `messaging_shared_offer_unavailable`."""
        majitel = _pouzivatel("kody-sprav-majitel-ponuky")
        ponuka = OfferedSkill.objects.create(
            user=majitel, category="Repairs", description="Zdieľaná ponuka"
        )
        self.client.force_authenticate(user=self.prvy)

        def vytvor_blokovanie_po_zamku(**_kwargs):
            """Vytvorí blokovanie až po zámku používateľov (súbeh dvoch požiadaviek)."""
            UserBlock.objects.create(blocker=majitel, blocked_user=self.prvy)

        with patch(
            "messaging.services.offer_shares.lock_users_for_update",
            side_effect=vytvor_blokovanie_po_zamku,
        ):
            odpoved = self.client.post(
                reverse("accounts:messaging_send_offer_share"),
                {"shared_offer_id": ponuka.id, "recipient_user_ids": [self.druhy.id]},
                format="json",
            )

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json(), TELO_PONUKA_NEDOSTUPNA)
        self.assertFalse(
            Message.objects.filter(message_type=Message.Type.OFFER_SHARE).exists()
        )

    def test_profil_vyluceny_blokovanim_po_zamku_vrati_kod_a_nevytvori_spravu(self):
        """Blokovanie vzniklo až po zámku používateľov: 404 s kódom `messaging_shared_profile_unavailable`."""
        zdielany = _pouzivatel("kody-sprav-zdielany-profil")
        self.client.force_authenticate(user=self.prvy)

        def vytvor_blokovanie_po_zamku(**_kwargs):
            """Vytvorí blokovanie až po zámku používateľov (súbeh dvoch požiadaviek)."""
            UserBlock.objects.create(blocker=zdielany, blocked_user=self.prvy)

        with patch(
            "messaging.services.profile_shares.lock_users_for_update",
            side_effect=vytvor_blokovanie_po_zamku,
        ):
            odpoved = self.client.post(
                reverse("accounts:messaging_send_profile_share"),
                {"shared_user_id": zdielany.id, "recipient_user_ids": [self.druhy.id]},
                format="json",
            )

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json(), TELO_PROFIL_NEDOSTUPNY)
        self.assertFalse(
            Message.objects.filter(message_type=Message.Type.PROFILE_SHARE).exists()
        )

    def test_text_nedostupnosti_neprezradza_blokovanie(self):
        """Veta o nedostupnej ponuke a profile nespomína blokovanie ani používateľa (nedá sa z nej zistiť dôvod)."""
        for telo in (TELO_PONUKA_NEDOSTUPNA, TELO_PROFIL_NEDOSTUPNY):
            with self.subTest(kod=telo["error_code"]):
                self.assertNotIn("blok", telo["error"].lower())
                self.assertNotIn("používateľ", telo["error"].lower())
