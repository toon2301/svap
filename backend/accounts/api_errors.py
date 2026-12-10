"""
Chybové odpovede API s kódom (nález 385, rozhodnutia R85 iv a R96).

Text chyby (`error`, pri poliach zoznamy textov) ostáva po slovensky ako doteraz. Popri ňom ide
stabilný kód, podľa ktorého frontend zobrazí preklad v jazyku rozhrania (kľúč `apiErrors.<kód>`
v katalógoch `frontend/messages`):

- `error_code` pri odpovedi s `error`: `{"error": "Recenzia nebola nájdená", "error_code": "review_not_found"}`,
- `error_codes` pri chybách polí: `{"rating": ["…"], "error_codes": {"rating": ["review_rating_range"]}}`;
  kódy sú v rovnakom poradí ako texty pri danom poli,
- obálka validácie pri prihlásení a registrácii (`validation_envelope_response`): `error` s `error_code`, chyby polí v
  `details` aj `validation_errors` a ich kódy v `error_codes` (chyby bez poľa pod `non_field_errors`),
- `error_params` pri texte s číslom alebo zoznamom (napr. najväčšia veľkosť fotky): `{"error": "…5MB.", "error_code":
  "image_too_large", "error_params": {"max_mb": 5}}`; preklad v katalógu má na ich mieste `{max_mb}` a frontend ich dosadí.
  Text zo servera má hodnoty už dosadené, takže bez prekladu alebo bez parametrov ostáva text zo servera,
- `error_field_params` pri chybách polí: to isté pre text chyby poľa, `{"avatar": [{"max_mb": 5}]}`; hodnoty sú v rovnakom
  poradí ako `error_codes` pri danom poli (`null` pri chybe bez parametrov). Kľúč je v odpovedi len vtedy, keď aspoň
  jedna chyba parametre má (`validation_envelope_response`),
- predvolené chyby DRF pri poli s fotkou (súbor nie je obrázok, prázdny súbor, neznáma prípona) sa pri profile a správach
  premenia na kódy fotiek, ktoré katalógy už majú (`map_drf_image_errors`).

Pole `code` sa nepoužíva: spracovateľ výnimiek (`swaply/middleware.py`) pod ním posiela triedu HTTP
chyby (napr. `VALIDATION_ERROR`). Výnimkou sú staršie odpovede, ktoré ho nesú už dnes (ponuky a portfólio): tie ostávajú
a nový `error_code` pribúda popri ňom (`moderation_rejected_response`). Kód je stabilný identifikátor, preto sa po
zverejnení nemení.
"""

from __future__ import annotations

from collections.abc import Mapping

from django.http import JsonResponse
from rest_framework.exceptions import ErrorDetail
from rest_framework.response import Response
from rest_framework.status import HTTP_400_BAD_REQUEST

ERROR_CODE_KEY = "error_code"
ERROR_CODES_KEY = "error_codes"
ERROR_PARAMS_KEY = "error_params"
ERROR_FIELD_PARAMS_KEY = "error_field_params"


def error_response(text: str, code: str, status: int, params: Mapping | None = None, **extra) -> Response:
    """Odpoveď `{"error": text, "error_code": code}` so stavom `status`.

    `params` (napr. `{"max_mb": 5}`) ide ako `error_params`: hodnoty, ktoré frontend dosadí do prekladu na miesta
    `{max_mb}`; text zo servera ich má dosadené už sám. `extra` pridá ďalšie polia vedľa chyby (napr. `verified=False`),
    ktoré klient už čítal.
    """
    payload = {"error": text, ERROR_CODE_KEY: code, **extra}
    if params:
        payload[ERROR_PARAMS_KEY] = dict(params)
    return Response(payload, status=status)


def json_error_response(text: str, code: str, status: int, **extra) -> JsonResponse:
    """Rovnaký tvar ako `error_response` pre pohľady, ktoré vracajú Django `JsonResponse` (reset hesla)."""
    return JsonResponse({"error": text, ERROR_CODE_KEY: code, **extra}, status=status)


def validation_envelope_response(text: str, code: str, errors, status: int) -> Response:
    """Obálka chýb validácie pri prihlásení a registrácii.

    `error` a `error_code` hovoria o celku, chyby polí ostávajú v `details` aj `validation_errors` (rovnaký obsah, ako
    doteraz) a ich kódy sú v `error_codes` pod rovnakými poľami (`non_field_errors` pre chyby bez poľa). Ak má niektorá
    chyba poľa parametre pre preklad (fotka avatara), idú v `error_field_params`.
    """
    payload = {
        "error": text,
        ERROR_CODE_KEY: code,
        "details": errors,
        "validation_errors": errors,
        ERROR_CODES_KEY: error_codes_of(errors),
    }
    field_params = field_error_params_of(errors)
    if field_params:
        payload[ERROR_FIELD_PARAMS_KEY] = field_params
    return Response(payload, status=status)


def field_error_response(field: str, text: str, code: str, status: int) -> Response:
    """Chyba jedného poľa v tvare `{pole: [text], "error_codes": {pole: [kód]}}`."""
    return Response(
        {field: [text], ERROR_CODES_KEY: {field: [code]}},
        status=status,
    )


def serializer_errors_response(errors, status: int) -> Response:
    """Chyby serializéra ako doteraz a navyše `error_codes` s kódmi z `ErrorDetail.code`.

    Kód chyby nastavuje serializér cez `serializers.ValidationError(text, code=…)`; chyba bez
    vlastného kódu nesie predvolený kód DRF (napr. `required`, `invalid`), ktorý frontend
    nepreloží, takže zobrazí text zo servera.
    """
    if not isinstance(errors, Mapping):
        return Response(errors, status=status)
    data = dict(errors)
    data[ERROR_CODES_KEY] = error_codes_of(errors)
    return Response(data, status=status)


