"""Chybové kódy z backendu a katalógy prekladov frontendu (nález 385, rozhodnutie R96).

Test prečíta zdrojové súbory oblastí nálezu 385 (stromom `ast`, nič sa nespúšťa) a zistí, aké kódy
chýb posielajú: `error_response(text, kód, …)`, `json_error_response(text, kód, …)`, `feed_error_response(text, kód, …)`
(Nástenka, `accounts/feed_api_errors.py`),
`validation_envelope_response(text, kód, …)`, `field_error_response(pole, text, kód, …)` a
`ValidationError(text, code=kód)` (DRF aj Django, text aj v `_(…)`) a `ModerationRejectedError(text, code=kód)` (výnimka
nečitateľnej fotky; bez `code` ide o predvolený kód moderácie), ale aj slovník odpovede s kľúčmi `error` a `error_code`
(`JsonResponse({"error": text, "error_code": kód, …})`, neočakávaná chyba servera v `swaply/middleware.py`) a obmedzenie
počtu požiadaviek `rate_limit(message=text, error_code=kód)` (štyri obmedzenia správ v `swaply/rate_limiting.py`); obmedzenie
bez vlastného textu a kódu dostane všeobecný `rate_limited` a vetu z konštánt `DEFAULT_RATE_LIMIT_*` toho istého súboru
(časť 5J, K80), vlastný text bez vlastného kódu sa hlási ako chyba. Potom overí:

- každý kód má preklad vo všetkých šiestich katalógoch `frontend/messages/*.json` (`apiErrors.<kód>`),
- slovenský katalóg obsahuje presne text, ktorý posiela server (okrem textov s poradovým číslom alebo
  s názvom poľa, ktoré kód nemá v texte),
- v katalógoch nie je kód, ktorý žiadny z prečítaných súborov ani Django neposiela,
- v prečítaných súboroch nezostala chyba bez kódu (`Response({"error": …})`, `ValidationError` bez `code`),
  okrem výnimiek zapísaných nižšie aj s dôvodom,
- chyby prihlásenia cez Google, ktoré nejdú v JSON, ale ako `?error=<kód>` v presmerovaní okna na frontendový callback
  (`google_oauth_simple.py`, nález 395), majú preklad v katalógoch a zhodujú sa so zoznamom `GOOGLE_OAUTH_ERROR_CODES`
  vo frontende (`googleOAuthErrors.ts`).

Pri ďalšej oblasti nálezu 385 sa jej súbory pridajú do `SUBORY_OBLASTI_5` a podobne. Zo súborov, ktoré slúžia viacerým
oblastiam (`swaply/validators.py`, `accounts/views/push.py`), sa berú len funkcie danej oblasti (`FUNKCIE_OBLASTI_3`,
`FUNKCIE_OBLASTI_4`, `FUNKCIE_OBLASTI_5`).
"""

import ast
import json
import re
import unittest
from pathlib import Path

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.test import SimpleTestCase
from django.utils import translation

BACKEND_DIR = Path(__file__).resolve().parents[2]
MESSAGES_DIR = BACKEND_DIR.parent / "frontend" / "messages"
JAZYKY = ("sk", "cs", "pl", "en", "de", "hu")

