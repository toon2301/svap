"""Chybové kódy skupinových konverzácií (nález 385, časť 5D, K79).

Každá chyba akcie so skupinou (vytvorenie, úprava, pozvánka, členstvo, zmazanie) nesie popri slovenskom texte (`error`)
aj stabilný kód `error_code`, podľa ktorého frontend ukáže preklad v jazyku rozhrania (`apiErrors.<kód>`). Stavy
odpovedí ostali ako doteraz (400 a 403). Neznáma výnimka už nepošle používateľovi text výnimky: dostane všeobecnú vetu
`messaging_action_failed` a pôvodná výnimka sa zaznamená do logov servera. Blokovanie ostáva starým kódom
`recipient_unavailable` (text dodáva frontend v jazyku rozhrania).
"""

import json
import logging
from pathlib import Path
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import DatabaseError
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserBlock
from messaging.api.messaging_api_errors import (
    GROUP_NOT_FOUND_TEXT,
    INVITATION_NOT_FOUND_TEXT,
    group_error_response,
)
from messaging.models import Conversation, ConversationParticipant, GroupInvitation
from messaging.services.group_common import (
    MAX_GROUP_PARTICIPANTS,
    CannotInviteSelf,
    ConversationNotGroup,
    GroupLimitExceeded,
    GroupNameRequired,
    InvitationNotPending,
    NotActiveGroupMember,
    NotGroupOwner,
)
from messaging.services.groups import (
    create_group_conversation,
    update_group_conversation,
)
from messaging.services.group_invitations import respond_to_group_invitation

User = get_user_model()

KATALOG_SK = Path(__file__).resolve().parents[2] / "frontend" / "messages" / "sk.json"

TELO_NAZOV = {
    "error": "Názov skupiny je povinný.",
    "error_code": "messaging_group_name_required",
}
TELO_LIMIT = {
    "error": "Skupina môže mať maximálne 50 účastníkov.",
    "error_code": "messaging_group_limit_exceeded",
    "error_params": {"max": 50},
}
TELO_POZVANIE_SEBA = {
    "error": "Nemôžete pozvať samého seba.",
    "error_code": "messaging_group_invite_self",
}
TELO_POZVANKA_NIE_JE_CAKAJUCA = {
    "error": "Pozvánka už nie je čakajúca.",
    "error_code": "messaging_group_invitation_not_pending",
}
TELO_VLASTNIK = {
    "error": "Nemáte oprávnenie.",
    "error_code": "messaging_group_owner_required",
}
TELO_PRISTUP = {
    "error": "Nemáte prístup.",
    "error_code": "messaging_group_access_denied",
}
TELO_SKUPINA_ZMIZLA = {
    "error": "Skupina už neexistuje.",
    "error_code": "messaging_group_not_found",
}
TELO_POZVANKA_ZMIZLA = {
    "error": "Pozvánka už neexistuje.",
    "error_code": "messaging_group_invitation_not_found",
}
TELO_NEPLATNA_AKCIA = {
    "error": "Neplatná akcia.",
    "error_code": "messaging_group_action_invalid",
}
TELO_VSEOBECNE = {
    "error": "Akciu sa nepodarilo dokončiť. Skúste to prosím znova.",
    "error_code": "messaging_action_failed",
}


def _pouzivatel(meno, **polia):
    """Overený verejný aktívny používateľ; `polia` prepíšu predvolené hodnoty."""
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


