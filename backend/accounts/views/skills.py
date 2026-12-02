"""
Skills views pre Swaply
"""

import os
from time import perf_counter
from django.conf import settings as django_settings
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import IntegrityError, transaction
from django.db.models import Q, F, Avg, Count
from django.core.cache import cache

from swaply.rate_limiting import api_rate_limit

from ..api_errors import django_error_response, error_response
from ..models import (
    OfferedSkill,
    OfferedSkillImage,
    OfferedSkillLike,
    Review,
    REVIEWABLE_SKILL_REQUEST_STATUSES,
    SkillRequest,
)
from ..offer_image_upload import prepare_offer_image_upload
from ..serializers import OfferedSkillSerializer
from ..services.offer_visibility import offer_hidden_from_user
from ..services.offer_watch_match_dispatch import schedule_offer_watch_matching
from ..services.user_blocks import lock_users_for_update
from django.core.exceptions import ValidationError

from .skill_helpers import (
    SKILLS_LIST_CACHE_TTL_SECONDS,
    _record_skills_timing,
    _skills_list_cache_invalidate,
    _skills_list_cache_key,
    _skills_list_context,
    _skills_list_queryset,
)
from .skill_errors import (
    duplicate_offer_response,
    offer_limit_reached_response,
    serializer_validation_error_response,
)
# Re-export image upload views (presunuté do skills_upload) pre spätnú kompatibilitu
# (views/__init__ ich importuje z .skills).
from .skills_upload import (  # noqa: F401
    skill_images_upload_complete_view,
    skill_images_upload_init_view,
)


MAX_SKILLS_PER_TYPE = 3


def _matching_offer_identity(
    *, user, category, subcategory, is_seeking, exclude_id=None
):
    """Vráti ponuky používateľa s rovnakou identitou (kategória, podkategória, typ), bez ponuky `exclude_id`."""
    queryset = OfferedSkill.objects.filter(
        user=user,
        category=category,
        subcategory=subcategory,
        is_seeking=is_seeking,
    )
    if exclude_id is not None:
        queryset = queryset.exclude(id=exclude_id)
    return queryset


def _has_reached_card_limit(*, user, is_seeking, exclude_id=None) -> bool:
    """Dosiahol používateľ limit kariet daného typu (`MAX_SKILLS_PER_TYPE`)? `exclude_id` vynechá upravovanú kartu."""
    queryset = OfferedSkill.objects.filter(user=user, is_seeking=is_seeking)
    if exclude_id is not None:
        queryset = queryset.exclude(id=exclude_id)
    return queryset.count() >= MAX_SKILLS_PER_TYPE


