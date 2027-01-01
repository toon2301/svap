"""
Auditný log nenesie hodnoty z úpravy profilu ani overovací token e-mailu (nález 500).

Zachytávajú sa skutočné riadky loggera ``audit`` cez ``assertLogs``: logger má ``propagate`` vypnuté, takže ``caplog``
by nezachytil nič a tvrdenie „hodnota v zázname nie je“ by prešlo naprázdno.
"""

import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.auth_serializers import EmailVerificationSerializer
from accounts.models import EmailVerification
from swaply.audit_logger import AuditLog

User = get_user_model()

PROFIL_PRED = {
    "first_name": "Aurel",
    "last_name": "Povodny",
    "bio": "povodny-zivotopis-qx",
    "location": "Povodna Lehota",
    "phone": "+421900111222",
    "job_title": "povodny-remeselnik-qx",
    "website": "https://povodny-web-qx.example.com",
    "linkedin": "https://linkedin.com/in/povodny-qx",
    "facebook": "https://facebook.com/povodny-qx",
    "instagram": "https://instagram.com/povodny-qx",
    "youtube": "https://youtube.com/@povodny-qx",
}
PROFIL_PO = {
    "first_name": "Bohumil",
    "last_name": "Zmeneny",
    "bio": "novy-zivotopis-zk",
    "location": "Nova Ves",
    "phone": "+421900333444",
    "job_title": "novy-maliar-zk",
    # Bez schémy: server ju doplní, v zázname nesmie byť ani pôvodná, ani doplnená podoba.
    "website": "novy-web-zk.example.com",
    "linkedin": "https://linkedin.com/in/novy-zk",
    "facebook": "https://facebook.com/novy-zk",
    "instagram": "https://instagram.com/novy-zk",
    "youtube": "https://youtube.com/@novy-zk",
}
PREPINACE_PRED = {"phone_visible": False, "job_title_visible": False}
PREPINACE_PO = {"phone_visible": True, "job_title_visible": True}

# Rozpoznateľné časti všetkých pôvodných aj nových hodnôt.
HODNOTY = [
    "Aurel",
    "Povodny",
    "Povodna Lehota",
    "900111222",
    "povodny-",
    "Bohumil",
    "Zmeneny",
    "Nova Ves",
    "900333444",
    "novy-",
]


@override_settings(AUDIT_LOGGING_ENABLED=True)
class AuditUpravyProfiluTest(APITestCase):
    """Úprava profilu zapíše do auditu len názvy zmenených polí."""

    def setUp(self):
        """Založí účet s vyplneným profilom a prihlási ho."""
        self.user = User.objects.create_user(
            username="audit500",
            email="audit500@example.com",
            password="StrongPass123",
            is_verified=True,
            **PROFIL_PRED,
            **PREPINACE_PRED,
        )
        self.client.force_authenticate(user=self.user)

    def _upravit_a_overit(self):
        """Zmení všetky auditované polia a overí oba záznamy."""
        with self.assertLogs("audit", level="INFO") as zachytene:
            odpoved = self.client.patch(
                reverse("accounts:update_profile"),
                {**PROFIL_PO, **PREPINACE_PO},
                format="json",
            )

        self.assertEqual(odpoved.status_code, 200)
        riadky = [zaznam.getMessage() for zaznam in zachytene.records]
        zmena, akcia = (json.loads(riadok) for riadok in riadky)
        nazvy = sorted([*PROFIL_PO, *PREPINACE_PO])
        self.assertEqual(zmena["log_type"], "data_change")
        self.assertEqual(sorted(zmena["changes"]), nazvy)
        self.assertEqual(zmena["details"], {"changes": zmena["changes"]})
        self.assertEqual(akcia["action"], "profile_update")
        self.assertEqual(sorted(akcia["details"]["changes"]), nazvy)
        for hodnota in HODNOTY:
            self.assertNotIn(hodnota, "\n".join(riadky))

    @override_settings(DEBUG=False)
    def test_v_produkcii_nejde_do_zaznamu_ziadna_hodnota(self):
        """Produkčné nastavenie: v záznamoch nie je žiadna hodnota poľa."""
        self._upravit_a_overit()

    @override_settings(DEBUG=True)
    def test_ani_pri_vyvoji_nejde_do_zaznamu_ziadna_hodnota(self):
        """Pri ``DEBUG`` sa záznam nefiltruje, hodnoty sa preto nesmú doň dostať už pri zdroji."""
        self._upravit_a_overit()

    def test_uprava_profilu_odovzda_logu_len_nazvy(self):
        """Hodnoty sa neposielajú ani do auditnej funkcie, filter v logu je len druhá poistka."""
        with patch("accounts.views.profile.log_profile_update") as log:
            odpoved = self.client.patch(
                reverse("accounts:update_profile"),
                {**PROFIL_PO, **PREPINACE_PO},
                format="json",
            )

        self.assertEqual(odpoved.status_code, 200)
        self.assertEqual(
            sorted(log.call_args.args[1]), sorted([*PROFIL_PO, *PREPINACE_PO])
        )

    def test_zaznam_zmeny_zahodi_hodnoty_od_kazdeho_volajuceho(self):
        """``log_data_change`` so slovníkom s hodnotami aj bez zmien zapíše len názvy."""
        with self.assertLogs("audit", level="INFO") as zachytene:
            AuditLog.log_data_change(
                model_name="UserProfile",
                object_id=1,
                action="update",
                changes={"bio": {"old": "tajne-stare", "new": "tajne-nove"}},
            )
            AuditLog.log_data_change(
                model_name="UserProfile", object_id=1, action="update"
            )

        prvy, druhy = (json.loads(zaznam.getMessage()) for zaznam in zachytene.records)
        self.assertEqual(prvy["changes"], ["bio"])
        self.assertEqual(prvy["details"], {"changes": ["bio"]})
        self.assertNotIn("tajne", zachytene.records[0].getMessage())
        self.assertEqual(druhy["changes"], [])


@override_settings(AUDIT_LOGGING_ENABLED=True)
class AuditOvereniaEmailuTest(APITestCase):
    """Neúspešné overenie e-mailu nezapíše token ani jeho časť."""

    def test_neuspesne_overenie_neulozi_token_ani_jeho_cast(self):
        """Platný token, ktorého overenie zlyhá, sa v zázname neobjaví ani po prvých ôsmich znakoch."""
        user = User.objects.create_user(
            username="overenie500",
            email="overenie500@example.com",
            password="StrongPass123",
        )
        token = str(EmailVerification.objects.create(user=user).token)

        with patch.object(EmailVerificationSerializer, "verify", return_value=False):
            with self.assertLogs("audit", level="INFO") as zachytene:
                odpoved = self.client.post(
                    reverse("accounts:verify_email"), {"token": token}, format="json"
                )

        self.assertEqual(odpoved.status_code, 400)
        self.assertEqual(len(zachytene.records), 1)
        riadok = zachytene.records[0].getMessage()
        self.assertEqual(
            json.loads(riadok)["details"], {"reason": "invalid_or_expired"}
        )
        self.assertNotIn(token[:8], riadok)
