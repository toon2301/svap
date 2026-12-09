# K81: chyby profilovej fotky a predvolené kódy DRF pri fotkách v jazyku rozhrania, kontrola úplnosti kódov chýb a výnimky s dôvodmi: časti 5L a 5N a záver nálezu 385

**Vetva:** `K81` z `main` `a9d95305` (po PR #364). **Agent:** Claude. **Zadanie:** majiteľ 9. 12. 2026 schválil návrh K81 (rozhodnutie R114): rozsah A (všetko v jednej dávke), `ProfileModule.tsx` dodržať limit 500 riadkov bez výnimky,
2FA ponechať ako výnimku s odkazom na nález 235 (R12 teraz neriešiť) a nepoužívané súbory zapísať ako samostatný nález PO s nízkym dopadom a neopravovať. Ďalej: všetky výnimky dôkladne odôvodniť a nevytvárať ich len kvôli
uzavretiu nálezu 385, nálezy 416 až 419 neriešiť, už vykonané mapovanie zbytočne neopakovať a nález 385 zatvoriť až po úspešných kontrolách, ručných testoch a výslovnom súhlase majiteľa. PR otvára a zlučuje majiteľ.

**Stav k 9. 12. 2026:** časť 5L (chyby profilovej fotky v jazyku rozhrania) a časť 5N pri fotkách (predvolené kódy DRF `invalid_image`, `empty` a `invalid_extension` pri profilovej fotke aj pri fotke v správe) sú hotové. Kontrolný test
úplnosti kódov chýb pre celý produkčný backend je v novom súbore a všetkých 110 miest bez kódu je zapísaných ako výnimky s dôvodom a dôkazmi (2FA ako rozhodnutie majiteľa). Nové nálezy 420 (nepoužívané súbory frontendu) a 421
(dlhý názov súboru profilovej fotky) sa len zapísali. **Nález 385 ostáva otvorený:** pred zatvorením treba ručný test kroku 30, posúdenie zvyšku časti 5N (predvolené kódy DRF mimo fotiek, časť 5, bod 1) a výslovný súhlas
majiteľa. Vetva čaká na zlúčenie a ručný test; `zapis.py zlucene` a `rucny-test` pre ňu nefungujú, lebo K81 neuzatvára žiadny nález (časť 8).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časť 2, ako sa v prostredí pracuje (dopĺňa karty K75 až K80); časť 3, čo sa pri fotkách zmenilo a čo používateľ vidí; časť 4, ako funguje kontrola
úplnosti a aké výnimky obsahuje; časť 5, kam sa 385 posunul a čo K81 zistil pre ďalšie kroky; časť 6 je kontrola po sebe (R103); časť 7 dopad na E2E; časť 8 čo sa robí ručne po nasadení a čo robí ďalší agent.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | zápis po K80 | zlúčenie PR #364 (K80), ručný test kroku 29 prešiel bez ďalších nových nálezov (podľa majiteľa), štart K81 | pokyn majiteľa | zoznam | `3e081fb6` | hotovo |
| 0 | zápis schválenia | rozhodnutie R114 (A, áno, ponechať výnimku, zapísať nález), nález 420 (nepoužívané súbory), plán K81 v poznámke 385, fronte a hlavičke stavu | pokyn majiteľa (R114) | zoznam | `27c19446` | hotovo |
| 1 | 5N (server) | `accounts/api_errors.py` (166 → 218 r.): `DRF_IMAGE_ERROR_CODES` (3 kódy), `IMAGE_INVALID_CONTENT_TEXT`, `_app_image_error` a `map_drf_image_errors(errors, fields)`; `accounts/views/profile.py` (239 → 243 r.) a `messaging/api/message_image_errors.py` (49 → 55 r.) ju volajú pre pole `avatar`, resp. `image`; nový `tests/test_api_error_codes_image_defaults.py` (23 testov, 519 r.), úprava dvoch starších testov (profil, fotky v správach) | schválený rozsah K81, R114 | poznámka 385 | `0fbb4089`; `5f6dff36` (test n-tice chýb) | hotovo |
| 2 | 5L (frontend) | nový `profile/profilePhotoError.ts` (22 r.): `profilePhotoErrorMessage`; `ProfileModule.tsx` (500 → 481 r.) ho volá pri nahratí aj pri odstránení fotky; testy `profilePhotoError.test.ts` a `ProfileModule.fotkaChybyKody.test.tsx` (spolu 59 testov) | schválený rozsah K81, R114 | poznámka 385 | `cda9b6fc`; `8b56c7a7` (dva testy po mutáciách) | hotovo |
| 3 | kontrola úplnosti | nový `accounts/test/test_api_error_codes_uplnost.py` (15 testov, 529 r.) a `accounts/test/vynimky_chybovych_kodov.py` (447 r.: 30 súborov, 59 funkcií, 110 miest, 28 dôvodov s dôkazmi); jeden komentár v `test_api_error_codes_catalogs.py` ukazuje na nový test | schválený rozsah K81, R114 | poznámka 385 | `99f5f22f` | hotovo |
| – | zápis a karta | nález 421, blok „STAV 5. OBLASTI“ poznámky 385, fronta, hlavička stavu, denník zmien a táto karta | | zoznam | commit „Zoznam: …“ | hotovo |
| 4 | manuál | `sablony/dymovy_test.md`: nový podmienený krok 30 „Len po dávke K81“ | | krok 30 | commit „Manuál: …“ (posledný vo vetve) | hotovo |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit (server a frontend sú osobitne); prvý riadok najviac 72 znakov, po slovensky (`K81: …` pre kód, `Zoznam: …` pre zápisy, `Manuál: …` pre
manuál); manuálny krok je POSLEDNÝ commit dávky; agent len `git push -u origin K81` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho` (globálny prepínač pred podpríkazom), potom ostro,
výstup presmerovať do súboru a čítať návratový kód (pri rúre `| tail` sa kód stratí), nakoniec `build.py` a `build.py --check`.

**Rozhodnutia majiteľa, o ktoré sa dávka opiera:** R96 a R98 (postup pre všetky oblasti nálezu 385: `error_code` popri texte, preklad cez katalógy `apiErrors`, texty bez názvov polí), R99 (výnimka pre `ProfileModule.tsx` len pre záverečné uloženie profilu; pre chyby fotky ju K81 nepotrebuje, R114 bod 2), R111 až R113
(ostatné dávky oblasti 5) a R114 (rozsah K81 a štyri odpovede, vyššie). Vzhľad sa podľa R49 nemenil: nový je len text chyby, žiadne `data-testid`, štítky ani rozloženie.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) **Predvolené kódy sa premenia na kódy, ktoré fotky už majú.** `invalid_image` (súbor nie je obrázok alebo je poškodený) a `empty` (prázdny súbor) idú ako `image_invalid_content`, `invalid_extension` (prípona, ktorú nepozná Pillow, alebo súbor
bez prípony) ako `image_type_not_allowed` s hodnotou `allowed`. Vety sú tie isté, aké posiela `validate_image_file`, takže nepribudol ani jeden kľúč v katalógoch (215 kľúčov `apiErrors` ako po K80) ani preklad; test porovnáva vety s
katalógom slovenčiny a so zoznamom prípon z nastavení;
(b) **Pole sa vyberá podľa názvu** (`avatar` pri profile, `image` pri správach), nie podľa kódu: DRF posiela kód `empty` aj pri iných poliach (napríklad „Tento zoznam nemôže byť prázdny“), kde by premena nedávala zmysel. Funkcia
nemení vstup (vráti nový slovník), pri vstupe, ktorý nie je slovník, ho vráti nezmenený a spracuje aj n-ticu chýb poľa (test po mutácii M9);
(c) **Server posiela pre profil aj po zmene ten istý tvar obálky** (`error`, `error_code: invalid_data`, `validation_errors.avatar`, `error_codes.avatar`, `error_field_params.avatar`): zmenil sa len kód a text jednej chyby poľa. Pri správach ostáva
tvar z K80 (`error` s `error_code` a `error_params`, bez `validation_errors.image`);
(d) **Čítač chyby profilovej fotky** (`profilePhotoErrorMessage`) vyberie v tomto poradí: osobitný kód prázdneho tela požiadavky `empty_avatar_upload` (iOS a WebKit pošlú občas prázdne telo; veta rozhrania `profile.photoUploadEmpty`, len pri nahratí), potom
preloženú chybu poľa `avatar` (`firstTranslatedFieldMessage`), potom text servera (`getServerErrorText`) a nakoniec záložný text akcie (`profile.photoUploadError`, resp. `profile.photoRemovedError`). Poradie kryjú testy (dva z nich pribudli po
mutáciách);
(e) **`ProfileModule.tsx` ostal pod limitom bez výnimky:** súbor mal pred dávkou presne 500 riadkov a po úprave má 481 (dve vložené podmienky s tromi alternatívami nahradilo jedno volanie); nový kód je v novom súbore (22 r.);
(f) **Výnimky sa píšu do jedného zoznamu** (`vynimky_chybovych_kodov.py`) s presným počtom miest pre funkciu, dôvodom (aspoň 100 znakov) a dôkazmi, ktoré test overuje pri každom behu (pozri časť 4). Výnimka bez dôkazu je dovolená len pri rozhodnutí
majiteľa (2FA, R114, bod 3). Žiadna výnimka nevznikla len preto, aby sa dalo zatvoriť 385: každý dôvod hovorí, prečo používateľ text nikdy neuvidí, a dá sa to znova overiť v kóde frontendu;
(g) **Čo K81 nemení:** nálezy 416 až 419 (pokyn majiteľa), nové nálezy 420 a 421 (len zápis), `max_length` pri dlhom názve súboru profilovej fotky (nález 421: pre ten kód nie je existujúci text a nové texty R114 nepovoľuje), ostatné predvolené kódy DRF mimo fotiek
(časť 5, bod 1), katalógy a vzhľad.

## 2. Ako sa pracuje v prostredí

Platí časť 2 kariet `K75_opravy_po_rucnom_teste_K74.md` až `K80_obalka_kontakt_fotky_5J_5G_5H.md` (recept na backend, Jest, `black`, zámerné zásahy v kópii a skúšku v prehliadači vrátane pascí). Doplnky z K81:

- **Celé behy:** backend `cd backend && <venv>/bin/python -m pytest -o addopts= -p no:cacheprovider -q` (asi 177 až 184 s), frontend `npx jest --coverage=false` (asi 160 až 170 s), `npx tsc --noEmit`, `npx eslint <zmenené súbory>`,
  `npm run check:missing-translations`, `npm run check:translation-quality`, `npm run check:used-translation-keys`; testy zoznamu `<venv>/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=` (asi 220 s, na pozadí).
  `black` a `ruff` sú v `/root/.local/bin`; staré zmenené súbory `accounts/api_errors.py` a `test_api_error_codes_catalogs.py` majú rozdiel podľa `black --diff` aj na základe vetvy (10 a 63 riadkov), K81 ho nezväčšil.
- **Zámerné zásahy** bežia priamo v pracovnom strome so zálohou (nie v kópii): skripty mimo repozitára zálohujú súbory, zásah použijú len vtedy, ak sa pôvodný text nachádza PRÁVE RAZ (inak ho odmietnu), po každom behu súbor vrátia a na konci porovnajú
  kontrolný súčet (výpis `subory_ako_pred_behom: true`). Počas behu sa nič neupravuje ani necommituje; harness pri tom hlási „súbor bol zmenený“, čo je len skript. K81 mal **22 zásahov v serverovej časti fotiek** (mapovanie, výber polí,
  obe volania, kódy v správach), **29 v teste úplnosti** (13 nových alebo zmenených miest v produkčnom kóde, 8 pokazení registra a 4 pokazenia detektora, ktoré test musí zachytiť, a 4 kontroly, ktoré test nesmie zlomiť) a **18 vo frontende** (čítač
  `profilePhotoError.ts` a obsluhy nahratia a odstránenia v `ProfileModule.tsx`).
- **Skúška v prehliadači** (proti lokálnemu skutočnému backendu: Django na SQLite s `CELERY_TASK_ALWAYS_EAGER=1`, `next dev` s `BACKEND_ORIGIN=http://127.0.0.1:8000`; skripty a nastavenia sú mimo repozitára): 8 scenárov (profil: zlý obsah, prípona, prázdny
  súbor a platná fotka s výpadkom siete pri odstránení; správa: zlý obsah, prípona, prázdny súbor a platná fotka) × 2 jazyky (sk, en) × 2 profily (počítač, mobilný profil Chromia, nie skutočný iPhone) = 32 kontrol. Skript vypisuje len áno/nie, stavy, počty a
  časy; texty porovnáva vnútri skriptu (očakávaný text sa počíta z katalógu a zo skutočného kódu odpovede).
