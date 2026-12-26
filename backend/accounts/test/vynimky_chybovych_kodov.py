"""Zapísané výnimky kontroly úplnosti chybových kódov (nález 385, K81, rozhodnutie R114).

Test `test_api_error_codes_uplnost.py` nájde v produkčnom backende každé miesto, ktoré posiela text chyby bez kódu pre
preklad. Také miesto je v poriadku len vtedy, keď text používateľ nikdy neuvidí, alebo keď o ňom rozhodol majiteľ.
Každá výnimka je tu zapísaná takto:

- `VYNIMKY[cesta][funkcia] = (počet, dôvod)`: cesta je od adresára `backend`, funkcia je aj s triedou (`Trieda.metóda`)
  a počet je presný počet miest v nej (test ohlási novú aj zaniknutú výnimku, aj zmenený počet),
- dôvod (`Dovod`) je text s vysvetlením, prečo text nikto nevidí, a dôkazy (`Dokaz`): súbor alebo adresár od koreňa
  repozitára a fragment, ktorý v ňom MUSÍ byť (napríklad kľúč pevnej vety rozhrania) alebo NESMIE byť (adresa, ktorú
  frontend nevolá). Dôkazy test overuje len v prostredí, kde je `frontend/src` (bez frontendu sa preskočí celý test
  dôkazov, aj s dôkazmi o backendových súboroch), a len ako prítomnosť alebo neprítomnosť zapísaného fragmentu: odhalí
  zmiznutie vety aj objavenie sa nevolanej adresy, no nie zmenu spôsobu, akým frontend text ukáže (napríklad čítanie
  `data.error` pridané pred zachovanú zálohu). Tú musí posúdiť kontrola volajúcich miest pri zmene frontendu.

Keď sa dôkaz pokazí, text už možno vidieť. Najprv overte, čo používateľ vidí, a potom buď pošlite text s kódom
(`error_response(text, kód, stav)` a kód pridajte do šiestich katalógov `apiErrors` vo `frontend/messages`), alebo
opravte dôkaz aj dôvod. Dôvody boli overené čítaním kódu 9. 12. 2026 (K81); časti 5C až 5K mapovania sú v karte K75.
"""

from typing import NamedTuple


class Dokaz(NamedTuple):
    """Fragment, ktorý musí (`ma_byt`) alebo nesmie byť v súbore či adresári (cesta od koreňa repozitára)."""

    cesta: str
    fragment: str
    ma_byt: bool = True


class Dovod(NamedTuple):
    """Prečo text bez kódu ostáva a čím sa to overuje."""

    text: str
    dokazy: tuple = ()


# Obálka chýb z `custom_exception_handler` (K80, časť 5J): každú výnimku DRF zabalí s kódom `invalid_data` alebo
# `request_failed`, text poľa ostáva len vo `validation_errors`.
OBALKA_INVALID = Dokaz("backend/swaply/middleware.py", '"error_code": "invalid_data"')
OBALKA_REQUEST = Dokaz("backend/swaply/middleware.py", '"error_code": "request_failed"')
CITA_LEN_FOTKU = Dokaz(
    "frontend/src/components/dashboard/modules/messages/messagingApi.ts",
    "firstImageValidationMessage",
)
SPRAVY = "frontend/src/components/dashboard/modules/messages/"
PROFIL = "frontend/src/components/dashboard/modules/profile/"