def _offer_images_use_storage_upload() -> bool:
    """Idú fotky ponúk cez úložisko (S3: `upload-init` a `upload-complete`), nie cez starý multipart endpoint?

    Rozhoduje nastavený bucket, rovnako ako v `skills_upload.py`. Bez bucketu (lokálny vývoj, testy) ostáva starý
    endpoint vývojovou zálohou. Je to samostatná funkcia, lebo `skill_images_view` má lokálne importy `settings`
    a čítanie `settings` skôr než sa vykonajú by spadlo na `UnboundLocalError`.
    """
    return bool(getattr(django_settings, "AWS_STORAGE_BUCKET_NAME", None))


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def skills_list_view(request):
    """
    GET: Zoznam zručností používateľa
    POST: Vytvorenie novej zručnosti
    """
    if request.method == "GET":
        # Cache môže byť zdieľaná medzi doménami (napr. staging+prod na jednom Redis).
        # Payload obsahuje absolútne URL (host-specifické), preto host ukladáme do
        # hodnoty a pri čítaní akceptujeme len zhodu (kľúč aj invalidácia ostávajú
        # host-agnostické – invalidácia beží aj zo signálov bez requestu).
        try:
            host = request.get_host()
        except Exception:
            host = ""
        t_cache0 = perf_counter()
        cached = None
        try:
            cached = cache.get(_skills_list_cache_key(request.user.id))
        except Exception:
            cached = None
        cache_ms = (perf_counter() - t_cache0) * 1000.0
        if (
            isinstance(cached, dict)
            and cached.get("host") == host
            and isinstance(cached.get("data"), list)
        ):
            _record_skills_timing(
                request,
                skills_cache=cache_ms,
                skills_cache_get=cache_ms,
                skills_cache_set=0.0,
            )
            return Response(cached["data"], status=status.HTTP_200_OK)

        t_db0 = perf_counter()
        base = OfferedSkill.objects.filter(user=request.user)
        skills_qs = _skills_list_queryset(base)
        skills_list = list(skills_qs)
        t_db1 = perf_counter()
        offer_ids = [s.id for s in skills_list]
        ctx = {"request": request, **_skills_list_context(request, offer_ids)}
        t_ser0 = perf_counter()
        serializer = OfferedSkillSerializer(skills_list, many=True, context=ctx)
        # Ensure cache payload is plain list (avoid pickling issues with DRF ReturnList).
        data = list(serializer.data)
        t_ser1 = perf_counter()
        t_cache_set0 = perf_counter()
        try:
            cache.set(
                _skills_list_cache_key(request.user.id),
                {"host": host, "data": data},
                timeout=SKILLS_LIST_CACHE_TTL_SECONDS,
            )
        except Exception:
            pass
        cache_set_ms = (perf_counter() - t_cache_set0) * 1000.0
        _record_skills_timing(
            request,
            skills_cache_get=cache_ms,
            skills_cache_set=cache_set_ms,
            skills_qs=(t_db1 - t_db0) * 1000.0,
            skills_serialize=(t_ser1 - t_ser0) * 1000.0,
        )
        return Response(data, status=status.HTTP_200_OK)

    elif request.method == "POST":
        # Log pre debugging (len v development)
        import logging

        logger = logging.getLogger(__name__)
        try:
            from django.conf import settings

            if getattr(settings, "DEBUG", False):
                logger.info(
                    "POST /api/auth/skills/ - payload keys: %s",
                    sorted(getattr(request.data, "keys", lambda: [])()),
                )
        except Exception:
            pass

        serializer = OfferedSkillSerializer(
            data=request.data, context={"request": request}
        )

        if not serializer.is_valid():
            try:
                from django.conf import settings

                if getattr(settings, "DEBUG", False):
                    logger.warning(f"Serializer validation errors: {serializer.errors}")
            except Exception:
                pass
            return serializer_validation_error_response(serializer.errors)

        category = serializer.validated_data.get("category")
        subcategory = serializer.validated_data.get("subcategory")
        is_seeking = serializer.validated_data.get("is_seeking", False)

        try:
            with transaction.atomic():
                # Zámok na riadku používateľa serializuje jeho súbežné POSTy.
                # Bez neho obidva requesty prečítajú count() naraz, obidva
                # uvidia 2 a obidva uložia – vznikne štvrtá karta. Duplicitu
                # ešte podchytí UniqueConstraint, limit troch kariet však
                # žiadny DB constraint nekryje, takže musí platiť pod zámkom.
                # Rovnaký helper ako pri blokovaní používateľov.
                lock_users_for_update(user_ids=(request.user.id,))

                if _matching_offer_identity(
                    user=request.user,
                    category=category,
                    subcategory=subcategory,
                    is_seeking=is_seeking,
                ).exists():
                    return duplicate_offer_response()

                # Limit 3 karty pre každý typ samostatne (Ponúkam vs Hľadám)
                if _has_reached_card_limit(
                    user=request.user, is_seeking=is_seeking
                ):
                    skill_type = "Hľadám" if is_seeking else "Ponúkam"
                    return offer_limit_reached_response(skill_type=skill_type)

                offer = serializer.save(user=request.user)
                schedule_offer_watch_matching(offer_id=offer.id)
        except IntegrityError:
            # The unique constraint remains authoritative when POST requests race.
            if _matching_offer_identity(
                user=request.user,
                category=category,
                subcategory=subcategory,
                is_seeking=is_seeking,
            ).exists():
                return duplicate_offer_response()
            raise
        _skills_list_cache_invalidate(request.user.id)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def skills_detail_view(request, skill_id):
    """
    GET: Detail zručnosti (aj pre cudzieho používateľa, ak profil je verejný a karta nie je skrytá)
    PUT/PATCH: Aktualizácia zručnosti (len vlastník)
    DELETE: Odstránenie zručnosti (len vlastník)
    """
    try:
        skill = OfferedSkill.objects.select_related("user").get(id=skill_id)
    except OfferedSkill.DoesNotExist:
        return error_response("Zručnosť nebola nájdená", "skill_not_found", status.HTTP_404_NOT_FOUND)

    is_owner = skill.user_id == request.user.id

    if request.method == "GET":
        # Cudzí používateľ nesmie vidieť skrytú kartu ani kartu z privátneho profilu
        if offer_hidden_from_user(skill, request.user):
            return error_response("Zručnosť nebola nájdená", "skill_not_found", status.HTTP_404_NOT_FOUND)
        serializer = OfferedSkillSerializer(skill, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    # PUT/PATCH/DELETE len vlastník
    if not is_owner:
        return error_response("Zručnosť nebola nájdená", "skill_not_found", status.HTTP_404_NOT_FOUND)

    if request.method in ["PUT", "PATCH"]:
        serializer = OfferedSkillSerializer(
            skill,
            data=request.data,
            partial=request.method == "PATCH",
            context={"request": request},
        )
        if serializer.is_valid():
            # Cieľová identita zahŕňa aj typ karty (Ponúkam/Hľadám).
            category = serializer.validated_data.get("category", skill.category)
            subcategory = serializer.validated_data.get(
                "subcategory", skill.subcategory
            )
            is_seeking = serializer.validated_data.get(
                "is_seeking", skill.is_seeking
            )
            type_changed = is_seeking != skill.is_seeking

            try:
                with transaction.atomic():
                    lock_users_for_update(user_ids=(request.user.id,))

                    if _matching_offer_identity(
                        user=request.user,
                        category=category,
                        subcategory=subcategory,
                        is_seeking=is_seeking,
                        exclude_id=skill_id,
                    ).exists():
                        return duplicate_offer_response()

                    if type_changed and _has_reached_card_limit(
                        user=request.user,
                        is_seeking=is_seeking,
                        exclude_id=skill_id,
                    ):
                        skill_type = "Hľadám" if is_seeking else "Ponúkam"
                        return offer_limit_reached_response(skill_type=skill_type)

                    serializer.save()
            except IntegrityError:
                if _matching_offer_identity(
                    user=request.user,
                    category=category,
                    subcategory=subcategory,
                    is_seeking=is_seeking,
                    exclude_id=skill_id,
                ).exists():
                    return duplicate_offer_response()
                raise
            _skills_list_cache_invalidate(request.user.id)
            return Response(serializer.data, status=status.HTTP_200_OK)

        return serializer_validation_error_response(serializer.errors)

    elif request.method == "DELETE":
        skill.delete()
        _skills_list_cache_invalidate(request.user.id)
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def skill_images_view(request, skill_id):
    """
    GET: Zoznam obrázkov pre zručnosť používateľa
    POST: Upload nového obrázka (multipart/form-data, pole: image); len vývojová záloha bez úložiska.
    Keď je nastavený bucket, vráti 400 a nič neuloží (nález 301).
    """
    try:
        skill = OfferedSkill.objects.get(id=skill_id, user=request.user)
    except OfferedSkill.DoesNotExist:
        return error_response("Zručnosť nebola nájdená", "skill_not_found", status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        serializer = OfferedSkillSerializer(skill, context={"request": request})
        # Vrátime iba images pole pre efektivitu
        return Response(
            {"images": serializer.data.get("images", [])}, status=status.HTTP_200_OK
        )

    # POST upload
    # S nastaveným bucketom (produkcia) by sa súbor uložil mimo prefixu `media/`, ktorý je verejný, takže by bol
    # neprístupný (S3 AccessDenied), hoci server vráti 201. Fotky ponúk tam idú cez úložisko (nález 301).
    if _offer_images_use_storage_upload():
        return error_response(
            "Fotky ponúk sa nahrávajú cez úložisko (upload-init a upload-complete). "
            "Tento endpoint je len vývojová záloha bez úložiska.",
            "skill_images_use_storage",
            status.HTTP_400_BAD_REQUEST,
        )

    # Log pre debugging (len v development)
    import logging

    logger = logging.getLogger(__name__)
    from time import perf_counter

    req_t0 = perf_counter()
    try:
        from django.conf import settings

        if getattr(settings, "DEBUG", False):
            logger.info(
                f"POST /api/auth/skills/{skill_id}/images/ - Files: {list(request.FILES.keys()) if request.FILES else 'No files'}"
            )
    except Exception:
        pass

    if "image" not in request.FILES:
        try:
            from django.conf import settings

            if getattr(settings, "DEBUG", False):
                logger.warning(
                    f"POST /api/auth/skills/{skill_id}/images/ - Missing 'image' field"
                )
        except Exception:
            pass
        return error_response('Pole "image" je povinné', "skill_image_field_required", status.HTTP_400_BAD_REQUEST)

    # Limit počtu obrázkov na 6
    if skill.images.count() >= 6:
        return error_response(
            "Maximálny počet obrázkov je 6", "skill_images_limit_reached", status.HTTP_400_BAD_REQUEST
        )

    file = request.FILES["image"]

    # Explicitne validovať obrázok pred vytvorením (vrátane moderácie)
    from swaply.validators import validate_image_file

    try:
        t0 = perf_counter()
        validate_image_file(file)
        validate_ms = int((perf_counter() - t0) * 1000)
    except ValidationError as e:
        return django_error_response(e, status.HTTP_400_BAD_REQUEST, "image_invalid_content")

    # Reset file pointer po validácii
    file.seek(0)

    # GDPR: fotka ponuky je verejná, preto sa v pôvodnej podobe neukladá (EXIF/GPS, názov súboru) – nález 282.
    try:
        file = prepare_offer_image_upload(file)
    except ValidationError as e:
        return django_error_response(e, status.HTTP_400_BAD_REQUEST, "image_invalid_content")

    try:
        t1 = perf_counter()
        img = OfferedSkillImage.objects.create(
            skill=skill, image=file, order=skill.images.count()
        )
        create_ms = int((perf_counter() - t1) * 1000)
    except ValidationError as e:
        return django_error_response(e, status.HTTP_400_BAD_REQUEST, "image_invalid_content")

    _skills_list_cache_invalidate(request.user.id)

    # Vráť jednoduché info o obrázku
    url = img.image.url if img.image else None
    if request and url:
        url = request.build_absolute_uri(url)

    try:
        from django.conf import settings

        if getattr(settings, "SAFESEARCH_TIMING_LOG", False) or getattr(
            settings, "SAFESEARCH_DEBUG_LOG", False
        ):
            total_ms = int((perf_counter() - req_t0) * 1000)
            logger.info(
                "skill_images_view timing: total_ms=%s validate_ms=%s storage_create_ms=%s size=%s name=%s",
                total_ms,
                validate_ms,
                create_ms,
                getattr(file, "size", None),
                getattr(file, "name", None),
            )
    except Exception:
        pass
    return Response(
        {"id": img.id, "image_url": url, "order": img.order},
        status=status.HTTP_201_CREATED,
    )



@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
@api_rate_limit
def skill_image_detail_view(request, skill_id, image_id):
    """DELETE: Odstránenie jedného obrázka danej zručnosti"""
    try:
        skill = OfferedSkill.objects.get(id=skill_id, user=request.user)
    except OfferedSkill.DoesNotExist:
        return error_response("Zručnosť nebola nájdená", "skill_not_found", status.HTTP_404_NOT_FOUND)

    try:
        image = skill.images.get(id=image_id)
    except OfferedSkillImage.DoesNotExist:
        return error_response("Obrázok nebol nájdený", "skill_image_not_found", status.HTTP_404_NOT_FOUND)

    image.delete()
    _skills_list_cache_invalidate(request.user.id)
    return Response(status=status.HTTP_204_NO_CONTENT)
