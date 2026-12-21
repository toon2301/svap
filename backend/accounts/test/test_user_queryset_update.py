"""Testy pre UserQuerySet.update() – bezpečnostná poistka pri hromadnej (de)aktivácii (nález 349).

QuerySet.update() na rozdiel od save() nevyvolá post_save signál – bez tejto
poistky by auth cache aj refresh tokeny deaktivovaného účtu ostali platné až
do vypršania TTL, keby niekto v budúcnosti použil hromadný update namiesto
anonymize_user (ktorý ide cez save() a rieši si to sám).
"""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model

User = get_user_model()


def _make_user(**kwargs):
    defaults = dict(
        username="queryset1",
        email="queryset1@example.com",
        password="StrongPass123",
    )
    defaults.update(kwargs)
    return User.objects.create_user(**defaults)


@pytest.mark.django_db
class TestUserQuerySetUpdate:
    def test_non_is_active_update_skips_side_effects(self):
        """ensure_slug() a podobné interné update() volania bez is_active
        nesmú spúšťať blacklist ani cache invalidáciu (žiadna zbytočná réžia)."""
        user = _make_user()

        with patch("accounts.models.user.blacklist_user_tokens") as mock_bl, patch(
            "accounts.models.user.schedule_auth_cache_invalidation"
        ) as mock_cache:
            User.objects.filter(pk=user.pk).update(slug="ine-ako-bolo")

        mock_bl.assert_not_called()
        mock_cache.assert_not_called()

    def test_deactivation_blacklists_and_invalidates_cache(self):
        user = _make_user()

        with patch("accounts.models.user.blacklist_user_tokens") as mock_bl, patch(
            "accounts.models.user.schedule_auth_cache_invalidation"
        ) as mock_cache:
            rows = User.objects.filter(pk=user.pk).update(is_active=False)

        assert rows == 1
        mock_bl.assert_called_once_with(user.pk)
        mock_cache.assert_called_once_with(user.pk)

    def test_reactivation_invalidates_cache_but_does_not_blacklist(self):
        user = _make_user(is_active=False)

        with patch("accounts.models.user.blacklist_user_tokens") as mock_bl, patch(
            "accounts.models.user.schedule_auth_cache_invalidation"
        ) as mock_cache:
            User.objects.filter(pk=user.pk).update(is_active=True)

        mock_bl.assert_not_called()
        mock_cache.assert_called_once_with(user.pk)

    def test_bulk_update_covers_every_matched_pk(self):
        u1 = _make_user(username="bulk1", email="bulk1@example.com")
        u2 = _make_user(username="bulk2", email="bulk2@example.com")

        with patch("accounts.models.user.blacklist_user_tokens") as mock_bl, patch(
            "accounts.models.user.schedule_auth_cache_invalidation"
        ) as mock_cache:
            rows = User.objects.filter(pk__in=[u1.pk, u2.pk]).update(is_active=False)

        assert rows == 2
        assert {c.args[0] for c in mock_bl.call_args_list} == {u1.pk, u2.pk}
        assert {c.args[0] for c in mock_cache.call_args_list} == {u1.pk, u2.pk}

    def test_empty_queryset_is_noop(self):
        with patch("accounts.models.user.blacklist_user_tokens") as mock_bl, patch(
            "accounts.models.user.schedule_auth_cache_invalidation"
        ) as mock_cache:
            rows = User.objects.filter(pk=0).update(is_active=False)

        assert rows == 0
        mock_bl.assert_not_called()
        mock_cache.assert_not_called()

    def test_deactivation_registers_oncommit_cache_invalidation(
        self, django_capture_on_commit_callbacks
    ):
        """Reálny (nemockovaný) schedule_auth_cache_invalidation – beží až po
        commite, nie priamo (rovnaký dôvod ako nález 453)."""
        user = _make_user()

        with patch(
            "accounts.authentication_helpers.invalidate_user_auth_cache"
        ) as mock_invalidate:
            with django_capture_on_commit_callbacks(execute=True):
                User.objects.filter(pk=user.pk).update(is_active=False)
            mock_invalidate.assert_called_once_with(user.pk)

    def test_create_user_and_create_superuser_still_work(self):
        """UserManager.from_queryset(UserQuerySet) nesmie stratiť metódy UserManager."""
        user = User.objects.create_user(
            username="plainuser", email="plainuser@example.com", password="StrongPass123"
        )
        assert user.is_active is True
        assert user.is_staff is False

        admin = User.objects.create_superuser(
            username="adminuser", email="adminuser@example.com", password="StrongPass123"
        )
        assert admin.is_staff is True
        assert admin.is_superuser is True
