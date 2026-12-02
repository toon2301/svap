"""
Testy pre email verifikáciu
"""

import pytest
from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from unittest.mock import patch, MagicMock
from datetime import timedelta
from django.utils import timezone

from accounts.authentication import _redis_user_cache_key, _serialize_user_for_cache
from accounts.models import EmailVerification, UserType
from accounts.viewer_location_cache import _viewer_location_cache_key

User = get_user_model()


@pytest.mark.django_db
class TestEmailVerificationModel(TestCase):
    """Testy pre EmailVerification model"""

    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="testpass123",
            is_verified=False,
        )

    def test_verification_creation(self):
        """Test vytvorenia verifikačného tokenu"""
        verification = EmailVerification.objects.create(user=self.user)

        self.assertIsNotNone(verification.token)
        self.assertEqual(verification.user, self.user)
        self.assertFalse(verification.is_used)
        self.assertIsNone(verification.verified_at)

    def test_verification_str(self):
        """Test __str__ metódy"""
        verification = EmailVerification.objects.create(user=self.user)
        expected = f"Verifikácia pre user_id={self.user.id}"
        self.assertEqual(str(verification), expected)

    def test_is_expired_fresh_token(self):
        """Test, že čerstvý token nie je expirovaný"""
        verification = EmailVerification.objects.create(user=self.user)
        self.assertFalse(verification.is_expired())

    def test_is_expired_old_token(self):
        """Test, že starý token je expirovaný"""
        verification = EmailVerification.objects.create(user=self.user)
        # Nastavíme created_at na 49 hodín dozadu (požiadavka: expiruje po 48h)
        verification.created_at = timezone.now() - timedelta(hours=49)
        verification.save()

        self.assertTrue(verification.is_expired())

    def test_verify_success(self):
        """Test úspešného overenia"""
        verification = EmailVerification.objects.create(user=self.user)

        result = verification.verify()

        self.assertTrue(result)
        self.assertTrue(verification.is_used)
        self.assertIsNotNone(verification.verified_at)

        # Skontroluj, že používateľ je overený
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_verified)

    def test_verify_already_used(self):
        """Test overenia už použitého tokenu"""
        verification = EmailVerification.objects.create(user=self.user)
        verification.is_used = True
        verification.save()

        result = verification.verify()

        self.assertFalse(result)

    def test_verify_expired_token(self):
        """Test overenia expirovaného tokenu"""
        verification = EmailVerification.objects.create(user=self.user)
        verification.created_at = timezone.now() - timedelta(hours=49)
        verification.save()

        result = verification.verify()

        self.assertFalse(result)

    @patch("accounts.models.verification.send_mail")
    def test_send_verification_email(self, mock_send_mail):
        """Test odosielania verifikačného emailu"""
        mock_send_mail.return_value = True

        verification = EmailVerification.objects.create(user=self.user)
        result = verification.send_verification_email()

        self.assertTrue(result)
        mock_send_mail.assert_called_once()

        # Skontroluj argumenty
        call_args = mock_send_mail.call_args
        self.assertIn("Potvrdenie registrácie - Svaply", call_args[1]["subject"])
        self.assertIn(self.user.email, call_args[1]["recipient_list"])
        self.assertIn(str(verification.token), call_args[1]["message"])

    def test_get_verification_url(self):
        """Test generovania verifikačného URL"""
        verification = EmailVerification.objects.create(user=self.user)

        url = verification.get_verification_url()

        self.assertIn("/verify-email", url)
        self.assertIn(str(verification.token), url)

        # Test bez request objektu (fallback)
        url_fallback = verification.get_verification_url()
        self.assertIn("/verify-email", url_fallback)
        self.assertIn(str(verification.token), url_fallback)


@pytest.mark.django_db
class TestEmailVerificationAPI(APITestCase):
    """Testy pre email verifikáciu API"""

    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="testpass123",
            is_verified=False,
        )
        self.verification = EmailVerification.objects.create(user=self.user)

    def test_verify_email_success(self):
        """Test úspešného overenia emailu"""
        url = reverse("accounts:verify_email")
        data = {"token": str(self.verification.token)}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["verified"])
        self.assertIn("úspešne overený", response.data["message"])

        # Skontroluj, že používateľ je overený
        self.user.refresh_from_db()
        self.assertTrue(self.user.is_verified)

        # Skontroluj, že token je označený ako použitý
        self.verification.refresh_from_db()
        self.assertTrue(self.verification.is_used)

    def test_verify_email_success_warms_auth_cache(self):
        url = reverse("accounts:verify_email")
        data = {"token": str(self.verification.token)}
        self.user.location = "Bratislava"
        self.user.district = "Bratislava I"
        self.user.save(update_fields=["location", "district"])
        cache.clear()

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            cache.get(_redis_user_cache_key(self.user.id)),
            _serialize_user_for_cache(self.user),
        )
        self.assertEqual(
            cache.get(_viewer_location_cache_key(self.user.id)),
            {"location": "Bratislava", "district": "Bratislava I"},
        )

    def test_verify_email_invalid_token(self):
        """Test overenia s neplatným tokenom"""
        url = reverse("accounts:verify_email")
        data = {"token": "invalid-token"}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        # Nesprávny tvar tokenu dostáva rovnaký text a kód ako neznámy token (nález 385); predvolená
        # anglická hláška DRF („Must be a valid UUID.“) sa už neukazuje.
        self.assertEqual(
            [str(chyba) for chyba in response.data["details"]["token"]],
            ["Neplatný token."],
        )
        self.assertEqual(response.data["error_codes"]["token"], ["verify_token_invalid"])

    def test_verify_email_used_token(self):
        """Test overenia s už použitým tokenom"""
        self.verification.is_used = True
        self.verification.save()

        url = reverse("accounts:verify_email")
        data = {"token": str(self.verification.token)}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("už bol použitý", response.data["details"]["token"][0])

    def test_verify_email_expired_token(self):
        """Test overenia s expirovaným tokenom"""
        # Požiadavka: predĺženie expirácie na 48 hodín
        self.verification.created_at = timezone.now() - timedelta(hours=49)
        self.verification.save()

        url = reverse("accounts:verify_email")
        data = {"token": str(self.verification.token)}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("expiroval", response.data["details"]["token"][0])

    def test_verify_email_missing_token(self):
        """Test overenia bez tokenu"""
        url = reverse("accounts:verify_email")
        data = {}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("token", response.data["details"])