- **Pasce skriptu kontroly (nie chyby aplikácie; opravené v skripte):** (1) čítač odpovedí musí zvýšiť počítadlo až PO prečítaní tela odpovede, inak scenár počíta očakávaný text z ešte neprečítaných kódov (falošné „kód NIE“); (2) adresa odoslania správy je
  `/auth/messaging/conversations/<id>/messages/send/`, nie `/messages/` (405); (3) po výpadku siete ostane na obrazovke staré oznámenie, preto sa pred ďalším krokom počká, kým zmizne; (4) `next dev` znova vytvoril nesledovaný `frontend/AGENTS.md`, pred commitom
  sa maže; (5) pri negatívnej kontrole proti starému kódu sa vracajú štyri súbory zo zálohy a súčet sa porovná (`kontrola_stary.sh`).
- **Pasca pri dôkazoch výnimiek:** test ich hľadá len v produkčnom kóde (`frontend/src` bez `__tests__`, testov, `node_modules` a `.next`; backend bez testov a migrácií), inak by dôkaz mohol splniť samotný test alebo jeho fixtúra.

## 3. Fotky: čo sa zmenilo a čo používateľ vidí

| Čo používateľ urobí | Kód servera po K81 | Čo sa ukáže (slovensky) | Čo sa ukázalo pred K81 |
| --- | --- | --- | --- |
| Vyberie súbor, ktorý nie je obrázok (premenovaný text, dokument) alebo je poškodený | `image_invalid_content` | „Súbor nie je platný obrázok (neznámy alebo poškodený formát).“ | slovenská veta od Djanga a DRF v každom jazyku |
| Vyberie prázdny súbor (0 bajtov; v Chromiu na počítači aj v mobilnom profile prišiel ako prázdny súbor v poli `avatar`, resp. `image`) | `image_invalid_content` | rovnaká veta | slovenská veta od Djanga a DRF v každom jazyku |
| Vyberie obrázok s príponou, ktorú Pillow nepozná, alebo súbor bez prípony | `image_type_not_allowed` s `allowed` | „Neplatný typ súboru. Povolené sú: …“ (zoznam prípon z nastavení servera) | slovenská veta od Djanga a DRF v každom jazyku |
| Telefón pošle prázdne telo požiadavky (iOS a WebKit; profil) | `code: empty_avatar_upload` (bez zmeny) | „Fotka sa nedostala na server. Skúste ju nahrať znova.“ (`profile.photoUploadEmpty`) | bez zmeny |
| Odstránenie fotky pri výpadku siete (profil) | bez odpovede servera | „Nepodarilo sa odstrániť fotku. Skúste znova.“ (`profile.photoRemovedError`) | bez zmeny |

