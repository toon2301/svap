"""Push po zmazaní a deaktivácii účtu (nález 465).

Odber nesie endpoint a kľúče zariadenia a doručovanie ho vyberalo len podľa zapnutej preferencie, takže zmazaný
aj deaktivovaný účet ďalej dostával upozornenia na svoj telefón. Zmazanie účtu teraz odbery odstráni a
deaktivovanému účtu sa nedoručuje.
"""

from unittest.mock import patch

from cryptography.fernet import Fernet
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings

from accounts.account_deletion import anonymize_user
from accounts.models import WebPushSubscription
from accounts.services.webpush_delivery import deliver_message_push
from accounts.services.webpush_subscriptions import upsert_web_push_subscription
from accounts.test.push_binding_helpers import nova_relacia
from messaging.models import Conversation, ConversationParticipant, Message

User = get_user_model()


def _ucet(name):
    """Účet, ktorý môže posielať a prijímať správy."""
    return User.objects.create_user(
        username=name, email=f"{name}@example.com", password="StrongPass123"
    )


def _odber(user, zariadenie):
    """Odber push jedného zariadenia účtu."""
    upsert_web_push_subscription(
        user=user,
        endpoint=f"https://push.example.test/subscriptions/{zariadenie}",
        p256dh="p256dh-test-key",
        auth="auth-test-key",
        **nova_relacia(user),
    )


@override_settings(
    WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY=Fernet.generate_key().decode("utf-8"),
    WEB_PUSH_VAPID_PRIVATE_KEY="test-private-key",
    WEB_PUSH_VAPID_SUBJECT="mailto:info@svaply.com",
)
class PushPodlaStavuUctuTests(TestCase):
    """Doručenie správy príjemcovi podľa stavu jeho účtu."""

    def setUp(self):
        """Odosielateľ a príjemca v jednej konverzácii, každý s odberom."""
        cache.clear()
        self.sender = _ucet("push-465-odosielatel")
        self.recipient = _ucet("push-465-prijemca")
        _odber(self.sender, "odosielatel")
        _odber(self.recipient, "prijemca-telefon")
        _odber(self.recipient, "prijemca-pocitac")
        conversation = Conversation.objects.create(created_by=self.sender)
        for user in (self.sender, self.recipient):
            ConversationParticipant.objects.create(conversation=conversation, user=user)
        self.message = Message.objects.create(
            conversation=conversation, sender=self.sender, text="Ahoj"
        )

    def tearDown(self):
        """Vyčistí cache (prítomnosť v konverzácii)."""
        cache.clear()

    def _dorucene(self):
        """Počet zariadení príjemcu, na ktoré by push odišiel."""
        with patch(
            "accounts.services.webpush_delivery.send_web_push_request",
            return_value=object(),
        ) as send:
            deliver_message_push(
                message_id=self.message.id, recipient_user_ids=[self.recipient.id]
            )
        return send.call_count

    def test_aktivny_ucet_dostane_push_na_obe_zariadenia(self):
        """Kontrolný stav: bez zmazania a deaktivácie sa doručí na každé zariadenie."""
        self.assertEqual(self._dorucene(), 2)

    def test_zmazany_ucet_nema_ziadne_odbery(self):
        """Anonymizácia odbery zmaže; cudzie odbery ostanú."""
        anonymize_user(self.recipient)

        self.assertFalse(
            WebPushSubscription.objects.filter(user_id=self.recipient.id).exists()
        )
        self.assertEqual(
            WebPushSubscription.objects.filter(user_id=self.sender.id).count(), 1
        )
        self.assertEqual(self._dorucene(), 0)

    def test_deaktivacia_ulozenim_zastavi_push_a_aktivacia_ho_obnovi(self):
        """Admin odškrtne „aktívny": odbery ostanú, ale nič sa nedoručí."""
        self.assertEqual(self._dorucene(), 2)
        self.recipient.is_active = False
        self.recipient.save(update_fields=["is_active"])

        self.assertEqual(self._dorucene(), 0)

        self.recipient.is_active = True
        self.recipient.save(update_fields=["is_active"])

        self.assertEqual(self._dorucene(), 2)

    def test_hromadna_deaktivacia_cez_update_zastavi_push(self):
        """`update()` neposiela signály, výber príjemcov to musí zachytiť sám."""
        self.assertEqual(self._dorucene(), 2)
        User.objects.filter(pk=self.recipient.pk).update(is_active=False)

        self.assertEqual(self._dorucene(), 0)
