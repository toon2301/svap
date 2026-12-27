import os
import types
import importlib.util
from pathlib import Path
import random
import string
from unittest.mock import Mock
import pytest


_TEST_ENV_KEYS = {
    "OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS",
    "ALLOWED_HOSTS",
    "BACKEND_ORIGIN",
    "BUG_REPORT_ADMIN_ORIGIN",
    "BUG_REPORT_EMAIL",
    "BUG_REPORT_NOTIFICATION_STALE_CLAIM_SECONDS",
    "CACHE_IGNORE_EXCEPTIONS",
    "CACHE_KEY_PREFIX",
    "CACHE_REDIS_MAX_CONNECTIONS",
    "CACHE_REDIS_URL",
    "CACHE_RETRY_ON_TIMEOUT",
    "CACHE_SOCKET_CONNECT_TIMEOUT",
    "CACHE_SOCKET_TIMEOUT",
    "CELERY_BROKER_URL",
    "CELERY_REDIS_URL",
    "CELERY_RESULT_BACKEND",
    "CHANNELS_REDIS_URL",
    "DATABASE_URL",
    "DB_DISABLE_SERVER_SIDE_CURSORS",
    "DEBUG",
    "DEFAULT_FROM_EMAIL",
    "EMAIL_BACKEND",
    "RESEND_API_KEY",
    "LOG_TO_STDOUT",
    "REDIS_URL",
    "SECRET_KEY",
    "SENTRY_DSN",
    "SENTRY_ENVIRONMENT",
    "SENTRY_RELEASE",
    "SENTRY_TRACES_SAMPLE_RATE",
    "SITE_DOMAIN",
    "SUPPORT_EMAIL",
    "RAILWAY_GIT_COMMIT_SHA",
    "VERCEL_GIT_COMMIT_SHA",
    "PYTHON_DOTENV_DISABLED",
}


def load_settings_with_env(monkeypatch, env_overrides: dict):
    for key in _TEST_ENV_KEYS:
        if key not in env_overrides:
            monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("PYTHON_DOTENV_DISABLED", "1")
    for k, v in env_overrides.items():
        if v is None:
            monkeypatch.delenv(k, raising=False)
        else:
            monkeypatch.setenv(k, str(v))
    # Load settings.py into a fresh module name to avoid touching Django's loaded settings
    base_dir = Path(__file__).resolve().parents[1]
    settings_path = base_dir / "settings.py"
    mod_name = "temp_settings_" + "".join(random.choices(string.ascii_lowercase, k=6))
    spec = importlib.util.spec_from_file_location(mod_name, settings_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def test_sentry_is_not_initialized_without_dsn(monkeypatch):
    init_mock = Mock()
    monkeypatch.setattr("sentry_sdk.init", init_mock)

    load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev-secret",
            "SENTRY_DSN": None,
        },
    )

    init_mock.assert_not_called()


def test_sentry_uses_env_configuration_when_dsn_is_set(monkeypatch):
    """Pri nastavenom DSN sa Sentry inicializuje hodnotami z prostredia a s vypnutým
    zberom citlivého kontextu (`send_default_pii`, `include_local_variables`,
    `max_request_body_size`, nález 418)."""
    init_mock = Mock()
    monkeypatch.setattr("sentry_sdk.init", init_mock)

    load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev-secret",
            "SENTRY_DSN": "https://public@example.com/1",
            "SENTRY_ENVIRONMENT": "staging",
            "SENTRY_RELEASE": "swaply@abc123",
            "SENTRY_TRACES_SAMPLE_RATE": "0.25",
        },
    )

    init_mock.assert_called_once()
    _, kwargs = init_mock.call_args
    assert kwargs["dsn"] == "https://public@example.com/1"
    assert kwargs["environment"] == "staging"
    assert kwargs["release"] == "swaply@abc123"
    assert kwargs["send_default_pii"] is False
    assert kwargs["include_local_variables"] is False
    assert kwargs["max_request_body_size"] == "never"
    assert kwargs["traces_sample_rate"] == 0.2
    assert callable(kwargs["before_send_transaction"])
    assert len(kwargs["integrations"]) == 1
    assert kwargs["integrations"][0].cache_spans is True


def test_sentry_release_falls_back_to_railway_commit(monkeypatch):
    init_mock = Mock()
    monkeypatch.setattr("sentry_sdk.init", init_mock)

    load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev-secret",
            "SENTRY_DSN": "https://public@example.com/1",
            "RAILWAY_GIT_COMMIT_SHA": "railway-sha",
        },
    )

    _, kwargs = init_mock.call_args
    assert kwargs["release"] == "railway-sha"


