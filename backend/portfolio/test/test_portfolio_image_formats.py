"""Fotky portfólia: BMP a TIFF sa neprijmú ani pri nahrávaní (nález 193).

Pillow BMP a TIFF pozná a kontrola podpisu ich rozpoznáva, no aplikácia ich neprijíma (správa by ich uložila bez
odstránenia metadát, aj polohy GPS). Pri portfóliu to musí platiť na troch miestach: pri `upload-init` a
`upload-complete` podľa prípony a pri `upload-complete` aj podľa skutočného obsahu (BMP alebo TIFF schovaný pod `.jpg` či
`.png`), so SafeSearch aj bez neho. Doteraz to testy portfólia nepokrývali, pokrývali len ponuky
(`accounts/test/test_staged_upload_formats.py`). Testy používajú skutočné nastavenie povolených prípon, nie zúžený zoznam.
"""

from __future__ import annotations

import io
from unittest import mock

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from portfolio.image_processing import process_portfolio_image_record
from portfolio.models import PortfolioImage, PortfolioItem
from swaply.test.image_samples import make_image

User = get_user_model()

BUCKET = "test-bucket"
DENIED_FORMATS = ("BMP", "TIFF")
DENIED_FILENAMES = ("work.bmp", "work.tif", "work.tiff", "foto.png.bmp")
DENIED_KEY_EXTENSIONS = (".bmp", ".tif", ".tiff")
ALLOWED_EXTENSIONS_FOR_HIDING = (".jpg", ".png")


@pytest.fixture
def portfolio_upload(db, settings):
    """Majiteľ s položkou portfólia a postupy: init, dokončenie nahrávania (S3 a SafeSearch sú podvrhnuté)."""
    settings.AWS_STORAGE_BUCKET_NAME = BUCKET
    owner = User.objects.create_user(
        username="portfolio-formats-owner",
        email="portfolio-formats-owner@example.com",
        is_verified=True,
    )
    item = PortfolioItem.objects.create(
        owner=owner, title="Obklady", category="Remeslo", description="Kúpeľňa"
    )
    client = APIClient()
    client.force_authenticate(user=owner)

    def init(filename: str):
        """Zavolá `upload-init` s daným názvom súboru; vráti odpoveď a podvrhnutý S3 klient."""
        s3 = mock.MagicMock()
        with mock.patch("portfolio.image_views._get_s3_client", return_value=s3):
            response = client.post(
                reverse("accounts:portfolio_image_upload_init", args=[item.id]),
                {
                    "filename": filename,
                    "content_type": "image/jpeg",
                    "size_bytes": 1000,
                },
                format="json",
            )
        return response, s3

    def complete(fmt: str, extension: str, capture_on_commit):
        """Nahrá súbor daného formátu pod kľúč s príponou a zavolá `upload-complete`.

        Vráti odpoveď, kľúč, S3 klienta, volania mazania staging objektu a zaradenie úlohy na pozadí.
        """
        key = f"uploads/portfolio/{item.id}/staged{extension}"
        s3 = mock.MagicMock()
        s3.head_object.return_value = {
            "ContentLength": 1000,
            "ContentType": "image/jpeg",
        }
        s3.get_object.side_effect = lambda **kwargs: {
            "Body": io.BytesIO(make_image(fmt))
        }
        with (
            mock.patch("portfolio.image_views._get_s3_client", return_value=s3),
            mock.patch("swaply.staged_image_moderation._s3_client", return_value=s3),
            mock.patch("swaply.image_moderation.check_image_safety"),
            mock.patch("portfolio.image_views.delete_storage_keys") as delete,
            mock.patch(
                "swaply.tasks.portfolio_images.process_portfolio_image.delay"
            ) as enqueue,
        ):
            with capture_on_commit(execute=True):
                response = client.post(
                    reverse("accounts:portfolio_image_upload_complete", args=[item.id]),
                    {"key": key, "filename": f"foto{extension}"},
                    format="json",
                )
        return response, key, s3, delete, enqueue

    return item, init, complete


@pytest.mark.parametrize("filename", DENIED_FILENAMES)
def test_upload_init_rejects_bmp_and_tiff_by_extension(portfolio_upload, filename):
    """`upload-init` odmietne BMP aj TIFF podľa prípony (aj `foto.png.bmp`): HTTP 400, nič sa nepripraví ani nevznikne."""
    item, init, _complete = portfolio_upload

    response, s3 = init(filename)

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert response.data["error_code"] == "image_invalid_type"
    s3.generate_presigned_post.assert_not_called()
    assert not PortfolioImage.objects.filter(item=item).exists()


