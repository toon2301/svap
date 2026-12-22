"""GDPR – testy self-service zmazania účtu (anonymizácia)."""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.account_deletion import anonymize_user
from accounts.models import AccountDeletionRequest, OfferedSkill

User = get_user_model()


def _make_user(**kwargs):
    defaults = dict(
        username="alice",
        email="alice@example.com",
        password="StrongPass123",
        first_name="Alice",
        last_name="Smith",
        phone="0900123456",
        bio="o mne",
        is_verified=True,
    )
    defaults.update(kwargs)
    return User.objects.create_user(**defaults)


@pytest.mark.django_db
class TestAnonymizeUser(APITestCase):
    def test_pii_scrubbed_and_deactivated(self):
        user = _make_user()
        OfferedSkill.objects.create(user=user, category="IT", subcategory="Web")
        uid = user.id

        anonymize_user(user)

        u = User.objects.get(pk=uid)  # riadok ostáva (kvôli PROTECT väzbám)
        assert u.is_active is False
        assert u.has_usable_password() is False
        assert u.first_name == "" and u.last_name == ""
        assert u.phone == "" and u.bio == ""
        assert "deleted-user-" in u.email and u.email.endswith("@deleted.local")
        assert u.email != "alice@example.com"
        # Vlastný obsah zmazaný.
        assert OfferedSkill.objects.filter(user=u).count() == 0

    def test_reviews_written_and_received_are_deleted_foreign_kept(self):
        """GDPR: recenzie napísané (reviewer) aj PRIJATÉ (reviewed_user)
        anonymizovaným používateľom sa mažú; cudzie recenzie ostávajú.

        Pred Fázou 1 zanikali prijaté recenzie cez CASCADE pri zmazaní ponúk;
        po prechode na Review.offer=SET_NULL to musí zabezpečiť reviewed_user vetva.
        """
        from decimal import Decimal

        from accounts.models import Review

        alice = _make_user()
        bob = _make_user(username="bob", email="bob@example.com")
        carol = _make_user(username="carol", email="carol@example.com")

        alice_offer = OfferedSkill.objects.create(
            user=alice, category="IT", subcategory="Web"
        )
        bob_offer = OfferedSkill.objects.create(
            user=bob, category="IT", subcategory="Design"
        )
        carol_offer = OfferedSkill.objects.create(
            user=carol, category="IT", subcategory="SEO"
        )

        received = Review.objects.create(
            reviewer=bob, offer=alice_offer, rating=Decimal("5.0"), text="prijata"
        )
        written = Review.objects.create(
            reviewer=alice, offer=bob_offer, rating=Decimal("4.0"), text="napisana"
        )
        foreign = Review.objects.create(
            reviewer=bob, offer=carol_offer, rating=Decimal("3.0"), text="cudzia"
        )
        assert received.reviewed_user_id == alice.id

        # Reálny scenár: ponuka bola zmazaná ešte PRED anonymizáciou → SET_NULL
        # osirotí prijatú recenziu (offer=None), väzba na alice ostáva cez
        # reviewed_user. Anonymizácia ju musí zmazať práve cez reviewed_user vetvu.
        alice_offer.delete()
        received.refresh_from_db()
        assert received.offer_id is None

        anonymize_user(alice)

        assert not Review.objects.filter(pk=received.pk).exists()
        assert not Review.objects.filter(pk=written.pk).exists()
        assert Review.objects.filter(pk=foreign.pk).exists()

    def test_actor_notifications_pii_scrubbed(self):
        # BOD 1 (GDPR): notifikácie INÝCH používateľov, kde je zmazaný user aktér,
        # majú jeho denormalizované meno v title/body prepísané na neutrálnu hodnotu.
        # POZN.: anonymize_user user riadok NEmaže (PROTECT dizajn), takže actor FK
        # (SET_NULL) sa NEnuluje – ukazuje na anonymizovaný riadok (bez PII). Práve
        # preto je scrub denormalizovaného mena v title/body kľúčový.
        # Vlastná (recipientova) notifikácia sa NEmaže – patrí inému používateľovi.
        from accounts.models import Notification, NotificationType

        actor = _make_user(username="actor", email="actor@example.com")
        recipient = _make_user(username="bob", email="bob@example.com")
        actor_name = actor.display_name
        assert actor_name  # fixture má first/last name -> neprázdny display_name

        notif = Notification.objects.create(
            user=recipient,
            actor=actor,
            type=NotificationType.SKILL_REQUEST_ACCEPTED,
            title="Žiadosť prijatá",
            body=f"{actor_name} prijal tvoju žiadosť.",
            data={"from_user_id": actor.id, "offer_id": 1},
        )

        anonymize_user(actor)

        notif.refresh_from_db()
        assert actor_name not in notif.body
        assert "Zmazaný používateľ" in notif.body
        assert Notification.objects.filter(id=notif.id).exists()
        # Cieľ actor FK je anonymizovaný (žiadne PII neuniká cez FK).
        actor.refresh_from_db()
        assert actor.first_name == "" and actor.last_name == ""

    def test_notification_serializer_marks_anonymized_actor_as_deleted(self):
        """Serializovaný aktér anonymizovaného účtu má is_deleted=True a NEvracia
        surové 'deleted-user-<uuid>' meno/slug/avatar – FE zobrazí preklad
        'Zmazaný používateľ'. (Zdrojom zobrazeného mena je actor.display_name.)"""
        from accounts.models import Notification, NotificationType
        from accounts.notification_serializers import NotificationSerializer

        actor = _make_user(username="seract", email="seract@example.com")
        recipient = _make_user(username="serrec", email="serrec@example.com")
        notif = Notification.objects.create(
            user=recipient,
            actor=actor,
            type=NotificationType.REVIEW_CREATED,
            title="Nová recenzia",
            body="X napísal recenziu.",
            data={"review_id": 1},
        )

        # Bežný aktér → skutočné meno, is_deleted False.
        before = NotificationSerializer(notif).data
        assert before["actor"]["is_deleted"] is False
        assert before["actor"]["display_name"]
        assert "deleted-user-" not in before["actor"]["display_name"]

        anonymize_user(actor)
        notif.refresh_from_db()

        # Anonymizovaný aktér → is_deleted True, žiadne surové meno/slug/avatar.
        after = NotificationSerializer(notif).data
        assert after["actor"]["is_deleted"] is True
        assert after["actor"]["display_name"] == ""
        assert after["actor"]["slug"] is None
        assert after["actor"]["avatar_url"] is None

    def test_avatar_deleted_after_successful_commit(self):
        # BOD 1: avatar súbor sa zmaže AŽ po úspešnom commite (cez on_commit).
        user = _make_user(username="ava", email="ava@example.com")
        user.avatar = "avatars/test.jpg"
        user.save(update_fields=["avatar"])

        with patch("accounts.account_deletion.default_storage") as mock_storage:
            with self.captureOnCommitCallbacks(execute=True):
                anonymize_user(user)
            mock_storage.delete.assert_called_once_with("avatars/test.jpg")

        user.refresh_from_db()
        assert user.is_active is False

    def test_avatar_not_deleted_when_db_op_fails(self):
        # BOD 1: ak DB operácia po naplánovaní zmazania zlyhá, transakcia sa
        # rollbackne a súbor sa NEzmaže (on_commit sa pri rollbacku zahodí).
        user = _make_user(username="ava2", email="ava2@example.com")
        user.avatar = "avatars/test2.jpg"
        user.save(update_fields=["avatar"])

        with (
            patch("accounts.account_deletion.default_storage") as mock_storage,
            patch(
                "accounts.account_deletion._scrub_user_profile",
                side_effect=RuntimeError("boom"),
            ),
        ):
            with pytest.raises(RuntimeError):
                anonymize_user(user)

        mock_storage.delete.assert_not_called()  # súbor zostal
        # Stav konzistentný: user NEanonymizovaný (všetko vrátené späť).
        user.refresh_from_db()
        assert user.is_active is True
        assert user.email == "ava2@example.com"

    def test_auth_cache_invalidated_after_successful_commit(self):
        """Nález 453: zneplatnenie auth cache beží AŽ po úspešnom commite
        (on_commit), nie priamo vnútri transakcie (race so súbežným čítaním
        pod READ COMMITTED – rovnaký dôvod ako accounts/services/user_blocks.py)."""
        user = _make_user(username="cache1", email="cache1@example.com")

        with patch(
            "accounts.authentication_helpers.invalidate_user_auth_cache"
        ) as mock_invalidate:
            with self.captureOnCommitCallbacks(execute=True):
                anonymize_user(user)
            mock_invalidate.assert_called_once_with(user.pk)

    def test_auth_cache_not_invalidated_when_db_op_fails(self):
        """Nález 453: ak transakcia zlyhá, on_commit hook sa pri rollbacku zahodí
        – k pokusu o zneplatnenie vôbec nedôjde (žiadny polovičný stav)."""
        user = _make_user(username="cache2", email="cache2@example.com")

        with (
            patch(
                "accounts.authentication_helpers.invalidate_user_auth_cache"
            ) as mock_invalidate,
            patch(
                "accounts.account_deletion._scrub_user_profile",
                side_effect=RuntimeError("boom"),
            ),
        ):
            with pytest.raises(RuntimeError):
                anonymize_user(user)

        mock_invalidate.assert_not_called()

    def test_tokens_blacklisted(self):
        from rest_framework_simplejwt.tokens import RefreshToken

        user = _make_user(username="bob", email="bob@example.com")
        RefreshToken.for_user(user)  # vytvorí OutstandingToken

        # Len samotný IMPORT blacklist modelov chytáme – ak appka nie je
        # nainštalovaná, over aspoň, že anonymizácia nespadne. Assercie sú MIMO
        # try, aby zlyhanie asercie correctne zhodilo test (nebolo zamaskované).
        try:
            from rest_framework_simplejwt.token_blacklist.models import (
                BlacklistedToken,
                OutstandingToken,
            )
        except ImportError:
            anonymize_user(user)  # bez blacklist appky aspoň nesmie spadnúť
            return

        assert OutstandingToken.objects.filter(user=user).exists()
        anonymize_user(user)
        outstanding = OutstandingToken.objects.filter(user=user)
        assert outstanding.exists()
        for ot in outstanding:
            assert BlacklistedToken.objects.filter(token=ot).exists()