# Oblasť 1: recenzie a žiadosti (cesty od adresára `backend`).
SUBORY_OBLASTI_1 = (
    "accounts/views/reviews.py",
    "accounts/review_serializers.py",
    "accounts/views/skill_requests.py",
    "accounts/views/skill_requests_detail.py",
    "accounts/views/skill_request_terminations.py",
    "accounts/skill_request_serializers.py",
)
# Oblasť 2: prihlásenie, registrácia, overenie emailu a obnova hesla. Súbor `swaply/validators.py` slúži aj
# iným oblastiam (profil, fotky): jeho funkcie z iných oblastí sú vo `VYNECHANE_FUNKCIE`.
SUBORY_OBLASTI_2 = (
    "accounts/auth_serializers.py",
    "accounts/name_normalization.py",
    "accounts/views/auth_registration_views.py",
    "accounts/views/auth.py",
    "accounts/views/password_reset.py",
    "accounts/views/email_check.py",
    "swaply/validators.py",
)
# Oblasť 3: nahrávanie fotiek ponúk a portfólia a kontrola fotiek (moderácia, obsah súboru). Fotky v Nástenke a v
# správach patria do ďalších oblastí, ich súbory sem nepatria.
SUBORY_OBLASTI_3 = (
    "accounts/views/skills_upload.py",
    "accounts/views/skills.py",
    "accounts/offer_image_upload.py",
    "accounts/avatar_images.py",
    "swaply/image_moderation.py",
    "swaply/staged_image_moderation.py",
    "portfolio/image_views.py",
    "portfolio/local_upload_views.py",
)
# Zo súborov spoločných pre viac oblastí sa pre oblasť 3 berú len tieto funkcie (celý súbor patrí do oblasti 2).
FUNKCIE_OBLASTI_3 = {"swaply/validators.py": {"validate_image_file"}}
# Oblasť 4: uloženie profilu (validácie polí a odpoveď s chybami), zmazanie účtu a nahlásenie používateľa. Fotky avatara
# patria do oblasti 3, texty bez kódu v konceptoch (`save_draft_view` a ďalšie) sú vo `VYNECHANE_FUNKCIE`.
SUBORY_OBLASTI_4 = (
    "accounts/profile_validation_mixin.py",
    "accounts/name_normalization.py",
    "swaply/name_validation.py",
    "accounts/views/profile.py",
    "accounts/views/account_deletion.py",
    "accounts/views/user_reports.py",
)
# Validátory mena, telefónu, odkazov sociálnych sietí a bio z `swaply/validators.py` patria do oblasti 4.
FUNKCIE_OBLASTI_4 = {
    "swaply/validators.py": {"validate_name", "validate_phone", "validate_url", "validate_bio"}
}
# Oblasť 5: Nástenka, správy, upozornenia, kontakt a centrálne odpovede servera. Zatiaľ neočakávaná chyba servera
# (stav 500, nález 412), nahlasovanie fotiek a príspevkov (časť 5A, K76), príspevky, komentáre, úpravy, označenia a
# zdieľanie na Nástenke (časť 5B, K77), obľúbení používatelia, lajk profilu, načítanie cudzieho profilu a vyhľadávanie
# (časť 5E, K78) a skupiny v správach, pripnutie správy, konverzácia so sebou, zdieľanie ponuky a profilu v správe a štyri
# obmedzenia počtu požiadaviek pre správy (časť 5D, K79), všeobecná obálka chýb a obmedzenie počtu požiadaviek (časť 5J,
# K80), uloženie volieb upozornení (časť 5H, K80) a kontaktný formulár (časť 5G, K80); súbory ďalších častí nálezu 385 sa
# pridávajú sem. Zvyšok správ
# (`message_views.py`, `conversation_views.py`, `offer_share_views.py`, `profile_share_views.py`, `serializers.py`) sem
# zatiaľ nepatrí: jeho zostávajúce texty bez kódu (napríklad „Either text or image is required.“) rozhranie nahradí vetou
# všeobecnej obálky chýb; posudzuje ich kontrola úplnosti (`test_api_error_codes_uplnost.py`, K81). Dôvod odmietnutia
# fotky v správe (`messaging/api/message_image_errors.py`, časť 5D, K80) sem tiež nepatrí: jeho kódy sú v oblasti 3 pri
# `validate_image_file` a pomocník ich len prenáša.
SUBORY_OBLASTI_5 = (
    "swaply/middleware.py",
    "accounts/views/photo_reports.py",
    "accounts/views/feed_reports.py",
    "accounts/feed_api_errors.py",
    "accounts/views/feed_posts.py",
    "accounts/views/feed_comments.py",
    "accounts/views/feed_edits.py",
    "accounts/views/feed_interaction_helpers.py",
    "accounts/views/feed_tags.py",
    "accounts/views/dashboard_views/favorites.py",
    "accounts/views/profile_likes.py",
    "accounts/views/dashboard_views/public_profiles.py",
    "accounts/views/search_api_errors.py",
    "accounts/views/search.py",
    "accounts/views/search_global.py",
    "accounts/views/dashboard_views/search.py",
    "swaply/rate_limiting.py",
    "messaging/api/messaging_api_errors.py",
    "messaging/api/group_views.py",
    "accounts/views/contact.py",
    "accounts/contact_serializers.py",
)
# Z `accounts/views/push.py` sa pre oblasť 5 berie len uloženie volieb upozornení (časť 5H, K80): ostatné koncové body
# (verejný kľúč, registrácia a zrušenie odberu push) používateľovi chybu neukážu, frontend ich zapíše len do konzoly.
FUNKCIE_OBLASTI_5 = {"accounts/views/push.py": {"push_preferences_view"}}
# Funkcie zo spoločných súborov, ktoré sa čítajú napriek `VYNECHANE_FUNKCIE` (zlúčené oblasti 3, 4 a 5).
FUNKCIE_OBLASTI = {
    cesta: FUNKCIE_OBLASTI_3.get(cesta, set())
    | FUNKCIE_OBLASTI_4.get(cesta, set())
    | FUNKCIE_OBLASTI_5.get(cesta, set())
    for cesta in FUNKCIE_OBLASTI_3.keys()
    | FUNKCIE_OBLASTI_4.keys()
    | FUNKCIE_OBLASTI_5.keys()
}
SUBORY_OBLASTI = (
    SUBORY_OBLASTI_1 + SUBORY_OBLASTI_2 + SUBORY_OBLASTI_3 + SUBORY_OBLASTI_4 + SUBORY_OBLASTI_5
)
TVAR_KODU = re.compile(r"^[a-z][a-z0-9_]*$")

