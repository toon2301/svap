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
  Text zo servera má hodnoty už dosadené, takže bez prekladu alebo bez parametrov ostáva text zo servera.

Pole `code` sa nepoužíva: spracovateľ výnimiek (`swaply/middleware.py`) pod ním posiela triedu HTTP
chyby (napr. `VALIDATION_ERROR`). Výnimkou sú staršie odpovede, ktoré ho nesú už dnes (ponuky a portfólio): tie ostávajú
a nový `error_code` pribúda popri ňom (`moderation_rejected_response`). Kód je stabilný identifikátor, preto sa po
zverejnení nemení.
"""

from __future__ import annotations

from collections.abc import Mapping

from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework.status import HTTP_400_BAD_REQUEST

ERROR_CODE_KEY = "error_code"
ERROR_CODES_KEY = "error_codes"
ERROR_PARAMS_KEY = "error_params"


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
    doteraz) a ich kódy sú v `error_codes` pod rovnakými poľami (`non_field_errors` pre chyby bez poľa).
    """
    return Response(
        {
            "error": text,
            ERROR_CODE_KEY: code,
            "details": errors,
            "validation_errors": errors,
            ERROR_CODES_KEY: error_codes_of(errors),
        },
        status=status,
    )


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


def error_codes_of(detail):
    """Prevedie chyby serializéra na rovnakú štruktúru kódov: text → kód, zoznam → zoznam kódov,
    slovník → slovník kódov."""
    if isinstance(detail, Mapping):
        return {key: error_codes_of(value) for key, value in detail.items()}
    if isinstance(detail, (list, tuple)):
        return [error_codes_of(item) for item in detail]
    return getattr(detail, "code", None)