DOVOD_2FA = Dovod(
    "Dvojfázové overenie (2FA) je rozpracované a o jeho podobe ešte nerozhodol majiteľ (R12, nález 235). Jeho štyri "
    "texty ostávajú bez kódu zámerne (rozhodnutie R114, bod 3, 9. 12. 2026); kód a preklad pribudnú s rozhodnutím "
    "o 2FA."
)
DOVOD_CAPTCHA = Dovod(
    "Chybu poľa `captcha_token` stránka kontaktu nečíta: `contactErrors.ts` číta len polia `email` a `message` "
    "a všeobecné `error`, pri inej chybe ukáže vetu rozhrania. Samotný validátor CAPTCHA posiela vlastný kód "
    "`captcha_required` (časť 5G, K80).",
    (
        Dokaz(
            "frontend/src/components/contact/contactErrors.ts",
            "field: 'email' | 'message'",
        ),
    ),
)
DOVOD_NAHLASENIE_CHYBY = Dovod(
    "Formulár nahlásenia chyby kontroluje povinné polia sám (texty rozhrania) a zo `validation_errors` číta len NÁZVY "
    "polí: pri chybe poľa ukáže vetu rozhrania, text servera nikdy (`getServerFieldErrors` v `BugReportForm.tsx`).",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/bug-report/BugReportForm.tsx",
            "errors.title = invalidMessage",
        ),
    ),
)
DOVOD_MODELY_ADMINISTRACIA = Dovod(
    "Texty modelov v `clean()` sa z API nevolajú: Django REST framework `Model.clean()` nevolá a `full_clean()` na "
    "recenzii ani na notifikácii sledovania v pohľadoch a serializéroch nikto nevolá (vyhľadávanie `full_clean(` "
    "a `.clean()` v `backend`, K81; volajú ho len `portfolio/models.py` a služba sledovaní pre `OfferWatch`). "
    "Pravidlá recenzie kontroluje s kódmi `accounts/review_serializers.py` (oblasť 1, K69); `clean()` vidí len "
    "administrácia (formulár Djanga volá `full_clean`), kde stačí slovenský text (časť 5K, K75).",
    (
        Dokaz("backend/accounts/views", "full_clean(", False),
        Dokaz("backend/accounts/review_serializers.py", "full_clean(", False),
        Dokaz("backend/accounts/offer_watch_serializers.py", "full_clean(", False),
    ),
)
DOVOD_PORTFOLIO_MODEL = Dovod(
    "`PortfolioItem.save()` volá `full_clean()`, takže `clean()` je len poslednou poistkou: súvisiacu ponuku serializér "
    "obmedzuje na ponuky prihláseného používateľa (cudziu odmietne pred uložením), a titulná fotka sa nastavuje len "
    "z fotiek tej istej položky (`image_views.py`). Rozhranie nevie vyvolať ani jeden z dvoch textov (časť 5K, K75; "
    "otvorená otázka z K75 overená v K81).",
    (
        Dokaz(
            "backend/portfolio/serializers.py", 'self.fields["related_offer"].queryset'
        ),
        Dokaz(
            "backend/portfolio/image_views.py",
            "item.images.select_for_update().get(id=image_id)",
        ),
    ),
)
DOVOD_PORTFOLIO_TELO = Dovod(
    "Text sa pošle len vtedy, keď telo požiadavky nie je objekt (napríklad zoznam alebo text). Frontend posiela vždy "
    "objekt s poľami položky, takže ho používateľ vidieť nemôže; chyby polí položky majú kódy (`html_not_allowed`, "
    "`invalid_category`, `max_length`) a prekladá ich `portfolioApiErrors.ts` (časť 5I, K75).",
    (Dokaz(PROFIL + "portfolioApiErrors.ts", "html_not_allowed"),),
)
DOVOD_PORTFOLIO_PORADIE = Dovod(
    "Zlyhanie zmeny poradia v portfóliu ukáže pevná veta rozhrania `portfolio.orderSaveFailed` "
    "(`PortfolioReorderableLayout.tsx`), text servera sa nezobrazí (časť 5I, K75).",
    (Dokaz(PROFIL + "PortfolioReorderableLayout.tsx", "portfolio.orderSaveFailed"),),
)
DOVOD_PONUKY_POLIA = Dovod(
    "Chyby polí karty ponuky používateľ nikdy neuvidí: `serializer_validation_error_response` pridá k chybám polí "
    "všeobecný `code` a `error`, podľa ktorých rozhranie ukáže vlastnú preloženú vetu (`getOfferSaveErrorMessage`: "
    "`skills.validationFailed`, `skills.saveFailed` a ďalšie), a text poľa nečíta (K71, časť 5F, K75).",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/skills/offerSaveErrors.ts",
            "skills.validationFailed",
        ),
        Dokaz("backend/accounts/views/skill_errors.py", "VALIDATION_FAILED_CODE"),
    ),
)
DOVOD_SLEDOVANIA_POLIA = Dovod(
    "Dialóg sledovania ponúk ukáže vlastnú preloženú vetu podľa druhu chyby; z odpovede číta len `code`, stav HTTP "
    "a názvy polí (`normalizeOfferWatchApiError`), text servera nikdy (časť 5F, K75).",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/offer-watch/offerWatchApi.ts",
            "offer_watch_validation_failed",
        ),
    ),
)
DOVOD_PUSH_ODBERY = Dovod(
    "Registráciu a zrušenie odberu push posiela prehliadač na pozadí. Pri chybe frontend zapíše chybu do konzoly "
    "a ukáže vlastnú pevnú vetu (`notifications.pushEnableFailed`, `notifications.pushUnregisterFailed`), text servera "
    "nikdy (`usePushMessagesPreference.ts`, časť 5H, K75).",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/notifications/usePushMessagesPreference.ts",
            "notifications.pushEnableFailed",
        ),
    ),
)
DOVOD_PUSH_VOLBY = Dovod(
    "Veta o prázdnej zmene volieb je len vo `validation_errors` obálky `invalid_data`, ktorú `push_preferences_view` už "
    "posiela s kódom (časť 5H, K80). Frontend posiela vždy presne jednu voľbu (`mapStatePatchToApiPatch`), takže "
    "prázdna zmena nastať nemôže.",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/notifications/useNotificationPreferences.ts",
            "mapStatePatchToApiPatch(key, value)",
        ),
    ),
)
DOVOD_UVODNE_OBRAZOVKY = Dovod(
    "Stav úvodných obrazoviek ukladá aplikácia na pozadí: pri chybe vráti stav späť a chybu zapíše len do konzoly "
    "(`logClientError`), používateľovi nič neukáže. Texty o tvare požiadavky (`Expected an object.` a podobne) "
    "nastanú len pri vymyslenej požiadavke, frontend posiela vždy objekt so stavom a krokom (časť 5H, K75).",
    (
        Dokaz(
            "frontend/src/components/dashboard/onboarding/DesktopOnboardingContext.tsx",
            "Desktop onboarding state update failed",
        ),
        Dokaz(
            "frontend/src/components/dashboard/onboarding/MobileOnboardingContext.tsx",
            "Mobile onboarding state update failed",
        ),
    ),
)
DOVOD_PRIHLASENIE_401 = Dovod(
    "Neprihláseného používateľa odmietne DRF (`IsAuthenticated`) ešte pred vstupom do pohľadu; vetva s `detail` sa "
    "vykoná len vtedy, keď sa používateľ zmaže počas požiadavky. Frontend podľa stavu 401 obnoví prihlásenie alebo "
    "odhlási (`AuthContext.tsx`, pri úvodných obrazovkách len zapíše chybu do konzoly) a text odpovede nikdy "
    "nezobrazí.",
    (Dokaz("frontend/src/contexts/AuthContext.tsx", "status === 401"),),
)
DOVOD_OBNOVA_TOKENU = Dovod(
    "Obnovu prihlásenia (`/token/refresh/`) volá aplikácia na pozadí: pri stave 429 počká 60 sekúnd "
    "(`refreshDisabledUntil`), pri 401 overí reláciu alebo odhlási, pri 503 ostane prihlásená a obnovu skúsi neskôr; "
    "texty odpovedí (`Too many refresh attempts`, `Invalid authentication credentials`, "
    "`Token refresh temporarily unavailable`) nikdy nezobrazí (`lib/api.ts`, časť 5J, K80).",
    (Dokaz("frontend/src/lib/api.ts", "refreshDisabledUntil = Date.now() + 60_000;"),),
)
DOVOD_CSRF = Dovod(
    "Text `CSRF token missing` frontend nezobrazuje, ale používa na rozhodnutie: `shouldRetryWithFreshCsrf` v "
    "`lib/api.ts` pri odpovedi 403 hľadá v texte reťazec `csrf` a vtedy požiadavku zopakuje s novým tokenom. Preklad "
    "alebo zmena textu by opakovanie pokazila. Používateľ ho nevidí (nález 412: pri 403 bez použiteľného textu "
    "ukáže rozhranie vetu akcie).",
    (Dokaz("frontend/src/lib/api.ts", "shouldRetryWithFreshCsrf"),),
)
DOVOD_PING = Dovod(
    "Koncový bod `/auth/ping/` je pomocná kontrola: frontend ho nevolá (v `frontend/src` nie je `auth/ping`), takže "
    "jeho texty používateľ nevidí.",
    (Dokaz("frontend/src", "auth/ping", False),),
)
DOVOD_KONCEPTY = Dovod(
    "Koncepty údajov (`/auth/draft/…`) frontend nevolá (v `frontend/src` nie je `auth/draft`), takže ich texty "
    "používateľ nikdy nevidí.",
    (Dokaz("frontend/src", "auth/draft", False),),
)
DOVOD_VALIDATORY_HESLA = Dovod(
    "`PasswordValidator` a `SecurityValidator` nikto nevolá: heslá kontroluje Django cez `AUTH_PASSWORD_VALIDATORS` "
    "(kódy `password_*`, oblasť 2, K72) a profil sanitizuje HTML cez bleach. Texty ostali v nepoužívanom kóde.",
    (Dokaz("backend/swaply/settings_split/passwords.py", "CommonPasswordValidator"),),
)
DOVOD_FOTKY_NASTENKY = Dovod(
    "Zlyhanie nahrania fotky v Nástenke ukáže len NÁZVY zlyhaných súborov (`failure.file.name`); `failure.error` s "
    "textom servera sa nikde nečíta. Výber súboru kontroluje klient sám v jazyku rozhrania (`imagePickError`) a dôvod "
    "odmietnutia fotky po nahraní ide inou cestou (nález 396). Časť 5C, K75.",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/feed/FeedPostComposerForm.tsx",
            "failure.file.name",
        ),
        Dokaz(
            "frontend/src/components/dashboard/modules/feed/FeedPostEditModal.tsx",
            "failure.file.name",
        ),
    ),
)
DOVOD_PRIJEMCOVIA = Dovod(
    "Prázdny výber príjemcov kontroluje samo rozhranie: tlačidlo je vypnuté (`selectedRecipients.length === 0`) a "
    "pri odoslaní sa ukáže veta rozhrania `messages.forwardRecipientsRequired`. Server odmietne až vymyslenú "
    "požiadavku a jeho veta by sa aj tak nezobrazila: `ValidationError` ide cez `custom_exception_handler`, ktorý ju "
    "zabalí do obálky `invalid_data` (K80), a čítač chýb správ číta z `validation_errors` len pole `image` (časť 5D).",
    (
        Dokaz(SPRAVY + "ForwardMessageModal.tsx", "messages.forwardRecipientsRequired"),
        Dokaz(PROFIL + "OfferShareModal.tsx", "selectedRecipients.length === 0"),
        Dokaz(PROFIL + "ProfileShareModal.tsx", "selectedRecipients.length === 0"),
        OBALKA_INVALID,
        CITA_LEN_FOTKU,
    ),
)
DOVOD_NAZOV_SKUPINY = Dovod(
    "Prázdny názov skupiny kontroluje samo rozhranie pri vytvorení aj pri premenovaní (`messages.groupNameRequired`); "
    "veta serializéra ide cez `custom_exception_handler` v obálke `invalid_data` (K80) a čítač chýb správ číta z "
    "`validation_errors` len pole `image`. Chyby skupiny z pohľadu `group_views.py` majú kódy (časť 5D, K79).",
    (
        Dokaz(
            SPRAVY + "CreateGroupConversationModal.tsx", "messages.groupNameRequired"
        ),
        Dokaz(SPRAVY + "GroupSettingsModal.tsx", "messages.groupNameRequired"),
        OBALKA_INVALID,
        CITA_LEN_FOTKU,
    ),
)
DOVOD_TEXT_ALEBO_FOTKA = Dovod(
    "Tlačidlo odoslania je bez textu aj fotky vypnuté (`hasContentToSend`) a text správy sa pred odoslaním orezáva; "
    "server odmietne až vymyslenú požiadavku. Veta ide cez `custom_exception_handler` v obálke `invalid_data` (K80) "
    "a čítač chýb správ číta z `validation_errors` len pole `image` (časť 5D).",
    (
        Dokaz(SPRAVY + "useConversationComposerController.ts", "hasContentToSend"),
        Dokaz(SPRAVY + "DraftConversationDetail.tsx", "hasContentToSend"),
        OBALKA_INVALID,
        CITA_LEN_FOTKU,
    ),
)
DOVOD_PRITOMNOST = Dovod(
    "Hlásenie prítomnosti v konverzácii posiela aplikácia na pozadí a pri chybe nič neukáže: chybu ignoruje alebo "
    "hlásenie vypne (`shouldDisablePresenceHeartbeat`, odpoveď sa nikde nezobrazuje). Pri `visible: true` posiela "
    "vždy `active_conversation_id` (časť 5D).",
    (
        Dokaz(
            SPRAVY + "useConversationPresenceHeartbeat.ts",
            "shouldDisablePresenceHeartbeat",
        ),
        Dokaz(
            SPRAVY + "messagingApi.ts",
            "active_conversation_id: visible ? activeConversationId : null",
        ),
    ),
)
DOVOD_STRANKOVANIE = Dovod(
    "Neexistujúcu stranu zoznamu konverzácií vyhlási stránkovanie výnimkou `NotFound`, ktorú zabalí "
    "`custom_exception_handler` do obálky `request_failed` (K80, časť 5J): rozhranie ukáže preklad všeobecného kódu "
    "a anglickú vetu knižnice nikdy. Nastane len vtedy, keď sa zoznam medzi dvoma načítaniami zmenší (časť 5D).",
    (OBALKA_REQUEST,),
)
DOVOD_LAJKY_PONUK = Dovod(
    "Pri chybe lajku ponuky ukážu všetky štyri miesta použitia (karta ponuky, mobilná a desktopová sekcia ponúk "
    "v profile a vyhľadávanie) pevnú vetu rozhrania `reviews.likeUpdateFailed`; text servera nikdy (časť 5E).",
    (
        Dokaz(PROFIL + "ProfileOfferCard.tsx", "reviews.likeUpdateFailed"),
        Dokaz(PROFIL + "ProfileOffersSection.tsx", "reviews.likeUpdateFailed"),
        Dokaz(PROFIL + "ProfileOffersMobileSection.tsx", "reviews.likeUpdateFailed"),
        Dokaz(
            "frontend/src/components/search/useSearchOfferLike.ts",
            "reviews.likeUpdateFailed",
        ),
    ),
)
DOVOD_ZOZNAM_LAJKUJUCICH_PONUKY = Dovod(
    "Zoznam lajkujúcich ponuky (`GET /auth/skills/<id>/likes/`) frontend nevolá: adresa `skills/${skillId}/likes/` "
    "nie je v `frontend/src`, takže jeho text nikto nevidí (časť 5E).",
    (Dokaz("frontend/src", "skills/${skillId}/likes/", False),),
)
DOVOD_DASHBOARD_PROFIL = Dovod(
    "Frontend volá `/auth/dashboard/profile/` len metódou GET na prečítanie počtu lajkov profilu (`ProfileModule.tsx`); "
    "vetva PUT a PATCH s textom `Neplatne udaje` nemá v aplikácii volajúceho, profil sa ukladá cez `/auth/profile/`, "
    "kde majú chyby kódy (K73).",
    (
        Dokaz(
            "frontend/src/components/dashboard/modules/ProfileModule.tsx",
            "profile_likes_count?: number",
        ),
    ),
)
DOVOD_BLOKOVANIE = Dovod(
    "Pri chybe blokovania rozhranie rozhoduje podľa stavu HTTP (404, 429, inak) a ukáže vety rozhrania "
    "(`profile.blockUnavailable`, `profile.blockRateLimited`, `profile.blockFailed`); text `error` "
    "(`cannot_block_self`, `user_not_found`) je len technický názov a nezobrazí sa (časť 5E).",
    (Dokaz(PROFIL + "useBlockUserAction.ts", "profile.blockFailed"),),
)