# Funkcie, ktorých chyby patria do inej oblasti alebo nie sú pre používateľa: zámerne bez kódu v tejto oblasti.
VYNECHANE_FUNKCIE = {
    # Hlavná kontrola ping slúži aplikácii na overenie prihlásenia a používateľ jej text nevidí.
    "accounts/views/auth.py": {"ping_view"},
    # Validátory mena, telefónu, odkazov a bio patria do oblasti 4 (`FUNKCIE_OBLASTI_4`), `validate_image_file` do oblasti 3
    # (`FUNKCIE_OBLASTI_3`). `PasswordValidator.validate_password` a `SecurityValidator.validate_input_safety` nikto
    # nevolá (heslá kontroluje Django cez `AUTH_PASSWORD_VALIDATORS`, profil sanitizuje HTML cez bleach).
    "swaply/validators.py": {
        "validate_password",
        "validate_name",
        "validate_phone",
        "validate_url",
        "validate_bio",
        "validate_input_safety",
        "validate_image_file",
    },
    # Koncepty údajov (`/auth/draft/…`) frontend nevolá a ich texty používateľ nikdy nevidí.
    "accounts/views/profile.py": {"save_draft_view", "get_draft_view", "clear_draft_view"},
    # Všeobecný stavebný kameň odpovedí Nástenky: text a kód dostáva z parametrov, takže nie je miestom chyby; doslovné
    # texty a kódy sú vo volaniach, ktoré ho používajú (časť 5B).
    "accounts/feed_api_errors.py": {"feed_error_response"},
}
# Texty, ktoré ostávajú bez kódu, kým majiteľ nerozhodne o dvojfázovom overení (R12, nález 235).
VYNECHANE_TEXTY = {
    "accounts/auth_serializers.py": {
        "Chyba pri overovaní 2FA.",
        "2FA nie je správne nastavené.",
        "Neplatný 2FA kód.",
        "Vyžaduje sa 2FA kód.",
    },
    # Kontaktný formulár: chybu poľa `captcha_token` stránka nečíta (ukáže všeobecnú vetu rozhrania), preto ostáva bez kódu
    # (časť 5G, K80); validátor CAPTCHA má vlastný kód `captcha_required` s inou vetou (bez bodky).
    "accounts/contact_serializers.py": {"CAPTCHA je povinná."},
}
# Kódy, ktoré neposiela náš kód, ale Django (`AUTH_PASSWORD_VALIDATORS`): kód -> čím sa vyvolá.
EXTERNE_KODY = {
    "password_too_common": ("password", None),
    "password_too_short": ("ab", None),
    "password_entirely_numeric": ("48215390716", None),
    "password_too_similar": ("sonda@example.com", {"username": "sonda", "email": "sonda@example.com"}),
}
# Google prihlásenie (nález 395): chyby nejdú v JSON, ale ako `?error=<kód>` v presmerovaní okna na frontendový callback.
# Kódy sa čítajú z volaní _with_oauth_error; zoznam, ktorý pozná frontend, je v `googleOAuthErrors.ts`.
SUBOR_GOOGLE_PRIHLASENIA = "accounts/views/google_oauth_simple.py"
ZOZNAM_GOOGLE_VO_FRONTENDE = (
    BACKEND_DIR.parent / "frontend" / "src" / "lib" / "googleOAuthErrors.ts"
)


