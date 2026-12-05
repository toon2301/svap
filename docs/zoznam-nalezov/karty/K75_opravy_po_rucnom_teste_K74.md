# K75: opravy po ručnom teste K74 (408, 409, 405, 406, 407) a mapovanie 5. oblasti nálezu 385

**Vetva:** `K75` z `main` `931e5b74` (po PR #358). **Agent:** Claude. **Zadanie:** majiteľ 4. a 5. 12. 2026: R104 (možnosť B), R105, R106 (možnosť A) a R107 (variant 1: nálezy 408, 409, 405, 406 a 407
a mapovanie 5. oblasti nálezu 385 bez zmeny kódu; kód 5. oblasti ide od K76 po menších častiach). Majiteľ 5. 12. 2026 doplnil: mapovanie sa musí zapísať do zoznamu tak podrobne, aby agent pri ďalšom kroku
opravy všetkému úplne rozumel (kontext konverzácie sa už dvakrát stratil, preto je všetko podstatné napísané v zozname a v kartách).

**Stav k 5. 12. 2026 (po opravách):** opravy nálezov 408, 409, 405, 406 a 407 sú hotové a zapísané v zozname ako `hotove` (`rucny_test: caka`; PR otvára majiteľ). Každý hotový záznam má
samostatný text (hlásenie, rozhodnutie majiteľa, príčina, oprava, nové a zmenené testy, overenie, neoverené veci, technické rozhodnutia agenta podľa R93, nahlásené veci, dopad na E2E): 408, 409 a 405 sú v
`zaznamy_hotove_02.py`, 406 a 407 v `zaznamy_hotove_03.py`. Pôvodné mapovanie (plán, pasce) po zápise `hotove` ostalo len v histórii gitu, preto je všetko podstatné v hotovom zázname. Mapovanie 5. oblasti nálezu
385 je zapísané (bez zmeny kódu): rozpis častí 5A až 5N je v `karty/K75_podklady_oblast5.md`, nové nálezy 410, 411 a 412 sú v `zaznamy_nove_01.py` a `zaznamy_nove_02.py`. Pri oprave 407 sa ukázal **nový nález 413**
(prepínače skrytia v mobilnom formulári po úspechu nič neukážu a „Uložiť“ ich hodnotu prepíše starou; `zaznamy_nove_02.py`; čaká na rozhodnutie majiteľa A/B, kód sa nemení). Čaká: otvorenie PR (majiteľ),
nasadenie, ručný test (krok 24 manuálu) a rozhodnutie k 413.

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robí a v akom poradí; časť 2, ako sa v prostredí pracuje; časť 3, čo je spoločné pre viac nálezov; časť 4 odkazuje na mapovanie 5. oblasti; časť 5 je
kontrola po sebe (R103); časť 6 dopad na E2E; časť 7 čo sa robí ručne po nasadení.

## 1. Obsah dávky a poradie commitov

