"""Chybové odpovede vyhľadávania s kódom (nález 385, časť 5E).

Spoločné pre tri koncové body vyhľadávania: `search/` (`search_view`), `search/global/`
(`global_search_view`) a `dashboard/search/` (`dashboard_search_view`). Text ostáva po slovensky ako
doteraz, no bez názvov parametrov a bez anglických viet (R98); popri ňom ide `error_code`, podľa ktorého
frontend ukáže preklad v jazyku rozhrania (`apiErrors.<kód>` v katalógoch `frontend/messages`).
"""

from rest_framework import status

from ..api_errors import error_response

# Najdlhší hľadaný výraz, ktorý verejné koncové body prijmú; dlhší výraz dostane odpoveď 400.
SEARCH_MAX_QUERY_LENGTH = 100


def search_query_too_long_response(max_length: int = SEARCH_MAX_QUERY_LENGTH):
    """Vráti odpoveď 400 s kódom `search_query_too_long` pre príliš dlhý hľadaný výraz.

    Číslo ide aj v `error_params` (`{"max": max_length}`), aby ho frontend dosadil do prekladu na miesto
    `{max}`; text zo servera ho má dosadené už sám.
    """
    return error_response(
        f"Hľadaný výraz môže mať najviac {max_length} znakov.",
        "search_query_too_long",
        status.HTTP_400_BAD_REQUEST,
        params={"max": max_length},
    )


def invalid_search_parameter_response():
    """Vráti odpoveď 400 s kódom `search_parameter_invalid` pre neplatný parameter vyhľadávania.

    Ide o krajinu, okres alebo zoznam názvov kategórií (`catalog_names`). Rozhranie posiela len platné
    hodnoty, takže odpoveď vyvolá ručne upravená adresa alebo priame volanie API.
    """
    return error_response(
        "Neplatný parameter vyhľadávania.",
        "search_parameter_invalid",
        status.HTTP_400_BAD_REQUEST,
    )
