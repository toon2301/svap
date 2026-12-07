"""Chybové kódy komentárov a odpovedí na Nástenke (nález 385, 5. oblasť, časť 5B, R98).

Každá chyba pri vytvorení, úprave a zmazaní komentára, pri odpovedi na komentár a pri načítaní ďalších odpovedí nesie
popri slovenskom texte (`error`) stabilný kód `error_code`, podľa ktorého frontend zobrazí preklad v jazyku rozhrania.
Starší kód `code` (`text_required`, `reply_depth_exceeded` a ďalšie) ostáva vedľa nového kódu. Číslo v texte (najviac
500 znakov) ide aj ako `error_params`. Text, ktorý server berie z modelu (limit znakov, odpoveď na neexistujúci
komentár), sa porovnáva so slovenským katalógom prekladov. Prístup a zdieľanie sú v `test_api_error_codes_feed.py`.
"""

from unittest.mock import patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import FeedPost, FeedPostComment, UserBlock
from accounts.test.test_api_error_codes_feed import (
    ZakladNastenky,
    pouzivatel,
    text_z_katalogu,
)

TEXT_KOMENTAR_PRAZDNY = "Komentár nesmie byť prázdny."
TEXT_KOMENTAR_NENAJDENY = "Komentár nebol nájdený."