| Poradie | Nález | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | mapovanie | karta K75, podklady 5. oblasti, sken, nálezy 410 až 412, doplnok k 385, plány opráv 405 až 409, fronta, denník | R107 | tieto karty a poznámky nálezov | `3664ad96`, `0025df5a`, `eaa9e039` | hotovo |
| 1 | 408 (server) | nový `backend/swaply/name_validation.py` (priezvisko od 1 znaku, meno od 2), tenký obal v `validators.py` (po zmene 481 r.), `swaply/name_validation.py` do `SUBORY_OBLASTI_4` | R105 | hotový záznam 408 | `e5ad9c7c` | hotovo |
| 2 | 408 (frontend) | `fullNameCheck.ts` kontroluje len meno (všetko okrem posledného slova); komentáre; staré a nové testy | R105 | hotový záznam 408 | `fcd90286` | hotovo |
| 3 | 409 | znaky v mene a priezvisku: všetky písmená Unicode, medzera, pomlčka, apostrof, bodka, NFC | R106 A | hotový záznam 409 | `e17c294e` | hotovo |
| 4 | 405 | `providers.tsx`: `pointerEvents: 'none'` pre oznámenie na mobile (jeden riadok kódu a komentár) | R104 B | hotový záznam 405 | `da7d44ed` | hotovo |
| 5 | 406 | `DeleteAccountSection.tsx`: zlé heslo pri zmazaní účtu sa pozná podľa kódu `account_password_wrong`, nie podľa stavu 403 | technické (R93) | hotový záznam 406 | `d5678d44` | hotovo |
| 6 | 407 | `ProfileEditFields.tsx`: prepínače skrytia kontaktu a profesie ukážu chybu ako prepínač IČO | technické (R93) | hotový záznam 407 | `37fd6f40` | hotovo |
| – | zápis | `zapis.py hotove` pre 408, 409, 405, 406 a 407; nový nález 413; denník zmien; poznámka o odkaze na profil v `poznamky.md` | | zoznam | `704abbcb` | hotovo |
| – | fixtúra | nový test poľa mena (408) prebral zo starých testov meno, ktoré vyzerá ako skutočné: nahradené neutrálnym | | | `6b203f63` | hotovo |
| – | karta | táto karta: stav, recept prostredia, kontrola po sebe, dopad na E2E | | | commit „Karta K75: …“ | hotovo |
| 7 | manuál | `sablony/dymovy_test.md`: nový podmienený krok 24 „Len po dávke K75“ (vrátane názvu firmy) | | krok 24 | posledný commit vetvy (`git log -1 --format=%h -- docs/zoznam-nalezov/sablony/dymovy_test.md`) | musí ostať posledný |

Prípravné commity vetvy pred týmito opravami: `6a9c2651` (štart K75, zlúčenie K74, ručný test, nálezy 408 a 409), `1c837891` (karta K74), `33d9a323` (manuál: krok 23, priezvisko z jedného písmena sa už
neskúša) a `46cdff1f` (poznámky o `validators.py` na hranici 500 riadkov).

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jeden nález = jeden commit; prvý riadok najviac 72 znakov, po slovensky; pätičky `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` a
`Claude-Session: https://claude.ai/code/session_01AqxMeGZ1JoZmBSvbjq5DCX`; manuálny krok je POSLEDNÝ commit dávky; agent len `git push -u origin K75` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv
`zapis.py --na-sucho`, potom ostro, výstup presmerovať do súboru a čítať návratový kód (0 až 3; pri rúre `| tail` sa kód stratí), nakoniec `build.py` a `build.py --check`. Každý nález po oprave: `zapis.py hotove` s
`rucny_test: "caka"`.

**Rozhodnutia majiteľa, o ktoré sa dávka opiera** (celé znenie v zozname, časť 6): R104 (oznámenie na mobile nezachytáva ťuknutia), R105 (priezvisko od 1 znaku na mobile aj počítači, meno „A“ ostáva odmietnuté,
názov firmy od 2 znakov), R106 (meno a priezvisko: všetky písmená Unicode, medzera, pomlčka, apostrof a bodka; číslice ostanú povolené), R107 (obsah dávky: variant 1).

## 2. Ako sa pracuje v prostredí

Kontajner je dočasný; `node_modules` a virtuálne prostredie sa môžu stratiť. Obnova (zaznamenané 5. 12. 2026, po prestavbe kontajnera):

- Frontend: `cd frontend && npm ci`. Jest: `npx jest <cesta> --coverage=false` (celý beh: `npx jest --coverage=false`); `npx tsc --noEmit`; `npx eslint <súbory>` (celé: `npm run lint`); kontroly prekladov:
  `npm run check:missing-translations`, `npm run check:translation-quality`, `npm run check:used-translation-keys`.
