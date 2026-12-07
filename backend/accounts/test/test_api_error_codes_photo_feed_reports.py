"""Chybové kódy pri nahlasovaní fotiek a príspevkov (nález 385, 5. oblasť, časť 5A, R98).

Každá chyba z nahlasovania fotky ponuky, avatara a príspevku na Nástenke nesie popri slovenskom texte (`error`) aj
stabilný kód `error_code`, podľa ktorého frontend zobrazí preklad v jazyku rozhrania. Texty majú diakritiku a neobsahujú
interný názov poľa „reason“. Staršie pole `code` pri chýbajúcom popise dôvodu „iné“ ostáva a nový kód sa k nemu nepridáva
(`description_required`, číta ho `reportErrors.ts`). Úspešné odpovede (201) ostávajú bez kódu, frontend ich nezobrazuje.
"""

from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import FeedPost, FeedPostReport, OfferedSkill, OfferedSkillImage, PhotoReport

User = get_user_model()

TEXT_DOVOD_POVINNY = "Dôvod je povinný a nesmie byť prázdny."
TEXT_DOVOD_DLHY = "Dôvod môže mať maximálne 100 znakov."
TEXT_POPIS_DLHY = "Popis môže mať maximálne 2000 znakov."
TEXT_FOTKA_DUPLICITA = "Túto fotku si už nahlásil."
TEXT_FOTKA_VLASTNA = "Nemôžeš nahlásiť vlastnú fotku."
TEXT_FOTKA_NENAJDENA = "Fotka nebola nájdená."
TEXT_PRISPEVOK_DUPLICITA = "Tento príspevok si už nahlásil."


def _pouzivatel(meno, *, verejny=True):
    """Používateľ s heslom `StrongPass123`; `verejny=False` je neverejný profil."""
    return User.objects.create_user(
        username=meno,
        email=f"{meno}@example.com",
        password="StrongPass123",
        is_public=verejny,
    )


class _OverenieOdpovede:
    """Spoločná kontrola odpovede: stav, `error_code` a presný text."""

    def _over(self, response, stav, kod, text):
        """Odpoveď má stav, kód a text; staršie pole `code` v nej nie je."""
        self.assertEqual(response.status_code, stav)
        self.assertEqual(response.data["error_code"], kod)
        self.assertEqual(response.data["error"], text)
        self.assertNotIn("code", response.data)

    def _odosli(self, **telo):
        """POST na adresu `self.url` s platným dôvodom, ktorý prepíšu polia v `telo`."""
        return self.client.post(self.url, {"reason": "spam", **telo}, format="json")


