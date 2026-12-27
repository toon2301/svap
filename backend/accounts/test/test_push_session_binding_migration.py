"""Migrácie väzby odberu push na reláciu (nález 485): nové stĺpce a jednorazové vypnutie doterajších odberov."""

import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

MIGRATE_FROM = ("accounts", "0127_alter_user_managers")
MIGRATE_TO = ("accounts", "0129_deactivate_unbound_web_push_subscriptions")


@pytest.fixture
def historical_apps(transactional_db):
    """Vráti schému pred migrácie, potom ju vždy obnoví na najnovšiu."""
    executor = MigrationExecutor(connection)
    latest = executor.loader.graph.leaf_nodes()
    executor.migrate([MIGRATE_FROM])
    apps = executor.loader.project_state([MIGRATE_FROM]).apps
    try:
        yield apps
    finally:
        MigrationExecutor(connection).migrate(latest)


def _odber(apps, user, endpoint_hash, **polia):
    """Odber tak, ako ho ukladal kód pred väzbou na reláciu."""
    return apps.get_model("accounts", "WebPushSubscription").objects.create(
        user=user,
        endpoint_hash=endpoint_hash,
        endpoint_encrypted="e",
        p256dh_encrypted="p",
        auth_encrypted="a",
        **polia,
    )


def test_migracie_vypnu_doterajsie_odbery_a_nechaju_ich_bez_vazby(historical_apps):
    """Aktívny aj vypnutý odber ostane v databáze, žiadny nie je aktívny a väzba je prázdna."""
    user = historical_apps.get_model("accounts", "User").objects.create(
        username="binding-migration", email="binding-migration@example.com"
    )
    aktivny = _odber(historical_apps, user, "1" * 64, is_active=True)
    vypnuty = _odber(historical_apps, user, "2" * 64, is_active=False)

    executor = MigrationExecutor(connection)
    executor.migrate([MIGRATE_TO])

    model = executor.loader.project_state([MIGRATE_TO]).apps.get_model(
        "accounts", "WebPushSubscription"
    )
    riadky = model.objects.filter(pk__in=[aktivny.pk, vypnuty.pk])
    assert [
        (r.is_active, r.session_id, r.session_jti, r.session_bound_at) for r in riadky
    ] == [(False, None, None, None)] * 2
