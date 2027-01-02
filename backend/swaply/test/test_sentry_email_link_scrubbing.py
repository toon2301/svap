"""Udalosti Sentry nesmú niesť tokeny z e-mailových odkazov (nález 508).

Testy púšťajú skutočné hooky zo `settings.py` cez skutočný klient SDK s vlastným transportom, takže prejdú
aj serializáciou, ktorú SDK robí pred `before_send`.
"""

import json

import pytest
import sentry_sdk
from sentry_sdk.transport import Transport

from swaply.test.test_settings_runtime import load_settings_with_env

TAJNE = "TAJNY-TOKEN-7f3a9c"


class _ZachytavaciTransport(Transport):
    """Transport, ktorý udalosti nikam neposiela, len si ich zapamätá."""

    def __init__(self):
        """Prázdny zoznam zachytených udalostí."""
        super().__init__()
        self.udalosti = []

    def capture_envelope(self, envelope):
        """Zapamätá si chybovú udalosť alebo transakciu z obálky."""
        udalost = envelope.get_event() or envelope.get_transaction_event()
        if udalost is not None:
            self.udalosti.append(udalost)


@pytest.fixture
def nastavenia(monkeypatch):
    """Čerstvo načítané `settings.py` bez DSN, aby sa SDK neinicializovalo."""
    return load_settings_with_env(monkeypatch, {"DEBUG": "True", "SECRET_KEY": "dev-secret", "SENTRY_DSN": None})


def _zachyt(nastavenia, akcia):
    """Spustí `akcia` s klientom, ktorý používa hooky z nastavení, a vráti odoslané udalosti ako text."""
    transport = _ZachytavaciTransport()
    klient = sentry_sdk.Client(
        dsn="https://kluc@sentry.example.invalid/1",
        transport=transport,
        before_send=nastavenia._sentry_before_send,
        before_send_transaction=nastavenia._sentry_before_send_transaction,
        default_integrations=False,
        auto_enabling_integrations=False,
        traces_sample_rate=1.0,
    )
    with sentry_sdk.isolation_scope(), sentry_sdk.new_scope() as scope:
        scope.set_client(klient)
        scope.add_event_processor(_pridaj_poziadavku)
        akcia(scope)
        klient.flush()
    assert transport.udalosti, "udalosť sa neodoslala"
    return json.dumps(transport.udalosti)


def _pridaj_poziadavku(udalost, hint):
    """Údaje požiadavky, aké do udalosti pridáva integrácia Django."""
    udalost["request"] = {
        "url": f"https://api.example.com/api/auth/verify-email/?token={TAJNE}",
        "query_string": f"token={TAJNE}",
        "headers": {
            "Referer": f"https://example.com/reset-password/MQ/{TAJNE}/",
            "User-Agent": "pytest",
        },
    }
    return udalost


def test_chybova_udalost_nenesie_token(nastavenia):
    """Správa, breadcrumbs, značky, extra ani hlavička Referer token neobsahujú."""

    def akcia(scope):
        """Udalosť s tokenom na všetkých miestach, kam ho môže dať chyba v pohľade."""
        sentry_sdk.add_breadcrumb(category="django.request", message=f"Not Found: /api/auth/password-reset/MQ/{TAJNE}/")
        sentry_sdk.add_breadcrumb(category="http", data={"url": f"/verify-email#token={TAJNE}"})
        scope.set_tag("http.route", f"/api/auth/password-reset-verify/MQ/{TAJNE}/")
        scope.set_extra("request_path", f"/api/auth/password-reset/MQ/{TAJNE}/")
        sentry_sdk.capture_exception(ValueError(f"zlá adresa https://example.com/verify-email?token={TAJNE}&a=1"))

    odoslane = _zachyt(nastavenia, akcia)

    assert TAJNE not in odoslane
    assert "Referer" not in odoslane
    assert ":token" in odoslane
    assert "pytest" in odoslane


def test_transakcia_nenesie_token(nastavenia):
    """Názov transakcie, cesty v spanoch ani ich dáta token neobsahujú."""

    def akcia(scope):
        """Transakcia pre požiadavku na starú cestu s tokenom v adrese."""
        with sentry_sdk.start_transaction(name=f"/api/auth/password-reset/MQ/{TAJNE}/", op="http.server") as transakcia:
            with transakcia.start_child(op="http.client", name=f"GET /api/auth/verify-email/?token={TAJNE}") as span:
                span.set_data("url", f"https://example.com/reset-password/MQ/{TAJNE}/")
                span.set_data("http.query", f"token={TAJNE}")
                span.set_data("http.fragment", f"#uid=MQ&token={TAJNE}")

    assert TAJNE not in _zachyt(nastavenia, akcia)


@pytest.mark.parametrize(
    "text",
    [
        "https://x/api/auth/verify-email/?token={t}",
        "token={t}",
        "https://x/verify-email#token={t}",
        "https://x/reset-password#uid=MQ&token={t}",
        # HTML telo e-mailu o obnove hesla má v adrese `&` zapísaný ako entitu.
        '<a href="https://x/reset-password#uid=MQ&amp;token={t}">Resetovať heslo</a>',
        "https://x/reset-password/MQ/{t}/",
        "/api/auth/password-reset/MQ/{t}/",
        "Internal Server Error: /api/auth/password-reset-verify/MQ/{t}/",
        "https://x/verify-email?a=1&token={t}&b=2",
    ],
)
def test_vzory_s_tokenom_sa_zamaskuju(nastavenia, text):
    """Každý tvar odkazu, ktorý sa môže objaviť v texte udalosti, príde o token."""
    udalost = nastavenia._sentry_before_send({"message": text.replace("{t}", TAJNE)}, {})

    assert TAJNE not in udalost["message"]
    assert ":token" in udalost["message"]


@pytest.mark.parametrize(
    "text",
    [
        "/api/auth/password-reset/{uidb64}/{token}/",
        "/reset-password/[uidb64]/[token]",
        "/api/auth/password-reset/check/",
        "/api/auth/password-reset/confirm/",
        "/api/auth/password-reset/",
        "?next=1&csrftoken=abc",
        "/reset-password",
    ],
)
def test_vzory_bez_tokenu_sa_nemenia(nastavenia, text):
    """Šablóny ciest a iné parametre ostávajú čitateľné na ladenie."""
    assert nastavenia._sentry_before_send({"message": text}, {})["message"] == text