class _ValidaciaNahlasenia(_OverenieOdpovede):
    """Rovnaká validácia dôvodu a popisu na všetkých troch adresách (jedna funkcia `_validate_report_payload`)."""

    def test_chybajuci_alebo_prazdny_dovod_vrati_report_reason_required(self):
        """Dôvod chýba, je `null` alebo len medzery: 400 s kódom `report_reason_required` a nová správa sa neuloží."""
        for telo in ({}, {"reason": None}, {"reason": ""}, {"reason": "   "}):
            with self.subTest(telo=telo):
                self._over(
                    self.client.post(self.url, telo, format="json"),
                    status.HTTP_400_BAD_REQUEST,
                    "report_reason_required",
                    TEXT_DOVOD_POVINNY,
                )
        self.assertEqual(self.pocet_hlaseni(), 0)

    def test_dovod_nad_sto_znakov_vrati_report_reason_too_long(self):
        """Dôvod o 101 znakoch sa odmietne, dôvod o presne 100 znakoch prejde (hranica)."""
        self._over(
            self._odosli(reason="x" * 101),
            status.HTTP_400_BAD_REQUEST,
            "report_reason_too_long",
            TEXT_DOVOD_DLHY,
        )
        self.assertEqual(self.pocet_hlaseni(), 0)

        hranica = self._odosli(reason="x" * 100)
        self.assertEqual(hranica.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.pocet_hlaseni(), 1)

    def test_popis_nad_dvetisic_znakov_vrati_report_description_too_long(self):
        """Popis o 2001 znakoch sa odmietne, popis o presne 2000 znakoch prejde (hranica)."""
        self._over(
            self._odosli(description="y" * 2001),
            status.HTTP_400_BAD_REQUEST,
            "report_description_too_long",
            TEXT_POPIS_DLHY,
        )
        self.assertEqual(self.pocet_hlaseni(), 0)

        hranica = self._odosli(description="y" * 2000)
        self.assertEqual(hranica.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.pocet_hlaseni(), 1)

    def test_dovod_ine_bez_popisu_nesie_len_stary_kod(self):
        """Dôvod „iné“ bez popisu: 400 so starším `code` `description_required` a bez `error_code` (nemení sa)."""
        response = self._odosli(reason="other", description="  ")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["code"], "description_required")
        self.assertNotIn("error_code", response.data)
        self.assertEqual(self.pocet_hlaseni(), 0)

    def test_uspesne_nahlasenie_nema_kod_chyby(self):
        """Úspech: 201 so správou a bez `error_code`; do databázy pribudne jedno hlásenie."""
        response = self._odosli()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("message", response.data)
        self.assertNotIn("error", response.data)
        self.assertNotIn("error_code", response.data)
        self.assertEqual(self.pocet_hlaseni(), 1)


class NahlasenieFotkyPonukyKodyTests(_ValidaciaNahlasenia, APITestCase):
    """Fotka ponuky v galérii: `skills/<ponuka>/images/<fotka>/report/`."""

    def setUp(self):
        """Vlastník s ponukou a jednou schválenou fotkou; prihlásený je iný používateľ."""
        self.vlastnik = _pouzivatel("nahlasenie-vlastnik")
        self.hlasitel = _pouzivatel("nahlasenie-hlasitel")
        self.ponuka = OfferedSkill.objects.create(user=self.vlastnik, category="IT", subcategory="Web")
        self.fotka = OfferedSkillImage.objects.create(
            skill=self.ponuka,
            order=0,
            status=OfferedSkillImage.Status.APPROVED,
            approved_key="media/nahlasenie.webp",
        )
        self.url = self._adresa(self.ponuka.id, self.fotka.id)
        self.client.force_authenticate(user=self.hlasitel)

    @staticmethod
    def _adresa(ponuka_id, fotka_id):
        """Adresa nahlásenia fotky ponuky."""
        return reverse("accounts:offer_image_report", args=[ponuka_id, fotka_id])

    @staticmethod
    def pocet_hlaseni():
        """Počet hlásení fotiek v databáze."""
        return PhotoReport.objects.count()

    def test_neexistujuca_fotka_vrati_photo_report_not_found(self):
        """Fotka s neznámym ID: 404 s kódom `photo_report_not_found`."""
        self._over(
            self.client.post(self._adresa(self.ponuka.id, 999999), {"reason": "spam"}, format="json"),
            status.HTTP_404_NOT_FOUND,
            "photo_report_not_found",
            TEXT_FOTKA_NENAJDENA,
        )

    def _obnov_stav(self):
        """Vráti ponuku, vlastníka a fotku do pôvodného stavu (viditeľná ponuka, verejný vlastník, schválená fotka)."""
        OfferedSkill.objects.filter(pk=self.ponuka.pk).update(is_hidden=False)
        User.objects.filter(pk=self.vlastnik.pk).update(is_public=True)
        OfferedSkillImage.objects.filter(pk=self.fotka.pk).update(
            status=OfferedSkillImage.Status.APPROVED, approved_key="media/nahlasenie.webp"
        )

    def test_nedostupna_fotka_vrati_photo_report_not_found(self):
        """Skrytá ponuka, neverejný vlastník, zamietnutá fotka aj fotka bez súboru: kód ako pri neznámej fotke."""
        zasahy = {
            "skrytá ponuka": lambda: OfferedSkill.objects.filter(pk=self.ponuka.pk).update(is_hidden=True),
            "neverejný vlastník": lambda: User.objects.filter(pk=self.vlastnik.pk).update(is_public=False),
            "zamietnutá fotka": lambda: OfferedSkillImage.objects.filter(pk=self.fotka.pk).update(
                status=OfferedSkillImage.Status.REJECTED
            ),
            "fotka bez súboru": lambda: OfferedSkillImage.objects.filter(pk=self.fotka.pk).update(approved_key=""),
        }
        for nazov, zasah in zasahy.items():
            with self.subTest(pripad=nazov):
                self._obnov_stav()
                zasah()
                self._over(self._odosli(), status.HTTP_404_NOT_FOUND, "photo_report_not_found", TEXT_FOTKA_NENAJDENA)
        self.assertEqual(PhotoReport.objects.count(), 0)

    def test_vlastna_fotka_vrati_photo_report_own(self):
        """Vlastník nahlasuje svoju fotku: 403 s kódom `photo_report_own`."""
        self.client.force_authenticate(user=self.vlastnik)

        self._over(self._odosli(), status.HTTP_403_FORBIDDEN, "photo_report_own", TEXT_FOTKA_VLASTNA)
        self.assertEqual(PhotoReport.objects.count(), 0)

    def test_opakovane_nahlasenie_vrati_photo_report_duplicate(self):
        """Druhé nahlásenie tej istej fotky tým istým používateľom: 400 s kódom `photo_report_duplicate`."""
        self.assertEqual(self._odosli().status_code, status.HTTP_201_CREATED)

        self._over(
            self._odosli(reason="inappropriate"),
            status.HTTP_400_BAD_REQUEST,
            "photo_report_duplicate",
            TEXT_FOTKA_DUPLICITA,
        )
        self.assertEqual(PhotoReport.objects.count(), 1)

    def test_suboh_dvoch_poziadaviek_vrati_photo_report_duplicate(self):
        """Poistka v databáze (súbeh dvoch požiadaviek): `IntegrityError` pri uložení dá odpoveď ako duplicita."""
        with patch.object(PhotoReport.objects, "create", side_effect=IntegrityError):
            response = self._odosli()

        self._over(response, status.HTTP_400_BAD_REQUEST, "photo_report_duplicate", TEXT_FOTKA_DUPLICITA)