- Jest: `jest.setup.js` globálne nahrádza `LanguageContext` (skúšobný prekladač), takže test so skutočným jazykom musí použiť `jest.unmock('@/contexts/LanguageContext')`, obaliť komponent `LanguageProvider`
  a pred vykreslením nastaviť `localStorage.setItem('appLocale', 'en')` (alebo iný jazyk). Test, ktorý to nerobí, neoverí skutočný preklad.
- Backend: `uv venv --python 3.11 <cesta>/venv-be` a potom `uv pip install --python <cesta>/venv-be/bin/python -r backend/requirements.txt -r backend/requirements-dev.txt -r backend/requirements-test.txt`. Beh:
  `cd backend && <cesta>/venv-be/bin/python -m pytest -o addopts="" -p no:cacheprovider <cesta k testu>` (`-o addopts=""` vypne povinné pokrytie z `pytest.ini`). `testpaths` v `pytest.ini`:
  `accounts/test swaply/test tests portfolio/test`; testy správ sú v `backend/tests/` (nie v `messaging/`).
- Zoznam nálezov: `<cesta>/venv-be/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=""` trvá asi 190 s, preto sa spúšťa na pozadí (`run_in_background`) a čaká sa na dokončenie;
  `python3 docs/zoznam-nalezov/build.py` a `python3 docs/zoznam-nalezov/build.py --check`.
- Zámerné pokazenia kódu (skúšobné zásahy) sa robia v kópii MIMO repozitára (`/tmp/...`), nie v strome; po každom zásahu musí príslušný test zlyhať. Počty a výsledky sa zapisujú do časti 5 tejto karty.
- Skúška v prehliadači (R103 bod 3), postup z K75, ktorý fungoval: Chromium je v `/opt/pw-browsers/chromium` (`require('playwright')` funguje bez inštalácie; ak nie, `export NODE_PATH=$(npm root -g)`).
  (a) Backend (SQLite mimo repozitára): premenné `PYTHON_DOTENV_DISABLED=1`, `DEBUG=True`, `SECRET_KEY` (ľubovoľná lokálna hodnota), `ALLOWED_HOSTS=localhost,127.0.0.1`,
  `DATABASE_URL=sqlite:////<cesta>/db.sqlite3`, `CAPTCHA_ENABLED=False`, `RATE_LIMITING_ENABLED=False`, `RATE_LIMIT_DISABLED=True`, `SAFESEARCH_ENABLED=False`,
  `EMAIL_BACKEND=django.core.mail.backends.locmem.EmailBackend`, `CORS_ALLOWED_ORIGINS` a `CSRF_TRUSTED_ORIGINS` na `http://localhost:3000,http://127.0.0.1:3000`; potom `cd backend && python manage.py migrate` a
  `python manage.py runserver 127.0.0.1:8000 --noreload`.
  (b) Frontend: `cd frontend && BACKEND_ORIGIN=http://127.0.0.1:8000 npx next dev` (port 3000; `/api` sa presmeruje na backend).
  (c) Účet: osobný, overený účet (`is_verified=True`) sa vytvorí cez `manage.py shell` (`User.objects.create_user(...)`); firemný má `user_type` firmy (`UserType.COMPANY`). Heslo si agent zvolí lokálne a nezapisuje ho
  do repozitára, kariet ani výpisov.
  (d) Skript: `chromium.launch()`; kontext pre mobil `viewport 390 × 844, hasTouch, isMobile`, pre počítač `1280 × 900`; jazyk cez `context.addInitScript` (`localStorage.appLocale` = `sk` alebo `en`); prihlásenie cez
  `context.request.post('/api/auth/login/', ...)` (cookie je spoločná so stránkou); chyby servera sa podvrhujú cez `page.route` (500, 400 s kódmi chýb, 403, prerušené spojenie). Výpis smie obsahovať len áno/nie, stavy,
  počty a časy (AGENTS.md: nič z textov stránky ani odpovedí servera); text hlášky sa porovná v skripte so súborom `frontend/messages/<jazyk>.json` a vypíše sa len zhoda.
  Mobilné zobrazenie v Chromiu (390 × 844 s dotykom) nenahrádza skutočný iPhone, a vždy sa to píše do správy. Skripty a výpisy z K75 boli v scratchpade relácie, ktorý sa po skončení stratí: čo sa videlo, je v časti
  OVERENIE hotových záznamov.
