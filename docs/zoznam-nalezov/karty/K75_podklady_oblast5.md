# K75 podklady: mapovanie 5. oblasti nálezu 385 (chybové hlášky zo servera sú vždy po slovensky)

**Čo to je:** podklad pre dávky K76 a ďalšie. Mapovanie vzniklo v dávke K75 (vetva `K75` z `main` `931e5b74`, 5. 12. 2026, agent Claude). Kód 5. oblasti sa v K75
**nemenil** (R107, variant 1: opravy 408, 409, 405, 406 a 407 a mapovanie; kód 5. oblasti ide od K76 po menších častiach). Súvisiaca karta dávky: `karty/K75_opravy_po_rucnom_teste_K74.md`.

**Pre koho:** pre agenta, ktorý bude opravovať jednotlivé časti a nevie nič z konverzácie, v ktorej mapovanie vzniklo (kontext sa pri tejto práci už dvakrát stratil, preto je
všetko podstatné napísané tu a v zozname). Čo tu nie je napísané, agent nevie; čo sa nedalo overiť, je v kapitole 8.

**Ako čítať:** kapitoly 1 až 4 sú všeobecné (sken, mechanizmus, nové nálezy, prehľad); kapitola 5 popisuje každú časť (5A až 5N) s dôkazmi, návrhom, testami a pascami; kapitola 6 je
navrhované poradie dávok; kapitola 7 otázky pre majiteľa a kedy sa kladú; kapitola 8 čo nie je overené; kapitola 9 ako po dokončení časti zapísať do zoznamu.

**Skratky ciest:** `BE` = `backend/` (cesty backendu sú uvedené bez predpony, napríklad `accounts/views/photo_reports.py`); `modules/` = `frontend/src/components/dashboard/modules/`;
`lib/` = `frontend/src/lib/`; `components/` = `frontend/src/components/`; katalógy prekladov = `frontend/messages/{sk,cs,pl,en,de,hu}.json`.

**Ako je to overené (R103):** všetko **čítaním kódu a grepom** po celom `backend` a `frontend/src` (aj frontendové čítače, teda či a ako sa text servera používateľovi zobrazí);
**nič nebolo spustené v prehliadači ani na skutočnom iPhone**. Jediné spustené skúšky: skúšobný Jest test pri nálezoch 412 (po behu zmazaný). Preto sú označenia dosiahnuteľnosti
(A, B, C, D) **odhad z kódu**, nie pozorovanie. Pri oprave každej časti sa dosiahnuteľnosť overí v prehliadači (recept sa zapíše do karty dávky, kde sa prvýkrát podarí).

## 1. Ako mapovanie vzniklo a čo sken nezachytí

Nález 385 (chybové hlášky zo servera sú vždy po slovensky) sa rieši po oblastiach (R96, R98): 1. oblasť K69 (recenzie a žiadosti), 2. K70 (prihlásenie a registrácia), 3. K71 (ponuky a
nahrávanie fotiek), 4. K72 a K73 (profil, zmazanie účtu, nahlásenie používateľa). **5. oblasť sú všetky ostatné časti backendu**; majiteľ 5. 12. 2026 schválil (R107), že sa najprv zmapuje
(tento dokument) a kód ide od K76 po menších častiach (5A až 5N nižšie).

- Skript `karty/K75_sken_oblast5.py` (parser Pythonu, nič nespúšťa): `python3 docs/zoznam-nalezov/karty/K75_sken_oblast5.py vystup.json`. Prejde `backend/**/*.py` okrem testov, migrácií, `management/` a
  `venv/` a hľadá `ValidationError(...)`, výnimky DRF s textom, `Response`/`JsonResponse` so slovníkom s kľúčom `error`, `message`, `detail`, `reason` alebo `non_field_errors`,
  `HttpResponseForbidden` a podobné, `error_messages` v poliach serializérov, `BasePermission.message` a správy WebSocketu. Pri každom zaznamená súbor, riadok, druh, stav odpovede, či nesie kód
  (`code=` pri výnimkách, kľúč `error_code` alebo `code` pri odpovediach) a text. Pomocníkov `error_response`, `json_error_response` a `validation_envelope_response` (kód nesú vždy) neeviduje.
- Výsledok po oprave skenu na K75: **299 výskytov hlásení vrátane úspešných odpovedí**, z toho **182 mimo súborov 1. až 4. oblasti** (tie sú pokryté testami `SUBORY_OBLASTI_1` až `SUBORY_OBLASTI_4`), z nich **149 bez kódu a 33 s kódom**.
  „S kódom“ znamená len, že sken videl kľúč `code` alebo `error_code`; **neznamená, že preklad existuje**: preloží sa len `error_code` (a `error_codes`) cez `lib/apiError.ts`; starší `code` číta
  frontend len na vybraných miestach (`translateReportError` pre `description_required`, `translatePortfolioApiError`, `getMessagingErrorMessage` pre štyri kódy správ, `skills.*` pri ponukách,
  `normalizeOfferWatchApiError` pri sledovaniach).
- **Čo sken NEZACHYTÍ** (preto sa pri oprave každej časti prečíta celý súbor, nielen riadky z tabuľky): texty v slovníkoch a konštantách (`TAG_REASON_MESSAGES` v
  `accounts/services/feed_tagging.py:26`, `SHARE_REASON_MESSAGES` v `accounts/services/feed_share_visibility.py:22`), texty predávané pomocníkom s vlastným názvom
  (`_error_response(message=_("…"))` v `accounts/views/offer_watches.py`, `_bad_request(message, code)` v `accounts/views/feed_posts.py`), `HttpResponse(...)` s textom, text zo premennej
  (`message = "…"` v `swaply/middleware.py:240–242`, `message=` dekorátorov v `swaply/rate_limiting.py`), predvolené hlášky DRF a hlášky z Djanga.
- **Dôležité zistenie po skene:** sken backendu nevie, či text používateľ vôbec uvidí. Preto som pri každej časti dohľadal frontendové čítače (miesta, ktoré `data.error` zobrazia) a ukázalo sa,
  že **veľa textov používateľ nikdy neuvidí** (5C, 5F, 5I, 5K, takmer celé 5H, lajk ponuky a mŕtve vetvy v 5E). Tie sa **nepreklápajú na kódy**, len sa zapíšu ako výnimky s dôvodom
  (precedens `VYNECHANE_FUNKCIE`). Reálna práca je v 5A, 5B, 5D, 5E, 5G a 5J.
- Stĺpec „Testy BE/FE/E2E“ v tabuľkách = počet testových súborov, v ktorých je presný (najdlhší pevný kus) text. Všeobecné vety (napríklad „Neplatné údaje“) sa v testoch opakujú, takže zhoda
  neznamená, že test kontroluje práve toto miesto. **V `frontend/e2e` sa žiadny z textov nenašiel** (hľadá sa najdlhší pevný kus textu, aspoň 12 znakov), takže zmena textov 5. oblasti sa E2E netýka (Codex nič nemení).
- Heuristiky stĺpca „Poznámka“: „bez diakritiky“ = text len v ASCII (slovenčina bez háčikov a dĺžňov), „anglicky“ = známy anglický text, „technický názov (R98)“ = text s interným názvom parametra
  (R98 ich upravuje na zrozumiteľné znenie), „POKAZENÉ ZNAKY“ = zlé kódovanie.
- Legenda dosiahnuteľnosti (čítaním kódu, nie v prehliadači): **A** = bežné použitie, **B** = súbeh alebo okrajový prípad, **C** = len obchádzanie UI alebo priame volanie API, **D** = používateľ text
  nikdy nevidí. Veľkosť: S = do 8 kódov, M = 9 až 25 kódov alebo viac frontendových súborov.

## 2. Mechanizmus, ktorý sa opakuje (K69 až K73)

- **Backend** (`accounts/api_errors.py`, 166 riadkov): `error_response(text, code, status, params=None, **extra)` vráti `{"error": text, "error_code": code}` (+ `error_params` pri čísle alebo zozname);
  `json_error_response` to isté pre Django `JsonResponse`; `field_error_response` a `serializer_errors_response` pridávajú `error_codes` (`{pole: [kód, …]}` v poradí textov);
  `validation_envelope_response` je obálka prihlásenia a registrácie; `moderation_rejected_response` je PRECEDENS pre odpoveď, ktorá nesie aj starší `code`: `{"error", "error_code", "code"}`.
  Pole `code` sa pre nový kód nepoužíva (spracovateľ výnimiek v `swaply/middleware.py` ho používa pre triedu HTTP chyby). **PASCA:** druhý parameter `error_response` sa volá `code`, takže starší `code`
  sa cez `**extra` poslať nedá (TypeError „multiple values for argument 'code'“); treba vlastný slovník alebo malú novú funkciu.
- **Text zostáva po slovensky** (R96) a pri ZNOVUPOUŽITÍ kódu musí byť text na všetkých miestach rovnaký ako v slovenskom katalógu (test katalógov porovnáva slovenský text so serverom); pri novom
  kóde sa text zapíše do `frontend/messages/sk.json` presne ako na serveri. Slovenské texty s internými názvami (R98) a texty bez diakritiky (precedens K71, portfólio) sa upravia na zrozumiteľné
  znenie s diakritikou; nové znenia sa uvedú v záverečnej správe majiteľovi. Volania `_()` v backende sú len značky (žiadne katalógy `.po`, žiadny `LocaleMiddleware`, `LANGUAGE_CODE = "sk"`).
- **Frontend:** `lib/apiError.ts` (`getApiErrorMessage`, `getFieldErrorMessage`): ak je `error_code` a preklad existuje, ukáže sa preklad (aj s dosadením `error_params`), inak text servera;
  `lib/apiErrorTranslation.ts` (`translateApiErrorCode(kód, parametre)`, prekladač registruje `LanguageProvider`); `lib/apiFieldErrors.ts` (`firstTranslatedFieldMessage`, `responseData`, `specificFieldCode`);
  katalógy `frontend/messages/{sk,cs,pl,en,de,hu}.json`, kľúč `apiErrors.<kód>`; **dnes 151 kľúčov, rovnakých vo všetkých šiestich jazykoch**. Miesta, ktoré čítajú `data.error` priamo (bez
  centrálneho pomocníka), sa musia prepísať na pomocníka alebo doplniť o `translateApiErrorCode`.
- **Testy oblasti:** backend `accounts/test/test_api_error_codes_<oblasť>.py` (kód a text v každej odpovedi) a spoločný `test_api_error_codes_catalogs.py` (385 riadkov; zoznamy `SUBORY_OBLASTI_n`,
  `VYNECHANE_FUNKCIE` pre funkcie bez textu pre používateľa, `VYNECHANE_TEXTY` pre 2FA po R12; číta kódy z kódu parserom, kontroluje preklady v šiestich jazykoch, zhodu slovenského textu a počet kódov
  po oblastiach); frontend nové súbory `contexts/__tests__/apiErrorsCatalogs.<oblasť>.test.ts` a testy čítačov so SKUTOČNÝM jazykom. Súbory 5. oblasti sa pridajú do nového zoznamu
  `SUBORY_OBLASTI_5` (ten sa pripočíta k `SUBORY_OBLASTI`); súbory, ktorých text používateľ nikdy nevidí, sa nezaraďujú alebo idú do `VYNECHANE_FUNKCIE` s dôvodom v komentári (precedens: `ping_view`, koncepty profilu).
  **Pevný počet 151** je v dvoch frontendových testoch: `contexts/__tests__/apiErrorsCatalogs.auth.test.ts` (názov testu a `toHaveLength(151)`, r. 68 a 71) a `apiErrorsCatalogs.photos.test.ts` (r. 44 a 47):
  pri pridaní kľúča sa upravia v tom istom commite (nie zmäkčiť: číslo musí presne zodpovedať).
- **Postup jednej časti (precedens K69 až K72):** (1) backend `error_code` + testy odpovede; (2) kľúče v šiestich katalógoch + test katalógov; (3) frontendové čítače + testy so skutočným jazykom;
  (4) skúšobné zásahy do kódu v kópii (backend aj frontend, všetky musia zlyhať); (5) celý backend, celý Jest, `tsc`, ESLint, kontroly prekladov; (6) kontrola po sebe (R103) vrátane skúšky v prehliadači;
  (7) zápis do zoznamu (kapitola 9). Preklady do cs, pl, en, de a hu píše agent a čakajú na kontrolu rodenými hovorcami spolu s nálezom 176.