class NahlasenieAvataraKodyTests(_ValidaciaNahlasenia, APITestCase):
    """Profilová fotka (avatar): `users/<id>/avatar/report/`."""

    def setUp(self):
        """Používateľ s avatarom a iný prihlásený používateľ, ktorý ho nahlasuje."""
        self.cielovy = _pouzivatel("avatar-cielovy")
        self.cielovy.avatar = "avatars/cielovy.jpg"
        self.cielovy.save(update_fields=["avatar"])
        self.hlasitel = _pouzivatel("avatar-hlasitel")
        self.url = self._adresa(self.cielovy.id)
        self.client.force_authenticate(user=self.hlasitel)

    @staticmethod
    def _adresa(user_id):
        """Adresa nahlásenia avatara."""
        return reverse("accounts:user_avatar_report", args=[user_id])

    @staticmethod
    def pocet_hlaseni():
        """Počet hlásení fotiek v databáze."""
        return PhotoReport.objects.count()

    def test_neznamy_pouzivatel_vrati_photo_report_not_found(self):
        """Používateľ s neznámym ID: 404 s kódom `photo_report_not_found`."""
        self._over(
            self.client.post(self._adresa(999999), {"reason": "spam"}, format="json"),
            status.HTTP_404_NOT_FOUND,
            "photo_report_not_found",
            TEXT_FOTKA_NENAJDENA,
        )

    def test_neverejny_profil_alebo_bez_avatara_vrati_photo_report_not_found(self):
        """Neverejný profil aj profil bez avatara: ten istý kód ako pri neznámom používateľovi."""
        User.objects.filter(pk=self.cielovy.pk).update(is_public=False)
        self._over(self._odosli(), status.HTTP_404_NOT_FOUND, "photo_report_not_found", TEXT_FOTKA_NENAJDENA)

        User.objects.filter(pk=self.cielovy.pk).update(is_public=True, avatar="")
        self._over(self._odosli(), status.HTTP_404_NOT_FOUND, "photo_report_not_found", TEXT_FOTKA_NENAJDENA)
        self.assertEqual(PhotoReport.objects.count(), 0)

    def test_vlastny_avatar_vrati_photo_report_own(self):
        """Používateľ nahlasuje vlastný avatar: 403 s kódom `photo_report_own`."""
        self.client.force_authenticate(user=self.cielovy)

        self._over(self._odosli(), status.HTTP_403_FORBIDDEN, "photo_report_own", TEXT_FOTKA_VLASTNA)
        self.assertEqual(PhotoReport.objects.count(), 0)

    def test_opakovane_nahlasenie_avatara_vrati_photo_report_duplicate(self):
        """Druhé nahlásenie toho istého avatara: 400 s kódom `photo_report_duplicate`."""
        self.assertEqual(self._odosli().status_code, status.HTTP_201_CREATED)

        self._over(self._odosli(), status.HTTP_400_BAD_REQUEST, "photo_report_duplicate", TEXT_FOTKA_DUPLICITA)
        self.assertEqual(PhotoReport.objects.count(), 1)

    def test_suboh_dvoch_poziadaviek_pri_avatare_vrati_photo_report_duplicate(self):
        """Poistka v databáze: `IntegrityError` pri uložení dá rovnakú odpoveď ako duplicita."""
        with patch.object(PhotoReport.objects, "create", side_effect=IntegrityError):
            response = self._odosli()

        self._over(response, status.HTTP_400_BAD_REQUEST, "photo_report_duplicate", TEXT_FOTKA_DUPLICITA)


