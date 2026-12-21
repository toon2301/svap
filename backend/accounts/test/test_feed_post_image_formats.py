"""Fotky príspevkov Nástenky: BMP a TIFF sa neprijmú ani pri nahrávaní (nález 193).

Pillow BMP a TIFF pozná a kontrola podpisu ich rozpoznáva, no aplikácia ich neprijíma (správa by ich uložila bez
odstránenia metadát, aj polohy GPS). Pri Nástenke to musí platiť na troch miestach: pri `upload-init` a `upload-complete`
podľa prípony a pri `upload-complete` aj podľa skutočného obsahu (BMP alebo TIFF schovaný pod `.jpg` či `.png`), so
SafeSearch aj bez neho. Doteraz to testy Nástenky nepokrývali, pokrývali len ponuky
(`accounts/test/test_staged_upload_formats.py`). Na rozdiel od portfólia vzniká záznam fotky už pri `upload-init`, takže
neúspešné dokončenie ho musí označiť ako zamietnutý, inak by ostal navždy v limite fotiek príspevku. Testy používajú
skutočné nastavenie povolených prípon, nie zúžený zoznam.
"""

from __future__ import annotations

import io
from unittest import mock

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from accounts.feed_image_processing import process_feed_post_image_record
from accounts.models import FeedPost, FeedPostImage
from swaply.test.image_samples import make_image

User = get_user_model()

BUCKET = "test-bucket"
DENIED_FORMATS = ("BMP", "TIFF")
DENIED_FILENAMES = ("photo.bmp", "photo.tif", "photo.tiff", "foto.png.bmp")
DENIED_KEY_EXTENSIONS = (".bmp", ".tif", ".tiff")
ALLOWED_EXTENSIONS_FOR_HIDING = (".jpg", ".png")


@pytest.fixture
def feed_upload(db, settings):
    """Autor s príspevkom a postupy: init, dokončenie nahrávania (S3 a SafeSearch sú podvrhnuté)."""
    settings.AWS_STORAGE_BUCKET_NAME = BUCKET
    author = User.objects.create_user(
        username="feed-formats-author",
        email="feed-formats-author@example.com",
        is_verified=True,
    )
    post = FeedPost.objects.create(
        author=author,
        post_type=FeedPost.PostType.FREE_POST,
        caption="Príspevok s fotkou",
    )
    client = APIClient()
    client.force_authenticate(user=author)

    def init(filename: str):
        """Zavolá `upload-init` s daným názvom súboru; vráti odpoveď a podvrhnutý S3 klient."""
        s3 = mock.MagicMock()
        with mock.patch("accounts.views.feed_uploads._get_s3_client", return_value=s3):
            response = client.post(
                reverse("accounts:feed_post_image_upload_init", args=[post.id]),
                {
                    "filename": filename,
                    "content_type": "image/jpeg",
                    "size_bytes": 1000,
                },
                format="json",
            )
        return response, s3

    def complete(fmt: str, extension: str, capture_on_commit):
        """Nahrá súbor daného formátu pod kľúč s príponou a zavolá `upload-complete` na fotku vytvorenú ako pri `init`.

        Vráti odpoveď, záznam fotky, kľúč, S3 klienta, volania mazania staging objektu a zaradenie úlohy na pozadí.
        """
        image = FeedPostImage.objects.create(post=post)
        key = f"uploads/feed/{post.id}/{image.id}/staged{extension}"
        s3 = mock.MagicMock()
        s3.head_object.return_value = {
            "ContentLength": 1000,
            "ContentType": "image/jpeg",
        }
        s3.get_object.side_effect = lambda **kwargs: {
            "Body": io.BytesIO(make_image(fmt))
        }
        with (
            mock.patch("accounts.views.feed_uploads._get_s3_client", return_value=s3),
            mock.patch("swaply.staged_image_moderation._s3_client", return_value=s3),
            mock.patch("swaply.image_moderation.check_image_safety"),
            mock.patch("accounts.views.feed_uploads.delete_storage_keys") as delete,
            mock.patch(
                "swaply.tasks.feed_images.process_feed_post_image.delay"
            ) as enqueue,
        ):
            with capture_on_commit(execute=True):
                response = client.post(
                    reverse(
                        "accounts:feed_post_image_upload_complete",
                        args=[post.id, image.id],
                    ),
                    {"key": key, "filename": f"foto{extension}"},
                    format="json",
                )
        image.refresh_from_db()
        return response, image, key, s3, delete, enqueue

    return post, init, complete


