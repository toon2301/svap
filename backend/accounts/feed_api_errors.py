"""Chybové odpovede Nástenky s kódom (nález 385, časť 5B, rozhodnutia R96 a R98).

Nástenka (príspevky, komentáre, úpravy, označenia a zdieľanie) posielala chyby ako
`{"error": text}` alebo `{"error": text, "code": kód}` a texty boli po slovensky bez
diakritiky. Frontend prekladá len `error_code` (`getApiErrorMessage`), takže používateľ
videl slovenský text bez diakritiky aj v angličtine. Odpoveď z tohto modulu nesie:

- `error`: slovenský text s diakritikou (preklad iných jazykov berie frontend z katalógov),
- `error_code`: stabilný kód; frontend podľa neho zobrazí `apiErrors.<kód>` z katalógov
  `frontend/messages/*.json`,
- `error_params`: číslo v texte (najväčší počet znakov, najviac označených); preklad má na jeho
  mieste `{max}`,
- `code`: starší kód, ktorý odpoveď nesie už dnes (`caption_required`, `reply_depth_exceeded`
  a ďalšie). Frontend ho nečíta, no testy a prípadní klienti ho poznajú, preto ostáva vedľa
  nového `error_code`; pri odpovedi, ktorá ho nikdy nemala, sa nepridáva.

Pole `code` sa pre nový kód nepoužíva (viď `accounts/api_errors.py`). Texty a kódy, ktoré tu
idú ako doslovné reťazce, číta stráž `test_api_error_codes_catalogs.py` a vyžaduje preklad
vo všetkých šiestich katalógoch; kód aj text musia ostať doslovné, nie z premennej.

Chyby modelov (`ValidationError`) sa mapujú podľa staršieho kódu: len pre ne, ktoré API vie
vyvolať. Ostatné (`reply_self_reference`, `shared_source_required` a podobne) vyvolá len priamy
zápis do modelu, nie požiadavka, takže pre ne nie je preklad; ak by sa predsa objavili, odpoveď
ostane taká, aká bola doteraz (text a starší kód).
"""

from __future__ import annotations

from rest_framework import status
from rest_framework.response import Response

from .api_errors import error_response
from .models.feed_posts.text_limits import MAX_TEXT_LENGTH
from .services.feed_tagging import (
    MAX_FEED_POST_TAGS,
    REASON_TAG_BLOCKED,
    REASON_TAG_LIMIT,
)


def feed_error_response(
    text: str,
    error_code: str,
    status_code: int,
    legacy_code: str | None = None,
    params: dict | None = None,
) -> Response:
    """Odpoveď `{"error", "error_code"}` s voliteľným `error_params` a starším `code`.

    `legacy_code` je starší kód odpovede (napr. `caption_required`): ak ho odpoveď mala už
    predtým, ostáva vedľa nového `error_code`. `params` (napr. `{"max": 500}`) sú hodnoty,
    ktoré frontend dosadí do prekladu na miesto `{max}`.
    """
    response = error_response(text, error_code, status_code, params=params)
    if legacy_code is not None:
        response.data["code"] = legacy_code
    return response


def login_required_response() -> Response:
    """401: zápis na Nástenke (príspevok, komentár, úprava, zmazanie) vyžaduje prihlásenie.

    Čítanie Nástenky je verejné, preto pohľady používajú `AllowAny` a prihlásenie kontrolujú
    ručne až pri zápise.
    """
    return feed_error_response(
        "Prihlásenie je povinné.",
        "feed_login_required",
        status.HTTP_401_UNAUTHORIZED,
    )


def post_not_found_response() -> Response:
    """404: príspevok neexistuje, nie je pre používateľa viditeľný alebo ho medzitým zmazal iný request.

    Dôvod sa zámerne nerozlišuje (zmazaný, súkromný, blokovanie): rozdielna odpoveď by
    prezradila, že ide o blokovanie.
    """
    return feed_error_response(
        "Príspevok nebol nájdený.",
        "feed_post_not_found",
        status.HTTP_404_NOT_FOUND,
    )