- Všetky súbory v `docs/zoznam-nalezov/` sa zapisujú cez `zapis.py`; ručná úprava dátového súboru len tam, kde to skript nevie (precedens K64 a doplnky k 385 v K69 až K73), vždy s `build.py` a `build.py --check`.

## 3. Spoločné pasce (viac nálezov naraz)

1. **408 a 409 sa dotýkajú toho istého nového súboru** `backend/swaply/name_validation.py` (408 ho vytvára, 409 mení kontrolu znakov): poradie commitov je pevné. Server a frontend nálezu 408 musia ísť spolu
   (vetva sa nasadzuje celá, ale commit servera sám o sebe rozdiel mobil/počítač ešte neodstráni).
2. **Veľkosť súborov:** `backend/swaply/validators.py` mal 499 riadkov (po K75 má 481): smie sa len zmenšovať (nová logika ide do nového súboru). `ProfileModule.tsx` (561 r.), `ProfileOffersMobileSection.tsx` (941 r.) a podobné
   súbory nad 500 riadkov sa v K75 nemenia.
3. **Testy:** nové testy do nových súborov so slovenskými názvami; staré testy len minimálne (zoznam starých testov na úpravu je v poznámke každého nálezu). Žiaden test sa nezmäkčuje (žiadne zvyšovanie timeoutov
   ani tolerancií, žiadne `skip`).
4. **Katalógy chybových kódov:** nový súbor backendu s kódmi chýb sa pridáva do `SUBORY_OBLASTI_n` v `backend/accounts/test/test_api_error_codes_catalogs.py` (v K75 `swaply/name_validation.py` do
   `SUBORY_OBLASTI_4`); frontendové testy `contexts/__tests__/apiErrorsCatalogs.auth.test.ts:71` a `apiErrorsCatalogs.photos.test.ts:47` majú pevný počet kľúčov (151, aj v texte `it(…)`): pri pridaní kľúča sa
   upravia v tom istom commite (v K75 sa kľúče nepridávajú).
5. **Oznámenie (toast) na mobile:** `react-hot-toast` 2.6.0 skladá štýl ako `{...toastOptions.style, ...toastOptions[typ].style, ...toast.style}` (po kľúčoch), preto stačí jeden riadok v základnom `style` v
   `providers.tsx`; kontajner má `pointer-events: none` a panel `auto`, inline štýl prebíja triedu. Mobil je šírka okna pod 1024 px.
6. **Skutočný jazyk v testoch** (pozri časť 2): globálny mock `LanguageContext` v `jest.setup.js`.
7. **Zápisy do zoznamu:** `ZOZNAM.md` sa nikdy neupravuje ručne (generuje ho `build.py`).
8. **Znaky Unicode pri zápise súborov cez nástroje:** `\uXXXX` s jedným spätným lomítkom sa v parametri nástroja môže zmeniť na skutočný znak (kombinujúce znamienko potom splynie s písmenom a test nič nekontroluje).
   V testoch s rozloženou diakritikou a podobnými znakmi použi `String.fromCharCode(...)` (TypeScript) alebo `chr(...)` či zápis v súbore cez vlastný skript a po zápise skontroluj zdrojový súbor
   (`cat`/`grep`), že je v ňom escape-sekvencia, nie hotový znak.
9. **`hotove` odstráni otvorený záznam** (zo zdrojov, fronty aj vĺn) a zapíše nový záznam s celým `text`: text hotového nálezu musí byť samostatný (príčina, oprava, testy, overenie, pasce). Limit textového
   poľa je 20 000 znakov; pri zaplnení `zaznamy_hotove_02.py` skript sám založí `zaznamy_hotove_03.py`.
