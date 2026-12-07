"""Chybové kódy Nástenky: prístup k príspevkom a zdieľanie (nález 385, 5. oblasť, časť 5B, R98).

Prihlásenie, existencia príspevku, oprávnenie a zdieľanie nesú popri slovenskom texte (`error`) stabilný kód
`error_code`, podľa ktorého frontend zobrazí preklad v jazyku rozhrania. Texty majú diakritiku a neobsahujú interné názvy
parametrov (`shared_offer_id`). Starší kód `code`, ktorý odpoveď nesie už dnes (`shared_source_missing`), ostáva vedľa
nového kódu; odpoveď, ktorá ho nemala, ho nedostáva. Úspešné odpovede ostávajú bez chyby.

Zdieľanie zdroja, ktorý zdieľajúci nesmie vidieť, vracia vždy jednu a tú istú odpoveď (aj s kódmi), aby sa z rozdielu
nedalo zistiť, ktoré ID existujú; test porovnáva celé telo odpovede. Vytvorenie a úprava príspevku sú v
`test_api_error_codes_feed_posts.py`, komentáre v `test_api_error_codes_feed_comments.py` a chyby modelov v
`test_api_error_codes_feed_model_errors.py`. Táto časť obsahuje aj pomocné triedy, ktoré tie súbory používajú.
"""

import json
from pathlib import Path

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import FeedPost, FeedPostComment, OfferedSkill, UserBlock
from portfolio.models import PortfolioItem

User = get_user_model()

# Slovenský katalóg prekladov. Texty, ktoré server berie z modelov (limit znakov, označenia, odpoveď na neexistujúci
# komentár), sa porovnávajú s ním, takže zmena textu na serveri bez zmeny prekladu test zlomí.
KATALOG_SK = Path(__file__).resolve().parents[3] / "frontend" / "messages" / "sk.json"

TEXT_PRIHLASENIE = "Prihlásenie je povinné."
TEXT_PRISPEVOK_NENAJDENY = "Príspevok nebol nájdený."
TEXT_ZDROJ_NEDOSTUPNY = "Zdieľaný obsah nie je dostupný."
TEXT_PRAZDNY_PRISPEVOK = "Voľný príspevok musí mať text alebo fotku."


def pouzivatel(meno, *, verejny=True):
    """Používateľ s heslom `StrongPass123`; `verejny=False` je neverejný profil."""
    return User.objects.create_user(
        username=meno,
        email=f"{meno}@example.com",
        password="StrongPass123",
        is_public=verejny,
    )


def text_z_katalogu(kod, **parametre):
    """Slovenský text kódu z `frontend/messages/sk.json` s dosadenými `{parametrami}`."""
    text = json.loads(KATALOG_SK.read_text(encoding="utf-8"))["apiErrors"][kod]
    for nazov, hodnota in parametre.items():
        text = text.replace("{" + nazov + "}", str(hodnota))
    return text


class OverenieChyby:
    """Spoločná kontrola chybovej odpovede a volania adries; používa ju aj test komentárov."""

    def _over(self, response, stav, kod, text, *, stary_kod=None, parametre=None):
        """Odpoveď má stav a presne telo `{error, error_code}` (+ `error_params` a starší `code`, ak sú očakávané)."""
        ocakavane = {"error": text, "error_code": kod}
        if parametre is not None:
            ocakavane["error_params"] = parametre
        if stary_kod is not None:
            ocakavane["code"] = stary_kod
        self.assertEqual(response.status_code, stav)
        self.assertEqual(dict(response.data), ocakavane)

    def _zavolaj(self, metoda, adresa, telo=None):
        """Zavolá `metoda` (get, post, patch, delete) na `adresa`; telo, ak je, ide ako JSON."""
        volanie = getattr(self.client, metoda)
        if telo is None:
            return volanie(adresa)
        return volanie(adresa, telo, format="json")


