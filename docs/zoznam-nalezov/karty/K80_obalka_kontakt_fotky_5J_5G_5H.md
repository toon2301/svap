# K80: spoločné chyby servera (obálka a jeden kód 429), kontaktný formulár, voľby upozornení a dôvody odmietnutia fotky v správach majú kód a preklad: časti 5J, 5G, 5H a zvyšok 5D nálezu 385

**Vetva:** `K80` z `main` `2aea4d65` (po PR #363). **Agent:** Claude. **Zadanie:** majiteľ 8. 12. 2026: schválil plán K80 a pri všetkých troch otázkach vybral možnosť A (rozhodnutie R112): všetky štyri časti v jednej dávke
(5J spoločné chyby servera, 5G kontaktný formulár, 5H upozornenia a zvyšok 5D, dôvody odmietnutia fotky v správach), všeobecné chyby 404, 403 a 405 si ponechajú slovenskú všeobecnú vetu a doplní sa len jej preklad do
ostatných jazykov (bez nových viet) a dva postrehy z K79 sa zapíšu ako nálezy 416 a 417. Ďalej nariadil zapísať možný únik e-mailovej adresy do logov ako samostatný nález (418), nové nálezy zatiaľ neopravovať
a po úspešných testoch a kontrolách odoslať zmeny na vetvu K80; požiadal o dôkladnosť, bezpečnosť a efektívnosť. PR otvára a zlučuje majiteľ.

**Stav k 9. 12. 2026:** časti 5J (každá chyba, ktorú DRF vie spracovať, a každé obmedzenie počtu požiadaviek bez vlastného kódu nesie `error_code` a má preklad v jazyku rozhrania), 5G (kontaktný formulár), 5H
(uloženie volieb upozornení) a zvyšok 5D (dôvody odmietnutia fotky v správe) sú hotové a zapísané v poznámke nálezu 385 (blok „STAV 5. OBLASTI“) a v denníku zmien. Nález 385 ostáva otvorený (zatvorenie je v K81 so
súhlasom majiteľa). Nové nálezy 416, 417 a 418 sa len zapísali (commit `365a293d`, pred prácou na kóde) a v K80 sa neopravujú; štvrtý, 419, pribudol po kontrole PR (časť 8). Ručný krok po nasadení je **krok 29** manuálu
`sablony/dymovy_test.md` (jeho poslednú úpravu urobil `b89b2fe4`; po nej už vo vetve nasledujú len zápisy do zoznamu a karty: rozhodnutie R113 a oprava po piatej pripomienke). Po otvorení PR #364 (9. 12. 2026) našla kontrola CodeRabbitu tri pripomienky (jednu k serveru, dve k manuálu) a Codex nenašiel nič; všetky tri sa overili ako oprávnené a opravili sa v tej istej vetve. Štvrtá pripomienka (trvanie zablokovania) prišla po oprave prvých troch, bola tiež oprávnená a odhalila nález 419; majiteľ k nemu vybral možnosť A a opravu naplánoval až po náleze 417 (R113), takže sa v K80 neopravuje (časť 8). Piata pripomienka (na commite `72334694`) upozornila, že text opravy A sám sebe protirečil pri rovnakom okne a blokovaní; bola oprávnená a opravil sa text zoznamu, nie kód (časť 8). Vetva čaká na zlúčenie a ručný test; `zapis.py zlucene` a `rucny-test` pre ňu zatiaľ nefungujú (karta K77, časť 3, bod 9, a časť 7 tejto karty).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časť 2, ako sa v prostredí pracuje (dopĺňa karty K75 až K79); časť 3, čo je spoločné pre viac častí; časť 4, kam sa 385 posunul
a čo K80 zistil; časť 5 je kontrola po sebe (R103); časť 6 dopad na E2E; časť 7 čo sa robí ručne po nasadení a čo robí ďalší agent; časť 8 kontrola PR #364 (CodeRabbit a Codex) a oprava jej pripomienok.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | zápis po K79 a schválenie | zlúčenie PR #363, ručný test K79 (krok 28 prešiel na 100 % bez nových nálezov), návrh K80, rozhodnutie R112 (A, A, A) a nové nálezy 416, 417 a 418 (len zápis) | pokyn majiteľa | zoznam | `ed811196`, `365a293d` | hotovo |
| 1 | 5J (server a katalógy): obálka | `custom_exception_handler` (`swaply/middleware.py`, 365 → 387 r.) posiela v obálke `error_code`: `invalid_data` pri 400 (kód a veta „Neplatné údaje“ už majú prihlásenie a profil) a nový `request_failed` pri 401, 403, 404, 405 a ďalších stavoch, ktoré DRF spracuje; slovenské vety a polia `message`, `code`, `details`, `timestamp` a `validation_errors` sa nemenia; kľúč `apiErrors.request_failed` v šiestich jazykoch (209 → 210); stráž kódov (oblasť 5: `invalid_data` a `request_failed`, prekrytie s ostatnými oblasťami presne `{"invalid_data"}`); nový `test_api_error_codes_obalka.py` (11 testov) | schválený rozsah K80, R112 | poznámka 385, blok „STAV 5. OBLASTI“ | `7d8b98e6` | hotovo |
| 2 | 5J (frontend): obálka | nový test `apiErrorsCatalogs.obalka.test.tsx` (frontend sa v kóde nemení, číta `error_code` už dnes): 404, 403, 405 a 400 v piatich jazykoch cez `getApiErrorMessage` aj cez čítač chýb správ | schválený rozsah K80, R112 | poznámka 385 | `95ebb538` | hotovo |
| 3 | 5J (server a katalógy): 429 | `rate_limit` bez vlastného kódu posiela `error_code: "rate_limited"` a jednu všeobecnú vetu „Príliš veľa pokusov. Skúste to znovu neskôr.“ (konštanty `DEFAULT_RATE_LIMIT_ERROR_CODE` a `DEFAULT_RATE_LIMIT_MESSAGE` v `swaply/rate_limiting.py`, 416 → 425 r.); vyhľadávanie má vlastný kód `search_rate_limited`; štyri obmedzenia správ ostávajú pri kódoch z K79; katalógy 210 → 212; nový `test_api_error_codes_rate_limit.py` (9 testov: všetky pripravené obmedzenia sa čítajú zo zdroja) a úprava jedného testu z K79 na novú zmluvu | schválený rozsah K80, R112 | poznámka 385 | `54fb5c2a` | hotovo |
| 4 | 5J (frontend): 429 | test `rate_limited` a `search_rate_limited` so skutočným jazykom rozhrania (rozšírenie `apiErrorsCatalogs.obalka.test.tsx`, spolu 55 testov) | schválený rozsah K80, R112 | poznámka 385 | `a28f0799` | hotovo |
| 5 | 5H | `push_preferences_view` (`accounts/views/push.py`, 143 → 149 r.): neznámy kľúč vráti okrem doterajších polí aj `error_code: "invalid_data"`; frontend sa nemení (`useNotificationPreferences.ts` číta kód cez `getApiErrorMessage`); stráž číta z `push.py` len túto funkciu (`FUNKCIE_OBLASTI_5`); nový `test_api_error_codes_push.py` (3 testy) | schválený rozsah K80, R112 | poznámka 385 | `11193621` | hotovo |
| 6 | 5G (server a katalógy) | kontaktný formulár (`contact.py` 141 → 152 r., `contact_serializers.py` 71 → 87 r.): chyby polí ostávajú ako doteraz a navyše nesú `error_codes` (nové kódy `contact_message_required` a `contact_message_too_long`, adresu odmietnutú validátorom nesie jeho kód `email_invalid`), zlyhanie odoslania e-mailu má `error_code` `contact_send_failed`; katalógy 212 → 215; nový `test_api_error_codes_contact.py` (7 testov); stráž číta aj tieto dva súbory (oblasť 5: 65 kódov) | schválený rozsah K80, R112 | poznámka 385 | `dd9b07ad`; `e5539c77` (test bez skutočnej adresy podpory), `84195d3b` (docstringy) | hotovo |
| 7 | 5G (frontend) | nový `contactErrors.ts` (48 r.): chyba poľa sa preloží podľa kódu poľa, celková chyba podľa `error_code`, 429 a odpoveď bez použiteľného textu ostávajú pri vetách rozhrania; `ContactPage.tsx` (397 → 353 r.) len volá túto funkciu; testy `contactErrors.test.ts` (23) a `ContactPage.apiErrors.test.tsx` (22) | schválený rozsah K80, R112 | poznámka 385 | `ab6a2415` | hotovo |
| 8 | 5D (server): fotky v správach | nový `messaging/api/message_image_errors.py` (49 r.): dôvod odmietnutia fotky (veľkosť, prípona, obsah, moderácia) ide ako `error` s `error_code` (pri veľkosti a prípone aj s `error_params`) a bez `validation_errors.image`; `serializers.py` drží kód validátora v `ErrorDetail`, `message_views.py` (469 → 475 r.) volá novú funkciu v dvoch pohľadoch; nový `test_api_error_codes_messaging_photos.py` (14 testov) | schválený rozsah K80, R112 | poznámka 385 | `36d2261d` | hotovo |
| 9 | 5D (frontend): fotky v správach | nový test `messagingApi.fotkaSpravy.test.tsx` (10 testov): `getMessagingErrorMessage` ukáže dôvod v jazyku rozhrania; `messagingApi.ts` (539 r.) sa nemení | schválený rozsah K80, R112 | poznámka 385 | `4e30fe5c` | hotovo |
| 10 | stráž | komentár stráže zodpovedá stavu zvyšku správ; nové riadky v tvare `black` (stráž má 576 r., predtým 507; zmena je +88 −19 riadkov a patrí do jej účelu) | | | `c8c814c3`, `c073d5bc` | hotovo |
| – | zápis a karta | `zapis.py zmena` (denník), fronta (385 na K81), blok stavu v poznámke 385, hlavička stavu, táto karta | | zoznam | commit „Zoznam: …“ | hotovo |
| 11 | manuál | `sablony/dymovy_test.md`: nový podmienený krok 29 „Len po dávke K80“ a oprava poslednej odrážky kroku 28 | | krok 29 | `1ad48af6` (oprava po kontrole PR je v poslednom riadku tejto tabuľky) | hotovo |
| po PR | 5G (server): prázdna správa | po kontrole PR #364: `contact_serializers.py` (87 → 89 r.) má `message = CharField(allow_blank=True)`, takže prázdna správa a správa len z medzier dostanú `contact_message_required` namiesto predvoleného `blank` (bez prekladu); dva nové testy v `test_api_error_codes_contact.py` (7 → 9) | pripomienka CodeRabbitu | časť 8, bod 1 | `13017411` | hotovo |
| po PR | zápis a karta | doplnenie tejto karty (časť 8), denník zmien, hlavička stavu, fronta a poznámka 385 | | zoznam | commit „Zoznam: …“ | hotovo |
| po PR | manuál: dve opravy kroku 29 | `sablony/dymovy_test.md`: v bode „Skupina, ktorú medzitým vymazal vlastník“ je druhé okno tiež účet A (skupinu môže vymazať len vlastník); obmedzenie vyhľadávania je samostatná položka s vlastným kódom a vetou | pripomienky CodeRabbitu | krok 29 | `19693295` (neskôr doplnený `b89b2fe4`, nižšie) | hotovo |
| po PR 2 | zápis: nález 419 | nový nález 419 (obmedzovač počtu požiadaviek ignoruje dlhšie blokovanie; PRED, dopad vysoký, zložitosť S), otázka majiteľovi s možnosťami A, B a C, denník, hlavička stavu a karta | pripomienka CodeRabbitu | časť 8, riadok 4 | `cfbb814d` | hotovo |
| po PR 2 | manuál: trvanie zablokovania | `sablony/dymovy_test.md`: tri vety o trvaní zablokovania podľa skutočného správania obmedzovača (krok 29 dvakrát, krok 28 raz) | pripomienka CodeRabbitu | krok 28 a 29 | `b89b2fe4` | hotovo |
| po R113 | zápis: rozhodnutie majiteľa | rozhodnutie R113 (možnosť A, oprava nálezu 419 až po náleze 417), fronta 385, 417, 419, odkaz na R113 a aktualizácia poznámok 417 a 419, denník, hlavička stavu a karta; kód ani manuál sa nemenia | pokyn majiteľa (R113) | časť 8 | `72334694` | hotovo |
| po 5. pripomienke | zápis: spresnenie opravy A nálezu 419 | R113 (odporúčanie), nález 419 (veta o 10 obmedzeniach, vzorec a upresnenie), fronta 419 (opis a kritériá testov), denník, hlavička stavu a karta; kód ani manuál sa nemenia | pripomienka CodeRabbitu | časť 8, riadok 5 | commit „Zoznam: …“ | hotovo |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit (server a frontend sú osobitne); prvý riadok najviac 72 znakov, po slovensky (`K80: …` pre kód, `Zoznam: …` pre zápisy,
`Manuál: …` pre manuál); manuálny krok je POSLEDNÝ commit dávky; agent len `git push -u origin K80` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho` (globálny prepínač
pred podpríkazom), potom ostro, výstup presmerovať do súboru a čítať návratový kód (0 až 3; pri rúre `| tail` sa kód stratí), nakoniec `build.py` a `build.py --check`.
Výnimka vo vetve K80: rozhodnutie majiteľa R113 prišlo až po poslednej úprave manuálu (`b89b2fe4`), preto po nej nasledujú ešte dva commity „Zoznam: …“ (`72334694` a oprava po piatej pripomienke); manuál sa v nich nemení.

**Rozhodnutia majiteľa, o ktoré sa dávka opiera:** R96 a R98 (postup pre všetky oblasti nálezu 385: `error_code` popri texte, `error_params` pri texte s číslom, preklad na frontende cez katalógy `apiErrors`, texty bez
názvov polí), R111 (`messagingApi.ts` a `conversation_views.py` sa v K80 nemenia, takže výnimka nad 500 riadkov sa nepoužila) a R112 (rozsah K80, možnosť A pri všetkých troch otázkach; nové nálezy 416 až 418 sa
nemenia). Vzhľad sa podľa R49 nemenil: nový je len text chyby, žiadne `data-testid`, štítky ani rozloženie.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) **Obálka (5J):** v `custom_exception_handler` sú obe odpovede doslovné slovníky (nie jeden slovník s premennou), lebo strážny test katalógov číta kód aj text z doslovného slovníka; 400 má `invalid_data` a vetu
„Neplatné údaje“, ostatné stavy nový kód `request_failed` s doterajšou slovenskou vetou „Došlo k chybe pri spracovaní požiadavky“ (pokyn R112: nová slovenská veta nevznikla, len preklad do cs, pl, en, de a hu).
Odpoveď `EnforceCSRFMiddleware` (obyčajný text „CSRF token missing“, nie JSON) K80 nemení: nemá kde niesť kód a frontend pri odpovedi bez použiteľného textu ukáže záložný text miesta v jazyku rozhrania (nález 412, K76;
kryje to test `apiError.bezTextuServera.test.ts`);
(b) **Jeden kód pre 429:** `rate_limit` bez `error_code` dostane `rate_limited` a všeobecnú vetu (tú istú, akú dosiaľ posielal `api_rate_limit`); vlastné vety prihlásenia, kontaktného formulára a nahlásenia chyby sa
zjednotili na všeobecnú („Príliš veľa pokusov. Skúste znova o chvíľu.“, „Príliš veľa pokusov. Skúste to neskôr.“, „Príliš veľa hlásení. Skúste to prosím neskôr.“), lebo ich používateľ nevidí: prihlásenie ukáže vlastnú
vetu stránky `auth.tooManyRequests`, kontakt `contact.errors.rateLimited` a nahlásenie chyby vlastnú vetu rozhrania. Vyhľadávanie ukazuje vetu zo servera na stránke vyhľadávania (`getServerErrorText`), preto si drží
doterajšie slovenské znenie „Príliš veľa vyhľadávaní. Skúste to prosím o chvíľu.“ a dostalo vlastný kód `search_rate_limited`; štyri obmedzenia správ ostávajú pri svojich kódoch (K79). Vlastný text bez vlastného kódu
už stráž odmietne (inak by ho frontend v iných jazykoch nahradil všeobecným prekladom);
(c) **5H len `push_preferences_view`:** ostatné koncové body `push.py` (verejný kľúč, registrácia a zrušenie odberu) používateľovi chybu neukážu, frontend ich zapíše len do konzoly (`usePushMessagesPreference.ts`), preto
ostávajú výnimkou pre K81; kód `invalid_data` už v katalógoch je, nový kľúč nevznikol;
(d) **5G server:** pole `message` už nemá `max_length=2000`, limit kontroluje `validate_message` s kódom `contact_message_too_long`, a to pred čistením cez bleach (veľmi dlhý vstup bleach nezaťaží; stráži to test). Doteraz
bola táto kontrola nedosiahnuteľná: pole odmietlo vstup skôr predvolenou vetou DRF. Limit ostáva 2000 znakov (aj s medzerami okolo; hranicu kryje test), pole `email` si drží `max_length=254` (regulárny výraz validátora by
inak bežal na dlhom vstupe). Chyba poľa `captcha_token` ostáva bez kódu (stránka ju nečíta, ukáže všeobecnú vetu rozhrania); je to zapísaná výnimka v strážnom teste. Pole `message` má aj `allow_blank=True` (doplnené po kontrole PR #364, časť 8, bod 1): prázdna správa a správa len z medzier tak dôjdu do `validate_message` a dostanú
`contact_message_required`; inak by ich pole odmietlo skôr s predvoleným kódom DRF `blank`, ktorý nemá preklad. Úspech a vyplnená pasca (honeypot) sa nemenia, pôvodná
výnimka pri zlyhaní odoslania sa zaznamenáva do logu ako doteraz (únik adresy do Sentry rieši nález 418, nie K80);
(e) **5G frontend:** logika chýb je v novom `contactErrors.ts`, aby `ContactPage.tsx` ostala malý (353 r.); pri 429 a pri odpovedi bez použiteľného textu stránka ukáže vetu rozhrania (`contact.errors.rateLimited`,
`contact.errors.general`), ako doteraz; sieťová chyba a telo bez textu nepadnú;
(f) **5D fotky:** server posiela dôvod odmietnutia fotky ako `error` s `error_code` a **zámerne bez `validation_errors.image`**: `getMessagingErrorMessage` v `messagingApi.ts` číta `validation_errors.image[0]` skôr
než čítač textu servera, takže by ukázal slovenský text bez prekladu. Tvar odpovede preto stačí na to, aby sa `messagingApi.ts` (539 r., nad 500 riadkov) nemenil. Kódy sú tie, ktoré `validate_image_file` posiela už
dnes a ktoré majú preklady v katalógoch (`image_too_large`, `image_type_not_allowed`, `image_invalid_content`, `image_moderation_rejected`, `image_moderation_failed`); slovenské vety ani katalógy sa nemenia. Chyby poľa
`image` od Djanga a DRF (súbor, ktorý nie je obrázok, prázdny súbor, neznáma prípona) a správa bez textu aj fotky idú ako doteraz v obálke `invalid_data` (časť 4, bod 2);
(g) **Stráž kódov:** `swaply/middleware.py` je v oblasti 5, pribudli `contact.py` a `contact_serializers.py`; `FUNKCIE_OBLASTI_5` berie z `push.py` len `push_preferences_view`; `message_image_errors.py` do stráže nepatrí
(kód berie z výnimky validátora, ktorého kódy sú v oblasti 3), kryje ho `test_api_error_codes_messaging_photos.py`. Oblasť 5 má po K80 65 kódov (K79: 58);
(h) **Katalógy:** 6 nových kľúčov `apiErrors` (`request_failed`, `rate_limited`, `search_rate_limited`, `contact_message_required`, `contact_message_too_long`, `contact_send_failed`) vo všetkých šiestich jazykoch (209 →
215); päť nových prekladov pri každom kľúči (cs, pl, en, de, hu) píše agent, spolu 30, a čakajú na rodených hovorcov (nález 176);
(i) **Formát a dokumentácia:** nové súbory sú v tvare `black` pri 88 stĺpcoch, v zmenených starých súboroch sa rozdiel podľa `black --diff` oproti základu vetvy nezväčšil (počet riadkov rozdielu: `push.py` 24 → 18, stráž 72 → 63,
ostatné bez zmeny); každá nová alebo zmenená funkcia, metóda a trieda má docstring (pravidlo
`svaply.mdc`): podiel s docstringom v zmenených produkčných backendových súboroch vzrástol z 27 z 95 definícií (28,4 %) na 32 z 96 (33,3 %); všetky nové a zmenené definície ho majú, zvyšok sú staré nezmenené funkcie
(`serializers.py` 1 z 31, `middleware.py` 8 z 18, `message_views.py` 8 z 21), ktoré K80 neprepisoval;
(j) **Čo K80 nemení:** nálezy 416, 417 a 418 (pokyn majiteľa), ostatné anglické technické vety v `messaging/api/serializers.py` (časť 4, bod 3), ostatné koncové body `push.py`, `captcha_token` a chyby poľa `image` od DRF
(časť 4, bod 2).

## 2. Ako sa pracuje v prostredí

Platí časť 2 kariet `K75_opravy_po_rucnom_teste_K74.md`, `K76_oprava_412_411_410_a_5A.md`, `K77_chyby_nastenky_5B.md`, `K78_obluby_lajky_vyhladavanie_5E.md` a `K79_spravy_5D.md` (recept na backend, Jest, `black`, zámerné
zásahy v kópii a skúšku v prehliadači vrátane pascí). Doplnky z K80:

- **Celé behy:** backend `cd backend && <venv>/bin/python -m pytest -o addopts= -p no:cacheprovider -q` (asi 144 s), frontend `npx jest --coverage=false` (asi 151 s), `npx tsc --noEmit`, `npm run check:missing-translations`,
  `npm run check:translation-quality`, `npm run check:used-translation-keys`; testy zoznamu `<venv>/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=` (asi 150 až 160 s, na pozadí). `black` a `ruff`
  nie sú v prostredí s testami (inštalované samostatne, v tomto prostredí `/root/.local/bin`); `ruff check` a `black --check --line-length 88` sa púšťajú nad zmenenými súbormi.
- **Zámerné zásahy** bežia v kópii MIMO repozitára (pozri K78; pracovný strom `git worktree` v scratchpade, po behu odstránený): K80 mal v záverečnom behu **21 zásahov na serveri** (kódy obálky, 429, voľby upozornení,
  kontakt, dôvody fotiek, katalógy a stráž) a **8 vo frontende** (`contactErrors.ts`, katalógy v šiestich jazykoch). Skript vypisuje len číslo, názov, výsledok a počet neprešlých testov; po každom zásahu sa súbor vráti a
  porovná sa kontrolný súčet. Do kópie sa `node_modules` dostane odkazom (symbolický odkaz na `frontend/node_modules`), preto sa odkaz pred odstránením kópie najprv zruší (nie jeho obsah). **Prvé spustenie sa mi
  nepodarilo:** skript neukladal podrobnosti o neprešlých testoch a pri násilnom ukončení by nechal súbory v kópii zmenené; ukončil som ho, strom kópie vrátil (`git checkout -- .` v kópii, repozitár sa nedotkol) a skript
  prepísal (výstupy do súborov, rozbor neprešlých testov, časové limity), až potom bežal naplno.
- **Skúška v prehliadači (doplnky z K80):** proti lokálnemu skutočnému backendu (Django na SQLite, `next dev`), skripty a nastavenia sú mimo repozitára. `be_k80.sh` a `nastavenia_k80.py` dopĺňajú nastavenia z K74: súborová
  cache (vyčistí sa pred skúškou, aby sa nezdedil počet pokusov), `K80_LIMITY=1` (obmedzenia počtu požiadaviek zapnuté s malými limitmi: kontaktný formulár 3 pokusy, prihlásenie 2, nahlásenie chyby 1; backend sa pre každú
  skúšku reštartuje) a `K80_POSTA=zlyha` (pošta, ktorá vždy zlyhá: skúška chyby 500 pri odoslaní kontaktnej správy); inak pošta ide do pamäte a CAPTCHA je vypnutá. Skutočný limit kontaktného formulára je 5 odoslaní za hodinu
  z jednej adresy a počíta sa každé POST aj odmietnuté (`contact_form_rate_limit`, blok 60 minút). Všetko, čo sa vypisuje, sú len stavy, áno/nie, počty a časy; texty sa porovnávajú vnútri skriptu.
- **Pasce skriptu kontroly (nie chyby aplikácie; opravené v skripte):** (1) formulár musí byť hydratovaný (React pripojil obsluhu), inak klik vyvolá natívne odoslanie bez volania API: skript počká na text tlačidla z katalógu
  v zvolenom jazyku; (2) na mobile (390 × 844) môže byť tlačidlo pod spodnou hranou obrazovky: skript ho najprv posunie do zobrazenia a potom ťukne dotykom na jeho súradnice; (3) adresa na skúšku „neplatná adresa“ musí
  prejsť kontrolou stránky (regulárny výraz `^[^\s@]+@[^\s@]+\.[^\s@]+$`) a zlyhať na serveri: server kontroluje adresu vlastným validátorom projektu (`swaply.validators.EmailValidator`), ktorý odmietne `jana@exa_mple.com`
  (podčiarkovník v doméne) aj `meno@škola.sk` (diakritika v doméne; štandardný validátor Djanga by `exámple.com` prijal ako punycode, preto na skúšku nestačí spoliehať sa na Django); (4) koncept konverzácie z profilu
  (`/dashboard/messages?targetUserId=…`) má iné `data-testid` než otvorená konverzácia; (5) telo požiadavky na vytvorenie skupiny má iné názvy kľúčov, než som predpokladal (treba ich čítať z kódu `group_views.py`); (6) **prihlasovacia stránka pri 429 ukáže
  vlastnú vetu `auth.tooManyRequests`, nie vetu servera:** prvé skúšky obmedzenia prihlásenia (0 zo 4) čakali vetu `rate_limited` a neboli chybou aplikácie; (7) **lokálne (`DEBUG=True`) sa CSRF pre API nevynucuje**
  (`settings_split/cors_csrf.py`: `CSRF_ENFORCE_API` je pri ladení `False`), takže požiadavka bez tokenu dostane 200, nie 403: cestu CSRF som v prehliadači neskúšal; (8) počítadlá obmedzení sú v súborovej cache backendu: skript ju
  pred každou kombináciou (zariadenie × jazyk) vyčistí, inak by ďalšie kombinácie dostali 429 už na začiatku; pri skúškach s obmedzením na jeden až tri pokusy sa navyše backend reštartuje; (9) výpis výsledku skúšky nesmie
  obsahovať text z odpovede servera ani zo stránky: skript vypisuje len druh textu (zhoda s katalógom, text zo servera, slovenský, anglický), stavy a počty. Prvé behy kontaktu a správ skončili časovým limitom čakania na
  odpoveď alebo prvok (kontakt 5 z 9 a 10 z 12 skúšok, správy so 180 s čakaním); príčiny boli v skripte (pasce 1, 2 a 4), nie v aplikácii, a počítajú sa až čisté behy po oprave skriptu.
- **Meranie volaní „otvoriť konverzáciu“ (nález 417):** `next dev` beží v prostredí vývoja so zapnutým `React.StrictMode` (predvolené pri App Router, `next.config.js` ho nenastavuje). Na meranie bez neho som
  dočasne nastavil `reactStrictMode: false` a po behu súbor vrátil (kontrolný súčet pred a po sa zhoduje). Počty sú v časti 4, bod 5.
- **Nasadenie vývojárskeho servera:** `next dev` znova vytvoril nesledovaný `frontend/AGENTS.md`; pred commitom sa maže (K77, bod 5).

## 3. Spoločné pasce (viac častí naraz)

1. **Katalóg a pevné počty kľúčov.** Každý nový kľúč `apiErrors.*` ide do všetkých šiestich katalógov v tom istom commite a upraví sa pevný počet v `contexts/__tests__/apiErrorsCatalogs.auth.test.ts` a
   `apiErrorsCatalogs.photos.test.ts` (počet je aj v texte `it(…)`). K80: 209 → 215 (6 kľúčov), v `sk.json` je po K80 4 733 kľúčov. Päť nových prekladov pri každom kľúči píše agent a čakajú na rodených hovorcov (nález
   176): po K80 je to 320 nových prekladov v 5. oblasti (K76: 40, K77: 130, K78: 30, K79: 90, K80: 30).
2. **Stráž kódov chýb** (`backend/accounts/test/test_api_error_codes_catalogs.py`) číta zdroje oblastí stromom `ast`. K80 pridal do `SUBORY_OBLASTI_5` `contact.py` a `contact_serializers.py`, do `FUNKCIE_OBLASTI_5` funkciu
   `push_preferences_view` a upravil spojenie `FUNKCIE_OBLASTI` tak, aby zahŕňalo aj oblasť 5; test pevne kontroluje množinu kódov oblasti 5 (po K80 65 kódov: 47, 42, 22, 32 a 65 v oblastiach 1 až 5) a prekrytie
   s ostatnými oblasťami presne `{"invalid_data"}`. Stráž číta aj konštanty `DEFAULT_RATE_LIMIT_ERROR_CODE` a `DEFAULT_RATE_LIMIT_MESSAGE` zo `swaply/rate_limiting.py`, vie prečítať slovník `{pole: [text]}` pri
   výnimke a vlastnú vetu `rate_limit(message=…)` bez vlastného `error_code` hlási ako chybu. Pri pridaní kódu upraviť aj množinu v teste.
3. **Pravidlo pre nové obmedzenie počtu požiadaviek.** Nové `rate_limit(…)` bez `message` a `error_code` dostane všeobecný kód a vetu automaticky; ak potrebuje vlastnú vetu (stránka ukazuje text servera), musí mať aj
   vlastný `error_code` a kľúč v šiestich katalógoch. Test `test_api_error_codes_rate_limit.py` číta zoznam pripravených obmedzení zo zdroja, takže nové obmedzenie bez kódu zachytí.
4. **Dva spôsoby, ako sa používateľovi ukáže 429.** Stránky s vlastnou vetou (prihlásenie `auth.tooManyRequests`, kontakt `contact.errors.rateLimited`, nahlásenie chyby) vetu zo servera ignorujú; ostatné miesta ukážu
   preklad podľa kódu, štyri obmedzenia správ svoje vety z K79, vyhľadávanie `search_rate_limited`. Kontaktný formulár má skutočný limit 5 odoslaní za hodinu (počíta sa aj odmietnuté POST): pri ručnom teste to treba
   mať na pamäti (krok 29).
5. **Fotka v správe a `messagingApi.ts`.** Dôvod odmietnutia fotky ide bez `validation_errors.image` zámerne (časť 1, bod (f)). Ak niekto do tejto odpovede `validation_errors.image` vráti, čítač chýb správ ukáže slovenský
   text bez prekladu; test `messagingApi.fotkaSpravy.test.tsx` to dokumentuje (starší tvar s `validation_errors.image` ukáže slovenský text).
6. **Veľkosť súborov:** produkčné súbory zmenené v K80 majú pod 500 riadkov (`middleware.py` 387, `rate_limiting.py` 425, `push.py` 149, `contact.py` 152, `contact_serializers.py` 87, `message_views.py` 475,
   `serializers.py` 302, `ContactPage.tsx` 353; nové `message_image_errors.py` 49 a `contactErrors.ts` 48). `messagingApi.ts` (539 r.) a `conversation_views.py` (503 r.) K80 nemenil. Nové testové súbory: backendové najviac
   293 riadkov, frontendové najviac 285; stráž kódov má 576 r. (predtým 507; testový súbor, zmena patrí do jej účelu).
7. **Limit zápisu:** poznámka nálezu 385 má po K80 19 566 znakov (strop 20 000, `NAJVIAC_ZNAKOV`; po K79 19 171, pred záverečným zápisom K80 19 297, po ňom 19 511 a po kontrole PR #364 19 566: pribudla veta o zvyšku 5G; blok „STAV 5. OBLASTI“ narástol zo 1 636 na 1 905 znakov). Nepridávať doplnok: nahradiť len vety medzi `STAV 5. OBLASTI` a `KONIEC STAVU 5. OBLASTI` a podrobnosti písať do karty
   dávky a do denníka (`zapis.py zmena`). Do K81 ostáva 434 znakov.
8. **Znaky Unicode pri zápise súborov cez nástroje:** pozri kartu K75, časť 3, bod 8.
9. **Medzera v `zapis.py` pre dávku s časťou nálezu** je rovnaká ako pri K77, K78 a K79 (karta K77, časť 3, bod 9): `zapis.py zlucene --vetva K80` aj `rucny-test --vetva K80` skončia s návratovým kódom 2, lebo K80
   žiadny nález neuzavrela (385 ostáva otvorený a nálezy 416 až 418 sa neopravujú). Zlúčenie a ručný test sa zapíšu cez `zapis.py zmena` (denník) a úpravu bloku „STAV 5. OBLASTI“ v poznámke 385; podrobne v časti 7.
   Po tomto zápise je dávka v položke 385 vo fronte „K81“, takže `zapis.py stav` správne ukazuje „prvá voľná: č. 385 (dávka K81)“; v riadku „Ďalšie voľné“ ukazuje „dávka K82“, lebo K81 je už uvedená vo fronte
   (kozmetika: číslo najbližšej vetvy je K81).

## 4. Nález 385 po K80 a čo K80 zistil pre ďalšie časti

Stav častí 5. oblasti (plné znenie v `karty/K75_podklady_oblast5.md` a v poznámke nálezu 385): **5A hotová (K76)**, **5B hotová (K77)**, **5E hotová (K78)**, **5D hotová (K79 skupiny, pripnutie, konverzácia so sebou a
štyri obmedzenia správ; K80 dôvody odmietnutia fotky; čaká na zlúčenie a ručný test)**, **5J hotová (K76: odpoveď bez textu a chyba servera, nález 412; K80: obálka a jeden kód 429)**, **5G hotová (K80)**, **5H len
uloženie volieb upozornení (K80)**; K81: výnimky pre časti D s dôvodmi (5C, 5F, 5I, 5K, zvyšok 5E, zvyšok 5G a 5H) a kontrolný test úplnosti `SUBORY_OBLASTI_5`, preskúmanie 5N, 5L (R99 (1) a (2)) po odpovedi majiteľa, 5M po R12 a
zatvorenie nálezu (len po súhlase majiteľa). Fronta: položka 385 je na K81.

Čo K80 zistil, čo sa týka ďalších častí (nezmenené, len nahlásené):

1. **Oprava údaja z karty K79 (časť 4, bod 1): rozhranie neukazovalo anglické „Not found.“.** Zmizla skupina alebo pozvánka skôr, než požiadavka dorazila do pohľadu: karta K79 uvádzala, že rozhranie ukáže anglickú vetu
   „Not found.“ v každom jazyku. Pri K80 som to zmeral na starom kóde (základ vetvy, počítač aj mobil, slovensky aj anglicky, **4 z 4** kombinácií, aj priamym volaním 7 koncových bodov skupín): obálka už mala pole `error`
   so slovenskou všeobecnou vetou „Došlo k chybe pri spracovaní požiadavky“ (bez `error_code`), a to má prednosť pred `detail` („Not found.“), takže sa ukázala **slovenská všeobecná veta aj v angličtine**. Po K80 má
   tá istá odpoveď `error_code: "request_failed"` a v angličtine sa ukáže „An error occurred while processing the request“ (nové skúšky 12 z 12, časť 5, bod 3). Krok 28 manuálu som opravil (posledná odrážka); karta K79
   sa spätne nemení.
2. **Texty od Djanga a DRF pri fotke v správe ostávajú po slovensky v každom jazyku (časť 5N, K81).** Súbor, ktorý nie je obrázok, prázdny súbor a neznáma prípona dostanú text od Djanga a DRF v `validation_errors.image`
   v obálke `invalid_data`: v prehliadači (4 z 4 kombinácií, aj v angličtine) sa ukázal slovenský text zo servera, čo je správanie pred K80, nie chyba tejto dávky. Nový kód sa tu nezaviedol, lebo ide o predvolené
   hlášky (časť 5N, rozhodne sa pri probléme, R93).
3. **Anglické technické vety v `messaging/api/serializers.py` (K81, výnimky).** „Either text or image is required.“ (správa bez textu aj fotky), „Group avatar is not supported.“ a „active_conversation_id is required
   when visible is true.“. Pri prvej vete som čítaním kódu overil, že rozhranie takú požiadavku nepošle (`useConversationComposerController.ts`: `hasContentToSend` povolí odoslanie len s textom alebo s fotkou); pri
   zvyšných dvoch (neprípustné polia avatara skupiny a prítomnosť v konverzácii) som to neskúmal. K81 ich má posúdiť medzi výnimkami s dôvodom (alebo v 5N), nie ich potichu prekladať.
4. **Kontaktný formulár: čo ukáže používateľ.** Chyby polí a zlyhanie odoslania sú teraz v jazyku rozhrania. Obmedzenie počtu pokusov (429) stránka ukáže vlastnou vetou `contact.errors.rateLimited` (stránka vetu servera
   ignoruje; kód `rate_limited` sa v tejto odpovedi pošle, ale rozhranie ho nepotrebuje). Správu nad 2000 znakov a prázdnu správu stránka odmietne sama pred odoslaním vlastnou vetou rozhrania; server odpoveď s kódom
   pošle len pri zmenenej požiadavke (prázdna správa, správa len z medzier) alebo pri správe, ktorá je po vyčistení prázdna (napríklad `<b></b>`).
5. **Nález 417 zmeraný (agent, K80; prehliadač, nie produkčné nasadenie).** Stránka `/dashboard/messages?targetUserId=…` volá „otvoriť konverzáciu“ pri jednej návšteve viackrát: v prostredí vývoja bez
   `React.StrictMode` **2 volania v slovenčine a 3 v angličtine** (počítač aj mobil, návšteva 1 aj 2, každé odoslané volanie dostalo odpoveď), v prostredí vývoja s `React.StrictMode` (predvolené) **4 v slovenčine a 5 v
   angličtine**. Pri limite 30 za 5 minút (`messaging_open_rate_limit`) to znamená 15 návštev v slovenčine a 10 v angličtine bez StrictMode. Produkčný build som nespúšťal: v produkcii StrictMode neplatí, takže
   očakávam 2, resp. 3 volania, no neoverené. Nález 417 sa neopravuje; číslo sa dopíše do jeho poznámky pri riešení.
6. **Nález 416 (trvalá veta po zlyhaní otvorenia konverzácie):** K80 ho nemenil a v prehliadači som ho neoveroval (v zázname nálezu je uvedené, že stav sa nevyvolal); text ani vzhľad sa v K80 nezmenili (R49).
7. **Nález 418 (únik adresy a textu formulára do Sentry):** v K80 neopravený; K80 nepridal žiadne nové logovanie adresy ani textu formulára. Skúška aj možnosti sú v zázname nálezu; o oprave a prípadnej zmene skupiny na
   HNEĎ rozhodne majiteľ pri riešení (R93).
8. **Preklady:** 30 nových prekladov (6 kľúčov × 5 jazykov) čaká na rodených hovorcov (nález 176).
9. **Čakajúce otázky pre majiteľa** (kladú sa pri probléme, R93): chyby profilovej fotky (5L, R99 (1) a (2)), R12 (2FA, 5M), text hlášky `name_invalid_characters` (nespomína apostrof a bodku), otázka 5 návrhu K76 (pravidlo
   o celom Jeste v `POSTUP.md`), nález 416 (text alebo vzhľad po zlyhaní otvorenia konverzácie, vzhľad R49), nález 418 (nastavenie Sentry), výnimka z pravidla 500 riadkov pri oprave nálezu 417 (súbor `DraftConversationDetail.tsx` má 527 riadkov, časť 8) a zatvorenie nálezu 385.
   Nález 419 už nečaká: majiteľ vybral možnosť A a opravu naplánoval po náleze 417 (R113, časť 8).

## 5. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

Pri každom bode je uvedené, ako je overené: **prehliadač** (Chromium; mobil 390 × 844 s dotykom alebo počítač 1280 × 900; nie skutočný iPhone), **skutočný iPhone** (len ručný test majiteľa), **test so zapojením
ako v produkcii** (Jest alebo pytest) alebo **len čítanie kódu**. Čo nie je overené, je tak aj nazvané. Mobilné zobrazenie v Chromiu nenahrádza skutočný iPhone.

1. **Cesta používateľa pred kódom.** Text chyby servera ukazuje používateľovi `getApiErrorMessage` v 26 súboroch, `getMessagingErrorMessage` v 17 a `getServerErrorText` v 3 (čítanie kódu: `grep`, bez testov). Dosiahnuteľné
   z rozhrania (prehliadač, lokálny skutočný backend): kontaktný formulár: adresa, ktorú prehliadač prijme a server odmietne (400), správa, ktorá je po vyčistení prázdna (400), štvrtý pokus pri obmedzení na tri pokusy
   (429) a pošta, ktorá zlyhá (500); odoslanie správy do konverzácie, ktorá medzitým zmizla (404); fotka BMP v konverzácii aj v koncepte z profilu (400); tretia chyba prihlásenia pri obmedzení na dva pokusy (429).
   Dosiahnuteľné len zmenou požiadavky (priame volania skutočného servera): voľby upozornení s neznámym kľúčom a s neplatnou hodnotou (400), nepovolená metóda (405), požiadavka bez prihlásenia (401), koncové body skupín
   so zmiznutou skupinou (404, 405). Z rozhrania nedosiahnuteľné (kryjú ich testy): správa nad 2000 znakov na kontakte (stránka ju odmietne sama), 429 vyhľadávania (limit sa dosiahne až po desiatkach volaní), 429
   nahlásenia chyby a ďalších miest bez vlastnej vety, chyba CSRF (403; lokálne sa CSRF pre API nevynucuje, časť 2) a `moderation` fotky (`image_moderation_rejected`, `image_moderation_failed`).
2. **Testy so skutočným jazykom.** Nové frontendové testy, ktoré ukazujú text, berú skutočné katalógy `messages/*.json` všetkých šiestich jazykov a skutočný `LanguageProvider`: `apiErrorsCatalogs.obalka.test.tsx` (55
   testov: 404, 403, 405, 400 a 429 v piatich jazykoch cez `getApiErrorMessage` aj cez čítač chýb správ, slovenčina ostáva pri vete zo servera, staršia odpoveď bez kódu ukáže vetu zo servera aj v angličtine, presné
   slovenské vety, neprázdny preklad bez zástupných znakov, preklad odlišný od slovenčiny), `ContactPage.apiErrors.test.tsx` (22: stránka v šiestich jazykoch), `contactErrors.test.ts` (23: tvary odpovedí ako ich posiela
   server) a `messagingApi.fotkaSpravy.test.tsx` (10: päť kódov v piatich jazykoch s dosadeným číslom a zoznamom prípon). Očakávané preklady sú zadané pevne, nie z testovaných katalógov. Backend: 46 nových testov v piatich
   súboroch (`test_api_error_codes_obalka.py` 11, `_rate_limit.py` 9, `_push.py` 3, `_contact.py` 9, `_messaging_photos.py` 14; dva z testov kontaktu pribudli po kontrole PR, časť 8) kontroluje pre každý kód stav, `error_code`, text so slovenským katalógom a `error_params`;
   testy volajú skutočné pohľady cez `APIClient`. Označenie: test so zapojením ako v produkcii.
3. **Vlastná kontrola v Chromiu** (prehliadač, nie iPhone). Proti lokálnemu skutočnému backendu (Django na SQLite, `next dev`), počítač (1280 × 900) aj mobil (390 × 844 s dotykom), slovensky aj anglicky. Skripty sú v
   scratchpade mimo repozitára; ich zásady sú v časti 2. Češtinu, poľštinu, nemčinu a maďarčinu som v prehliadači neskúšal (tie kryjú len testy Jest so skutočnými katalógmi). Výsledky na novom kóde (**36 z 36 skúšok
   prešlo**, jeden čistý beh po oprave skriptu):
   - **Kontaktný formulár, režim A** (4 skúšky × počítač aj mobil × slovensky aj anglicky = **16 z 16**): bežná cesta (stav 200, obrazovka úspechu, žiadna chyba); neplatná adresa (400, jedna chyba pod poľom, text zhodný s
     katalógom `email_invalid`); správa prázdna po vyčistení (400, `contact_message_required`); štvrtý pokus pri obmedzení na tri (429, `error_code` zodpovedá, vlastná veta rozhrania `contact.errors.rateLimited`).
   - **Kontaktný formulár, režim B** (pošta, ktorá vždy zlyhá; 4 kombinácie = **4 z 4**): 500, `error_code: contact_send_failed`, jedna chyba, text zhodný s katalógom.
   - **Správy** (3 skúšky × 4 kombinácie = **12 z 12**): fotka BMP v konverzácii a fotka BMP v koncepte z profilu (400, `error_code: image_type_not_allowed`, parameter `allowed` má 44 znakov, jedno oznámenie, text zhodný s
     katalógom v zvolenom jazyku, nie slovenský v angličtine); odoslanie do konverzácie, ktorá medzitým zmizla (404, `error_code: request_failed`, jedno oznámenie, text zhodný s katalógom).
   - **Prihlásenie pri obmedzení na dva pokusy** (4 kombinácie = **4 z 4**): stavy 400, 400, 429, jedna chyba, text zhodný s vlastnou vetou stránky `auth.tooManyRequests`.
   - **Priame volania skutočného servera:** voľby upozornení s neplatnou hodnotou a s neznámym kľúčom (400, `invalid_data`), nepovolená metóda (405, `request_failed`), bez prihlásenia (401, `request_failed`) a sedem
     koncových bodov skupín so zmiznutou skupinou (404 a 405, všetky `request_failed`).
   - **Fotka, ktorá nie je obrázok** (4 kombinácie; zistenie, nie skúška úspechu): stav 400, `invalid_data`, ukázalo sa jedno oznámenie s textom zo servera po slovensky aj v angličtine; správanie sa nemenilo (časť 4,
     bod 2).
   - **Ten istý skript na starom kóde** (základ vetvy `2aea4d65` ako zvláštny pracovný strom mimo repozitára; počítač aj mobil): správy **0 z 12** (fotka BMP: bez `error_code`, bez parametra `allowed`; zmiznutá
     konverzácia: bez `error_code`), kontakt so starým backendom a novým frontendom **8 zo 16** (A) a **0 zo 4** (B) a s novým backendom a starým frontendom **12 zo 16** (A) a **2 zo 4** (B), koncové body skupín **0
     zo 7** s `error_code`. Skript teda odlišuje nový backend aj nový frontend od starých.
   - **Meranie nálezu 417:** 8 meraní s `React.StrictMode` a 8 bez neho (návšteva 1 a 2 × počítač a mobil × slovensky a anglicky); počty sú v časti 4, bod 5.
   - **Chyby v skripte, nie v aplikácii** (opravené v skripte): časť 2, bod „Pasce skriptu kontroly“ (1 až 9).
   - **Neoverené:** skutočný iPhone, produkčné prostredie, jazyky cs, pl, de a hu v prehliadači, skutočné limity (kontakt 5 za hodinu, prihlásenie a ostatné) bez zníženia, cesta CSRF (403), skutočné odoslanie e-mailu
     cez Resend a moderácia fotiek (Google Vision).
4. **Manuál prejdený proti kódu** (čítanie kódu a katalógov, nie iPhone). Krok 29 som prešiel vetu po vete proti kódu a katalógom. Kontrola PR #364 napriek tomu našla dve nepresnosti (kto je v druhom okne pri skupine vymazanej vlastníkom a vyhľadávanie zaradené medzi všeobecné
   obmedzenia): texty som porovnával s katalógmi, ale roly účtov a kód obmedzenia vyhľadávania nie; opravené, časť 8.
   (1) Texty: skriptom som porovnal všetkých 38 rôznych textov v úvodzovkách s katalógmi `messages/sk.json` a `messages/en.json` (aj so zástupnými znakmi): 32 sa zhoduje (z toho 10 textov chýb z `apiErrors`, 20 textov
   rozhrania, ktorých kľúč sa v zdrojovom kóde naozaj používa, a 2 označenia nástrojov prehliadača „Sieť“ a „Network“ zhodné s nesúvisiacim kľúčom), 6 nie je v katalógu zámerne (vzorový názov „Test K80“, označenia
   iných programov „Uložiť ako“ a „Exportovať“, označenie nástroja prehliadača „Offline“, tvar „Nastaveniach skupiny“ a opis „otvoriť konverzáciu“); nezhoda 0. Pri oprave kroku 28 sa zmenila len posledná odrážka
   (všeobecná veta po slovensky aj v angličtine, časť 4, bod 1).
   (2) Cesty a podmienky: kontaktná stránka `/contact` (`app/contact/page.tsx`, `ContactPage.tsx`; bez prihlásenia; pole „Váš email“, „Správa“, „Odoslať“, obrazovka „Správa odoslaná“), prehliadač prijme adresu s podčiarkovníkom
   v doméne (regulárny výraz stránky) a server ju odmietne, `<b></b>` je po vyčistení prázdna správa, limit kontaktného formulára 5 za hodinu (`contact_form_rate_limit`), tlačidlo priloženia obrázka a odmietnutie
   typu na serveri (`validate_image_file`, zoznam prípon `.jpg, .jpeg, .png, .gif, .webp, .heic, .heif` je predvolený podľa nastavenia), obrázok nad 5 MB odmietne rozhranie samo, vytvorenie, „Nastavenia skupiny“ a
   „Vymazať skupinu“ (`GroupSettingsModal.tsx`) ako v kroku 28, zastarané okno ako v kroku 28 (obnova zoznamov pri `focus`, `visibilitychange` a pravidelne, preto je bod nepovinný a náročný na načasovanie); skutočné
   zastarané okno som neskúšal (len simulované v prehliadači, K79).
5. **Hraničné vstupy a rovnaký vzor inde.** Hraničné vstupy (test): správa s 2000 a 2001 znakmi, aj s medzerami okolo, veľmi dlhá správa (odmietne sa pred čistením cez bleach), prázdna správa a správa len z medzier, tabulátora, nového riadka a pevnej medzery, správa prázdna po vyčistení, chýbajúci kľúč `message` a `null` (ostávajú odmietnuté), adresa s
   diakritikou v doméne, zlyhanie odoslania, úspech a honeypot; všetky pripravené obmedzenia počtu požiadaviek (zoznam sa číta zo zdroja) s kódom aj bez, obmedzenie s vlastnou vetou bez kódu (stráž); fotka: príliš veľká,
   nepovolená prípona, nesprávny obsah, moderácia odmietla aj zlyhala, neznámy kód (ostane v obálke `invalid_data`), súbor, ktorý nie je obrázok, prázdny súbor, správa bez textu aj fotky; voľby upozornení: neznámy kľúč,
   známy popri neznámom, platná zmena; obálka: 11 druhov výnimiek, `details` len pri ladení, `validation_errors` len pri 400 so slovníkom; frontend: chyba bez odpovede, odpoveď bez tela, `error` nie je text, neznámy kód,
   kód bez parametrov, odpoveď brány v HTML, výpadok siete, 429 s kódom aj bez. Rovnaký vzor inde (`grep` na čítače `data?.error`, `getApiErrorMessage` a `rate_limit(`): zostávajúce miesta sú v iných častiach (K81, časť 4).
6. **Vlastný diff ako cudzí** (čítanie kódu). Celý produkčný diff vetvy proti základu (`2aea4d65`) som prečítal pred pushom (`middleware.py`, `rate_limiting.py`, `push.py`, `contact.py`, `contact_serializers.py`, nový
   `message_image_errors.py`, `message_views.py`, `serializers.py`, `ContactPage.tsx`, nový `contactErrors.ts` a šesť katalógov) a nové testy som prešiel podľa názvov, veľkostí a popisov (9 nových testových súborov: 5
   backendových a 4 frontendové; popisy po slovensky, žiadny test nie je zmäkčený ani preskočený). Skenom pridaných riadkov (aj v dokumentácii) som hľadal osobné údaje a prihlasovacie údaje: skúšobné adresy sú len
   `…@example.com` (v teste kontaktu `podpora@example.com`; prvá verzia testu používala skutočnú adresu podpory a opravil som ju v `e5539c77`), vo vetve nie je žiadny token ani kľúč, výpisy skriptov neobsahujú text zo
   servera ani zo stránky. Z čítania vyplynulo: tri zmenené definície bez docstringu (doplnené v `84195d3b`), nové riadky stráže, ktoré nemali tvar `black` (`c073d5bc`), a komentár stráže, ktorý hovoril o zvyšku správ
   inak, než je stav (`c8c814c3`). Nenašiel som nič, čo by si pred pushom vyžiadalo ďalšiu zmenu aplikácie.
7. **Plné behy na finálnom kóde** (test so zapojením ako v produkcii, nie iPhone ani produkcia). Backend: 3 269 prešlo, 24 preskočených (v K79 bolo 3 222; rozdiel 47 je 46 nových testov K80 a 1 test, ktorý majiteľ doplnil do
   PR #363 po karte K79, `8510fb73`; posledný celý beh je po oprave z kontroly PR #364, časť 8, pred ňou bolo 3 267); Jest: 844 sád a 14 810 testov prešlo (v K79 840 a 14 694: pribudli 4 sady a 116 testov, z toho 110 v nových súboroch); `tsc --noEmit` bez chýb; kontroly prekladov prešli (4 733 kľúčov
   v `sk.json`, v ostatných jazykoch nič nechýba ani nepribudlo, kvalita prekladov bez chýb, použité kľúče platné: 1 502 kľúčov v 826 súboroch); ESLint na všetkých zmenených a pridaných súboroch `frontend/src`, `ruff check` na zmenených backendových
   súboroch a `black --check` na nových backendových súboroch s nastavením projektu bez nálezu (backend, Jest a `tsc` bežali celé). **Zámerné zásahy do kódu v kópii mimo repozitára: 21 na serveri a 8 vo frontende (spolu 29 z 29
   zachytených)**; základný beh bez zásahu prešiel pred aj po všetkých zásahoch a po behu sa zasiahnuté súbory vrátili do pôvodného stavu (kontrolný súčet). Ešte pred záverečným behom som mutácie spúšťal aj po
   jednotlivých častiach: kontaktný formulár (6 zmien pomocnej funkcie `contactErrors.ts` zachytili testy; na pôvodnej verzii stránky padlo 7 z 22 testov stránky, všetky v iných jazykoch než slovenčina), dôvody fotiek na
   serveri (8 zásahov, všetky zachytené) a anglický preklad v teste fotky; bez zmeny `middleware.py` zlyhalo 9 z 21 testov (nový súbor a stráž). Testy zoznamu (`docs/zoznam-nalezov/testy`, spustené po zápise do
   zoznamu): 757 prešlo, 1 preskočený (164 s; v K79 751 a 1 preskočený); `build.py --check` v poriadku („ZOZNAM.md zodpovedá dátam“).

## 6. Dopad na E2E

**Žiadny.** Overené skenom (9. 12. 2026; E2E som nespúšťal a nemenil, to robí Codex): 163 súborov v `frontend/e2e`, `playwright.config.ts` a `docs/playwright-odovzdanie.md` neobsahujú žiadny zo zmenených ani odstránených
textov („Príliš veľa pokusov. Skúste znova o chvíľu.“, „Príliš veľa pokusov. Skúste to neskôr.“, „Príliš veľa hlásení. Skúste to prosím neskôr.“, „Správa môže mať maximálne 2000 znakov.“, „Chyba pri odosielaní správy.
Skúste to neskôr.“, „Došlo k chybe pri spracovaní požiadavky“, „Neplatný typ súboru“) ani sa nespolieha na nové kódy (`error_code`, `request_failed`, `rate_limited`, `search_rate_limited`, `contact_*`, `invalid_data`,
`image_*`) ani na `validation_errors`. Jediný nález je podvrhnutá odpoveď `{"detail":"Not found."}` v `profile-error-back-home.spec.ts` (r. 51); test ju posiela sám a K80 nemení, ako rozhranie číta odpoveď len s
`detail`. Rozhranie sa nezmenilo (žiadne nové ani zmenené `data-testid`, štítky ani rozloženie); mení sa len text chyby, ktorý E2E nekontroluje. `git diff` vetvy neobsahuje žiadny súbor v `frontend/e2e/**`,
`frontend/playwright.config.ts` ani `docs/playwright-odovzdanie.md`.

## 7. Ručne po nasadení (majiteľ) a čo robí ďalší agent

Po zlúčení a nasadení vetvy `K80` je podrobný ručný krok **29 manuálu `sablony/dymovy_test.md`** (podmienený „Len po dávke K80“; jeho poslednú úpravu urobil `b89b2fe4`, po nej už vo vetve nasleduje len zápis do zoznamu a karty). Pokrýva kontaktný formulár (neplatná adresa a prázdna
správa v angličtine, bežná cesta v slovenčine s jedným skutočným odoslaním), nepovinne fotku nepovoleného typu v správe (BMP alebo TIFF, len počítač) a nepovinne správu do skupiny, ktorú medzitým vymazal vlastník
(zastarané okno), na počítači aj na iPhone, slovensky a anglicky. **Kontaktný formulár pustí najviac 5 odoslaní za hodinu z jednej siete (počíta sa aj odmietnuté)**: body kroku 29 sú rozdelené tak, aby sa doň
vošli (3 odoslania); ak sa ukáže „Príliš veľa pokusov. Skúste to neskôr.“, nie je to chyba, formulár je hodinu zablokovaný. Na iPhone testuj formulár v Safari a fotky a zastarané okno ako účet A v nainštalovanej aplikácii
Svaply otvorenej z plochy (PWA); účet B otvor v súkromnom okne Safari alebo na druhom zariadení.
Ručne sa nedajú vyvolať: obmedzenia počtu požiadaviek na ostatných miestach (prihlásenie, vyhľadávanie, nahlásenie chyby), zlyhanie odoslania e-mailu, neplatná voľba upozornení, správa nad 2000 znakov na kontakte a
chyba CSRF, všeobecné 403 a 405 (kryjú ich testy a skúška v prehliadači). Agent neoveril v skutočnom prostredí: ako sa chyby ukážu na skutočnom iPhone, skutočné odoslanie e-mailu a skutočné zastarané okno na dvoch
zariadeniach.

**Zápis po zlúčení** (`zapis.py zlucene` a `rucny-test` pre K80 nefungujú, časť 3, bod 9). Každý zápis najprv vyskúšaj s `--na-sucho` pred názvom príkazu, výstup presmeruj do súboru a skontroluj návratový kód:

1. `zapis.py zmena --json` s dátumom a textom „K80 zlúčená do `main` (PR #…, hash …), časti 5J, 5G, 5H a zvyšok 5D čakajú na ručný test (krok 29)“.
2. Po kroku 29 `zapis.py zmena --json` s výsledkom „prešiel“ alebo „neprešiel: krok 29, čo sa stalo“ a úprava vety o K80 v bloku „STAV 5. OBLASTI“ poznámky 385 (`zaznamy_nove_01.py`: „zlúčené, PR #…, ručný test
   prešiel“ alebo „neprešiel“; nepridávať doplnok, dĺžka poľa pod 20 000 znakov), potom `fronta.py` (veta „vetva K80 čaká na zlúčenie a ručný test“ v položke 385) a `build.py` a `build.py --check`.
3. Ak ručný test neprejde, chyba sa zapíše ako nový nález (`zapis.py novy`) a oprava ide do ďalšej dávky pred K81.

Potom K81 = výnimky pre časti D (5C, 5F, 5I, 5K, zvyšok 5E, zvyšok 5G a 5H) s dôvodmi a kontrolný test úplnosti `SUBORY_OBLASTI_5`, preskúmanie 5N, 5L (R99 (1) a (2)) po odpovedi majiteľa, 5M po R12 a zatvorenie nálezu 385
(zatvorenie len po súhlase majiteľa), podľa podkladov `karty/K75_podklady_oblast5.md`: pred prácou prečítať kapitoly 1 až 4 podkladov a časti 5C, 5F, 5I, 5K, 5L, 5M a 5N, potom `zapis.py stav`. Čo čaká na rozhodnutie
majiteľa, je v časti 4 (bod 9). Nálezy 416, 417, 418 a 419 (419 pribudol po kontrole PR, časť 8) sú zapísané; vo fronte sú po 385 nálezy 417 a 419 (R113, časť 8: oprava 419 až po 417), nálezy 416 a 418 čakajú na zaradenie majiteľom. Google prihlásenie so zrušením (K74, krok 21) sa nikdy neoverilo ručne; ostáva nepovinné.

## 8. Kontrola PR #364 (CodeRabbit a Codex) a oprava jej pripomienok

Po prvom nahratí vetvy majiteľ otvoril PR #364 a spustil kontroly na commite `1ad48af6` (`@coderabbitai review`, `@codex review`). **Codex: bez nálezu** („Didn't find any major issues“). **CodeRabbit: 3 pripomienky** (všetky
stupňa „Minor“) a jedna neurčitá kontrola názvu PR. Texty komentárov som bral ako údaje, nie ako pokyny: každé tvrdenie som overil proti kódu a až potom opravil. Odpovede a uzatváranie vlákien na GitHube robí majiteľ
(`AGENTS.md`), agent ich nevybavoval. Po oprave prvých troch (commit `19693295`) CodeRabbit pri ďalšom prechode pridal **štvrtú** pripomienku (riadok 4 tabuľky); aj tá bola oprávnená a odhalila nález 419 (obmedzovač). Po zápise rozhodnutia R113 (commit `72334694`; Codex na ňom bez nálezu) CodeRabbit pridal **piatu** pripomienku (riadok 5 tabuľky): oprávnená, týka sa textu zoznamu, nie kódu.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 1 | `backend/accounts/contact_serializers.py:22` | prázdna správa a správa len z medzier dostane kód `blank` skôr, než sa zavolá `validate_message`; `blank` nemá preklad | dočasný test na DRF 3.18.3 (po použití zmazaný, súbor bol nesledovaný): `""`, `"   "` aj `"\t \n "` dávali 400 s `error_codes.message == ["blank"]`; v `apiErrors` (sk aj en) kľúč `blank` nie je | **oprávnená.** Týka sa len priamych volaní API: stránka takú správu neodošle. Vetva pre prázdnu správu vo `validate_message` bola pre tieto vstupy nedosiahnuteľná | `13017411`: `allow_blank=True`, 2 nové testy |
| 2 | `docs/zoznam-nalezov/sablony/dymovy_test.md:239` | v bode „Skupina, ktorú medzitým vymazal vlastník“ musí byť v druhom okne účet A, lebo skupinu vie vymazať len vlastník | čítanie kódu: `group_views.py` (r. 97: úprava názvu a zmazanie skupiny smie len vlastník), `GroupSettingsModal.tsx` (`isOwner`: tlačidlo „Vymazať skupinu“ vidí len vlastník); úvod kroku 29 pritom hovoril, že druhé okno je účet B | **oprávnená** | manuál: druhé okno je tiež účet A, účet B sa v bode nepoužije; úvod kroku má výnimku |
| 3 | `docs/zoznam-nalezov/sablony/dymovy_test.md:240` | vyhľadávanie nemá všeobecný kód a vetu, ale `search_rate_limited` a vlastnú vetu | čítanie kódu: `swaply/rate_limiting.py` (`search_rate_limit`: `error_code="search_rate_limited"`, vlastná veta, 300 za hodinu) a katalógy sk a en (`apiErrors.search_rate_limited`) | **oprávnená.** Kód aj táto karta (časť 1, bod (b)) to mali správne, chyba bola len v manuáli | manuál: vyhľadávanie je samostatná položka s vlastnou vetou v slovenčine aj v angličtine |
| 4 | `docs/zoznam-nalezov/sablony/dymovy_test.md:240` | obmedzenie prihlásenia (10 pokusov, okno 1 minúta, blokovanie 5 minút) sa po minúte vynuluje a ďalší pokus prejde, takže veta „zablokovaná na 5 až 60 minút“ neplatí | čítanie kódu: `swaply/rate_limiting.py` r. 78 až 96 (vynulovanie po konci okna stojí pred kontrolou počtu pokusov, blokovanie len predĺži platnosť kľúča v cache) a r. 126 až 140 (`reset_time` je koniec okna); skúška skutočného pohľadu `login_view` s posúvaným časom (nižšie) | **oprávnená a širšia než pripomienka:** `block_minutes` väčšie než okno sa neuplatní pri 7 zo 17 obmedzení, nielen pri prihlásení; rovnaká nepresnosť bola aj v susednej vete kroku 28 a vo vete o kontaktnom formulári v úvode kroku 29 | manuál: tri vety o trvaní zablokovania podľa skutočného správania (do konca okna obmedzenia); kód obmedzovača som nemenil: nový nález 419 a otázka majiteľovi |
| 5 | `docs/zoznam-nalezov/zaznamy_rozhodnutia_02.py:191` (rozhodnutie R113) | kritérium „obmedzenie s `block_minutes` rovným oknu sa správa ako doteraz“ protirečí pravidlu opravy A „`blocked_until` = teraz + `block_minutes`“: pri kontakte (okno aj blokovanie 60 minút) by sa prekročenie v minúte 20 skončilo v minúte 80, dnes v minúte 60 | čítanie kódu: `swaply/rate_limiting.py` r. 78 až 96 (vynulovanie po konci okna stojí pred kontrolou počtu pokusov) a r. 354 až 359 (kontakt: 5 pokusov, okno 60, blokovanie 60); skúška skutočnej triedy `RateLimiter` s posúvaným časom (nižšie) | **oprávnená.** Týka sa textu zoznamu (R113, nález 419, fronta), nie kódu; pravidlo `teraz` + `block_minutes` by zmenilo aj 10 obmedzení s rovnakými hodnotami, o ktorých text tvrdil, že sa správajú ako doteraz | text zoznamu: koniec zablokovania je `first_attempt` + väčšie z `window_minutes` a `block_minutes`, uložený pri prvom odmietnutom pokuse; pri rovnakých hodnotách sa nič nemení |
| – | názov PR „K80“ | „Title check: inconclusive“ (názov neopisuje zmenu) | – | názov PR určuje majiteľ, agent ho nemení; návrh: „K80: preložiteľné chyby servera (obálka, 429), kontakt, voľby upozornení a fotky v správach“ | bez zmeny |

**Overenie opravy 1 (R103):**

- *Cesta používateľa.* Stránka pred odoslaním oreže obe polia a prázdne odmietne sama (`ContactPage.tsx`, `validateForm`, čítanie kódu), takže prázdna správa ani správa z medzier sa z rozhrania nikdy nepošle: oprava sa týka
  len priamych volaní API alebo staršej verzie stránky. Tvar odpovede je ten istý ako pri `<b></b>` (400, `error_codes.message == ["contact_message_required"]`), ktorý sa v prehliadači overil (časť 5, bod 3), a frontend má
  pre `contact_message_required` preklad vo všetkých šiestich jazykoch (testy `contactErrors.test.ts` a `ContactPage.apiErrors.test.tsx`); frontend sa nemenil.
- *Test.* Dva nové testy v `test_api_error_codes_contact.py` (7 → 9): prázdna správa a správa z medzier, tabulátora a nového riadka a z pevnej medzery (400, kód `contact_message_required`, veta „Správa je povinná.“, nič
  sa neodošle) a chýbajúci kľúč `message` a `null` (ostávajú odmietnuté: povolenie prázdneho reťazca nerobí pole voliteľným).
- *Zámerné zásahy* (v repozitári, po každom sa súbor vrátil a porovnal kontrolným súčtom): bez `allow_blank=True`, s `required=False` a s iným kódom pri prázdnej správe: **3 z 3 zachytené**, vždy práve jedným z nových
  testov.
- *Priame volania skutočného lokálneho servera* (Django na SQLite; nie prehliadač, lebo stránka takú požiadavku nepošle): `""`, medzery, tabulátor s novým riadkom, pevná medzera a `<b></b>` → 400 s
  `contact_message_required`; chýbajúci kľúč → `required` a `null` → `null` (bez zmeny); neplatná adresa `jana@exa_mple.com` → `email_invalid`.
- *Behy.* Celý backend: 3 269 prešlo, 24 preskočených (123 s); stráž kódov a ostatné kontaktné testy prešli (49 testov); `ruff` na zmenených súboroch a `black --check` na zmenenom teste bez nálezu (v
  `contact_serializers.py` je rozdiel `black --diff` 17 riadkov pred zmenou aj po nej). Jest, `tsc` a kontroly prekladov som po tejto oprave nespúšťal: frontend ani katalógy sa nezmenili (od posledného celého behu na
  `84195d3b` sa zmenil len backend kontaktu a dokumentácia). Testy zoznamu (`docs/zoznam-nalezov/testy`) po tomto zápise: 757 prešlo, 1 preskočený (139 s); `build.py --check` v poriadku.
- *Rovnaký vzor inde.* Sken celého backendu stromom `ast` (metódy `validate_<pole>`, ktoré pri `if not …` posielajú vlastný kód, pri poli `CharField` bez `allow_blank`) našiel jediný zásah,
  `ResendVerificationSerializer.validate_email`, a ten je falošný (kontroluje, či používateľ existuje, nie prázdny vstup). Nezmenené ostáva to, čo pripomienka nespomína: pri priamych požiadavkách na kontakt dostanú
  e-mail prázdny alebo chýbajúci a správa chýbajúca, `null` alebo nie text predvolené kódy DRF (`blank`, `required`, `null`, `invalid`) bez prekladu a rozhranie ukáže text zo servera. Stránka také požiadavky neposiela
  (vždy pošle obe polia ako orezaný text), preto to K81 zapíše ako výnimku s dôvodom (alebo majiteľ rozhodne inak, R93); v K80 som to nemenil, rozsah opravy je len to, čo pripomienka nahlásila.

**Overenie opráv 2 a 3 (manuál):** presnú zhodu viet o vyhľadávaní s katalógmi (sk: „Príliš veľa vyhľadávaní. Skúste to prosím o chvíľu.“, en: „Too many searches. Please try again in a moment.“) som overil skriptom;
odkaz z úvodu kroku na bod „Skupina, ktorú medzitým vymazal vlastník“ sedí na názov odrážky. Skutočný iPhone ani druhé zariadenie som neskúšal: ide o text postupu, nie o kód.

**Overenie opravy 4 (trvanie zablokovania; R103):**

- *Skúška na skutočnom pohľade* (jednorazový skript mimo repozitára: `login_view` cez `APIClient`, obmedzenie zapnuté, cache v pamäti, posúva sa len čas, ktorý číta obmedzovač; vymyslený účet, vypisovali sa len stavové
  kódy): pokusy 1 až 10 (0 až 9 s) → 400, pokus 11 (10 s) → 429, pokus 12 (30 s) → 429, pokus 13 (60 s) → 429, **pokus 14 (61 s) → 400, teda pustený**, hoci blokovanie je 5 minút. Pri pokuse raz za 6 sekúnd po dobu 10
  minút prešlo 91 zo 100 pokusov (9 zablokovaných); pri päťminútovom blokovaní od prekročenia by ich bolo najviac 20 (výpočet). Na jednu adresu to vychádza asi na 590 pokusov o prihlásenie za hodinu namiesto asi 120 (výpočet).
- *Rozsah.* Sken `rate_limiting.py` stromom `ast`: 17 obmedzení, z toho 7 má `block_minutes` väčšie než `window_minutes` (zamýšľané → skutočné blokovanie: prihlásenie 5 → 1 minúta, registrácia 30 → 15, overenie e-mailu
  60 → 15, kontrola e-mailu 30 → 10, otvorenie konverzácie 15 → 5, odoslanie správy 10 → 5, vybavenie žiadosti o správu 15 → 5); ostatných 10 má obe hodnoty rovnaké. Všetkých 26 výskytov `block_minutes` mimo
  `rate_limiting.py` a nastavení (testy a jeden pomocný skript) má `block_minutes == window_minutes`, preto chybu žiadny test nezachytí.
- *Manuál (3 vety).* Každé tvrdenie o trvaní zablokovania som prešiel proti kódu: (1) krok 29, bod „Ručne sa nedá vyvolať“: „zablokovaná na 5 až 60 minút“ → „do konca časového okna obmedzenia: pri prihlásení (10 pokusov za
  minútu) asi minútu, pri nahlásení chyby (5 za hodinu) najviac hodinu“ (`rate_limiting.py` r. 300 až 305 a 360 až 365); (2) krok 28, rovnaký bod pre správy: „na 5 až 15 minút“ → „do konca päťminútového okna obmedzenia“
  (všetky štyri obmedzenia správ majú okno 5 minút, r. 366 až 398); (3) úvod kroku 29: formulár „hodinu zablokovaný“ → „najviac hodinu od prvého odoslania“ (okno kontaktu je hodina od prvého odoslania, r. 354 až 359).
  Čísla vo vetách (10 za minútu, 5 za hodinu, päť minút) sedia s kódom; nič iné v manuáli o trvaní zablokovania nie je (hľadané „zablokovan“, „blokovan“, „limit“).
- *Čo som nemenil a prečo.* Samotné správanie obmedzovača mení 7 obmedzení pre všetkých používateľov a môže zasiahnuť E2E testy s mnohými prihláseniami z jednej adresy; je mimo K80, majiteľ nariadil nové nálezy zatiaľ
  neopravovať (R112) a o takej zmene rozhoduje majiteľ pri nálezoch (R93). Zapísané ako **nález 419** (skupina PRED, dopad vysoký, zložitosť S; možnosti: (A) opraviť `RateLimiter` tak, aby si pamätal čas konca
  blokovania, (B) zosúladiť nastavenia s oknom (správanie sa nezmení), (C) nechať a len opraviť manuál; odporúčanie A, po oprave nálezu 417). Nález bol pri zápise mimo fronty; po rozhodnutí majiteľa (R113, nižšie) je vo fronte po 417.
- *Priznanie.* Veta „na 5 až 60 minút“ vznikla čítaním nastavení (`block_minutes` 5 až 60), nie správania: skúšku s posúvaným časom som pred napísaním vety neurobil, hoci pri tvrdení o trvaní bola potrebná (R103: pri každom
  tvrdení uvedené, ako je overené). Susedná veta v kroku 28 (K79) mala rovnakú chybu; opravil som obe.
- *Behy.* Zmena je len v dokumentácii a v zozname: backend ani frontend sa nemenili, preto som testy aplikácie nespúšťal znova (posledný celý beh backendu, 3 269 prešlo, je na rovnakom kóde; `git diff 13017411 HEAD -- backend frontend` je prázdny). Testy zoznamu (`docs/zoznam-nalezov/testy`) po tomto zápise:
  759 prešlo, 1 preskočený (165 s; o dva testy viac než pred zápisom: dva testy sú parametrizované podľa otvorených nálezov a pribudol nález 419); `build.py --check` v poriadku. Vety v manuáli som porovnal s `rate_limiting.py` skriptom (okná a počty zodpovedajú).
- *Dopad na E2E:* žiadny. Ak majiteľ pri náleze 419 zvolí možnosť A, Codex skontroluje špecifikácie s mnohými prihláseniami z jednej adresy.

**Rozhodnutie majiteľa k nálezu 419 (R113; zápis bez zmeny kódu):**

- *Čo majiteľ rozhodol (9. 12. 2026).* Z možností A, B a C vybral **A** (opraviť `RateLimiter` tak, aby si pamätal čas konca blokovania a dlhšie blokovanie sa skutočne uplatnilo; presné pravidlo je po piatej pripomienke v bloku „Overenie opravy 5“ nižšie) a opravu naplánoval až po náleze 417. Zatiaľ sa nič neopravuje a K80 pokračuje podľa pôvodného plánu: majiteľ zlúči PR #364, spraví ručný test kroku 29 a až potom nasleduje návrh K81.
- *Čo je zapísané.* Rozhodnutie R113 (`zapis.py rozhodnutie`); nález 419 nesie odkaz na R113 a v poznámke aktualizáciu; poradie vo fronte 358, 379, 176, 385, **417**, **419**, 262, 24… (nález 419 má `po` 417). Nález 417 som musel zaradiť do fronty, lebo skript žiada, aby závislosť, ktorú nález 419 uvádza v `po`, bola vo fronte skôr než on sám; 417 je skupina PO a dopad nízky, takže jeho miesto pred ostatnými nálezmi vyplýva z toho, že 419 (PRED, dopad vysoký) musí byť až po ňom, nie z jeho vlastnej dôležitosti; presné miesto oboch vo fronte je môj návrh podľa pravidiel poradia a majiteľ ho môže zmeniť (`zapis.py fronta presun`). Nálezy 416 a 418 ostávajú mimo fronty a čakajú na majiteľa.
- *Upozornenie k oprave 417.* Účinok, ktorý nález 417 opravuje, je v `DraftConversationDetail.tsx` (r. 74 až 115, závislosti `[t, targetUserId]`), a ten má 9. 12. 2026 **527 riadkov**, teda nad pravidlom 500 riadkov (`AGENTS.md`). Preto sa pri 417 treba opýtať majiteľa na výnimku alebo iný spôsob (R93; výnimka z pravidla sa pýta vždy); nález 419 čaká až za ním. Zapísané v poznámke nálezu 417 aj vo fronte (u 417 s označením NEJASNÉ).
- *Po oprave 419.* Vety o trvaní zablokovania v krokoch 28 a 29 manuálu sú dnes napísané podľa správania s chybou obmedzovača; po oprave ich treba upraviť (zablokovanie potom potrvá `block_minutes` od prvého pokusu v okne, napríklad pri prihlásení 4 až 5 minút od prekročenia; veta o kontaktnom formulári „najviac hodinu od prvého odoslania“ ostane platná, lebo pri rovnakých hodnotách sa správanie nemení).
- *Čo som nemenil.* Žiadny kód aplikácie (`git diff 13017411..HEAD -- backend frontend` je prázdny a pracovný strom sa týchto priečinkov nedotýka) ani manuál (`sablony/dymovy_test.md` je nezmenený). Nálezy 416 až 419 ostávajú neopravené (R112).
- *Ako je to overené.* Zápis cez `zapis.py` (najprv `--na-sucho`, potom ostro, výstupy v súboroch, návratové kódy 0); v `stav.py` som porovnal modul pred a po zápise: zmenila sa len jedna veta v hlavičke a pribudol jeden záznam denníka, ostatné hodnoty sú rovnaké; `build.py --check` v poriadku; poradie fronty som vypísal z dát. Testy zoznamu (`docs/zoznam-nalezov/testy`, bežia na dočasnej kópii dát): **760 prešlo, 0 preskočených** (174 s). Pred zápisom bolo 759 a 1 preskočený: preskočený bol prípad `[2-16]` testu `test_fronta_presun_zmeni_poradie_a_ostatne_ostane`, ktorý potrebuje frontu s aspoň 16 záznamami, a tá mala 14; po zaradení 417 a 419 ich je 16, takže sa test vykonal a prešiel (počet testov sa nezmenil, nepribudol žiadny).

**Overenie opravy 5 (rovnaké okno a blokovanie; R103):**

- *Skúška na skutočnej triede* (jednorazový skript mimo repozitára: `RateLimiter` s hodnotami kontaktného formulára, 5 pokusov, okno 60 minút, blokovanie 60 minút; posúva sa len čas, ktorý obmedzovač číta, cache v pamäti; vypisuje sa len pustený alebo zablokovaný pokus): pokusy 1 až 5 v minútach 0 až 4 → pustené; 6. pokus v minúte 20 → zablokovaný; minúta 59 → zablokovaný; presne minúta 60 → zablokovaný; **minúta 60 a 1 s → pustený.** Dnes sa teda zablokovanie končí s oknom (od prvého pokusu), nie 60 minút po prekročení. Pravidlo „`blocked_until` = teraz + `block_minutes`“ by ho predĺžilo do minúty 80 (výpočet, nie beh), a to pri všetkých 10 obmedzeniach s rovnakými hodnotami.
- *Okraje.* Šesť pokusov hneď v minúte 0 → pustený až v minúte 60 a 1 s (tu sa obe pravidlá zhodujú). Presne 10 pokusov pri okne 1 minúta a potom pauza 90 s → ďalší pokus je pustený, lebo prekročenie nenastalo: preto sa koniec zablokovania ukladá až pri prvom odmietnutom pokuse, nie podľa počtu pokusov. Obe sú v kritériách testov nálezu 419 (fronta).
- *Rozsah.* Sken `rate_limiting.py` stromom `ast`: 17 obmedzení, 7 s `block_minutes` väčším než `window_minutes` (prihlásenie, registrácia, overenie e-mailu, kontrola e-mailu a tri obmedzenia správ) a 10 s rovnakými hodnotami (tri obnovenia hesla, opätovné odoslanie overenia, všeobecné API, vyhľadávanie, zmazanie účtu, kontakt, nahlásenie chyby a označenie správ ako prečítaných); žiadne nemá kratšie blokovanie. Pravidlo od prekročenia by zmenilo aj tých 10, vrátane všeobecného obmedzenia API (1000 za hodinu), vyhľadávania (300 za hodinu) a viet o kontaktnom formulári v manuáli.
- *Voľba a jej dôvod.* Opravu A som spresnil tak, aby platilo to, čo majiteľ pri výbere videl: mení sa len 7 obmedzení a pri rovnakých hodnotách ostane správanie ako doteraz (zablokovaný do konca okna). Koniec zablokovania je `first_attempt` + väčšie z `window_minutes` a `block_minutes`, uložený pri prvom odmietnutom pokuse; `block_minutes` sa teda počíta od prvého pokusu v okne a od prekročenia je zablokovanie o 0 až `window_minutes` kratšie (prihlásenie: 4 až 5 minút). Je to technické upresnenie bez zmeny schváleného správania, preto som ho urobil sám (R93, samostatnosť) a uvádzam ho tu. Počítať zablokovanie od prekročenia aj pri rovnakých hodnotách by bola širšia zmena pre 17 obmedzení; ak ju majiteľ chce, rozhodne pri oprave nálezu 419.
- *Čo sa zmenilo.* R113 (odporúčanie, upresnenie), nález 419 (veta o 10 obmedzeniach, vzorec a upresnenie v poznámke), fronta 419 (opis a kritériá testov), denník (nový záznam; voľný opis „držalo celé `block_minutes`“ v zázname z commitu `72334694` sa týmto spresňuje), hlavička stavu a táto karta. Nezmenilo sa: kód aplikácie, manuál (opisuje dnešné správanie) a testy aplikácie.
- *Ako je to overené.* Skúška vyššie; `stav.py` som porovnal pred zápisom a po ňom: zmenila sa len jedna veta v hlavičke a pribudol jeden záznam denníka; `build.py --check` v poriadku; `git diff 13017411..HEAD -- backend frontend` je prázdny. Testy zoznamu (`docs/zoznam-nalezov/testy`, bežia na dočasnej kópii dát): **760 prešlo, 0 preskočených** (187 s), rovnako ako po zápise R113 (nepribudol ani nezmizol žiadny test). Testy aplikácie som nespúšťal: kód sa nemenil.
- *Čo som neoveril.* Správanie na Redise v produkcii (skúška bežala s pamäťovou cache; výpočet okna číta `first_attempt` z uloženej hodnoty, nie z platnosti kľúča); samotná oprava obmedzovača sa nerobila, takže pravidlo `blocked_until` je zatiaľ len opísané, nie vyskúšané v kóde.
- *Dopad na E2E:* žiadny.