def moderation_rejected_response(error) -> Response:
    """Odmietnutie fotky moderáciou (`ModerationRejectedError`): text, `error_code` a staršie pole `code`.

    Staršie pole `code` číta okno ponúk (`isImageModerationRejection`) a testy nahrávania fotiek, preto ostáva vedľa
    nového `error_code`.
    """
    return Response(
        {"error": error.user_message, ERROR_CODE_KEY: error.code, "code": error.code},
        status=HTTP_400_BAD_REQUEST,
    )


def django_error_response(exc, status: int, default_code: str) -> Response:
    """Odpoveď z Django `ValidationError` validátora súboru: prvý text a jeho kód (bez kódu `default_code`).

    Namiesto `str(exc)`, ktoré vráti zoznam v hranatých zátvorkách (`['text']`).
    """
    messages = list(exc.messages)
    code = getattr(exc, "code", None) or default_code
    # Klient dostane iba verejné hodnoty potrebné pre preklad konkrétnej hlášky.
    key = {"image_too_large": "max_mb", "image_type_not_allowed": "allowed"}.get(code)
    params = getattr(exc, "params", None)
    return error_response(
        messages[0] if messages else "",
        code,
        status,
        params={key: params[key]} if key and isinstance(params, Mapping) and key in params else None,
    )


def _image_error_params(code):
    """Hodnoty textu chyby fotky pre preklad podľa kódu; rovnaké nastavenia, aké číta `validate_image_file`."""
    from portfolio.upload_constraints import allowed_image_extensions, max_image_bytes

    if code == "image_too_large":
        return {"max_mb": max_image_bytes() // (1024 * 1024)}
    if code == "image_type_not_allowed":
        return {"allowed": ", ".join(allowed_image_extensions())}
    return None


def field_error_params_of(errors):
    """Parametre textov chýb polí v tvare `{pole: [parametre alebo None, …]}` v poradí kódov (`error_codes`).

    DRF pri chybe poľa zahodí `params` výnimky validátora, preto sa hodnoty (najväčšia veľkosť fotky, zoznam prípon)
    dopočítajú podľa kódu zo spoločných nastavení. Pole bez parametrov sa vynechá; bez parametrov je výsledok prázdny.
    """
    if not isinstance(errors, Mapping):
        return {}
    result = {}
    for field, items in errors.items():
        if not isinstance(items, (list, tuple)):
            continue
        params = [_image_error_params(getattr(item, "code", None)) for item in items]
        if any(params):
            result[field] = params
    return result


# Predvolené chyby poľa s fotkou od DRF a Djanga (nález 385, časť 5N, K81, R114): ich kódy katalóg `apiErrors` nepozná, takže
# v inom jazyku než slovenčina by ostal slovenský text zo servera. Premenia sa na kódy, ktoré fotky v katalógoch už majú
# (rovnaké vety, aké pošle `validate_image_file`), aby nepribudli nové texty ani preklady. Ostatné kódy poľa (`max_length`
# pri dlhom názve súboru avatara, `invalid`, `no_name`, `required`) ostávajú bez zmeny.
DRF_IMAGE_ERROR_CODES = {
    # súbor nie je obrázok (text, PDF, SVG) alebo je poškodený
    "invalid_image": "image_invalid_content",
    # prázdny súbor (0 bajtov): nie je platný obrázok
    "empty": "image_invalid_content",
    # obrázok s príponou, ktorú nepozná Pillow, alebo súbor bez prípony
    "invalid_extension": "image_type_not_allowed",
}

IMAGE_INVALID_CONTENT_TEXT = (
    "Súbor nie je platný obrázok (neznámy alebo poškodený formát)."
)


def _app_image_error(item):
    """Chyba poľa s fotkou: predvolený kód DRF sa nahradí kódom a slovenskou vetou fotiek aplikácie, iná chyba ostane."""
    code = DRF_IMAGE_ERROR_CODES.get(getattr(item, "code", None))
    if code is None:
        return item
    if code == "image_type_not_allowed":
        allowed = _image_error_params(code)["allowed"]
        text = f"Neplatný typ súboru. Povolené sú: {allowed}."
    else:
        text = IMAGE_INVALID_CONTENT_TEXT
    return ErrorDetail(text, code=code)


def map_drf_image_errors(errors, fields):
    """Chyby serializéra, v ktorých sú predvolené chyby DRF polí `fields` s fotkou premenené na kódy fotiek aplikácie.

    Mení sa len zoznam chýb pomenovaných polí zo `DRF_IMAGE_ERROR_CODES`: ich text je veta z katalógu (pri prípone s
    povolenými príponami zo spoločných nastavení) a kód ten, ktorý frontend vie preložiť. Ostatné polia a chyby ostávajú
    bez zmeny, vstup sa nemení a pri vstupe, ktorý nie je slovník, je výsledok ten istý vstup. Pole sa vyberá podľa názvu,
    lebo kód `empty` posiela DRF aj pri iných poliach (napr. zoznam), kde by premena nedávala zmysel.
    """
    if not isinstance(errors, Mapping):
        return errors
    result = dict(errors)
    for field in fields:
        items = result.get(field)
        if isinstance(items, (list, tuple)):
            result[field] = [_app_image_error(item) for item in items]
    return result


def error_codes_of(detail):
    """Prevedie chyby serializéra na rovnakú štruktúru kódov: text → kód, zoznam → zoznam kódov,
    slovník → slovník kódov."""
    if isinstance(detail, Mapping):
        return {key: error_codes_of(value) for key, value in detail.items()}
    if isinstance(detail, (list, tuple)):
        return [error_codes_of(item) for item in detail]
    return getattr(detail, "code", None)