10. **Odkaz na profil (`slug`) a meno:** `slug` sa pri každej zmene zobrazovaného mena vygeneruje znova (`User.save` → `ensure_slug(force_update=True)`) a nezná prepis písmen: `ł`, `ß`, `ø` a `đ` vypadnú (z
    „Łukasz“ je `ukasz`) a písma bez latinky dajú `user` (poznámka v `poznamky.md`).

## 4. Mapovanie 5. oblasti nálezu 385 (bez zmeny kódu)

Plné znenie je v samostatnom dokumente **`karty/K75_podklady_oblast5.md`** (sken `karty/K75_sken_oblast5.py`). Čo z neho vyplýva (pre rýchlu orientáciu, nie náhrada):

- Sken backendu našiel 296 miest s textom chyby, z toho **179 mimo 1. až 4. oblasti** (146 bez kódu, 33 s kódom); rozdelené do častí **5A až 5N**.
- Pri každej časti som dohľadal aj frontendové čítače (kde používateľ text uvidí). **Veľa textov používateľ nikdy neuvidí** (5C, 5F, 5I, 5K, takmer celé 5H, lajk ponuky a mŕtve vetvy v 5E): tie sa nepreklápajú na kódy,
  zapíšu sa ako výnimky s dôvodom. Reálna práca: **5A** nahlasovanie, **5B** Nástenka, **5D** správy, **5E** obľúbené, lajky, vyhľadávanie, **5G** kontakt, **5J** centrálne hlášky (vrátane 9 viet 429, 4 z nich bez diakritiky pri správach).
- Nové nálezy: **410** (e-mail na reset hesla bez `html.escape`), **411** (pokazené kódovanie piatich textov obľúbených), **412** (anglická hláška pri 500, 502 a 504 vo frontende).
- Navrhované poradie: **K76** = 412 + 411 + 5A (151 → 159 kľúčov), K77 = 5B, K78 = 5E, K79 = 5D (po otázke o výnimke z pravidla 500 riadkov), K80 = 5J + 5G + 5H, K81 = výnimky, 5L, 5M, zatvorenie 385 (po súhlase majiteľa).
- Otvorené otázky pre majiteľa (kladú sa pri probléme, R93): výnimka z pravidla 500 riadkov pre správy (`messagingApi.ts` 542 r., `conversation_views.py` 504 r.); chyby fotky profilu (5L, R99 (1) a (2)); R12 (2FA).
- Zapísané v zozname: nálezy 411 a 412 (nové), plány opráv 405 až 409 v ich poznámkach (po oprave ich nahradili hotové záznamy), doplnok k 385 (stav 5. oblasti a odkaz na podklady), položka 385 vo fronte a záznam v denníku zmien.

## 5. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

Pri každom bode je uvedené, ako je overené: **prehliadač** (Chromium; mobil 390 × 844 s dotykom alebo počítač 1280 × 900; nie skutočný iPhone), **skutočný iPhone** (len ručný test majiteľa), **test so zapojením
ako v produkcii** (Jest alebo pytest) alebo **len čítanie kódu**. Čo nie je overené, je tak aj nazvané. Mobilné zobrazenie v Chromiu nenahrádza skutočný iPhone.