def _text_alebo_none(uzol):
    """Text z doslovného reťazca, aj v `_("…")`; reťazec s výrazom (f-string) a iné uzly dajú `None`."""
    if isinstance(uzol, ast.Constant) and isinstance(uzol.value, str):
        return uzol.value
    if (
        isinstance(uzol, ast.Call)
        and _nazov_volania(uzol) in {"_", "gettext", "gettext_lazy"}
        and len(uzol.args) == 1
    ):
        return _text_alebo_none(uzol.args[0])
    return None


def _prvy_text_chyby(uzol):
    """Text chyby z prvého argumentu `ValidationError`: reťazec alebo slovník `{pole: text}` či `{pole: [text]}`."""
    if isinstance(uzol, ast.Dict) and len(uzol.values) == 1:
        hodnota = uzol.values[0]
        if isinstance(hodnota, ast.List) and len(hodnota.elts) == 1:
            hodnota = hodnota.elts[0]
        return _text_alebo_none(hodnota)
    return _text_alebo_none(uzol)


def _nazov_volania(uzol):
    """Názov volanej funkcie (`error_response`) alebo metódy (`ValidationError` z `serializers.…`)."""
    if isinstance(uzol.func, ast.Name):
        return uzol.func.id
    if isinstance(uzol.func, ast.Attribute):
        return uzol.func.attr
    return None


def _predvolene_obmedzenie(strom):
    """Predvolený `(kód, text)` obmedzenia počtu požiadaviek z konštánt `DEFAULT_RATE_LIMIT_*` modulu alebo `None`."""
    hodnoty = {}
    for uzol in strom.body:
        if (
            isinstance(uzol, ast.Assign)
            and len(uzol.targets) == 1
            and isinstance(uzol.targets[0], ast.Name)
        ):
            hodnoty[uzol.targets[0].id] = _text_alebo_none(uzol.value)
    kod = hodnoty.get("DEFAULT_RATE_LIMIT_ERROR_CODE")
    text = hodnoty.get("DEFAULT_RATE_LIMIT_MESSAGE")
    return (kod, text) if kod and text else None


def _funkcie(strom):
    """Zoznam `(názov, prvý riadok, posledný riadok)` všetkých funkcií a metód v súbore."""
    return [
        (uzol.name, uzol.lineno, uzol.end_lineno)
        for uzol in ast.walk(strom)
        if isinstance(uzol, (ast.FunctionDef, ast.AsyncFunctionDef))
    ]


def _funkcia_na_riadku(funkcie, riadok):
    """Názov najvnútornejšej funkcie, ktorá obsahuje riadok (alebo `None` mimo funkcií)."""
    vhodne = [f for f in funkcie if f[1] <= riadok <= f[2]]
    return min(vhodne, key=lambda f: f[2] - f[1])[0] if vhodne else None