V angličtine ide o vety z katalógu `apiErrors` („The file is not a valid image (unknown or corrupted format).“, „Invalid file type. Allowed types: …“) a z `profile` („The photo did not reach the server. Please try uploading it again.“, „Failed to remove photo.
Please try again.“). Fotka v správe používa rovnaké kódy a vety ako profil; chýbajúci text aj fotka v jednej správe ostáva výnimkou (časť 4). Kódy a vety iných dôvodov (veľkosť, moderácia) sa nemenili.

**Dosah (overené vyhľadaním v kóde):** predvolené chyby DRF pri fotke vznikajú len tam, kde serializér používa DRF `ImageField`: pole `avatar` (model `User.avatar` v `UserProfileSerializer`) a dve polia `image` v serializéroch správ (`SendMessageSerializer`,
`StartDirectMessageSerializer`). Ostatné fotky (ponuky, portfólio, Nástenka) DRF `ImageField` v serializéri nepoužívajú (vyhľadanie `ImageField` v produkčnom backende mimo modelov a testov), takže ich K81 neriešil. Na frontende je jediné miesto s textom chyby pri
nahratí profilovej fotky `ProfileModule.tsx` (`handlePhotoUpload`; volá ho aj mobilná a desktopová úprava profilu cez `onPhotoUpload`): `ProfileEditFormMobile.tsx` má len zálohu s chybou do konzoly a `ProfileEditForm.tsx` je nepoužívaný súbor (nález 420).

