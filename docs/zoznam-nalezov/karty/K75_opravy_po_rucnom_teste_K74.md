# K75: opravy po ručnom teste K74 (408, 409, 405, 406, 407) a mapovanie 5. oblasti nálezu 385

**Vetva:** `K75` z `main` `931e5b74` (po PR #358). **Agent:** Claude. **Zadanie:** majiteľ 4. a 5. 12. 2026: R104 (možnosť B), R105, R106 (možnosť A) a R107 (variant 1: nálezy 408, 409, 405, 406 a 407
a mapovanie 5. oblasti nálezu 385 bez zmeny kódu; kód 5. oblasti ide od K76 po menších častiach). Majiteľ 5. 12. 2026 doplnil: mapovanie sa musí zapísať do zoznamu tak podrobne, aby agent pri ďalšom kroku
opravy všetkému úplne rozumel (kontext konverzácie sa už dvakrát stratil, preto je všetko podstatné napísané v zozname a v kartách).

**Stav k 5. 12. 2026:** mapovanie je zapísané. Plán opravy každého z nálezov 405 až 409 je v jeho poznámke (`ZOZNAM.md`, zdroj `zaznamy_nove_01.py`), nové nálezy 410, 411 a 412 majú vlastné poznámky
(`zaznamy_nove_01.py`, `zaznamy_nove_02.py`) a 5. oblasť nálezu 385 je rozpísaná v samostatnom dokumente `karty/K75_podklady_oblast5.md` (časti 5A až 5N, poradie dávok K76 a ďalších, otázky pre majiteľa,
čo je neoverené a ako zapísať do zoznamu). Opravy sa robia po jednom commite na nález; tabuľka v časti 1 sa dopĺňa po každom commite.

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robí a v akom poradí; časť 2, ako sa v prostredí pracuje; časť 3, čo je spoločné pre viac nálezov; časť 4 odkazuje na mapovanie 5. oblasti; časť 5 je
kontrola po sebe (R103); časť 6 dopad na E2E; časť 7 čo sa robí ručne po nasadení.

## 1. Obsah dávky a poradie commitov

| Poradie | Nález | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | mapovanie | karta K75, podklady 5. oblasti, sken, nálezy 411 a 412, doplnok k 385, fronta, denník | R107 | tieto karty | | v práci |
| 1 | 408 (server) | nový `backend/swaply/name_validation.py` (priezvisko od 1 znaku, meno od 2), tenký obal v `validators.py`, `swaply/name_validation.py` do `SUBORY_OBLASTI_4` | R105 | poznámka nálezu 408 | | čaká |
| 2 | 408 (frontend) | `fullNameCheck.ts` kontroluje len meno (všetko okrem posledného slova); komentáre; staré a nové testy | R105 | poznámka nálezu 408 | | čaká |
| 3 | 409 | znaky v mene a priezvisku: všetky písmená Unicode, medzera, pomlčka, apostrof, bodka, NFC | R106 A | poznámka nálezu 409 | | čaká |
| 4 | 405 | `providers.tsx`: `pointerEvents: 'none'` pre oznámenie na mobile (jeden riadok) | R104 B | poznámka nálezu 405 | | čaká |
| 5 | 406 | `DeleteAccountSection.tsx`: pri chybe zmazania účtu sa podľa kódu `account_password_wrong`, nie podľa stavu 403 | technické (R93) | poznámka nálezu 406 | | čaká |
| 6 | 407 | `ProfileEditFields.tsx`: prepínače skrytia kontaktu a profesie ukážu chybu ako prepínač IČO | technické (R93) | poznámka nálezu 407 | | čaká |
| 7 | manuál | `sablony/dymovy_test.md`: nový podmienený krok „Len po dávke K75“ (vrátane názvu firmy) | | (posledný commit) | | čaká |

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
- Skúška v prehliadači (R103 bod 3): Chromium je v `/opt/pw-browsers/chromium` (`require('playwright')` funguje bez inštalácie). Potrebný je lokálny backend (SQLite) a `next dev`; **postup sa v K75 ešte
  nezostavil, zapíše sa sem po prvom úspešnom behu (408)**. Mobilné zobrazenie v Chromiu (390 × 844 s dotykom) nenahrádza skutočný iPhone, a vždy sa to píše do správy.
- Všetky súbory v `docs/zoznam-nalezov/` sa zapisujú cez `zapis.py`; ručná úprava dátového súboru len tam, kde to skript nevie (precedens K64 a doplnky k 385 v K69 až K73), vždy s `build.py` a `build.py --check`.

## 3. Spoločné pasce (viac nálezov naraz)

1. **408 a 409 sa dotýkajú toho istého nového súboru** `backend/swaply/name_validation.py` (408 ho vytvára, 409 mení kontrolu znakov): poradie commitov je pevné. Server a frontend nálezu 408 musia ísť spolu
   (vetva sa nasadzuje celá, ale commit servera sám o sebe rozdiel mobil/počítač ešte neodstráni).