1. **Cesta používateľa pred kódom.** *408:* mobil (okno Meno) aj počítač (pole mena) volajú tú istú funkciu `isFullNameTooShort`, server `validate_person_name`; dosiahnuteľné (prehliadač proti lokálnemu skutočnému
   backendu: „Jana B“ na mobile aj počítači; test so skutočným `LanguageProvider`). *409:* znaky kontroluje len server pri `PATCH /api/auth/profile/`; dosiahnuteľné (prehliadač, test API). *405:* oznámenie
   vykresľuje jediný `Toaster` v `providers.tsx`, takže platí pre všetky okná (prehliadač: ťuknutie pod oznámením pred a po oprave; test s vykresleným `Providers` a skutočným `react-hot-toast`). *406:*
   `DeleteAccountSection` je v Nastaveniach → Účet (`AccountSettingsModule.tsx`, počítač aj mobil); dosiahnuteľné (prehliadač s podvrhnutými odpoveďami; skutočné zmazanie účtu sa nikdy nespustilo). *407:* prepínače
   sú v `ProfileEditFields.tsx` v mobilnom formulári; dosiahnuteľné (prehliadač: podvrhnutá chyba 500, 400 a prerušené spojenie). Pri 407 sa pôvodné mapovanie (len čítanie kódu) mýlilo: tvrdilo, že sa po úspechu
   prepínač pohne; prehliadač ukázal, že sa nepohne (`onUserUpdate` je v mobile `undefined`), z toho nález 413. Oprava mapovania je v hotovom zázname 407.
2. **Testy so skutočným jazykom.** Nové testy, ktoré ukazujú text (`NameModal`, `FullNameField`, `DeleteAccountSection`, `ProfileEditFields.skrytKontaktProfesiu`), bežia s `jest.unmock('@/contexts/LanguageContext')`,
   `LanguageProvider` a uloženým `appLocale` (slovensky aj anglicky) a texty čítajú z `messages/sk.json` a `messages/en.json`. Test 405 (štýl panela oznámenia) a testy `fullNameCheck` (pravidlo dĺžky) text neukazujú.
   Texty hlášok sa nezmenili; kódy a texty servera kontrolujú `test_name_validation*.py` a API testy. Označenie: test so zapojením ako v produkcii.
3. **Vlastná kontrola v Chromiu** (prehliadač, nie iPhone): 405, 406, 407 a 409 pred opravou (chyba sa ukázala) aj po oprave (zmizla), 408 po oprave (chybu pred opravou ukázal ručný test K74); mobil aj počítač, slovensky
   aj anglicky; 406 a 407 s podvrhnutými odpoveďami (`page.route`). Čo presne som videl, je v časti OVERENIE hotového záznamu každého nálezu. **Neoverené:** apostrof `’` z klávesnice iPhone (Chromium ho z klávesnice
   nevyvolá; v teste je len ako znak), správanie dotyku pod oznámením v iOS Safari, skutočné zmazanie účtu a skutočné 403 z ochranného tokenu CSRF, produkcia a PostgreSQL (všetko bežalo na SQLite; `unaccent` len čítaním
   kódu), súbeh `PATCH` prepínača a „Uložiť“.
4. **Manuál prejdený proti kódu** (čítanie kódu a katalógov, nie iPhone). Krok 24 som prešiel bod po bode: každý text v úvodzovkách je overený skriptom voči `messages/sk.json` a `messages/en.json` (presná zhoda
   hodnoty; mimo katalógov sú len vstupy používateľa a ukážka odkazu `ukasz`) a cesty proti kódu (okno Meno s ← a ✓: `MobileFullScreenModal` v `NameModal.tsx`; názov firmy: riadok „Meno / Názov“ v
   `ProfileEditFields.tsx`; zmazanie účtu: `AccountSettingsModule.tsx`). Pri prechode som opravil štyri veci: **pole mena prijme najviac 25 znakov** (`maxLength={25}` v `NameModal.tsx` a `FullNameField.tsx`; 35 je
   limit servera pre meno a priezvisko spolu, takže veta o 35 znakoch by zmiatla), názov firmy má na iPhone riadok „Name / Company name“ (okno sa volá „Name“), zmazanie účtu má na iPhone dva kroky s rovnakým názvom
   (riadok, potom tlačidlo) a pri vypnutom internete ukáže aplikácia aj červený pruh o výpadku (`OfflineIndicator.tsx`). Krok je skontrolovaný aj proti vete „Nie je chyba tejto dávky“ (posledný bod kroku).