class ZakladNastenky(OverenieChyby):
    """Spoločná príprava: verejný autor s príspevkom a druhý verejný používateľ, ktorý je prihlásený."""

    def setUp(self):
        """Autor s voľným príspevkom „Pôvodný text“; prihlásený je divák, nie autor."""
        super().setUp()
        self.autor = pouzivatel("nastenka-autor")
        self.divak = pouzivatel("nastenka-divak")
        self.prispevok = FeedPost.objects.create(
            author=self.autor,
            post_type=FeedPost.PostType.FREE_POST,
            caption="Pôvodný text",
        )
        self.adresa_zoznamu = reverse("accounts:feed_posts")
        self.adresa_prispevku = reverse(
            "accounts:feed_post_detail", args=[self.prispevok.id]
        )
        self.adresa_komentarov = reverse(
            "accounts:feed_post_comments", args=[self.prispevok.id]
        )
        self.client.force_authenticate(user=self.divak)

    @staticmethod
    def _ponuka(vlastnik, **polia):
        """Ponuka vlastníka; `polia` ju upravia (napr. `is_hidden=True`)."""
        return OfferedSkill.objects.create(
            user=vlastnik,
            category="it-a-technologie",
            subcategory="Programovanie",
            **polia,
        )

    @staticmethod
    def _polozka_portfolia(vlastnik):
        """Položka portfólia vlastníka."""
        return PortfolioItem.objects.create(
            owner=vlastnik, title="Weby na mieru", category="it-a-technologie"
        )