class VytvorenieKomentaraKodyTests(ZakladNastenky, APITestCase):
    """Vytvorenie komentára a odpovede: text, rodič odpovede a blokovanie."""

    def _komentuj(self, telo):
        """POST komentára s telom `telo` ako prihlásený divák."""
        return self.client.post(self.adresa_komentarov, telo, format="json")

    def _pocet_komentarov(self):
        """Počet komentárov pod príspevkom z prípravy."""
        return FeedPostComment.objects.filter(post=self.prispevok).count()

    def _komentar_autora(self, text="Komentár autora"):
        """Vrcholový komentár autora príspevku, na ktorý sa dá odpovedať."""
        return FeedPostComment.objects.create(
            post=self.prispevok, author=self.autor, text=text
        )

    def test_prazdny_text_komentara(self):
        """Text chýba, je prázdny, medzerový alebo `null`: 400 `feed_comment_text_required` so starším `text_required`."""
        for telo in ({}, {"text": ""}, {"text": "   "}, {"text": None}):
            with self.subTest(telo=telo):
                self._over(
                    self._komentuj(telo),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_comment_text_required",
                    TEXT_KOMENTAR_PRAZDNY,
                    stary_kod="text_required",
                )
        self.assertEqual(self._pocet_komentarov(), 0)

        self.assertEqual(
            self._komentuj({"text": "Komentár"}).status_code,
            status.HTTP_201_CREATED,
        )

    def test_text_komentara_nad_limit_nesie_najviac_znakov(self):
        """Text o 501 znakoch: 400 `feed_comment_text_too_long` s `{"max": 500}` a textom ako v katalógu; 500 znakov prejde."""
        self._over(
            self._komentuj({"text": "x" * 501}),
            status.HTTP_400_BAD_REQUEST,
            "feed_comment_text_too_long",
            text_z_katalogu("feed_comment_text_too_long", max=500),
            stary_kod="max_length",
            parametre={"max": 500},
        )
        self.assertEqual(self._pocet_komentarov(), 0)

        hranica = self._komentuj({"text": "x" * 500})
        self.assertEqual(hranica.status_code, status.HTTP_201_CREATED)

    def test_neplatny_odkaz_na_rodica_odpovede(self):
        """Rodič ako text, desatinné číslo alebo zoznam: 400 `feed_reply_parent_invalid`; prázdny rodič je obyčajný komentár."""
        for rodic in ("abc", "1.5", [1], {"id": 1}):
            with self.subTest(rodic=rodic):
                self._over(
                    self._komentuj({"text": "Odpoveď", "parent_comment_id": rodic}),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_reply_parent_invalid",
                    "Neplatný komentár na odpoveď.",
                    stary_kod="reply_parent_invalid",
                )
        self.assertEqual(self._pocet_komentarov(), 0)

        for rodic in (None, ""):
            with self.subTest(rodic=rodic):
                obycajny = self._komentuj(
                    {"text": "Komentár", "parent_comment_id": rodic}
                )
                self.assertEqual(obycajny.status_code, status.HTTP_201_CREATED)

    def test_rodic_odpovede_neexistuje_alebo_je_pod_inym_prispevkom(self):
        """Neexistujúci rodič aj rodič z iného príspevku: 404 `feed_reply_parent_missing`, text ako v katalógu."""
        iny_prispevok = FeedPost.objects.create(
            author=self.autor, post_type=FeedPost.PostType.FREE_POST, caption="Iný"
        )
        cudzi_rodic = FeedPostComment.objects.create(
            post=iny_prispevok, author=self.autor, text="Pod iným príspevkom"
        )

        for rodic_id in (999999, cudzi_rodic.id):
            with self.subTest(rodic_id=rodic_id):
                self._over(
                    self._komentuj({"text": "Odpoveď", "parent_comment_id": rodic_id}),
                    status.HTTP_404_NOT_FOUND,
                    "feed_reply_parent_missing",
                    text_z_katalogu("feed_reply_parent_missing"),
                    stary_kod="reply_parent_missing",
                )
        self.assertEqual(self._pocet_komentarov(), 0)

    def test_odpoved_na_odpoved(self):
        """Odpoveď na odpoveď: 400 `feed_reply_depth_exceeded`, text ako v katalógu, starší `reply_depth_exceeded`."""
        odpoved = FeedPostComment.objects.create(
            post=self.prispevok,
            author=self.autor,
            text="Odpoveď",
            parent_comment=self._komentar_autora(),
        )

        self._over(
            self._komentuj({"text": "Ďalšia", "parent_comment_id": odpoved.id}),
            status.HTTP_400_BAD_REQUEST,
            "feed_reply_depth_exceeded",
            text_z_katalogu("feed_reply_depth_exceeded"),
            stary_kod="reply_depth_exceeded",
        )
        self.assertEqual(self._pocet_komentarov(), 2)

    def test_odpoved_na_komentar_pouzivatela_ktory_blokuje_divaka(self):
        """Odpoveď pod komentárom autora, ktorý blokuje diváka: 404 `feed_comment_not_found`; odpoveď sa neuloží."""
        tretia = pouzivatel("nastenka-tretia")
        cudzi_prispevok = FeedPost.objects.create(
            author=tretia, post_type=FeedPost.PostType.FREE_POST, caption="Tretia"
        )
        komentar = FeedPostComment.objects.create(
            post=cudzi_prispevok, author=self.autor, text="Komentár blokujúceho"
        )
        UserBlock.objects.create(blocker=self.autor, blocked_user=self.divak)

        self._over(
            self.client.post(
                reverse("accounts:feed_post_comments", args=[cudzi_prispevok.id]),
                {"text": "Odpoveď", "parent_comment_id": komentar.id},
                format="json",
            ),
            status.HTTP_404_NOT_FOUND,
            "feed_comment_not_found",
            TEXT_KOMENTAR_NENAJDENY,
        )
        self.assertFalse(
            FeedPostComment.objects.filter(parent_comment__isnull=False).exists()
        )

    def test_rodic_zmizne_medzi_kontrolou_a_ulozenim(self):
        """Rodič sa zmaže po kontrole pohľadu a pred uložením: 400 `feed_reply_parent_missing` z modelu, text ako v katalógu."""
        rodic = self._komentar_autora()

        def zmaz_rodica(**_):
            FeedPostComment.objects.filter(pk=rodic.pk).delete()

        with patch(
            "accounts.views.feed_comments.lock_users_and_ensure_interaction_allowed",
            side_effect=zmaz_rodica,
        ):
            odpoved = self._komentuj({"text": "Odpoveď", "parent_comment_id": rodic.id})

        self._over(
            odpoved,
            status.HTTP_400_BAD_REQUEST,
            "feed_reply_parent_missing",
            text_z_katalogu("feed_reply_parent_missing"),
            stary_kod="reply_parent_missing",
        )
        # Zmazanie rodiča beží v transakcii pohľadu, takže sa s ňou vráti späť; ostáva len to, že odpoveď nevznikla.
        self.assertFalse(
            FeedPostComment.objects.filter(parent_comment__isnull=False).exists()
        )

    def test_uspesny_komentar_a_odpoved_bez_chyby(self):
        """Kontrola, že chybové vetvy nezachytia platný vstup: komentár aj odpoveď prejdú (201) bez kódu chyby."""
        komentar = self._komentuj({"text": "Komentár"})
        odpoved = self._komentuj(
            {"text": "Odpoveď", "parent_comment_id": komentar.data["id"]}
        )

        for response in (komentar, odpoved):
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)
            self.assertNotIn("error", response.data)
            self.assertNotIn("error_code", response.data)