5. **Hraničné vstupy a rovnaký vzor inde.** Hraničné vstupy (test, a kde je uvedené, aj prehliadač): 408: prázdne meno, 1, 2, 50 a 51 znakov, medzery okolo a medzi slovami, znak mimo základnej roviny, rozložená
   diakritika, názov firmy „A“ a „AB“; 409: 25 platných a 26 neplatných mien (písmená viacerých abecied, znamienka písma Mn a Mc, apostrof `'` aj `’`, bodka, číslice; zakázané `< > & " ; # ! _`, emoji, NUL, znaky
   nulovej šírky, mäkký rozdeľovač, `²`, SQL a HTML reťazce); 405: štyri typy oznámení × mobil, počítač a stav pred rozlíšením okna; 406: 403 s kódom, bez kódu a s čistým textom, 400, 500, výpadok siete, účet bez
   hesla, prázdne heslo, opakovanie po chybe; 407: výpadok siete, 400 v poli hodnoty slovensky aj anglicky, prednosť chyby poľa prepínača, 400 v inom poli, 500, firemný účet. Rovnaký vzor inde (grep): 408:
   registrácia dĺžku mena nekontroluje (celé meno ide do `first_name`): nájdené, len nahlásené; 409: registrácia nekontroluje znaky mena (súvisí s 410) a názov firmy sa znakmi nekontroluje: nájdené, len nahlásené;
   405: iný `Toaster` ani `toast.custom`: nenájdené; 406: ďalších šesť miest rozhoduje podľa stavu 403 (vyhľadávanie `useSearchApi.tsx`, správy `messagingApi.ts`, feed `FeedPostDetailOverlay.tsx`,
   `feedPostGone.ts` a `feedActionErrors.ts`, sledovanie ponúk `offerWatchApi.ts`, hlásenie chyby `BugReportForm.tsx`): nie sú to chyby hesla a nehodnotil som ich, len nájdené; 407: prepínače IČO a kontaktného
   e-mailu už chybu ukazovali (rovnaký vzor ako oprava), po ÚSPECHU sa v mobile nepohne ani jeden zo štyroch prepínačov: nález 413.
6. **Vlastný diff ako cudzí** (čítanie kódu). Celý diff vetvy proti `main` som prečítal pred pushom: produkčný kód, zmeny starých testov a všetkých 11 nových testových súborov (23 súborov mimo `docs/`). Z čítania
   vyplynulo: nový test poľa mena prebral zo starých testov fixtúru s menom, ktoré vyzerá ako skutočné: nahradené neutrálnym (`6b203f63`; rovnaká fixtúra ostáva v troch starých testoch
   `FullNameField.nameTooShort.test.tsx`, `FullNameField.test.tsx` a `profileDisplayName.test.ts`: len nahlásené); text commitu 409 uvádzal 8 prípadov v `test_profile_name_characters_api.py`, v súbore je 9 (správne
   číslo je v zázname 409); päť ESLint nálezov v `ProfileEditFields.tsx` a dva súbory, ktoré `black --check` chce prepísať (`validators.py`, `test_api_error_codes_catalogs.py`), sú rovnaké na `main` `931e5b74` a mimo
   mojich riadkov: nemenené.
7. **Plné behy na finálnom kóde** (test so zapojením ako v produkcii, nie iPhone ani produkcia). Backend 3 060 testov prešlo (24 preskočených); Jest 818 sád a 13 706 testov prešlo; `tsc --noEmit` bez chýb; kontroly
   prekladov prešli; ESLint v zmenených súboroch bez nového nálezu; testy zoznamu 757 prešlo; `build.py --check` v poriadku. Nové testy: frontend 97 v 7 súboroch, backend 112 v 4 súboroch. Zámerné zásahy do kódu v
   kópii mimo repozitára (všetky zachytené testom): 408 9 na serveri a 10 vo frontende, 409 18 a 4, 405 7, 406 8, 407 20. Upozornenie Jestu „worker process failed to exit gracefully“ v plnom behu nepochádza z mojich
   siedmich súborov (preverené `--detectOpenHandles`); príčinu v starých sadách som neskúmal.