class PristupKodyTests(ZakladNastenky, APITestCase):
    """Prihlásenie, existencia príspevku a oprávnenie: stavy 401, 404 a 403."""

    @staticmethod
    def _volania_na_prispevok(post_id):
        """Všetky adresy, ktoré hľadajú príspevok podľa ID: trojice (metóda, adresa, telo)."""
        detail = reverse("accounts:feed_post_detail", args=[post_id])
        komentare = reverse("accounts:feed_post_comments", args=[post_id])
        return (
            ("get", detail, None),
            ("patch", detail, {"caption": "Nový text"}),
            ("delete", detail, None),
            ("get", komentare, None),
            ("post", komentare, {"text": "Komentár"}),
            (
                "get",
                reverse("accounts:feed_post_comment_replies", args=[post_id, 1]),
                None,
            ),
            (
                "patch",
                reverse("accounts:feed_post_comment_detail", args=[post_id, 1]),
                {"text": "Nový text"},
            ),
            (
                "delete",
                reverse("accounts:feed_post_comment_detail", args=[post_id, 1]),
                None,
            ),
            ("delete", reverse("accounts:feed_post_self_tag", args=[post_id]), None),
        )

    def test_anonym_nemoze_zapisovat_a_dostane_kod_prihlasenia(self):
        """Anonym pri vytvorení, úprave, zmazaní príspevku aj pri komentári: 401 `feed_login_required`, nič sa nezmení."""
        self.client.force_authenticate(user=None)
        volania = (
            (
                "post",
                self.adresa_zoznamu,
                {"post_type": "free_post", "caption": "Text"},
            ),
            ("patch", self.adresa_prispevku, {"caption": "Nový text"}),
            ("delete", self.adresa_prispevku, None),
            ("post", self.adresa_komentarov, {"text": "Komentár"}),
        )

        for metoda, adresa, telo in volania:
            with self.subTest(metoda=metoda, adresa=adresa):
                self._over(
                    self._zavolaj(metoda, adresa, telo),
                    status.HTTP_401_UNAUTHORIZED,
                    "feed_login_required",
                    TEXT_PRIHLASENIE,
                )

        self.assertEqual(FeedPost.objects.count(), 1)
        self.prispevok.refresh_from_db()
        self.assertEqual(self.prispevok.caption, "Pôvodný text")
        self.assertEqual(FeedPostComment.objects.count(), 0)

    def test_neexistujuci_prispevok_vrati_feed_post_not_found_na_kazdej_adrese(self):
        """Neexistujúci príspevok: 404 `feed_post_not_found` pri čítaní, úprave, zmazaní, komentároch aj označení."""
        for metoda, adresa, telo in self._volania_na_prispevok(999999):
            with self.subTest(metoda=metoda, adresa=adresa):
                self._over(
                    self._zavolaj(metoda, adresa, telo),
                    status.HTTP_404_NOT_FOUND,
                    "feed_post_not_found",
                    TEXT_PRISPEVOK_NENAJDENY,
                )

    def test_neviditelny_prispevok_vyzera_ako_neexistujuci(self):
        """Príspevok súkromného, blokujúceho aj blokovaného autora: na každej adrese presne to isté telo ako pri neexistujúcom."""
        sukromny = pouzivatel("nastenka-sukromny", verejny=False)
        blokujuci = pouzivatel("nastenka-blokujuci")
        UserBlock.objects.create(blocker=blokujuci, blocked_user=self.divak)
        blokovany = pouzivatel("nastenka-blokovany")
        UserBlock.objects.create(blocker=self.divak, blocked_user=blokovany)

        for autor in (sukromny, blokujuci, blokovany):
            skryty = FeedPost.objects.create(
                author=autor,
                post_type=FeedPost.PostType.FREE_POST,
                caption="Skrytý text",
            )
            for metoda, adresa, telo in self._volania_na_prispevok(skryty.id):
                with self.subTest(autor=autor.username, metoda=metoda, adresa=adresa):
                    self._over(
                        self._zavolaj(metoda, adresa, telo),
                        status.HTTP_404_NOT_FOUND,
                        "feed_post_not_found",
                        TEXT_PRISPEVOK_NENAJDENY,
                    )

        skryty.refresh_from_db()
        self.assertEqual(skryty.caption, "Skrytý text")

    def test_cudzi_prispevok_nemozno_upravit_ani_zmazat(self):
        """Divák na cudzom príspevku: úprava 403 `feed_post_edit_forbidden`, zmazanie 403 `feed_post_delete_forbidden`."""
        self._over(
            self.client.patch(
                self.adresa_prispevku, {"caption": "Cudzí text"}, format="json"
            ),
            status.HTTP_403_FORBIDDEN,
            "feed_post_edit_forbidden",
            "Na úpravu príspevku nemáš oprávnenie.",
        )
        self._over(
            self.client.delete(self.adresa_prispevku),
            status.HTTP_403_FORBIDDEN,
            "feed_post_delete_forbidden",
            "Na zmazanie príspevku nemáš oprávnenie.",
        )

        self.prispevok.refresh_from_db()
        self.assertEqual(self.prispevok.caption, "Pôvodný text")
        self.assertIsNone(self.prispevok.edited_at)

    def test_autor_upravi_aj_zmaze_vlastny_prispevok_bez_chyby(self):
        """Kontrola, že 403 platí len pre cudzieho: autor upraví (200) aj zmaže (204) a odpovede nemajú kód chyby."""
        self.client.force_authenticate(user=self.autor)

        uprava = self.client.patch(
            self.adresa_prispevku, {"caption": "Nový text"}, format="json"
        )
        zmazanie = self.client.delete(self.adresa_prispevku)

        self.assertEqual(uprava.status_code, status.HTTP_200_OK)
        self.assertNotIn("error_code", uprava.data)
        self.assertEqual(zmazanie.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(FeedPost.objects.filter(pk=self.prispevok.pk).exists())


class ZdielanieNeviditelnehoZdrojaTests(ZakladNastenky, APITestCase):
    """Zdieľanie zdroja, ktorý zdieľajúci nesmie vidieť, neprezradí, prečo (ochrana pred zisťovaním cudzích ID)."""

    def _zdielaj(self, typ, pole, zdroj_id):
        """POST zdieľania zdroja `zdroj_id` (pole `pole`) typu `typ` ako prihlásený divák."""
        return self.client.post(
            self.adresa_zoznamu, {"post_type": typ, pole: zdroj_id}, format="json"
        )

    def test_viditelny_zdroj_sa_zdiela_bez_chyby(self):
        """Kontrola tvaru požiadaviek z ďalšieho testu: viditeľná ponuka, položka portfólia aj príspevok prejdú (201)."""
        ponuka = self._ponuka(self.autor)
        polozka = self._polozka_portfolia(self.autor)

        for typ, pole, zdroj_id in (
            ("shared_offer", "shared_offer_id", ponuka.id),
            ("shared_portfolio_item", "shared_portfolio_item_id", polozka.id),
            ("shared_feed_post", "shared_feed_post_id", self.prispevok.id),
        ):
            with self.subTest(typ=typ):
                odpoved = self._zdielaj(typ, pole, zdroj_id)
                self.assertEqual(odpoved.status_code, status.HTTP_201_CREATED)
                self.assertNotIn("error_code", odpoved.data)

    def test_neviditelny_alebo_neexistujuci_zdroj_vrati_jednu_odpoved(self):
        """Neexistujúci, skrytý, súkromný, neaktívny aj blokovaný zdroj: 400 `feed_shared_source_missing`, vždy rovnaké telo."""
        sukromny = pouzivatel("zdroj-sukromny", verejny=False)
        neaktivny = pouzivatel("zdroj-neaktivny")
        User.objects.filter(pk=neaktivny.pk).update(is_active=False)
        blokujuci = pouzivatel("zdroj-blokujuci")
        UserBlock.objects.create(blocker=blokujuci, blocked_user=self.divak)
        blokovany = pouzivatel("zdroj-blokovany")
        UserBlock.objects.create(blocker=self.divak, blocked_user=blokovany)

        def prispevok_od(autor):
            """Voľný príspevok autora, ktorý divák nesmie vidieť."""
            return FeedPost.objects.create(
                author=autor,
                post_type=FeedPost.PostType.FREE_POST,
                caption="Neviditeľný",
            )

        scenare = {
            "neexistujúca ponuka": ("shared_offer", 999999),
            "skrytá ponuka": ("shared_offer", self._ponuka(self.autor, is_hidden=True)),
            "ponuka súkromného vlastníka": (
                "shared_offer",
                self._ponuka(sukromny),
            ),
            "ponuka neaktívneho vlastníka": (
                "shared_offer",
                self._ponuka(neaktivny),
            ),
            "ponuka vlastníka, ktorý blokuje diváka": (
                "shared_offer",
                self._ponuka(blokujuci),
            ),
            "ponuka vlastníka, ktorého divák blokuje": (
                "shared_offer",
                self._ponuka(blokovany),
            ),
            "neexistujúca položka portfólia": ("shared_portfolio_item", 999999),
            "položka súkromného vlastníka": (
                "shared_portfolio_item",
                self._polozka_portfolia(sukromny),
            ),
            "položka vlastníka, ktorý blokuje diváka": (
                "shared_portfolio_item",
                self._polozka_portfolia(blokujuci),
            ),
            "neexistujúci príspevok": ("shared_feed_post", 999999),
            "príspevok súkromného autora": (
                "shared_feed_post",
                prispevok_od(sukromny),
            ),
            "príspevok autora, ktorý blokuje diváka": (
                "shared_feed_post",
                prispevok_od(blokujuci),
            ),
            "príspevok autora, ktorého divák blokuje": (
                "shared_feed_post",
                prispevok_od(blokovany),
            ),
        }
        pole_podla_typu = {
            "shared_offer": "shared_offer_id",
            "shared_portfolio_item": "shared_portfolio_item_id",
            "shared_feed_post": "shared_feed_post_id",
        }

        for popis, (typ, zdroj) in scenare.items():
            zdroj_id = zdroj if isinstance(zdroj, int) else zdroj.id
            with self.subTest(scenar=popis):
                self._over(
                    self._zdielaj(typ, pole_podla_typu[typ], zdroj_id),
                    status.HTTP_400_BAD_REQUEST,
                    "feed_shared_source_missing",
                    TEXT_ZDROJ_NEDOSTUPNY,
                    stary_kod="shared_source_missing",
                )

        self.assertFalse(
            FeedPost.objects.exclude(post_type=FeedPost.PostType.FREE_POST).exists()
        )

    def test_dovod_zdielania_z_modelu_sa_nikdy_neprezradi(self):
        """Texty dôvodov zo služby viditeľnosti („súkromný profil“, „blokovanie“) sa v odpovedi nikdy neobjavia."""
        sukromny = pouzivatel("zdroj-dovod-sukromny", verejny=False)

        odpoved = self._zdielaj(
            "shared_offer", "shared_offer_id", self._ponuka(sukromny).id
        )

        self.assertNotIn("súkromn", odpoved.data["error"])
        self.assertNotIn("blokovan", odpoved.data["error"])
        self.assertEqual(odpoved.data["error"], TEXT_ZDROJ_NEDOSTUPNY)