@pytest.mark.django_db
class TestRegistrationWithEmailVerification(APITestCase):
    """Testy pre registráciu s email verifikáciou"""

    @patch("accounts.models.verification.send_mail")
    @patch("threading.Thread")
    @override_settings(EMAIL_VERIFICATION_REQUIRED=True, ALLOW_UNVERIFIED_LOGIN=False)
    def test_registration_creates_verification(self, mock_thread_class, mock_send_mail):
        """Test, že registrácia vytvorí verifikačný token"""
        mock_send_mail.return_value = True

        # Spustiť email thread synchronne (inak test nechytí async send_mail)
        def run_target_on_start():
            if mock_thread_class.called:
                target = mock_thread_class.call_args[1].get("target")
                args = mock_thread_class.call_args[1].get("args", ())
                if target:
                    target(*args)

        mock_thread = MagicMock()
        mock_thread.start.side_effect = run_target_on_start
        mock_thread_class.return_value = mock_thread

        url = reverse("accounts:register")
        data = {
            "username": "newuser",
            "email": "newuser@example.com",
            "password": "newpass123",
            "password_confirm": "newpass123",
            "user_type": "individual",
            "captcha_token": "test_captcha_token",
        }

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["email_sent"])
        self.assertIn("Skontrolujte si email", response.data["message"])

        # Skontroluj, že používateľ nie je overený
        user = User.objects.get(email="newuser@example.com")
        self.assertFalse(user.is_verified)

        # Skontroluj, že verifikačný token bol vytvorený
        verification = EmailVerification.objects.get(user=user)
        self.assertIsNotNone(verification)

        # Skontroluj, že email bol odoslaný (thread beží synchronne vďaka mocku)
        mock_send_mail.assert_called_once()

    @override_settings(EMAIL_VERIFICATION_REQUIRED=True, ALLOW_UNVERIFIED_LOGIN=False)
    def test_login_without_verification_blocked(self):
        """Neoverený účet sa heslom neprihlási — 400 s verifikačnou hláškou."""
        User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="testpass123",
            is_verified=False,
        )

        url = reverse("accounts:login")
        data = {"email": "test@example.com", "password": "testpass123"}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn("access_token", response.cookies)
        self.assertNotIn("refresh_token", response.cookies)
        errors = response.data["validation_errors"]["non_field_errors"]
        self.assertTrue(any("nie je overený" in str(e) for e in errors))

    @override_settings(EMAIL_VERIFICATION_REQUIRED=True, ALLOW_UNVERIFIED_LOGIN=True)
    def test_login_without_verification_allowed_when_flag_enabled(self):
        """ALLOW_UNVERIFIED_LOGIN=True (prechodový režim) povolí login neoverenému účtu."""
        User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="testpass123",
            is_verified=False,
        )

        url = reverse("accounts:login")
        data = {"email": "test@example.com", "password": "testpass123"}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access_token", response.cookies)
        self.assertIn("refresh_token", response.cookies)

    @override_settings(EMAIL_VERIFICATION_REQUIRED=False, ALLOW_UNVERIFIED_LOGIN=True)
    def test_registration_without_email_verification_marks_user_verified(self):
        url = reverse("accounts:register")
        data = {
            "username": "newuser",
            "email": "newuser@example.com",
            "password": "newpass123",
            "password_confirm": "newpass123",
            "user_type": "individual",
            "captcha_token": "test_captcha_token",
        }

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data["email_sent"])
        self.assertFalse(response.data["email_verification_required"])
        user = User.objects.get(email="newuser@example.com")
        self.assertTrue(user.is_verified)
        self.assertFalse(EmailVerification.objects.filter(user=user).exists())

    def test_login_with_verification_success(self):
        """Test, že prihlásenie s verifikáciou funguje"""
        user = User.objects.create_user(
            username="testuser",
            email="test@example.com",
            password="testpass123",
            is_verified=True,
        )

        url = reverse("accounts:login")
        data = {"email": "test@example.com", "password": "testpass123"}

        response = self.client.post(url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access_token", response.cookies)
        self.assertIn("refresh_token", response.cookies)