def comment_not_found_response() -> Response:
    """404: komentár neexistuje na tomto príspevku alebo naň používateľ nemá prístup (blokovanie)."""
    return feed_error_response(
        "Komentár nebol nájdený.",
        "feed_comment_not_found",
        status.HTTP_404_NOT_FOUND,
    )


def caption_required_response() -> Response:
    """400: voľný príspevok nesmie ostať bez textu aj bez fotky (vytvorenie aj úprava textu)."""
    return feed_error_response(
        "Voľný príspevok musí mať text alebo fotku.",
        "feed_caption_required",
        status.HTTP_400_BAD_REQUEST,
        legacy_code="caption_required",
    )


def comment_text_required_response() -> Response:
    """400: text komentára alebo odpovede nesmie byť prázdny (vytvorenie aj úprava)."""
    return feed_error_response(
        "Komentár nesmie byť prázdny.",
        "feed_comment_text_required",
        status.HTTP_400_BAD_REQUEST,
        legacy_code="text_required",
    )


def _unmapped_validation_error_response(text: str, legacy_code: str | None) -> Response:
    """Záloha pre `ValidationError`, ktorú API nevie vyvolať a nemá preklad: text a starší kód ako doteraz."""
    payload = {"error": text, "code": legacy_code}
    return Response(payload, status=status.HTTP_400_BAD_REQUEST)


def comment_validation_error_response(exc) -> Response:
    """400 na `ValidationError` modelu komentára: limit textu a rodič odpovede, ktorý medzitým zmizol.

    Mapuje sa podľa staršieho kódu výnimky. Text zostáva taký, aký hlási model; zhodu s
    katalógom stráži test `test_api_error_codes_feed.py`.
    """
    text = " ".join(exc.messages)
    legacy_code = getattr(exc, "code", None)
    if legacy_code == "max_length":
        return feed_error_response(
            text,
            "feed_comment_text_too_long",
            status.HTTP_400_BAD_REQUEST,
            legacy_code=legacy_code,
            params={"max": MAX_TEXT_LENGTH},
        )
    if legacy_code == "reply_parent_missing":
        return feed_error_response(
            text,
            "feed_reply_parent_missing",
            status.HTTP_400_BAD_REQUEST,
            legacy_code=legacy_code,
        )
    if legacy_code == "reply_depth_exceeded":
        return feed_error_response(
            text,
            "feed_reply_depth_exceeded",
            status.HTTP_400_BAD_REQUEST,
            legacy_code=legacy_code,
        )
    return _unmapped_validation_error_response(text, legacy_code)


def post_validation_error_response(exc, legacy_code: str | None) -> Response:
    """400 na `ValidationError` pri vytvorení alebo úprave príspevku: limit textu a označenia.

    `legacy_code` je kód výnimky (aj keď je zabalená do `error_dict`, viď
    `feed_posts._validation_error_code`). Zdieľanie neviditeľného zdroja sem nepatrí: tomu
    pohľad vždy vráti jednu a tú istú odpoveď, aby sa nedali zisťovať cudzie ID.
    """
    text = " ".join(exc.messages)
    if legacy_code == "max_length":
        return feed_error_response(
            text,
            "feed_post_text_too_long",
            status.HTTP_400_BAD_REQUEST,
            legacy_code=legacy_code,
            params={"max": MAX_TEXT_LENGTH},
        )
    if legacy_code == REASON_TAG_BLOCKED:
        return feed_error_response(
            text,
            "feed_tag_blocked",
            status.HTTP_400_BAD_REQUEST,
            legacy_code=legacy_code,
        )
    if legacy_code == REASON_TAG_LIMIT:
        return feed_error_response(
            text,
            "feed_tag_limit_reached",
            status.HTTP_400_BAD_REQUEST,
            legacy_code=legacy_code,
            params={"max": MAX_FEED_POST_TAGS},
        )
    return _unmapped_validation_error_response(text, legacy_code)
