# K73: oprava po neprešlom ručnom teste K72 (nálezy 401 a 402; nález 403 čaká na rozhodnutie R100)

**Stav: hotové vo vetve K73 (commity kódu `28d1c674` (nález 401) a `d73733fc` (nález 402) a oprava kódu telefónu v teste `383b25c7`; zápis do zoznamu, karta a krok 22 manuálu sú v ďalších commitoch vetvy); čaká na otvorenie PR, zlúčenie a ručný test (krok 22 manuálu `sablony/dymovy_test.md`).** Karta vznikla 3. 12. 2026 vo vetve K73 z `main` `94e94b21` (po PR #356: K72). Nejde o položku fronty, ale o opravnú dávku po ručnom teste: pri `neprešiel` ide oprava ako prvá (`POSTUP.md`, časť 2).

## Východisko

Ručný test K72 (majiteľ, 3. 12. 2026, počítač aj mobil, rozhranie v angličtine): 3 kontroly prešli, 9 neprešlo, 2 nepovinné sa preskočili (chýbal vhodný účet Google). Príčiny:

- **401:** stránka návratu z Google ukázala nadpis a tlačidlo po anglicky, ale text chyby po slovensky (kódy `no_code`, `invalid_state` a neznáma hodnota, počítač aj mobil).
- **402:** telefón „12345“ ukázal pri záverečnom uložení profilu slovenskú hlášku (počítač aj mobil).
- **403:** na mobile okno Meno „uloží“ meno s jedným písmenom bez overenia (čaká na rozhodnutie R100, kód sa nemení).

Majiteľ 3. 12. 2026 správou schválil: „Schvaľujem nálezy A aj B. R99 – možnosť A. Povoľujem minimálnu úpravu súboru výhradne pre záverečné uloženie profilu. Pri teste 4 bola použitá adresa /auth/callback?error=invalid_state. Problém s jedným písmenom v mene na mobile zapíš ako samostatný nález. Rozhodneme o ňom po oprave B.“ (nálezy 401 a 402, odpoveď na R99 a nový nález 403 s otázkou R100).

## Nález 401: chyba Google prihlásenia v jazyku rozhrania

**Príčina.** Okno callbacku sa otvorí v novej karte. `LanguageProvider` tam začína v slovenčine (`LanguageContext.tsx:96`) a uložený jazyk načíta až v neskoršom efekte (riadok 114); efekt potomka (stránky) sa spustí skôr ako efekt rodiča. `app/auth/callback/page.tsx` preto vypočítal text chyby v jednorazovom efekte pri prvom vykreslení, kým bol `t` ešte slovenský, uložil ho do stavu a poslal ho aj otvárajúcemu oknu. Nadpis a tlačidlo sa počítajú pri každom vykreslení, preto sa prepli na angličtinu, hotový text chyby ostal po slovensky. Testy K72 to nezachytili, lebo `jest.setup.js` (riadky 39 až 40) nahrádza `LanguageContext` pevnou slovenčinou, ktorá načítanie jazyka nepozná.

**Oprava.**

1. `app/auth/callback/page.tsx` ukladá do stavu **kód chyby** (`errorCode`: známy kód alebo `null`), nie hotový text; text zostaví pri každom vykreslení z aktuálneho `t`, takže sleduje jazyk (aj jeho neskoršie prepnutie). Jednorazové spracovanie adresy a odoslanie správy ostali.
2. Hlásenie `OAUTH_ERROR` pre otvárajúce okno nesie popri `error` aj `error_code` (známy kód, inak `null`). Pole `error` ostáva pre staršie okná prihlásenia a pre E2E pomocníka.
3. `components/login/useGoogleLogin.ts` zostaví text vo vlastnom jazyku cez novú `googleOAuthPopupErrorText` (`lib/googleOAuthErrors.ts`): `error_code` ako text alebo `null` dá preklad (neznámy kód všeobecný `auth.oauthLoginFailed`); hlásenie bez `error_code` ukáže text z poľa `error` tak, ako prišiel (neprázdny reťazec), inak `auth.googleLoginFailed`. Nová `knownGoogleOAuthErrorCode` prepustí len osem kódov zo zoznamu, takže z adresy sa nič cudzie neposiela ani nevypisuje (rovnako ako v K72).

**Neznáme: `invalid_state`.** Majiteľ pri teste 4 použil `/auth/callback?error=invalid_state` a stránka ukázala všeobecné „OAuth prihlásenie zlyhalo“. Podľa kódu aj podľa testov so skutočným `LanguageProvider` sa pri tomto kóde ukáže konkrétna veta (`apiErrors.invalid_state` je v katalógoch všetkých šiestich jazykov). Príčinu som nenašiel: nič iné v `frontend/src` kód nespracúva (hľadané `invalid_state`), `next.config.js` ani middleware adresu nemenia. Po nasadení K73 sa to overí v kroku 22 manuálu; ak sa všeobecný text ukáže znova, treba presný text a čas.

**Overenie.**

- Nové súbory testov: `page.languageTiming.test.tsx` (72 testov: skutočný `LanguageProvider` a uložený jazyk, šesť jazykov krát osem kódov, neznáma hodnota, adresa bez výsledku, správa pre otvárajúce okno, jednorazové odoslanie aj po zmene jazyka, prepnutie jazyka po zobrazení), `googleOAuthErrors.popup.test.ts` (45) a `useGoogleLogin.errorCode.test.tsx` (13). Dva existujúce súbory dostali očakávané pole `error_code` v správe (`page.test.tsx`, `page.googleErrors.test.tsx`), nič sa nezmäkčilo.
- Pred opravou nový súbor `page.languageTiming.test.tsx` padol v 61 zo 72 testov (slovenský text namiesto jazyka rozhrania); po oprave prešiel.
- Skúšobné zásahy do kódu (v kópii mimo repozitára): **22 zásahov** (10 v `googleOAuthErrors.ts`, 9 v `page.tsx` vrátane návratu pôvodnej chyby a vypnutia jednorazového spracovania, 3 v `useGoogleLogin.ts`), **zachytených 22 z 22** hneď v prvom behu.

## Nález 402: záverečné uloženie profilu v jazyku rozhrania

**Príčina.** Na iPhone okno Meno uloží zadané meno do konceptu (`NameModal.tsx:66`). Na počítači `handleFullNameBlur` odošle meno pri opustení poľa (`useProfileEditFormDesktop.ts:117–159`). Zmeny uložené iba v koncepte, napríklad telefón z okna Kontakt (`ContactModal.tsx:31`), sa odošlú pri záverečnom uložení profilu (`ProfileModule.tsx`, `PATCH /auth/profile/`). Jeho `catch` ukázal prvý text z `validation_errors` tak, ako ho server poslal (po slovensky), a preklad podľa `error_codes` nepoužil. Je to položka (3) rozhodnutia R99.

**Oprava.** Nový súbor `components/dashboard/modules/profile/profileSaveError.ts` s funkciou `profileSaveErrorMessage(error, fallback)`: z odpovede vyberie prvú chybu prvého poľa v poradí zo servera v jazyku rozhrania (pomocníci `firstTranslatedFieldMessage`, `readFieldErrors` a `responseData` z `lib/apiFieldErrors.ts`, aj s parametrami textu); slovenčina ostáva pri texte zo servera. Bez chyby poľa (výpadok siete, chyba servera) ostáva všeobecná hláška `profile.saveFailed`, ako doteraz. V `ProfileModule.tsx` jedno volanie nahradilo štyri riadky v `catch` (563 → 561 riadkov; výnimka z pravidla 500 riadkov: majiteľ 3. 12. 2026, R99 možnosť A, výhradne pre záverečné uloženie profilu).

**Overenie.**

- Nové súbory testov: `profileSaveError.test.ts` (46 testov: slovenčina, päť jazykov krát štyri kódy, poradie polí, preskočenie polí bez chyby, parametre textu, `details` bez `validation_errors`, záložný text pri výpadku a pri chybe bez chyby poľa) a `ProfileModule.saveErrorLanguage.test.tsx` (10: skutočný `LanguageProvider` a uložený jazyk, päť jazykov, slovenčina, poradie polí, výpadok siete, chyba servera, rollback po chybe). Existujúce testy `ProfileModule` sa nemenili.
- Pred opravou 6 z 10 testov v `ProfileModule.saveErrorLanguage.test.tsx` padlo (päť jazykov a poradie polí: slovenský text namiesto prekladu); po oprave prešli.
- Skúšobné zásahy do kódu: **13 zásahov** (6 v `profileSaveError.ts`, 2 v `apiFieldErrors.ts`, 5 v `ProfileModule.tsx` vrátane návratu pôvodnej logiky a vypnutia rollbacku), **zachytených 13 z 13** hneď v prvom behu. Pri kontrole textov kroku 22 som zistil, že server odmietne „12345“ kódom `phone_invalid` (menej ako deväť znakov), nie `phone_invalid_length` (len číslo dlhšie ako 15 znakov), ako som mal v odpovedi servera v teste a v jeho komentári; oprava je len v teste (`383b25c7`, počet testov sa nemení) a skúšobné zásahy som po nej zopakoval: znova 13 z 13.

## Nález 403: meno s jedným písmenom na mobile (zapísaný, kód sa nemení)

Okno Meno v úprave profilu na mobile meno z jedného písmena „uloží“ do konceptu bez overenia; server ho odmietne až pri záverečnom uložení (`name_too_short`). Na počítači sa meno posiela na server hneď pri opustení poľa (`useProfileEditFormDesktop.ts:117-159`) a pri odmietnutí sa vráti pôvodné meno bez hlášky. Majiteľ rozhodne po oprave nálezu 402 (R100: možnosti A kontrola v okne, B odoslanie na server pri uložení okna, C len pri záverečnom uložení; odporúčanie A). Po oprave 402 ukáže záverečné uloženie meno z jedného písmena odmietnuté s hláškou v jazyku rozhrania („The name must be at least 2 characters long“), meno sa neuloží.

## Technické rozhodnutia (R93, samostatnosť)

1. **Kód v hlásení, nie hotový text.** Text chyby zostavuje ten, kto ho zobrazuje, v svojom aktuálnom jazyku: stránka callbacku pri vykreslení, okno prihlásenia z kódu v hlásení. Pole `error` ostáva (staršie okno prihlásenia po nasadení, E2E pomocník).
2. **Staršie hlásenie bez `error_code` sa nemení.** `e2e/helpers/googleLoginAudit.ts` posiela `OAUTH_ERROR` len s textom `Controlled OAuth rejection`; okno prihlásenia ho ukáže tak, ako doteraz (test `useGoogleLogin.errorCode.test.tsx`).
3. **Poradie chýb pri uložení profilu je poradie polí zo servera**, ako pri pôvodnom čítaní (`Object.values`), aj text s kódom sa berie z rovnakého miesta v zozname. Jediný rozdiel: prázdny alebo nepísaný text sa preskočí (pôvodný kód by pri prázdnom prvom texte ukázal všeobecnú hlášku).
4. **Celková chyba `error` (napríklad „Neplatné údaje“) sa pri uložení profilu nepoužíva**, ako doteraz: používateľ dostane buď konkrétnu chybu poľa, alebo všeobecné „Nepodarilo sa uložiť.“.
5. **Rovnaký vzor inde.** Hľadal som, či inde nie je text zostavený a uložený v efekte pri prvom vykreslení: `verify-email/page.tsx` ukladá stav a text skladá pri vykreslení, `delete-account/confirm/page.tsx` skladá text až po kliknutí. Bez ďalšieho výskytu.

## Čo ostáva otvorené

- **R99, položky (1) a (2):** chyby fotky profilu v `ProfileModule.tsx` ostávajú po slovensky (nález 385 ostáva čiastočne otvorený); výnimka z pravidla 500 riadkov sa týkala len záverečného uloženia.
- **403 a R100:** čaká na majiteľa (po oprave 402).
- **400:** okná Web, Instagram, LinkedIn, Facebook, YouTube, Profesia a WhatsApp pri chybe servera nič neukážu (bez zmeny).
- **Len poznámky (bez čísla, `poznamky.md`):** globálny mock jazyka v `jest.setup.js` nezachytí chyby načítania jazyka; ESLint hlási v `page.tsx` pôvodné `no-explicit-any` (funkcia `trace`, na `main` riadok 23, nie z tejto dávky).

## Overenie (celok)

- `tsc` prešiel, ESLint na zmenených súboroch bez nového nálezu (jediný nález `no-explicit-any` v `page.tsx` je pôvodný, z `main`), kontroly prekladov (`check:translation-quality`, `check:missing-translations`) a celý Jest: 805 sád a 13 407 testov prešlo (pred dávkou 800 sád a 13 221 testov; päť nových súborov má spolu 186 testov).
- Backend sa v tejto dávke nemenil, jeho testy sa nespúšťali.
- Skúšobné zásahy spolu: **35 z 35 zachytených** (401: 22, 402: 13).
- V prehliadači som nič neskúšal (okno Google a nasadený frontend nemám); správanie overujú testy so skutočným `LanguageProvider`, ručný test je v kroku 22.

## Dopad na E2E

Žiadny. V `frontend/e2e` som hľadal `Nepodarilo sa uložiť`, `saveFailed`, `validation_errors`, `OAUTH_ERROR`, `oauthLoginFailed` a `Controlled OAuth`: len `e2e/helpers/googleLoginAudit.ts` a `e2e/google-login-completion.spec.ts` posielajú vlastné hlásenie `OAUTH_ERROR` s textom `Controlled OAuth rejection` (bez `error_code`), ktoré okno prihlásenia ukáže nezmenené. Callback v týchto testoch je podstrčená stránka (`context.route`), nie `app/auth/callback/page.tsx`. Špecifikácie netreba meniť.

## Ručne po nasadení (majiteľ; podrobne krok 22 manuálu `sablony/dymovy_test.md`)

1. Telefón „12345“ v angličtine: v okne Kontakt zadaj „12345“, ulož okno a potom ulož celý profil tlačidlom na konci úpravy: toast „Enter a valid phone number“ (nie slovenská veta).
2. Stránka návratu z Google bez Google: `/auth/callback?error=no_code`, `?error=invalid_state` a `?error=nieco_ine` v angličtine ukážu text v angličtine (neznáma hodnota „OAuth login failed“); stránku načítaj nanovo v novej karte, nielen po prepnutí jazyka.
3. Skutočné zrušenie prihlásenia cez Google (nepovinné): chyba je v angličtine aj v okne, aj na prihlasovacej stránke.
4. Meno s jedným písmenom na mobile: okno Meno ho ešte prijme (čaká na R100), ale záverečné uloženie ho odmietne s hláškou „The name must be at least 2 characters long“.
