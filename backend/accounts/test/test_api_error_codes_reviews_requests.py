"""Chybové kódy v odpovediach recenzií a žiadostí (nález 385, 1. oblasť, rozhodnutie R96).

Každá chyba z recenzií a žiadostí nesie popri nezmenenom texte `error` aj stabilný kód
`error_code` (pri chybách polí `error_codes`), podľa ktorého frontend zobrazí preklad
v jazyku rozhrania. Text sa nemení, výnimkou sú štyri hlášky s internými názvami, ktoré
majiteľ schválil upraviť aj v slovenčine.
"""

from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import SimpleTestCase
from django.urls import reverse
from rest_framework import serializers, status
from rest_framework.test import APITestCase

from accounts import api_errors
from accounts.models import OfferedSkill, Review, SkillRequest, SkillRequestStatus
from accounts.review_serializers import ReviewSerializer

User = get_user_model()

NEEXISTUJUCE_ID = 999999


class PomocnikyChybovychOdpovediTests(SimpleTestCase):
    """Pomocníci z `accounts/api_errors.py` skladajú jednotný tvar odpovede."""

    def test_odpoved_s_textom_nesie_kod_vedla_textu(self):
        """`error` ostáva a `error_code` pribudne."""
        response = api_errors.error_response(
            "Text.", "kod_chyby", status.HTTP_404_NOT_FOUND
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data, {"error": "Text.", "error_code": "kod_chyby"})

    def test_chyba_jedneho_pola_ma_zoznam_textu_a_zoznam_kodov(self):
        """Pole ostáva zoznamom textov a kódy sú v `error_codes` pod rovnakým poľom."""
        response = api_errors.field_error_response(
            "offer_id", "Karta neexistuje.", "kod_karty", status.HTTP_400_BAD_REQUEST
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.data,
            {
                "offer_id": ["Karta neexistuje."],
                "error_codes": {"offer_id": ["kod_karty"]},
            },
        )

    def test_chyby_serializera_ostavaju_rovnake_a_pribudnu_kody(self):
        """Vlastný kód z `ValidationError(code=…)` aj predvolený kód DRF sa zachovajú."""

        class Maly(serializers.Serializer):
            meno = serializers.CharField()
            vek = serializers.IntegerField()

            def validate_vek(self, value):
                raise serializers.ValidationError("Zlý vek.", code="vek_zly")

        serializer = Maly(data={"vek": 3})
        self.assertFalse(serializer.is_valid())
        response = api_errors.serializer_errors_response(serializer.errors, 400)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["vek"], ["Zlý vek."])
        self.assertEqual(
            response.data["error_codes"], {"meno": ["required"], "vek": ["vek_zly"]}
        )

    def test_vnorene_chyby_dostanu_rovnaku_strukturu_kodov(self):
        """Chyba položky zoznamu má kód pod rovnakým kľúčom ako text."""

        class SoZoznamom(serializers.Serializer):
            slova = serializers.ListField(child=serializers.CharField(max_length=1))

        serializer = SoZoznamom(data={"slova": ["ab"]})
        self.assertFalse(serializer.is_valid())
        response = api_errors.serializer_errors_response(serializer.errors, 400)
        self.assertEqual(response.data["error_codes"], {"slova": {0: ["max_length"]}})

    def test_chyby_ktore_nie_su_slovnik_sa_nemenia(self):
        """Zoznam chýb (nie slovník) sa vráti bez `error_codes`."""
        response = api_errors.serializer_errors_response(["Chyba."], 400)
        self.assertEqual(response.data, ["Chyba."])