**Čo K81 zámerne nemení:** kód `max_length` pri názve súboru dlhšom ako 100 znakov (len profilová fotka, pole `avatar` preberá limit z modelu; pole `image` správ limit nemá). Pre ten kód nie je existujúca veta a R114 nepovoľuje nové texty, preto je to nález 421
s možnosťami A (názov neobmedzovať; odporúčané), B (pridať preložený text) a C (nič nemeniť); rozhodne majiteľ pri oprave (R93). Pripnuté testy sú `test_dlhy_nazov_suboru_ma_stale_predvoleny_kod_max_length` a `test_dlhy_nazov_suboru_sa_v_sprave_prijme`.

## 4. Výnimky s dôvodmi (kontrola úplnosti)

**Ako test funguje.** `test_api_error_codes_uplnost.py` prečíta stromom `ast` celý produkčný backend (balíky `accounts`, `messaging`, `portfolio` a `swaply` bez testov, migrácií a príkazov správy; 297 súborov; nič sa nespúšťa) a nájde každé miesto, ktoré
posiela text chyby bez kódu: `ValidationError("text")` bez `code=`, výnimky DRF a Djanga s textom (`NotFound`, `PermissionDenied`, `Http404` a ďalšie), `Response` alebo `JsonResponse` so slovníkom s kľúčom `error` (alebo `message` či `detail` pri chybovom
stave 4xx a 5xx) bez `error_code` alebo staršieho `code`, `HttpResponseForbidden` a príbuzné odpovede s textom a `rate_limit(message=…)` bez `error_code`. Každé miesto musí byť vo `vynimky_chybovych_kodov.py` s presným počtom a dôvodom; nové miesto bez zápisu,
zmenený počet aj zaniknutá výnimka sú chyba testu. Dôvod má aspoň 100 znakov a dôkazy (`Dokaz(cesta, fragment, ma_byt)`): pevné vety rozhrania, ktoré používateľ vidí namiesto textu servera, alebo adresy, ktoré frontend nevolá; test ich overuje pri každom behu, takže
výnimka prestane platiť (test padne), keď frontend začne text čítať. **Čo test nevidí:** odpovede zložené z premennej (`Response(payload)`), texty z iných zdrojov a úspešné odpovede s `message` (nie sú chyby; frontend text úspechu nečíta, overené vyhľadaním).
Číslo 136 z návrhu K81 bolo predbežné (sken počítal aj 24 úspešných odpovedí s textom, ktoré nie sú chyby); záväzný je počet 110 z testu, ktorý sa overuje pri každom behu (297 skenovaných súborov).

