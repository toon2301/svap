# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=396, vetva='K71', pr='#355', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K71, PR čaká na otvorenie; commit `70c46bd2`; čaká na zlúčenie a ručný test). HLÁSENIE: agent pri mapovaní 3. '
              'oblasti nálezu 385 (K71, 2. 12. 2026). PRÍČINA: spracovanie fotiek ponúk ukladá `rejected_reason` po anglicky a '
              '`ImageWithStatusOverlay.tsx` ho ukázal bez prekladu. OPRAVA: overlay prekladá dôvod cez `translateImageRejection` '
              '(rovnaký spôsob ako fotky v Nástenke), obe anglické vety sú medzi jeho aliasmi (`feedImageRejection.ts`); neznámy text '
              'ukáže všeobecnú hlášku, nikdy surový text. OVERENIE: nové súbory `feedImageRejection.test.ts` (17 testov) a '
              '`ImageWithStatusOverlay.rejection.test.tsx` (6 testov, na pôvodnom kóde padajú 4); zásahy do kódu (surový dôvod, '
              'chýbajúci alias, zámena aliasov) všetky zachytené; tsc prešiel, ESLint nenašiel v upravených súboroch žiadny nový '
              'nález a celý Jest (794 sád a 12 988 testov) prešiel. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #355, 2. 12. 2026 o 19:04 UTC, merge `ff0da502`).'
              ' RUČNÝ TEST MAJITEĽA (2. 12. 2026): prešiel. Podľa správy majiteľa z 2. 12. 2026 (ručné testy K71: 100 % úspešné).'),
    dict(n=397, vetva='K71', pr='#355', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K71, PR čaká na otvorenie; commit `588df2ad`; čaká na zlúčenie a ručný test). HLÁSENIE: agent pri mapovaní 3. '
              'oblasti nálezu 385 (K71, 2. 12. 2026). PRÍČINA: `offerImageUpload.ts` hádzal anglické `Error` a výpadok siete pri '
              '`fetch` nezachytával, `getOfferImageUploadErrorMessage` ukázala ich `message`. OPRAVA: nový '
              '`lib/offerImageUploadError.ts` (označenie `offerImageTransportError`), tri miesta v `offerImageUpload.ts` hádžu '
              'označenú chybu a `fetch` je v `try`; toast ukáže `skills.imageUploadFailed`. OVERENIE: nové súbory '
              '`offerImageUpload.apiErrors.test.ts` (15 testov) a `offerSaveErrors.apiErrors.test.ts` (15 testov, z toho 5 o chybách '
              'mimo servera); zásahy do kódu (označenie, výpadok siete, stav úložiska, návrat k pôvodnej hláške) všetky zachytené; '
              'tsc prešiel, ESLint nenašiel v upravených súboroch žiadny nový nález a celý Jest (794 sád a 12 988 testov) prešiel. '
              'Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #355, 2. 12. 2026 o 19:04 UTC, merge `ff0da502`).'
              ' RUČNÝ TEST MAJITEĽA (2. 12. 2026): prešiel. Podľa správy majiteľa z 2. 12. 2026 (ručné testy K71: 100 % úspešné).'),
    dict(n=398, vetva='K71', pr='#355', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K71, PR čaká na otvorenie; commit `ceecbd5d`; čaká na zlúčenie a ručný test). HLÁSENIE: agent pri mapovaní 3. '
              'oblasti nálezu 385 (K71, 2. 12. 2026). PRÍČINA: `extractApiErrorMessage` v `usePortfolioImageUploadQueue.ts` vrátila '
              'každé telo odpovede, ktoré je text (XML úložiska, HTML brány). OPRAVA: telo, ktoré nie je JSON, sa neukáže; ide '
              '`portfolio.photoUploadFailed`. OVERENIE: nový súbor `usePortfolioImageUploadQueue.uploadErrors.test.tsx` (7 testov, na '
              'pôvodnom kóde padajú 2); zásah do kódu (návrat riadku s textom) zachytený; tsc prešiel, ESLint nenašiel v upravených '
              'súboroch žiadny nový nález a celý Jest (794 sád a 12 988 testov) prešiel. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #355, 2. 12. 2026 o 19:04 UTC, merge `ff0da502`).'
              ' RUČNÝ TEST MAJITEĽA (2. 12. 2026): prešiel. Podľa správy majiteľa z 2. 12. 2026 (ručné testy K71: 100 % úspešné).'),
    dict(n=395, vetva='K72', pr='#356', zlucene=True, rucny_test='neprešiel',
         text='HOTOVÉ (K72, PR čaká na otvorenie; commity `be5b446e` (backend), `7eeb3c2f` (frontend) a `39fca86b` (doplnené testy); '
              'čaká na zlúčenie a ručný test). HLÁSENIE: agent pri príprave K71 (2. 12. 2026), zapísané na žiadosť majiteľa. '
              'ROZHODNUTIE: R97 (2. 12. 2026: možnosť B, aj backendová časť Google prihlásenia, pokiaľ mapovanie neodhalí väčšie '
              'riziko). PRÍČINA: `app/auth/callback/page.tsx` pripájal k textu rozhrania surovú hodnotu parametra `error` z adresy '
              '(napríklad „OAuth prihlásenie zlyhalo: token_exchange_failed“) a posielal ju aj otvárajúcemu oknu správou '
              '`OAUTH_ERROR`; tri chyby štartu v `google_oauth_simple.py` vracali JSON, ktorý okno ukázalo ako surovú stránku. '
              'OPRAVA: (1) frontend: nový `lib/googleOAuthErrors.ts` (zoznam ôsmich kódov; `googleOAuthErrorMessage` preloží kód na '
              '`apiErrors.<kód>` v jazyku rozhrania, neznáma alebo chýbajúca hodnota ukáže všeobecný text `auth.oauthLoginFailed`, '
              'takže cez upravený odkaz sa do okna nedostane cudzí text); stránka callbacku ukáže a pošle otvárajúcemu oknu hotový '
              'preklad; 8 nových kľúčov `apiErrors` v šiestich jazykoch (slovenské znenia bez interných názvov a bez slova OAuth, '
              'R98); (2) backend: tri chyby štartu (nenastavené Client ID, zlyhanie podpísanej cookie so stavom, neočakávaná výnimka) '
              'presmerujú okno na `<callback>?error=<kód>`; cieľ overuje nová `_login_error_callback` rovnakou funkciou ako štart, '
              'takže cudzia adresa sa nepoužije; (3) pri mapovaní sa našiel a v tej istej vetve opravil nález 399. Mapovanie '
              'neodhalilo väčšie riziko (cieľ presmerovania overuje tá istá funkcia ako pri štarte), otázka majiteľovi sa preto '
              'nekládla. OVERENIE: nové súbory `test_google_oauth_error_redirects.py` (15 testov), `googleOAuthErrors.test.ts` (59), '
              '`page.googleErrors.test.tsx` (36); rozšírený `test_api_error_codes_catalogs.py` (backend číta `?error=<kód>` a porovná '
              'ich so zoznamom kódov vo frontende); upravené dve očakávania v `page.test.tsx` (neznáma hodnota ukáže všeobecný text); '
              'skúšobné zásahy do kódu: 10 na backende a 14 vo frontende, všetky zachytené (jeden na backende a päť vo frontende až '
              'po doplnení testov alebo po zopakovaní v čistej kópii, podrobnosti v karte); tsc, ESLint (žiadny nový nález), kontroly '
              'prekladov, celý backend (2 942 testov) a celý Jest (800 sád a 13 221 testov) prešli. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #356, 3. 12. 2026 o 07:38 UTC, merge `94e94b21`).'
              ' RUČNÝ TEST MAJITEĽA (3. 12. 2026): neprešiel. Ručný test majiteľa 3. 12. 2026 (počítač aj mobil, rozhranie v angličtine): prešli 3 kontroly, neprešlo 9, 2 nepovinné sa preskočili (chýbal vhodný účet Google). Príčiny: nález 401 (stránka návratu z Google: kódy no_code, invalid_state a neznámy kód, PC aj mobil), nález 402 (telefón „12345“ pri záverečnom uložení profilu, PC aj mobil) a nález 403 (meno s jedným písmenom na mobile; čaká na rozhodnutie R100). Oprava ide ako opravná dávka K73.'),
    dict(n=399, vetva='K72', pr='#356', zlucene=True, rucny_test='neprešiel',
         text='HOTOVÉ (K72, PR čaká na otvorenie; commity `be5b446e` a `39fca86b`; čaká na zlúčenie a ručný test). HLÁSENIE: agent '
              'pri oprave nálezu 395 (K72, 3. 12. 2026). PRÍČINA: `google_oauth_simple.py:184` presmeroval zrušené prihlásenie '
              '(`no_code`) na pevnú adresu `http://localhost:3000/auth/callback/`. OPRAVA: okno sa vráti na callback, s ktorým sa '
              'prihlásenie začalo (zo `state` v cache, inak predvolený z nastavení), overený rovnakou funkciou ako pri štarte, a '
              'cookie so stavom sa pri tejto chybe zmaže; frontend kód `no_code` preloží do jazyka rozhrania (nález 395). OVERENIE: '
              'šesť testov triedy `ZrusenePrihlasenieKodTests` v `test_google_oauth_error_redirects.py` (callback zo štartu, bez '
              '`state`, neznámy `state`, cudzia adresa v cache, zmazanie cookie, ostatné chyby sa nezmenili); zámerné pokazenia kódu '
              '(návrat pevnej adresy, ignorovanie callbacku zo štartu, nezmazanie cookie) sú zachytené; celý backend (2 942 testov) '
              'prešiel. V prehliadači s účtom Google neskúšané. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #356, 3. 12. 2026 o 07:38 UTC, merge `94e94b21`).'
              ' RUČNÝ TEST MAJITEĽA (3. 12. 2026): neprešiel. Ručný test majiteľa 3. 12. 2026 (počítač aj mobil, rozhranie v angličtine): prešli 3 kontroly, neprešlo 9, 2 nepovinné sa preskočili (chýbal vhodný účet Google). Príčiny: nález 401 (stránka návratu z Google: kódy no_code, invalid_state a neznámy kód, PC aj mobil), nález 402 (telefón „12345“ pri záverečnom uložení profilu, PC aj mobil) a nález 403 (meno s jedným písmenom na mobile; čaká na rozhodnutie R100). Oprava ide ako opravná dávka K73.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