- **Existujúce kódy, ktoré sa dajú znovu použiť** (151, abecedne; pred pridaním nového kódu skontrolovať, či rovnaký text už nie je; kódy rovnakej vety v rôznych oblastiach majú zatiaľ vlastné kódy s
  predponou, napríklad `user_report_reason_required` a `review_report_reason_required`):
  `account_deletion_failed`, `account_deletion_link_invalid`, `account_deletion_link_used`, `account_deletion_token_missing`, `account_password_not_set`, `account_password_wrong`, `bio_too_long`, `captcha_failed`, `captcha_invalid`, `captcha_required`, `captcha_score_low`, `captcha_unavailable`, `company_name_required`, `company_name_too_short`, `district_too_long`, `email_check_failed`, `email_check_invalid_format`, `email_invalid`, `email_required`, `email_too_long`, `file_too_large`, `full_name_too_long`, `google_credentials_not_configured`, `ico_invalid_length`, `ico_not_numeric`, `image_decode_failed`, `image_invalid_content`, `image_invalid_file`, `image_invalid_type`, `image_moderation_failed`, `image_moderation_rejected`, `image_too_large`, `image_type_not_allowed`, `invalid_data`, `invalid_state`, `job_title_too_long`, `location_too_long`, `login_account_disabled`, `login_account_locked`, `login_account_not_verified`, `login_credentials_required`, `login_failed`, `login_invalid_credentials`, `logout_failed`, `name_invalid_characters`, `name_required`, `name_too_long`, `name_too_short`, `no_access_token`, `no_code`, `no_email`, `oauth_failed`, `password_entirely_numeric`, `password_required`, `password_too_common`, `password_too_short`, `password_too_similar`, `phone_invalid`, `phone_invalid_length`, `portfolio_cover_not_approved`, `profile_user_type_invalid`, `register_company_name_required`, `register_email_taken`, `register_failed`, `register_passwords_mismatch`, `register_username_required`, `register_username_taken`, `register_username_too_long`, `request_already_accepted`, `request_already_cancelled`, `request_already_rejected`, `request_cancel_only_pending`, `request_cancelled_by_user`, `request_description_required`, `request_description_too_long`, `request_experience_unit_required`, `request_forbidden`, `request_hide_not_allowed`, `request_invalid_action`, `request_must_be_accepted`, `request_must_be_completion_requested`, `request_no_access`, `request_not_found`, `request_not_pending`, `request_offer_not_found`, `request_own_offer`, `request_price_negative`, `request_proposed_offer_not_found`, `request_proposed_offer_type`, `request_terminate_only_active`, `resend_email_unknown`, `resend_failed`, `reset_link_expired`, `reset_link_invalid`, `reset_password_failed`, `reset_password_rejected`, `review_already_exists`, `review_con_not_text`, `review_con_too_long`, `review_cons_not_list`, `review_cons_too_many`, `review_edit_forbidden`, `review_not_allowed_yet`, `review_not_found`, `review_offer_not_found`, `review_own_offer`, `review_pro_not_text`, `review_pro_too_long`, `review_pros_not_list`, `review_pros_too_many`, `review_rating_range`, `review_rating_step`, `review_reply_forbidden`, `review_reply_required`, `review_reply_too_long`, `review_report_description_too_long`, `review_report_duplicate`, `review_report_own`, `review_report_reason_required`, `review_report_reason_too_long`, `review_text_too_long`, `skill_image_field_required`, `skill_image_not_found`, `skill_images_limit_reached`, `skill_images_use_storage`, `skill_not_found`, `storage_not_configured`, `token_exchange_failed`, `upload_invalid`, `upload_key_invalid`, `upload_key_missing`, `upload_not_found`, `upload_prepare_failed`, `upload_save_failed`, `url_invalid`, `url_scheme_required`, `url_scheme_unsupported`, `url_too_long`, `user_info_failed`, `user_report_description_too_long`, `user_report_duplicate`, `user_report_reason_required`, `user_report_reason_too_long`, `user_report_self`, `user_report_user_not_found`, `verify_failed`, `verify_token_expired`, `verify_token_invalid`, `verify_token_invalid_or_expired`, `verify_token_used`, `websites_limit_reached`

## 3. Čo sa našlo mimo nálezu 385 (nové nálezy a poznámky)

- **410** (zapísané skôr v K75): e-mail na reset hesla vkladá meno do HTML bez `html.escape` (`password_reset_email.py:111`); fronta poradie 6. Otázka o obmedzení znakov `first_name` pri registrácii sa kladie až pri
  oprave (R93).
- **411**: pokazené kódovanie piatich textov chýb obľúbených v `accounts/views/dashboard_views/favorites.py` (r. 93, 119, 125, 168, 179 a docstring r. 102; správny text je r. 200) + model, migrácie, komentáre a
  jedna aserácia testu (`LocationSection.test.tsx:164`), ktorá nemôže zlyhať; súvisí s časťou 5E; fronta poradie 9.
- **412**: pri chybe servera bez použiteľného textu (500, 502, 504, 403 z ochrany CSRF) ukáže `getApiErrorMessage` anglickú vetu („Internal server error“, „Request failed with status code 502“); overené
  spusteným skúšobným testom; súvisí s časťami 5H a 5J; fronta poradie 7.
- **Len nahlásené, nezapísané ako nález** (neoverené, mimo zadania; ak sa potvrdia, zapíše ich agent, ktorý ich overí): (a) tlačidlo „Nahlásiť“ v galérii fotiek sa zrejme ukáže aj pri VLASTNEJ ponuke
  (`ProfileOfferCard.tsx:263`, `ProfileOfferCardMobile.tsx:438` posielajú `reportTarget` bez kontroly vlastníka; server odmietne so 403); (b) pri zlyhaní nahratia fotky v Nástenke sa neukáže dôvod, len
  názov súboru (5C; zmena by bola zmena zobrazenia, R49); (c) záložné texty vo frontende bez diakritiky (napríklad `REPORT_REASONS.defaultLabel` v `ReportPhotoModal.tsx`, `useForeignProfileActions.ts` pri
  `profile.profileLikeUpdateFailed`, `useSearchApi.tsx:199–200`): používateľ ich uvidí len vtedy, ak v katalógu chýba preklad, čo kontroly prekladov zrejme zachytia; (d) `translateReportError`
  nepredáva `error_params` do `translateApiErrorCode` (pre dnešné kódy nevadí).

## 4. Prehľad častí 5. oblasti

| Časť | Čo | Texty (súbory) | Veľkosť | Vidí ich používateľ? | Čítač vo frontende | Pozor |
| --- | --- | --- | --- | --- | --- | --- |
| 5A | nahlasovanie fotiek a príspevkov | 16 (3) | S | áno (A, B) | `lib/reportErrors.ts` (centrálny, kód číta) | frontend sa nemení |
| 5B | Nástenka: príspevky, komentáre, úpravy, označenia, zdieľanie | 31 (10) + 7 zo slovníkov | M | áno (A, B) | 5 miest čítajúcich `data.error` | starší `code` frontend nečíta; pasca `error_response` |
| 5C | Nástenka: nahrávanie fotiek | 16 (1) | – | **nie (D)** | žiadny (ukážu sa len názvy súborov) | bez kódu, výnimka s dôvodom |
| 5D | správy | 23 (8) + 4 vety 429 | M | áno (A, B) | `messagingApi.ts` (**542 r.**) | **súbory nad 500 riadkov: otázka majiteľovi** |
| 5E | obľúbené, lajky, vyhľadávanie, verejný profil | 27 (10) | M | áno (A, B), lajk ponuky nie | `foreignProfileHelpers.ts`, `useSearchApi.tsx` | pokazené znaky (nález 411) |
| 5F | ponuky: polia karty, sledovania, limity | 19 (4) | – | **nie (D)** | `offerWatchApi.ts` číta len kód | `offer_serializers.py` má 499 r. |
| 5G | kontakt a nahlásenie chyby aplikácie | 8 (3) | S | áno (B) | `ContactPage.tsx` | nahlásenie chyby text nezobrazuje |
| 5H | upozornenia (push) a úvodné obrazovky | 16 (4) | S | takmer nie (C, D) | `useNotificationPreferences.ts` | súvisí s 412 |
| 5I | portfólio: položky a poradie | 6 (2) | – | **nie (D)** | `portfolioApiErrors.ts` (kód už číta) | `portfolio/views.py` má 507 r. |
| 5J | centrálne a systémové hlášky | 5 (3) + DRF obálka + 9 viet 429 | M | áno (B) | `apiError.ts`, `messagingApi.ts` | súvisí s 412; vety 429 bez diakritiky |
| 5K | texty modelov, ktoré sa z API nevolajú | 15 (3) | – | **nie (D)** | žiadny | zámerne bez kódu |
| 5L | chyby fotky profilu (R99 (1) a (2)) | mimo skenu | S | áno | `ProfileModule.tsx` (561 r.) | **čaká na rozhodnutie majiteľa (R99)** |
| 5M | 2FA | mimo skenu | S | áno | | **čaká na R12** |
| 5N | predvolené hlášky DRF (`required`, `blank`, `max_length`, `invalid`, …) | mimo skenu | M | neznáme | `specificFieldCode` | rozhodne sa pri probléme (R93) |

## 5. Podrobne po častiach

Pri každej časti: súbory a texty, frontendové čítače (kde používateľ text uvidí), dosiahnuteľnosť, návrh, testy a pasce; pod textom je inventár zo skenu (súbor:riadok, miesto, stav odpovede, či má kód, text, počet testových súborov s týmto textom BE/FE/E2E, poznámka). Čo sken nezachytil, je v texte časti.

**Čísla riadkov:** v tabuľkách inventára je riadok, kde sa začína volanie (`Response(`, `ValidationError(`, `error_response(`); samotný text môže byť o 1 až 2 riadky nižšie. V texte častí sú riadky samotného textu alebo funkcie (zistené čítaním súboru), preto sa o 1 až 2 riadky líšia od tabuľky; pri oprave vždy otvor súbor a hľadaj text, nie číslo.

### 5A. Nahlasovanie fotiek (ponuka, profilová fotka) a príspevkov Nástenky (veľkosť S, frontend sa nemení)

- **Backend:** `accounts/views/photo_reports.py` (199 r.): dôvod chýba (r. 27), dôvod je dlhší ako 100 znakov (r. 34), popis je dlhší ako 2000
  znakov (r. 46), fotka už nahlásená (r. 58), fotka nenájdená (6 miest: r. 101, 113, 118, 155, 166, 172), vlastná fotka (2 miesta: r. 107 a 160),
  úspech 201 (r. 65); `accounts/views/feed_reports.py` (63 r.): príspevok už nahlásený (r. 27) a úspech 201 (r. 61);
  `accounts/services/report_validation.py` (28 r.): `description_required_response` (r. 22) už nesie starší kľúč `code`
  (`description_required`), zdieľa ho nahlasovanie recenzie, fotky, používateľa aj príspevku; **nemeniť** (číta ho `CODE_KEYS` vo frontende).
- **Čítač vo frontende (jediný):** `lib/reportErrors.ts::translateReportError` (37 r.). Najprv skúsi starší `code` (jediný záznam v `CODE_KEYS`:
  `description_required`), potom `error_code` cez `translateApiErrorCode(data.error_code)` (**bez `error_params`**, pre 5A to nevadí, lebo žiadny
  text nemá číslo ako parameter) a inak text servera. Volajú ho štyri okná: `shared/ReportPhotoModal.tsx:137`, `profile/ReportUserModal.tsx:100`,
  `reviews/ReportReviewModal.tsx:100` a `feed/FeedPostReportModal.tsx:77`. **Zmena frontendu nie je potrebná**, len katalógy a testy.
- **Dosiahnuteľnosť** (čítaním kódu): duplicita (fotka alebo príspevok už nahlásené) = **A** (po opätovnom načítaní stránky okno zabudne, že
  sa už nahlasovalo); „fotka nenájdená“ = **B**; popis nad 2000 znakov = **B** (`ReportPhotoModal.tsx:262–270`: `textarea` nemá `maxLength`;
  `ReportUserModal`, `ReportReviewModal` a `FeedPostReportModal` v súboroch nemajú `maxLength` tiež); dôvod chýba alebo je príliš dlhý = **C**
  (dôvod sa vyberá z pevného zoznamu `REPORT_REASONS`, `ReportPhotoModal.tsx:25–40`); vlastná fotka = **pravdepodobne A**: galéria fotiek
  (`shared/OfferImageGalleryLightbox.tsx`) dostáva `reportTarget` od `profile/ProfileOfferCard.tsx:263`, `ProfileOfferCardMobile.tsx:438` a
  `search/SearchUserProfileModule.tsx:233` **bez kontroly vlastníka**, takže tlačidlo „Nahlásiť“ sa pri vlastnej ponuke zrejme ukáže a server
  odpovie 403 s textom bez diakritiky; neoverené v prehliadači, overiť pri oprave.
- **Návrh kódov** (texty podľa R98, s diakritikou a bez interných názvov; vzor sú `user_report_*` a `review_report_*` zo 4. a 1. oblasti, ktoré
  majú rovnaké vety, ale **vlastné kódy s predponou**, preto aj tu vlastné kódy; znovupoužitie existujúceho kódu s rovnakou vetou je tiež
  prípustné): `photo_report_reason_required` („Dôvod je povinný a nesmie byť prázdny.“, dnes „Pole reason je povinne a nesmie byt prazdne.“),
  `photo_report_reason_too_long` („Dôvod môže mať maximálne 100 znakov.“), `photo_report_description_too_long` („Popis môže mať maximálne 2000
  znakov.“), `photo_report_duplicate` („Túto fotku si už nahlásil.“), `photo_report_own` („Nahlasovanie vlastnej fotky nie je povolené.“),
  `photo_report_photo_not_found` („Fotka nebola nájdená.“) a `feed_post_report_duplicate` („Tento príspevok si už nahlásil.“). Úspešné
  odpovede (`message`, stav 201) frontend nezobrazuje (každé okno ukáže vlastné `reports.submitSuccess`), takže ostávajú bez kódu. Spolu 7 nových
  kódov, teda 42 nových textov v katalógoch. Pre „fotka nebola nájdená“ sa jeden kód dohodne so zvyškom Nástenky (5B), ak by sa ten istý text
  použil aj tam.
- **Testy:** nový backendový `accounts/test/test_api_error_codes_reports.py` (kód a text v každej odpovedi vrátane šiestich miest „fotka
  nenájdená“); existujúci `test_report_description_required.py` sa nemení; nový frontendový `apiErrorsCatalogs.reports.test.ts` a test
  `translateReportError` s kódom `photo_report_duplicate` v skutočnom jazyku (nový súbor `lib/__tests__/reportErrors.apiErrors.test.ts`); pevný
  počet 151 sa upraví v dvoch starých testoch (spoločné pasce, bod 4). Nový zoznam `SUBORY_OBLASTI_5` v `test_api_error_codes_catalogs.py` začne
  súbormi `accounts/views/photo_reports.py` a `accounts/views/feed_reports.py`. Starý frontendový test s textom „Tento prispevok si uz nahlasil.“:
  `feed/__tests__/FeedPostCard.interactions.test.tsx` (kontroluje text servera, po oprave ho nezmeniť: text servera ostane, preloží sa len podľa kódu).
- **Pasce:** `report_validation.description_required_response` sa nemení; texty pri novom kóde musia byť na serveri a v `sk.json` rovnaké;
  `error_response(text, code, status)` nepustí starší `code` (pozri kapitolu 2).