def precitaj_kody(cesta, len_funkcie=None):
    """Vráti `(kody, chyby_bez_kodu)`: slovník kód -> množina textov a zoznam miest bez kódu.

    `len_funkcie` (množina názvov) zúži čítanie na volania vnútri týchto funkcií; vtedy sa `VYNECHANE_FUNKCIE` nepoužijú
    (oblasť 3 berie z `swaply/validators.py` práve funkciu, ktorú oblasť 2 vynecháva).
    """
    zdroj = (BACKEND_DIR / cesta).read_text(encoding="utf-8")
    strom = ast.parse(zdroj)
    funkcie = _funkcie(strom)
    vynechane_funkcie = VYNECHANE_FUNKCIE.get(cesta, set()) if len_funkcie is None else set()
    vynechane_texty = VYNECHANE_TEXTY.get(cesta, set())
    predvolene_obmedzenie = _predvolene_obmedzenie(strom)
    kody = {}
    bez_kodu = []
    for uzol in ast.walk(strom):
        if not isinstance(uzol, ast.Call):
            continue
        funkcia = _funkcia_na_riadku(funkcie, uzol.lineno)
        if funkcia in vynechane_funkcie or (len_funkcie is not None and funkcia not in len_funkcie):
            continue
        nazov = _nazov_volania(uzol)
        kod = text = None
        if (
            nazov in {"error_response", "json_error_response", "feed_error_response"}
            and len(uzol.args) >= 3
        ):
            kod, text = _text_alebo_none(uzol.args[1]), _text_alebo_none(uzol.args[0])
        elif nazov == "validation_envelope_response" and len(uzol.args) >= 4:
            kod, text = _text_alebo_none(uzol.args[1]), _text_alebo_none(uzol.args[0])
        elif nazov == "field_error_response" and len(uzol.args) >= 4:
            kod, text = _text_alebo_none(uzol.args[2]), _text_alebo_none(uzol.args[1])
        elif nazov == "rate_limit":
            kwargs = {k.arg: k.value for k in uzol.keywords}
            if "error_code" not in kwargs and "message" in kwargs:
                # Vlastná veta bez vlastného kódu: frontend by ju v iných jazykoch nahradil všeobecným prekladom.
                bez_kodu.append(
                    f"{cesta}:{uzol.lineno} rate_limit s message bez error_code"
                )
                continue
            if "error_code" not in kwargs and predvolene_obmedzenie is None:
                bez_kodu.append(
                    f"{cesta}:{uzol.lineno} rate_limit bez error_code a bez konštánt DEFAULT_RATE_LIMIT_*"
                )
                continue
            if "error_code" not in kwargs:
                kod, text = predvolene_obmedzenie
            else:
                kod = _text_alebo_none(kwargs["error_code"])
                if "message" in kwargs:
                    text = _text_alebo_none(kwargs["message"])
                else:
                    text = predvolene_obmedzenie[1] if predvolene_obmedzenie else None
        elif nazov == "ValidationError" and uzol.args:
            kwargs = {k.arg: k.value for k in uzol.keywords}
            if "code" not in kwargs:
                if _prvy_text_chyby(uzol.args[0]) not in vynechane_texty:
                    bez_kodu.append(f"{cesta}:{uzol.lineno} ValidationError bez code")
                continue
            kod, text = _text_alebo_none(kwargs["code"]), _prvy_text_chyby(uzol.args[0])
        elif nazov == "ModerationRejectedError":
            kwargs = {k.arg: k.value for k in uzol.keywords}
            if "code" not in kwargs or not uzol.args:
                continue  # predvolený kód `image_moderation_rejected` posiela aj validátor fotiek
            kod, text = _text_alebo_none(kwargs["code"]), _text_alebo_none(uzol.args[0])
        elif nazov in {"Response", "JsonResponse"} and uzol.args and isinstance(uzol.args[0], ast.Dict):
            kluce = [_text_alebo_none(k) for k in uzol.args[0].keys]
            if "error" in kluce and "error_code" in kluce:
                hodnoty = dict(zip(kluce, uzol.args[0].values, strict=True))
                kod, text = _text_alebo_none(hodnoty["error_code"]), _text_alebo_none(hodnoty["error"])
            elif "error" in kluce:
                bez_kodu.append(f"{cesta}:{uzol.lineno} {nazov} s error bez kódu")
                continue
            else:
                continue
        else:
            continue
        kody.setdefault(kod, set()).add(text)
    return kody, bez_kodu


def precitaj_kody_presmerovania(cesta=SUBOR_GOOGLE_PRIHLASENIA):
    """Kódy odovzdané do _with_oauth_error pri presmerovaní okna."""
    strom = ast.parse((BACKEND_DIR / cesta).read_text(encoding="utf-8"))
    kody = set()
    for uzol in ast.walk(strom):
        if isinstance(uzol, ast.Call) and isinstance(uzol.func, ast.Name) and uzol.func.id == "_with_oauth_error":
            kod = _text_alebo_none(uzol.args[1])
            assert kod, f"{cesta}:{uzol.lineno}: chýba textový kód presmerovania"
            kody.add(kod)
    return kody