@pytest.mark.parametrize("extension", DENIED_KEY_EXTENSIONS)
def test_upload_complete_rejects_denied_key_extension(
    portfolio_upload, django_capture_on_commit_callbacks, extension
):
    """`upload-complete` odmietne kľúč s príponou BMP alebo TIFF ešte pred čítaním z úložiska a bez záznamu."""
    item, _init, complete = portfolio_upload

    response, _key, s3, _delete, enqueue = complete(
        "BMP", extension, django_capture_on_commit_callbacks
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert response.data["error_code"] == "image_invalid_type"
    s3.head_object.assert_not_called()
    enqueue.assert_not_called()
    assert not PortfolioImage.objects.filter(item=item).exists()


@pytest.mark.parametrize("extension", ALLOWED_EXTENSIONS_FOR_HIDING)
@pytest.mark.parametrize("fmt", DENIED_FORMATS)
def test_safesearch_on_rejects_denied_format_hidden_under_allowed_extension(
    settings, portfolio_upload, django_capture_on_commit_callbacks, fmt, extension
):
    """So SafeSearch sa BMP či TIFF pod `.jpg` alebo `.png` odmietne hneď: HTTP 400, žiadny záznam, staging sa zmaže."""
    settings.SAFESEARCH_ENABLED = True
    item, _init, complete = portfolio_upload

    response, key, _s3, delete, enqueue = complete(
        fmt, extension, django_capture_on_commit_callbacks
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    # Formát mimo povolených je nečitateľný obrázok, nie nevhodný obsah: má vlastný kód.
    assert response.data["code"] == "image_decode_failed"
    assert response.data["error_code"] == "image_decode_failed"
    assert not PortfolioImage.objects.filter(item=item).exists()
    delete.assert_called_once_with([key])
    enqueue.assert_not_called()


@pytest.mark.parametrize("fmt", ("JPEG", "PNG"))
def test_safesearch_on_accepts_allowed_format(
    settings, portfolio_upload, django_capture_on_commit_callbacks, fmt
):
    """Kontrola prípravy: povolený formát prejde a vznikne záznam čakajúci na spracovanie (odmietnutie nie je plošné)."""
    settings.SAFESEARCH_ENABLED = True
    item, _init, complete = portfolio_upload
    extension = ".jpg" if fmt == "JPEG" else ".png"

    response, _key, _s3, _delete, enqueue = complete(
        fmt, extension, django_capture_on_commit_callbacks
    )

    assert response.status_code == status.HTTP_201_CREATED
    assert PortfolioImage.objects.get(item=item).status == PortfolioImage.Status.PENDING
    enqueue.assert_called_once()


@pytest.mark.parametrize("fmt", DENIED_FORMATS)
def test_safesearch_off_lets_the_processing_reject_denied_format(
    settings, portfolio_upload, django_capture_on_commit_callbacks, fmt
):
    """Bez SafeSearch záznam vznikne a BMP či TIFF zamietne až spracovanie v pozadí: staging sa zmaže, varianty nie."""
    settings.SAFESEARCH_ENABLED = False
    item, _init, complete = portfolio_upload

    with mock.patch(
        "swaply.staged_image_moderation.moderate_staged_s3_image"
    ) as moderation:
        response, key, _s3, _delete, enqueue = complete(
            fmt, ".jpg", django_capture_on_commit_callbacks
        )

    assert response.status_code == status.HTTP_201_CREATED
    moderation.assert_not_called()
    image = PortfolioImage.objects.get(item=item)
    assert image.status == PortfolioImage.Status.PENDING
    enqueue.assert_called_once()

    s3 = mock.MagicMock()
    s3.get_object.return_value = {"Body": io.BytesIO(make_image(fmt))}
    with (
        mock.patch("portfolio.image_processing._s3_client", return_value=s3),
        mock.patch("portfolio.image_processing.check_image_safety") as safety,
    ):
        process_portfolio_image_record(image.id)

    image.refresh_from_db()
    assert image.status == PortfolioImage.Status.REJECTED
    assert image.rejected_reason
    assert not (
        image.thumbnail_key or image.medium_key or image.large_key or image.approved_key
    )
    s3.delete_object.assert_called_once_with(Bucket=BUCKET, Key=key)
    s3.upload_fileobj.assert_not_called()
    safety.assert_not_called()
