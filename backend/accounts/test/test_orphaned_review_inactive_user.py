"""Osirelá recenzia neaktívneho hodnoteného používateľa (nález 348).

Po zmazaní ponuky (`Review.offer` = NULL, SET_NULL) sa viditeľnosť recenzie
posudzuje podľa denormalizovaného `reviewed_user`. Súkromný profil a blok sa tam
uplatňovali už skôr, neaktívny účet (napríklad deaktivovaný v administrácii) však
nie: recenzia s existujúcou ponukou je cudziemu divákovi od nálezu 339 skrytá,
kým tá istá recenzia po zmazaní ponuky ostala dostupná cez priame id (detail aj
lajk). `review_hidden_from_user` teraz berie neaktívneho hodnoteného ako skrytého
rovnako ako ponuku, a rovnako ako feed pri zdieľanom obsahu.
"""

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import (
    Notification,
    OfferedSkill,
    Review,
    ReviewLike,
    UserBlock,
)
from accounts.services.offer_visibility import review_hidden_from_user

User = get_user_model()

MISSING_REVIEW_ID = 987654322


def _user(name, *, is_public=True, is_active=True):
    """Účet bez hesla: vytvorí sa rýchlo a prihlasuje sa cez force_authenticate."""
    return User.objects.create_user(
        username=name,
        email=f"{name}@example.com",
        password=None,
        is_public=is_public,
        is_active=is_active,
        is_verified=True,
    )


def _deactivate(user):
    """Deaktivuje účet ako administrácia: bez zmazania a bez zásahu do recenzií."""
    user.is_active = False
    user.save(update_fields=["is_active"])


def _review_with_offer(reviewed_user, reviewer):
    """Recenzia na ponuku hodnoteného používateľa, ešte s existujúcou ponukou."""
    offer = OfferedSkill.objects.create(
        user=reviewed_user,
        category="Remeslo",
        subcategory="Maliarske práce",
        description="Ponuka hodnoteného používateľa",
        detailed_description="Podrobnosti ponuky",
        is_hidden=False,
    )
    return Review.objects.create(
        reviewer=reviewer,
        offer=offer,
        rating=Decimal("4.0"),
        text="Spokojnosť",
    )


def _orphan(review):
    """Zmaže ponuku recenzie (SET_NULL): recenzia osirie a ostane len `reviewed_user`."""
    review.offer.delete()
    return _review_from_db(review.pk)


def _review_from_db(review_id):
    """Recenzia načítaná ako vo view: aj s hodnoteným používateľom v jednom dopyte."""
    return Review.objects.select_related("reviewer", "offer", "reviewed_user").get(
        pk=review_id
    )


class OrphanedReviewRuleTests(TestCase):
    """Samotné pravidlo: komu je osirelá recenzia neaktívneho hodnoteného skrytá."""

    @classmethod
    def setUpTestData(cls):
        """Hodnotený používateľ, autor recenzie a cudzí divák."""
        cls.reviewed = _user("rule-reviewed")
        cls.reviewer = _user("rule-reviewer")
        cls.viewer = _user("rule-viewer")

    def _orphaned_review(self):
        """Osirelá recenzia hodnoteného používateľa načítaná z databázy."""
        review = _review_with_offer(self.reviewed, self.reviewer)
        orphaned = _orphan(review)
        self.assertIsNone(orphaned.offer_id)
        self.assertEqual(orphaned.reviewed_user_id, self.reviewed.id)
        return orphaned

    def test_orphaned_review_of_an_active_user_is_visible(self):
        """Osirelá recenzia aktívneho hodnoteného používateľa je pre cudzieho viditeľná."""
        review = self._orphaned_review()

        self.assertFalse(review_hidden_from_user(review, self.viewer))

    def test_orphaned_review_of_an_inactive_user_is_hidden_from_another_user(self):
        """Cudziemu prihlásenému divákovi je osirelá recenzia neaktívneho hodnoteného skrytá."""
        review = self._orphaned_review()
        _deactivate(self.reviewed)

        self.assertTrue(
            review_hidden_from_user(_review_from_db(review.pk), self.viewer)
        )

    def test_orphaned_review_of_an_inactive_user_is_hidden_from_an_anonymous_viewer(
        self,
    ):
        """Neprihlásenému divákovi je skrytá tiež."""
        review = self._orphaned_review()
        _deactivate(self.reviewed)

        self.assertTrue(
            review_hidden_from_user(_review_from_db(review.pk), AnonymousUser())
        )

    def test_reviewed_user_always_sees_the_review_about_themselves(self):
        """Výnimka hodnoteného používateľa platí vždy, aj pre jeho neaktívny účet."""
        review = self._orphaned_review()
        _deactivate(self.reviewed)

        self.assertFalse(
            review_hidden_from_user(_review_from_db(review.pk), self.reviewed)
        )

    def test_orphaned_review_follows_the_same_rule_as_a_review_with_an_offer(self):
        """Zmazanie ponuky nemení výsledok: recenzia s ponukou aj bez nej je skrytá rovnako."""
        review = _review_with_offer(self.reviewed, self.reviewer)
        _deactivate(self.reviewed)
        with_offer = review_hidden_from_user(_review_from_db(review.pk), self.viewer)

        orphaned = _orphan(review)
        without_offer = review_hidden_from_user(orphaned, self.viewer)

        self.assertTrue(with_offer)
        self.assertEqual(with_offer, without_offer)

    def test_orphaned_review_of_a_private_profile_stays_hidden(self):
        """Súkromný profil hodnoteného skrýva osirelú recenziu ako doteraz."""
        review = self._orphaned_review()
        self.reviewed.is_public = False
        self.reviewed.save(update_fields=["is_public"])

        self.assertTrue(
            review_hidden_from_user(_review_from_db(review.pk), self.viewer)
        )

    def test_orphaned_review_behind_a_block_stays_hidden(self):
        """Blok v ktoromkoľvek smere skrýva osirelú recenziu ako doteraz."""
        review = self._orphaned_review()
        UserBlock.objects.create(blocker=self.viewer, blocked_user=self.reviewed)

        self.assertTrue(
            review_hidden_from_user(_review_from_db(review.pk), self.viewer)
        )


