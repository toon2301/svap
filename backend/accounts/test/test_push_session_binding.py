"""
Väzba odberu push na reláciu, ktorá ho zaregistrovala (nálezy 485 a 463).

Odber patril účtu, nie relácii, takže po jej konci doručoval ďalej. Registrácia teraz zapíše reláciu (`sid`) a
`jti` jej aktuálneho refresh tokenu z overenej cookie, so spoločným časom s `last_seen_at`.
"""

from django.test import override_settings
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import WebPushSubscription
from accounts.refresh_sessions import SESSION_ID_CLAIM

from .test_push_session import (
    PUSH_SETTINGS,
    _DvaUctyMixin,
    _prihlaseny,
    _registruj,
)


def _claims(client):
    """Obsah refresh cookie klienta."""
    return RefreshToken(client.cookies["refresh_token"].value, verify=False).payload


def _vazba(odber):
    """Uložená väzba odberu na reláciu a to, či zodpovedá poslednej registrácii."""
    return (
        odber.session_id,
        odber.session_jti,
        odber.session_bound_at == odber.last_seen_at,
    )


@override_settings(**PUSH_SETTINGS)
class RegistraciaViazeOdberNaRelaciuTests(_DvaUctyMixin, APITestCase):
    """Uložená relácia je tá, ktorú prehliadač poslal v refresh cookie."""

    def test_registracia_zapise_relaciu_a_aktualny_token(self):
        """Nový odber nesie `sid` aj `jti` cookie a spoločný čas väzby."""
        client = _prihlaseny(self.peter)

        self.assertEqual(_registruj(client, self.peter, "telefon").status_code, 201)

        claims = _claims(client)
        self.assertEqual(
            _vazba(WebPushSubscription.objects.get()),
            (claims[SESSION_ID_CLAIM], claims["jti"], True),
        )

    def test_nova_registracia_toho_isteho_zariadenia_prepise_vazbu(self):
        """Po prihlásení iného účtu patrí odber jeho relácii, nie pôvodnej."""
        _registruj(_prihlaseny(self.peter), self.peter, "telefon")
        janin = _prihlaseny(self.jana)

        self.assertEqual(_registruj(janin, self.jana, "telefon").status_code, 200)

        odber = WebPushSubscription.objects.get()
        claims = _claims(janin)
        self.assertEqual(odber.user_id, self.jana.pk)
        self.assertEqual(_vazba(odber), (claims[SESSION_ID_CLAIM], claims["jti"], True))