class SkupinaZaklad(APITestCase):
    """Spoločné nastavenie: vlastník skupiny, člen, cudzí používateľ a vypnuté odosielanie push správ."""

    def setUp(self):
        """Trojica používateľov a záplata odosielania push; vyrovnávacia pamäť sa čistí pred aj po teste."""
        cache.clear()
        push = patch(
            "messaging.services.push_enqueue.deliver_message_push_task.delay",
            return_value=None,
        )
        push.start()
        self.addCleanup(push.stop)
        self.addCleanup(cache.clear)
        self.vlastnik = _pouzivatel("kody-vlastnik")
        self.clen = _pouzivatel("kody-clen")
        self.cudzi = _pouzivatel("kody-cudzi")

    def _skupina_s_clenom(self):
        """Skupina, v ktorej je `vlastnik` vlastníkom a `clen` aktívnym členom (pozvánku prijal)."""
        konverzacia = create_group_conversation(
            actor=self.vlastnik,
            name="Skupina s členom",
            invited_user_ids=[self.clen.id],
        ).conversation
        pozvanka = GroupInvitation.objects.get(
            conversation=konverzacia, invited_user=self.clen
        )
        respond_to_group_invitation(invitation=pozvanka, actor=self.clen, accept=True)
        return konverzacia

    def _skupina_s_pozvanym(self):
        """Skupina s čakajúcou pozvánkou pre `cudzi`; vráti konverzáciu a pozvánku."""
        konverzacia = create_group_conversation(
            actor=self.vlastnik,
            name="Skupina s pozvánkou",
            invited_user_ids=[self.cudzi.id],
        ).conversation
        pozvanka = GroupInvitation.objects.get(
            conversation=konverzacia, invited_user=self.cudzi
        )
        return konverzacia, pozvanka

    def _url_skupiny(self, konverzacia_id):
        """Adresa detailu skupiny (úprava a zmazanie)."""
        return reverse(
            "accounts:messaging_group_detail",
            kwargs={"conversation_id": konverzacia_id},
        )

    def _url_pozvania(self, konverzacia_id):
        """Adresa pozvania používateľa do skupiny."""
        return reverse(
            "accounts:messaging_group_invite",
            kwargs={"conversation_id": konverzacia_id},
        )

    def _url_clena(self, konverzacia_id, user_id):
        """Adresa odstránenia člena zo skupiny."""
        return reverse(
            "accounts:messaging_group_member_detail",
            kwargs={"conversation_id": konverzacia_id, "user_id": user_id},
        )

    def _url_opustenia(self, konverzacia_id):
        """Adresa opustenia skupiny."""
        return reverse(
            "accounts:messaging_group_leave", kwargs={"conversation_id": konverzacia_id}
        )

    def _url_odpovede(self, pozvanka_id, akcia):
        """Adresa odpovede na pozvánku (`accept`, `decline` alebo iná akcia)."""
        return reverse(
            "accounts:messaging_group_invitation_response",
            kwargs={"invitation_id": pozvanka_id, "action": akcia},
        )


