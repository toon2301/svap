"""Chyby modelov Nástenky namapované na kódy (nález 385, 5. oblasť, časť 5B, R98).

Model komentára a príspevku vyhodí `ValidationError` s textom a starším kódom. Pohľady ju posielajú cez
`accounts/feed_api_errors.py`: tri chyby, ktoré API vie vyvolať (limit textu, chýbajúci rodič odpovede, odpoveď na
odpoveď), dostanú `error_code` a ich text sa porovnáva so slovenským katalógom prekladov. Ostatné chyby, ktoré vyvolá len
priamy zápis do modelu (komentár ako vlastný rodič, nesprávny príspevok rodiča), ostávajú také, aké boli: text a starší
`code` bez `error_code`.
"""

from django.core.exceptions import ValidationError
from django.test import TestCase
from rest_framework import status

from accounts.feed_api_errors import (
    comment_validation_error_response,
    post_validation_error_response,
)
from accounts.models import FeedPost, FeedPostComment
from accounts.test.test_api_error_codes_feed import (
    OverenieChyby,
    pouzivatel,
    text_z_katalogu,
)


class NamapovanieChyboModeluTests(OverenieChyby, TestCase):
    """Chyby modelov (`ValidationError`) sa mapujú podľa staršieho kódu; ostatné ostávajú, aké boli."""

    def setUp(self):
        """Autor a príspevok, pod ktorým model komentára overuje pravidlá."""
        super().setUp()
        self.autor = pouzivatel("mapovanie-autor")
        self.prispevok = FeedPost.objects.create(
            author=self.autor, post_type=FeedPost.PostType.FREE_POST, caption="Text"
        )

    def _komentar(self, **polia):
        """Nový komentár autora pod príspevkom; uloží ho model, ktorý môže vyhodiť `ValidationError`."""
        return FeedPostComment.objects.create(
            post=self.prispevok, author=self.autor, **polia
        )

    def _chyba_modelu(self, **polia):
        """`ValidationError`, ktorú vyhodí uloženie komentára s `polia`."""
        with self.assertRaises(ValidationError) as kontext:
            self._komentar(**polia)
        return kontext.exception

    def test_texty_modelu_zodpovedaju_katalogu_prekladov(self):
        """Limit textu, chýbajúci rodič a odpoveď na odpoveď: text z modelu je slovo od slova v slovenskom katalógu."""
        rodic = self._komentar(text="Rodič")
        odpoved = self._komentar(text="Odpoveď", parent_comment=rodic)

        self._over(
            comment_validation_error_response(self._chyba_modelu(text="x" * 501)),
            status.HTTP_400_BAD_REQUEST,
            "feed_comment_text_too_long",
            text_z_katalogu("feed_comment_text_too_long", max=500),
            stary_kod="max_length",
            parametre={"max": 500},
        )
        self._over(
            comment_validation_error_response(
                self._chyba_modelu(text="Odpoveď", parent_comment_id=999999)
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_reply_parent_missing",
            text_z_katalogu("feed_reply_parent_missing"),
            stary_kod="reply_parent_missing",
        )
        self._over(
            comment_validation_error_response(
                self._chyba_modelu(text="Ďalšia", parent_comment=odpoved)
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_reply_depth_exceeded",
            text_z_katalogu("feed_reply_depth_exceeded"),
            stary_kod="reply_depth_exceeded",
        )

    def test_chyby_ktore_api_nevie_vyvolat_ostavaju_bez_kodu(self):
        """Chyby, ktoré vyvolá len priamy zápis do modelu: text a starší `code` ako doteraz, bez `error_code`."""
        rodic = self._komentar(text="Rodič")
        odpoved = self._komentar(text="Odpoveď", parent_comment=rodic)
        iny_prispevok = FeedPost.objects.create(
            author=self.autor, post_type=FeedPost.PostType.FREE_POST, caption="Iný"
        )
        cudzi_rodic = FeedPostComment.objects.create(
            post=iny_prispevok, author=self.autor, text="Cudzí rodič"
        )

        odpoved.parent_comment_id = odpoved.pk
        with self.assertRaises(ValidationError) as seba:
            odpoved.save()
        odpoved.parent_comment_id = rodic.pk
        rodic.parent_comment = cudzi_rodic
        with self.assertRaises(ValidationError) as vnorene:
            rodic.save()
        with self.assertRaises(ValidationError) as ine_prispevky:
            self._komentar(text="Iná", parent_comment=cudzi_rodic)

        for chyba, stary_kod in (
            (seba.exception, "reply_self_reference"),
            (vnorene.exception, "reply_would_nest_existing"),
            (ine_prispevky.exception, "reply_post_mismatch"),
        ):
            with self.subTest(stary_kod=stary_kod):
                odpoved_chyby = comment_validation_error_response(chyba)
                self.assertEqual(odpoved_chyby.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(
                    dict(odpoved_chyby.data),
                    {"error": " ".join(chyba.messages), "code": stary_kod},
                )

    def test_neznamy_kod_chyby_prispevku_ostava_bez_prekladu(self):
        """Neznámy alebo chýbajúci kód chyby príspevku: text a starší `code` ako doteraz, bez `error_code`."""
        for kod in ("nieco_ine", None):
            with self.subTest(kod=kod):
                odpoved = post_validation_error_response(
                    ValidationError("Iný text.", code=kod), kod
                )
                self.assertEqual(odpoved.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(
                    dict(odpoved.data), {"error": "Iný text.", "code": kod}
                )