# cesta od adresára `backend` -> funkcia (aj s triedou) -> (presný počet miest, dôvod)
VYNIMKY = {
    "accounts/auth_serializers.py": {
        "UserLoginSerializer.validate": (1, DOVOD_2FA),
        "verify_login_totp": (3, DOVOD_2FA),
    },
    "accounts/bug_report_serializers.py": {
        "BugReportCreateSerializer._plain_text": (1, DOVOD_NAHLASENIE_CHYBY),
    },
    "accounts/contact_serializers.py": {
        "ContactFormSerializer.validate": (1, DOVOD_CAPTCHA),
    },
    "accounts/models/offer_watches.py": {
        "OfferWatchNotification.clean": (2, DOVOD_MODELY_ADMINISTRACIA),
    },
    "accounts/models/reviews.py": {
        "Review.clean": (11, DOVOD_MODELY_ADMINISTRACIA),
    },
    "accounts/offer_serializers.py": {
        "OfferedSkillSerializer.validate": (6, DOVOD_PONUKY_POLIA),
        "OfferedSkillSerializer.validate_country_code": (1, DOVOD_PONUKY_POLIA),
        "OfferedSkillSerializer.validate_detailed_description": (1, DOVOD_PONUKY_POLIA),
        "OfferedSkillSerializer.validate_experience_value": (1, DOVOD_PONUKY_POLIA),
        "OfferedSkillSerializer.validate_location": (1, DOVOD_PONUKY_POLIA),
        "OfferedSkillSerializer.validate_tags": (3, DOVOD_PONUKY_POLIA),
    },
    "accounts/offer_watch_serializers.py": {
        "OfferWatchWriteSerializer.validate": (1, DOVOD_SLEDOVANIA_POLIA),
        "OfferWatchWriteSerializer.validate_country_code": (1, DOVOD_SLEDOVANIA_POLIA),
    },
    "accounts/onboarding_serializers.py": {
        "CardFlipHintSerializer.to_internal_value": (1, DOVOD_UVODNE_OBRAZOVKY),
        "DesktopOnboardingStateSerializer.to_internal_value": (
            1,
            DOVOD_UVODNE_OBRAZOVKY,
        ),
        "DesktopOnboardingStateSerializer.validate": (1, DOVOD_UVODNE_OBRAZOVKY),
        "MobileOnboardingStateSerializer.to_internal_value": (
            1,
            DOVOD_UVODNE_OBRAZOVKY,
        ),
        "MobileOnboardingStateSerializer.validate": (1, DOVOD_UVODNE_OBRAZOVKY),
    },
    "accounts/push_serializers.py": {
        "PushPreferencesSerializer.validate": (1, DOVOD_PUSH_VOLBY),
        "WebPushSubscriptionDeleteSerializer.validate_endpoint": (1, DOVOD_PUSH_ODBERY),
        "WebPushSubscriptionPayloadSerializer.validate_endpoint": (
            1,
            DOVOD_PUSH_ODBERY,
        ),
    },
    "accounts/views/auth.py": {
        "me_view": (2, DOVOD_PRIHLASENIE_401),
        "ping_view": (4, DOVOD_PING),
    },
    "accounts/views/dashboard_views/profile.py": {
        "dashboard_profile_view": (1, DOVOD_DASHBOARD_PROFIL),
    },
    "accounts/views/feed_uploads.py": {
        "_image_not_found": (1, DOVOD_FOTKY_NASTENKY),
        "_post_not_found": (1, DOVOD_FOTKY_NASTENKY),
        "_validate_upload_metadata": (3, DOVOD_FOTKY_NASTENKY),
        "feed_post_image_upload_complete_view": (7, DOVOD_FOTKY_NASTENKY),
        "feed_post_image_upload_init_view": (2, DOVOD_FOTKY_NASTENKY),
    },
    "accounts/views/offer_likers.py": {
        "_offer_not_found": (1, DOVOD_ZOZNAM_LAJKUJUCICH_PONUKY),
    },
    "accounts/views/offer_likes.py": {
        "offer_like_view": (3, DOVOD_LAJKY_PONUK),
    },
    "accounts/views/onboarding.py": {
        "_update_card_flip_hint": (1, DOVOD_PRIHLASENIE_401),
        "_update_onboarding_state": (1, DOVOD_PRIHLASENIE_401),
    },
    "accounts/views/profile.py": {
        "clear_draft_view": (1, DOVOD_KONCEPTY),
        "get_draft_view": (2, DOVOD_KONCEPTY),
        "save_draft_view": (4, DOVOD_KONCEPTY),
    },
    "accounts/views/push.py": {
        "_push_unavailable_response": (1, DOVOD_PUSH_ODBERY),
        "push_subscription_current_view": (2, DOVOD_PUSH_ODBERY),
        "push_subscriptions_view": (2, DOVOD_PUSH_ODBERY),
    },
    "accounts/views/token_refresh_cookie.py": {
        "_enforce_refresh_rate_limits": (1, DOVOD_OBNOVA_TOKENU),
        "_invalid_credentials_response": (1, DOVOD_OBNOVA_TOKENU),
        "_refresh_unavailable_response": (1, DOVOD_OBNOVA_TOKENU),
    },
    "accounts/views/user_blocks.py": {
        "user_block_detail_view": (2, DOVOD_BLOKOVANIE),
    },
    "messaging/api/conversation_views.py": {
        "ConversationListPagination.paginate_queryset": (2, DOVOD_STRANKOVANIE),
    },
    "messaging/api/forward_views.py": {
        "ForwardMessageSerializer.validate_recipient_user_ids": (1, DOVOD_PRIJEMCOVIA),
    },
    "messaging/api/offer_share_views.py": {
        "OfferShareSendSerializer.validate_recipient_user_ids": (1, DOVOD_PRIJEMCOVIA),
    },
    "messaging/api/presence_views.py": {
        "MessagePresenceView.post": (1, DOVOD_PRITOMNOST),
    },
    "messaging/api/profile_share_views.py": {
        "ProfileShareSendSerializer.validate_recipient_user_ids": (
            1,
            DOVOD_PRIJEMCOVIA,
        ),
    },
    "messaging/api/serializers.py": {
        "GroupConversationCreateSerializer.validate_name": (1, DOVOD_NAZOV_SKUPINY),
        "GroupConversationUpdateSerializer.validate_name": (1, DOVOD_NAZOV_SKUPINY),
        "MessagePresenceSerializer.validate": (1, DOVOD_PRITOMNOST),
        "SendMessageSerializer.validate": (1, DOVOD_TEXT_ALEBO_FOTKA),
        "StartDirectMessageSerializer.validate": (1, DOVOD_TEXT_ALEBO_FOTKA),
    },
    "portfolio/models.py": {
        "PortfolioItem.clean": (2, DOVOD_PORTFOLIO_MODEL),
    },
    "portfolio/serializers.py": {
        "PortfolioItemWriteSerializer.to_internal_value": (1, DOVOD_PORTFOLIO_TELO),
    },
    "portfolio/views.py": {
        "portfolio_items_reorder_view": (2, DOVOD_PORTFOLIO_PORADIE),
    },
    "swaply/middleware.py": {
        "EnforceCSRFMiddleware.process_view": (1, DOVOD_CSRF),
    },
    "swaply/validators.py": {
        "PasswordValidator.validate_password": (7, DOVOD_VALIDATORY_HESLA),
        "SecurityValidator.validate_input_safety": (1, DOVOD_VALIDATORY_HESLA),
    },
}