class NahlasaniePrispevkuKodyTests(_ValidaciaNahlasenia, APITestCase):
    """Príspevok na Nástenke: `feed/posts/<id>/report/` (validácia je spoločná s fotkami)."""

    def setUp(self):
        """Autor s voľným príspevkom a iný prihlásený používateľ, ktorý ho nahlasuje."""
        self.autor = _pouzivatel("prispevok-autor")
        self.hlasitel = _pouzivatel("prispevok-hlasitel")
        self.prispevok = FeedPost.objects.create(
            author=self.autor, post_type=FeedPost.PostType.FREE_POST, caption="Ahoj nástenka!"
        )
        self.url = reverse("accounts:feed_post_report", args=[self.prispevok.id])
        self.client.force_authenticate(user=self.hlasitel)

    @staticmethod
    def pocet_hlaseni():
        """Počet hlásení príspevkov v databáze."""
        return FeedPostReport.objects.count()

    def test_opakovane_nahlasenie_prispevku_vrati_feed_post_report_duplicate(self):
        """Druhé nahlásenie toho istého príspevku: 400 s kódom `feed_post_report_duplicate`."""
        self.assertEqual(self._odosli().status_code, status.HTTP_201_CREATED)

        self._over(
            self._odosli(reason="inappropriate"),
            status.HTTP_400_BAD_REQUEST,
            "feed_post_report_duplicate",
            TEXT_PRISPEVOK_DUPLICITA,
        )
        self.assertEqual(FeedPostReport.objects.count(), 1)

    def test_suboh_dvoch_poziadaviek_pri_prispevku_vrati_feed_post_report_duplicate(self):
        """Poistka v databáze: `IntegrityError` pri uložení dá rovnakú odpoveď ako duplicita."""
        with patch.object(FeedPostReport.objects, "create", side_effect=IntegrityError):
            response = self._odosli()

        self._over(response, status.HTTP_400_BAD_REQUEST, "feed_post_report_duplicate", TEXT_PRISPEVOK_DUPLICITA)