@pytest.mark.django_db
class TestDeleteAccountPasswordFlow(APITestCase):
    def setUp(self):
        self.user = _make_user()
        self.client.force_authenticate(user=self.user)
        self.url = reverse("accounts:delete_account")

    def test_wrong_password_rejected(self):
        resp = self.client.post(self.url, {"password": "WrongPass999"}, format="json")
        assert resp.status_code == status.HTTP_403_FORBIDDEN
        self.user.refresh_from_db()
        assert self.user.is_active is True  # nič sa nestalo

    def test_missing_password_rejected(self):
        resp = self.client.post(self.url, {}, format="json")
        assert resp.status_code == status.HTTP_403_FORBIDDEN

    def test_correct_password_anonymizes(self):
        resp = self.client.post(self.url, {"password": "StrongPass123"}, format="json")
        assert resp.status_code == status.HTTP_200_OK
        self.user.refresh_from_db()
        assert self.user.is_active is False
        assert self.user.has_usable_password() is False

    def test_oauth_account_without_password_uses_email_flow(self):
        oauth_user = User.objects.create_user(
            username="oauth", email="oauth@example.com", is_verified=True
        )  # bez hesla → unusable password
        self.client.force_authenticate(user=oauth_user)
        resp = self.client.post(self.url, {"password": "anything"}, format="json")
        assert resp.status_code == status.HTTP_400_BAD_REQUEST
        assert resp.data.get("code") == "password_not_set"


