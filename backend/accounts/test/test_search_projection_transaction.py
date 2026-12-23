"""
Chyba synchronizácie projekcie Nástenky nesmie zahodiť uloženie účtu ani karty (nález 468).

Synchronizácia beží v `post_save`, teda vnútri transakcie uloženia. Keď v nej zlyhá SQL, PostgreSQL transakciu
označí ako pokazenú a bez savepointu by ju COMMIT potichu zahodil: volajúci by dostal úspech, ale nič by sa
neuložilo. `TransactionTestCase`, aby sa uloženie potvrdzovalo ako v produkcii; SQLite transakciu po chybe
nepokazí, preto testy bežia len na PostgreSQL (`backend-postgres`).
"""

import unittest
from unittest import mock

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.db import DatabaseError, OperationalError, connection, transaction
from django.db.backends.base.base import BaseDatabaseWrapper
from django.test import TransactionTestCase
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from accounts import search_projection
from accounts.models import DashboardSkillSearchProjection, OfferedSkill

User = get_user_model()

NOVE_HESLO = "Nove-Heslo-468!"


def _pokazeny_zapis_projekcie(**kwargs):
    """Chyba SQL namiesto zápisu projekcie: PostgreSQL po nej označí transakciu ako pokazenú."""
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM neexistujuca_tabulka_468")


@unittest.skipUnless(
    connection.vendor == "postgresql",
    "SQLite po chybe SQL transakciu nepokazí, takže by sa tu neoverilo nič.",
)
class ChybaProjekcieNezahodiUlozenieTests(TransactionTestCase):
    """TransactionTestCase: uloženie sa potvrdí (COMMIT) ako v produkcii."""

    def setUp(self):
        """Používateľ s dvomi kartami, aby chyba prišla uprostred prechodu cez ne."""
        cache.clear()
        self.user = User.objects.create_user(
            username="projekcia468",
            email="projekcia468@example.com",
            password="Stare-Heslo-468!",
            user_type="individual",
        )
        self.skills = [
            OfferedSkill.objects.create(user=self.user, category="Craft", subcategory=f"Karta {number}")
            for number in (1, 2)
        ]

    def test_obnova_hesla_ulozi_nove_heslo_aj_pri_chybe_projekcie(self):
        """Potvrdenie obnovy hesla (plné uloženie účtu) sa potvrdí, hoci synchronizácia kariet zlyhá."""
        url = reverse(
            "accounts:password_reset_confirm",
            kwargs={
                "uidb64": urlsafe_base64_encode(force_bytes(self.user.pk)),
                "token": default_token_generator.make_token(self.user),
            },
        )
        with mock.patch(
            "accounts.search_projection.sync_dashboard_skill_search_projection",
            side_effect=_pokazeny_zapis_projekcie,
        ) as sync:
            response = APIClient().post(url, {"password": NOVE_HESLO}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(sync.call_count, 1)
        self.assertTrue(User.objects.get(pk=self.user.pk).check_password(NOVE_HESLO))

    def test_uprava_karty_cez_api_sa_ulozi_aj_pri_chybe_projekcie(self):
        """Úprava karty (view ukladá vnútri transakcie) sa potvrdí, hoci synchronizácia projekcie zlyhá."""
        karta = self.skills[0]
        client = APIClient()
        client.force_authenticate(user=self.user)
        with mock.patch(
            "accounts.signals.sync_dashboard_skill_search_projection",
            side_effect=_pokazeny_zapis_projekcie,
        ) as sync:
            response = client.patch(
                reverse("accounts:skills_detail", args=[karta.pk]), {"description": "Nový popis"}, format="json"
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(sync.call_count, 1)
        self.assertEqual(OfferedSkill.objects.get(pk=karta.pk).description, "Nový popis")

    def test_mazanie_karty_prebehne_aj_pri_chybe_projekcie(self):
        """`post_delete` karty beží v transakcii mazania; bez savepointu by karta ostala a mazanie „uspelo“."""
        karta = self.skills[0]
        with mock.patch(
            "accounts.signals.sync_dashboard_skill_search_projection",
            side_effect=_pokazeny_zapis_projekcie,
        ):
            karta.delete()

        self.assertFalse(OfferedSkill.objects.filter(subcategory="Karta 1", user=self.user).exists())

    def test_ulozenie_mimo_transakcie_chybu_projekcie_len_zaloguje(self):
        """V režime autocommit sa chyba nevráti volajúcemu, len sa zaloguje typ výnimky."""
        karta = self.skills[0]
        with mock.patch(
            "accounts.signals.sync_dashboard_skill_search_projection",
            side_effect=_pokazeny_zapis_projekcie,
        ):
            with self.assertLogs("swaply", level="WARNING") as logy:
                karta.description = "Mimo transakcie"
                karta.save()

        self.assertIn("ProgrammingError", "\n".join(logy.output))
        self.assertEqual(OfferedSkill.objects.get(pk=karta.pk).description, "Mimo transakcie")

    def test_ked_sa_neda_vratit_savepoint_ulozenie_zlyha_hlasno(self):
        """Django by vonkajšiu transakciu vrátil bez výnimky; volajúci musí dostať chybu, nie tichý úspech."""
        povodny_rollback = BaseDatabaseWrapper.savepoint_rollback
        volania = []

        def rollback_raz_zlyha(spojenie, sid):
            """Prvé vrátenie savepointu zlyhá ako pri rozbitom spojení."""
            volania.append(sid)
            if len(volania) == 1:
                raise OperationalError("savepoint sa nedá vrátiť")
            return povodny_rollback(spojenie, sid)

        with mock.patch(
            "accounts.signals.sync_dashboard_skill_search_projections_for_user",
            side_effect=_pokazeny_zapis_projekcie,
        ), mock.patch.object(BaseDatabaseWrapper, "savepoint_rollback", rollback_raz_zlyha):
            with self.assertRaises(DatabaseError):
                self.user.location = "Trnava"
                self.user.save()

        self.assertNotEqual(User.objects.get(pk=self.user.pk).location, "Trnava")

    def test_chyba_druhej_karty_vrati_celu_synchronizaciu_a_spojenie_ostane_pouzitelne(self):
        """Chyba uprostred prechodu vráti len projekciu; uloženie aj ďalšie dotazy v tej istej transakcii prejdú."""
        DashboardSkillSearchProjection.objects.filter(user=self.user).update(user_location="Pôvodné")
        povodny_zapis = search_projection.sync_dashboard_skill_search_projection
        volania = []

        def druha_zlyha(**kwargs):
            """Prvá karta sa zapíše, druhá zlyhá."""
            volania.append(kwargs)
            if len(volania) == 1:
                return povodny_zapis(**kwargs)
            return _pokazeny_zapis_projekcie()

        with mock.patch(
            "accounts.search_projection.sync_dashboard_skill_search_projection", side_effect=druha_zlyha
        ):
            with transaction.atomic():
                self.user.location = "Trnava"
                self.user.save()
                # Po chybe musí ísť v tej istej transakcii ďalší dotaz.
                self.assertEqual(User.objects.get(pk=self.user.pk).location, "Trnava")

        self.assertEqual(len(volania), 2)
        self.assertEqual(User.objects.get(pk=self.user.pk).location, "Trnava")
        self.assertEqual(
            set(
                DashboardSkillSearchProjection.objects.filter(user=self.user).values_list("user_location", flat=True)
            ),
            {"Pôvodné"},
        )