**Starší kľúč `code` sa počíta ako kód** (zámerne): odpovede z dávok K71, K75, K76, K77 a K79 majú popri texte starší `code` (nie `error_code`) a ten čítajú konkrétne súbory frontendu (`offerSaveErrors.ts`, `portfolioApiErrors.ts`, `messagingApi.ts`, `types.ts`,
`useConversationComposerController.ts`, `DraftConversationDetail.tsx`, `offerWatchApi.ts`, `useSkillSaveHandler.ts`, `DashboardModals.tsx`, `reportErrors.ts`; zistené vyhľadaním reťazcov kódov, preklad každého z nich K81 znova neoveroval). Ak by niekto
pridal odpoveď len s textom, test ju nahlási.

**110 miest v 30 súboroch (59 funkcií) podľa dôvodu:**

| Miest | Skupina (súbor: funkcie) | Prečo ho používateľ nevidí (stručne; úplný dôvod a dôkazy sú v registri) |
| --- | --- | --- |
| 4 | 2FA (`auth_serializers.py`: `UserLoginSerializer.validate`, `verify_login_totp`) | **Rozhodnutie majiteľa (R114, bod 3):** 2FA je rozpracované, o jeho podobe nerozhodol majiteľ (R12, nález 235); bez dôkazu, kým sa R12 nerieši |
| 1 | nahlásenie chyby (`bug_report_serializers.py`) | formulár kontroluje povinné polia sám a zo `validation_errors` číta len NÁZVY polí |
| 1 | kontakt, CAPTCHA (`contact_serializers.py`) | `contactErrors.ts` číta len polia `email` a `message` a `error`; chybu `captcha_token` stránka neukáže |
| 13 | modely recenzií a upozornení na sledovanie (`reviews.py`: 11, `offer_watches.py`: 2) | `Model.clean()` z API nikto nevolá (len administrácia) |
| 2 | `PortfolioItem.clean()` (`portfolio/models.py`) | posledná poistka po `full_clean()` v `save()`; serializér obmedzuje súvisiace ponuky a obálku nastavuje len `image_views.py` |
| 13 + 2 | polia ponúk (`offer_serializers.py`) a sledovania (`offer_watch_serializers.py`) | `offerSaveErrors.ts` ukáže všeobecnú vetu `offer_validation_failed` a `offerWatchApi.ts` číta len `code` a názvy polí |
| 14 | nahrávanie fotiek na Nástenku (`feed_uploads.py`) | `feedImageUpload.ts` zbiera zlyhania a rozhranie ukáže len NÁZVY súborov (`failure.error` sa nikde nečíta) |
| 5 | úvodné obrazovky (`onboarding_serializers.py`) | stav ukladá aplikácia na pozadí, pri chybe ho vráti späť a zapíše do konzoly |
| 1 + 7 | voľby a odbery push (`push_serializers.py`, `push.py`) | `pushBrowser.ts` a `usePushMessagesPreference.ts` ukážu pevné vety rozhrania; veta o prázdnej zmene volieb je len vo `validation_errors` |
| 4 | prihlásenie 401 (`auth.py`: `me_view`, `onboarding.py`) | `AuthContext` rozhoduje podľa stavu odpovede, nie podľa textu |
| 4 | `ping_view` (`auth.py`) | frontend ho nevolá |
| 1 + 1 | `dashboard_profile_view` PUT a PATCH; zoznam lajkujúcich ponuky (`offer_likers.py`) | frontend volá len GET počtu lajkov; adresu zoznamu nevolá |
| 3 | lajk ponuky (`offer_likes.py`) | všetky štyri miesta použitia ukážu pevnú vetu `reviews.likeUpdateFailed` |
| 7 | koncepty profilu (`profile.py`: `save_draft_view` a ďalšie dve) | frontend `/auth/draft/` nevolá |
| 2 | obnova prihlásenia (`token_refresh_cookie.py`) | pri stave 429 `lib/api.ts` len nastaví čakanie a nič neukáže |
| 2 | blokovanie (`user_blocks.py`) | `useBlockUserAction` rozhoduje podľa stavu HTTP a ukáže vety rozhrania |
| 2 | stránkovanie zoznamu konverzácií (`conversation_views.py`) | neexistujúca strana je `NotFound`, ktorú zabalí obálka `request_failed`; text výnimky sa neukáže |
| 3 | príjemcovia zdieľania a preposlania (3 súbory správ) | tlačidlo je bez výberu vypnuté a ukáže `messages.forwardRecipientsRequired` |
| 2 + 2 + 2 | prítomnosť v konverzácii, názov skupiny, správa bez textu aj fotky (`serializers.py`, `presence_views.py`) | rozhranie to kontroluje samo (pevné vety, vypnuté tlačidlo) alebo chybu ignoruje (prítomnosť) |
| 1 + 2 | portfólio: telo požiadavky (`serializers.py`) a poradie (`views.py`) | rozhranie posiela vždy objekt; zlyhanie poradia ukáže `portfolio.orderSaveFailed` |
| 1 | CSRF (`swaply/middleware.py`) | text je signál pre opakovanie požiadavky (`shouldRetryWithFreshCsrf`), používateľ ho nevidí (nález 412) |
| 8 | `PasswordValidator` a `SecurityValidator` (`validators.py`) | nikto ich nevolá (heslá kontroluje Django cez `AUTH_PASSWORD_VALIDATORS`) |