def test_sentry_transaction_sanitizer_removes_sensitive_request_data(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev-secret",
            "SENTRY_DSN": None,
        },
    )

    event = {
        "transaction": "https://api.example.com/api/users/123/?email=test@example.com",
        "request": {
            "url": "https://api.example.com/api/users/123/?token=secret",
            "query_string": "token=secret",
            "cookies": {"sessionid": "secret"},
            "data": {"password": "secret"},
            "headers": {
                "Authorization": "Bearer secret",
                "X-CSRFToken": "secret",
                "User-Agent": "pytest",
            },
        },
        "spans": [
            {
                "op": "http.client",
                "description": "https://api.example.com/api/offers/42/?q=secret",
            },
            {
                "op": "db",
                "description": "SELECT * FROM accounts_user",
            },
            {
                "op": "cache.get",
                "description": "blacklist_sensitive-jti",
                "data": {
                    "cache.key": "blacklist_sensitive-jti",
                    "cache.hit": True,
                    "network.peer.address": "redis://cache.example.com/1",
                },
            },
            {
                "op": "db.redis",
                "description": "GET blacklist_sensitive-jti",
                "data": {
                    "db.redis.key": "blacklist_sensitive-jti",
                    "db.system": "redis",
                    "redis.command": "GET blacklist_sensitive-jti",
                    "redis.commands": {
                        "count": 1,
                        "first_ten": ["GET blacklist_sensitive-jti"],
                    },
                },
                "tags": {"redis.key": "blacklist_sensitive-jti"},
            },
        ],
    }

    sanitized = mod._sentry_before_send_transaction(event, {})

    assert sanitized["transaction"] == "/api/users/:id/"
    assert sanitized["request"]["url"] == "/api/users/:id/"
    assert "query_string" not in sanitized["request"]
    assert "cookies" not in sanitized["request"]
    assert "data" not in sanitized["request"]
    assert "Authorization" not in sanitized["request"]["headers"]
    assert "X-CSRFToken" not in sanitized["request"]["headers"]
    assert sanitized["request"]["headers"]["User-Agent"] == "pytest"
    assert sanitized["spans"][0]["description"] == "/api/offers/:id/"
    assert sanitized["spans"][1]["description"] == "SELECT * FROM accounts_user"
    assert sanitized["spans"][2]["description"] == "cache.get"
    assert "cache.key" not in sanitized["spans"][2]["data"]
    assert sanitized["spans"][2]["data"]["cache.hit"] is True
    assert sanitized["spans"][3]["description"] == "redis.get"
    assert "db.redis.key" not in sanitized["spans"][3]["data"]
    assert "redis.commands" not in sanitized["spans"][3]["data"]
    assert "redis.key" not in sanitized["spans"][3]["tags"]
    assert sanitized["spans"][3]["data"]["redis.command"] == "GET"


def test_sentry_chybova_udalost_nenesie_tokeny_z_hlaviciek(monkeypatch):
    """Platí aj pre udalosť zo zlyhaného presunu väzby push; ostatné údaje ostávajú na ladenie."""
    mod = load_settings_with_env(
        monkeypatch,
        {"DEBUG": "True", "SECRET_KEY": "dev-secret", "SENTRY_DSN": None},
    )
    event = {
        "level": "error",
        "request": {
            "url": "https://api.example.com/api/token/refresh/",
            "headers": {
                "Authorization": "Bearer secret",
                "Cookie": "refresh_token=secret",
                "X-Csrftoken": "secret",
                "User-Agent": "pytest",
            },
        },
    }

    sanitized = mod._sentry_before_send(event, {})

    assert sanitized["request"]["headers"] == {"User-Agent": "pytest"}
    assert sanitized["request"]["url"] == "https://api.example.com/api/token/refresh/"