2. **Veľkosť súborov:** `backend/swaply/validators.py` má 499 riadkov: smie sa len zmenšovať (nová logika ide do nového súboru). `ProfileModule.tsx` (561 r.), `ProfileOffersMobileSection.tsx` (941 r.) a podobné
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

## 4. Mapovanie 5. oblasti nálezu 385 (bez zmeny kódu)

Plné znenie je v samostatnom dokumente **`karty/K75_podklady_oblast5.md`** (sken `karty/K75_sken_oblast5.py`). Čo z neho vyplýva (pre rýchlu orientáciu, nie náhrada):

- Sken backendu našiel 296 miest s textom chyby, z toho **179 mimo 1. až 4. oblasti** (146 bez kódu, 33 s kódom); rozdelené do častí **5A až 5N**.
- Pri každej časti som dohľadal aj frontendové čítače (kde používateľ text uvidí). **Veľa textov používateľ nikdy neuvidí** (5C, 5F, 5I, 5K, takmer celé 5H, lajk ponuky a mŕtve vetvy v 5E): tie sa nepreklápajú na kódy,
  zapíšu sa ako výnimky s dôvodom. Reálna práca: **5A** nahlasovanie, **5B** Nástenka, **5D** správy, **5E** obľúbené, lajky, vyhľadávanie, **5G** kontakt, **5J** centrálne hlášky (vrátane 9 viet 429, 4 z nich bez diakritiky pri správach).
- Nové nálezy: **410** (e-mail na reset hesla bez `html.escape`), **411** (pokazené kódovanie piatich textov obľúbených), **412** (anglická hláška pri 500, 502 a 504 vo frontende).
- Navrhované poradie: **K76** = 412 + 411 + 5A (151 → 159 kľúčov), K77 = 5B, K78 = 5E, K79 = 5D (po otázke o výnimke z pravidla 500 riadkov), K80 = 5J + 5G + 5H, K81 = výnimky, 5L, 5M, zatvorenie 385 (po súhlase majiteľa).
- Otvorené otázky pre majiteľa (kladú sa pri probléme, R93): výnimka z pravidla 500 riadkov pre správy (`messagingApi.ts` 542 r., `conversation_views.py` 504 r.); chyby fotky profilu (5L, R99 (1) a (2)); R12 (2FA).
- Zapísané v zozname: nálezy 411 a 412 (nové), plány opráv 405 až 409 v ich poznámkach, doplnok k 385 (stav 5. oblasti a odkaz na podklady), položka 385 vo fronte a záznam v denníku zmien.

## 5. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

**Vyplní sa po opravách (pred posledným commitom dávky):** pri každom bode a každom tvrdení sa uvedie, ako je overené: prehliadač / skutočný iPhone / test zapojený ako v produkcii / len čítanie kódu.
Mobilné zobrazenie v Chromiu nenahrádza skutočný iPhone.

Stav pri mapovaní (commit 0, bez zmeny kódu): (1) cesta používateľa pred kódom: pre každú časť sa najprv dohľadali frontendové čítače a až potom navrhla zmena (overené čítaním kódu a grepom po `frontend/src`);
(2) skutočný jazyk: skúšobný Jest test pri nálezoch 412 spustený (potvrdil anglickú vetu pri 500 a 502; po behu zmazaný); (3) prehliadač: pri mapovaní nepoužitý, dosiahnuteľnosť je odhad z kódu; (4) manuál: bez zmeny;
(5) hraničné vstupy: nepoužiteľné (žiadny kód); (6) vlastný diff: mapovanie mení len `docs/zoznam-nalezov/`.

## 6. Dopad na E2E

**Žiadny.** Overené grepom po `frontend/e2e` (E2E som nespúšťal, to robí Codex): žiadny z 179 textov 5. oblasti sa v E2E nenachádza; E2E nepracuje s menom a priezviskom (408, 409: žiadna zhoda pre `first_name`, `last_name`,
`NameModal`, `FullNameField`, `priezvisko`), s oznámeniami `react-hot-toast` (405: žiadna zhoda; dva súbory s `role="status"` sú iné prvky), so zmazaním účtu (406) ani s prepínačmi skrytia kontaktu a IČO (407).
Pri zmene niektorého z nich v neskorších dávkach to treba znova overiť a uviesť pod nadpisom „Dopad na E2E“ v popise vetvy.

## 7. Ručne po nasadení (majiteľ)

Po zlúčení a nasadení vetvy `K75` je podrobný ručný krok **24 manuálu `sablony/dymovy_test.md`** (podmienený „Len po dávke K75“; pridá sa posledným commitom dávky). Mapovanie 5. oblasti si ručný test nevyžaduje (žiadna zmena kódu).