def precitaj_zoznam_google_z_frontendu(cesta=ZOZNAM_GOOGLE_VO_FRONTENDE):
    """Kódy z poľa `GOOGLE_OAUTH_ERROR_CODES` vo frontende (čítanie textu zdrojového súboru, nič sa nespúšťa)."""
    pole = re.search(
        r"GOOGLE_OAUTH_ERROR_CODES\s*=\s*\[(.*?)\]\s*as const",
        cesta.read_text(encoding="utf-8"),
        re.DOTALL,
    )
    assert pole, "V googleOAuthErrors.ts chýba pole GOOGLE_OAUTH_ERROR_CODES"
    return set(re.findall(r"'([a-z][a-z0-9_]*)'", pole.group(1)))


def vsetky_kody(subory=SUBORY_OBLASTI, funkcie=None):
    """Kódy zo všetkých súborov (predvolene všetkých oblastí) a miesta, kde chýba kód.

    `funkcie` (slovník cesta -> množina funkcií) pridá čítanie len vybraných funkcií zo spoločných súborov.
    """
    kody, bez_kodu = {}, []
    for cesta, len_funkcie in [(c, None) for c in subory] + list((funkcie or {}).items()):
        nove, chyby = precitaj_kody(cesta, len_funkcie)
        for kod, texty in nove.items():
            kody.setdefault(kod, set()).update(texty)
        bez_kodu += chyby
    return kody, bez_kodu