(Zoskupenie riadkov je pre čitateľnosť; v registri je 28 dôvodov a súčet je 110.) Posúdenie 16 miest, ktoré zostali z návrhu K81 (11 vo vetách správ a 5 na starých koncových bodoch), skončilo bez nového kódu a bez nového prekladu: u všetkých rozhranie
text nikdy neukáže (príjemcovia, názov skupiny, správa bez obsahu, prítomnosť, stránkovanie, lajk ponuky, zoznam lajkujúcich a profil na dashboarde). Pri každom je dôkaz v registri.

## 5. Nález 385 po K81 a čo K81 zistil pre ďalšie kroky

Stav častí 5. oblasti (plné znenie v `karty/K75_podklady_oblast5.md` a v poznámke nálezu 385): **5A K76; 5B K77; 5C výnimka (K81); 5D K79 a K80, vety správ posúdené v K81; 5E K78; 5F výnimka (K81); 5G K80; 5H `push_preferences_view` K80, zvyšok výnimka (K81); 5I výnimka
(K81); 5J K76 a K80, 401, obnova prihlásenia a CSRF ako výnimky (K81); 5K výnimka (K81); 5L K81; 5M výnimka (K81, 2FA: nález 235, R12 sa neriešia); 5N fotky K81, zvyšok neposúdený.**

1. **Zvyšok 5N (predvolené kódy DRF mimo fotiek) nie je posúdený.** Rozsah R114 bol len tri kódy fotiek. Záznam z K75 hovorí, že nikto nezmapoval, ktoré polia ukážu predvolené kódy DRF (`required`, `blank`, `null`, `invalid`, `invalid_choice`,
   `max_length`), a K81 to po poliach nedoplnil. Zdokumentované alebo zistené čítaním kódu: profil (audit K74: e-mail a adresy majú vlastné kódy cez `specificFieldCode`), kontakt (K80: stránka také požiadavky nepošle) a portfólio (`portfolioApiErrors.ts` už mapuje
   `required`, `blank` a `max_length` pri názve, kategórii a popise). **Neoverené:** ostatné polia formulárov, ktoré čítajú chyby polí (registrácia, prihlásenie, uloženie profilu), a či existuje ďalší formulár, ktorý ich číta; úplný zoznam formulárov K81
   nevytvoril (pri posudzovaní viet správ som zistil len to, že rozhranie `validation_errors` pri správach číta iba pole `image`). **Odporúčanie pre K82 (pred zatvorením 385):** krátky sken serializérov, ktorých chyby polí rozhranie číta (predvolené chyby, ktoré UI
   vie vyvolať), a pri nájdení rozhodnúť podľa možností z podkladov (A všeobecné `apiErrors.drf_*`, B vlastný kód pri poli, C výnimka s dôvodom). Podľa R93 sa to pýta majiteľa až pri nájdenom probléme.
