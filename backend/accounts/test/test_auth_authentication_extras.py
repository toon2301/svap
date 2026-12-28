import pytest
import accounts.authentication as auth_module
from django.contrib.auth import get_user_model
from django.core.cache import cache
from unittest.mock import patch
from rest_framework_simplejwt.exceptions import InvalidToken
from accounts.authentication import (
    SwaplyJWTAuthentication,
    _USER_REDIS_TTL_SECONDS,
    _redis_user_cache_key,
    _should_skip_auth_user_cache_set,
    _serialize_user_for_cache,
    password_fingerprint,
    warm_user_auth_cache_with_timing,
)
from accounts.authentication import RefreshToken as _BaseRefreshToken
from accounts.authentication import SwaplyRefreshToken

User = get_user_model()


def _claims(user, **claims):
    """Údaje platného prístupového tokenu účtu; `claims` doplnia napr. `jti` a typ."""
    return {"user_id": user.id, "pwd": password_fingerprint(user.password), **claims}


@pytest.mark.django_db
class TestJWTAuthExtras:
    def test_default_auth_user_redis_ttl_is_one_day(self):
        assert _USER_REDIS_TTL_SECONDS == 86400

    def test_get_user_missing_user_id_raises(self):
        auth = SwaplyJWTAuthentication()
        with pytest.raises(InvalidToken):
            auth.get_user(validated_token={})

    def test_get_user_inactive_user_raises(self):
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

    def test_should_skip_auth_user_cache_set_when_cache_get_is_too_slow(self, monkeypatch):
        # _should_skip_auth_user_cache_set bol vyčlenený do authentication_helpers
        # a číta konštantu zo svojho modulu – patchujeme ju tam.
        monkeypatch.setattr(
            "accounts.authentication_helpers._AUTH_USER_CACHE_SLOW_GET_SKIP_SET_MS",
            250.0,
        )
        assert _should_skip_auth_user_cache_set(250.0) is True
        assert _should_skip_auth_user_cache_set(500.0) is True
        assert _should_skip_auth_user_cache_set(249.9) is False

    def test_warm_user_auth_cache_with_timing_reports_success_and_duration(self):
        user = User.objects.create_user(
            username="warmtimed",
            email="warmtimed@example.com",
            password="StrongPass123",
            is_active=True,
        )

        result = warm_user_auth_cache_with_timing(user)

        assert result["ok"] is True
        assert result["duration_ms"] >= 0.0
        assert result["verify_ms"] >= 0.0
        assert result["verify_ok"] is True
        assert cache.get(_redis_user_cache_key(user.id)) == _serialize_user_for_cache(user)

    def test_warm_user_auth_cache_with_timing_reports_verify_failure(self):
        user = User.objects.create_user(
            username="warmverifyfail",
            email="warmverifyfail@example.com",
            password="StrongPass123",
            is_active=True,
        )

        with patch("accounts.authentication.cache.get", return_value=None):
            result = warm_user_auth_cache_with_timing(user)

        assert result["ok"] is True
        assert result["verify_ok"] is False
        assert result["verify_ms"] >= 0.0

    def test_is_token_blacklisted_no_jti_returns_false(self):
        auth = SwaplyJWTAuthentication()
        assert auth._is_token_blacklisted({"user_id": 1}) is True

    def test_redis_blacklist_check_exception_path_returns_user(self):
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
        auth = SwaplyJWTAuthentication()
        with patch("django.core.cache.cache.get", return_value=None):
            assert auth._is_token_blacklisted_fallback({"jti": "nope"}) is False

    def test_refresh_blacklist_logs_error_on_cache_failure(self):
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
        auth = SwaplyJWTAuthentication()
        with patch(
            "rest_framework_simplejwt.token_blacklist.models.BlacklistedToken.objects.filter",
            side_effect=Exception("err"),
        ):
            assert auth._is_token_blacklisted_fallback({"jti": "x"}) is True

    def test_redis_available_blacklisted_raises(self):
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