class RecenzieSerializerKodyTests(SimpleTestCase):
    """Chyby serializéra recenzií, ktoré sa cez API nedajú vyvolať, sa overia priamo."""

    def _kody(self, volanie):
        """Zavolá validátor, ktorý musí zlyhať, a vráti text a kód chyby."""
        with self.assertRaises(serializers.ValidationError) as ctx:
            volanie()
        return str(ctx.exception.detail[0]), ctx.exception.get_codes()[0]

    def test_text_recenzie_nad_300_znakov_ma_vlastny_kod(self):
        """Cez API zasiahne skôr pravidlo DRF z modelu; validátor ostáva poistkou."""
        text, kod = self._kody(lambda: ReviewSerializer().validate_text("x" * 301))
        self.assertEqual(text, "Text recenzie môže mať maximálne 300 znakov.")
        self.assertEqual(kod, "review_text_too_long")

    def test_plusy_a_minusy_ktore_nie_su_zoznam_maju_kod_aj_na_urovni_objektu(self):
        """Poistka v `validate()` nesie rovnaké kódy ako validátory polí."""
        with self.assertRaises(serializers.ValidationError) as ctx:
            ReviewSerializer().validate({"pros": "nie je zoznam", "cons": []})
        self.assertEqual(ctx.exception.get_codes(), {"pros": "review_pros_not_list"})
        self.assertEqual(str(ctx.exception.detail["pros"]), "Plusy musia byť zoznam.")
        with self.assertRaises(serializers.ValidationError) as ctx:
            ReviewSerializer().validate({"pros": [], "cons": "nie je zoznam"})
        self.assertEqual(ctx.exception.get_codes(), {"cons": "review_cons_not_list"})
        self.assertEqual(str(ctx.exception.detail["cons"]), "Minusy musia byť zoznam.")


class ZakladPouzivatelovTestov(APITestCase):
    """Spoločná príprava: používatelia a pomocné funkcie na ponuky, žiadosti a recenzie."""

    def setUp(self):
        """Vyčistí cache, aby obmedzenie počtu požiadaviek nezasiahlo testy."""
        cache.clear()
        self.offer_counter = 0

    def _user(self, username):
        """Vytvorí verejného používateľa."""
        return User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password=None,
            is_public=True,
        )

    def _offer(self, owner, **overrides):
        """Vytvorí ponuku (predvolene typ Ponúkam); podkategória je pre každú iná (pravidlo jedinečnosti)."""
        self.offer_counter += 1
        return OfferedSkill.objects.create(
            **{
                "user": owner,
                "category": "Hudba",
                "subcategory": f"Gitara {self.offer_counter}",
                "description": "Individuálne hodiny",
                "detailed_description": "",
                "is_seeking": False,
                **overrides,
            }
        )

    def _skill_request(self, requester, recipient, request_status, offer=None):
        """Vytvorí žiadosť v danom stave (každá dostane vlastnú ponuku, ak nie je zadaná)."""
        return SkillRequest.objects.create(
            requester=requester,
            recipient=recipient,
            offer=offer or self._offer(recipient),
            status=request_status,
        )

    def assert_error(self, response, status_code, text, code):
        """Odpoveď má daný stav a presne `{"error": text, "error_code": code}`."""
        self.assertEqual(response.status_code, status_code, response.data)
        self.assertEqual(response.data, {"error": text, "error_code": code})

    def assert_field_errors(self, response, field, texts, codes):
        """Chyba poľa: pôvodný zoznam textov a kódy v rovnakom poradí v `error_codes`."""
        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST, response.data
        )
        self.assertEqual(response.data[field], texts)
        self.assertEqual(response.data["error_codes"][field], codes)