@pytest.mark.django_db
class TestDeleteAccountOAuthFlow(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="oauth", email="oauth@example.com", is_verified=True
        )
        self.request_url = reverse("accounts:request_account_deletion")
        self.confirm_url = reverse("accounts:confirm_account_deletion")

    @patch(
        "accounts.models.AccountDeletionRequest.send_deletion_email", return_value=True
    )
    def test_request_creates_token_and_sends_email(self, mock_send):
        self.client.force_authenticate(user=self.user)
        resp = self.client.post(self.request_url, {}, format="json")
        assert resp.status_code == status.HTTP_200_OK
        assert AccountDeletionRequest.objects.filter(user=self.user).exists()
        mock_send.assert_called_once()

    def test_confirm_with_valid_token_anonymizes(self):
        dr = AccountDeletionRequest.objects.create(user=self.user)
        resp = self.client.post(
            self.confirm_url, {"token": str(dr.token)}, format="json"
        )
        assert resp.status_code == status.HTTP_200_OK
        self.user.refresh_from_db()
        assert self.user.is_active is False
        dr.refresh_from_db()
        assert dr.is_used is True

    def test_confirm_invalid_token_rejected(self):
        resp = self.client.post(
            self.confirm_url, {"token": "not-a-uuid"}, format="json"
        )
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_confirm_expired_token_rejected(self):
        dr = AccountDeletionRequest.objects.create(user=self.user)
        dr.created_at = timezone.now() - timezone.timedelta(hours=49)
        dr.save(update_fields=["created_at"])
        resp = self.client.post(
            self.confirm_url, {"token": str(dr.token)}, format="json"
        )
        assert resp.status_code == status.HTTP_400_BAD_REQUEST
        self.user.refresh_from_db()
        assert self.user.is_active is True  # neanonymizované

    def test_confirm_used_token_rejected(self):
        dr = AccountDeletionRequest.objects.create(
            user=self.user, is_used=True, used_at=timezone.now()
        )
        resp = self.client.post(
            self.confirm_url, {"token": str(dr.token)}, format="json"
        )
        assert resp.status_code == status.HTTP_400_BAD_REQUEST

    def test_confirm_anonymize_failure_does_not_burn_token(self):
        # BOD 2: ak anonymizácia zlyhá, token NESMIE ostať "spálený" a používateľ
        # NESMIE ostať v polovičnom stave – operáciu možno zopakovať.
        dr = AccountDeletionRequest.objects.create(user=self.user)
        with patch(
            "accounts.views.account_deletion.anonymize_user",
            side_effect=RuntimeError("boom"),
        ):
            resp = self.client.post(
                self.confirm_url, {"token": str(dr.token)}, format="json"
            )
        assert resp.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        dr.refresh_from_db()
        assert dr.is_used is False  # token nespálený
        self.user.refresh_from_db()
        assert self.user.is_active is True  # neanonymizovaný

    def test_confirm_token_cannot_be_reused(self):
        # BOD 2: po úspešnom použití sa ten istý token nedá použiť druhýkrát
        # (ochrana proti dvojitému spracovaniu – sekvenčný variant race-u).
        dr = AccountDeletionRequest.objects.create(user=self.user)
        first = self.client.post(
            self.confirm_url, {"token": str(dr.token)}, format="json"
        )
        assert first.status_code == status.HTTP_200_OK
        second = self.client.post(
            self.confirm_url, {"token": str(dr.token)}, format="json"
        )
        assert second.status_code == status.HTTP_400_BAD_REQUEST
        dr.refresh_from_db()
        assert dr.is_used is True
