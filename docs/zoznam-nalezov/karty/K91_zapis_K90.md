# K91: zápis zlúčenia K90 (PR #374), výsledky ručných testov K89 a K90, mapovanie nálezov 440 až 442 a návrh dávky K91

**Vetva:** `K91` z `main` `2ad9880` (po PR #374, K90). **Agent:** Claude. **Zadanie:** zápis zlúčenia K90, zápis výsledkov ručných testov K89 a K90 (správa majiteľa, 17. 12. 2026), zmapovanie dvoch nových pozorovaní majiteľa (firma sa po premenovaní nenájde podľa nového názvu; iniciály avatara po premenovaní) a návrh dávky K91. **Kód aplikácie sa v tejto vetve zatiaľ nemení**, čaká sa na schválenie návrhu (časť 6).

**Ako čítať túto kartu bez konverzácie:** časť 1 je zápis zlúčenia K90; časť 2 je stav fronty; časť 3 sú výsledky ručných testov; časť 4 mapuje „firma sa po premenovaní nenájde“ (výsledok: rovnaká príčina ako nálezy 440 a 441, nový nález sa nezakladá); časť 5 mapuje iniciály avatara (nový nález 442) vrátane vzťahu k `username` a všetkých miest s iniciálami (nález 443); časť 6 je návrh dávky K91 s rozhodnutiami pre majiteľa (nález 444 a ďalšie možnosti); časť 7 je kontrola po sebe (R103).

## 1. Zápis zlúčenia K90 (PR #374)

PR #374 (`K90` → `main`) je zlúčený (17. 12. 2026 o 08:02 UTC, merge `2ad9880`; overené cez `gh api repos/toon2301/svap/pulls/374` a `git fetch origin main`). Podrobnosti implementácie (nálezy 435 a 439) a všetkých štyroch kôl kontroly PR (CodeRabbit a Codex) sú v karte K90 (`karty/K90_zapis_K89_435_439.md`); táto karta len formalizuje zápis po zlúčení.

Zapísané: `zapis.py zlucene --vetva K90 --pr '#374' --merge 2ad9880 --cas '17. 12. 2026 o 8:02 UTC'` — nálezy 435 a 439 majú `zlucene=True` (`zaznamy_hotove_04.py`, `zaznamy_hotove_05.py`); `zapis.py zmena --json …` — nový záznam denníka (`stav.ZMENY`) a nový stav hlavičky `main` `2ad9880` (po PR #374: K90).

Nálezy 440 (zastarané `first_name` firmy po premenovaní) a 441 (Nástenka nehľadá firmu podľa `company_name`) ostávajú `caka` bez zmeny: obe zapísané ako mimo schváleného rozsahu K90, čakajú na rozhodnutie majiteľa podľa R93. Ručný test kroku 38 dopadol (správa majiteľa 17. 12. 2026): výsledok je v časti 3, nálezy 440 a 441 sa nimi potvrdili (časť 4).

## 2. Stav fronty pri otvorení K91

Pri otvorení tejto vetvy je fronta úplne zablokovaná na majiteľovi – žiadna položka nie je voľná na začatie bez jeho rozhodnutia alebo dodania dát (`zapis.py stav`, 17. 12. 2026):

1. č. 358 – ručné overenie na produkcii (jedno zdieľanie ponuky s textom, kód sa nemení).
2. č. 379 – dopyt len na čítanie v prostredí s dátami (koľko schválených fotiek ponúk má prázdny `approved_key`).
3. č. 176 – kontrola prekladov rodenými hovorcami.
4. č. 262 – samostatné prebratie zobrazovania Nástenky s majiteľom pred etapami B a C (R123).
5. č. 391 – rozhodnutie o správaní opätovného odoslania verifikácie pri neexistujúcom emaile (možnosti A/B/C).

Okrem fronty čakajú aj staršie nálezy na ručný test (424, 425, 427 z K84) a nové 435, 439 z K90; otvorené rozhodnutia R1, R3–R7, R10–R12 bez odpovede majiteľa ostávajú v zozname (časť 6) podľa R93 – „Evidencia“.

## 3. Výsledky ručných testov K89 a K90 (správa majiteľa, 17. 12. 2026)

Majiteľ urobil po nasadení oboch vetiev spoločné ručné testovanie (rozhodnutie R132): **7 testov, 6 prešlo, 1 neprešiel.**

| Dávka | Test | Výsledok | Zariadenie | Ako je zapísané |
| --- | --- | --- | --- | --- |
| K89 | 247 a 248: história vyhľadávania a okamžité zadávanie nového textu | prešlo (opakovane) | počítač | karta a denník; položky 247 a 248 sú `hotove` bez poľa `rucny_test`, `rucny-test` ich neprijme |
| K89 | 256: otvorenie profilu zo zoznamu lajkujúcich na Nástenke | prešlo | počítač | karta a denník (rovnako) |
| K90, krok 38 | premenovanie osobného účtu (nález 435) | prešlo | mobil | `rucny-test` nález 435: `prešiel` |
| K90, krok 38 | Google účet (nález 435) | prešlo | neuvedené | súčasť výsledku 435 |
| K90, krok 38 | relevancia výsledkov (nález 435) | prešlo | neuvedené | súčasť výsledku 435 |
| K90, krok 38 | nález 439: aktualizácia slugu v zozname blokovaných a odblokovanie | prešlo | neuvedené | `rucny-test` nález 439: `prešiel` |
| K90, krok 38 | premenovanie firemného účtu | **neprešlo** | neuvedené | do výsledku 435 sa nezapočítava (pravidlo kroku 38); dôvody sú nálezy 440 a 441 (časť 4) |

- **Nález 440 sa eviduje oddelene od výsledku 435**, ako žiada krok 38: majiteľ potvrdil, že firma premenovaná z „Jozko“ na „Benjamin“ sa podľa pôvodného názvu „Jozko“ stále nájde. `rucny-test` sa pre 440 nepoužíva (je to otvorený nález, nie hotová položka vetvy K90); potvrdenie je poznámka v zázname 440 a táto karta.
- **Nález 441:** to isté premenovanie spôsobilo, že firmu nešlo nájsť podľa nového názvu „Benjamin“ ani po obnovení stránky. Podľa mapovania v časti 4 to nie je samostatný nález, je to príčina nálezu 441 (poznámka v zázname 441).
- Nález 250 (len doplnený test) sa ručne netestuje. K89 sa na mobile podľa správy netestoval; berie sa to ako nevykonané, nie ako zlyhanie.
- Typ účtu, ktorého avatar ukazuje „TE“ pri mene „Martin“, a miesto, kde sa nenašiel „Benjamin“ (Nástenka alebo `/search`), v správe uvedené nie sú. Nič som nedomýšľal, otázky sú v časti 6.3 (otázka 5).

## 4. Mapovanie: firma sa po premenovaní nenájde podľa nového názvu

**Otázka majiteľa:** je „Benjamin“ nenájditeľný z rovnakej príčiny ako nález 440, alebo ide o samostatnú chybu? Samostatný nález sa nemá zakladať, ak je príčina spoločná.

**Výsledok: rovnaká príčina, nový nález sa nezakladá.** Nenájdenie nového názvu je nález 441 (Nástenka nikdy nečíta `company_name`) a nájdenie starého názvu je nález 440 (v `first_name` ostane starý názov). Obe javy vznikajú z toho, že sa pri premenovaní firmy zmení len `company_name`.

### 4.1 Ako je to overené

Jednorazový backendový test (nezapísaný do repozitára; z repozitára bol hneď po behu odstránený): skutočná cesta úpravy profilu `accounts:update_profile` s presne tými kľúčmi, ktoré posiela frontend pri firme (`buildPatchPayload` v `profilePatch.ts`: `company_name`, bez `first_name` a `last_name`), a potom skutočné koncové body vyhľadávania. Vymyslené mená, databáza SQLite (CI beží aj na PostgreSQL; porovnávané polia nezávisia od databázy, presné správanie diakritiky na PostgreSQL som nemeral). Prešli 3 testy.

| Stav firmy | `first_name` | `company_name` | zobrazované meno | Nástenka: starý názov | Nástenka: nový názov | `/search`: starý názov | `/search`: nový názov |
| --- | --- | --- | --- | --- | --- | --- | --- |
| po registrácii „Stary“ | Stary | Stary | Stary | nájde | – | nájde | – |
| po premenovaní na „Novy“ | **Stary** | Novy | Novy | **nájde (440)** | **nenájde (441)** | **nájde (440)** | nájde (cez `company_name`) |

Zmena typu účtu z osoby na firmu s následným premenovaním dá `first_name` „Test“, `last_name` prázdne a `company_name` „Martin“ (to je aj prípad avatara v časti 5).

### 4.2 Prečo vznikne zastaraný `first_name` (overené čítaním kódu)

1. Frontend pri firme `first_name` ani `last_name` neposiela (`shouldIncludeProfilePatchKey` v `profilePatch.ts`), hoci ich `NameModal.tsx` (r. 77) v lokálnom stave synchronizuje. Po obnovení stránky sa vráti stav zo servera, preto problém pretrvá aj po reloade.
2. Backend `normalize_profile_name_fields` (`name_normalization.py`) pri firme ponechá existujúci `first_name` (`first or canonical_company_name`); pri prepnutí osoba → firma navyše zámerne ponechá krstné meno (`carry_display_name_on_type_switch`, chránené testami s návratom späť).
3. Nástenka (`user_term_q` v `search_word_groups.py`) porovnáva len `first_name`, `last_name`, `location` a `district`; globálne vyhľadávanie (`search_global.py`) porovnáva aj `company_name` a `slug`. Obe čítajú aj starý `first_name`.

### 4.3 Ako to zodpovedá pozorovaniu majiteľa

Starý názov sa našiel a nový nie: presne to robí vyhľadávanie v **Nástenke**. Na stránke **`/search`** by sa nový názov mal nájsť. Ak majiteľ hľadal na `/search` a nenašlo sa ani tam, nejde o túto príčinu a potrebujem presné kroky (účet, hľadaný text, miesto). Odpoveď sa overí aj v kroku 39 (časť 6).

### 4.4 Ďalšie dôsledky zastaraného `first_name` (len nahlásené)

- iniciály avatara (nález 442, časť 5);
- oslovenie v e-maile na obnovu hesla (`password_reset_email.py`, r. 117: `user.first_name or "používateľ"`); firma by sa oslovila starým názvom; ide o obsah e-mailu, nezaradil som to;
- vyhľadávanie v správach (`group_candidates.py`, `conversation_search.py`) porovnáva `first_name` aj `company_name`, takže sa premenovaná firma v správach nájde pod starým aj novým názvom; po oprave Nástenky a `/search` to tam zostane (rieši to až oprava zápisu, možnosť B v časti 6, alebo samostatná zmena správ);
- existujúci príkaz `normalize_profile_names` takú firmu len hlási ako konflikt (`first_name` ≠ `company_name`), neopravuje ju.

## 5. Mapovanie: iniciály avatara po premenovaní (nález 442) a všetky miesta s iniciálami (nález 443)

**Pozorovanie majiteľa:** aktuálne meno je „Martin“, avatar bez fotky ukazuje „TE“, na počítači aj na mobile, aj po obnovení stránky. Očakávanie: iniciály z aktuálneho zobrazovaného mena.

### 5.1 Príčina (overené jednorazovým testom Jestu so skutočným `UserAvatar`, 3 testy prešli, súbor z repozitára odstránený)

`UserAvatar.tsx` (`modules/profile/UserAvatar.tsx`, 90 r.) skladá iniciály zo `user.first_name` a `user.last_name` a polia `company_name` ani `user_type` nečíta (to isté `alt` fotky). Meno vedľa avatara sa pri firme skladá z `company_name` (`getProfileDisplayName` v `lib/profileDisplayName.ts`). Po premenovaní firmy je preto meno nové a iniciály zo starého `first_name`.

| Účet | `first_name` | `company_name` | zobrazované meno | iniciály dnes |
| --- | --- | --- | --- | --- |
| osoba po premenovaní na „Martin“ | Martin | – | Martin | MA (správne) |
| firma „Test Firma“, nepremenovaná | Test Firma | Test Firma | Test Firma | TE (správne) |
| osoba prepnutá na firmu, potom premenovaná na „Martin“ | Test | Martin | Martin | **TE (chyba, presne ako pozoroval majiteľ)** |

Z toho: účet „Martin“ s avatarom „TE“ je najpravdepodobnejšie **firemný** (alebo osobný prepnutý na firmu). Pri osobnom účte by sa iniciály po premenovaní zmenili správne. Typ účtu v správe nie je, preto o to žiadam (časť 6.3, otázka 5).

### 5.2 Súvislosť s interným `username`: žiadna

`UserAvatar` `username` nepoužíva (záložný znak je len prvé písmeno e-mailu). `username` je pridelený pri registrácii a nemení sa (pri účte cez Google je to časť e-mailu pred zavináčom, `google_oauth_simple.py`, r. 366), takže premenovanie ho nemení a nezasahuje ani iniciály. Jediné dve miesta v produkčnom kóde, kde sa `username` ešte porovnáva, sú vo vyhľadávaní v správach (nález 444, časť 6).

### 5.3 Všetky miesta, kde sa generujú iniciály

Čítaním kódu je v aplikácii **šesť rôznych pravidiel** v asi 23 súboroch (úplný zoznam je v nálezoch 442 a 443). Zastarané po premenovaní firmy sú **len iniciály v `UserAvatar.tsx`**, lebo ostatné miesta dostávajú meno hotové zo servera:

| Pravidlo | Kde | Zdroj mena | Zastarané po premenovaní firmy? |
| --- | --- | --- | --- |
| 1. obe mená: prvé písmená; len krstné: prvé dve písmená 1. slova; inak e-mail alebo U | `UserAvatar.tsx` (vlastný profil počítač a mobil, cudzí profil, úprava profilu, okno akcií fotky) | `user.first_name`, `user.last_name` | **áno (nález 442)** |
| 2. prvé písmená prvých dvoch slov; jedno slovo = 1 písmeno | `shared/InitialsAvatar.tsx` a 5 kópií (výsledky na `/search`, obľúbení, blokovaní, karta ponuky, zdieľaná správa) | `display_name` zo servera | nie (overené pri `SearchUsersResults.tsx`, `FavoritesModule.tsx`, `BlockedUsersModule.tsx`, `feed_serializers.py`) |
| 3. prvé písmeno prvého a posledného slova, záložné „?“ | `RequestMobileCard.tsx`, `RequestSummaryCard.tsx` | `display_name` zo servera | nie |
| 4. dvoj- a viacslovné: prvé písmeno prvého a posledného; jedno slovo: dve písmená | `ReviewCard.tsx`, `NotificationItem.tsx`, `OfferReviewsMobile.tsx`, `addReviewModalShared.ts` | `reviewer_display_name`, `actor.display_name` | nie; **výnimka:** meno prihláseného používateľa v okne „Pridať recenziu“ sa skladá z `first_name` a `last_name` alebo e-mailu (nález 272) |
| 5. dvoj- a viacslovné: prvé písmená prvých dvoch slov; inak prvé dva znaky | `modules/search/utils.ts` (výsledky vyhľadávania v Nástenke) | `u.display_name` zo servera | nie |
| 6. jedno písmeno `(name \|\| 'U').slice(0, 1)` | správy (8 súborov) a `MobileTopBar.tsx` (meno partnera konverzácie) | meno zo servera | nie |
| (nepoužívané) | `modules/ProfileAvatar.tsx` | – | mŕtvy kód (nález 239) |

Rovnaké meno dáva na rôznych miestach rôzne iniciály („Martin“ → „MA“ v profile a v upozorneniach, ale „M“ v správach); zjednotenie je zmena vzhľadu, preto je zapísané ako samostatný nález 443 (PO, nízky dopad) a nerieši sa bez schválenia (R49, R126).

## 6. Návrh dávky K91 (kód sa nemení, kým majiteľ návrh neschváli)

### 6.1 Odporúčaný rozsah (možnosť A): nálezy 440, 441, 442 a 444 v jednej dávke

Je to bezpečné a technicky odôvodnené: backend (vyhľadávanie) a frontend (avatar) sú nezávislé časti kódu, každá zmena je samostatný commit s vlastnými testami, žiadna nemení ukladanie údajov, nič sa nemigruje a výzor sa pre doteraz správne prípady nemení. Spoločný je len koreň (zastaraný `first_name` firmy), ktorý oprava číta, ale neprepisuje.

| # | Nález | Čo sa zmení | Súbory (návrh) | Overenie |
| --- | --- | --- | --- | --- |
| 1 | 440, 441 | spoločný predikát mena podľa typu účtu: firma sa hľadá podľa `company_name`, osoba podľa mena a priezviska, mesto a okres pre oboch; Nástenka ho používa | `backend/accounts/views/search_word_groups.py` (90 r.) | nový súbor testov: skutočné premenovanie firmy, hľadanie nového a starého názvu; osoba bez zmeny |
| 2 | 441 | relevancia v Nástenke: zhoda v názve firmy má rovnaký význam ako zhoda v mene | `backend/accounts/views/dashboard_views/search.py` (443 r.) | test poradia výsledkov |
| 3 | 440, 441 | globálne vyhľadávanie používa ten istý predikát; relevancia mena podľa typu; `slug`, mesto, okres bez zmeny | `backend/accounts/views/search_global.py` (300 r.) | test zhody oboch vyhľadávaní pre rovnaké zadanie |
| 4 | 444 | správy: z výberu členov skupiny a zo zoznamu konverzácií sa odstráni zhoda podľa `username` (radenie podľa `username` nahradí `id`) | `backend/messaging/api/group_candidates.py`, `conversation_search.py` | backendové testy: ani `username`, ani časť e-mailu nenájde účet, meno áno |
| 5 | 442 | nová funkcia iniciál: dnešné pravidlo `UserAvatar` ostane, ale firma berie `company_name` (záložne `first_name`) | nový súbor `frontend/src/lib/profileInitials.ts` | nový súbor testov so slovenskými popismi |
| 6 | 442 | `UserAvatar.tsx` ju volá a `alt` sa skladá cez `getProfileDisplayName`; rovnaký `alt` pri zväčšenej fotke v `SearchUserProfileModule.tsx` (r. 171, 231) | `UserAvatar.tsx` (90 r.), `SearchUserProfileModule.tsx` (246 r.) | nový súbor testov, existujúci `UserAvatar.test.tsx` ostane nezmenený a musí prejsť |
| 7 | zápis | hotové 440, 441, 442, 444 (a prípadne 239), karta, krok 39 manuálu, denník | `docs/zoznam-nalezov/` | `build.py --check`, testy zoznamu |

**Overenie (R103), ktoré by som urobil:** mutácie (zámerne pokazené predikáty a iniciály, test musí zlyhať), celý backendový beh vrátane existujúcich testov vyhľadávania, celý Jest, `tsc`, ESLint, `ruff`, `black`, kontroly prekladov, `next build`, kontrola v Chromiu so skutočným backendom (vyhľadanie firmy po premenovaní, iniciály vlastného a cudzieho profilu, šesť jazykov, svetlý a tmavý režim, šírky 320 až 1440 px). R126: vzhľad sa nemení; šesť kontrol zapíšem ako „nenájdené“ alebo „nájdené a opravené“ s dôkazom. Skutočný iPhone nenahradím, patrí do kroku 39.

**Dopad na E2E: žiadny.** `grep` v `frontend/e2e` nenašiel `company_name`; zhody na „initials“ sú len funkcia `openInitialSearch`. Špecifikácie nehľadajú firmu podľa názvu ani nemerajú iniciály avatara. V `e2e` nie je hľadanie v správach (výber členov skupiny, zoznam konverzácií). `search-panel-matching.spec.ts` používa `username` vlastného účtu pri vyhľadávaní v paneli Nástenky; to je už nahlásené v karte K90 (oblasť Codexu).

### 6.2 Riziká a ako ich krotím

| Riziko | Opatrenie |
| --- | --- |
| Zmena zasahuje hlavné vyhľadávanie | jeden spoločný predikát pre Nástenku aj `/search` (menej rozdielov), test zhody oboch, celé existujúce testy vyhľadávania, mutácie, krok 39 |
| Staršie firemné riadky s prázdnym `company_name` by prestali byť nájditeľné podľa mena | predikát pre firmu bez `company_name` použije `first_name` a `last_name` ako dnes (nulová regresia, žiadny príkaz na produkcii); ak chcete prísne správanie, napíšte |
| Firma po prepnutí z osoby: `company_name` = celé osobné meno | hľadanie krstného mena aj priezviska ju nájde (dnes ju Nástenka nájde len podľa krstného) |
| `UserAvatar` ide na šiestich živých obrazovkách | pre osoby sa pravidlo nemení, maticový test; existujúce testy ostávajú nezmenené |
| `alt` fotky: pri prázdnom mene dnes „ “, po oprave `username` | je to zlepšenie čitateľa obrazovky; existujúce očakávania „John Doe“ ostávajú |
| `UserAvatar` berie typ z uloženého `user.user_type`, meno z `accountType` v dashboarde (synchronizovaný s `user.user_type`, `useDashboardState.ts`, r. 362) | či existuje neuložené prepnutie typu s odchýlkou, neoverujem čítaním, overím v Chromiu pri implementácii |

### 6.3 Čo od vás potrebujem (R93: možnosti, odporúčanie, súvisiace nálezy)

1. **Oprava 440 a 441** (súvisí: 442, 444, e-mail pri obnove hesla):
   - **A (odporúčam):** oprava čítania, vyhľadávanie podľa zobrazovaného mena (opísané v 6.1). Bez zmeny ukladania a bez dát na produkcii.
   - **B:** oprava zápisu: pri úprave firmy zosúladiť `first_name` s `company_name` + jednorazový príkaz na existujúce riadky. Dotýka sa prepínania osoba ↔ firma (testy s návratom späť) a produkčných dát (záloha, spustenie príkazu).
   - **C:** A aj B naraz. Čisté dáta, ale väčší dosah; neodporúčam v jednej dávke.
2. **Iniciály (442), súvisí: 443, 272, 239:**
   - **A (odporúčam):** pravidlo písmen ostáva, mení sa len zdroj (firma z `company_name`). Vzhľad pre doteraz správne prípady sa nemení.
   - **B:** zjednotiť všetkých šesť pravidiel v celej aplikácii (nález 443): mení vzhľad asi na 23 miestach, patrí do samostatného kola a schválenia podľa R49.
3. **Nález 444** (vyhľadávanie v správach podľa `username`): odporúčam zaradiť do K91 (dva riadky a testy, nezávislé od ostatných). Alternatíva: samostatné kolo.
4. **Voliteľné prídavky do K91 (bezpečné, ale vyžadujú váš súhlas):**
   - **239:** zmazať tri nepoužívané komponenty (`ProfileEditForm.tsx`, `ProfileAvatar.tsx`, `AvatarActionsModal.tsx`), 4 testy a 3 výnimky v `jest.config.js`. Súvisí s avatarmi (`ProfileAvatar.tsx` má vlastné pravidlo iniciál). Odporúčam zaradiť; overenie rovnaké ako pri nálezoch 420 a 422 (importy, `tsc`, `build`, celý Jest). Mazanie je len s vaším súhlasom.
   - **272:** meno prihláseného používateľa v okne „Pridať recenziu“ (firma dostane e-mail). Treba jednorazovú výnimku z pravidla 500 riadkov pre `RequestsDesktop.tsx` (612 r.) a `RequestsMobile.tsx` (671 r.) s podmienkou „počet riadkov sa nezvýši“. Neodporúčam do K91 (iný modul, vlastný ručný test), skôr K92.
   - **Nezaraďujem:** 443 (vzhľad), 437 a 438 (spoločný mechanizmus Nástenky), 433 (výnimka pre `DashboardContent.tsx`), oslovenie v e-maile o obnove hesla (zmena obsahu e-mailu), starý názov firmy vo vyhľadávaní v správach (rieši B).
5. **Otázky na vás (bez nich neviem mapovanie uzavrieť):**
   - Bol účet, ktorého avatar ukazuje „TE“ pri mene „Martin“, **firemný** (alebo osobný prepnutý na firmu)? Predpokladám firmu (časť 5.1).
   - Kde ste nenašli „Benjamin“: **v Nástenke** alebo na stránke **`/search`**? Predpokladám Nástenku (časť 4.3).

### 6.4 Ručný test kroku 39 (návrh, doplním do `sablony/dymovy_test.md` až pri implementácii)

1. **Firma po premenovaní:** premenujte firemný účet na úplne nový názov (ktorý sa nezhoduje s mestom ani okresom). V Nástenke aj na `/search` hľadajte **nový** názov: účet sa nájde. Hľadajte **starý** názov: účet sa nenájde.
2. **Avatar bez fotky:** firemný účet bez profilovej fotky: iniciály vlastného profilu (počítač aj mobil) podľa nového názvu; ako divák otvorte profil tej firmy: rovnaké iniciály. Osobný účet bez fotky: iniciály ako doteraz. Účet s fotkou sa nemení.
3. **Správy (nález 444):** pri výbere členov skupiny a v zozname konverzácií zadajte časť e-mailu alebo technického mena účtu: nenájde sa; zadajte meno: nájde sa.
4. **Iba na iPhone (nepovinné):** to isté pri iniciálach vlastného profilu v tmavom režime a v angličtine.

## 7. Kontrola po sebe (R103): čo je overené a čo nie

**Cesta používateľa pred kódom.** Vychádzam z dvoch pozorovaní majiteľa (firma „Jozko“ → „Benjamin“; avatar „TE“ pri mene „Martin“). Obe som reprodukoval nad skutočnou cestou úpravy profilu, nie nad ručne zostavenými údajmi.

| Tvrdenie | Ako je overené |
| --- | --- |
| po premenovaní firmy ostane `first_name` starý, `company_name` nový a zobrazované meno nové | jednorazový backendový test nad skutočným `PATCH accounts:update_profile` s kľúčmi, ktoré posiela frontend (3 testy prešli, SQLite) |
| Nástenka nájde starý a nenájde nový názov; `/search` nájde starý aj nový | ten istý test nad skutočnými koncovými bodmi vyhľadávania |
| iniciály „TE“ pri firme po premenovaní, „MA“ pri osobe, „TE“ pri nepremenovanej firme „Test Firma“ | jednorazový test Jestu so skutočným `UserAvatar` (3 testy prešli) |
| ostatné miesta s iniciálami berú meno zo servera | čítanie kódu: `SearchUsersResults.tsx`, `FavoritesModule.tsx`, `BlockedUsersModule.tsx`, `SearchResults.tsx`, `RequestMobileCard.tsx`, `RequestSummaryCard.tsx`, `ReviewCard.tsx`, `OfferReviewsMobile.tsx`, `NotificationItem.tsx`, `feed_serializers.py`; meranie v prehliadači nie |
| `username` sa v produkčnom kóde porovnáva už len v správach | hľadanie `username` v `backend` (dve miesta v `messaging/api`) |
| dopad na E2E je žiadny | hľadanie v `frontend/e2e`: žiadny `company_name`, žiadne hľadanie v správach; zhody na „initials“ sú len `openInitialSearch` |

**Čo som neoveril.** Správanie diakritiky a `icontains` na PostgreSQL (test bežal na SQLite). Skutočný prehliadač a iPhone (v tejto vetve nie je žiadna zmena kódu ani vzhľadu). Typ účtu „Martin“ a miesto, kde sa nenašiel „Benjamin“ (otázky na majiteľa). Či existuje neuložené prepnutie typu účtu, pri ktorom by sa avatar a meno rozchádzali (overím pri implementácii).

**Jednorazové testy** (backend aj Jest) sa do repozitára nezapísali. Po behu som ich z repozitára odstránil a ostali len v scratchpade agenta; v repozitári sa zmenili len súbory zoznamu a táto karta.

**Kontroly zoznamu.** `build.py --check` prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam). Testy zoznamu: 770 prešlo, 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu; fronta má 5 položiek a nemenila sa). Jest, `tsc`, ESLint ani backendový beh aplikácie nebežali, lebo sa nezmenil žiadny kód ani test aplikácie. CI nebežala, lebo PR k vetve neexistuje.

**Dopad na E2E:** žiadny (zmenil sa len `docs/zoznam-nalezov/`).

**Zmena zápisu nad rámec výsledkov.** Pole „stav kódu“ v hlavičke zoznamu (opisuje `main` `2ad9880`) som cez `zapis.py zmena` upravil v dvoch vetách o ručných testoch K89 a K90. `rucny-test` hlavičku nemení (poučenie z PR #372), preto je to samostatný krok.