class OrphanedReviewInactiveUserEndpointsTests(APITestCase):
    """Detail a lajk osirelej recenzie cez priame id cudzím prihláseným divákom."""

    @classmethod
    def setUpTestData(cls):
        """Hodnotený používateľ, autor recenzie, divák a osirelá recenzia s adresami."""
        cls.reviewed = _user("endpoint-reviewed")
        cls.reviewer = _user("endpoint-reviewer")
        cls.viewer = _user("endpoint-viewer")
        cls.review = _orphan(_review_with_offer(cls.reviewed, cls.reviewer))
        cls.detail_url = reverse("accounts:review_detail", args=[cls.review.id])
        cls.like_url = reverse("accounts:review_like", args=[cls.review.id])

    def setUp(self):
        """Čistá cache (počítadlá obmedzenia požiadaviek) a prihlásený cudzí divák."""
        cache.clear()
        self.client.force_authenticate(user=self.viewer)

    def test_orphaned_review_of_an_active_user_is_available(self):
        """Osirelá recenzia aktívneho hodnoteného sa zobrazí aj dá lajkovať ako doteraz."""
        self.assertEqual(
            self.client.get(self.detail_url).status_code, status.HTTP_200_OK
        )
        self.assertEqual(
            self.client.post(self.like_url).status_code, status.HTTP_201_CREATED
        )

    def test_detail_of_an_inactive_user_review_is_not_found(self):
        """Detail dá 404 s rovnakým telom ako neexistujúce id, takže neprezradí dôvod."""
        missing = self.client.get(
            reverse("accounts:review_detail", args=[MISSING_REVIEW_ID])
        )
        self.assertEqual(missing.status_code, status.HTTP_404_NOT_FOUND)
        _deactivate(self.reviewed)

        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data, missing.data)

    def test_inactive_user_review_cannot_be_liked(self):
        """Lajk dá 404 s rovnakým telom ako neexistujúce id; nič sa neuloží ani neoznámi."""
        missing = self.client.post(
            reverse("accounts:review_like", args=[MISSING_REVIEW_ID])
        )
        self.assertEqual(missing.status_code, status.HTTP_404_NOT_FOUND)
        _deactivate(self.reviewed)

        response = self.client.post(self.like_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data, missing.data)
        self.assertFalse(ReviewLike.objects.filter(review=self.review).exists())
        self.assertFalse(Notification.objects.exists())

    def test_like_made_before_the_deactivation_stays_and_cannot_be_changed(self):
        """Ako pri každej skrytej recenzii: už existujúci lajk sa cez API nedá zrušiť."""
        ReviewLike.objects.create(review=self.review, user=self.viewer)
        _deactivate(self.reviewed)

        response = self.client.delete(self.like_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(
            ReviewLike.objects.filter(review=self.review, user=self.viewer).exists()
        )

    def test_review_is_available_again_after_the_reactivation(self):
        """Deaktivácia nič nezmaže: po opätovnej aktivácii je recenzia znova dostupná."""
        _deactivate(self.reviewed)
        self.assertEqual(
            self.client.get(self.detail_url).status_code, status.HTTP_404_NOT_FOUND
        )

        self.reviewed.is_active = True
        self.reviewed.save(update_fields=["is_active"])

        self.assertEqual(
            self.client.get(self.detail_url).status_code, status.HTTP_200_OK
        )

    def test_reviewed_user_still_sees_the_review_about_themselves(self):
        """Hodnotený používateľ vidí recenziu na seba aj po zmazaní ponuky."""
        self.client.force_authenticate(user=self.reviewed)

        self.assertEqual(
            self.client.get(self.detail_url).status_code, status.HTTP_200_OK
        )