**Inventár textov časti 5A** (Nahlasovanie fotiek a príspevkov):

Spolu 16 textov v 3 súboroch (s kódom 1, bez kódu 15; anglicky 0, bez diakritiky 15, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/services/report_validation.py:22` | `description_required_response` | 400 bad request | áno | „Pri dôvode „iné" je popis povinný.“ | 0/1/0 |  |
| `accounts/views/feed_reports.py:27` | `_report_duplicate_response` | 400 bad request | nie | „Tento prispevok si uz nahlasil.“ | 0/1/0 | bez diakritiky |
| `accounts/views/feed_reports.py:61` | `feed_post_report_view` | 201 created | nie | „Prispevok bol nahlaseny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:27` | `_validate_report_payload` | 400 bad request | nie | „Pole reason je povinne a nesmie byt prazdne.“ | 0/0/0 | bez diakritiky, technický názov (R98) |
| `accounts/views/photo_reports.py:34` | `_validate_report_payload` | 400 bad request | nie | „Dovod moze mat maximalne 100 znakov.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:46` | `_validate_report_payload` | 400 bad request | nie | „Popis moze mat maximalne 2000 znakov.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:58` | `_duplicate_response` | 400 bad request | nie | „Tuto fotku si uz nahlasil.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:65` | `_created_response` | 201 created | nie | „Fotka bola nahlasena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:101` | `offer_image_report_view` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:107` | `offer_image_report_view` | 403 forbidden | nie | „Nahlasovanie vlastnej fotky nie je povolene.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:113` | `offer_image_report_view` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:118` | `offer_image_report_view` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:155` | `user_avatar_report_view` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:160` | `user_avatar_report_view` | 403 forbidden | nie | „Nahlasovanie vlastnej fotky nie je povolene.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:166` | `user_avatar_report_view` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/photo_reports.py:172` | `user_avatar_report_view` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |

### 5B. Nástenka: príspevky, komentáre, úpravy, označenia a zdieľanie (veľkosť M)

- **Backend:** `accounts/views/feed_comments.py` (330 r.), `feed_edits.py` (250), `feed_interaction_helpers.py` (41: `_post_not_found` a `_comment_not_found`
  bez kódu), `feed_posts.py` (426), `feed_tags.py` (52) a výnimky modelov `accounts/models/feed_posts/{images,interactions,post,sharing,text_limits}.py`.
  Výnimky modelov (`ValidationError(…, code=…)`) sa v pohľadoch menia na odpoveď, takže ich text používateľ vidí: `feed_posts.py::_validation_error_response`
  (r. 74 až 91), `feed_comments.py` (`except ValidationError`, r. 146 až 150), `feed_edits.py` (r. 133 používa `_validation_error_response`, r. 172 až 179 vlastná
  odpoveď), vždy ako `{"error": " ".join(exc.messages), "code": kód}`; pri výnimke bez jedného kódu je `code` `None`.
  **Sken nezachytí** texty v slovníkoch: `TAG_REASON_MESSAGES` (2 texty: blokovanie medzi používateľmi a limit 10 označených;
  `accounts/services/feed_tagging.py:26`) a `SHARE_REASON_MESSAGES` (5 textov: zdieľaný obsah bez vlastníka, skrytá ponuka, súkromný profil, autor už nie je
  dostupný, blokovanie; `accounts/services/feed_share_visibility.py:22`), ani text limitu `ensure_text_within_limit` (`text_limits.py`: „{pole} môže mať
  najviac {500} znakov.“, kód `max_length`).
- **Starší mechanizmus:** väčšina odpovedí nesie `code`: `text_required`, `reply_parent_invalid`, `reply_parent_missing`, `reply_depth_exceeded`,
  `reply_anchor_invalid`, `reply_anchor_missing`, `caption_required`, `cannot_remove_last_content`, `shared_source_required`, `shared_source_missing`,
  `invalid_post_type`, `unexpected_shared_source`, `invalid_tagged_user_ids`, `feed_image_on_shared_post`, `feed_images_on_shared_post`, `reply_self_reference`,
  `reply_would_nest_existing`, `reply_post_mismatch`, `max_length`. **Frontend žiadny z nich nečíta** (grep po celom `frontend/src` mimo testov nenašiel nič; v `lib/feedApi.ts:502`
  je kód len v komentári), takže používateľ vidí slovenský text bez diakritiky aj v angličtine („Komentar nesmie byt prazdny.“,
  „Zdielany obsah nie je dostupny.“, „Prispevok nebol najdeny.“, „Komentar nebol najdeny.“, „Neplatny typ prispevku.“, „Chyba shared_offer_id.“ a podobne).
- **Frontend, priame čítanie `data.error` (päť miest, všetky sa menia):** `modules/feed/useFeedCommentMutations.ts` r. 102 až 105 (pridanie komentára), r. 136
  až 140 (úprava) a r. 179 až 182 (odpoveď); `FeedPostComposerForm.tsx` r. 144 až 147 (vytvorenie príspevku); `FeedShareDialog.tsx` r. 142 až 152 (zdieľanie; čítanie
  `data.error` r. 144 až 146; komentár v kóde: „FE ju len zobrazí, validáciu neduplikuje“; text servera má PREDNOSŤ pred `translateFeedActionError`).
  Ostatné miesta Nástenky idú cez `feed/feedActionErrors.ts::translateFeedActionError` (26 r.), ktorý text servera nezobrazuje (stav 404, 403 a 410 → jedna
  neutrálna veta `feed.contentUnavailable`, inak záložný text), a tie sa nemenia.
- **Dosiahnuteľnosť:** zdieľanie skrytej ponuky, súkromného profilu, nedostupného autora alebo blokovaného autora (`SHARE_REASON_MESSAGES`) a „zdieľaný obsah nie
  je dostupný“ = **A** (komentár v `FeedShareDialog.tsx` to potvrdzuje; zdroj sa môže zmazať medzi načítaním a zdieľaním); odpoveď na zmazaný alebo
  presunutý komentár (`reply_parent_*`, `reply_anchor_*`) = **B**; limit 10 označených a blokovaný používateľ pri označovaní = neoverené (**B**; označovanie používateľov je v `FeedPostComposerForm.tsx` a `FeedShareDialog.tsx`);
  text nad 500 znakov = **C** (klient má `CAPTION_MAX_LENGTH`, `SHARE_CAPTION_MAX_LENGTH` a `FEED_COMMENT_MAX_LENGTH`, všade číta `length > …` a tlačidlo
  zablokuje; JS počíta dĺžku v jednotkách UTF-16, server v znakoch, takže klient je prísnejší); prázdny komentár a prázdny príspevok = **C**.
- **Návrh:** `error_code` popri starom `code` (tvar ako `moderation_rejected_response`: `{"error", "error_code", "code"}`); `error_code` = starší `code` s predponou `feed_`,
  ak ešte nezačína `feed_` (napríklad `feed_comment_text_required`), jeden kód na vetu. Funkciu na odpoveď s oboma kódmi dať do nového súboru
  (napríklad `accounts/feed_api_errors.py`), nie do `api_errors.py`. Text s číslom (limit znakov, limit označených) cez `error_params`. Slovenské texty bez diakritiky
  opraviť a pri novom kóde zapísať do `sk.json` presne ako na serveri. Frontend: päť miest nahradiť `getApiErrorMessage(err, záložný text)` (výpadok siete tak dostane
  záložný text, čo je správne), pre `FeedShareDialog` nechať poradie „kód → preklad, inak `translateFeedActionError`“. Odhad asi 25 kódov, 150 nových textov v katalógoch.
- **Testy:** backend `test_api_error_codes_feed.py` (nový); staré backendové testy Nástenky (`test_feed_api.py`, `test_feed_interactions_api.py`,
  `test_feed_comment_replies.py`, `test_feed_edit_api.py`, `test_feed_reshare.py` a ďalšie) kontrolujú väčšinou `code` a stav; ktoré kontrolujú text, ukazuje stĺpec
  „Testy“ v tabuľke. Frontend: nové súbory `useFeedCommentMutations.apiErrors.test.ts(x)`, `FeedPostComposerForm.apiErrors.test.tsx`,
  `FeedShareDialog.apiErrors.test.tsx` a `apiErrorsCatalogs.feed.test.ts`.
- **Pasce:** (1) `_validation_error_response` zámerne vracia pre neviditeľný CUDZÍ zdroj zdieľania vždy rovnakú odpoveď (ochrana pred zisťovaním ID): kód musí byť
  jeden (`feed_shared_source_missing`) a dôvody sa nesmú rozlišovať. (2) Dôvody blokovania v slovníkoch dnes prezrádzajú blokovanie len tomu, kto ho spôsobil: správanie
  sa nemení a nový kód nesmie prezradiť viac než dnes (porovnaj komentár v `feedActionErrors.ts`). (3) `getattr(exc, "code", None)` je pri výnimke so zoznamom alebo
  slovníkom `None`: kód sa musí nastaviť aj vtedy (pozri `_validation_error_code`, `feed_posts.py:59–71`). (4) `feed_posts.py` má 426 a `feed_comments.py` 330 riadkov: nová
  logika do nového súboru.

**Inventár textov časti 5B** (Nástenka: príspevky, komentáre, úpravy, označenia a zdieľanie):

Spolu 31 textov v 10 súboroch (s kódom 20, bez kódu 11; anglicky 0, bez diakritiky 20, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/models/feed_posts/images.py:114` | `FeedPostImage.save` | ValidationError | áno | „Zdieľaný príspevok nemôže mať vlastnú fotku.“ | 0/0/0 |  |
| `accounts/models/feed_posts/interactions.py:150` | `FeedPostComment._ensure_single_reply_level` | ValidationError | áno | „Komentár nemôže byť odpoveďou sám na seba.“ | 0/0/0 |  |
| `accounts/models/feed_posts/interactions.py:161` | `FeedPostComment._ensure_single_reply_level` | ValidationError | áno | „Komentár s odpoveďami sa nedá zmeniť na odpoveď.“ | 0/0/0 |  |
| `accounts/models/feed_posts/interactions.py:172` | `FeedPostComment._ensure_single_reply_level` | ValidationError | áno | „Komentár, na ktorý odpovedáš, neexistuje.“ | 0/0/0 |  |
| `accounts/models/feed_posts/interactions.py:179` | `FeedPostComment._ensure_single_reply_level` | ValidationError | áno | „Na odpoveď sa už odpovedať nedá.“ | 0/0/0 |  |
| `accounts/models/feed_posts/interactions.py:184` | `FeedPostComment._ensure_single_reply_level` | ValidationError | áno | „Odpoveď musí patriť k tomu istému príspevku.“ | 0/0/0 |  |
| `accounts/models/feed_posts/post.py:281` | `FeedPost.save` | ValidationError | áno | „Príspevok s fotkami nemožno zmeniť na zdieľanie.“ | 0/0/0 |  |
| `accounts/models/feed_posts/sharing.py:62` | `FeedPostSharingMixin._apply_shared_source` | ValidationError | áno | „Zdieľanie príspevku vyžaduje existujúci príspevok.“ | 0/0/0 |  |
| `accounts/models/feed_posts/sharing.py:73` | `FeedPostSharingMixin._apply_shared_source` | ValidationError | áno | „Zdieľanie ponuky vyžaduje existujúcu ponuku.“ | 0/0/0 |  |
| `accounts/models/feed_posts/sharing.py:80` | `FeedPostSharingMixin._apply_shared_source` | ValidationError | áno | „Zdieľanie portfólia vyžaduje existujúcu položku.“ | 0/0/0 |  |
| `accounts/models/feed_posts/text_limits.py:18` | `ensure_text_within_limit` | ValidationError | áno | „{…} môže mať najviac {…} znakov.“ | 0/1/0 |  |
| `accounts/views/feed_comments.py:56` | `_create_comment` | 400 bad request | áno | „Komentar nesmie byt prazdny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:69` | `_create_comment` | 400 bad request | áno | „Neplatny komentar na odpoved.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:82` | `_create_comment` | 404 not found | áno | „Komentar na odpoved nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:90` | `_create_comment` | 400 bad request | áno | „Na odpoved sa uz odpovedat neda.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:171` | `feed_post_comments_view` | 401 unauthorized | nie | „Prihlasenie je povinne.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:259` | `feed_post_comment_replies_view` | 400 bad request | áno | „Neplatna kotva pokracovania.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:270` | `feed_post_comment_replies_view` | 404 not found | áno | „Kotva pokracovania nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:315` | `feed_post_comment_detail_view` | 404 not found | nie | „Komentar nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_comments.py:324` | `feed_post_comment_detail_view` | 403 forbidden | nie | „Na zmazanie komentara nemas opravnenie.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_edits.py:120` | `edit_feed_post` | 400 bad request | áno | „Volny prispevok musi mat text alebo fotku.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_edits.py:162` | `edit_feed_comment` | 400 bad request | áno | „Komentar nesmie byt prazdny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_edits.py:239` | `feed_post_image_delete_view` | 400 bad request | áno | „Prispevok nesmie ostat bez textu aj bez fotky.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_interaction_helpers.py:33` | `_post_not_found` | 404 not found | nie | „Prispevok nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_interaction_helpers.py:39` | `_comment_not_found` | 404 not found | nie | „Komentar nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_posts.py:108` | `_post_not_found_response` | 404 not found | nie | „Prispevok nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_posts.py:278` | `feed_posts_view` | 401 unauthorized | nie | „Prihlasenie je povinne.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_posts.py:314` | `feed_post_detail_view` | 401 unauthorized | nie | „Prihlasenie je povinne.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_posts.py:326` | `feed_post_detail_view` | 401 unauthorized | nie | „Prihlasenie je povinne.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_posts.py:333` | `feed_post_detail_view` | 403 forbidden | nie | „Na zmazanie prispevku nemas opravnenie.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_tags.py:47` | `feed_post_self_tag_view` | 404 not found | nie | „Oznacenie nebolo najdene.“ | 0/0/0 | bez diakritiky |

### 5C. Nástenka: nahrávanie fotiek (`feed_uploads.py`; text používateľ NEVIDÍ, bez kódu)

- **Backend:** `accounts/views/feed_uploads.py` (465 r.): príspevok alebo fotka nenájdená (r. 46, 53), limit fotiek (r. 60; `feed_post_images_limit_reached` už nesie
  `code`), „Chyba filename.“ (r. 142), „Chyba key.“ a „Neplatny key.“ (r. 274, 281; interné názvy, R98), veľkosť súboru s číslom MB (r. 148), typ súboru (r. 160, 291),
  „Storage nie je nakonfigurovane.“ (r. 184, 298), „Nepodarilo sa pripravit upload.“ (r. 227), „Upload nebol najdeny.“ (r. 310), „Neplatny subor.“ (r. 319),
  „Nepodarilo sa overit obrazok. Skuste to znova.“ (r. 352, stav 503) a „Fotka uz bola spracovana.“ (r. 379, `feed_image_exists`). Na r. 340 je odmietnutie moderáciou v tvare
  `{"error": e.user_message, "code": e.code}`.
- **Frontend (overené čítaním):** `lib/feedImageUpload.ts` (141 r.) zlyhania iba **zozbiera** (`uploadFeedPostImages` vráti zoznam `{file, error}`, r. 125 až 141) a obaja volajúci
  (`feed/FeedPostComposerForm.tsx:159–177` a `feed/FeedPostEditModal.tsx:168–183` a r. 236–243) ukážu **len názvy zlyhaných súborov** („tieto fotky sa nepodarilo nahrať: {názvy}“).
  `failure.error` sa nikde nečíta (grep). Text servera sa teda používateľovi **nikdy nezobrazí**: dosiahnuteľnosť **D**. Výber súboru kontroluje klient sám
  (`feed/pickFeedImages.ts::imagePickError`, texty v jazyku rozhrania).
- **Odporúčanie:** nič nemeniť; v rámci záverečnej dávky zapísať výnimku s dôvodom do `VYNECHANE_FUNKCIE` (precedens: `ping_view`, koncepty profilu) alebo súbor
  nezaradiť do `SUBORY_OBLASTI_5`. Slovenské texty bez diakritiky a interné názvy tam ostanú (nikto ich nevidí). Ak by majiteľ chcel, aby používateľ videl DÔVOD zlyhania
  fotky (príliš veľká, nepovolený typ) namiesto samotného názvu súboru, je to **zmena zobrazenia (R49) mimo nálezu 385**: pýtať sa len vtedy, ak sa tá požiadavka objaví.
- **Pozn.:** zlyhanie spracovania fotky po nahraní (moderácia na pozadí) ide inou cestou: dôvod sa uloží v databáze a `feed/feedImageRejection.ts` ho preloží (nález 396, ostáva).

**Inventár textov časti 5C** (Nástenka: nahrávanie fotiek):

Spolu 16 textov v 1 súbore (s kódom 2, bez kódu 14; anglicky 0, bez diakritiky 14, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/views/feed_uploads.py:46` | `_post_not_found` | 404 not found | nie | „Prispevok nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:53` | `_image_not_found` | 404 not found | nie | „Fotka nebola najdena.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:60` | `_images_limit_response` | 400 bad request | áno | „Maximalny pocet fotiek prispevku je {…}.“ | 0/0/0 |  |
| `accounts/views/feed_uploads.py:142` | `_validate_upload_metadata` | 400 bad request | nie | „Chyba filename.“ | 0/0/0 | bez diakritiky, technický názov (R98) |
| `accounts/views/feed_uploads.py:148` | `_validate_upload_metadata` | 400 bad request | nie | „Neplatna velkost suboru. Maximum je {…}MB.“ | 0/0/0 |  |
| `accounts/views/feed_uploads.py:160` | `_validate_upload_metadata` | 400 bad request | nie | „Neplatny typ suboru.“ | 1/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:184` | `feed_post_image_upload_init_view` | 500 internal server error | nie | „Storage nie je nakonfigurovane.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:227` | `feed_post_image_upload_init_view` | 500 internal server error | nie | „Nepodarilo sa pripravit upload.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:274` | `feed_post_image_upload_complete_view` | 400 bad request | nie | „Chyba key.“ | 0/0/0 | bez diakritiky, technický názov (R98) |
| `accounts/views/feed_uploads.py:281` | `feed_post_image_upload_complete_view` | 400 bad request | nie | „Neplatny key.“ | 0/0/0 | bez diakritiky, technický názov (R98) |
| `accounts/views/feed_uploads.py:291` | `feed_post_image_upload_complete_view` | 400 bad request | nie | „Neplatny typ suboru.“ | 1/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:298` | `feed_post_image_upload_complete_view` | 500 internal server error | nie | „Storage nie je nakonfigurovane.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:310` | `feed_post_image_upload_complete_view` | 400 bad request | nie | „Upload nebol najdeny.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:319` | `feed_post_image_upload_complete_view` | 400 bad request | nie | „Neplatny subor.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:352` | `feed_post_image_upload_complete_view` | 503 service unavailable | nie | „Nepodarilo sa overit obrazok. Skuste to znova.“ | 0/0/0 | bez diakritiky |
| `accounts/views/feed_uploads.py:379` | `feed_post_image_upload_complete_view` | 400 bad request | áno | „Fotka uz bola spracovana.“ | 0/0/0 | bez diakritiky |

### 5D. Správy (veľkosť M; **dva súbory nad 500 riadkov**, otázka majiteľovi pred opravou)

- **Backend:** `messaging/api/conversation_views.py` (**504 r.: nemeniť bez výnimky**), `group_views.py` (285), `message_views.py` (465), `serializers.py` (296),
  `forward_views.py` (109), `offer_share_views.py` (127), `profile_share_views.py` (117), `presence_views.py` (49). Texty: skupina (názov povinný, najviac 50 účastníkov,
  pozvanie, oprávnenia, „Neplatná akcia.“), príjemcovia („Vyberte aspoň jedného príjemcu.“: `forward_views.py:36`, `offer_share_views.py:37`, `profile_share_views.py:39`),
  „Nemôžete začať konverzáciu sami so sebou.“ (`conversation_views.py:227`, `message_views.py:431`), anglické „Either text or image is required.“ (`serializers.py:237`, `:265`),
  „active_conversation_id is required when visible is true.“ (`serializers.py:290`; interný názov, R98), „Not found.“ (`offer_share_views.py:84`, `profile_share_views.py:74`),
  „Invalid page.“ (`conversation_views.py:136`, `:139`), „Neplatne udaje.“ (`presence_views.py:40`). **Sken nezachytí** vety obmedzenia počtu požiadaviek (429) pre správy
  (`swaply/rate_limiting.py:355, 362, 369, 377`, **bez diakritiky**; pozri 5J): `getMessagingErrorMessage` ich pri stave 429 ukáže ako PRVÉ, takže používateľ v angličtine uvidí napríklad
  „Prilis vela odoslanych sprav. Skuste to prosim znova neskor.“ (dosiahnuteľnosť **B**, odosielanie veľa správ rýchlo za sebou).
- **Starší mechanizmus:** `code` `message_request_pending`, `message_request_accept_required`, `recipient_unavailable`, `empty_message_upload` číta `getMessagingErrorMessage` a vráti
  ZÁLOŽNÉ TEXTY, ktoré dodáva volajúci (v jazyku rozhrania, to funguje správne). V zoznamoch zlyhaní príjemcov (`forward_views.py:104`, `offer_share_views.py:122`,
  `profile_share_views.py:112`) ide `code` pre každého príjemcu zvlášť.
- **Frontend:** jediný centrálny čítač `getMessagingErrorMessage` v `modules/messages/messagingApi.ts` (**542 r. > 500**, funkcia r. 137 až 208). Poradie: stabilné kódy (`getMessagingErrorCode` = `data.code`) →
  pri stave 400 text validátora fotky (`validation_errors.image[0]`, `firstImageValidationMessage`) → `data.message` → `data.error` → `data.detail` → `error.message`; pri 429 a 403/404 sa
  potom použijú záložné texty len ak žiadny text nie je. Používa ho 14 súborov: `ProfileShareModal`, `ProfileOffersSection`, `OfferShareModal`, `ProfileOffersMobileSection`
  (všetky `modules/profile/`), `useForeignProfileActions` (`modules/search/`), `CreateGroupConversationModal`, `useConversationComposerController`,
  `useConversationActionsController`, `GroupSettingsModal`, `ConversationsList`, `DraftConversationDetail`, `ConversationDetail`, `ForwardMessageModal` a
  `useConversationThreadController` (`modules/messages/`); `ConversationDetail.test-utils.tsx` ich len pripravuje pre testy. Či server posiela pre `validation_errors.image`
  aj `error_codes`, som nezisťoval (pri oprave overiť v `messaging/api/serializers.py` a v `serializer_errors_response`).
- **Dosiahnuteľnosť:** skupinové chyby (limit účastníkov, názov skupiny, pozvanie) = **A**; veta o 429 pri odosielaní = **B** (vyššie); „sami so sebou“ = **C** (overiť, či UI tlačidlo
  pri vlastnom profile existuje); anglické texty (`Either text or image…`, `Invalid page.`, `Not found.`) = **C**.
- **Otázka majiteľovi pred opravou 5D (R93; výnimka z pravidla 500 riadkov sa pýta vždy):** (A) minimálna úprava `getMessagingErrorMessage` (asi 4 riadky: najprv
  `translateApiErrorCode(data.error_code, data.error_params)`, potom pôvodné poradie) – **odporúčané**, rovnako ako pri `ProfileModule.tsx` (R99 možnosť A); (B) presunúť funkciu a jej pomocné funkcie do
  nového súboru `messagingErrorMessage.ts` a z `messagingApi.ts` ju re-exportovať: súbor klesne asi na 470 až 480 riadkov (väčší, ale mechanický zásah, testy ostanú, lebo import ostáva); (C) správy bez prekladu.
  Pre `conversation_views.py` (504 r.) len dve miesta (r. 136 a 139 „Invalid page.“, ktoré používateľ zrejme nikdy neuvidí, a r. 227 „sami so sebou“): buď výnimka na pár riadkov, alebo ostanú
  bez kódu a zapíšu sa ako výnimka s dôvodom. Ostatných 7 súborov backendu sa pravidlo netýka.
- **Návrh:** asi 15 kódov `messaging_*`; texty s diakritikou a bez interných názvov (R98). Testy správ sú v `backend/tests/` (nie v `messaging/`): `test_messaging_api.py`,
  `test_messaging_forward_api.py`, `test_messaging_offer_share_api.py`, `test_messaging_profile_share_api.py`, `test_messaging_presence_api.py`, `test_group_invitation_permissions.py`;
  nový `test_api_error_codes_messaging.py`; frontend `messagingApi.apiErrors.test.ts` a jeden test s `LanguageProvider` pri konkrétnom okne (napríklad `CreateGroupConversationModal`).

**Inventár textov časti 5D** (Správy):

Spolu 23 textov v 8 súboroch (s kódom 1, bez kódu 22; anglicky 7, bez diakritiky 1, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `messaging/api/conversation_views.py:136` | `ConversationListPagination.paginate_queryset` | vynimka DRF: NotFound | nie | „Invalid page.“ | 0/0/0 | anglicky |
| `messaging/api/conversation_views.py:139` | `ConversationListPagination.paginate_queryset` | vynimka DRF: NotFound | nie | „Invalid page.“ | 0/0/0 | anglicky |
| `messaging/api/conversation_views.py:226` | `OpenConversationView.post` | 400 bad request | nie | „Nemôžete začať konverzáciu sami so sebou.“ | 0/0/0 |  |
| `messaging/api/forward_views.py:36` | `ForwardMessageSerializer.validate_recipient_user_ids` | ValidationError | nie | „Vyberte aspoň jedného príjemcu.“ | 0/0/0 |  |
| `messaging/api/group_views.py:53` | `_group_error_response` | 400 bad request | nie | „Názov skupiny je povinný.“ | 0/0/0 |  |
| `messaging/api/group_views.py:55` | `_group_error_response` | 400 bad request | nie | „Skupina môže mať maximálne 50 účastníkov.“ | 0/0/0 |  |
| `messaging/api/group_views.py:60` | `_group_error_response` | 400 bad request | nie | „Nemôžete pozvať samého seba.“ | 0/0/0 |  |
| `messaging/api/group_views.py:65` | `_group_error_response` | 400 bad request | nie | „Pozvánka už nie je čakajúca.“ | 0/0/0 |  |
| `messaging/api/group_views.py:70` | `_group_error_response` | 403 forbidden | nie | „Nemáte oprávnenie.“ | 0/2/0 |  |
| `messaging/api/group_views.py:72` | `_group_error_response` | 403 forbidden | nie | „Nemáte prístup.“ | 0/0/0 |  |
| `messaging/api/group_views.py:217` | `GroupInvitationResponseView.post` | 400 bad request | nie | „Neplatná akcia.“ | 1/0/0 |  |
| `messaging/api/message_views.py:65` | `_message_request_send_error_response` | 403 forbidden | áno | „Čakáte na prijatie konverzácie.“ | 0/0/0 |  |
| `messaging/api/message_views.py:430` | `StartDirectMessageView.post` | 400 bad request | nie | „Nemôžete začať konverzáciu sami so sebou.“ | 0/0/0 |  |
| `messaging/api/offer_share_views.py:37` | `OfferShareSendSerializer.validate_recipient_user_ids` | ValidationError | nie | „Vyberte aspoň jedného príjemcu.“ | 0/0/0 |  |
| `messaging/api/offer_share_views.py:83` | `OfferShareSendView.post` | 404 not found | nie | „Not found.“ | 0/0/0 | anglicky |
| `messaging/api/presence_views.py:39` | `MessagePresenceView.post` | 400 bad request | nie | „Neplatne udaje.“ | 0/0/0 | bez diakritiky |
| `messaging/api/profile_share_views.py:39` | `ProfileShareSendSerializer.validate_recipient_user_ids` | ValidationError | nie | „Vyberte aspoň jedného príjemcu.“ | 0/0/0 |  |
| `messaging/api/profile_share_views.py:73` | `ProfileShareSendView.post` | 404 not found | nie | „Not found.“ | 0/0/0 | anglicky |
| `messaging/api/serializers.py:70` | `GroupConversationCreateSerializer.validate_name` | ValidationError | nie | „Názov skupiny je povinný.“ | 0/0/0 |  |
| `messaging/api/serializers.py:84` | `GroupConversationUpdateSerializer.validate_name` | ValidationError | nie | „Názov skupiny je povinný.“ | 0/0/0 |  |
| `messaging/api/serializers.py:237` | `SendMessageSerializer.validate` | ValidationError | nie | „Either text or image is required.“ | 0/1/0 | anglicky |
| `messaging/api/serializers.py:265` | `StartDirectMessageSerializer.validate` | ValidationError | nie | „Either text or image is required.“ | 0/1/0 | anglicky |
| `messaging/api/serializers.py:289` | `MessagePresenceSerializer.validate` | ValidationError | nie | „active_conversation_id is required when visible is true.“ | 0/0/0 | anglicky, technický názov (R98) |

### 5E. Obľúbené, lajky, vyhľadávanie a verejný profil (veľkosť M; nález 411 sa opraví skôr)

- **Backend:** `accounts/views/dashboard_views/favorites.py` (208 r.; **5 textov s pokazeným kódovaním, nález 411**), `profile_likes.py` (160), `offer_likes.py` (118), `offer_likers.py` (45),
  `search.py` (317), `search_global.py` (295), `dashboard_views/search.py` (458), `dashboard_views/public_profiles.py` (316) a `dashboard_views/profile.py` (92: `dashboard_profile_view` a
  `dashboard_settings_view`, texty bez diakritiky).
- **Čítače vo frontende (overené čítaním):** (1) `modules/search/foreignProfileHelpers.ts` (115 r.): `serverTextOf` (r. 50 až 53) vráti `data.error` alebo `data.detail` tak, ako prišlo; použijú ho
  `classifyProfileLoadFailure` (r. 55 až 64; načítanie cudzieho profilu, druh `server` ukáže text servera pri iných chybách než 404 a 429; volá ho `useForeignProfileData.ts:123`, text sa zobrazí
  na r. 142) a `profileActionErrorMessage` (r. 91 až 101): obľúbené `useForeignProfileActions.ts:90`, lajk profilu `useForeignProfileActions.ts:153`, načítanie obľúbených
  `modules/FavoritesModule.tsx:84` a odobratie z obľúbených `FavoritesModule.tsx:116`. (2) `modules/search/hooks/useSearchApi.tsx:197 až 200`: pri chybe vyhľadávania (okrem 429, ktorá
  má pevný preložený text) sa zobrazí `data.error`, inak `search.error`. (3) Lajk ponuky: všetky štyri miesta (`components/search/useSearchOfferLike.ts:62–65`,
  `profile/ProfileOffersSection.tsx`, `ProfileOfferCard.tsx`, `ProfileOffersMobileSection.tsx`) ukážu pevný preložený text `reviews.likeUpdateFailed`, takže `offer_likes.py` je **D**.
  (4) Koncový bod `dashboard/profile/` volá frontend len metódou GET (`ProfileModule.tsx:200`, chyby ignoruje) a `dashboard/settings/` nevolá vôbec: vetvy PUT a PATCH v `profile.py` a celé
  `dashboard_settings_view` sú **D** (mŕtvy kód z pohľadu frontendu; len sa zapíše, nemaže sa). Čítače zoznamu lajkujúcich (`offer_likers.py`, `profile_likes.py` `…/likes/`) som nezisťoval.
- Blokovanie profilu (`accounts/views/user_blocks.py`): UI používa `profile/useBlockUserAction.ts::blockErrorMessage`. Pri 404 zobrazí preklad `profile.blockUnavailable`, pri 400 `profile.blockFailed`. Obe surové hodnoty sú preto v tejto obrazovke **D**.
- **Dosiahnuteľnosť:** „Parameter q môže mať maximálne 100 znakov.“ (`search.py:84`, `search_global.py:110` s `MAX_Q_LEN`) = **A alebo B** (v `components/search` ani `modules/search` som `maxLength`
  vyhľadávacieho poľa nenašiel, dlhé vyhľadávanie teda dorazí na server a `useSearchApi.tsx` ukáže slovenský text aj v angličtine); „Používateľ nebol nájdený“ pri obľúbených = **B**;
  „vlastný profil do obľúbených“ a „lajk vlastnému profilu“ = **C alebo B** (UI zrejme tlačidlo pri vlastnom profile nemá, neoverené); „Invalid query parameter.“ (anglicky,
  8 miest: `search.py:45`, `search_global.py:120`, `dashboard_views/search.py` r. 141, 149, 155, 163, 168 a 177) = **C** (frontend posiela platné parametre).
- **Návrh:** asi 10 kódov (`favorite_user_not_found`, `favorite_type_unsupported`, `favorite_own_profile`, `profile_like_own`, `profile_like_user_not_found`, `search_query_too_long`
  s `error_params.max`, `search_parameter_invalid`, …); texty bez diakritiky a anglické upraviť (R98). **Zmena frontendu:** do `serverTextOf` (alebo do oboch jeho volajúcich) doplniť preklad podľa `error_code`
  cez `translateApiErrorCode(kód, parametre)` (2 až 3 riadky) a v `useSearchApi.tsx` nahradiť priame čítanie `data.error` pomocníkom `getApiErrorMessage` (zachovať pevný text pre 429).
  Nález 411 (pokazené znaky) sa opraví ako PRVÝ commit tejto časti (alebo skôr, v K76). V tabuľke je pokazený text vypísaný tak, ako je v kóde; neviditeľný mäkký rozdeľovač (U+00AD), ktorý je jeho súčasťou, je označený `[SHY]`.
- **Testy:** staré backendové testy, ktoré kontrolujú tieto texty (stĺpec Testy): `test_offer_likers_api.py`, `test_profile_likers_api.py`, `test_search_catalog_names*.py`,
  `test_dashboard_search_geography.py`, `test_offer_inactive_owner_visibility.py` (overiť presné názvy grepom); nový `test_api_error_codes_search_likes.py`; frontend
  `foreignProfileHelpers.apiErrors.test.ts` (nový súbor, `foreignProfileHelpers.test.ts` má 142 r. a ostáva) a test `useSearchApi` so skutočným jazykom.
- **Pasce:** `favorites.py:166` a `:177` sú ÚSPEŠNÉ hlásenia (`message`), ktoré frontend nezobrazuje: bez kódu; `dashboard_favorite_user_detail_view` (r. 200) už má správny text, takže po
  oprave 411 majú obe cesty odobratia rovnaké znenie; „Invalid query parameter.“ je 8× rovnaká veta: jeden kód; `dashboard_views/search.py` má 458 riadkov (nie nad hranicou, ale nepridávať veľa).

**Inventár textov časti 5E** (Obľúbené, lajky, vyhľadávanie a verejný profil):

Spolu 27 textov v 10 súboroch (s kódom 0, bez kódu 27; anglicky 8, bez diakritiky 11, pokazené znaky 5).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/views/dashboard_views/favorites.py:92` | `_favorite_user_not_found` | 404 not found | nie | „PouÅ¾Ã[SHY]vateÄ¾ nebol nÃ¡jdenÃ½.“ | 0/0/0 | POKAZENÉ ZNAKY |
| `accounts/views/dashboard_views/favorites.py:118` | `dashboard_favorites_view` | 400 bad request | nie | „PodporovanÃ© sÃº iba obÄ¾ÃºbenÃ[SHY] pouÅ¾Ã[SHY]vatelia.“ | 0/0/0 | POKAZENÉ ZNAKY |
| `accounts/views/dashboard_views/favorites.py:124` | `dashboard_favorites_view` | 400 bad request | nie | „NemÃ´Å¾ete si pridaÅ¥ vlastnÃ½ profil do obÄ¾ÃºbenÃ½ch.“ | 0/0/0 | POKAZENÉ ZNAKY |
| `accounts/views/dashboard_views/favorites.py:166` | `dashboard_favorites_view` | ? | nie | „PouÅ¾Ã[SHY]vateÄ¾ bol pridanÃ½ do obÄ¾ÃºbenÃ½ch.“ | 0/0/0 | POKAZENÉ ZNAKY |
| `accounts/views/dashboard_views/favorites.py:177` | `dashboard_favorites_view` | 200 ok | nie | „PouÅ¾Ã[SHY]vateÄ¾ bol odstrÃ¡nenÃ½ z obÄ¾ÃºbenÃ½ch.“ | 0/0/0 | POKAZENÉ ZNAKY |
| `accounts/views/dashboard_views/favorites.py:200` | `dashboard_favorite_user_detail_view` | 200 ok | nie | „Používateľ bol odstránený z obľúbených.“ | 0/0/0 |  |
| `accounts/views/dashboard_views/profile.py:60` | `dashboard_profile_view` | 200 ok | nie | „Profil bol uspesne aktualizovany“ | 0/0/0 | bez diakritiky |
| `accounts/views/dashboard_views/profile.py:68` | `dashboard_profile_view` | 400 bad request | nie | „Neplatne udaje“ | 0/0/0 | bez diakritiky |
| `accounts/views/dashboard_views/profile.py:86` | `dashboard_settings_view` | 200 ok | nie | „Nastavenia boli uspesne aktualizovane“ | 0/0/0 | bez diakritiky |
| `accounts/views/dashboard_views/public_profiles.py:35` | `_not_found` | 404 not found | nie | „Pouzivatel nebol najdeny“ | 1/0/0 | bez diakritiky |
| `accounts/views/dashboard_views/search.py:140` | `dashboard_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/dashboard_views/search.py:148` | `dashboard_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/dashboard_views/search.py:154` | `dashboard_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/dashboard_views/search.py:162` | `dashboard_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/dashboard_views/search.py:167` | `dashboard_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/dashboard_views/search.py:176` | `dashboard_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/offer_likers.py:22` | `_offer_not_found` | 404 not found | nie | „Ponuka nebola najdena“ | 2/0/0 | bez diakritiky |
| `accounts/views/offer_likes.py:55` | `offer_like_view` | 404 not found | nie | „Ponuka nebola najdena“ | 2/0/0 | bez diakritiky |
| `accounts/views/offer_likes.py:60` | `offer_like_view` | 404 not found | nie | „Ponuka nebola najdena“ | 2/0/0 | bez diakritiky |
| `accounts/views/offer_likes.py:93` | `offer_like_view` | 404 not found | nie | „Ponuka nebola najdena“ | 2/0/0 | bez diakritiky |
| `accounts/views/profile_likes.py:97` | `profile_like_view` | 400 bad request | nie | „Nemozes dat like vlastnemu profilu.“ | 0/0/0 | bez diakritiky |
| `accounts/views/search.py:44` | `_invalid_param` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/search.py:83` | `search_view` | 400 bad request | nie | „Parameter q môže mať maximálne 100 znakov.“ | 0/0/0 |  |
| `accounts/views/search_global.py:109` | `global_search_view` | 400 bad request | nie | „Parameter q môže mať maximálne {…} znakov.“ | 0/0/0 |  |
| `accounts/views/search_global.py:119` | `global_search_view` | 400 bad request | nie | „Invalid query parameter.“ | 3/0/0 | anglicky |
| `accounts/views/user_blocks.py:109` | `user_block_detail_view` | 400 | nie | `cannot_block_self` | 1/0/0 | technická hodnota, D |
| `accounts/views/user_blocks.py:136` | `user_block_detail_view` | 404 | nie | `user_not_found` | 3/1/0 | technická hodnota, D |

### 5F. Ponuky: polia karty, sledovania a limity (veľkosť S; text používateľ NEVIDÍ, bez kódu)

- **Backend:** `accounts/offer_serializers.py` (**499 r.: smie sa len zmenšovať**; 14 textov: krajina, popis do 150 a 1000 znakov, tagy, prax, cena, okres, miesto),
  `accounts/views/skill_errors.py` (57 r., 2 texty: duplicita a limit kariet; starší `code` a preklad `skills.*` vo frontende, ostáva), `accounts/views/offer_watch_results.py:34` (`code`
  `offer_watch_not_found`), `accounts/offer_watch_serializers.py` (krajina, „Zadaj aspoň jedno pole…“). **Sken nezachytí** `accounts/views/offer_watches.py::_error_response(code=…,
  message=_("…"))` (limit sledovaní, duplicita, 404, „Skontroluj vyplnené údaje a skús to znova.“): vlastný starší mechanizmus `code` + `error`. `accounts/models/offer_watches.py::OfferWatch.clean`
  (r. 168 až 220) sa volá cez `watch.full_clean()` v `accounts/services/offer_watches.py::_validate_watch` (r. 66 až 72) a chyba modelu sa v
  `accounts/views/offer_watches.py::_model_validation_response` (r. 49) premení na odpoveď s `code` `offer_watch_validation_failed`.
- **Frontend (overené čítaním):** `modules/offer-watch/offerWatchApi.ts::normalizeOfferWatchApiError` (r. 206 až 240) číta **len** `code` (`duplicate_offer_watch`, `offer_watch_limit_reached`,
  `offer_watch_not_found`, `offer_watch_validation_failed`), HTTP stav a názvy polí (`errorFields`, r. 180 až 183); dialóg ukáže vlastný preložený text podľa druhu chyby
  (`settings/OfferWatchEditDialog.tsx:112–119`, `offerWatchErrorMessage(t, kind)`). Text servera sa nezobrazí nikdy: **D**. Chyby polí serializéra ponúk používateľ tiež nikdy neuvidí (K71: ukáže
  sa všeobecná hláška `offer_validation_failed`, `modules/skills/offerSaveErrors.ts`).
- **Odporúčanie:** nič nemeniť; v záverečnej dávke zapísať výnimky s dôvodom (`VYNECHANE_FUNKCIE`). Starý test `test_skill_validation_contract.py` kontroluje niektoré texty polí (nemeniť).

**Inventár textov časti 5F** (Ponuky: polia karty, sledovania a limity):

Spolu 19 textov v 4 súboroch (s kódom 4, bez kódu 15; anglicky 0, bez diakritiky 0, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/offer_serializers.py:315` | `OfferedSkillSerializer.validate_country_code` | ValidationError | nie | „Neplatná krajina ponuky“ | 0/0/0 |  |
| `accounts/offer_serializers.py:328` | `OfferedSkillSerializer.validate_description` | ValidationError | áno | „Krátky opis môže obsahovať maximálne 150 znakov“ | 0/1/0 |  |
| `accounts/offer_serializers.py:339` | `OfferedSkillSerializer.validate_detailed_description` | ValidationError | nie | „Podrobný popis môže mať maximálne 1000 znakov“ | 0/0/0 |  |
| `accounts/offer_serializers.py:347` | `OfferedSkillSerializer.validate_tags` | ValidationError | nie | „Tagy musia byť pole“ | 0/0/0 |  |
| `accounts/offer_serializers.py:349` | `OfferedSkillSerializer.validate_tags` | ValidationError | nie | „Môžeš pridať maximálne 5 tagov“ | 0/1/0 |  |
| `accounts/offer_serializers.py:358` | `OfferedSkillSerializer.validate_tags` | ValidationError | nie | „Tag '{…}' môže mať maximálne 15 znakov“ | 0/0/0 |  |
| `accounts/offer_serializers.py:371` | `OfferedSkillSerializer.validate_experience_value` | ValidationError | nie | „Dĺžka praxe musí byť medzi 0 a 100“ | 0/0/0 |  |
| `accounts/offer_serializers.py:383` | `OfferedSkillSerializer.validate` | ValidationError | nie | „Jednotka praxe je povinná, ak je zadaná hodnota praxe“ | 0/0/0 |  |
| `accounts/offer_serializers.py:405` | `OfferedSkillSerializer.validate` | ValidationError | nie | „Cena musí byť nezáporná“ | 1/0/0 |  |
| `accounts/offer_serializers.py:450` | `OfferedSkillSerializer.validate` | ValidationError | nie | „Krajina je povinná, ak je zadaný okres“ | 0/0/0 |  |
| `accounts/offer_serializers.py:454` | `OfferedSkillSerializer.validate` | ValidationError | nie | „Neplatný okres pre zvolenú krajinu“ | 0/0/0 |  |
| `accounts/offer_serializers.py:460` | `OfferedSkillSerializer.validate` | ValidationError | nie | „Krajina je povinná, ak je zadaný okres“ | 0/0/0 |  |
| `accounts/offer_serializers.py:465` | `OfferedSkillSerializer.validate` | ValidationError | nie | „Neplatný okres pre zvolenú krajinu“ | 0/0/0 |  |
| `accounts/offer_serializers.py:483` | `OfferedSkillSerializer.validate_location` | ValidationError | nie | „Miesto môže mať maximálne 35 znakov“ | 0/0/0 |  |
| `accounts/offer_watch_serializers.py:104` | `OfferWatchWriteSerializer.validate_country_code` | ValidationError | nie | „Vyber podporovanú krajinu.“ | 0/0/0 |  |
| `accounts/offer_watch_serializers.py:112` | `OfferWatchWriteSerializer.validate` | ValidationError | nie | „Zadaj aspoň jedno pole, ktoré chceš upraviť.“ | 0/0/0 |  |
| `accounts/views/offer_watch_results.py:34` | `offer_watch_results_view` | 404 not found | áno | „Sledovanie nebolo nájdené.“ | 0/0/0 |  |
| `accounts/views/skill_errors.py:15` | `duplicate_offer_response` | 400 bad request | áno | „Takúto ponuku alebo dopyt už máš vytvorený.“ | 1/1/0 |  |
| `accounts/views/skill_errors.py:25` | `offer_limit_reached_response` | 400 bad request | áno | „Môžeš mať maximálne 3 karty v sekcii "{…}".“ | 0/0/0 |  |

### 5G. Kontakt a nahlásenie chyby aplikácie (veľkosť S)

- **Backend:** `accounts/contact_serializers.py` (71 r.): `validate_message` (r. 37 až 55) „Správa je povinná.“ (r. 40 a 54), „Správa môže mať maximálne 2000 znakov.“ (r. 42 až 44), `validate`
  „CAPTCHA je povinná.“ (r. 67 až 69); `validate_email` (r. 34) preberá text z `swaply/validators.py::EmailValidator` (2. oblasť). `accounts/views/contact.py` (141 r.): `contact_form_view`
  vráti pri neplatných údajoch holé `serializer.errors` (r. 111, **bez `error_codes`**), pri zlyhaní odoslania e-mailu `{"error": "Chyba pri odosielaní správy. Skúste to neskôr."}` so stavom 500 (r. 133 až 136)
  a dve úspešné hlásenia; `accounts/bug_report_serializers.py` (106 r.): „Toto pole je povinné.“. Volania `_()` sú len značky: backend nemá katalógy `.po` ani `LocaleMiddleware`
  (`swaply/settings_split/i18n.py`: `LANGUAGE_CODE = "sk"`), takže texty ostávajú slovenské.
- **Frontend:** `components/contact/ContactPage.tsx` (397 r.): klientska kontrola v jazyku rozhrania (`validateForm`, r. 81 až 105: e-mail a správa sa orežú, správa nad 2000 znakov), pevný text pri 429
  (r. 177 až 185) a **čítanie textu servera** r. 187 až 203: `data.email[0]`, `data.message[0]` a `data.error` sa zobrazia tak, ako prišli; inak všeobecný text `contact.errors.general`. Pole `captcha_token`
  frontend nečíta, takže „CAPTCHA je povinná.“ je **D**. Okno nahlásenia chyby (`modules/bug-report/BugReportForm.tsx`) text servera **nezobrazuje** (pevné preložené texty podľa stavu), takže
  `bug_report_serializers.py` ostane bez kódu (výnimka s dôvodom).
- **Dosiahnuteľnosť:** „Chyba pri odosielaní správy…“ = **B** (výpadok SMTP); neplatný e-mail podľa servera, ktorý klient pustil (klient má voľnejší regulárny výraz než `EmailValidator`) = **B**;
  prázdna alebo príliš dlhá správa = **C** (klient ju zachytí skôr).
- **Návrh:** `contact_message_required`, `contact_message_too_long`, `contact_send_failed`; `contact.py:111` na `serializer_errors_response` (K69, pridá `error_codes`); text e-mailu cez kódy 2. oblasti, ak ich
  `EmailValidator` už nesie; frontend: pri `data.error` použiť `getApiErrorMessage`, pri poliach `firstTranslatedFieldMessage` (K72; `lib/apiFieldErrors.ts`). Testy: backend `test_api_error_codes_contact.py`
  (nový; existujúce kontaktné testy overiť grepom `contact_form` v `accounts/test`), frontend `ContactPage.apiErrors.test.tsx` so skutočným jazykom.

**Inventár textov časti 5G** (Kontakt a nahlásenie chyby aplikácie):

Spolu 8 textov v 3 súboroch (s kódom 0, bez kódu 8; anglicky 0, bez diakritiky 0, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/bug_report_serializers.py:93` | `BugReportCreateSerializer._plain_text` | ValidationError | nie | „Toto pole je povinné.“ | 1/0/0 |  |
| `accounts/contact_serializers.py:40` | `ContactFormSerializer.validate_message` | ValidationError | nie | „Správa je povinná.“ | 0/0/0 |  |
| `accounts/contact_serializers.py:42` | `ContactFormSerializer.validate_message` | ValidationError | nie | „Správa môže mať maximálne 2000 znakov.“ | 0/0/0 |  |
| `accounts/contact_serializers.py:54` | `ContactFormSerializer.validate_message` | ValidationError | nie | „Správa je povinná.“ | 0/0/0 |  |
| `accounts/contact_serializers.py:67` | `ContactFormSerializer.validate` | ValidationError | nie | „CAPTCHA je povinná.“ | 0/0/0 | pole `captcha_token`, D |
| `accounts/views/contact.py:114` | `contact_form_view` | 200 ok | nie | „Ďakujeme. Vaša správa bola odoslaná.“ | 0/0/0 |  |
| `accounts/views/contact.py:133` | `contact_form_view` | 500 internal server error | nie | „Chyba pri odosielaní správy. Skúste to neskôr.“ | 0/0/0 |  |
| `accounts/views/contact.py:138` | `contact_form_view` | 200 ok | nie | „Ďakujeme. Vaša správa bola odoslaná.“ | 0/0/0 |  |

### 5H. Upozornenia (push) a úvodné obrazovky (onboarding) (veľkosť S; skoro všetko je D)

- **Backend:** `accounts/views/push.py` (143 r.), `push_serializers.py` (79), `onboarding.py` (194), `onboarding_serializers.py` (101): „Neplatné údaje“ (5×: `push.py` r. 55, 72, 96, 107, 136),
  „Push notifikácie momentálne nie sú dostupné.“ (503, r. 28 až 31), anglické „Authentication credentials were not provided.“ (`detail`, 401, 2×), „Expected an object.“ (3×), „Completed onboarding must
  end on a terminal step.“ (2×), „At least one notification preference must be provided.“, „Push endpoint musí používať HTTPS.“ (2×).
- **Frontend (overené čítaním):** jediné miesto, ktoré text servera zobrazí, je nastavenie upozornení `modules/notifications/useNotificationPreferences.ts:214` (`getApiErrorMessage(patchError, záložný text)`
  do oznámenia) pre `push_preferences_view` (PATCH `push/preferences/`, `push.py` r. 117 až 143, „Neplatné údaje“ r. 136). Ak `push.py` pošle `error_code` (existujúci `invalid_data`), preloží sa **bez zmeny frontendu**.
  Registrácia a odhlásenie prehliadača (`usePushMessagesPreference.ts:216–222, 287–294, 318–326`) ukážu vždy pevné preložené texty (`notifications.push*Failed`) a skutočnú chybu len do konzoly;
  anglické výnimky `pushBrowser.ts` (r. 81, 103, 122) idú tiež len do konzoly. Onboarding: `mobileOnboardingApi.ts` a `desktopOnboardingApi.ts` volajú `api.patch` a obrazovky chybu neukazujú (v `components/dashboard/onboarding`
  nie je `catch` ani `toast`): **D**. Súvisí s nálezom 412: pri 500 sa v `useNotificationPreferences` dnes ukáže anglická veta.
- **Dosiahnuteľnosť:** „Neplatné údaje“ pri `push/preferences/` = **C** (prepínače posielajú platné hodnoty); všetko ostatné = **D**.
- **Odporúčanie:** v `push.py` pridať `error_code` len pre `push_preferences_view` (`invalid_data`; `error_response` pri 400 s ďalšími kľúčmi `details` a `validation_errors` cez `**extra`); zvyšok
  (`push_serializers.py`, `onboarding*.py`, ostatné pohľady `push.py`) ostane bez kódu ako výnimka s dôvodom; anglické texty prepísať len ak sa neskôr ukáže, že ich niekto zobrazí.

**Inventár textov časti 5H** (Upozornenia (push) a úvodné obrazovky):

Spolu 16 textov v 4 súboroch (s kódom 0, bez kódu 16; anglicky 8, bez diakritiky 0, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/onboarding_serializers.py:21` | `MobileOnboardingStateSerializer.to_internal_value` | ValidationError | nie | „Expected an object.“ | 0/0/0 | anglicky |
| `accounts/onboarding_serializers.py:36` | `MobileOnboardingStateSerializer.validate` | ValidationError | nie | „Completed onboarding must end on a terminal step.“ | 0/0/0 | anglicky |
| `accounts/onboarding_serializers.py:59` | `DesktopOnboardingStateSerializer.to_internal_value` | ValidationError | nie | „Expected an object.“ | 0/0/0 | anglicky |
| `accounts/onboarding_serializers.py:74` | `DesktopOnboardingStateSerializer.validate` | ValidationError | nie | „Completed onboarding must end on a terminal step.“ | 0/0/0 | anglicky |
| `accounts/onboarding_serializers.py:85` | `CardFlipHintSerializer.to_internal_value` | ValidationError | nie | „Expected an object.“ | 0/0/0 | anglicky |
| `accounts/push_serializers.py:18` | `WebPushSubscriptionPayloadSerializer.validate_endpoint` | ValidationError | nie | „Push endpoint musí používať HTTPS.“ | 0/0/0 |  |
| `accounts/push_serializers.py:37` | `WebPushSubscriptionDeleteSerializer.validate_endpoint` | ValidationError | nie | „Push endpoint musí používať HTTPS.“ | 0/0/0 |  |
| `accounts/push_serializers.py:76` | `PushPreferencesSerializer.validate` | ValidationError | nie | „At least one notification preference must be provided.“ | 0/0/0 | anglicky |
| `accounts/views/onboarding.py:76` | `_update_onboarding_state` | 401 unauthorized | nie | „Authentication credentials were not provided.“ | 3/0/0 | anglicky |
| `accounts/views/onboarding.py:128` | `_update_card_flip_hint` | 401 unauthorized | nie | „Authentication credentials were not provided.“ | 3/0/0 | anglicky |
| `accounts/views/push.py:29` | `_push_unavailable_response` | 503 service unavailable | nie | „Push notifikácie momentálne nie sú dostupné.“ | 1/0/0 |  |
| `accounts/views/push.py:54` | `push_subscriptions_view` | 400 bad request | nie | „Neplatné údaje“ | 3/15/0 |  |
| `accounts/views/push.py:71` | `push_subscriptions_view` | 400 bad request | nie | „Neplatné údaje“ | 3/15/0 |  |
| `accounts/views/push.py:95` | `push_subscription_current_view` | 400 bad request | nie | „Neplatné údaje“ | 3/15/0 |  |
| `accounts/views/push.py:106` | `push_subscription_current_view` | 400 bad request | nie | „Neplatné údaje“ | 3/15/0 |  |
| `accounts/views/push.py:135` | `push_preferences_view` | 400 bad request | nie | „Neplatné údaje“ | 3/15/0 |  |

### 5I. Portfólio: položky a poradie (veľkosť S; používateľ nič nevidí)

- **Backend:** `portfolio/serializers.py` (281 r.; už nesie `code` a pole `codes`: `html_not_allowed`, `max_length`, `invalid_category`; frontend ich prekladá cez
  `modules/profile/portfolioApiErrors.ts` (123 r.), K71 zámerne ostáva), `portfolio/views.py` (**507 r.: nemeniť**; r. 266 a 279 „Neplatne poradie portfolia.“). Texty `portfolio/models.py` sú v časti 5K.
- **Frontend (overené čítaním):** zlyhanie zmeny poradia ukáže len pevný text `portfolio.orderSaveFailed` (`modules/profile/PortfolioReorderableLayout.tsx:80–87`), takže text servera
  sa nezobrazí = **D**. Starší `code` už preklad má.
- **Odporúčanie:** nič nemeniť; len zapísať, že časť je overená a bez zmeny kódu. Ak by sa `views.py` niekedy menil, najprv ho rozdeliť.

**Inventár textov časti 5I** (Portfólio: položky a poradie):

Spolu 6 textov v 2 súboroch (s kódom 3, bez kódu 3; anglicky 0, bez diakritiky 6, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `portfolio/serializers.py:20` | `_validate_plain_text` | ValidationError | áno | „Toto pole je povinne.“ | 0/1/0 | bez diakritiky |
| `portfolio/serializers.py:22` | `_validate_plain_text` | ValidationError | áno | „HTML nie je povolene.“ | 0/1/0 | bez diakritiky |
| `portfolio/serializers.py:158` | `PortfolioItemWriteSerializer.to_internal_value` | ValidationError | nie | „Ocakava sa objekt.“ | 0/0/0 | bez diakritiky |
| `portfolio/serializers.py:177` | `PortfolioItemWriteSerializer.validate_category` | ValidationError | áno | „Neplatna kategoria portfolia.“ | 0/1/0 | bez diakritiky |
| `portfolio/views.py:265` | `portfolio_items_reorder_view` | 400 bad request | nie | „Neplatne poradie portfolia.“ | 0/0/0 | bez diakritiky |
| `portfolio/views.py:278` | `portfolio_items_reorder_view` | 400 bad request | nie | „Neplatne poradie portfolia.“ | 0/0/0 | bez diakritiky |

### 5J. Centrálne a systémové hlášky (veľkosť M)

- **Neočakávaná chyba servera (500):** `swaply/middleware.py:169–178` posiela `error` po anglicky („Internal server error“, r. 171), slovenský text je len v `message`. **Rieši nález 412**
  (frontend aj backend; kód `server_error`).
- **Obálka výnimiek DRF:** `custom_exception_handler` (`middleware.py`, od r. 183) mení každú výnimku DRF na `{"error": „Došlo k chybe pri spracovaní požiadavky“ (r. 240) alebo „Neplatné údaje“ (r. 242, stav 400),
  "message", "code": VALIDATION_ERROR a podobne (mapa stavov r. 265 až 270), …}` **bez `error_code`** (sken to nezachytí, text je v premennej). Používateľ s angličtinou vidí slovenskú vetu vždy,
  keď server vráti 400, 401, 403, 404 alebo 405 z DRF a miesto číta `data.error`. Návrh: `error_code` `invalid_data` (existujúci) pre 400 a nový `request_failed` pre ostatné stavy; texty ostanú.
- **Obmedzenie počtu požiadaviek (429):** `swaply/rate_limiting.py` (405 r.): dekorátor `rate_limit` (r. 143, predvolený text r. 154) posiela `JsonResponse` r. 247 až 259 (`error`, `message`, `code`
  `RATE_LIMITED`, `remaining_attempts`, `reset_time`, `timestamp`). **Sken tieto vety nezachytí** (sú v argumente `message=` dekorátorov), je ich **9**; žiadny backendový test ich nekontroluje:

| Riadok | Dekorátor | Veta (`message=`) | Kde ju používateľ vidí |
| --- | --- | --- | --- |
| `rate_limiting.py:154` | predvolená veta dekorátorov bez vlastného textu (registrácia, obnovenie hesla a jeho kroky, overenie e-mailu, `api_rate_limit`, zmazanie účtu, kontrola e-mailu) | „Príliš veľa pokusov. Skúste to znovu neskôr.“ | pevný preložený text obrazovky (2. oblasť, neoverené v tomto mapovaní) |
| `rate_limiting.py:287` | `login_rate_limit` | „Príliš veľa pokusov. Skúste znova o chvíľu.“ | pevný preložený text obrazovky (2. oblasť, neoverené v tomto mapovaní) |
| `rate_limiting.py:327` | `search_rate_limit` | „Príliš veľa vyhľadávaní. Skúste to prosím o chvíľu.“ | nie: `useSearchApi.tsx:198` má pevný text `search.tooManyRequests` |
| `rate_limiting.py:341` | `contact_form_rate_limit` | „Príliš veľa pokusov. Skúste to neskôr.“ | nie: `ContactPage.tsx:177–185` má pevný text `contact.errors.rateLimited` |
| `rate_limiting.py:348` | `bug_report_rate_limit` | „Príliš veľa hlásení. Skúste to prosím neskôr.“ | nie (okno nahlásenia chyby má pevné texty podľa stavu) |
| `rate_limiting.py:355` | `messaging_open_rate_limit` | „Prilis vela pokusov o otvorenie konverzacii. Skuste to prosim znova neskor.“ | **áno**: `getMessagingErrorMessage` ukáže pri 429 text servera prvý |
| `rate_limiting.py:362` | `messaging_send_rate_limit` | „Prilis vela odoslanych sprav. Skuste to prosim znova neskor.“ | **áno** (rovnako) |
| `rate_limiting.py:369` | `messaging_mark_read_rate_limit` | „Prilis vela poziadaviek na oznacenie sprav ako precitanych. Skuste to prosim znova neskor.“ | áno, ak sa chyba ukáže (označenie ako prečítané beží na pozadí; neoverené) |
| `rate_limiting.py:377` | `messaging_request_action_rate_limit` | „Prilis vela pokusov o spravu ziadosti. Skuste to prosim znova neskor.“ | **áno** (rovnako) |

  Frontend ukáže text servera len v správach (`getMessagingErrorMessage` pri 429: `responseMessage || rateLimitFallback || fallback`, preto sú vety 355 až 377 **bez diakritiky viditeľné pre používateľa**,
  **B**). Ostatné miesta majú pri 429 pevný preložený text (prihlásenie a registrácia z 2. oblasti, `useSearchApi.tsx:198`, `ContactPage.tsx:177–185`, nahlásenie chyby). Návrh: **jeden kód `rate_limited`**
  s jednou všeobecnou vetou („Príliš veľa pokusov. Skúste to neskôr.“) v celom `rate_limiting.py`; alebo kód na dekorátor (rozhodne agent pri oprave, R93); pri zjednotení vety `message` dekorátorov
  prestáva byť potrebný argument. V `getMessagingErrorMessage` (542 r.) stačí, aby sa pri 429 uprednostnil preklad podľa `error_code` pred `responseMessage` (patrí k otázke 5D).
  `accounts/views/token_refresh_cookie.py:125–128` posiela anglické `{"detail": "Too many refresh attempts"}`; obnovenie tokenu beží na pozadí (`lib/api.ts`), používateľ ho zrejme nevidí: overiť a zapísať ako **D**.
- **CSRF:** `middleware.py:355` `HttpResponseForbidden("CSRF token missing")` je obyčajný text; po oprave 412 uvidí používateľ záložný text miesta.
- **Súbory:** `middleware.py` (363 r.) a `rate_limiting.py` (405 r.) sú pod 500; zmena `middleware.py` si vyžaduje opatrnosť (bezpečnostný kód): len texty a kódy v odpovediach, nič v logike.

**Inventár textov časti 5J** (Centrálne a systémové hlášky):

Spolu 5 textov v 3 súboroch (s kódom 2, bez kódu 3; anglicky 3, bez diakritiky 0, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/views/token_refresh_cookie.py:126` | `_enforce_refresh_rate_limits` | 429 too many requests | nie | „Too many refresh attempts“ | 0/0/0 | anglicky |
| `swaply/middleware.py:169` | `GlobalErrorHandlingMiddleware.process_exception` | 500 | áno | „Došlo k neočakávanej chybe. Skúste to znovu neskôr.“ | 0/0/0 |  |
| `swaply/middleware.py:169` | `GlobalErrorHandlingMiddleware.process_exception` | 500 | áno | „Internal server error“ | 1/0/0 | anglicky |
| `swaply/middleware.py:355` | `EnforceCSRFMiddleware.process_view` | HttpResponseForbidden | nie | „CSRF token missing“ | 0/2/0 | anglicky |
| `swaply/urls.py:32` | `api_root` | 200? | nie | „Svaply API“ | 0/0/0 |  |

### 5K. Texty modelov, ktoré sa z API nevolajú (zámerne bez kódu)

- `accounts/models/reviews.py` (`Review.clean`, r. 116 až 161): R96 uvádza, že sa z API nevolá; overené grepom (`full_clean` a `.clean()` mimo testov sa v `backend` nevolajú pre recenzie).
- `accounts/models/offer_watches.py`: `OfferWatch.clean` (r. 168 až 220) sa volá cez `full_clean()` v `accounts/services/offer_watches.py:70`, takže chyba môže prejsť do API, ale frontend ukáže
  text podľa druhu chyby, nie text servera (5F): **D**; `OfferWatchNotification.clean` (r. 290 až 299) len administrácia a interné vytváranie.
- `portfolio/models.py` (`PortfolioItem.clean`, r. 80 až 111; **pozor, `save()` volá `full_clean()` r. 67**, takže výnimku môže vyvolať aj API, ak serializér pustí cudziu ponuku alebo fotku): overiť
  v `portfolio/serializers.py`, či to serializér odmietne skôr; ak áno, ide o poslednú poistku, ktorú používateľ nevidí.
- Odporúčanie: žiadny kód, zapísať dôvod do `VYNECHANE_FUNKCIE` alebo súbory nezaradiť do `SUBORY_OBLASTI_5`.

**Inventár textov časti 5K** (Texty modelov, ktoré sa z API nevolajú):

Spolu 15 textov v 3 súboroch (s kódom 0, bez kódu 15; anglicky 0, bez diakritiky 2, pokazené znaky 0).

| Súbor:riadok | Miesto | Stav | Kód dnes | Text (skrátený) | Testy BE/FE/E2E | Poznámka |
| --- | --- | --- | --- | --- | --- | --- |
| `accounts/models/offer_watches.py:294` | `OfferWatchNotification.clean` | ValidationError | nie | „Sledovanie musí patriť zvolenému používateľovi.“ | 0/0/0 |  |
| `accounts/models/offer_watches.py:298` | `OfferWatchNotification.clean` | ValidationError | nie | „Vlastná karta nemôže vytvoriť notifikáciu sledovania.“ | 0/0/0 |  |
| `accounts/models/reviews.py:122` | `Review.clean` | ValidationError | nie | „Hodnotenie musí byť medzi 0.0 a 5.0.“ | 1/2/0 |  |
| `accounts/models/reviews.py:126` | `Review.clean` | ValidationError | nie | „Hodnotenie musí byť v krokoch 0.5 (napr. 3.5, 4.0).“ | 1/0/0 |  |
| `accounts/models/reviews.py:132` | `Review.clean` | ValidationError | nie | „Plusy musia byť zoznam.“ | 1/1/0 |  |
| `accounts/models/reviews.py:134` | `Review.clean` | ValidationError | nie | „Minusy musia byť zoznam.“ | 1/0/0 |  |
| `accounts/models/reviews.py:138` | `Review.clean` | ValidationError | nie | „Môžeš pridať maximálne 10 plusov.“ | 1/1/0 |  |
| `accounts/models/reviews.py:140` | `Review.clean` | ValidationError | nie | „Môžeš pridať maximálne 10 minusov.“ | 1/1/0 |  |
| `accounts/models/reviews.py:145` | `Review.clean` | ValidationError | nie | „Plus #{…} musí byť text.“ | 1/1/0 |  |
| `accounts/models/reviews.py:147` | `Review.clean` | ValidationError | nie | „Plus #{…} môže mať maximálne 120 znakov.“ | 1/0/0 |  |
| `accounts/models/reviews.py:153` | `Review.clean` | ValidationError | nie | „Mínus #{…} musí byť text.“ | 1/1/0 |  |
| `accounts/models/reviews.py:155` | `Review.clean` | ValidationError | nie | „Mínus #{…} môže mať maximálne 120 znakov.“ | 1/0/0 |  |
| `accounts/models/reviews.py:161` | `Review.clean` | ValidationError | nie | „Text recenzie môže mať maximálne 300 znakov.“ | 1/1/0 |  |
| `portfolio/models.py:93` | `PortfolioItem.clean` | ValidationError | nie | „Suvisiaca ponuka musi patrit vlastnikovi portfolia.“ | 0/0/0 | bez diakritiky |
| `portfolio/models.py:111` | `PortfolioItem.clean` | ValidationError | nie | „Titulna fotka musi patrit k tejto polozke portfolia.“ | 0/0/0 | bez diakritiky |

### 5L. Chyby fotky profilu v `ProfileModule.tsx` (R99 (1) a (2); veľkosť S, čaká na rozhodnutie majiteľa)

`modules/ProfileModule.tsx` má 561 riadkov. Majiteľ 3. 12. 2026 (R99, možnosť A) povolil minimálnu úpravu VÝHRADNE pre záverečné uloženie profilu (hotové nálezom 402). Chyby nahratia a odstránenia fotky
profilu (položky (1) a (2): `avatarErrors?.[0] || data?.message || data?.error`, približne r. 402 až 412 a r. 462 až 469; čísla riadkov neoverené) výnimku **nemajú**. **Otázka majiteľovi, keď príde rad na túto časť
(R93):** povoliť rovnakú minimálnu úpravu aj tu (možnosť A, odporúčané: rovnakí pomocníci ako v oknách profilu, `firstTranslatedFieldMessage` a `error_field_params` pre `image_too_large` a
`image_type_not_allowed`), alebo ostane po slovensky. Backendové kódy fotky avatara už existujú (3. oblasť).

### 5M. Dvojfázové overenie (2FA; čaká na R12)

Texty 2FA v `accounts/auth_serializers.py` ostávajú bez kódu (`VYNECHANE_TEXTY` v teste katalógov), kým majiteľ nerozhodne o R12 (nález 235). Nič sa nemení.

### 5N. Predvolené hlášky DRF (`required`, `blank`, `max_length`, `invalid`, `invalid_choice`, `invalid_image`; veľkosť M)

`serializer_errors_response` (K69) pridáva `error_codes` s kódom z `ErrorDetail.code`; pri chybe bez vlastného kódu je to predvolený kód DRF a frontend ho neprekladá, takže text ostáva v jazyku servera
(napríklad text recenzie nad 300 znakov). Frontend už pozná mapovanie podľa poľa: `lib/apiFieldErrors.ts::specificFieldCode` (r. 55 až 63) mení `invalid` pri `contact_email` na `email_invalid`, `invalid` pri
adresách na `url_invalid` a `max_length` pri adresách na `url_too_long` (audit K74; testy `apiFieldErrors.vseobecneKodyDrf.test.ts` a `ProfileEditModals.vseobecneKodyDrf.test.tsx`). Možnosti:
(A) preložiť predvolené kódy DRF všeobecne (asi 8 kľúčov `apiErrors.drf_*` s všeobecnými vetami); (B) pridávať vlastný kód alebo pole do `specificFieldCode` pri každom poli, kde hrozí. Rozhodne agent
pri probléme (R93); na jazyk viet sa pýtať netreba. Nikto zatiaľ nezmapoval, ktoré polia v 5. oblasti predvolené hlášky skutočne ukážu (neoverené).

## 6. Navrhované poradie dávok po K75 (odhad; číslo dávky a poradie vo fronte určí `zapis.py stav`)

Každá dávka má vlastnú kartu `karty/K<n>_….md`, vlastnú vetvu `K<n>` z čerstvého `main` a jeden commit na časť alebo nález. Počty kódov sú odhad z čítania kódu (pri oprave sa spresnia).

| Dávka | Obsah | Veľkosť | Pred začatím | Kľúče v katalógoch po dávke (odhad) |
| --- | --- | --- | --- | --- |
| K76 | **412** (500 a podobné chyby po slovensky: `server_error`, `getApiErrorMessage`), potom **411** (pokazené znaky obľúbených + stráž), potom **5A** (nahlasovanie; 7 kódov); nález 410, ak majiteľ odpovie na otázku o znakoch | S | nič | 151 → 152 (412) → 159 (5A) |
| K77 | **5B** Nástenka: príspevky, komentáre, úpravy, označenia, zdieľanie (päť frontendových miest) | M | nič | asi 184 |
| K78 | **5E** obľúbené, lajk profilu, vyhľadávanie a načítanie profilu (`foreignProfileHelpers.ts`, `useSearchApi.tsx`) | M | 411 hotový | asi 194 |
| K79 | **5D** správy + vety 429 pre správy | M | **otázka o výnimke z pravidla 500 riadkov (kapitola 7.1)** | asi 209 |
| K80 | **5J** zvyšok (obálka DRF, jeden kód 429, CSRF) + **5G** kontakt + **5H** (`push_preferences_view`) | M | 412 hotový | asi 217 |
| K81 | záverečná: výnimky pre časti D (5C, 5F, 5I, 5K, zvyšok 5E a 5H) s dôvodmi + kontrolný test úplnosti `SUBORY_OBLASTI_5`, preskúmanie 5N; **5L** (R99 (1) a (2)) po odpovedi majiteľa; **5M** po R12; zatvorenie nálezu 385 (zatvorenie sa pýta vždy) | M | otázky 7.2, 7.5 | – |

Poradie vychádza z toho, že 412 je centrálna oprava (anglická hláška pri 500 sa týka všetkých častí), 411 je triviálna a pokazené znaky blokujú opravu 5E, 5A je malá časť s jedným čítačom a bez zmeny
frontendu (dobrá na zopakovanie celého postupu), 5D má otvorenú otázku a 5J, 5G, 5H sú malé a závisia od 412. Ak majiteľ rozhodne inak, platí jeho poradie.

## 7. Otázky pre majiteľa (R93: pýtať sa pri probléme, nie do zásoby)

Nič z tohto sa v K75 nepýtalo. Pri každej časti sa opýta agent, ktorý ju robí, a to **pred opravou** (čo, 2 až 3 možnosti, odporúčanie, súvisiace nálezy); odpoveď sa hneď zapíše (`zapis.py rozhodnutie`).

7.1. **Výnimka z pravidla 500 riadkov pre správy (pred 5D).** Problém: čítač chýb správ `getMessagingErrorMessage` je v `modules/messages/messagingApi.ts` (542 riadkov) a `conversation_views.py` má 504.
   Možnosti: (A) minimálna úprava funkcie (asi 4 riadky), súbor ostane nad 500 – **odporúčané**, rovnako ako R99 pri `ProfileModule.tsx`; (B) presun funkcie do nového súboru a re-export (súbor klesne pod 500);
   (C) správy bez prekladu. Pre `conversation_views.py` len dve miesta (r. 136/139 „Invalid page.“ a r. 227 „sami so sebou“): výnimka na pár riadkov, alebo zostanú bez kódu s dôvodom.
7.2. **Chyby fotky profilu v `ProfileModule.tsx` (5L, R99 (1) a (2)).** Povoliť rovnakú minimálnu úpravu ako pri záverečnom uložení (možnosť A, odporúčané) alebo nechať po slovensky.
7.3. **Nález 410 (e-mail na reset hesla bez `html.escape`) a obmedzenie znakov `first_name` pri registrácii.** Otázka a možnosti sú v poznámke nálezu 410; klásť ju pri oprave 410.
7.4. **Zatvorenie nálezu 385 (K81).** Zatvorenie bez opravy sa pýta vždy: agent predloží zoznam častí D a výnimiek s dôvodmi, majiteľ potvrdí.
7.5. **R12 (2FA, časť 5M).** Čaká na rozhodnutie majiteľa; do rozhodnutia nič nemeniť.
7.6. **Voliteľné, len ak majiteľ chce:** zobraziť v Nástenke dôvod zlyhania nahrania fotky (5C) – je to zmena zobrazenia (R49), mimo nálezu 385.

## 8. Čo som neoveril (nespoliehať sa na to, overiť pri oprave)

- **Všetko v prehliadači:** dosiahnuteľnosť A, B, C, D je odhad z čítania kódu a grepu. Skúška v prehliadači (lokálny backend so SQLite + `next dev` + Playwright Chromium; mobil 390 × 844 s dotykom aj počítač
  1280 × 900; slovenčina aj angličtina) sa pri oprave každej časti urobí podľa R103; recept sa zapíše do karty dávky po prvom úspešnom behu. Nič nebolo overené na skutočnom iPhone.
- **5A:** či tlačidlo „Nahlásiť“ v galérii fotiek existuje aj pri vlastnej ponuke a vlastnej profilovej fotke (prehliadač); či `FeedPostReportModal` má vlastný limit popisu.
- **5B:** limit 10 označených a blokovaný používateľ pri označovaní (kde presne sa chyba zobrazí); ktoré z `reply_*` odpovedí sa v UI skutočne dajú vyvolať; presné názvy starých testov Nástenky, ktoré kontrolujú
  text (stĺpec Testy v tabuľke ukazuje len počty).
- **5D:** či server posiela `error_codes` v obálke `validation_errors.image` pri chybe fotky v správach; či UI ponúka „začať konverzáciu so sebou“; zoznam skupinových chýb a ich reálna dosiahnuteľnosť.
- **5E:** čítače zoznamu lajkujúcich (`offer_likers.py`, `profile_likes.py` pri `…/likes/`); kto volá `dashboard_views/public_profiles.py` mimo `useForeignProfileData.ts`; či sa pri vlastnom profile ukáže tlačidlo
  obľúbených a lajku; `maxLength` vyhľadávacieho poľa vo všetkých vyhľadávacích kartách (grep nič nenašiel, ale komponentov je viac).
- **5G:** či klient pustí e-mail, ktorý server odmietne (rozdiel regulárneho výrazu a `EmailValidator`).
- **5H a 5J:** či používateľ vidí anglické `Too many refresh attempts` (obnovenie tokenu beží na pozadí); či `mobileOnboardingApi.ts` a `desktopOnboardingApi.ts` chyby niekde ukazujú (v `components/dashboard/onboarding`
  som `catch` ani `toast` nenašiel).
- **5K:** či `PortfolioItem.save()` → `full_clean()` môže pri API vyvolať výnimku, ktorú serializér nezachytí.
- **5L:** čísla riadkov `ProfileModule.tsx` pre fotku profilu sú z pamäti, neoverené.
- **5N:** ktoré polia v 5. oblasti skutočne ukážu predvolenú hlášku DRF.
- **Test úplnosti:** sken je jednorazový nástroj; novo pridaný text chyby v backende by ho obišiel. Kontrolný test, ktorý by to stráži, v zozname nie je (návrh do K81).

## 9. Ako po dokončení časti zapísať do zoznamu (postup pre ďalšieho agenta)

Zápisy do zoznamu robí skript `docs/zoznam-nalezov/zapis.py` (nikdy ručne `ZOZNAM.md`, ten generuje `build.py`). Najprv `--na-sucho` (výstup do súboru a čítať návratový kód `$?`: 0 = v poriadku, 1 až 3 = chyba;
pri rúre `| tail` sa kód stratí), potom ostro.

1. **Začiatok dávky:** `python3 docs/zoznam-nalezov/zapis.py stav` (voľné číslo nálezu, fronta, čakajúce rozhodnutia), vetva `K<n>` z čerstvého `main`.
2. **Nový nález zistený pri oprave:** `zapis.py novy --json súbor.json` (kľúče: `skupina` H/P/A, `dopad` V/S/N, `zlozitost` S/M/L, `balik` (musí existovať), `kratko`, `co`, `poznamka`, `zdroj`, voliteľne `rozhodnutie` a
   `fronta` {`davka`, `co`, `preco` začínajúce JASNÉ/NEJASNÉ, `poradie`, `caka`, `po`}); vzor sú záznamy 410, 411 a 412 (`zaznamy_nove_01.py`, `zaznamy_nove_02.py`). Pole `davka` je voľný text (číslo ďalšej dávky určuje
   `zapis_stav.py` podľa súborov `karty/K*.md` a dávok vo fronte).
3. **Otázka a odpoveď majiteľa:** `zapis.py rozhodnutie --json`; nová otázka `{tema, otazka, odporucanie, kedy}` (číslo `R…` pridelí skript), odpoveď na existujúcu `{id: "R104", odpoved, datum}`;
   odpoveď sa zapíše **pred** opravou nálezu, ktorého sa týka (vzor: `zaznamy_rozhodnutia_02.py`, R104 až R107).
4. **Dokončená časť 5. oblasti:** nález 385 sa nezatvára (zatvára sa až v K81, po potvrdení). Namiesto toho: (a) **stav v poznámke 385**: ručná úprava poľa `note` záznamu `n=385` v `zaznamy_nove_01.py`
   (skript to nevie; precedens K64 a doplnky K69 až K73). Doplnok K75 má blok „`STAV 5. OBLASTI` … `KONIEC STAVU 5. OBLASTI`“ s jednou vetou na časť; od K76 **nepridávaj ďalší doplnok**, ale uprav vety
   v tomto bloku (čo je hotové, vetva a commit) a podrobnosti napíš do karty dávky a do denníka zmien. Pole `note` má po K75 18 137 znakov a strop zápisu je 20 000 (kontrola: načítať modul
   `zaznamy_nove_01` a zmerať `len(note)` záznamu 385); ak by si pole musel skrátiť, presuň staršie doplnky K69 až K73 do kariet (tie už plné znenie obsahujú) a nahraď ich odkazom len po súhlase majiteľa; (b) **denník:** `zapis.py zmena --json` ({`datum`, `text`, `kod`?}; najnovší záznam hore); (c) **fronta:** upraviť položku 385 (`zapis.py fronta odstran` a
   `pridaj`, text musí odkazovať na tieto podklady a zostávajúce časti); (d) **karta dávky** `karty/K<n>_….md` s tabuľkou commitov a časťou R103.
5. **Hotový nález (nie časť):** `zapis.py hotove --json` ({`n`, `vetva`, `zlucene`, `text` začínajúci „HOTOVÉ“, `pr`?, `rucny_test`?, `cast_pr`?}); `rucny_test: "caka"`, ak po nasadení treba ručný krok. Po zlúčení vetvy majiteľom: `zapis.py zlucene`; po ručnom teste majiteľa: `zapis.py rucny-test` (nález ostáva
   „čaká na ručný test“, kým sa výsledok nezapíše).
6. **Po zápisoch vždy:** `python3 docs/zoznam-nalezov/build.py` a `python3 docs/zoznam-nalezov/build.py --check`; pri zmene skriptov alebo dát aj
   `<venv>/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=""` (asi 190 s, na pozadí).
7. **Čo patrí do záverečnej správy majiteľovi:** čo je vo vetve (commity), ako je každé tvrdenie overené (prehliadač, skutočný iPhone, test zapojený ako v produkcii, alebo len čítanie kódu), technické rozhodnutia (R93),
   zmenené staré testy, „Dopad na E2E“, nové nálezy a otázky pre majiteľa.
