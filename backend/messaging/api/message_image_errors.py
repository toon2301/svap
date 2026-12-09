"""Odmietnutá fotka správy: dôvod ako `error` s kódom (nález 385, časť 5D, K80, R112).

Fotku správy kontroluje `validate_image_file` (veľkosť, prípona, obsah súboru a moderácia). Serializér správy jej dôvod
doteraz posielal v `validation_errors.image` bez kódu, takže v inom jazyku než slovenčina ostal slovenský text. Teraz ho
pošle ako `error` s `error_code` (pri veľkosti a prípone aj s `error_params`), podľa ktorých frontend ukáže preklad
(`apiErrors.<kód>`; kódy fotiek už v katalógoch sú). Odpoveď nemá `validation_errors.image` zámerne: čítač chýb správ vo
frontende (`getMessagingErrorMessage`) by ten slovenský text ukázal skôr než preklad.

Predvolené chyby poľa `image` od DRF (súbor, ktorý nie je obrázok, prázdny súbor, neznáma prípona) sa najprv premenia na
tie isté kódy fotiek (`map_drf_image_errors`, K81, R114): `image_invalid_content` a `image_type_not_allowed`, takže nepribudli
nové texty ani preklady. Iné chyby serializéra (chýba text aj fotka) idú ako doteraz v obálke `invalid_data`.
"""

from __future__ import annotations

from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from accounts.api_errors import (
    error_response,
    field_error_params_of,
    map_drf_image_errors,
)

# Kódy, ktoré posiela `validate_image_file` (`swaply/validators.py`) a ktoré majú preklad v katalógoch `apiErrors`.
MESSAGE_IMAGE_REJECTION_CODES = frozenset(
    {
        "image_too_large",
        "image_type_not_allowed",
        "image_invalid_content",
        "image_moderation_rejected",
        "image_moderation_failed",
    }
)


def message_image_rejection(serializer) -> Response | None:
    """Overí serializér správy; odmietnutú fotku vráti ako odpoveď 400 s `error` a `error_code`, platné údaje ako `None`.

    Predvolené chyby DRF pri poli `image` sa najprv premenia na kódy fotiek (`map_drf_image_errors`). Iné chyby validácie
    vyhodí ako `ValidationError`, rovnako ako `is_valid(raise_exception=True)`, takže ich spracuje
    `custom_exception_handler` v doterajšom tvare. Hodnoty pre preklad (`max_mb`, `allowed`) sa dopočítajú podľa kódu
    z rovnakých nastavení, aké číta validátor.
    """
    if serializer.is_valid():
        return None
    errors = map_drf_image_errors(serializer.errors, ("image",))
    image_errors = errors.get("image")
    first = image_errors[0] if isinstance(image_errors, list) and image_errors else None
    code = getattr(first, "code", None)
    if code not in MESSAGE_IMAGE_REJECTION_CODES:
        raise ValidationError(errors)
    params = field_error_params_of({"image": [first]}).get("image", [None])[0]
    return error_response(str(first), code, status.HTTP_400_BAD_REQUEST, params=params)
