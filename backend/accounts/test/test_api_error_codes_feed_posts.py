"""Chybové kódy Nástenky: vytvorenie a úprava príspevku, označenia (nález 385, 5. oblasť, časť 5B, R98).

Každá chyba pri vytváraní a úprave príspevku, pri odobratí poslednej fotky a pri označeniach nesie popri slovenskom
texte (`error`) stabilný kód `error_code`, podľa ktorého frontend zobrazí preklad v jazyku rozhrania. Číslo v texte
(najviac 500 znakov, najviac 10 označených) ide aj ako `error_params`. Starší kód `code` (`caption_required`,
`unexpected_shared_source` a ďalšie) ostáva vedľa nového kódu. Text, ktorý server berie z modelu, sa porovnáva so
slovenským katalógom prekladov. Prístup a zdieľanie sú v `test_api_error_codes_feed.py`.
"""

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import FeedPost, FeedPostImage, FeedPostTag, UserBlock
from accounts.test.test_api_error_codes_feed import (
    TEXT_PRAZDNY_PRISPEVOK,
    ZakladNastenky,
    pouzivatel,
    text_z_katalogu,
)


class VytvoreniePrispevkuKodyTests(ZakladNastenky, APITestCase):
    """Overenie vstupu pri vytvorení príspevku: typ, text, zdroje zdieľania, označenia a dĺžka."""

    def _vytvor(self, telo):
        """POST nového príspevku s telom `telo` ako prihlásený divák."""
        return self.client.post(self.adresa_zoznamu, telo, format="json")

    def _pocet_novych(self):
        """Počet príspevkov okrem toho z prípravy (nič sa nesmie uložiť)."""
        return FeedPost.objects.exclude(pk=self.prispevok.pk).count()

    def test_neplatny_typ_prispevku(self):
        """Typ chýba, je prázdny alebo neznámy: 400 `feed_invalid_post_type` so starším `invalid_post_type`."""
        for telo in ({}, {"post_type": ""}, {"post_type": "nieco"}):
            with self.subTest(telo=telo):
                self._over(
                    self._vytvor({"caption": "Text", **telo}),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_invalid_post_type",
                    "Neplatný typ príspevku.",
                    stary_kod="invalid_post_type",
                )
        self.assertEqual(self._pocet_novych(), 0)

    def test_volny_prispevok_bez_textu_a_fotky(self):
        """Prázdny alebo medzerový text bez zámeru poslať fotku: 400 `feed_caption_required`; so zámerom prejde."""
        for telo in (
            {},
            {"caption": ""},
            {"caption": "   "},
            {"caption": None},
            {"will_attach_photo": False},
            {"will_attach_photo": "0"},
        ):
            with self.subTest(telo=telo):
                self._over(
                    self._vytvor({"post_type": "free_post", **telo}),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_caption_required",
                    TEXT_PRAZDNY_PRISPEVOK,
                    stary_kod="caption_required",
                )
        self.assertEqual(self._pocet_novych(), 0)

        so_zamerom = self._vytvor({"post_type": "free_post", "will_attach_photo": True})
        self.assertEqual(so_zamerom.status_code, status.HTTP_201_CREATED)

    def test_zdielanie_viac_zdrojov_naraz(self):
        """Ponuka aj položka portfólia v jednej požiadavke: 400 `feed_multiple_shared_sources`, starší `unexpected_shared_source`."""
        ponuka = self._ponuka(self.autor)
        polozka = self._polozka_portfolia(self.autor)

        self._over(
            self._vytvor(
                {
                    "post_type": "shared_offer",
                    "shared_offer_id": ponuka.id,
                    "shared_portfolio_item_id": polozka.id,
                }
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_multiple_shared_sources",
            "Zdieľať možno len jeden zdroj naraz.",
            stary_kod="unexpected_shared_source",
        )
        self.assertEqual(self._pocet_novych(), 0)

    def test_volny_prispevok_nemoze_zdielat_obsah(self):
        """Voľný príspevok so zdrojom zdieľania: 400 `feed_free_post_cannot_share`, starší `unexpected_shared_source`."""
        ponuka = self._ponuka(self.autor)

        self._over(
            self._vytvor(
                {
                    "post_type": "free_post",
                    "caption": "Text",
                    "shared_offer_id": ponuka.id,
                }
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_free_post_cannot_share",
            "Voľný príspevok nemôže zdieľať obsah.",
            stary_kod="unexpected_shared_source",
        )
        self.assertEqual(self._pocet_novych(), 0)

    def test_zdielanie_bez_zdroja_nema_v_texte_nazov_parametra(self):
        """Typ zdieľania bez platného ID (chýba, `true`, nula, text, záporné): 400 `feed_shared_source_required` bez názvu poľa."""
        pole_podla_typu = {
            "shared_offer": "shared_offer_id",
            "shared_portfolio_item": "shared_portfolio_item_id",
            "shared_feed_post": "shared_feed_post_id",
        }
        for typ, pole in pole_podla_typu.items():
            for hodnota in ("chyba", True, 0, "abc", -5):
                telo = {"post_type": typ}
                if hodnota != "chyba":
                    telo[pole] = hodnota
                with self.subTest(typ=typ, hodnota=hodnota):
                    odpoved = self._vytvor(telo)
                    self._over(
                        odpoved,
                        status.HTTP_400_BAD_REQUEST,
                        "feed_shared_source_required",
                        "Chýba zdieľaný obsah.",
                        stary_kod="shared_source_required",
                    )
                    self.assertNotIn("_id", odpoved.data["error"])
        self.assertEqual(self._pocet_novych(), 0)

    def test_text_nad_limit_nesie_najviac_znakov(self):
        """Text o 501 znakoch: 400 `feed_post_text_too_long` s `{"max": 500}` a textom ako v katalógu; 500 znakov prejde."""
        self._over(
            self._vytvor({"post_type": "free_post", "caption": "x" * 501}),
            status.HTTP_400_BAD_REQUEST,
            "feed_post_text_too_long",
            text_z_katalogu("feed_post_text_too_long", max=500),
            stary_kod="max_length",
            parametre={"max": 500},
        )
        self.assertEqual(self._pocet_novych(), 0)

        hranica = self._vytvor({"post_type": "free_post", "caption": "x" * 500})
        self.assertEqual(hranica.status_code, status.HTTP_201_CREATED)

    def test_zoznam_oznacenych_nie_je_zoznam(self):
        """Označení ako text, číslo alebo objekt: 400 `feed_invalid_tagged_user_ids` bez názvu poľa v texte."""
        for oznacenia in ("5", 5, {"id": 5}):
            with self.subTest(oznacenia=oznacenia):
                self._over(
                    self._vytvor(
                        {
                            "post_type": "free_post",
                            "caption": "Text",
                            "tagged_user_ids": oznacenia,
                        }
                    ),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_invalid_tagged_user_ids",
                    "Zoznam označených používateľov nie je platný.",
                    stary_kod="invalid_tagged_user_ids",
                )
        self.assertEqual(self._pocet_novych(), 0)

    def test_prazdne_oznacenia_su_v_poriadku(self):
        """Prázdny zoznam aj `null` nie sú chyba: príspevok vznikne bez označení."""
        for oznacenia in ([], None):
            with self.subTest(oznacenia=oznacenia):
                odpoved = self._vytvor(
                    {
                        "post_type": "free_post",
                        "caption": "Text",
                        "tagged_user_ids": oznacenia,
                    }
                )
                self.assertEqual(odpoved.status_code, status.HTTP_201_CREATED)

    def test_oznacenie_blokovaneho_pouzivatela_v_oboch_smeroch(self):
        """Označenie používateľa, s ktorým je blokovanie (v ktoromkoľvek smere): 400 `feed_tag_blocked`; príspevok vznikne len bez neho."""
        for divak_blokuje in (True, False):
            with self.subTest(divak_blokuje=divak_blokuje):
                oznaceny = pouzivatel(f"nastenka-oznaceny-{divak_blokuje}")
                UserBlock.objects.create(
                    blocker=self.divak if divak_blokuje else oznaceny,
                    blocked_user=oznaceny if divak_blokuje else self.divak,
                )
                self._over(
                    self._vytvor(
                        {
                            "post_type": "free_post",
                            "caption": "Text",
                            "tagged_user_ids": [oznaceny.id],
                        }
                    ),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_tag_blocked",
                    text_z_katalogu("feed_tag_blocked"),
                    stary_kod="feed_tag_blocked",
                )
        self.assertEqual(self._pocet_novych(), 0)
        self.assertEqual(FeedPostTag.objects.count(), 0)

    def test_limit_oznaceni_nesie_najviac(self):
        """Jedenásť označených: 400 `feed_tag_limit_reached` s `{"max": 10}`, nič sa neuloží; desať prejde."""
        oznaceni = [pouzivatel(f"nastenka-limit-{cislo}") for cislo in range(11)]

        self._over(
            self._vytvor(
                {
                    "post_type": "free_post",
                    "caption": "Text",
                    "tagged_user_ids": [osoba.id for osoba in oznaceni],
                }
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_tag_limit_reached",
            text_z_katalogu("feed_tag_limit_reached", max=10),
            stary_kod="feed_tag_limit_reached",
            parametre={"max": 10},
        )
        self.assertEqual(self._pocet_novych(), 0)
        self.assertEqual(FeedPostTag.objects.count(), 0)

        hranica = self._vytvor(
            {
                "post_type": "free_post",
                "caption": "Text",
                "tagged_user_ids": [osoba.id for osoba in oznaceni[:10]],
            }
        )
        self.assertEqual(hranica.status_code, status.HTTP_201_CREATED)
        self.assertEqual(FeedPostTag.objects.count(), 10)


class UpravaPrispevkuAOznaceniaKodyTests(ZakladNastenky, APITestCase):
    """Úprava textu a fotiek vlastného príspevku a odstránenie vlastného označenia."""

    def setUp(self):
        """Prihlásený je autor príspevku."""
        super().setUp()
        self.client.force_authenticate(user=self.autor)

    def _fotka(self, post=None):
        """Schválená fotka príspevku (predvolene `self.prispevok`)."""
        return FeedPostImage.objects.create(
            post=post or self.prispevok,
            order=0,
            status=FeedPostImage.Status.APPROVED,
            approved_key="media/feed/chyby/large.webp",
        )

    def test_uprava_na_prazdny_text_bez_fotky(self):
        """Prázdny alebo medzerový text bez fotky: 400 `feed_caption_required`, text ostane; s fotkou prejde."""
        for text in ("", "   "):
            with self.subTest(text=text):
                self._over(
                    self.client.patch(
                        self.adresa_prispevku, {"caption": text}, format="json"
                    ),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_caption_required",
                    TEXT_PRAZDNY_PRISPEVOK,
                    stary_kod="caption_required",
                )
        self.prispevok.refresh_from_db()
        self.assertEqual(self.prispevok.caption, "Pôvodný text")

        self._fotka()
        s_fotkou = self.client.patch(
            self.adresa_prispevku, {"caption": ""}, format="json"
        )
        self.assertEqual(s_fotkou.status_code, status.HTTP_200_OK)

    def test_uprava_nad_limit_nesie_najviac_znakov(self):
        """Text o 501 znakoch: 400 `feed_post_text_too_long` s `{"max": 500}`, text ostane; 500 znakov prejde."""
        self._over(
            self.client.patch(
                self.adresa_prispevku, {"caption": "x" * 501}, format="json"
            ),
            status.HTTP_400_BAD_REQUEST,
            "feed_post_text_too_long",
            text_z_katalogu("feed_post_text_too_long", max=500),
            stary_kod="max_length",
            parametre={"max": 500},
        )
        self.prispevok.refresh_from_db()
        self.assertEqual(self.prispevok.caption, "Pôvodný text")

        hranica = self.client.patch(
            self.adresa_prispevku, {"caption": "x" * 500}, format="json"
        )
        self.assertEqual(hranica.status_code, status.HTTP_200_OK)

    def test_posledna_fotka_prispevku_bez_textu_sa_neda_odobrat(self):
        """Odobratie poslednej fotky príspevku bez textu: 400 `feed_cannot_remove_last_content`; s textom prejde."""
        self.prispevok.caption = ""
        self.prispevok.save(update_fields=["caption"])
        fotka = self._fotka()
        adresa = reverse(
            "accounts:feed_post_image_delete", args=[self.prispevok.id, fotka.id]
        )

        self._over(
            self.client.delete(adresa),
            status.HTTP_400_BAD_REQUEST,
            "feed_cannot_remove_last_content",
            "Príspevok nesmie ostať bez textu aj bez fotky.",
            stary_kod="cannot_remove_last_content",
        )
        self.assertTrue(FeedPostImage.objects.filter(pk=fotka.pk).exists())

        self.prispevok.caption = "Text"
        self.prispevok.save(update_fields=["caption"])
        self.assertEqual(
            self.client.delete(adresa).status_code, status.HTTP_204_NO_CONTENT
        )

    def test_odstranenie_oznacenia_ktore_neexistuje(self):
        """Autor, ktorý nie je označený (cudzie označenie sa tu zmazať nedá): 404 `feed_tag_not_found`; označený ho zmaže (204) a druhýkrát 404."""
        adresa = reverse("accounts:feed_post_self_tag", args=[self.prispevok.id])
        FeedPostTag.objects.create(post=self.prispevok, tagged_user=self.divak)

        self._over(
            self.client.delete(adresa),
            status.HTTP_404_NOT_FOUND,
            "feed_tag_not_found",
            "Označenie nebolo nájdené.",
        )
        self.assertEqual(FeedPostTag.objects.count(), 1)

        self.client.force_authenticate(user=self.divak)
        self.assertEqual(
            self.client.delete(adresa).status_code, status.HTTP_204_NO_CONTENT
        )
        self._over(
            self.client.delete(adresa),
            status.HTTP_404_NOT_FOUND,
            "feed_tag_not_found",
            "Označenie nebolo nájdené.",
        )