def test_prod_csrf_and_redis_enforced(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "False",
            "SECRET_KEY": "prod-secret",
            "ALLOWED_HOSTS": "svaply.com,www.svaply.com,api.svaply.com,stunning-inspiration-svap.up.railway.app",
            "RESEND_API_KEY": "re_test_key",
            "DEFAULT_FROM_EMAIL": "info@svaply.com",
            "REDIS_URL": "redis://localhost:6379/0",
            "CACHE_KEY_PREFIX": "swaply",
        },
    )
    assert mod.DEBUG is False
    assert mod.CSRF_ENFORCE_API is True
    assert mod.SECRET_KEY == "prod-secret"
    assert "redis" in mod.CACHES["default"]["BACKEND"]
    assert mod.CACHES["default"]["KEY_PREFIX"] == "swaply"
    assert mod.CACHE_REDIS_URL == "redis://localhost:6379/0"
    assert mod.CACHES["default"]["LOCATION"] == "redis://localhost:6379/0"
    assert mod.CACHES["default"]["OPTIONS"]["SOCKET_TIMEOUT"] == 0.3
    assert mod.CACHES["default"]["OPTIONS"]["SOCKET_CONNECT_TIMEOUT"] == 0.2
    assert mod.CACHES["default"]["OPTIONS"]["IGNORE_EXCEPTIONS"] is True
    assert "baggage" in mod.CORS_ALLOWED_HEADERS
    assert "sentry-trace" in mod.CORS_ALLOWED_HEADERS
    assert (
        mod.CACHES["default"]["OPTIONS"]["CONNECTION_POOL_KWARGS"]["retry_on_timeout"]
        is False
    )


def test_cache_redis_url_takes_precedence_and_applies_cache_options(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "False",
            "SECRET_KEY": "prod-secret",
            "ALLOWED_HOSTS": "svaply.com,www.svaply.com,api.svaply.com,stunning-inspiration-svap.up.railway.app",
            "RESEND_API_KEY": "re_test_key",
            "DEFAULT_FROM_EMAIL": "info@svaply.com",
            "REDIS_URL": "redis://shared.example.com:6379/0",
            "CACHE_REDIS_URL": "redis://cache.example.com:6379/1",
            "CACHE_KEY_PREFIX": "swaply-auth",
            "CACHE_SOCKET_TIMEOUT": "0.45",
            "CACHE_SOCKET_CONNECT_TIMEOUT": "0.15",
            "CACHE_IGNORE_EXCEPTIONS": "0",
            "CACHE_RETRY_ON_TIMEOUT": "1",
            "CACHE_REDIS_MAX_CONNECTIONS": "123",
        },
    )
    assert mod.CACHE_REDIS_URL == "redis://cache.example.com:6379/1"
    assert mod.CACHES["default"]["LOCATION"] == "redis://cache.example.com:6379/1"
    assert mod.CACHES["default"]["KEY_PREFIX"] == "swaply-auth"
    assert mod.CACHES["default"]["OPTIONS"]["SOCKET_TIMEOUT"] == 0.45
    assert mod.CACHES["default"]["OPTIONS"]["SOCKET_CONNECT_TIMEOUT"] == 0.15
    assert mod.CACHES["default"]["OPTIONS"]["IGNORE_EXCEPTIONS"] is False
    assert (
        mod.CACHES["default"]["OPTIONS"]["CONNECTION_POOL_KWARGS"]["retry_on_timeout"]
        is True
    )
    assert (
        mod.CACHES["default"]["OPTIONS"]["CONNECTION_POOL_KWARGS"]["max_connections"]
        == 123
    )


def test_postgres_can_disable_server_side_cursors_for_transaction_pooling(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "False",
            "SECRET_KEY": "prod-secret",
            "ALLOWED_HOSTS": "svaply.com,www.svaply.com,api.svaply.com,stunning-inspiration-svap.up.railway.app",
            "RESEND_API_KEY": "re_test_key",
            "DEFAULT_FROM_EMAIL": "info@svaply.com",
            "DATABASE_URL": "postgresql://user:pass@pgbouncer.railway.internal:6432/railway",
            "DB_DISABLE_SERVER_SIDE_CURSORS": "1",
        },
    )
    assert mod.DATABASES["default"]["ENGINE"] == "django.db.backends.postgresql"
    assert mod.DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] is True


def test_channels_redis_url_takes_precedence_over_shared_redis(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev-secret",
            "REDIS_URL": "redis://shared.example.com:6379/0",
            "CHANNELS_REDIS_URL": "redis://channels.example.com:6379/2",
        },
    )
    assert mod.CHANNELS_REDIS_URL == "redis://channels.example.com:6379/2"
    assert mod.CHANNEL_LAYERS["default"]["CONFIG"]["hosts"] == [
        "redis://channels.example.com:6379/2"
    ]


def test_celery_redis_url_takes_precedence_before_shared_redis(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev-secret",
            "REDIS_URL": "redis://shared.example.com:6379/0",
            "CELERY_REDIS_URL": "redis://celery.example.com:6379/3",
        },
    )
    assert mod.CELERY_REDIS_URL == "redis://celery.example.com:6379/3"
    assert mod.CELERY_BROKER_URL == "redis://celery.example.com:6379/3"
    assert mod.CELERY_RESULT_BACKEND == "redis://celery.example.com:6379/3"