@unittest.skipUnless(
    MESSAGES_DIR.is_dir(), "Katalógy frontendu nie sú v tomto prostredí k dispozícii."
)
class KatalogyChybovychKodovTests(SimpleTestCase):
    """Zhoda kódov z backendu s katalógmi `apiErrors` vo všetkých šiestich jazykoch."""

    @classmethod
    def setUpClass(cls):
        """Prečíta kódy zo zdrojov a šesť katalógov."""
        super().setUpClass()
        cls.kody, cls.bez_kodu = vsetky_kody(funkcie=FUNKCIE_OBLASTI)
        cls.kody_1, _ = vsetky_kody(SUBORY_OBLASTI_1)
        cls.kody_2, _ = vsetky_kody(SUBORY_OBLASTI_2)
        cls.kody_3, _ = vsetky_kody(SUBORY_OBLASTI_3, FUNKCIE_OBLASTI_3)
        cls.kody_4, _ = vsetky_kody(SUBORY_OBLASTI_4, FUNKCIE_OBLASTI_4)
        cls.kody_5, _ = vsetky_kody(SUBORY_OBLASTI_5, FUNKCIE_OBLASTI_5)
        cls.kody_google = precitaj_kody_presmerovania()
        cls.katalogy = {
            jazyk: json.loads(
                (MESSAGES_DIR / f"{jazyk}.json").read_text(encoding="utf-8")
            ).get("apiErrors", {})
            for jazyk in JAZYKY
        }

    def test_zdroje_oblasti_posielaju_kody_v_spravnom_tvare(self):
        """Oblasti majú 47, 42, 22, 32 a 66 kódov a opakujú sa len štyri kódy oblasti 4 s oblasťou 2 a kód
        `invalid_data` všeobecnej obálky chýb (oblasť 5, časť 5J), ktorý má aj oblasť 2 a 4; kód tvoria malé písmená,
        číslice a podčiarkovníky."""
        self.assertEqual(len(self.kody_1), 47)
        self.assertEqual(len(self.kody_2), 42)
        self.assertEqual(len(self.kody_3), 22)
        self.assertEqual(len(self.kody_4), 32)
        self.assertEqual(
            set(self.kody_5),
            {
                "server_error",
                "report_reason_required",
                "report_reason_too_long",
                "report_description_too_long",
                "photo_report_duplicate",
                "photo_report_own",
                "photo_report_not_found",
                "feed_post_report_duplicate",
                # Časť 5B (K77): Nástenka, príspevky, komentáre, úpravy, označenia a zdieľanie.
                "feed_login_required",
                "feed_post_not_found",
                "feed_comment_not_found",
                "feed_tag_not_found",
                "feed_post_delete_forbidden",
                "feed_comment_delete_forbidden",
                "feed_post_edit_forbidden",
                "feed_comment_edit_forbidden",
                "feed_comment_text_required",
                "feed_reply_parent_invalid",
                "feed_reply_parent_missing",
                "feed_reply_depth_exceeded",
                "feed_reply_anchor_invalid",
                "feed_reply_anchor_missing",
                "feed_comment_text_too_long",
                "feed_post_text_too_long",
                "feed_caption_required",
                "feed_cannot_remove_last_content",
                "feed_invalid_post_type",
                "feed_multiple_shared_sources",
                "feed_free_post_cannot_share",
                "feed_shared_source_required",
                "feed_shared_source_missing",
                "feed_invalid_tagged_user_ids",
                "feed_tag_blocked",
                "feed_tag_limit_reached",
                # Časť 5E (K78): obľúbení používatelia, lajk profilu, načítanie cudzieho profilu a vyhľadávanie.
                "user_not_found",
                "favorite_own_profile",
                "favorite_type_unsupported",
                "profile_like_own",
                "search_query_too_long",
                "search_parameter_invalid",
                # Časť 5D (K79): správy (štyri obmedzenia počtu požiadaviek, skupiny, pripnutie, konverzácia so sebou,
                # zdieľanie ponuky a profilu v správe).
                "messaging_open_rate_limited",
                "messaging_send_rate_limited",
                "messaging_mark_read_rate_limited",
                "messaging_request_action_rate_limited",
                "messaging_group_name_required",
                "messaging_group_limit_exceeded",
                "messaging_group_invite_self",
                "messaging_group_invitation_not_pending",
                "messaging_group_owner_required",
                "messaging_group_access_denied",
                "messaging_group_not_found",
                "messaging_group_invitation_not_found",
                "messaging_group_action_invalid",
                "messaging_action_failed",
                "messaging_pin_deleted_message",
                "messaging_self_conversation",
                "messaging_shared_offer_unavailable",
                "messaging_shared_profile_unavailable",
                # Časť 5J (K80, R112): všeobecná obálka chýb DRF (`custom_exception_handler`): `invalid_data` pri 400
                # (ten istý kód a text ako pri prihlásení a profile) a `request_failed` pri ostatných stavoch;
                # `rate_limited` je všeobecný kód odpovede 429 pre obmedzenia bez vlastného kódu, `search_rate_limited`
                # kód vyhľadávania, ktoré si drží doterajšiu vetu (na stránke vyhľadávania sa ukazuje).
                "invalid_data",
                "request_failed",
                "rate_limited",
                "search_rate_limited",
                # Časť 5G (K80): kontaktný formulár (správa povinná, správa príliš dlhá, odoslanie e-mailu zlyhalo).
                "contact_message_required",
                "contact_message_too_long",
                "contact_send_failed",
                # Nález 480: zápis z karty, ktorá zobrazuje iný účet než prihlásený.
                "account_mismatch",
            },
        )
        # Oblasť 5 sa s ostatnými prekrýva len v kóde `invalid_data` (text „Neplatné údaje“ je rovnaký).
        ostatne_oblasti = (
            set(self.kody_1) | set(self.kody_2) | set(self.kody_3) | set(self.kody_4)
        )
        self.assertEqual(set(self.kody_5) & ostatne_oblasti, {"invalid_data"})
        self.assertEqual(set(self.kody_1) & set(self.kody_2), set())
        self.assertEqual(set(self.kody_3) & (set(self.kody_1) | set(self.kody_2)), set())
        # Profil používa obálku chýb `invalid_data` z prihlásenia a kódy odkazov z `normalize_url` (oblasť 2).
        self.assertEqual(
            set(self.kody_4) & set(self.kody_2),
            {
                "invalid_data",
                "company_name_too_short",
                "url_scheme_required",
                "url_too_long",
            },
        )
        self.assertEqual(set(self.kody_4) & (set(self.kody_1) | set(self.kody_3)), set())
        for kod in self.kody:
            self.assertRegex(kod, TVAR_KODU)

    def test_kazdy_kod_ma_jeden_text(self):
        """Ten istý kód neoznačuje dva rôzne texty (okrem textov s poradovým číslom, ktoré sú `None`)."""
        for kod, texty in self.kody.items():
            self.assertLessEqual(len({t for t in texty if t is not None}), 1, kod)

    def test_kazdy_kod_ma_preklad_vo_vsetkych_siestich_jazykoch(self):
        """Kód z backendu (aj z Djanga) chýba v katalógu: používateľ by v tom jazyku videl slovenský text."""
        vsetky = set(self.kody) | set(EXTERNE_KODY) | self.kody_google
        for jazyk, katalog in self.katalogy.items():
            chybajuce = sorted(vsetky - set(katalog))
            self.assertEqual(chybajuce, [], f"{jazyk}: chýbajú preklady kódov")
            prazdne = sorted(k for k in vsetky if not str(katalog.get(k, "")).strip())
            self.assertEqual(prazdne, [], f"{jazyk}: prázdne preklady")

    def test_katalogy_nemaju_kod_ktory_backend_neposiela(self):
        """Kľúč v `apiErrors` bez kódu v prečítaných súboroch: pridaj súbor do `SUBORY_OBLASTI_*` alebo kľúč zmaž."""
        poslane = set(self.kody) | set(EXTERNE_KODY) | self.kody_google
        for jazyk, katalog in self.katalogy.items():
            self.assertEqual(sorted(set(katalog) - poslane), [], jazyk)

    def test_presmerovania_google_posielaju_osem_kodov_v_spravnom_tvare(self):
        """Prihlásenie cez Google presmeruje okno s ôsmimi kódmi (štart aj callback) a žiadny nie je aj v JSON chybách."""
        self.assertEqual(len(self.kody_google), 8)
        self.assertEqual(self.kody_google & set(self.kody), set())
        for kod in self.kody_google:
            self.assertRegex(kod, TVAR_KODU)

    @unittest.skipUnless(
        ZOZNAM_GOOGLE_VO_FRONTENDE.is_file(),
        "Zdrojové súbory frontendu nie sú v tomto prostredí k dispozícii.",
    )
    def test_zoznam_google_kodov_vo_frontende_sedi_s_backendom(self):
        """Frontend preloží len kódy zo svojho zoznamu: nový kód na backende bez zápisu vo frontende by sa ukázal ako
        všeobecná chyba a kód vo frontende, ktorý backend neposiela, by visel naprázdno."""
        self.assertEqual(precitaj_zoznam_google_z_frontendu(), self.kody_google)

    def test_externe_kody_naozaj_vyrobi_django(self):
        """Každý externý kód vyvolá validátor hesla Djanga (nový kód by v katalógu visel naprázdno)."""
        for kod, (heslo, udaje) in EXTERNE_KODY.items():
            pouzivatel = None
            if udaje is not None:
                from accounts.models import User

                pouzivatel = User(**udaje)
            with self.assertRaises(DjangoValidationError) as ctx:
                validate_password(heslo, user=pouzivatel)
            self.assertIn(kod, [chyba.code for chyba in ctx.exception.error_list], kod)

    def test_slovensky_katalog_externych_kodov_sedi_s_textom_djanga(self):
        """Text, ktorý Django posiela v slovenčine, katalóg opakuje (okrem textu s názvom údaju v hlásení o podobnosti)."""
        with translation.override("sk"):
            for kod, (heslo, udaje) in EXTERNE_KODY.items():
                if kod == "password_too_similar":
                    continue
                with self.assertRaises(DjangoValidationError) as ctx:
                    validate_password(heslo)
                texty = {
                    chyba.code: str(chyba.message % (chyba.params or {}))
                    for chyba in ctx.exception.error_list
                }
                self.assertEqual(self.katalogy["sk"][kod], texty[kod], kod)

    def test_slovensky_katalog_obsahuje_presny_text_zo_servera(self):
        """Server posiela slovenský text; katalóg ho opakuje (preklad iných jazykov z neho vychádza)."""
        for kod, texty in self.kody.items():
            for text in texty:
                if text is not None:
                    self.assertEqual(self.katalogy["sk"][kod], text, kod)

    def test_v_oblasti_nezostala_chyba_bez_kodu(self):
        """Nová chyba v týchto súboroch musí mať kód a preklad: `error_response`, `field_error_response`
        alebo `ValidationError(…, code=…)`."""
        self.assertEqual(self.bez_kodu, [])