2. **Nález 420 (nepoužívané súbory frontendu s nepreloženými textami):** `useDashboardSearch.ts`, `ProfileEditForm.tsx` a hooky `useApi`; nikto ich nepoužíva (`ProfileEditForm.tsx` len testy). Navrhuje sa zmazať ich spolu s nálezom 239, len po súhlase majiteľa; nie je vo fronte.
3. **Nález 421 (dlhý názov súboru profilovej fotky):** časť 3; zistené skúškou predvolených kódov, nie z údajov používateľov.
4. **Nálezy 416 až 419 sa v K81 nemenili** (pokyn majiteľa). Stav: 416 (trvalá veta po zlyhaní otvorenia konverzácie, vzhľad R49) a 418 (únik adresy a textu formulára do Sentry) čakajú na zaradenie majiteľom; 417 ide pred 419 (R113; `DraftConversationDetail.tsx` má 527 riadkov,
   výnimku z pravidla 500 riadkov pýta agent pri oprave); 419 po 417. Poradie je vo fronte.
5. **Oprava údajov z K79 a K80 sa nemenila:** všeobecné 404 pri zmiznutej skupine alebo pozvánke má od K80 kód `request_failed` a preklad (karta K80, časť 4, bod 1). K81 to znova nemeral.
6. **Preklady:** K81 nepridal žiadny kľúč ani preklad; 90 prekladov z K79 a 30 z K80 čaká na rodených hovorcov (nález 176).
7. **Čakajúce otázky pre majiteľa** (kladú sa pri probléme, R93): zaradenie nálezov 416 a 418, výnimka z pravidla 500 riadkov pri oprave nálezu 417, možnosť A, B alebo C pri nálezoch 421 a (neskôr) 420, začiatok počítania pri oprave nálezu 419 a zatvorenie nálezu 385.

## 6. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