def test_dev_locmem_and_rate_allow_paths(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "REDIS_URL": None,
            "SECRET_KEY": "dev-secret",
        },
    )
    assert mod.DEBUG is True
    assert "locmem" in mod.CACHES["default"]["BACKEND"]
    # In DEBUG block we set RATE_LIMIT_ALLOW_PATHS
    assert hasattr(mod, "RATE_LIMIT_ALLOW_PATHS")


def test_database_url_sqlite_branch(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "DATABASE_URL": "sqlite:///C:/tmp/app.sqlite3",
            "SECRET_KEY": "dev",
        },
    )
    assert mod.DATABASES["default"]["ENGINE"] == "django.db.backends.sqlite3"
    assert mod.DATABASES["default"]["NAME"] == "C:/tmp/app.sqlite3"


def test_allowed_hosts_from_backend_origin(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "True",
            "SECRET_KEY": "dev",
            "BACKEND_ORIGIN": "https://api.example.com",
        },
    )
    assert "api.example.com" in mod.ALLOWED_HOSTS


def test_logging_stdout_mode(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "False",
            "SECRET_KEY": "prod",
            "ALLOWED_HOSTS": "svaply.com,www.svaply.com,api.svaply.com,stunning-inspiration-svap.up.railway.app",
            "RESEND_API_KEY": "re_test_key",
            "DEFAULT_FROM_EMAIL": "info@svaply.com",
            "LOG_TO_STDOUT": "1",
        },
    )
    # expect logger config switched to stdout simple/json handlers
    assert "console_json" in mod.LOGGING.get("handlers", {})


def test_prod_adds_runtime_railway_public_domain_to_allowed_hosts(monkeypatch):
    mod = load_settings_with_env(
        monkeypatch,
        {
            "DEBUG": "False",
            "SECRET_KEY": "prod-secret",
            "ALLOWED_HOSTS": "svaply.com,www.svaply.com,api.svaply.com,stunning-inspiration-svap.up.railway.app",
            "RAILWAY_PUBLIC_DOMAIN": "backend-http-svap.up.railway.app",
            "RESEND_API_KEY": "re_test_key",
            "DEFAULT_FROM_EMAIL": "info@svaply.com",
        },
    )
    assert "backend-http-svap.up.railway.app" in mod.ALLOWED_HOSTS


def test_missing_secret_key_raises_in_prod(monkeypatch):
    # Ak nie je SECRET_KEY a DEBUG=False, settings.py by mal vyhodiť ValueError
    with pytest.raises(ValueError):
        load_settings_with_env(
            monkeypatch,
            {
                "DEBUG": "False",
                "SECRET_KEY": "",
            },
        )


def test_missing_allowed_hosts_raises_in_prod(monkeypatch):
    with pytest.raises(ValueError):
        load_settings_with_env(
            monkeypatch,
            {
                "DEBUG": "False",
                "SECRET_KEY": "prod",
                "ALLOWED_HOSTS": "",
            },
        )


def test_missing_email_envs_raises_in_prod(monkeypatch):
    with pytest.raises(ValueError):
        load_settings_with_env(
            monkeypatch,
            {
                "DEBUG": "False",
                "SECRET_KEY": "prod",
                "ALLOWED_HOSTS": "svaply.com,www.svaply.com,api.svaply.com,stunning-inspiration-svap.up.railway.app",
                "RESEND_API_KEY": "",
                "DEFAULT_FROM_EMAIL": "",
            },
        )


def test_offer_watch_match_claim_setting_defaults_and_accepts_override(monkeypatch):
    from swaply.settings_split import celery_cfg

    monkeypatch.delenv("OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS", raising=False)
    assert importlib.reload(celery_cfg).OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS == 300

    monkeypatch.setenv("OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS", "600")
    assert importlib.reload(celery_cfg).OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS == 600

    monkeypatch.delenv("OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS")
    importlib.reload(celery_cfg)


@pytest.mark.parametrize(
    "invalid_value",
    ["invalid", "59"],
)
def test_offer_watch_match_claim_setting_rejects_invalid_values(
    monkeypatch,
    invalid_value,
):
    from swaply.settings_split import celery_cfg

    monkeypatch.setenv("OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS", invalid_value)
    with pytest.raises(ValueError):
        importlib.reload(celery_cfg)

    monkeypatch.delenv("OFFER_WATCH_MATCH_STALE_CLAIM_SECONDS")
    importlib.reload(celery_cfg)