class RecenzieKodyChybTests(ZakladPouzivatelovTestov):
    """Recenzie: ponuka, vytvorenie, úprava, nahlásenie a odpoveď vlastníka."""

    def setUp(self):
        """Ponuka s dokončenou výmenou a jednou recenziou."""
        super().setUp()
        self.owner = self._user("vlastnik")
        self.reviewer = self._user("recenzent")
        self.second = self._user("druhy_recenzent")
        self.stranger = self._user("cudzi")
        self.offer = self._offer(self.owner)
        for requester in (self.reviewer, self.second):
            self._skill_request(
                requester, self.owner, SkillRequestStatus.COMPLETED, offer=self.offer
            )
        self.review = Review.objects.create(
            reviewer=self.reviewer,
            offer=self.offer,
            reviewed_user=self.owner,
            rating=Decimal("4.0"),
            text="Dobré hodiny",
        )

    def _post_review(self, user, offer, **payload):
        """Pošle novú recenziu ako `user`; neuvedené polia majú platné hodnoty."""
        self.client.force_authenticate(user=user)
        body = {
            "rating": "4.5",
            "text": "Super",
            "pros": ["Rýchlo"],
            "cons": [],
            **payload,
        }
        return self.client.post(
            reverse("accounts:reviews_list", args=[offer.id]), body, format="json"
        )

    def _review_url(self, name, review_id=None):
        """Adresa recenzie (`review_detail`, `review_like`, `review_report`, `review_respond`)."""
        return reverse(f"accounts:{name}", args=[review_id or self.review.id])

    def test_ponuka_neexistuje_alebo_je_skryta(self):
        """Neexistujúca aj skrytá ponuka dá rovnakú chybu a kód."""
        hidden = self._offer(self.owner, is_hidden=True)
        self.client.force_authenticate(user=self.stranger)
        for offer_id in (NEEXISTUJUCE_ID, hidden.id):
            with self.subTest(offer_id=offer_id):
                response = self.client.get(
                    reverse("accounts:reviews_list", args=[offer_id])
                )
                self.assert_error(
                    response, 404, "Ponuka nebola nájdená", "review_offer_not_found"
                )

    def test_vlastnu_ponuku_nemozno_recenzovat(self):
        """Vlastník dostane 403 s kódom `review_own_offer`."""
        response = self._post_review(self.owner, self.offer)
        self.assert_error(
            response, 403, "Nemôžeš recenzovať vlastnú ponuku.", "review_own_offer"
        )

    def test_recenzia_pred_dokoncenim_vymeny_je_zakazana(self):
        """Bez dokončenej alebo predčasne ukončenej výmeny je 403 `review_not_allowed_yet`."""
        response = self._post_review(self.stranger, self.offer)
        self.assert_error(
            response,
            403,
            "Recenziu môžeš pridať až po dokončení alebo predčasnom ukončení výmeny.",
            "review_not_allowed_yet",
        )

    def test_druha_recenzia_tej_istej_ponuky_je_zakazana(self):
        """Opakovaná recenzia dá 400 `review_already_exists`."""
        response = self._post_review(self.reviewer, self.offer)
        self.assert_error(
            response, 400, "Už si recenzoval túto ponuku.", "review_already_exists"
        )

    def test_chyby_poli_pri_vytvoreni_recenzie_nesu_kody(self):
        """Každé pravidlo polí dá pôvodný text a vlastný kód v `error_codes`."""
        pripady = [
            (
                {"rating": "5.5"},
                "rating",
                "Hodnotenie musí byť medzi 0.0 a 5.0.",
                "review_rating_range",
            ),
            (
                {"rating": "3.3"},
                "rating",
                "Hodnotenie musí byť v krokoch 0.5 (napr. 3.5, 4.0).",
                "review_rating_step",
            ),
            (
                {"pros": "nie je zoznam"},
                "pros",
                "Plusy musia byť zoznam.",
                "review_pros_not_list",
            ),
            (
                {"pros": ["a"] * 11},
                "pros",
                "Môžeš pridať maximálne 10 plusov.",
                "review_pros_too_many",
            ),
            ({"pros": [5]}, "pros", "Plus #1 musí byť text.", "review_pro_not_text"),
            (
                {"pros": ["x" * 121]},
                "pros",
                "Plus #1 môže mať maximálne 120 znakov.",
                "review_pro_too_long",
            ),
            (
                {"cons": "nie je zoznam"},
                "cons",
                "Minusy musia byť zoznam.",
                "review_cons_not_list",
            ),
            (
                {"cons": ["a"] * 11},
                "cons",
                "Môžeš pridať maximálne 10 minusov.",
                "review_cons_too_many",
            ),
            ({"cons": [5]}, "cons", "Mínus #1 musí byť text.", "review_con_not_text"),
            (
                {"cons": ["x" * 121]},
                "cons",
                "Mínus #1 môže mať maximálne 120 znakov.",
                "review_con_too_long",
            ),
        ]
        for payload, field, text, code in pripady:
            with self.subTest(code=code):
                response = self._post_review(self.second, self.offer, **payload)
                self.assert_field_errors(response, field, [text], [code])

    def test_chyba_bez_vlastneho_kodu_nesie_predvoleny_kod_drf(self):
        """Text nad 300 znakov zachytí pravidlo DRF z modelu; jeho kód frontend nepreloží."""
        response = self._post_review(self.second, self.offer, text="x" * 301)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["error_codes"], {"text": ["max_length"]})

    def test_uprava_recenzie_vrati_kody_poli(self):
        """Aj úprava vlastnej recenzie vráti `error_codes`."""
        self.client.force_authenticate(user=self.reviewer)
        response = self.client.patch(
            self._review_url("review_detail"), {"rating": "5.5"}, format="json"
        )
        self.assert_field_errors(
            response,
            "rating",
            ["Hodnotenie musí byť medzi 0.0 a 5.0."],
            ["review_rating_range"],
        )

    def test_cudziu_recenziu_nemozno_upravit_ani_zmazat(self):
        """Úprava aj zmazanie cudzej recenzie dajú 403 `review_edit_forbidden`."""
        self.client.force_authenticate(user=self.stranger)
        for volanie in (self.client.patch, self.client.delete):
            with self.subTest(volanie=volanie.__name__):
                response = volanie(self._review_url("review_detail"))
                self.assert_error(
                    response,
                    403,
                    "Nemáš oprávnenie upravovať túto recenziu.",
                    "review_edit_forbidden",
                )

    def test_recenzia_neexistuje_v_detaile_likeu_nahlaseni_aj_odpovedi(self):
        """Všetky štyri koncové body dajú rovnakú chybu a kód pre neexistujúcu recenziu."""
        self.client.force_authenticate(user=self.owner)
        for nazov in (
            "review_detail",
            "review_like",
            "review_report",
            "review_respond",
        ):
            with self.subTest(endpoint=nazov):
                url = self._review_url(nazov, NEEXISTUJUCE_ID)
                response = (
                    self.client.get(url)
                    if nazov == "review_detail"
                    else self.client.post(url, {}, format="json")
                )
                self.assert_error(
                    response, 404, "Recenzia nebola nájdená", "review_not_found"
                )

    def test_recenzia_skrytej_ponuky_je_pre_cudzieho_nenajdena(self):
        """Ponuka skrytá pred čitateľom skryje aj recenziu (detail aj like)."""
        self.offer.is_hidden = True
        self.offer.save(update_fields=["is_hidden"])
        self.client.force_authenticate(user=self.stranger)
        for volanie, nazov in (
            (self.client.get, "review_detail"),
            (self.client.post, "review_like"),
        ):
            with self.subTest(endpoint=nazov):
                response = volanie(self._review_url(nazov))
                self.assert_error(
                    response, 404, "Recenzia nebola nájdená", "review_not_found"
                )

    def _nahlas(self, user, **payload):
        """Nahlási testovaciu recenziu ako `user`."""
        self.client.force_authenticate(user=user)
        return self.client.post(
            self._review_url("review_report"), payload, format="json"
        )

    def test_nahlasenie_vlastnej_recenzie_je_zakazane(self):
        """Autor recenzie ju nemôže nahlásiť: 403 `review_report_own`."""
        response = self._nahlas(self.reviewer, reason="spam")
        self.assert_error(
            response, 403, "Nemôžeš nahlásiť vlastnú recenziu.", "review_report_own"
        )

    def test_recenziu_nemozno_nahlasit_dvakrat(self):
        """Druhé nahlásenie tou istou osobou dá 400 `review_report_duplicate`."""
        self.assertEqual(self._nahlas(self.stranger, reason="spam").status_code, 201)
        response = self._nahlas(self.stranger, reason="spam")
        self.assert_error(
            response, 400, "Túto recenziu si už nahlásil.", "review_report_duplicate"
        )

    def test_nahlasenie_bez_dovodu_ma_zrozumitelny_text_a_kod(self):
        """Chýbajúci aj prázdny dôvod: nový text bez interného názvu poľa (R96)."""
        for payload in ({}, {"reason": "   "}):
            with self.subTest(payload=payload):
                response = self._nahlas(self.stranger, **payload)
                self.assert_error(
                    response,
                    400,
                    "Dôvod je povinný a nesmie byť prázdny.",
                    "review_report_reason_required",
                )

    def test_nahlasenie_s_prilis_dlhym_dovodom_a_popisom(self):
        """Dôvod nad 100 a popis nad 2000 znakov majú vlastné kódy."""
        response = self._nahlas(self.stranger, reason="x" * 101)
        self.assert_error(
            response,
            400,
            "Dôvod môže mať maximálne 100 znakov.",
            "review_report_reason_too_long",
        )
        response = self._nahlas(self.stranger, reason="spam", description="x" * 2001)
        self.assert_error(
            response,
            400,
            "Popis môže mať maximálne 2000 znakov.",
            "review_report_description_too_long",
        )

    def test_dovod_ine_bez_popisu_ma_stary_kod_code(self):
        """Spoločná odpoveď pre nahlasovanie sa nemení: nesie `code`, nie `error_code`."""
        response = self._nahlas(self.stranger, reason="other")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "description_required")
        self.assertNotIn("error_code", response.data)

    def test_odpoved_na_cudziu_recenziu_je_zakazana(self):
        """Odpovedať môže len hodnotený používateľ: inak 403 `review_reply_forbidden`."""
        self.client.force_authenticate(user=self.stranger)
        response = self.client.post(
            self._review_url("review_respond"),
            {"owner_response": "Ďakujem"},
            format="json",
        )
        self.assert_error(
            response,
            403,
            "Nemáš oprávnenie odpovedať na túto recenziu.",
            "review_reply_forbidden",
        )

    def test_odpoved_vlastnika_bez_textu_ma_zrozumitelny_text_a_kod(self):
        """Chýbajúca aj prázdna odpoveď: nový text bez interného názvu poľa (R96)."""
        self.client.force_authenticate(user=self.owner)
        for payload in ({}, {"owner_response": "  "}):
            with self.subTest(payload=payload):
                response = self.client.post(
                    self._review_url("review_respond"), payload, format="json"
                )
                self.assert_error(
                    response,
                    400,
                    "Odpoveď je povinná a nesmie byť prázdna.",
                    "review_reply_required",
                )

    def test_odpoved_vlastnika_nad_700_znakov_ma_vlastny_kod(self):
        """Odpoveď dlhšia než 700 znakov dá 400 `review_reply_too_long`."""
        self.client.force_authenticate(user=self.owner)
        response = self.client.post(
            self._review_url("review_respond"),
            {"owner_response": "x" * 701},
            format="json",
        )
        self.assert_error(
            response,
            400,
            "Odpoveď môže mať maximálne 700 znakov.",
            "review_reply_too_long",
        )


