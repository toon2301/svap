# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=406, vetva='K75', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K75, PR čaká na otvorenie; commit `d5678d44`; čaká na zlúčenie a ručný test). HLÁSENIE: audit K72 a K73 '
              '(agent, K74, 3. 12. 2026): `DeleteAccountSection.tsx` ukázalo pri účte s heslom na KAŽDÚ odpoveď 403 vetu „Nesprávne '
              'heslo. Skúste znova.“ a nechalo okno otvorené. Server posiela 403 s kódom `account_password_wrong` len pri zlom alebo '
              'prázdnom hesle (`backend/accounts/views/account_deletion.py`), no 403 môže prísť aj z iného dôvodu (chýbajúci ochranný '
              'token CSRF po jednom automatickom opakovaní v `lib/api.ts`, zakázaný prístup) a vtedy používateľ dostal zavádzajúcu '
              'hlášku a heslo menil zbytočne. Tvary odpovedí 403 (čítanie kódu, 5. 12. 2026): zlé alebo prázdne heslo nesie '
              '`error_code: account_password_wrong`; chyba CSRF z `EnforceCSRFMiddleware` je čistý text alebo HTML stránka Djanga bez '
              'kódu; iný zakázaný prístup ide cez `custom_exception_handler` s `code: FORBIDDEN` a bez `error_code`. `lib/api.ts` '
              'zopakuje požiadavku raz, len ak text 403 obsahuje „csrf“. PRÍČINA: vetva zlého hesla sa spúšťala podľa stavu odpovede '
              '(`status === 403`), nie podľa dôvodu. OPRAVA: `DeleteAccountSection.tsx`: vetva sa spúšťa podľa '
              '`responseData(err)?.error_code === \'account_password_wrong\'` (`responseData` je z `lib/apiFieldErrors.ts`; import '
              'doplnený, premenná `status` zrušená); pri každom inom zlyhaní (403 bez kódu, 403 s telom ako čistý text, 500, výpadok '
              'siete) ide existujúca všeobecná hláška `deleteAccount.errorToast`. Texty, kľúče prekladov a vzhľad sa nemenili; vetva '
              'účtu bez hesla (OAuth, `requestAccountDeletion`) ostala rovnaká; `lib/api.ts` sa nemenil. Prečo kód, nie text: text sa '
              'prekladá a môže sa zmeniť, kód je stabilný a pripína ho test kódov chýb (nález 385, 4. oblasť). NOVÝ TEST: '
              '`DeleteAccountSection.chybyServera.test.tsx` (17 testov; skutočný `LanguageProvider` a uložený jazyk sk aj en; '
              '`api.post`, `react-hot-toast` a prihlásenie sa mockujú): zlé heslo (hláška v okne, okno ostane otvorené, nič sa '
              'nezmaže), 403 s textom CSRF, 403 bez kódu, 403 s iným kódom, 500, výpadok siete, účet bez hesla (403 aj úspech), '
              'úspešné zmazanie, prázdne heslo, opätovné odoslanie po chybe a skrytie chyby pri písaní. Samostatný test komponentu '
              'predtým neexistoval, takže sa žiadny starý test nemenil. OVERENIE: 8 z 8 zámerných zásahov do kódu (v kópii mimo '
              'repozitára) zachytených; Jest sady `settings` (3 sady, 26 testov), `tsc --noEmit` a ESLint prešli; v prehliadači '
              '(Chromium, mobil 390 × 844 s dotykom aj počítač 1280 × 900, slovensky aj anglicky, lokálny backend so SQLite; 403 z '
              'iného dôvodu podvrhnuté presmerovaním požiadavky v Playwrighte, účet sa nikdy skutočne nezmazal): zlé heslo ukáže v '
              'okne hlášku o hesle, 403 s textom CSRF aj 403 bez kódu ukážu všeobecnú hlášku a v okne nič o hesle; ten istý beh so '
              'starým kódom ukázal pri oboch iných 403 „Nesprávne heslo“ a žiadnu všeobecnú hlášku. Celé testy na konci dávky K75 (5. '
              '12. 2026, finálny stav kódu): backend 3 060 testov prešlo a 24 preskočených; celý Jest 818 sád a 13 706 testov prešlo; '
              '`tsc --noEmit` bez chýb; kontroly prekladov (chýbajúce kľúče, kvalita, použité kľúče) prešli. NEOVERENÉ: skutočný '
              'iPhone; skutočné 403 z CSRF (v prehliadači len podvrhnuté presmerovaním požiadavky; stav, keď sa ochranný token nedá '
              'získať, sa nevyvolal); skutočné zmazanie účtu sa nikdy nespúšťalo (len na jednorazovom účte v lokálnej databáze by sa '
              'smelo). NECHANÉ: hlášky pri 500 a výpadku siete ostávajú existujúce (všeobecná hláška). Súvisí: 385 (4. oblasť; kód '
              '`account_password_wrong` je v katalógu), 407. Dopad na E2E: žiadny (5. 12. 2026: `frontend/e2e/**` bez '
              '`deleteAccount`, „Nesprávne heslo“ ani `account_password_wrong`).'),
    dict(n=407, vetva='K75', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K75, PR čaká na otvorenie; commit `37fd6f40`; čaká na zlúčenie a ručný test). HLÁSENIE: kontrola po sebe '
              '(rovnaký vzor ako 400) pri audite K72 a K73 (agent, K74, 3. 12. 2026): prepínače „Skryť kontakt“ a „Skryť profesiu“ v '
              'mobilnom formulári úpravy profilu (`ProfileEditFields.tsx`) ukladajú hneď po ťuknutí, no pri zlyhaní uloženia (výpadok '
              'siete, chyba servera) zapísali chybu len do konzoly (`console.error`) a používateľ nedostal žiadnu odpoveď, kým '
              'prepínače „Skryť IČO“ a „Skryť kontaktný email“ v tom istom súbore ukázali oznámenie. Komponent sa používa len v '
              'mobilnom formulári (`ProfileEditFormMobile.tsx`); počítačový formulár tieto prepínače na server samostatne neposiela. '
              'PRÍČINA: `catch` oboch prepínačov mal len `console.error`. OPRAVA: `ProfileEditFields.tsx` (393 riadkov): `catch` '
              'oboch prepínačov ukáže oznámenie rovnakým spôsobom ako prepínač IČO: text chyby poľa podľa kódu '
              '(`firstTranslatedFieldMessage` s poľami `phone_visible` a `phone` pri kontakte, `job_title_visible` a `job_title` pri '
              'profesii), inak záložná hláška `profile.phoneSaveFailed` (kontakt; sk „Telefón sa nepodarilo uložiť.“) a '
              '`profile.saveFailed` (profesia; sk „Nepodarilo sa uložiť.“). Nové preklady sa nepridávali (špecifický kľúč pre '
              'profesiu v katalógoch nie je), vzhľad sa nemenil (existujúce oznámenie) a správanie pri úspechu sa nemenilo. `catch '
              '(error)` ostal s typom `unknown`, `any` sa nepoužil. NOVÝ TEST: `ProfileEditFields.skrytKontaktProfesiu.test.tsx` (30 '
              'testov; skutočný `LanguageProvider` sk aj en; `api.patch` a `react-hot-toast` mockované) pre oba prepínače: výpadok '
              'siete (záložná hláška z katalógu), 400 s kódom v poli hodnoty (slovensky text zo servera, anglicky preklad podľa '
              'kódu), chyba poľa prepínača skôr než chyba poľa hodnoty, chyba v inom poli, 500 s textom zo servera, úspech (pošle sa '
              'opačná hodnota, `onUserUpdate` sa zavolá, toast sa nezobrazí), stavový rodič (pri chybe sa prepínač nepohne a po '
              'opakovaní sa uloží a pohne), firemný účet pri kontakte a test bez `onUserUpdate` s odkazom na nález 413. OVERENIE: 20 '
              'z 20 zámerných zásahov do kódu (v kópii mimo repozitára) zachytených; Jest `ProfileEditFields` (3 sady, 44 testov), '
              '`tsc --noEmit` a ESLint bez nových nálezov (v súbore ostáva 5 starých: dve `any` pri prepínačoch IČO a e-mailu a tri '
              'nepoužité identifikátory, rovnaké na `main` `931e5b74`); v prehliadači (Chromium, mobil 390 × 844 s dotykom, slovensky '
              'aj anglicky, lokálny backend so SQLite; `PATCH /api/auth/profile/` podvrhnutý odpoveďou 500 a 400 a prerušeným '
              'spojením) sa vždy ukáže jedno oznámenie s očakávaným textom, pred opravou nič. Celé testy na konci dávky K75 (5. 12. '
              '2026, finálny stav kódu): backend 3 060 testov prešlo a 24 preskočených; celý Jest 818 sád a 13 706 testov prešlo; '
              '`tsc --noEmit` bez chýb; kontroly prekladov (chýbajúce kľúče, kvalita, použité kľúče) prešli. OPRAVA MAPOVANIA '
              '(dôležité pre ďalšieho agenta): pôvodné mapovanie tohto nálezu vychádzalo len z čítania kódu a tvrdilo, že pri ÚSPECHU '
              'sa prepínač pohne a hodnota po obnovení ostane. V prehliadači sa ukázalo opak: po úspešnom uložení sa prepínač NEPOHNE '
              'a ťuknutie na „Uložiť“ potom prepíše hodnotu na serveri starou (súkromie: kontakt sa znova ukáže verejne). Je to '
              'samostatná, vážnejšia chyba, zapísaná ako nález 413 a čaká na rozhodnutie majiteľa (R93). Tento nález 407 sa týka len '
              'ZLYHANIA uloženia (tam tvrdenie „na serveri ostane pôvodná hodnota“ platí). VZŤAH K 413: ak majiteľ pri 413 zvolí '
              'možnosť B (prepínače neukladajú hneď, ale cez „Uložiť“; odporúčanie agenta), prepínače nebudú na server samostatne '
              'písať a oznámenie z tohto commitu sa stane nedosiahnuteľným (rovnako ako `catch` prepínačov IČO a kontaktného emailu): '
              'test s odkazom na 413 sa vtedy upraví alebo odstráni a commit `37fd6f40` je zbytočný. Pri možnosti A ostáva v '
              'platnosti. NEOVERENÉ: skutočný iPhone; produkcia. NECHANÉ: pri 500 ukáže `getApiErrorMessage` slovenský text zo '
              'servera aj v inom jazyku (rovnako ako prepínač IČO): patrí k zvyšku nálezu 385 (centrálne a predvolené hlášky); okná '
              'Facebook, Instagram, YouTube, Profesia a WhatsApp majú rovnaký `console.error`, no v produkcii sa nedosiahne (ukladajú '
              'len koncept alebo sa nevykresľujú; nález 400). Súvisí: 400, 385 (4. oblasť), 406, 413. Dopad na E2E: žiadny (5. 12. '
              '2026: `frontend/e2e/**` bez `phone_visible`, `job_title_visible`, „Skryť kontakt“, „Skryť profesiu“ ani '
              '`profile.saveFailed`; `e2e/support/page-activity-format.ts` len pomenúva `profile-edit-save`).'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
