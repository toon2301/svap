"""Jednorazovo vypne odbery push bez väzby na reláciu (nález 485)."""

from django.db import migrations


def deactivate_unbound_subscriptions(apps, schema_editor):
    """Doterajšie odbery sa nedajú priradiť relácii, preto sa vypnú; potvrdené zariadenie sa zaregistruje znova."""
    Subscription = apps.get_model("accounts", "WebPushSubscription")
    Subscription.objects.using(schema_editor.connection.alias).filter(
        session_id__isnull=True, is_active=True
    ).update(is_active=False)


class Migration(migrations.Migration):
    """Dátová migrácia je oddelená od schémy; spätne nič neobnovuje."""

    dependencies = [("accounts", "0128_webpush_session_binding")]

    operations = [
        migrations.RunPython(deactivate_unbound_subscriptions, migrations.RunPython.noop),
    ]