class ZiadostiKodyChybTests(ZakladPouzivatelovTestov):
    """Žiadosti: vytvorenie, zmena stavu, označenie a potvrdenie dokončenia, ukončenie."""

    def setUp(self):
        """Žiadateľ, poskytovateľ a cudzí používateľ."""
        super().setUp()
        self.requester = self._user("ziadatel")
        self.recipient = self._user("poskytovatel")
        self.stranger = self._user("cudzi")

    def _detail(self, user, request_id, action):
        """Zmení stav žiadosti (PATCH s akciou) ako `user`."""
        self.client.force_authenticate(user=user)
        return self.client.patch(
            reverse("accounts:skill_request_detail", args=[request_id]),
            {"action": action},
            format="json",
        )

    def _post(self, user, name, request_id, payload=None):
        """Zavolá POST koncový bod žiadosti (`skill_request_request_completion` a podobne)."""
        self.client.force_authenticate(user=user)
        return self.client.post(
            reverse(f"accounts:{name}", args=[request_id]), payload or {}, format="json"
        )

    def _create(self, offer, **payload):
        """Vytvorí žiadosť o kartu ako žiadateľ."""
        self.client.force_authenticate(user=self.requester)
        return self.client.post(
            reverse("accounts:skill_requests"),
            {"offer_id": offer.id, **payload},
            format="json",
        )

    def test_neplatna_akcia(self):
        """Neznáma akcia dá 400 `request_invalid_action`."""
        pending = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.PENDING
        )
        response = self._detail(self.requester, pending.id, "zahodit")
        self.assert_error(response, 400, "Neplatná akcia.", "request_invalid_action")

    def test_neexistujuca_ziadost_vo_vsetkych_koncovych_bodoch(self):
        """Detail, označenie aj potvrdenie dokončenia i ukončenie dajú 404 `request_not_found`."""
        pripady = [
            lambda: self._detail(self.requester, NEEXISTUJUCE_ID, "cancel"),
            lambda: self._post(
                self.recipient, "skill_request_request_completion", NEEXISTUJUCE_ID
            ),
            lambda: self._post(
                self.requester, "skill_request_confirm_completion", NEEXISTUJUCE_ID
            ),
            lambda: self._post(
                self.requester,
                "skill_request_terminate",
                NEEXISTUJUCE_ID,
                {"reason": "no_time"},
            ),
        ]
        for volanie in pripady:
            response = volanie()
            self.assert_error(response, 404, "Žiadosť neexistuje.", "request_not_found")

    def test_cudzi_pouzivatel_nema_pristup_k_ziadosti(self):
        """Zmena aj ukončenie cudzej žiadosti dajú 403 `request_no_access`."""
        active = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.ACCEPTED
        )
        pripady = [
            self._detail(self.stranger, active.id, "cancel"),
            self._post(
                self.stranger,
                "skill_request_terminate",
                active.id,
                {"reason": "no_time"},
            ),
        ]
        for response in pripady:
            self.assert_error(response, 403, "Nemáš prístup.", "request_no_access")

    def test_nespravna_strana_nema_opravnenie_na_akciu(self):
        """Strana, ktorej akcia nepatrí, dostane 403 `request_forbidden`."""
        pending = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.PENDING
        )
        accepted = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.ACCEPTED
        )
        requested = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.COMPLETION_REQUESTED
        )
        pripady = [
            self._detail(self.requester, pending.id, "accept"),
            self._detail(self.recipient, pending.id, "cancel"),
            self._post(self.requester, "skill_request_request_completion", accepted.id),
            self._post(
                self.recipient, "skill_request_confirm_completion", requested.id
            ),
        ]
        for response in pripady:
            self.assert_error(response, 403, "Nemáš oprávnenie.", "request_forbidden")

    def test_skryt_mozno_len_zrusenu_alebo_zamietnutu_ziadost(self):
        """Skrytie čakajúcej žiadosti dá 400 `request_hide_not_allowed`."""
        pending = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.PENDING
        )
        response = self._detail(self.requester, pending.id, "hide")
        self.assert_error(
            response,
            400,
            "Žiadosť môžeš skryť len ak je zrušená alebo zamietnutá.",
            "request_hide_not_allowed",
        )

    def test_prijatie_alebo_zamietnutie_ziadosti_ktora_nie_je_cakajuca(self):
        """Podľa stavu žiadosti dostane poskytovateľ štyri rôzne chyby s vlastnými kódmi."""
        pripady = [
            (
                SkillRequestStatus.CANCELLED,
                "Žiadosť bola zrušená používateľom.",
                "request_cancelled_by_user",
            ),
            (
                SkillRequestStatus.REJECTED,
                "Žiadosť už bola zamietnutá.",
                "request_already_rejected",
            ),
            (
                SkillRequestStatus.ACCEPTED,
                "Žiadosť už bola prijatá.",
                "request_already_accepted",
            ),
            (
                SkillRequestStatus.COMPLETED,
                "Žiadosť už nie je čakajúca.",
                "request_not_pending",
            ),
        ]
        for request_status, text, code in pripady:
            with self.subTest(code=code):
                obj = self._skill_request(
                    self.requester, self.recipient, request_status
                )
                response = self._detail(self.recipient, obj.id, "accept")
                self.assert_error(response, 400, text, code)

    def test_zrusenie_ziadosti_ktora_nie_je_cakajuca(self):
        """Zrušenie už zrušenej a prijatej žiadosti má vlastné kódy."""
        zrusena = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.CANCELLED
        )
        prijata = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.ACCEPTED
        )
        self.assert_error(
            self._detail(self.requester, zrusena.id, "cancel"),
            400,
            "Žiadosť už bola zrušená.",
            "request_already_cancelled",
        )
        self.assert_error(
            self._detail(self.requester, prijata.id, "cancel"),
            400,
            "Zrušiť môžeš len čakajúcu žiadosť.",
            "request_cancel_only_pending",
        )

    def test_oznacit_dokoncenie_mozno_len_pri_prijatej_ziadosti(self):
        """Nový, zrozumiteľný text bez interného názvu stavu (R96)."""
        pending = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.PENDING
        )
        response = self._post(
            self.recipient, "skill_request_request_completion", pending.id
        )
        self.assert_error(
            response,
            400,
            "Ako dokončenú môžeš označiť len prijatú žiadosť.",
            "request_must_be_accepted",
        )

    def test_potvrdit_dokoncenie_mozno_az_po_oznaceni_druhou_stranou(self):
        """Nový, zrozumiteľný text bez interného názvu stavu (R96)."""
        accepted = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.ACCEPTED
        )
        response = self._post(
            self.requester, "skill_request_confirm_completion", accepted.id
        )
        self.assert_error(
            response,
            400,
            "Dokončenie môžeš potvrdiť, až keď druhá strana označí výmenu ako dokončenú.",
            "request_must_be_completion_requested",
        )

    def test_ukoncit_mozno_len_aktivnu_vymenu(self):
        """Ukončenie čakajúcej žiadosti dá 400 `request_terminate_only_active`."""
        pending = self._skill_request(
            self.requester, self.recipient, SkillRequestStatus.PENDING
        )
        response = self._post(
            self.requester, "skill_request_terminate", pending.id, {"reason": "no_time"}
        )
        self.assert_error(
            response,
            400,
            "Ukončiť môžeš iba aktívnu výmenu.",
            "request_terminate_only_active",
        )

    def test_vytvorenie_ziadosti_o_neexistujucu_alebo_vlastnu_kartu(self):
        """Chyba poľa `offer_id` nesie kód aj pri neexistujúcej, aj pri vlastnej karte."""
        response = self._create(OfferedSkill(id=NEEXISTUJUCE_ID))
        self.assert_field_errors(
            response, "offer_id", ["Karta neexistuje."], ["request_offer_not_found"]
        )
        own = self._offer(self.requester)
        response = self._create(own)
        self.assert_field_errors(
            response,
            "offer_id",
            ["Nemôžeš požiadať o vlastnú kartu."],
            ["request_own_offer"],
        )

    def test_pomoc_potrebuje_opis_a_ten_ma_najviac_200_znakov(self):
        """Pri karte typu Hľadám je opis povinný a obmedzený; chyby majú kódy."""
        seeking = self._offer(self.recipient, is_seeking=True)
        response = self._create(seeking)
        self.assert_field_errors(
            response,
            "proposal_description",
            ["Opis pomoci je povinný."],
            ["request_description_required"],
        )
        response = self._create(seeking, proposal_description="x" * 201)
        self.assert_field_errors(
            response,
            "proposal_description",
            ["Opis môže mať maximálne 200 znakov."],
            ["request_description_too_long"],
        )

    def test_navrhovana_karta_musi_existovat_a_byt_typu_ponukam(self):
        """Neexistujúca a nesprávneho typu navrhovaná karta majú vlastné kódy."""
        seeking = self._offer(self.recipient, is_seeking=True)
        response = self._create(
            seeking, proposal_description="Pomôžem", proposed_offer_id=NEEXISTUJUCE_ID
        )
        self.assert_field_errors(
            response,
            "proposed_offer_id",
            ["Vybraná karta neexistuje."],
            ["request_proposed_offer_not_found"],
        )
        wrong_type = self._offer(self.requester, is_seeking=True)
        response = self._create(
            seeking, proposal_description="Pomôžem", proposed_offer_id=wrong_type.id
        )
        self.assert_field_errors(
            response,
            "proposed_offer_id",
            ["Vyber kartu typu Ponúkam."],
            ["request_proposed_offer_type"],
        )

    def test_zaporna_cena_a_prax_bez_jednotky(self):
        """Záporná cena a hodnota praxe bez jednotky majú vlastné kódy."""
        seeking = self._offer(self.recipient, is_seeking=True)
        response = self._create(
            seeking, proposal_description="Pomôžem", proposal_price_from="-5"
        )
        self.assert_field_errors(
            response,
            "proposal_price_from",
            ["Cena musí byť nezáporná."],
            ["request_price_negative"],
        )
        response = self._create(
            seeking, proposal_description="Pomôžem", proposal_experience_value=3
        )
        self.assert_field_errors(
            response,
            "proposal_experience_unit",
            ["Jednotka praxe je povinná."],
            ["request_experience_unit_required"],
        )

    def test_karta_zmizla_medzi_kontrolou_a_zamknutim(self):
        """Súbeh: karta zmizne po validácii, odpoveď nesie kód pre pole `offer_id`."""
        offer = self._offer(self.recipient)

        def zmaz_kartu(**kwargs):
            OfferedSkill.objects.filter(id=offer.id).delete()

        with patch(
            "accounts.views.skill_requests.lock_user_pair_for_update",
            side_effect=zmaz_kartu,
        ):
            response = self._create(offer)
        self.assert_field_errors(
            response, "offer_id", ["Karta neexistuje."], ["request_offer_not_found"]
        )

    def test_karta_sa_stala_nedostupnou_medzi_kontrolou_a_zamknutim(self):
        """Súbeh: karta je po zamknutí skrytá pre žiadateľa, odpoveď nesie ten istý kód."""
        offer = self._offer(self.recipient)
        with patch(
            "accounts.views.skill_requests.offer_hidden_from_user", return_value=True
        ):
            response = self._create(offer)
        self.assert_field_errors(
            response, "offer_id", ["Karta neexistuje."], ["request_offer_not_found"]
        )

    def test_navrhovana_karta_zmizla_medzi_kontrolou_a_zamknutim(self):
        """Súbeh: navrhovaná karta zmizne po validácii, chyba nesie kód pre `proposed_offer_id`."""
        seeking = self._offer(self.recipient, is_seeking=True)
        proposed = self._offer(self.requester)

        def zmaz_navrhovanu(**kwargs):
            OfferedSkill.objects.filter(id=proposed.id).delete()

        with patch(
            "accounts.views.skill_requests.lock_user_pair_for_update",
            side_effect=zmaz_navrhovanu,
        ):
            response = self._create(
                seeking, proposal_description="Pomôžem", proposed_offer_id=proposed.id
            )
        self.assert_field_errors(
            response,
            "proposed_offer_id",
            ["Vybraná karta neexistuje."],
            ["request_proposed_offer_not_found"],
        )

    def test_validny_serializer_bez_karty_vrati_chybu_s_kodom(self):
        """Poistka vo view: serializér prešiel, ale nenašiel kartu, odpoveď nesie `error_code`."""

        class BezKarty:
            """Náhrada serializéra, ktorý prešiel validáciou, no nenastavil kartu."""

            def __init__(self, *args, **kwargs):
                self.context = {}

            def is_valid(self):
                return True

        with patch(
            "accounts.views.skill_requests.SkillRequestCreateSerializer", BezKarty
        ):
            response = self._create(self._offer(self.recipient))
        self.assert_error(response, 400, "Karta neexistuje.", "request_offer_not_found")
