"""
Chybové odpovede API s kódom (nález 385, rozhodnutia R85 iv a R96).

Text chyby (`error`, pri poliach zoznamy textov) ostáva po slovensky ako doteraz. Popri ňom ide
stabilný kód, podľa ktorého frontend zobrazí preklad v jazyku rozhrania (kľúč `apiErrors.<kód>`
v katalógoch `frontend/messages`):

- `error_code` pri odpovedi s `error`: `{"error": "Recenzia nebola nájdená", "error_code": "review_not_found"}`,
- `error_codes` pri chybách polí: `{"rating": ["…"], "error_codes": {"rating": ["review_rating_range"]}}`;
  kódy sú v rovnakom poradí ako texty pri danom poli.

Pole `code` sa nepoužíva: spracovateľ výnimiek (`swaply/middleware.py`) pod ním posiela triedu HTTP
chyby (napr. `VALIDATION_ERROR`). Kód je stabilný identifikátor, preto sa po zverejnení nemení.
"""

from __future__ import annotations

from collections.abc import Mapping

from rest_framework.response import Response

ERROR_CODE_KEY = "error_code"
ERROR_CODES_KEY = "error_codes"


def error_response(text: str, code: str, status: int) -> Response:
    """Odpoveď `{"error": text, "error_code": code}` so stavom `status`."""
    return Response({"error": text, ERROR_CODE_KEY: code}, status=status)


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


def error_codes_of(detail):
    """Prevedie chyby serializéra na rovnakú štruktúru kódov: text → kód, zoznam → zoznam kódov,
    slovník → slovník kódov."""
    if isinstance(detail, Mapping):
        return {key: error_codes_of(value) for key, value in detail.items()}
    if isinstance(detail, (list, tuple)):
        return [error_codes_of(item) for item in detail]
    return getattr(detail, "code", None)
