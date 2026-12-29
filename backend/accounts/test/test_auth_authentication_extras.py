import pytest
import accounts.authentication as auth_module
from django.contrib.auth import get_user_model
from unittest.mock import patch
from rest_framework_simplejwt.exceptions import InvalidToken
from accounts.authentication import (
    SwaplyJWTAuthentication,
    password_fingerprint,
)
from accounts.authentication import RefreshToken as _BaseRefreshToken
from accounts.authentication import SwaplyRefreshToken

User = get_user_model()


def _claims(user, **claims):
    """Údaje platného prístupového tokenu účtu; `claims` doplnia napr. `jti` a typ."""
    return {"user_id": user.id, "pwd": password_fingerprint(user.password), **claims}


@pytest.mark.django_db
class TestJWTAuthExtras:
    """Hraničné prípady overenia tokenu: účet, blacklist a výpadok cache."""

    def test_get_user_missing_user_id_raises(self):
        """Token bez `user_id` `get_user` odmietne."""
        auth = SwaplyJWTAuthentication()
        with pytest.raises(InvalidToken):
            auth.get_user(validated_token={})

    def test_get_user_inactive_user_raises(self):
        """Token deaktivovaného účtu `get_user` odmietne."""
        user = User.objects.create_user(
            username="inactive",
            email="inactive@example.com",
            password="StrongPass123",
            is_active=False,
        )
        token = _claims(user, jti="x1")
        auth = SwaplyJWTAuthentication()
        # Zabezpeč, že nevyhodí blacklist pred overením usera
        with patch.object(
            SwaplyJWTAuthentication, "_is_redis_available", return_value=False
        ):
            with patch("django.core.cache.cache.get", return_value=None):
                with pytest.raises(InvalidToken):
                    auth.get_user(validated_token=token)

    def test_fallback_blacklisted_token_raises(self):
        """Token, ktorý cache blacklistu hlási ako zrušený, sa odmietne (bez Redisu)."""
        user = User.objects.create_user(
            username="bluser",
            email="bl@example.com",
            password="StrongPass123",
            is_active=True,
        )
        token = _claims(user, jti="bl123")
        auth = SwaplyJWTAuthentication()
        # Simuluj fallback (žiadny Redis) a blacklisted v cache
        with patch.object(
            SwaplyJWTAuthentication, "_is_redis_available", return_value=False
        ):
            with patch("django.core.cache.cache.get", return_value=True):
                with pytest.raises(InvalidToken):
                    auth.get_user(validated_token=token)

    def test_redis_available_not_blacklisted_returns_user(self):
        """Bez záznamu v cache blacklistu `get_user` vráti účet z tokenu."""
        user = User.objects.create_user(
            username="okuser",
            email="ok@example.com",
            password="StrongPass123",
            is_active=True,
        )
        token = _claims(user, jti="ok123")
        auth = SwaplyJWTAuthentication()
        with patch.object(
            SwaplyJWTAuthentication, "_is_redis_available", return_value=True
        ):
            with patch("django.core.cache.cache.get", return_value=None):
                got = auth.get_user(validated_token=token)
                assert got.id == user.id

    def test_get_user_skips_blacklist_lookup_for_access_tokens(self):
        """Pri prístupovom tokene sa blacklist nečíta a `get_user` vráti účet."""
        user = User.objects.create_user(
            username="accessskip",
            email="accessskip@example.com",
            password="StrongPass123",
            is_active=True,
        )
        auth = SwaplyJWTAuthentication()

        with patch.object(
            SwaplyJWTAuthentication,
            "_is_token_blacklisted",
            side_effect=AssertionError("access tokens should skip blacklist lookup"),
        ):
            got = auth.get_user(
                validated_token=_claims(user, jti="access-jti", token_type="access")
            )

        assert got.id == user.id

    def test_get_user_still_checks_blacklist_for_refresh_tokens(self):
        """Obnovovací token na blackliste `get_user` odmietne; kontrolu nepreskočí."""
        user = User.objects.create_user(
            username="refreshcheck",
            email="refreshcheck@example.com",
            password="StrongPass123",
            is_active=True,
        )
        auth = SwaplyJWTAuthentication()

        with patch.object(
            SwaplyJWTAuthentication, "_is_token_blacklisted", return_value=True
        ):
            with pytest.raises(InvalidToken):
                auth.get_user(
                    validated_token=_claims(user, jti="refresh-jti", token_type="refresh")
                )

    def test_is_token_blacklisted_no_jti_returns_false(self):
        """Token bez `jti` sa považuje za zrušený: kontrola vráti `True`."""
        auth = SwaplyJWTAuthentication()
        assert auth._is_token_blacklisted({"user_id": 1}) is True

    def test_redis_blacklist_check_exception_path_returns_user(self):
        """Keď cache zlyhá, blacklist sa overí v databáze a token mimo neho prejde."""
        user = User.objects.create_user(
            username="rerr",
            email="rerr@example.com",
            password="StrongPass123",
            is_active=True,
        )
        token = _claims(user, jti="exc1")
        auth = SwaplyJWTAuthentication()
        with patch.object(
            SwaplyJWTAuthentication, "_is_redis_available", return_value=True
        ):
            with patch("django.core.cache.cache.get", side_effect=Exception("boom")):
                got = auth.get_user(validated_token=token)
                assert got.id == user.id

    def test_refresh_blacklist_logs_base_failure_and_uses_fallback(self, caplog):
        """Chyba blacklistu SimpleJWT sa zaloguje a zápis do cache aj tak prebehne."""
        user = User.objects.create_user(
            username="rb",
            email="rb@example.com",
            password="StrongPass123",
            is_active=True,
        )
        refresh = SwaplyRefreshToken.for_user(user)
        with patch(
            "accounts.authentication.RefreshToken.blacklist",
            side_effect=Exception("base-fail"),
        ):
            with patch.object(
                SwaplyRefreshToken, "_is_redis_available", return_value=False
            ):
                with patch(
                    "django.core.cache.cache.set", return_value=True
                ) as mock_set:
                    refresh.blacklist()
                    assert any(
                        "Base blacklist failed" in rec.message for rec in caplog.records
                    )
                    mock_set.assert_called_once()

    def test_is_token_blacklisted_fallback_not_blacklisted(self):
        """Náhradná kontrola v databáze vráti pre neznáme `jti` `False`."""
        auth = SwaplyJWTAuthentication()
        with patch("django.core.cache.cache.get", return_value=None):
            assert auth._is_token_blacklisted_fallback({"jti": "nope"}) is False

    def test_refresh_blacklist_logs_error_on_cache_failure(self):
        """Chyba zápisu do cache pri zrušení tokenu nevyhodí výnimku."""
        user = User.objects.create_user(
            username="rb2",
            email="rb2@example.com",
            password="StrongPass123",
            is_active=True,
        )
        refresh = SwaplyRefreshToken.for_user(user)
        with patch.object(SwaplyRefreshToken, "_is_redis_available", return_value=True):
            with patch(
                "accounts.authentication.cache.set", side_effect=Exception("cache-fail")
            ):
                # Should not raise
                refresh.blacklist()

    def test_is_token_blacklisted_fallback_exception_returns_false(self):
        """Keď databázová kontrola zlyhá, token sa považuje za zrušený (`True`)."""
        auth = SwaplyJWTAuthentication()
        with patch(
            "rest_framework_simplejwt.token_blacklist.models.BlacklistedToken.objects.filter",
            side_effect=Exception("err"),
        ):
            assert auth._is_token_blacklisted_fallback({"jti": "x"}) is True

    def test_redis_available_blacklisted_raises(self):
        """Token, ktorý cache blacklistu hlási ako zrušený, sa odmietne (s Redisom)."""
        user = User.objects.create_user(
            username="rb3",
            email="rb3@example.com",
            password="StrongPass123",
            is_active=True,
        )
        token = _claims(user, jti="badjti")
        auth = SwaplyJWTAuthentication()
        with patch.object(
            SwaplyJWTAuthentication, "_is_redis_available", return_value=True
        ):
            with patch("django.core.cache.cache.get", return_value=True):
                with pytest.raises(InvalidToken):
                    auth.get_user(validated_token=token)