class SkupinaKodyCezKoncoveBodyTests(SkupinaZaklad):
    """Chyby, ktoré vie vyvolať skutočný používateľ: každá nesie `error_code` a stav ostal ako predtým."""

    def test_pozvanie_sameho_seba_vrati_kod(self):
        """Vlastník pozve sám seba: 400, kód `messaging_group_invite_self` a nič sa nezmení."""
        konverzacia = self._skupina_s_clenom()
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.post(
            self._url_pozvania(konverzacia.id),
            {"user_id": self.vlastnik.id},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_POZVANIE_SEBA)

    def test_opakovane_pozvanie_vrati_povodnu_cakajucu_pozvanku(self):
        """Opätovné pozvanie vráti pôvodnú správu a ponechá jedinú čakajúcu pozvánku."""
        konverzacia, pozvanka = self._skupina_s_pozvanym()
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.post(
            self._url_pozvania(konverzacia.id), {"user_id": self.cudzi.id}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
        self.assertEqual(odpoved.json()["id"], pozvanka.message_id)
        ulozena = GroupInvitation.objects.get(conversation=konverzacia, invited_user=self.cudzi)
        self.assertEqual(ulozena.pk, pozvanka.pk)
        self.assertEqual(ulozena.status, GroupInvitation.Status.PENDING)

    def test_pozvanie_uz_pritomneho_clena_vrati_kod_pozvanky_ktora_nie_je_cakajuca(
        self,
    ):
        """Pozvanie člena, ktorý už v skupine je: 400 s kódom pozvánky, ktorá nie je čakajúca."""
        konverzacia = self._skupina_s_clenom()
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.post(
            self._url_pozvania(konverzacia.id), {"user_id": self.clen.id}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_POZVANKA_NIE_JE_CAKAJUCA)

    def test_druha_odpoved_na_tu_istu_pozvanku_vrati_kod_pozvanky_ktora_nie_je_cakajuca(
        self,
    ):
        """Pozvánku možno prijať len raz: druhá odpoveď dá 400 s kódom a stav pozvánky ostane prijatý."""
        _, pozvanka = self._skupina_s_pozvanym()
        self.client.force_authenticate(user=self.cudzi)
        url = self._url_odpovede(pozvanka.id, "accept")

        prva = self.client.post(url, {}, format="json")
        druha = self.client.post(url, {}, format="json")

        self.assertEqual(prva.status_code, status.HTTP_200_OK)
        self.assertEqual(druha.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(druha.json(), TELO_POZVANKA_NIE_JE_CAKAJUCA)
        pozvanka.refresh_from_db()
        self.assertEqual(pozvanka.status, GroupInvitation.Status.ACCEPTED)

    def test_cudzia_pozvanka_vrati_kod_bez_pristupu(self):
        """Na cudziu pozvánku odpovedá iný používateľ než pozvaný: 403 s kódom bez prístupu."""
        _, pozvanka = self._skupina_s_pozvanym()
        self.client.force_authenticate(user=self.clen)

        odpoved = self.client.post(
            self._url_odpovede(pozvanka.id, "accept"), {}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(odpoved.json(), TELO_PRISTUP)
        pozvanka.refresh_from_db()
        self.assertEqual(pozvanka.status, GroupInvitation.Status.PENDING)

    def test_neplatna_akcia_pozvanky_vrati_kod_a_nezmeni_pozvanku(self):
        """Iná akcia než `accept` a `decline`: 400 s kódom `messaging_group_action_invalid`, pozvánka ostane čakajúca."""
        _, pozvanka = self._skupina_s_pozvanym()
        self.client.force_authenticate(user=self.cudzi)

        odpoved = self.client.post(
            self._url_odpovede(pozvanka.id, "zahodit"), {}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_NEPLATNA_AKCIA)
        pozvanka.refresh_from_db()
        self.assertEqual(pozvanka.status, GroupInvitation.Status.PENDING)

    def test_cinnosti_vlastnika_bez_prav_vratia_kod_pre_vlastnika(self):
        """Člen, ktorý nie je vlastník, nemôže upraviť, zmazať, pozývať ani odstraňovať: 403 s kódom pre vlastníka."""
        konverzacia = self._skupina_s_clenom()
        self.client.force_authenticate(user=self.clen)
        pripady = {
            "úprava názvu": lambda: self.client.patch(
                self._url_skupiny(konverzacia.id), {"name": "Nový názov"}, format="json"
            ),
            "zmazanie skupiny": lambda: self.client.delete(
                self._url_skupiny(konverzacia.id)
            ),
            "pozvanie": lambda: self.client.post(
                self._url_pozvania(konverzacia.id),
                {"user_id": self.cudzi.id},
                format="json",
            ),
            "odstránenie člena": lambda: self.client.delete(
                self._url_clena(konverzacia.id, self.vlastnik.id)
            ),
        }

        for nazov, akcia in pripady.items():
            with self.subTest(akcia=nazov):
                odpoved = akcia()

                self.assertEqual(odpoved.status_code, status.HTTP_403_FORBIDDEN)
                self.assertEqual(odpoved.json(), TELO_VLASTNIK)
        konverzacia.refresh_from_db()
        self.assertEqual(konverzacia.name, "Skupina s členom")

    def test_vlastnik_nemoze_opustit_ani_odstranit_sam_seba(self):
        """Vlastník skupiny ju neopustí a neodstráni sám seba: 403 s kódom pre vlastníka."""
        konverzacia = self._skupina_s_clenom()
        self.client.force_authenticate(user=self.vlastnik)

        opustenie = self.client.post(
            self._url_opustenia(konverzacia.id), {}, format="json"
        )
        odstranenie = self.client.delete(
            self._url_clena(konverzacia.id, self.vlastnik.id)
        )

        self.assertEqual(opustenie.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(opustenie.json(), TELO_VLASTNIK)
        self.assertEqual(odstranenie.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(odstranenie.json(), TELO_VLASTNIK)

    def test_priama_konverzacia_nie_je_skupina_a_vrati_kod_bez_pristupu(self):
        """Úprava priamej konverzácie ako skupiny: 403 s kódom bez prístupu."""
        priama = Conversation.objects.create(created_by=self.vlastnik, is_group=False)
        ConversationParticipant.objects.create(
            conversation=priama,
            user=self.vlastnik,
            role=ConversationParticipant.Role.MEMBER,
            status=ConversationParticipant.Status.ACTIVE,
        )
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.patch(
            self._url_skupiny(priama.id), {"name": "Názov"}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(odpoved.json(), TELO_PRISTUP)

    def test_odstranenie_cloveka_mimo_skupiny_vrati_kod_bez_pristupu(self):
        """Odstránenie používateľa, ktorý v skupine nie je: 403 s kódom bez prístupu."""
        konverzacia = self._skupina_s_clenom()
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.delete(self._url_clena(konverzacia.id, self.cudzi.id))

        self.assertEqual(odpoved.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(odpoved.json(), TELO_PRISTUP)

    def test_pozvany_ktory_pozvanku_neprijal_neopusti_skupinu_a_dostane_kod_bez_pristupu(
        self,
    ):
        """Pozvaný, ktorý ešte nie je aktívny člen, skupinu neopustí: 403 s kódom bez prístupu."""
        konverzacia, _ = self._skupina_s_pozvanym()
        self.client.force_authenticate(user=self.cudzi)

        odpoved = self.client.post(
            self._url_opustenia(konverzacia.id), {}, format="json"
        )

        self.assertEqual(odpoved.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(odpoved.json(), TELO_PRISTUP)

    def test_pozvanie_do_plnej_skupiny_vrati_kod_limitu_s_parametrom(self):
        """Skupina s 50 účastníkmi: ďalšie pozvanie dá 400, kód limitu a `error_params` s číslom `max`."""
        konverzacia = create_group_conversation(
            actor=self.vlastnik, name="Plná skupina"
        ).conversation
        User.objects.bulk_create(
            [
                User(
                    username=f"kody-plny-{i}",
                    email=f"kody-plny-{i}@example.com",
                    is_active=True,
                    is_public=True,
                )
                for i in range(MAX_GROUP_PARTICIPANTS - 1)
            ]
        )
        ConversationParticipant.objects.bulk_create(
            [
                ConversationParticipant(
                    conversation=konverzacia,
                    user=ucastnik,
                    role=ConversationParticipant.Role.MEMBER,
                    status=ConversationParticipant.Status.ACTIVE,
                )
                for ucastnik in User.objects.filter(username__startswith="kody-plny-")
            ]
        )
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.post(
            self._url_pozvania(konverzacia.id),
            {"user_id": self.cudzi.id},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_LIMIT)
        self.assertFalse(
            ConversationParticipant.objects.filter(
                conversation=konverzacia, user=self.cudzi
            ).exists()
        )

    def test_blokovanie_ostava_starym_kodom_bez_error_code(self):
        """Blokovaný pár dostane neutrálne `recipient_unavailable` (404), bez textu a bez `error_code`."""
        konverzacia = self._skupina_s_clenom()
        UserBlock.objects.create(blocker=self.cudzi, blocked_user=self.vlastnik)
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.post(
            self._url_pozvania(konverzacia.id),
            {"user_id": self.cudzi.id},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(odpoved.json(), {"code": "recipient_unavailable"})

    def test_uspesne_vytvorenie_skupiny_nenesie_kod_chyby(self):
        """Úspešné vytvorenie skupiny vráti 201 s údajmi skupiny a bez `error_code`."""
        self.client.force_authenticate(user=self.vlastnik)

        odpoved = self.client.post(
            reverse("accounts:messaging_create_group_conversation"),
            {"name": "Nová skupina", "invited_user_ids": [self.clen.id]},
            format="json",
        )

        self.assertEqual(odpoved.status_code, status.HTTP_201_CREATED)
        self.assertEqual(odpoved.json()["name"], "Nová skupina")
        self.assertNotIn("error_code", odpoved.json())


class SkupinaZmiznutaTests(SkupinaZaklad):
    """Skupina alebo pozvánka zmizne medzi vyhľadaním v pohľade a zámkom v službe (súbeh dvoch požiadaviek)."""

    def _zmizla_skupina(self):
        """Zastaraná inštancia skupiny, ktorej riadok už v databáze nie je (ako po súbežnom zmazaní)."""
        konverzacia = self._skupina_s_clenom()
        zastarana = Conversation.objects.get(id=konverzacia.id)
        Conversation.objects.filter(id=konverzacia.id).delete()
        return zastarana

    def test_akcie_so_zmiznutou_skupinou_vratia_kod_skupina_neexistuje(self):
        """Úprava, zmazanie, pozvanie, odstránenie člena aj opustenie zmiznutej skupiny: 400 s jedným kódom."""
        zastarana = self._zmizla_skupina()
        self.client.force_authenticate(user=self.vlastnik)
        pripady = {
            "úprava názvu": lambda: self.client.patch(
                self._url_skupiny(zastarana.id), {"name": "Nový názov"}, format="json"
            ),
            "zmazanie skupiny": lambda: self.client.delete(
                self._url_skupiny(zastarana.id)
            ),
            "pozvanie": lambda: self.client.post(
                self._url_pozvania(zastarana.id),
                {"user_id": self.cudzi.id},
                format="json",
            ),
            "odstránenie člena": lambda: self.client.delete(
                self._url_clena(zastarana.id, self.clen.id)
            ),
            "opustenie": lambda: self.client.post(
                self._url_opustenia(zastarana.id), {}, format="json"
            ),
        }

        for nazov, akcia in pripady.items():
            with self.subTest(akcia=nazov):
                with patch(
                    "messaging.api.group_views._conversation_for_user_or_404",
                    return_value=zastarana,
                ):
                    odpoved = akcia()

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(odpoved.json(), TELO_SKUPINA_ZMIZLA)

    def test_odpoved_na_zmiznutu_pozvanku_vrati_kod_pozvanka_neexistuje(self):
        """Pozvánka zmizla po vyhľadaní v pohľade: 400 s kódom `messaging_group_invitation_not_found`."""
        _, pozvanka = self._skupina_s_pozvanym()
        zastarana = GroupInvitation.objects.get(id=pozvanka.id)
        GroupInvitation.objects.filter(id=pozvanka.id).delete()
        self.client.force_authenticate(user=self.cudzi)

        with patch(
            "messaging.api.group_views.get_object_or_404", return_value=zastarana
        ):
            odpoved = self.client.post(
                self._url_odpovede(pozvanka.id, "accept"), {}, format="json"
            )

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_POZVANKA_ZMIZLA)

    def test_texty_vynimiek_sluzieb_zodpovedaju_konstantam_chyb(self):
        """Texty `ValueError` zo služieb sa zhodujú s konštantami, podľa ktorých ich pohľad rozpozná (ochrana pred rozchodom)."""
        zastarana = self._zmizla_skupina()
        with self.assertRaises(ValueError) as skupina:
            update_group_conversation(
                conversation=zastarana, actor=self.vlastnik, name="Názov"
            )
        _, pozvanka = self._skupina_s_pozvanym()
        zastarana_pozvanka = GroupInvitation.objects.get(id=pozvanka.id)
        GroupInvitation.objects.filter(id=pozvanka.id).delete()
        with self.assertRaises(ValueError) as pozvanka_chyba:
            respond_to_group_invitation(
                invitation=zastarana_pozvanka, actor=self.cudzi, accept=True
            )

        self.assertEqual(str(skupina.exception), GROUP_NOT_FOUND_TEXT)
        self.assertEqual(str(pozvanka_chyba.exception), INVITATION_NOT_FOUND_TEXT)


class SkupinaMapovanieVynimiekTests(SkupinaZaklad):
    """`group_error_response`: každá známa výnimka služby skupín má svoj kód, text, stav a prípadne parametre."""

    def test_znama_vynimka_ma_kod_text_stav_a_parametre(self):
        """Tabuľka všetkých známych výnimiek: telo odpovede je presne podľa očakávaného kódu a stav sedí."""
        tabulka = [
            (GroupNameRequired("x"), status.HTTP_400_BAD_REQUEST, TELO_NAZOV),
            (GroupLimitExceeded("x"), status.HTTP_400_BAD_REQUEST, TELO_LIMIT),
            (CannotInviteSelf("x"), status.HTTP_400_BAD_REQUEST, TELO_POZVANIE_SEBA),
            (
                InvitationNotPending("x"),
                status.HTTP_400_BAD_REQUEST,
                TELO_POZVANKA_NIE_JE_CAKAJUCA,
            ),
            (NotGroupOwner("x"), status.HTTP_403_FORBIDDEN, TELO_VLASTNIK),
            (ConversationNotGroup("x"), status.HTTP_403_FORBIDDEN, TELO_PRISTUP),
            (NotActiveGroupMember("x"), status.HTTP_403_FORBIDDEN, TELO_PRISTUP),
            (
                ValueError(GROUP_NOT_FOUND_TEXT),
                status.HTTP_400_BAD_REQUEST,
                TELO_SKUPINA_ZMIZLA,
            ),
            (
                ValueError(INVITATION_NOT_FOUND_TEXT),
                status.HTTP_400_BAD_REQUEST,
                TELO_POZVANKA_ZMIZLA,
            ),
        ]

        for vynimka, stav, telo in tabulka:
            with self.subTest(vynimka=type(vynimka).__name__, kod=telo["error_code"]):
                odpoved = group_error_response(vynimka)

                self.assertEqual(odpoved.status_code, stav)
                self.assertEqual(odpoved.data, telo)

    def test_text_s_cislom_zodpoveda_katalogu_po_slovensky(self):
        """Slovenský text limitu je veta z katalógu s dosadeným číslom z `error_params` (f-reťazec stráž nekontroluje)."""
        katalog = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]

        odpoved = group_error_response(GroupLimitExceeded("x"))

        text_katalogu = katalog["messaging_group_limit_exceeded"].replace(
            "{max}", str(odpoved.data["error_params"]["max"])
        )
        self.assertEqual(odpoved.data["error"], text_katalogu)
        self.assertEqual(odpoved.data["error_params"], {"max": MAX_GROUP_PARTICIPANTS})

    def test_chyby_ktore_pohlad_posiela_samostatne_zodpovedaju_katalogu(self):
        """Texty ostatných kódov správ sú doslova v slovenskom katalógu (rovnaké znenie ako text zo servera)."""
        katalog = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"]
        telesa = [
            TELO_NAZOV,
            TELO_POZVANIE_SEBA,
            TELO_POZVANKA_NIE_JE_CAKAJUCA,
            TELO_VLASTNIK,
            TELO_PRISTUP,
            TELO_SKUPINA_ZMIZLA,
            TELO_POZVANKA_ZMIZLA,
            TELO_NEPLATNA_AKCIA,
            TELO_VSEOBECNE,
        ]

        for telo in telesa:
            with self.subTest(kod=telo["error_code"]):
                self.assertEqual(katalog[telo["error_code"]], telo["error"])


class SkupinaNeocakavanaChybaTests(SkupinaZaklad):
    """Neznáma výnimka: používateľ dostane len všeobecnú vetu s kódom, pôvodná výnimka ide do logov servera."""

    LOGGER = "messaging.api.messaging_api_errors"

    def _vyvolaj_chybu(self, vynimka):
        """Vytvorí skupinu so službou, ktorá vyvolá `vynimka`; vráti odpoveď a zaznamenané záznamy logov."""
        self.client.force_authenticate(user=self.vlastnik)
        with patch(
            "messaging.api.group_views.create_group_conversation", side_effect=vynimka
        ):
            with self.assertLogs(self.LOGGER, level=logging.ERROR) as zaznamy:
                odpoved = self.client.post(
                    reverse("accounts:messaging_create_group_conversation"),
                    {"name": "Skupina"},
                    format="json",
                )
        return odpoved, zaznamy.records

    def test_neznama_vynimka_vrati_vseobecnu_vetu_bez_textu_vynimky(self):
        """Odpoveď je len všeobecná veta s kódom `messaging_action_failed`; text výnimky v nej nie je."""
        text_vynimky = "Interná cesta /srv/app/modul.py sa nepodarila"

        odpoved, _ = self._vyvolaj_chybu(RuntimeError(text_vynimky))

        self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(odpoved.json(), TELO_VSEOBECNE)
        self.assertNotIn(text_vynimky, odpoved.content.decode("utf-8"))
        self.assertNotIn("modul.py", odpoved.content.decode("utf-8"))

    def test_povodna_vynimka_sa_zaznamena_do_logov_servera(self):
        """Do logov ide jeden záznam úrovne ERROR s pôvodnou výnimkou, jej trasovaním a názvom typu výnimky."""
        vynimka = RuntimeError("Interná chyba služby skupín")

        _, zaznamy = self._vyvolaj_chybu(vynimka)

        self.assertEqual(len(zaznamy), 1)
        zaznam = zaznamy[0]
        self.assertEqual(zaznam.levelno, logging.ERROR)
        self.assertEqual(
            zaznam.getMessage(), "Neočakávaná chyba pri akcii so skupinou správ"
        )
        self.assertIs(zaznam.exc_info[1], vynimka)
        self.assertEqual(zaznam.exception_type, "RuntimeError")
        # Naformátovaný záznam (ako ho vidí log servera) nesie pôvodnú výnimku aj trasovanie.
        naformatovany = logging.Formatter().format(zaznam)
        self.assertIn("RuntimeError: Interná chyba služby skupín", naformatovany)
        self.assertIn("Traceback", naformatovany)

    def test_rozne_typy_neznamych_vynimiek_dostanu_rovnaku_odpoved_a_zaznam(self):
        """Aj chyba databázy, `KeyError` a `ValueError` s iným textom dostanú všeobecnú vetu a záznam v logoch."""
        vynimky = [
            DatabaseError("pripojenie k databáze zlyhalo"),
            KeyError("chybajuci_kluc"),
            ValueError("Iný text než pozná pohľad"),
        ]

        for vynimka in vynimky:
            with self.subTest(vynimka=type(vynimka).__name__):
                odpoved, zaznamy = self._vyvolaj_chybu(vynimka)

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(odpoved.json(), TELO_VSEOBECNE)
                self.assertEqual(len(zaznamy), 1)
                self.assertIs(zaznamy[0].exc_info[1], vynimka)
                self.assertEqual(zaznamy[0].exception_type, type(vynimka).__name__)

    def test_znama_chyba_sa_do_logov_nezapisuje(self):
        """Známa chyba (napríklad pozvanie samého seba) je očakávaná a do logov servera nejde."""
        konverzacia = self._skupina_s_clenom()
        self.client.force_authenticate(user=self.vlastnik)

        with self.assertNoLogs(self.LOGGER, level=logging.WARNING):
            odpoved = self.client.post(
                self._url_pozvania(konverzacia.id),
                {"user_id": self.vlastnik.id},
                format="json",
            )

        self.assertEqual(odpoved.json(), TELO_POZVANIE_SEBA)

    def test_neznama_vynimka_pri_ostatnych_akciach_so_skupinou_je_osetrena_rovnako(
        self,
    ):
        """Neznáma výnimka pri úprave, zmazaní, pozvaní, odstránení, opustení a odpovedi na pozvánku: rovnaká veta."""
        konverzacia = self._skupina_s_clenom()
        _, pozvanka = self._skupina_s_pozvanym()
        self.client.force_authenticate(user=self.vlastnik)
        pripady = [
            (
                "update_group_conversation",
                lambda: self.client.patch(
                    self._url_skupiny(konverzacia.id),
                    {"name": "Nový názov"},
                    format="json",
                ),
            ),
            (
                "delete_group",
                lambda: self.client.delete(self._url_skupiny(konverzacia.id)),
            ),
            (
                "invite_user_to_group",
                lambda: self.client.post(
                    self._url_pozvania(konverzacia.id),
                    {"user_id": self.cudzi.id},
                    format="json",
                ),
            ),
            (
                "remove_group_member",
                lambda: self.client.delete(
                    self._url_clena(konverzacia.id, self.clen.id)
                ),
            ),
            (
                "leave_group",
                lambda: self.client.post(
                    self._url_opustenia(konverzacia.id), {}, format="json"
                ),
            ),
            (
                "respond_to_group_invitation",
                lambda: self.client.post(
                    self._url_odpovede(pozvanka.id, "accept"), {}, format="json"
                ),
            ),
        ]

        for sluzba, akcia in pripady:
            with self.subTest(sluzba=sluzba):
                with patch(
                    f"messaging.api.group_views.{sluzba}",
                    side_effect=RuntimeError("interná chyba"),
                ):
                    with self.assertLogs(self.LOGGER, level=logging.ERROR) as zaznamy:
                        odpoved = akcia()

                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(odpoved.json(), TELO_VSEOBECNE)
                self.assertEqual(len(zaznamy.records), 1)