class UpravaAZmazanieKomentaraKodyTests(ZakladNastenky, APITestCase):
    """Úprava a zmazanie komentára: oprávnenie, neexistujúci komentár a text."""

    def setUp(self):
        """Komentár používateľa `komentujuci`; prihlásený je divák, ktorý ho nenapísal."""
        super().setUp()
        self.komentujuci = pouzivatel("nastenka-komentujuci")
        self.komentar = FeedPostComment.objects.create(
            post=self.prispevok, author=self.komentujuci, text="Pôvodný komentár"
        )
        self.adresa_komentara = reverse(
            "accounts:feed_post_comment_detail",
            args=[self.prispevok.id, self.komentar.id],
        )

    def test_cudzi_komentar_nemozno_upravit_ani_autorovi_prispevku(self):
        """Úprava cudzieho komentára (divák aj autor príspevku): 403 `feed_comment_edit_forbidden`, text ostane."""
        for pouzivatel_upravy in (self.divak, self.autor):
            self.client.force_authenticate(user=pouzivatel_upravy)
            with self.subTest(pouzivatel=pouzivatel_upravy.username):
                self._over(
                    self.client.patch(
                        self.adresa_komentara, {"text": "Cudzí text"}, format="json"
                    ),
                    status.HTTP_403_FORBIDDEN,
                    "feed_comment_edit_forbidden",
                    "Na úpravu komentára nemáš oprávnenie.",
                )
        self.komentar.refresh_from_db()
        self.assertEqual(self.komentar.text, "Pôvodný komentár")

    def test_cudzi_komentar_smie_zmazat_len_autor_prispevku(self):
        """Zmazanie komentára cudzím divákom: 403 `feed_comment_delete_forbidden`; autor príspevku ho zmaže (204)."""
        self._over(
            self.client.delete(self.adresa_komentara),
            status.HTTP_403_FORBIDDEN,
            "feed_comment_delete_forbidden",
            "Na zmazanie komentára nemáš oprávnenie.",
        )
        self.assertTrue(FeedPostComment.objects.filter(pk=self.komentar.pk).exists())

        self.client.force_authenticate(user=self.autor)
        self.assertEqual(
            self.client.delete(self.adresa_komentara).status_code,
            status.HTTP_204_NO_CONTENT,
        )

    def test_neexistujuci_komentar_vrati_feed_comment_not_found(self):
        """Neexistujúci komentár aj komentár z iného príspevku: úprava aj zmazanie vrátia 404 `feed_comment_not_found`."""
        iny_prispevok = FeedPost.objects.create(
            author=self.autor, post_type=FeedPost.PostType.FREE_POST, caption="Iný"
        )
        cudzi = FeedPostComment.objects.create(
            post=iny_prispevok, author=self.komentujuci, text="Pod iným príspevkom"
        )
        self.client.force_authenticate(user=self.komentujuci)

        for komentar_id in (999999, cudzi.id):
            adresa = reverse(
                "accounts:feed_post_comment_detail",
                args=[self.prispevok.id, komentar_id],
            )
            for metoda, telo in (("patch", {"text": "Nový text"}), ("delete", None)):
                with self.subTest(komentar_id=komentar_id, metoda=metoda):
                    self._over(
                        self._zavolaj(metoda, adresa, telo),
                        status.HTTP_404_NOT_FOUND,
                        "feed_comment_not_found",
                        TEXT_KOMENTAR_NENAJDENY,
                    )

    def test_uprava_komentara_na_prazdny_text(self):
        """Prázdny, medzerový alebo chýbajúci text: 400 `feed_comment_text_required`, text ostane; nový text prejde."""
        self.client.force_authenticate(user=self.komentujuci)

        for telo in ({}, {"text": ""}, {"text": "   "}):
            with self.subTest(telo=telo):
                self._over(
                    self.client.patch(self.adresa_komentara, telo, format="json"),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_comment_text_required",
                    TEXT_KOMENTAR_PRAZDNY,
                    stary_kod="text_required",
                )
        self.komentar.refresh_from_db()
        self.assertEqual(self.komentar.text, "Pôvodný komentár")

        nova = self.client.patch(
            self.adresa_komentara, {"text": "Nový komentár"}, format="json"
        )
        self.assertEqual(nova.status_code, status.HTTP_200_OK)

    def test_uprava_komentara_nad_limit_nesie_najviac_znakov(self):
        """Text o 501 znakoch: 400 `feed_comment_text_too_long` s `{"max": 500}`, text ostane; 500 znakov prejde."""
        self.client.force_authenticate(user=self.komentujuci)

        self._over(
            self.client.patch(
                self.adresa_komentara, {"text": "x" * 501}, format="json"
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_comment_text_too_long",
            text_z_katalogu("feed_comment_text_too_long", max=500),
            stary_kod="max_length",
            parametre={"max": 500},
        )
        self.komentar.refresh_from_db()
        self.assertEqual(self.komentar.text, "Pôvodný komentár")

        hranica = self.client.patch(
            self.adresa_komentara, {"text": "x" * 500}, format="json"
        )
        self.assertEqual(hranica.status_code, status.HTTP_200_OK)


class OdpovedeAKotvaKodyTests(ZakladNastenky, APITestCase):
    """Načítanie ďalších odpovedí: kotva `after` a komentár, ktorý nemá odpovede."""

    def setUp(self):
        """Vrcholový komentár s jednou odpoveďou a adresa jeho odpovedí."""
        super().setUp()
        self.komentar = FeedPostComment.objects.create(
            post=self.prispevok, author=self.autor, text="Komentár"
        )
        self.odpoved = FeedPostComment.objects.create(
            post=self.prispevok,
            author=self.autor,
            text="Odpoveď",
            parent_comment=self.komentar,
        )
        self.adresa_odpovedi = reverse(
            "accounts:feed_post_comment_replies",
            args=[self.prispevok.id, self.komentar.id],
        )

    def test_neplatna_kotva(self):
        """Kotva ako text alebo desatinné číslo: 400 `feed_reply_anchor_invalid`, text bez slova „kotva“."""
        for kotva in ("abc", "1.5", "0x10"):
            with self.subTest(kotva=kotva):
                self._over(
                    self.client.get(self.adresa_odpovedi, {"after": kotva}),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_reply_anchor_invalid",
                    "Neplatný odkaz na ďalšie odpovede.",
                    stary_kod="reply_anchor_invalid",
                )

    def test_neexistujuca_kotva(self):
        """Kotva, ktorá neexistuje, je vrcholový komentár alebo je odpoveďou inde: 404 `feed_reply_anchor_missing`."""
        iny_komentar = FeedPostComment.objects.create(
            post=self.prispevok, author=self.autor, text="Iný komentár"
        )
        cudzia_odpoved = FeedPostComment.objects.create(
            post=self.prispevok,
            author=self.autor,
            text="Cudzia odpoveď",
            parent_comment=iny_komentar,
        )

        for kotva in (999999, self.komentar.id, cudzia_odpoved.id):
            with self.subTest(kotva=kotva):
                self._over(
                    self.client.get(self.adresa_odpovedi, {"after": kotva}),
                    status.HTTP_404_NOT_FOUND,
                    "feed_reply_anchor_missing",
                    "Odkaz na ďalšie odpovede nebol nájdený.",
                    stary_kod="reply_anchor_missing",
                )

    def test_platna_kotva_a_bez_kotvy_prejdu_bez_chyby(self):
        """Kontrola, že chybové vetvy nezachytia platný vstup: platná kotva aj žiadna kotva vrátia 200 bez kódu chyby."""
        for parametre in ({}, {"after": self.odpoved.id}):
            with self.subTest(parametre=parametre):
                odpoved = self.client.get(self.adresa_odpovedi, parametre)
                self.assertEqual(odpoved.status_code, status.HTTP_200_OK)
                self.assertNotIn("error_code", odpoved.data)

    def test_odpovede_komentara_ktory_nie_je_vrcholovy_alebo_neexistuje(self):
        """Odpovede odpovede aj neexistujúceho komentára: 404 `feed_comment_not_found`."""
        for komentar_id in (self.odpoved.id, 999999):
            with self.subTest(komentar_id=komentar_id):
                self._over(
                    self.client.get(
                        reverse(
                            "accounts:feed_post_comment_replies",
                            args=[self.prispevok.id, komentar_id],
                        )
                    ),
                    status.HTTP_404_NOT_FOUND,
                    "feed_comment_not_found",
                    TEXT_KOMENTAR_NENAJDENY,
                )