| Kontrola | Výsledok | Ako je overené |
| --- | --- | --- |
| Cesta používateľa pred kódom | zlá fotka sa nahrá z profilu aj zo správy a ukáže vetu v jazyku rozhrania; platná fotka a odstránenie s výpadkom siete sa nezmenili | skúška v prehliadači, 32 z 32 kontrol (nižšie) |
| Test so skutočným jazykom | testy používajú skutočné katalógy `sk` a `en`, nie vlastné texty | `profilePhotoError.test.ts` a `ProfileModule.fotkaChybyKody.test.tsx` (spolu 59 testov), `test_api_error_codes_image_defaults.py` (23 testov: aj porovnanie viet s katalógom vo všetkých šiestich jazykoch) |
| Vlastná skúška v prehliadači | 32 z 32 kontrol prešlo (počítač a mobilný profil Chromia × sk a en × 8 scenárov); **negatívna kontrola:** rovnaký skript proti starým súborom (`origin/main`) zlyhal v 12 z 12 chybových scenárov na počítači (ukázal slovenský text zo servera) a súbory sa po nej vrátili s rovnakým súčtom | skript mimo repozitára, výpis len áno/nie a počty; zachytené snímky obrazovky som prezrel |
| Zámerné zásahy: server, fotky | 22 zásahov, **22 zabitých** (21 hneď, jeden, M9 „n-tica chýb sa nepremení“, prežil a zabil ho nový test `5f6dff36`) | `mutacie_obrazky.py`; súbory po behu rovnaké (súčet) |
| Zámerné zásahy: test úplnosti | 29 zásahov: 25 zabitých, 4 kontroly (zásah, ktorý test nesmie zlomiť) prešli podľa očakávania | skript mimo repozitára; súbory po behu rovnaké |
| Zámerné zásahy: frontend | 18 zásahov: 16 zabitých hneď, dva prežili (poradie kódu prázdneho tela a voľba `emptyUpload` pri nahratí); po pridaní dvoch testov (`8b56c7a7`) 18 z 18 | skript mimo repozitára |
| Celý backend | **3307 testov prešlo**, 24 preskočených, 177 s | `pytest` na finálnom kóde (`5f6dff36`) |
| Celý frontend | **846 súborov a 14 869 testov prešlo**, 161 s; `tsc --noEmit` bez chyby; ESLint nad štyrmi zmenenými súbormi bez chyby; kontroly prekladov (chýbajúce kľúče, kvalita, použité kľúče: 1502) bez chyby | `jest`, `tsc`, `eslint`, `npm run check:*` |
| `ruff` a `black` | `ruff` bez chyby nad všetkými zmenenými súbormi; `black` len pri dvoch starých súboroch s rovnakým rozdielom ako na základe vetvy | `ruff check`, `black --check --line-length 88`, porovnanie rozdielu so základom |
| Vlastný diff ako cudzí | každá nová a zmenená funkcia má docstring; žiadne osobné údaje, tokeny ani texty odpovedí v kóde a výpisoch; `ProfileModule.tsx` 481 r. (pod 500), nové testové súbory 519, 529 a 214 až 275 r. (nové súbory vetvy; testy nad 500 r. sa smú meniť len málo) | prečítaný `git diff` oproti základu |
| Manuál proti kódu | všetkých 41 citovaných viet a názvov v kroku 30 je v katalógoch `sk` a `en` (mimo katalógov sú len názvy súborov a pojmy systému: Windows a nástroje prehliadača); cesty (menu „Profil“, ikona fotoaparátu, „Zmeniť fotku“, priloženie obrázka) sú porovnané s `PhotoUpload.tsx`, `ProfileAvatarActionsModal.tsx` a `pickImageFile.ts`; server posiela predvolené vety po slovensky (`LANGUAGE_CODE = "sk"`), takže „dosiaľ slovenský text“ platí | porovnanie s `frontend/messages/sk.json` a `en.json` a čítanie kódu |
| Nie je overené | **skutočný iPhone** (mobilný profil Chromia ho nenahrádza; manuál krok 30); prázdny súbor v Safari a vo Firefoxe (skúška bežala v Chromiu; krok 30 to hovorí); preklady do cs, pl, de a hu (K81 nepridal nové, ale kódy fotiek v nich už sú: nález 176); zvyšok 5N (časť 5, bod 1); produkčné prostredie (skúška bola lokálna) | – |

## 7. Dopad na E2E

Žiadny. V `frontend/e2e` (163 súborov) som hľadal texty a kódy chýb fotky (`photoUploadError`, `photoRemovedError`, `photoUploadEmpty`, `image_invalid_content`, `image_type_not_allowed`, anglické vety DRF o neplatnom obrázku, prázdnom súbore a prípone, slovenské
a anglické vety chyby nahratia) a výber súboru (`setInputFiles`): bez zásahu. E2E testy sa nemenia (Codex).

## 8. Ručne po nasadení (majiteľ) a čo robí ďalší agent

**Majiteľ:** po zlúčení a nasadení otestuje **krok 30** manuálu `sablony/dymovy_test.md` (počítač v slovenčine aj angličtine; iPhone len bod o bežnej fotke a o fotke s výpadkom siete) a pošle agentovi výsledok („prešlo“, alebo „neprešlo: krok, čo sa stalo“).
Zlý súbor sa dá vytvoriť na počítači (premenovaný textový súbor a prázdny súbor s príponou `.jpg`); skúška s príponou `.svg` a s dlhým názvom súboru sa ručne nerobí (vysvetlenie je v kroku 30).

**Ďalší agent (K82):**
1. Zapíše zlúčenie PR a ručný test kroku 30 cez `zapis.py zmena` a úpravou bloku „STAV 5. OBLASTI“ v poznámke nálezu 385 (poznámka má pred zápisom 19 649 znakov, strop je 20 000; nepridávať doplnok, len nahradiť vety medzi `STAV 5. OBLASTI` a
   `KONIEC STAVU 5. OBLASTI`). `zapis.py zlucene` a `rucny-test` K81 nepoužije: neuzatvára žiadny nález.
2. Posúdi zvyšok 5N (časť 5, bod 1) a výsledok napíše majiteľovi.
3. **Nález 385 zatvorí len s výslovným súhlasom majiteľa** po úspešných kontrolách a ručných testoch (R114). Zatvorenie sa pýta vždy (R93).
4. Potom pokračuje podľa fronty a podľa pokynu majiteľa (416 a 418 čakajú na zaradenie; 417 pred 419).

Dopad na E2E: žiadny (časť 7). Čakajúce otázky pre majiteľa: časť 5, bod 7.