@pytest.mark.parametrize("filename", DENIED_FILENAMES)
def test_upload_init_rejects_bmp_and_tiff_by_extension(feed_upload, filename):
    """`upload-init` odmietne BMP aj TIFF podľa prípony (aj `foto.png.bmp`): HTTP 400, nič sa nepripraví ani nevznikne."""
    post, init, _complete = feed_upload

    response, s3 = init(filename)

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    s3.generate_presigned_post.assert_not_called()
    assert not FeedPostImage.objects.filter(post=post).exists()


@pytest.mark.parametrize("extension", DENIED_KEY_EXTENSIONS)
def test_upload_complete_rejects_denied_key_extension(
    feed_upload, django_capture_on_commit_callbacks, extension
):
    """`upload-complete` odmietne kľúč s príponou BMP alebo TIFF ešte pred čítaním z úložiska a fotku označí ako zamietnutú."""
    _post, _init, complete = feed_upload

    response, image, key, s3, delete, enqueue = complete(
        "BMP", extension, django_capture_on_commit_callbacks
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    s3.head_object.assert_not_called()
    delete.assert_called_once_with([key])
    enqueue.assert_not_called()
    assert image.status == FeedPostImage.Status.REJECTED
    assert image.pending_key == ""


@pytest.mark.parametrize("extension", ALLOWED_EXTENSIONS_FOR_HIDING)
@pytest.mark.parametrize("fmt", DENIED_FORMATS)
def test_safesearch_on_rejects_denied_format_hidden_under_allowed_extension(
    settings, feed_upload, django_capture_on_commit_callbacks, fmt, extension
):
    """So SafeSearch sa BMP či TIFF pod `.jpg` alebo `.png` odmietne hneď: HTTP 400, fotka zamietnutá, staging sa zmaže."""
    settings.SAFESEARCH_ENABLED = True
    _post, _init, complete = feed_upload

    response, image, key, _s3, delete, enqueue = complete(
        fmt, extension, django_capture_on_commit_callbacks
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    # Formát mimo povolených je nečitateľný obrázok, nie nevhodný obsah: má vlastný kód.
    assert response.data["code"] == "image_decode_failed"
    assert image.status == FeedPostImage.Status.REJECTED
    assert image.pending_key == ""
    delete.assert_called_once_with([key])
    enqueue.assert_not_called()


@pytest.mark.parametrize("fmt", ("JPEG", "PNG"))
def test_safesearch_on_accepts_allowed_format(
    settings, feed_upload, django_capture_on_commit_callbacks, fmt
):
    """Kontrola prípravy: povolený formát prejde a fotka čaká na spracovanie (odmietnutie nie je plošné)."""
    settings.SAFESEARCH_ENABLED = True
    _post, _init, complete = feed_upload
    extension = ".jpg" if fmt == "JPEG" else ".png"

    response, image, key, _s3, _delete, enqueue = complete(
        fmt, extension, django_capture_on_commit_callbacks
    )

    assert response.status_code == status.HTTP_200_OK
    assert image.status == FeedPostImage.Status.PENDING
    assert image.pending_key == key
    enqueue.assert_called_once()


@pytest.mark.parametrize("fmt", DENIED_FORMATS)
def test_safesearch_off_lets_the_processing_reject_denied_format(
    settings, feed_upload, django_capture_on_commit_callbacks, fmt
):
    """Bez SafeSearch fotka čaká na spracovanie a BMP či TIFF zamietne až úloha v pozadí: staging sa zmaže, varianty nie."""
    settings.SAFESEARCH_ENABLED = False
    _post, _init, complete = feed_upload

    with mock.patch(
        "swaply.staged_image_moderation.moderate_staged_s3_image"
    ) as moderation:
        response, image, key, _s3, _delete, enqueue = complete(
            fmt, ".jpg", django_capture_on_commit_callbacks
        )

    assert response.status_code == status.HTTP_200_OK
    moderation.assert_not_called()
    assert image.status == FeedPostImage.Status.PENDING
    enqueue.assert_called_once()

    s3 = mock.MagicMock()
    s3.get_object.return_value = {"Body": io.BytesIO(make_image(fmt))}
    with (
        mock.patch("accounts.feed_image_processing._s3_client", return_value=s3),
        mock.patch("accounts.feed_image_processing.check_image_safety") as safety,
    ):
        process_feed_post_image_record(image.id)

    image.refresh_from_db()
    assert image.status == FeedPostImage.Status.REJECTED
    assert image.rejected_reason
    assert image.pending_key == ""
    assert not (image.thumbnail_key or image.approved_key)
    s3.delete_object.assert_called_once_with(Bucket=BUCKET, Key=key)
    s3.upload_fileobj.assert_not_called()
    safety.assert_not_called()