## 6. Dopad na E2E

**Žiadny.** Overené grepom po `frontend/e2e` (5. 12. 2026, po opravách; E2E som nespúšťal, to robí Codex): žiadny z 179 textov 5. oblasti sa v E2E nenachádza; E2E nepracuje s menom a priezviskom (408, 409: žiadna
zhoda pre `first_name`, `last_name`, `NameModal`, `FullNameField`, `priezvisk`), s oznámeniami `react-hot-toast` (405: žiadna zhoda; súbory s `role="status"` patria panelu vyhľadávania a správcovi sledovania ponuky a
`pointer-events-none` v `support/search-mobile-cards.ts` je trieda karty ponuky, nie oznámenie), so zmazaním účtu (406: `deleteAccount`, „Nesprávne heslo“ ani `account_password_wrong` sa v E2E nenachádzajú) ani s
prepínačmi skrytia kontaktu, profesie, IČO a kontaktného e-mailu (407 a 413: žiadna zhoda pre `phone_visible`, `job_title_visible` a názvy prepínačov v oboch jazykoch). Nové nálezy 410 až 413 kód zatiaľ nemenia; pri ich
oprave treba dopad overiť znova: 410 (E2E má len `reset-password-colors.spec.ts`, farby stránky, nie text e-mailu), 411 (E2E používa obľúbených v `favorites-open-profile.spec.ts` a `support/favorite-profile.ts`, no
pokazené texty nekontroluje), 412 (E2E nekontroluje anglickú vetu pri 500, 502 a 504), 413 (žiadna zhoda). Pri zmene niektorého z nich v neskorších dávkach to treba uviesť pod nadpisom „Dopad na E2E“ v popise vetvy.

## 7. Ručne po nasadení (majiteľ)

Po zlúčení a nasadení vetvy `K75` je podrobný ručný krok **24 manuálu `sablony/dymovy_test.md`** (podmienený „Len po dávke K75“; je posledným commitom vetvy). Pokrýva 408 (aj názov firmy), 409, 405, 406 a 407 na
iPhone aj počítači. Dva body agent v Chromiu nevedel overiť a sú na iPhone jediné overenie: bod „Apostrof z klávesnice iPhone“ a bod „Oznámenie nezachytáva ťuknutia“ (iOS Safari). Mapovanie 5. oblasti nálezu 385
si ručný test nevyžaduje (žiadna zmena kódu).

Čo robí ďalší agent po návrate majiteľa (podľa `POSTUP.md`; vždy najprv `zapis.py --na-sucho`, výstup do súboru a kontrola návratového kódu, na konci `build.py` a `build.py --check`): po zlúčení
`zapis.py zlucene --vetva K75 --pr <číslo> --merge <hash> --cas "<dátum a čas>"` a po ručnom teste `zapis.py rucny-test --vetva K75 --vysledok prešiel|neprešiel --datum "<dátum>" --poznamka "<ktorý bod kroku 24 a čo
sa stalo>"`. Čo čaká na rozhodnutie majiteľa: **413** (možnosť A: prepínače ukladajú hneď a hneď sa pohnú; možnosť B: ukladajú až cez „Uložiť“, ako všetky ostatné polia a počítačový formulár, odporúčanie agenta;
podrobnosti sú v poznámke nálezu 413; pri B je commit `37fd6f40` zbytočný a test s odkazom na 413 sa upraví alebo odstráni), text hlášky `name_invalid_characters` (nespomína apostrof a bodku), výnimka z pravidla 500
riadkov pre správy (5D: `messagingApi.ts` 542 r., `conversation_views.py` 504 r.), 5L (R99 (1) a (2)) a R12. Návrh poradia ďalších dávok: K76 = 412 + 411 + 5A; nález 410 skôr, ak ho majiteľ chce skôr; 413 hneď po
rozhodnutí.
