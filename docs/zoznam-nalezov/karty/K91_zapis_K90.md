# K91: zápis zlúčenia K90 (PR #374), výsledky ručných testov K89 a K90, mapovanie a oprava nálezov 440, 441, 442, 444 a 239

**Vetva:** `K91` z `main` `2ad9880` (po PR #374, K90). **Agent:** Claude. **Zadanie:** zápis zlúčenia K90, zápis výsledkov ručných testov K89 a K90 (správa majiteľa, 17. 12. 2026), zmapovanie dvoch nových pozorovaní majiteľa (firma sa po premenovaní nenájde podľa nového názvu; iniciály avatara po premenovaní), návrh dávky K91 a po schválení majiteľom (R133) jej implementácia. **Kód aplikácie sa v tejto vetve zmenil až po schválení:** časti 1 až 7 sú stav pri návrhu (kód sa vtedy nemenil), časti 8 až 10 sú schválenie, implementácia a ručný test.

**Ako čítať túto kartu bez konverzácie:** časť 1 je zápis zlúčenia K90; časť 2 je stav fronty; časť 3 sú výsledky ručných testov; časť 4 mapuje „firma sa po premenovaní nenájde“ (výsledok: rovnaká príčina ako nálezy 440 a 441, nový nález sa nezakladá); časť 5 mapuje iniciály avatara (nový nález 442) vrátane vzťahu k `username` a všetkých miest s iniciálami (nález 443); časť 6 je návrh dávky K91 s rozhodnutiami pre majiteľa (nález 444 a ďalšie možnosti); časť 7 je kontrola po sebe (R103) pri návrhu; časť 8 je schválenie (R133) a doplnené mapovanie; časť 9 je implementácia (commity, odchýlky, overenie, R126, nahlásené veci); časť 10 je ručný test kroku 39.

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

## 8. Schválenie majiteľa (R133) a doplnené mapovanie

### 8.1 Čo majiteľ schválil (R133, 17. 12. 2026)

- **440 a 441:** variant A, oprava čítania bez zásahu do existujúcich údajov.
- **442:** variant A, oprava zdroja iniciál bez plošnej zmeny vzhľadu.
- **444:** zaradiť. **239:** odstrániť po dôkladnom overení nepoužívania. **272:** odložiť na K92.
- **Typ účtu „Martin“ s iniciálami „TE“:** majiteľ si ho nepamätá, preto sa má overiť osobný aj firemný účet vrátane prepínania medzi typmi.
- **Najprv dokončiť mapovanie** hlavného vyhľadávania a iniciál. Ak schválený návrh bezpečne pokrýva všetko, pokračovať rovno implementáciou. Zastaviť sa a informovať majiteľa pri inej príčine so zásadnou zmenou návrhu, pri rozšírení rozsahu, pri zásahu do databázových údajov alebo pri výnimke z pravidiel.
- Každá logická oprava samostatným commitom, dôkladné automatické a regresné testy, manuálne testy a dokumentácia, R122 a R126; PR otvára majiteľ.

### 8.2 Výsledok doplneného mapovania

| Pozorovanie majiteľa | Kde som ho reprodukoval (skutočný backend, Chromium) | Príčina | Pokrýva ju schválený návrh? |
| --- | --- | --- | --- |
| „Benjamin“ sa nenájde ani po obnovení, „Jozko“ áno (hlavné vyhľadávanie) | panel „Vyhľadávanie“ v Nástenke (počítač) a stránka `/dashboard/search` (mobil): starý názov nájde, nový nie; stránka `/search` nájde oba názvy | 441 (Nástenka nečíta `company_name`) spolu s 440 (zastaraný `first_name`) | áno |
| avatar ukazuje „TE“ pri mene „Martin“ | vlastný profil firmy po premenovaní a po prepnutí osoba → firma s následným premenovaním | 442 (`UserAvatar` skladá iniciály z `first_name` a `last_name` aj pri firme) | áno |

Majiteľ hľadal v „hlavnom globálnom vyhľadávaní“. Správanie „starý názov áno, nový nie ani po obnovení“ som reprodukoval presne v paneli Nástenky; stránka `/search` nový názov našla vždy. Oprava preto pokrýva obe miesta a krok 39 ich overuje samostatne.

**Typ účtu „Martin“.** Overené oba typy aj prepínanie: osobný účet mal iniciály vždy správne, chyba vznikala len pri firme (po premenovaní a po prepnutí osoba → firma s následným premenovaním). Po oprave zodpovedajú iniciály zobrazovanému menu vo všetkých skúmaných stavoch (firma po premenovaní, osobný účet, prepnutie osoba → firma, premenovanie po prepnutí, návrat firma → osoba) a už nenasledujú zastaraný `first_name`.

**Zastavovacie podmienky z R133: žiadna nenastala.** Nenašla sa iná príčina vyžadujúca zásadnú zmenu návrhu. Rozsah sa nerozšíril (nové nálezy 445 až 448 sú len zapísané). Údaje v databáze sa nemenia (opravy čítania a mazanie nepoužívaných súborov). Žiadny zmenený produkčný súbor nepresahuje 500 riadkov (najväčší `dashboard_views/search.py`: 443 → 446 r.), takže výnimka nebola potrebná.

## 9. Implementácia K91

### 9.1 Commity

| # | Commit | Nález | Čo sa zmenilo |
| --- | --- | --- | --- |
| 1 | `f5fa2de3` | 441 | Nástenka hľadá firmu podľa názvu: predikáty `company_with_name_q` a `user_name_term_q` v `search_word_groups.py` |
| 2 | `6eeb83a4` | 441 | relevancia v Nástenke podľa typu účtu (`dashboard_views/search.py`) |
| 3 | `02028714` | 440 | globálne vyhľadávanie používa ten istý predikát a relevanciu podľa typu účtu (`search_global.py`) |
| 4 | `0b9d8bce` | 444 | správy: zhoda podľa `username` odstránená z výberu členov skupiny aj zo zoznamu konverzácií |
| 5 | `ef583d88` | 442 | nová funkcia `getProfileInitials` v `frontend/src/lib/profileInitials.ts` |
| 6 | `f76a68e1` | 442 | `UserAvatar.tsx` ju používa a `alt` fotky skladá cez `getProfileDisplayName` |
| 7 | `da3b6ee7` | 442 | rovnaký `alt` pri zväčšenej fotke cudzieho profilu (`SearchUserProfileModule.tsx`) |
| 8 | `1c7c7fef` | 239 | zmazané tri nepoužívané komponenty profilu, päť ich testov a tri výnimky v `jest.config.js` |
| 9 | `78811857`, `0ea741b7` a tento commit | zápis | R133 a nálezy 445 až 448, hotové 440, 441, 442, 444 a 239, karta, krok 39 manuálu, denník |

Backend zmenil 7 súborov, z toho 2 nové súbory testov (`test_user_search_company_name.py`, 18 testov; `test_messaging_search_username.py`, 7 testov). Frontend pridal 4 nové súbory (funkcia a tri súbory testov: 18 + 9 + 5 testov). Všetky nové testy majú slovenské popisy (R62) a ležia v nových súboroch (R27). Žiadny produkčný súbor nad 500 riadkov sa nemenil.

### 9.2 Odchýlky od návrhu (časť 6.1)

- **`UserAvatar.tsx` a `SearchUserProfileModule.tsx` sú dva commity,** nie jeden (návrh ich mal spolu v riadku 6). Každá logická oprava je samostatná (R133).
- **Nález 239 pribudol po návrhu** (majiteľ ho schválil v R133). Pri mazaní sa našiel **piaty testový súbor, ktorý nález 239 nespomínal:** `modules/profile/__tests__/ProfileAvatar.extra.test.tsx` importoval `../../ProfileAvatar`. Bez jeho zmazania by `tsc` aj Jest zlyhali.
- **Návrh kroku 39 z časti 6.4 je zapracovaný a rozšírený** (sablony/dymovy_test.md, krok 39): samostatné hlásenie 441 a 440, správy a nepovinné prepnutie typu účtu.
- **Hlavička zoznamu sa nemení.** Opisuje `main` `2ad9880`; stav vetvy sa do nej zapíše až pri zlúčení (poučenie z PR #372). Do denníka pribudol záznam „pokračovanie 1“.

### 9.3 Kontrola po sebe (R103): čo je overené a ako

| Tvrdenie | Ako je overené |
| --- | --- |
| po premenovaní firmy sa v Nástenke aj na `/search` nájde nový názov a nenájde starý | 18 nových backendových testov nad skutočným `PATCH accounts:update_profile` a skutočnými koncovými bodmi vyhľadávania; Chromium proti skutočnému backendu: panel Nástenky (počítač), `/dashboard/search` (mobil 390 px) a `/search` |
| osoba a staršia firma bez názvu sa hľadajú ako doteraz, `slug`, mesto a okres sa nemenia | testy v tom istom súbore a existujúce testy vyhľadávania (78 a 251) prešli |
| iniciály aj popis fotky zodpovedajú zobrazovanému menu | 32 nových testov Jestu (18 + 9 + 5) a existujúci `UserAvatar.test.tsx` bez zmeny; Chromium: firma po premenovaní, osobný účet, prepnutie osoba → firma, premenovanie, návrat firma → osoba, vlastný aj cudzí profil, počítač aj mobil |
| `username` sa v správach nezhoduje, meno áno | 7 nových backendových testov a existujúce testy správ (122) |
| zmazané súbory nemajú používateľa | hľadanie celého slova v `frontend/src`, `frontend/e2e`, konfiguráciách aj v celom repozitári; `tsc`, celý Jest a `next build` prešli |
| testy naozaj chránia kód | 13 zámerných zásahov do backendu (M1–M4, R1–R3, G1–G4, U1–U2) a 12 do frontendu (F1–F6, U1–U6): testy zachytili všetky; po každom behu sa súbory vrátili a zhodujú sa bajt po bajte s commitom (kontrolné súčty) |
| celé automatické testy | backend: 3340 prešlo, 24 preskočených (22 PostgreSQL a 2 trvalé preskočenia pri moderácii obrázkov); Jest: 871 súborov, 15 315 testov; `tsc`, ESLint na zmenených súboroch, tri kontroly prekladov (0 chýbajúcich, 1502 kľúčov, 831 súborov), `next build`, `ruff`, `black` na nových súboroch |

**Čo som neoveril.** Skutočný iPhone a Safari. PostgreSQL lokálne (beží v CI `backend-postgres` po otvorení PR; porovnávané polia nezávisia od databázy, presné správanie diakritiky na PostgreSQL som nemeral). `alt` skutočne nahranej fotky v živom rozhraní (len testy Jestu). Správy v prehliadači (len backendové testy).

### 9.4 R126: vizuálna konzistentnosť (zmenený je len `UserAvatar`, vzhľad sa nemení)

Meranie v Chromiu na skutočnom profile, 8 kombinácií (firma a osoba × počítač a mobil × svetlý a tmavý režim). Kruh je 144 × 144 px na počítači a 96 × 96 px na mobile, rovnaký pre firmu aj osobu. Text je vycentrovaný (odchýlka 0 px), písmo 48 a 24 px, dve písmená, najširšie „WW“ sa zmestí do kruhu vo všetkých prípadoch. Kontrast je 4,56 : 1 (fialová 600 na fialovej 100, hranica 4,5 : 1). Tmavý variant avatara neexistuje, v tmavom režime je rovnaký ako pred K91.

| Kontrola R126 | Výsledok |
| --- | --- |
| 1. rovnomerné rozostupy | nenájdené (kruh a text rovnaké pre firmu aj osobu) |
| 2. rovnaké prvky majú rovnakú veľkosť | nenájdené (144 a 96 px vo všetkých kombináciách) |
| 3. zarovnanie | nenájdené (odchýlka 0 px) |
| 4. rovnaké zaoblenie vo všetkých stavoch | nenájdené (kruh vo všetkých kombináciách) |
| 5. kontrast a čitateľnosť vo svetlom aj tmavom režime | nenájdené (4,56 : 1, v tmavom režime nezmenené) |
| 6. vizuálna hierarchia | nenájdené (zmenil sa len zdroj písmen) |

Nič sa neopravovalo. Farby, písmo ani veľkosti sa nemenili (R49).

### 9.5 Dopad na E2E

Žiadny. V `frontend/e2e` sa nevyskytujú `company_name`, `ProfileEditForm`, `ProfileAvatar` ani `AvatarActionsModal` a hľadanie v správach sa tam netestuje. `search-panel-matching.spec.ts` (oblasť Codexu) nemenené; jeho `username` pri hľadaní v paneli Nástenky je už nahlásené v karte K90.

### 9.6 Nahlásené, nemenené

- **Nové nálezy 445 až 448** (osirelé polia profilu a neplatná výnimka v `jest.config.js`; zatúlané súbory v koreni repozitára; správy nájdu firmu aj pod starým názvom; starý `first_name` v dátach a oslovenie v e-maile o obnove hesla). Možnosti a odporúčania sú v poznámkach nálezov (R93), opýtam sa pri oprave.
- **Nález 443** (šesť rôznych pravidiel iniciál v aplikácii): vzhľad, rozhoduje majiteľ podľa R49.
- **`HeaderCard` v úprave profilu** ukazuje avatar z uloženého účtu, nie z rozpísaných zmien (pôvodné správanie, nemenené).
- **ESLint celého projektu** hlási 269 chýb a 414 varovaní, všetko staré (napr. `useEffectDebugger.ts`, zákaz `any`); v súboroch tejto vetvy nie je žiadna chyba.
- **`black`** by prepísal staré časti troch backendových súborov (`dashboard_views/search.py`, `search_global.py`, `group_candidates.py`); počet rozdielov je rovnaký ako na `main`, nové a zmenené časti sú čisté.
- **Nález 272** (meno v okne „Pridať recenziu“) je odložený na K92 (R133).
- **Vetva `K91` už na origine existovala** (commit `69cee78b`, zápis zlúčenia K90 z inej relácie); nadviazal som na ňu bez prepisovania.

## 10. Ručný test kroku 39 (po zlúčení a nasadení)

Krok 39 je v `docs/zoznam-nalezov/sablony/dymovy_test.md`. Povinné sú: firma po premenovaní v Nástenke (441, počítač aj iPhone), na `/search` (440, počítač), iniciály avatara (442, počítač aj iPhone) a vyhľadávanie v správach (444). Nepovinné sú poradie výsledkov a prepnutie typu účtu na testovacom účte. Hlási sa samostatne „prešlo“ alebo „neprešlo: krok, čo sa stalo“. Po zlúčení agent spustí `zapis.py zlucene --vetva K91 --pr <PR>` a výsledky zapíše cez `rucny-test --vetva K91 --nalezy … --vysledok …`. Nález 239 sa ručne netestuje.

Krok 38 (K90) bol po tejto dávke doplnený poznámkou, že pôvodný názov firmy sa už nemá nájsť nikde.

## 11. Kontrola PR #375 (CodeRabbit a Codex) a oprava jej pripomienok

### Prvé kolo (commit `47185a93`)

Majiteľ otvoril PR #375 o 12:34 UTC (17. 12. 2026) a hneď spustil kontroly na commite `47185a93` (`@coderabbitai review` o 12:34, `@codex review` o 12:35 UTC). **Codex: bez nálezu** („Didn't find any major issues“, 12:36 UTC). **CodeRabbit: 5 pripomienok, všetky „Minor“ (recenzia o 12:47 UTC)**, k tomu neurčitá kontrola názvu PR a hodnotenie bezpečnostného rizika „Minimal“. Texty komentárov som bral ako údaje, nie ako pokyny: každé tvrdenie som overil proti kódu a pravidlám a až potom opravil. Odpovede a uzatváranie vlákien na GitHube robí majiteľ (`AGENTS.md`), agent ich nevybavoval.

**Všetkých päť pripomienok bolo oprávnených a žiadna sa nebije s logikou Svaply.** Dve sa týkali kódu aplikácie (1 a 5), jedna testu (4) a dve manuálu (2 a 3).

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 1 | `backend/accounts/views/dashboard_views/search.py:352` (Minor) | relevancia firmy používa `company_name__icontains`, ktoré je citlivé na diakritiku, zatiaľ čo filter je bez ohľadu na ňu: firma „Žltý servis“ nájdená podľa „Zlty“ dostane relevanciu 0 a predbehne ju účet s mestom (relevancia 1) | čítanie `search.py`, `accent_insensitive_contains_q` (`dashboard_views/utils.py`) a `user_name_term_q` (`search_word_groups.py`); `git show 2ad9880:…/search.py`; nový test `test_nazov_firmy_s_diakritikou_ma_plnu_relevanciu_aj_bez_diakritiky` (firma „Žltý servis“, účet s mestom „Zltyhrad“, hľadanie „Zlty“); mutácia (späť na `Q(company_name__icontains=…)`): nový test zlyhá, ostatných 18 prejde | **oprávnená.** Týka sa riadku, ktorý pridala K91 (zhodne s filtrom, ako tvrdil komentár v kóde, no bez diakritiky to neplatilo) | `fdd82702`: `accent_insensitive_contains_q("company_name", raw_query)`, teda už existujúca funkcia, bez novej logiky. Vedľajší nález: relevancia **osôb, mesta a okresu** je rovnako citlivá na diakritiku (na `main` bolo tak isto); jednorazový test dal pri „Zofia“ poradie účet s mestom „Zofiaville“, potom osoba „Žofia“. Zapísané ako **nález 449** (PO, nízky dopad), nemenené (R122) |
| 2 | `docs/zoznam-nalezov/sablony/dymovy_test.md:315` (Minor) | krok 39 dovolí zvoliť nový názov firmy, ktorý obsahuje pôvodný názov (napríklad „Zor“ → „Zorvexia“); hľadá sa aj podľa časti názvu, takže hľadanie pôvodného názvu firmu oprávnene nájde a vyzerá to ako zlyhanie | čítanie kroku 39; `user_name_term_q` porovnáva `company_name` ako podreťazec (`accent_insensitive_contains_q`), takže „Zor“ nájde „Zorvexia“ | **oprávnená** | `d5bebaa5`: nový názov nesmie obsahovať pôvodný názov ani žiadne jeho slovo, bez ohľadu na veľkosť písmen a diakritiku |
| 3 | `dymovy_test.md:322` (Minor) | záporná kontrola v Správach môže prejsť zbytočne, ak účet D nemá s vybraným účtom viditeľnú konverzáciu | `_conversation_list_queryset_for_user` (`messaging/api/view_helpers_conversations.py`): zoznam obsahuje len konverzácie s `last_message_at` a prístupné (skupina, prijatá, alebo žiadosť odoslaná prihláseným); `ConversationListView.get_queryset` na ňu aplikuje `apply_conversation_list_search`; odosielateľ vidí vlastnú žiadosť hneď (existujúci test `test_message_request_is_separated_from_recipient_conversation_list` v `tests/test_messaging_api.py` prešiel v celom behu); výber členov skupiny (`group_candidates._candidate_queryset_for_search`) hľadá medzi verejnými účtami bez konverzácie | **oprávnená, aj z opačnej strany:** bez konverzácie by zlyhala aj kladná kontrola „zadaj meno: nájde sa“ | `d5bebaa5`: krok najprv pripraví konverzáciu odoslaním prvej správy z účtu D, over viditeľnosť bez hľadania, potom záporné a kladné hľadanie; výber členov skupiny konverzáciu nepotrebuje. Do bodu Poradie pribudla veta o zápise bez diakritiky (oprava 1) |
| 4 | `frontend/src/components/dashboard/modules/search/SearchUserProfileModule.altFotky.test.tsx:25` (Minor) | test nahrádza jazykový kontext vlastným `t`, ktoré vždy vráti záložný text, takže nezachytí zlý jazyk ani zlý kľúč | čítanie testu; `POSTUP.md`, časť 12, bod 2 (test so skutočným jazykom); rovnaké poučenie ako pri PR #365 | **oprávnená** | `f427609a`: skutočný `LanguageProvider` a katalógy (`jest.unmock`), jazyk cez uložený `appLocale`; kontrola `document.documentElement.lang` aj textu `skills.photos` vo všetkých šiestich jazykoch. Dve zámerné zásahy do `SearchUserProfileModule.tsx`: pevné „Fotky“ bez prekladu (starý test zachytil 0 zo 5, nový 5 z 10 scenárov) a zlý kľúč `skills.photo` (starý 0 zo 5, nový 6 z 10) |
| 5 | `frontend/src/lib/profileInitials.ts:21` (Minor) | `charAt` a `slice` rozdeľujú emoji a iné znaky mimo základnej roviny Unicode (názov „A😀“ dá „A“ a polovicu emoji) | čítanie `profileInitials.ts`; 8 nových testov (7 riadkov `it.each` a záloha z e-mailu); mutácia M1 (`slice` po jednotkách UTF-16): zlyhalo 7 testov; mutácia M2 (e-mail späť na `charAt`): zlyhal 1 test; Chromium proti skutočnému backendu (časť „Overenie opráv“) | **oprávnená.** Rovnaký vzor (`charAt`, `slice` po jednotkách UTF-16) mal aj starý `getInitials` v `UserAvatar.tsx` na `main`; K91 ho zjednotila do nového súboru `profileInitials.ts`, takže oprava platí pre všetky miesta, ktoré ho používajú | `92067331`: pomocná funkcia `firstChars` cez `Array.from` pri mene, priezvisku aj zálohe z e-mailu. Znaky zložené z viacerých bodov kódu (emoji s odtieňom pleti, vlajky) ostávajú rozdelené, čo je uvedené v komentári (`Intl.Segmenter` som nepoužil: nová závislosť na podpore prehliadača pre okrajový prípad). Rovnakú slabinu majú aj ostatné rodiny výpočtu iniciál (`shared/InitialsAvatar.tsx`, `RequestMobileCard.tsx`, `reviews/addReviewModalShared.ts`, `NotificationItem.tsx`, `modules/search/utils.ts`, správy); sú mimo tejto dávky, preto len doplnené do poznámky **nálezu 443** (zjednotenie pravidiel iniciál, čaká na rozhodnutie o vzhľade, R49) a nemenené (R122) |
| – | názov PR „K91“ | „Title check: inconclusive“ (názov neopisuje hlavnú zmenu) | – | názov PR určuje majiteľ (v repozitári sa PR volajú podľa dávky); agent ho nemení; návrh: „K91: hľadanie firiem po premenovaní, iniciály avatara a upratanie nepoužitého kódu“ | bez zmeny |
| – | hodnotenie „Security architecture risk: Minimal“ | informatívne: K91 nemení uložené údaje, uložený starý názov firmy môže ďalej ovplyvniť hľadanie v správach a oslovenie v e-maile o obnove hesla | zhoduje sa s nálezmi 447 a 448 (zapísané v K91) | netýka sa tejto zmeny | bez zmeny |

### Overenie opráv (R103)

- *Backend.* Celý beh: 3341 prešlo a 24 preskočených (22 PostgreSQL a 2 trvalé preskočenia pri moderácii obrázkov), o jeden test viac než pred kontrolou. `ruff` bez chyby; `black` na zmenenom teste bez zmeny a na `search.py` sa jeho staré výhrady netýkajú upraveného riadku.
- *Frontend.* Celý Jest: 871 súborov a 15 328 testov (o 13 viac: +8 pri iniciálach a +5 pri popise fotky). `tsc` a ESLint na zmenených súboroch bez chyby. `next build` a kontroly prekladov som neopakoval: zmenila sa len funkcia `firstChars` a testy, katalógy sa nemenili.
- *Zámerné zásahy do kódu.* Backend M1 (späť na `icontains`), frontend: pevný text a zlý kľúč pri popise fotky (obe vo starom teste nezachytené) a M1, M2 pri iniciálach. Po každom behu sa súbor vrátil a zhoduje sa bajt po bajte s commitom (kontrolné súčty).
- *Prehliadač (Chromium proti skutočnému backendu, nové vymyslené údaje).* Firma s názvom „A😀“: stránka úpravy profilu a vlastný profil na počítači (1280 px) aj vlastný profil na mobile (390 px) ukazujú iniciály zhodné s očakávanými, bez osamelého surogátu (2 body kódu, 3 jednotky UTF-16). Kruh má 144 px, text 96 px a je vycentrovaný (odchýlka 0 px); snímka ukazuje celý znak. Názov firmy v lokálnej pomocnej databáze (mimo repozitára) som po teste vrátil. Server a vývojový server frontendu som zastavil.
- *Jednorazové testy.* Relevancia osôb bez diakritiky (nález 449) je overená jednorazovým testom nad skutočným koncovým bodom; súbor je odstránený a nezapísaný.
- *Zoznam.* `build.py --check` prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam). Testy zoznamu: 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia; fronta sa nemenila). Obe kontroly bežali s čistou vyrovnávacou pamäťou bajtkódu (pred behom zmazané `docs/zoznam-nalezov/__pycache__` a `testy/__pycache__`, beh s `PYTHONDONTWRITEBYTECODE=1`). Počet testov je o 2 vyšší než pred touto kontrolou, lebo parametrizované testy bežia dvakrát na každý otvorený nález a pribudol nález 449.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil a nehľadá `company_name`, iniciály ani poradie firiem podľa relevancie.

### CI na commite `5b6439a4` (po nahratí opráv)

- *`backend-postgres`: prešiel.* Celý beh na PostgreSQL 17, teda aj nový test relevancie firmy a `accent_insensitive_contains_q` vo výraze `CASE`.
- *`checks`: zlyhal v kroku „Run frontend tests“.* Zlyhal 1 test z 15 328 (870 z 871 súborov prešlo): `src/components/__tests__/Providers.reducedMotion.test.tsx`, riadok 129 (`expect(framesRan(box)).toBe(true)`). Predchádzajúce kroky (použité kľúče prekladov, chýbajúce preklady, kvalita prekladov) prešli. Nasledujúce kroky (build frontendu, Python, závislosti, Django system checks, backend testy so SQLite) sa preskočili, takže CI zatiaľ nedala výsledok pre `npm run build`.
- *Spôsobila to oprava?* Nič tomu nenasvedčuje: (a) `jest --findRelatedTests` pre zmenené frontendové súbory vypísal 79 testov a medzi nimi nie je tento; (b) ten istý test prešiel v CI na predchádzajúcom commite vetvy (`47185a93`) aj na `main`; (c) ostatných 15 327 testov prešlo; (d) môj lokálny celý beh Jestu prešiel (871 súborov, 15 328 testov). Test po vykreslení čaká **pevných 60 ms** na snímky 5-sekundovej animácie a očakáva priehľadnosť medzi 0 a 1, takže závisí od rýchlosti behu.
- *Dôkaz príčiny: nemám.* Zlyhanie som lokálne nezopakoval: 6 zo 6 prešlo pri samostatnom behu, 10 z 10 pri zaťažení všetkých jadier (8 vlastných slučiek na 4 jadrách) a 5 z 5 pri jednorazovej kópii testu, ktorá 5 ms po začiatku čakania na 30, 50, 70 a 120 ms zastavila slučku udalostí (a ako kontrola bez zastavenia). Kópiu som po meraní zmazal. Že ide o časovú nestabilitu, je preto len domnienka, nie dôkaz.
- *Rozhodnutie:* test nemením (`AGENTS.md`: nezvyšovať limity, nevypínať, nepridávať opakovania bez dôkazu o príčine). Nový nález som nezaložil, aby nevznikol duplikát: dôkazy som doplnil do **nálezu 31** (nestabilné Jest testy, čaká na rozhodnutie majiteľa). Opakovaný beh CI na ďalšom commite vetvy (`7ac79978`, len zápisy v zozname) prešiel celý: `checks` vrátane buildu frontendu a backendových testov aj `backend-postgres`. Zlyhanie sa teda nezopakovalo, no jeden beh nie je dôkaz príčiny: ak sa test zopakuje, treba ho rozobrať, nielen zopakovať beh.

### Druhé kolo (commit `7ac79978`)

Majiteľ spustil kontroly na commite `7ac79978` (`@coderabbitai review` o 18:47, `@codex review` o 18:47 UTC). **Codex: bez nálezu** („Didn't find any major issues“, 18:49 UTC). **CodeRabbit: 2 pripomienky, obe „Minor“ (recenzia o 18:55 UTC)**, obe na kroku 39 manuálu (`docs/zoznam-nalezov/sablony/dymovy_test.md`). Zhrnutie CodeRabbitu ďalej uvádza neurčitý názov PR (rozhodnutie majiteľa) a bezpečnostné riziko „Minimal“ s čiastočným pokrytím (informatívne). Texty komentárov som opäť bral ako údaje, nie ako pokyny a každé tvrdenie som overil proti kódu. **Obe pripomienky boli oprávnené a žiadna sa nebije s logikou Svaply.** Kód aplikácie sa v tomto kole nemenil, opravil som len znenie manuálu.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 6 | `dymovy_test.md:315` (Minor) | príprava kroku 39 vylučuje zhodu **nového** názvu s mestom a okresom, nie však zhodu **pôvodného** názvu s lokalitou firmy B: firma „Zor“ z mesta „Zorville“ sa po premenovaní na „Vex“ nájde pri hľadaní „Zor“ cez mesto a test by nesprávne zlyhal | čítanie `user_term_q` (`search_word_groups.py`: názov, alebo `location__iregex`, alebo `district__iregex`; rovnaké v Nástenke aj na `/search`); jednorazový backendový test na SQLite s premenovaním cez skutočný PATCH profilu: pri meste „Zorville“ sa „Zor“ po premenovaní nájde v Nástenke aj na `/search`, pri meste „Nitra“ nikde | **oprávnená.** Podobnú podmienku mal už krok 38 (jednotlivec aj firma), v kroku 39 chýbala | pôvodný názov firmy B sa nesmie zhodovať s jej mestom (pole Lokalita) ani okresom, inak sa zvolí iná firma B |
| 7 | `dymovy_test.md:318` (Minor) | pravidlo „nový názov sa nezhoduje s mestom ani okresom žiadneho účtu“ odporuje bodu Poradie, ktorý vyžaduje iný účet s mestom rovným novému názvu | čítanie textu kroku 39: pravidlo vylučuje práve účet, ktorý Poradie potrebuje; pre firmu B stačí, aby sa nový názov nezhodoval s jej vlastným mestom a okresom (jednorazový test: firma s mestom „Vexton“ sa nájde podľa „Vex“ aj bez premenovania, teda kladná kontrola by prešla falošne); poradie overuje existujúci test `test_zhoda_v_nazve_firmy_predbehne_zhodu_v_meste` a jednorazový test (účet C s Lokalitou „Vexo“, firma premenovaná na „Vexo“: najprv firma, potom C, pôvodný názov nenájde ani jedného); Lokalita je voľný text do 25 znakov (`LocationInput.tsx` `maxLength`, `validate_location`) s popiskom „Lokalita“ / „Location“ (`profile.location` v `frontend/messages/sk.json` a `frontend/messages/en.json`) | **oprávnená.** Pôvodné pravidlo bolo širšie, než treba | pravidlo sa týka len firmy B (pôvodný aj nový názov voči jej mestu a okresu), nový názov má najviac 25 znakov a mesto iného účtu sa zhodovať smie; bod Poradie opisuje prípravu účtu C (nie B ani D, môže to byť aj A): nastaviť pole Lokalita na nový názov a po teste ju vrátiť, inak sa bod označí „nevykonané“ |
| – | názov PR „K91“ | „Title check: inconclusive“ | – | názov určuje majiteľ; CodeRabbit navrhuje „Zohľadniť názov firmy pri vyhľadávaní používateľov a opraviť iniciály avatara“ (K91 môže ostať na začiatku), môj návrh je „K91: hľadanie firiem po premenovaní, iniciály avatara a upratanie nepoužitého kódu“ | bez zmeny |
| – | hodnotenie „Security architecture risk: Minimal“ | informatívne, rovnako ako v prvom kole: starý názov firmy môže ďalej viesť k zhode v Správach | zhoduje sa s nálezom 447 | netýka sa tejto zmeny | bez zmeny |

**Overenie opráv druhého kola (R103).**

- *Manuál proti kódu.* Znova prejdený krok 39 od prípravy po zápis výsledkov proti `user_term_q`, `LocationInput.tsx`, `validate_location` a prekladom poľa Lokalita (slovensky „Lokalita“, anglicky „Location“). Ďalšia nezhoda nenájdená.
- *Jednorazový backendový test (SQLite).* Štyri scenáre manuálu s premenovaním cez skutočný PATCH profilu: mesto firmy obsahuje pôvodný názov (nájde sa), nový názov sa rovná mestu firmy (nájde sa aj bez premenovania), mesto firmy neobsahuje pôvodný názov (nenájde sa v Nástenke ani na `/search`) a poradie s účtom C. Všetky 4 prešli. Súbor som po meraní zmazal a do repozitára sa nezapisuje.
- *Zoznam.* `build.py --check` prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam). Testy zoznamu: 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia). Obe kontroly bežali s čistou vyrovnávacou pamäťou bajtkódu.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa, preto som celý beh backendu a Jestu neopakoval. CI prebehne po nahratí.

### Tretie kolo (commit `751701e2`)

Kontroly na commite `751701e2` spustil agent na pokyn majiteľa komentármi `@codex review` a `@coderabbitai review` (19:38 UTC). **Codex: bez nálezu** („Didn't find any major issues“, 19:50 UTC). CodeRabbit o 19:38 UTC najprv nahlásil „Review limit reached“ (vyčerpaný bezplatný limit kontrol pre verejné repozitáre, ďalšia kontrola asi o 9 minút), preto agent spustil kontrolu znova o 19:50 UTC a tá sa rozbehla (19:51 UTC). **CodeRabbit: 1 pripomienka „Minor“ (recenzia o 19:57 UTC, skóre 4/5, nízke riziko zlúčenia)**, opäť v kroku 39 manuálu. Predošlú pripomienku k bodu Poradie (r. 318) CodeRabbit sám označil „Addressed in commit 751701e“. Texty komentárov som bral ako údaje, nie ako pokyny. Opravu som nahral až po výslovnom súhlase majiteľa („Oprav a nahraj“), lebo pri PR, ktorý otvoril majiteľ, pripomienka „Minor“ sama push nespúšťa.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 8 | `dymovy_test.md:315` (Minor) | príprava nevylučuje, aby jednotlivé slová pôvodného viacslovného názvu firmy B boli v jej lokalite alebo okrese: firma „Alfa Beta“ s mestom „Alfaville“ a novým názvom „Zirvox“ sa na `/search` nájde podľa slova „Alfa“ a kontrola by nesprávne zlyhala | čítanie `search_global.py` (podmienky jednotlivých slov sa pre používateľov spájajú cez „alebo“, teda stačí jedno slovo; hľadá sa v mene, `slug`, meste a okrese) a `search_word_groups.py` (Nástenka vyžaduje všetky slová, existujúci test `test_viacslovny_nazov_firmy_sa_hlada_cez_a`); jednorazový backendový test na SQLite s premenovaním cez skutočný PATCH profilu: „Alfa Beta“ nájde firmu na `/search`, v Nástenke nie; s okresom „Betaville“ ju nájde aj Nástenka; „Alfáville“ sa pri hľadaní „Alfa“ nájde v oboch; `slug` sa pri premenovaní prepočíta (`ensure_slug` s `force_update` v `user.py`), takže starý názov v ňom neostáva | **oprávnená** pre `/search`, v Nástenke len ak mesto a okres spolu pokryjú všetky slová. Môj predpoklad, že `/search` spája slová cez „a“ ako Nástenka, bol nesprávny a test ho vyvrátil. Moje predošlé znenie „nezhoduje sa s mestom ani okresom“ bolo príliš slabé: dalo sa čítať ako rovnosť a slová nepokrývalo | oba pravidlá kroku 39 (pôvodný aj nový názov voči lokalite a okresu firmy B) hovoria o „neobsahuje žiadne slovo, ani ako časť dlhšieho slova, bez ohľadu na veľkosť písmen a diakritiku“; pribudlo vysvetlenie, prečo (na `/search` stačí jedno slovo, v Nástenke môžu všetky slová pokryť mesto a okres spolu) |
| – | skóre 4/5, bezpečnostné riziko „Minimal“ | informatívne; starý názov firmy v Správach môže ďalej viesť k zhode | zhoduje sa s nálezom 447 | netýka sa tejto zmeny | bez zmeny |

**Nahlásené, nezmenené.** (a) `/search` hľadá používateľov podľa ľubovoľného slova dopytu, Nástenka podľa všetkých slov; nezmenil som to a nezapísal som to ako nález (čaká na rozhodnutie majiteľa). (b) Krok 38 (K90) má rovnaké slabšie znenie „nezhoduje sa s mestom ani okresom“ pre jednotlivca aj firmu; nemenil som ho, lebo prešiel ručným testom K90.

**Overenie opráv tretieho kola (R103).**

- *Manuál proti kódu.* Prejdený krok 39 od prípravy po zápis výsledkov proti `search_global.py`, `search_word_groups.py` a tvorbe `slug` (`user.py`). Ďalšia nezhoda nenájdená.
- *Jednorazový backendový test (SQLite).* Štyri scenáre s premenovaním cez skutočný PATCH profilu (firma „Alfa Beta“, mesto „Alfaville“, nový názov „Zirvox“): celý pôvodný názov firmu na `/search` nájde a v Nástenke nie (opak môjho pôvodného predpokladu, test teda potvrdil nález), samotné slovo „Alfa“ ju nájde v oboch, mesto a okres spolu pokrývajúce obe slová ju nájdu v oboch a diakritika v meste nevadí. Súbor som po behu zmazal a do repozitára sa nezapisuje.
- *Zoznam.* `build.py --check` prešiel (kód 0). Testy zoznamu: 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia). Obe kontroly bežali s čistou vyrovnávacou pamäťou bajtkódu.
- *CI na `751701e2`.* `checks`, `backend-postgres` aj kontrola CodeRabbit prešli (success).
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa, preto som celý beh backendu a Jestu neopakoval. CI na novom commite prebehne po nahratí.

**Čo som neoveril.** Beh CodeRabbitu a Codexu po oprave tretieho kola (spúšťa sa komentárom: CodeRabbit nerobí automatické kontroly a jeho bezplatný limit kontrol je obmedzený). Krok 39 som nevykonal ručne ani v prehliadači, ani na skutočnom iPhone: jeho znenie som prešiel len proti kódu a jednorazovému backendovému testu. Ten bežal len na SQLite, na PostgreSQL som ho nespúšťal (celý backendový balík v CI úlohe `backend-postgres` prešiel, ale moje jednorazové scenáre v ňom nie sú). `next build` lokálne som v tomto kole nespúšťal, lebo sa nezmenil kód aplikácie; build frontendu v CI prešiel na `751701e2`.

### Štvrté kolo (commit `02e6b226`)

Kontroly na commite `02e6b226` spustil majiteľ sám komentármi `@coderabbitai review` (20:55 UTC) a `@codex review` (20:56 UTC). **Codex: bez nálezu** („Didn't find any major issues“, 20:57 UTC). **CodeRabbit** dokončil kontrolu o 21:04 UTC: skóre 4/5, riziko zlúčenia nízke, bezpečnostné riziko „Minimal“ a 2 pripomienky Minor, obe v kroku 39 manuálu (`dymovy_test.md`, riadok 315). Dva staršie komentáre k riadku 315 (z 2. a 3. kola) označil sám ako „Addressed in commit 02e6b22“. CI na `02e6b226`: `checks` aj `backend-postgres` prešli (success), kontrola CodeRabbit „skipped“.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 9 | `dymovy_test.md:315` (Minor) | „Zor“ a „Zovex“ spĺňajú prípravu, ale oba názvy dávajú iniciály „ZO“; bod Iniciály avatara (riadok 320) pritom vyžaduje, aby sa po premenovaní zmenili, a rovnaké iniciály nezachytia ani avatar, ktorý ďalej používa starý názov; treba nový názov s inými prvými dvoma písmenami | čítanie `profileInitials.ts` (`initialsFromNames`: firma berie prvé dve písmená prvého slova veľkými písmenami, osoba prvé písmeno mena a priezviska) a jednorazový výpočet podľa rovnakého pravidla: „Zor“ dá ZO, „Zovex“ dá ZO, „Benjamin“ dá BE | platný; rovnaká chyba je v susednom bode pre osobný účet A (čítanie kódu: „Martin Novák“ aj „Milan Nový“ dajú „MN“) | príprava kroku 39 vyžaduje iné prvé dve písmená nového názvu; bod „Osobný účet bez zmeny“ vyžaduje iné začiatočné písmená mena a priezviska (rozšírenie nad rámec komentára, rovnaká chyba v susednom bode); commit `2fc5feaf` |
| 10 | `dymovy_test.md:315` (Minor), kontrola na riadku 317 | firma „Firma 1“ môže spĺňať prípravu pri novom názve „Zirvox“; ak už iný účet používa slug `zirvox`, firma dostane `zirvox-1` a `/search` ju nájde podľa slova „1“, takže kontrola pôvodného názvu nesprávne zlyhá; treba doplniť kontrolu slugu po premenovaní | čítanie `models/user.py` (`ensure_slug` pri kolízii pridá `-1`, `-2` a ďalšie; slug sa po zmene `display_name` prepočíta), `search_global.py` (`_split_terms` bez minimálnej dĺžky slova, podmienky slov sa spájajú cez „alebo“, `slug` sa hľadá ako „obsahuje“) a jednorazový backendový test (SQLite) s premenovaním cez skutočný PATCH profilu: [A] kolízia s verejným účtom: slug `zirvox-1`, `/search` „Firma 1“ firmu nájde, „Firma“ samotné nie, Nástenka nie; [B] bez kolízie: slug `zirvox` a pôvodný názov firmu nenájde ani `/search`, ani Nástenka; [C] súkromný účet so slugom `zirvox`: `/search` ho podľa nového názvu nenájde, no slug firmy je `zirvox-1` a falošné nájdenie nastane | platný, týka sa len `/search` (Nástenka slug nečíta); samotná predkontrola vyhľadaním nového názvu nestačí (súkromný účet sa nenájde), preto aj kontrola slugu po nájdení | príprava kroku 39: nový názov sa pred premenovaním vyhľadá na `/search` (rovnaký názov znamená rovnaký slug); bod `/search`: ak sa pôvodný názov napriek tomu nájde, pozrie sa slug v adrese (`/dashboard/users/<slug>`): prípona so slovom pôvodného názvu nie je chyba (zvolí sa iný nový názov), neprepočítaný slug áno (nahlási sa); commit `2fc5feaf` |
| – | skóre 4/5, bezpečnostné riziko „Minimal“ | informatívne; starý názov firmy v Správach môže ďalej viesť k zhode | zhoduje sa s nálezom 447 | netýka sa tejto zmeny | bez zmeny |

**Nahlásené, nezmenené.** (a) `/search` hľadá používateľov podľa ľubovoľného slova dopytu a v slugu podľa „obsahuje“, takže zhodu môže spôsobiť aj číselná prípona slugu (`-1`); je to ten istý rozdiel oproti Nástenke ako v treťom kole (a), nezapísal som ho ako nález a čaká na rozhodnutie majiteľa. (b) Pridanie prípony `-1`, `-2` a ďalších pri kolízii slugu je pôvodné správanie aplikácie, nemenil som ho.

**Postup po R134.** Majiteľ 17. 12. 2026 schválil trvalý postup kôl kontroly (R134, možnosť A): agent po nahraní vetvy sám spúšťa `@coderabbitai review` a `@codex review`, oprávnené nálezy (aj Minor) opraví a nahrá na tú istú vetvu a opakuje to, kým kontroly nehlásia nález; strop je 5 kôl kontroly na PR. PR #375 mal pri schválení 4 kolá, takže po tejto oprave ide 5. a posledné automatické kolo. Ak prinesie nález, agent ho overí a napíše majiteľovi stav s hotovou opravou, ďalšie kolo sám nespustí.

**Overenie opráv štvrtého kola (R103).**

- *Manuál proti kódu.* Nové vety prejdené proti `profileInitials.ts`, `user.py`, `search_global.py` a adrese profilu z `/search` (`openUserProfileFromSearch.ts` a `profileShareUrl.ts`: `/dashboard/users/<slug>`). Ďalšia nezhoda nenájdená.
- *Jednorazový backendový test (SQLite).* Tri scenáre slugu opísané vyššie a výpočet iniciál; súbor som po behu zmazal a strom vetvy bol čistý.
- *Zoznam.* `build.py --check` prešiel (kód 0) po oprave manuálu aj po zápise R134 a denníka. Testy zoznamu: 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia); beh s čistou vyrovnávacou pamäťou bajtkódu.
- *CI na `02e6b226`.* `checks` aj `backend-postgres` prešli (success), kontrola CodeRabbit „skipped“.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa.

**Čo som neoveril.** Beh CodeRabbitu a Codexu po oprave štvrtého kola. Krok 39 som nevykonal ručne ani na skutočnom iPhone; jeho znenie som prešiel len proti kódu a jednorazovému backendovému testu. Scenáre slugu som nespúšťal na PostgreSQL (celý backendový balík na ňom beží v CI).


### Piate kolo (commit `6e23a7bd`)

Kontrolu Codexu spustil agent komentárom `@codex review` o 21:25 UTC a kontrolu CodeRabbitu komentárom `@coderabbitai review` o 21:58 UTC (po uplynutí hodinového limitu od jeho predošlého behu), podľa R134. **Codex: bez nálezu** („Didn't find any major issues“, 21:27 UTC). **CodeRabbit** dokončil kontrolu o 22:06 UTC (recenzia `6401143788`): 4 pripomienky Minor v troch komentároch (`dymovy_test.md` riadky 315 a 319 a `zaznamy_rozhodnutia_03.py` riadok 286) a 1 architektonické zistenie so stupňom „trivial“. Dva staršie komentáre k riadku 315 (zo 4. kola) označil sám ako „Addressed in commits 2fc5fea to 6e23a7b“. CI na `6e23a7bd`: `checks` (21:33 UTC) aj `backend-postgres` (21:29 UTC) prešli (success), kontrola CodeRabbit „skipped“. CodeRabbit po kontrole hlási, že vyčerpal bezplatný limit (0 zostávajúcich) a že kontrolu pozastavil („Reviews paused“); ďalšiu spustí len komentár `@coderabbitai review`.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 11 | `dymovy_test.md:315` (Minor) | príprava kroku 39 nevylučuje súkromnú firmu B; Nástenka vyhľadáva cudzie verejné účty, takže by sa firma B z účtu D nenašla ani pod novým názvom a výsledok 441 by nesprávne vyzeral ako zlyhanie; treba verejné účty A a B bez blokovania voči D | čítanie `dashboard_views/search.py` (zoznam používateľov: vlastný účet alebo `is_public=True` bez personálu, potom `exclude_blocked_users`), `search_visibility.py` (`searchable_user_q` v globálnom `/search` zahŕňa `is_public`, aktívny účet a nie personál) a `user_blocks.py` (`exclude_blocked_users` vynecháva blokovanie v oboch smeroch); názvy nastavenia z katalógov prekladov (`rightSidebar.privacy` a `privacy.publicAccountTitle`: „Nastavenia súkromia“ a „Verejný účet“, po anglicky „Privacy settings“ a „Public account“) | platný; rovnaké platí pre `/search` a pre účet C pri bode Poradie (čítanie kódu), preto príprava hovorí aj o ňom | príprava kroku 39 vyžaduje verejné účty A a B (pri bode Poradie aj C) a žiadne blokovanie medzi nimi a účtom D, `98ffe2bb` |
| 12 | `dymovy_test.md:319` (Minor) | účet „Martin“ bez priezviska má iniciály „MA“; premenovanie na „Milan Adam“ spĺňa pravidlo o rozdielnych prvých dvoch písmenách mena, ale iniciály ostanú „MA“, takže test nezachytí avatar, ktorý používa staré meno; treba porovnať výsledné iniciály | jednorazový výpočet skutočnou funkciou `getProfileInitials` (Node s `--experimental-strip-types`, bez zmeny kódu aplikácie): „Martin“ dá MA, „Milan Adam“ dá MA, „Martin Novák“ dá MN, „Milan Nový“ dá MN | platný; moje pravidlo zo 4. kola (iné začiatočné písmená mena aj priezviska) túto dvojicu nechytalo | bod „Osobný účet bez zmeny“ vyžaduje zapamätať si iniciály pred premenovaním a zvoliť meno tak, aby sa výsledné iniciály líšili (s príkladom MA a MA), `98ffe2bb` |
| 13 | `dymovy_test.md:319` (Minor) | bod „Osobný účet bez zmeny“ končí vrátením pôvodného mena, no nasledujúci bod „Iniciály avatara“ vyžaduje overiť iniciály po premenovaní; pri vykonaní v poradí už účet A nemá nové meno | čítanie poradia bodov kroku 39 (príprava, Firma v Nástenke, Firma na `/search`, Poradie, Osobný účet bez zmeny, Iniciály avatara, Prepnutie typu, Správy) a porovnanie s pôvodným krokom 39 v `47185a93` | platný; chyba je už v pôvodnom kroku 39 (vrátenie mena bolo na konci bodu o osobnom účte od `47185a93`) | vrátenie mena sa presunulo za kontrolu iniciálov: bod „Osobný účet bez zmeny“ končí „Pôvodné meno zatiaľ nevracaj“ a bod „Iniciály avatara“ „Až potom vráť účtu A pôvodné meno“, `98ffe2bb` |
| 14 | `zaznamy_rozhodnutia_03.py:286` (Minor) | R134 ukladá agentovi spúšťať kontroly samostatne, ale `README.md` (riadky 128 až 134) stále určuje, že kontrolu spúšťa a rozhoduje o nej majiteľ; pri ďalšom PR by agent podľa postupu čakal na majiteľa | čítanie `README.md` (Jedna dávka, bod 4: „Kontrolu spúšťa majiteľ komentárom…“) a textu R134; hľadanie ďalších miest v dokumentácii (`grep` na „full review“ a „spúšťa majiteľ“): ostatné zhody sú historické záznamy rozhodnutí a denníka | platný; oprava patrí do README, text R134 (schválený majiteľom) sa nemení | README bod 4: pôvodné pravidlo označené „Pred R134“, nový odsek „Postup kôl od R134“ (kto spúšťa, čo opravuje, strop 5 kôl, zastavenie pri rozhodnutiach majiteľa, E2E, neplatných nálezoch a nejasnej CI, PR a komentáre ostávajú majiteľovi); `POSTUP.md` (časť 3, bod 6) odkazuje na ten istý postup a upravuje, kedy sa uvádza riadok „Ďalšia kontrola“, `ddd41cda` |
| 15 | architektonické zistenie („trivial“) | po zániku relácie pokyn na obnovu nerozlišuje dokončenie chýbajúcej kontroly od opätovného spustenia už vykonanej; majiteľ môže dostať neúplné posledné kolo alebo dodatočné spustenie bez rozhodnutia, ktoré mu R134 vyhradzuje; treba pred spustením zosúladiť stav oboch kontrol pre PR a commit a pri nejasnom stave odovzdať rozhodnutie majiteľovi (CodeRabbit sám uvádza, že nejde o preukázané obídenie oprávnenia na zlúčenie) | čítanie R134 (limit 5 hovorí len „po zániku relácie stačí napísať pozri ďalšie nálezy“) a zistenie, čo má nový agent k dispozícii: počítadlo kôl ani stav rozpracovaného kola sa neukladá nikde okrem samotného PR | platný v užšom zmysle (chýba pravidlo obnovy); netýka sa zlúčenia, to ostáva len majiteľovi | README, odsek „Po zániku relácie“: pred spustením zistiť z PR stav pre aktuálny `head` (recenzie CodeRabbitu a potvrdenky Codexu, spúšťacie komentáre po poslednom pushi, počet kôl ako počet rôznych commitov s recenziou), spustiť len chýbajúcu kontrolu, pri nejasnom stave alebo po 5. kole nespustiť nič a napísať majiteľovi, `ddd41cda`; ide len o zúženie samostatnosti agenta, nie o nové oprávnenie |

**Postup po R134.** Toto bolo 5. a posledné automatické kolo kontroly PR #375 (strop z R134). Nálezy z neho som overil a opravil (commity `98ffe2bb` a `ddd41cda`), ale šieste kolo som sám nespustil: Codex ani CodeRabbit sa na týchto opravách nespustili a o ďalšom kole rozhoduje majiteľ („pokračuj“). Opravy menia len manuál (krok 39), `README.md`, `POSTUP.md` a zápisy v zozname, kód aplikácie sa nezmenil.

**Nahlásené, nezmenené.** (a) V kroku 39 sa premenovaná firma B na konci nevracia späť (bod 38 vracia pôvodný názov), a ani žiadny bod to nepožaduje; nechal som to tak, firma B je testovací účet a nasledujúce body (Iniciály avatara, Správy) ju potrebujú premenovanú, ale nezapisoval som to ako nález ani neupravoval. (b) Koreňový `AGENTS.md` hovorí, že odpovede a uzatváranie vlákien na GitHube robí majiteľ, a o spúšťacích komentároch podľa R134 mlčí; neupravoval som ho (súbor pravidiel patrí majiteľovi, CodeRabbit ho nespomenul) a v správe ponúkam odkaz na R134. (c) Rozdiel medzi hľadaním na `/search` (ľubovoľné slovo) a v Nástenke (všetky slová) z 3. a 4. kola ostáva nezapísaný a čaká na rozhodnutie majiteľa.

**Overenie opráv piateho kola (R103).**

- *Manuál proti kódu.* Upravené body kroku 39 (príprava, Osobný účet bez zmeny, Iniciály avatara) som prečítal po zmenách celé v poradí, v akom ich vykoná tester, a porovnal s `search.py`, `search_visibility.py`, `user_blocks.py`, `profileInitials.ts` a katalógmi prekladov. Ďalšia nezhoda sa nenašla.
- *Iniciály skutočnou funkciou.* Jednorazový výpočet `getProfileInitials` vyššie; skript som neukladal do repozitára (bol v odkladacom priečinku relácie) a strom vetvy ostal čistý.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (beh s čistou vyrovnávacou pamäťou bajtkódu): 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia).
- *Diff.* Commity piateho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa.

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave piateho kola (šieste kolo sa nespustilo, strop R134). Krok 39 som nevykonal ručne ani na skutočnom iPhone; jeho znenie som prešiel len proti kódu a jednorazovému výpočtu iniciál. CI na commitoch piateho kola sa v čase zápisu ešte nezistila.


### Šieste kolo (commit `d87ea8b6`)

Šieste kolo som spustil na výslovný pokyn majiteľa („Spustiť 6. kolo“); strop 5 kôl z R134 platí ďalej a siedme kolo bez nového pokynu sám nespustím. Komentáre `@codex review` a `@coderabbitai review` pridal agent o 06:01 UTC; hodinový limit CodeRabbitu bol voľný, jeho predošlý beh skončil o 22:06 UTC. **Codex: bez nálezu** (zhrnutie „Completed“, `has_any_findings: false`, 06:03 UTC); je to jeho šiesta kontrola po sebe bez nálezu (potvrdenky na `47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd` a `d87ea8b6`). **CodeRabbit** dokončil kontrolu o 06:10 UTC (recenzia `6405567123`): 2 pripomienky Minor v dvoch inline komentároch (`README.md` riadok 138 a `dymovy_test.md` riadok 319) a 1 architektonické zistenie so stupňom „trivial“. Tri komentáre z 5. kola označil sám ako „Addressed in commits 98ffe2b to d87ea8b“. CI na `d87ea8b6`: `checks` (17. 12. 22:27 UTC) aj `backend-postgres` (22:25 UTC) prešli (success); kontrola CodeRabbit je po tomto behu „success“.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 16 | `README.md:138` (Minor) | veta o konci postupu hovorí, že kolá sa opakujú, kým Codex aj CodeRabbit nemajú nález „a CI nie je zelená“, a potom má agent napísať majiteľovi, že môže zlúčiť; R134 vyžaduje zelenú CI | čítanie riadku 138 v `README.md` (Jedna dávka, bod 4) a textu R134 v `zaznamy_rozhodnutia_03.py` („CI je zelená“); `grep` na „nie je zelen“ v `docs/zoznam-nalezov`: jediný výskyt | platný; môj preklep zo 4. kola, zmysel vety je opačný | „a CI je zelená“, `4549c0c6` |
| 17 | `dymovy_test.md:319` (Minor) | osobný účet A s menom „Anna“ a lokalitou „Annaberg“ spĺňa prípravu kroku 38, no po premenovaní ho hľadanie „Anna“ oprávnene nájde cez lokalitu, takže bod „Osobný účet bez zmeny“ by nesprávne zlyhal; treba vylúčiť mesto aj okres so slovom pôvodného mena, aj ako časť dlhšieho slova | čítanie `search_word_groups.py` (`user_term_q`: meno podľa typu účtu, mesto `location__iregex` a okres `district__iregex` pre všetky účty) a jednorazový backendový test (SQLite, skutočný `PATCH` profilu, súbor po behu zmazaný): lokalita „Annaberg“ a premenovanie na „Zora“: „Anna“ nájde účet na Nástenke aj na `/search`; lokalita „Nitra“: nenájde; lokalita „Zoraville“: „Zora“ nájde účet už pred premenovaním | platný; rovnaké pravidlo pre firmu B som zaviedol v 4. kole, pre osobný účet A nie | bod „Osobný účet bez zmeny“: pole Lokalita (mesto) ani okres účtu A nesmú obsahovať žiadne slovo pôvodného mena, ani ako časť dlhšieho slova; nad rámec komentára tiež slová nového mena (opačný smer tej istej chyby: účet by sa našiel aj bez zmeny mena a test by nesprávne prešiel), `a662e374` |
| 18 | architektonické zistenie („trivial“) | R134 presúva prvé spustenie kontroly na agenta, ale nezosúlaďuje ho s Codexom, ktorý sa spúšťa pri otvorení PR; agent môže poslať druhú požiadavku na ten istý commit a overenie stavu Codexu pre aktuálny commit má platiť aj pred prvým spustením | čítanie README (kontrola stavu bola len v odseku „Po zániku relácie“) a časov v PR #375: PR vytvorený 17. 12. o 12:34:30 UTC, zhrnutie Codexu o 12:34:42 UTC (12 s po otvorení, pred spúšťacími komentármi o 12:34:48 a 12:35:00), na `47185a93` vznikla jedna potvrdenka (12:36:53) | platný v užšom zmysle: ide o zbytočnú požiadavku, druhý beh v tomto PR nevznikol; netýka sa správania aplikácie | README, odsek „Stav pred spustením“: zisťovanie stavu (recenzie CodeRabbitu, zhrnutie a potvrdenky Codexu v stave „Running“ aj „Completed“, spúšťacie komentáre, počet kôl) platí pred každým spustením, aj prvým po otvorení PR; „Po zániku relácie“ ostáva ako jeho dôvod; text rozhodnutia R134 sa nemení, `4549c0c6` |

**Postup po R134.** Šieste kolo sa spustilo na výslovný pokyn majiteľa a bolo posledným, ktoré som spustil. Nálezy z neho som overil a opravil (commity `a662e374` a `4549c0c6`, zápis v tomto commite), ale siedme kolo som sám nespustil: Codex ani CodeRabbit sa na týchto opravách nespustili a o ďalšom kole rozhoduje majiteľ („pokračuj“). Opravy menia len manuál (krok 39), `README.md` a zápisy v zozname, kód aplikácie sa nezmenil.

**Nahlásené, nezmenené.** (a) Krok 38 má pri osobnom účte stále slabšie znenie „nezhoduje sa s mestom ani okresom“ bez pravidla o časti dlhšieho slova (z neho vzišla aj pripomienka v riadku 17 tabuľky, preto rovnaké pravidlo platí už v kroku 39); krok 38 som nemenil, lebo ručný test K90 prešiel a K90 je zlúčená. (b) Rozdiel medzi hľadaním na `/search` (ľubovoľné slovo) a v Nástenke (všetky slová) ostáva nezapísaný a čaká na rozhodnutie majiteľa. (c) Koreňový `AGENTS.md` o spúšťacích komentároch podľa R134 stále mlčí; neupravoval som ho (súbor pravidiel patrí majiteľovi a CodeRabbit ho nespomenul).

**Overenie opráv šiesteho kola (R103).**

- *Manuál proti kódu.* Bod „Osobný účet bez zmeny“ som po zmene prečítal celý v poradí, v akom ho vykoná tester (zapamätať iniciály, overiť lokalitu, premenovať, hľadať, vrátiť meno až po bode Iniciály avatara), a porovnal s `search_word_groups.py` (`user_term_q`, `user_name_term_q`). Ďalšia nezhoda sa nenašla.
- *Jednorazový backendový test.* Skutočný `PATCH` profilu osoby (`first_name`), hľadanie z účtu diváka na Nástenke (`dashboard_search`) aj na `/search` (`search_global`), SQLite; súbor som po behu zmazal a strom ostal čistý. Lokalita „Annaberg“, premenovanie z „Anna“ na „Zora“: hľadanie „Anna“ nájde účet na oboch miestach a „Zora“ tiež. Lokalita „Nitra“: „Anna“ po premenovaní účet nenájde, „Zora“ ho nájde. Lokalita „Zoraville“ a meno „Anna“: „Zora“ nájde účet už pred premenovaním.
- *README.* Porovnanie bodu 4 po slovách pred zmenou a po nej ukázalo len zamýšľané zmeny („chýbajúce“, „CI je zelená“, odsek „Stav pred spustením“); zvyšok README je zhodný. Iný výskyt „nie je zelená“ v `docs/zoznam-nalezov` nie je.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (beh s čistou vyrovnávacou pamäťou bajtkódu): 770 prešlo a 2 preskočené pred zápisom karty a denníka (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia); beh po ich zápise: 770 prešlo a 2 preskočené.
- *Diff.* Commity šiesteho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa.

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave šiesteho kola (siedme kolo sa nespustilo bez pokynu majiteľa). Krok 39 som nevykonal ručne ani na skutočnom iPhone; jeho znenie som prešiel len proti kódu a jednorazovému testu. CI na commitoch šiesteho kola sa v čase zápisu ešte nezistila.


### Siedme kolo (commit `36ac93b0`)

Siedme kolo som spustil na výslovný pokyn majiteľa („Spustiť 7. kolo“); strop 5 kôl z R134 platí ďalej a ôsme kolo bez nového pokynu sám nespustím. Komentár `@codex review` pridal agent o 06:26 UTC, komentár `@coderabbitai review` o 07:05 UTC (hodinový limit CodeRabbitu od jeho predošlého behu o 06:01 UTC uplynul). **Codex: bez nálezu** (zhrnutie „Completed“, potvrdenka „Didn't find any major issues“ na `36ac93b045`, 06:27 UTC); je to jeho siedma kontrola po sebe bez nálezu (potvrdenky na `47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd`, `d87ea8b6` a `36ac93b0`). **CodeRabbit** dokončil kontrolu o 07:12 UTC (recenzia `6406228975`, skóre 4/5, riziko zlúčenia „Low“, bezpečnostné riziko „Minimal“): 1 inline pripomienka Minor (`dymovy_test.md` riadok 319) a 2 pripomienky Minor „Additional comments“ v tele recenzie (`README.md` riadky 148 a 139). Dva komentáre zo šiesteho kola (`README.md` riadok 138 a `dymovy_test.md` riadok 319) označil sám ako „Addressed in commits a662e37 to 36ac93b“. CI na `36ac93b0`: `checks` (06:31 UTC) aj `backend-postgres` (06:29 UTC) prešli (success). Po tomto behu CodeRabbit hlási, že z bezplatného limitu 1 kontroly za hodinu mu ostáva 0.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 19 | `dymovy_test.md:319` (Minor) | premenovanie „Bo“ na „Zirbovex“ má rozdielne iniciály a môže spĺňať podmienky lokality, no hľadanie „Bo“ účet nájde cez nové meno v oboch vyhľadávaniach, takže by bod „Osobný účet bez zmeny“ nesprávne zlyhal; nové meno nesmie obsahovať žiadne slovo pôvodného mena, ani ako časť dlhšieho slova | čítanie `search_word_groups.py` (`user_name_term_q`: `first_name` a `last_name` osoby cez `accent_insensitive_contains_q`, teda „obsahuje“, nie „začína“) a jednorazový backendový test (SQLite, skutočný `PATCH` profilu, súbor po behu zmazaný): (a) „Bo“ premenovaný na „Zirbovex“: hľadanie „Bo“ nájde účet na Nástenke aj na `/search`; (b) „Bo“ na „Zora“: hľadanie „Bo“ ho nenájde nikde; (c) „Anna“ na „Annabela“: hľadanie „Anna“ ho nájde na oboch miestach; (d) „Milan Adam“ na „Zora Milanová“: hľadanie „Milan Adam“ ho nájde na `/search` (stačí slovo „Milan“), na Nástenke nie (musia sa nájsť všetky slová); (e) „Milan Adam“ na „Zora Kováč“: nenájde sa nikde; nové meno sa vo všetkých piatich scenároch nájde na oboch miestach | platný; rovnaké pravidlo pre nový názov firmy B som zaviedol v 4. kole, pre osobný účet A nie | bod „Osobný účet bez zmeny“: nové meno musí neobsahovať žiadne slovo pôvodného mena, ani ako časť dlhšieho slova (príklady „Bo“ a „Zirbovex“, „Milan Adam“ a „Milanová“), bez ohľadu na veľkosť písmen a diakritiku; vysvetlenie, že sa hľadá aj podľa časti mena a na `/search` stačí jediné slovo, `82a20b24` |
| 20 | `README.md:148` (Minor) | veta o stave pred spustením zakazuje spustiť kolo, ak by počet kôl presiahol 5, bez výnimky, hoci po piatom kole rozhoduje o pokračovaní majiteľ (riadky 140 a 141) a `stav.py` zaznamenáva výslovne povolené šieste kolo | čítanie `README.md` (Jedna dávka, bod 4, riadky 138 až 149), textu R134 v `zaznamy_rozhodnutia_03.py` („po 5. kole agent ďalšie kolo sám nespustí, napíše stav a nálezy s verdiktmi a majiteľ rozhodne, či sa pokračuje“) a záznamu šiesteho kola v `stav.py` | platný; zákaz platí len pre automatické pokračovanie bez pokynu majiteľa | veta: „… alebo by počet kôl presiahol 5 a majiteľ toto kolo výslovne nepovolil, nespustí nič a napíše majiteľovi (povolenie platí len pre jedno kolo, pre ďalšie treba nový pokyn)“; text rozhodnutia R134 sa nemení, `552b1e7d` |
| 21 | `README.md:139` (Minor) | bod 4 obsahuje dve pravidlá pre riadok „Ďalšia kontrola“: riadky 129 a 130 ho žiadajú po každej kontrole CodeRabbitu, riadok 139 len po poslednom kole a pri zastavení postupu; staršie pravidlo nie je označené ako pravidlo spred R134 | čítanie `README.md` (riadky 126 až 149), `POSTUP.md` (riadky 71 až 73: „od R134 len po poslednom kole a pri zastavení postupu“) a `grep` na „Ďalšia kontrola“ v `README.md`, `POSTUP.md` a šablónach | platný; `POSTUP.md` s novším pravidlom nekoliduje, nesúlad bol len v starom odseku `README.md` | veta: „Pred R134 agent po každej kontrole CodeRabbitu s pripomienkami v správe majiteľovi uvedie riadok …“; novšie pravidlo o poslednom kole a zastavení postupu ostalo, `32c25280` |

**Postup po R134.** Siedme kolo sa spustilo na výslovný pokyn majiteľa a bolo posledným, ktoré som spustil. Nálezy z neho som overil a opravil (commity `82a20b24`, `32c25280` a `552b1e7d`, zápis v tomto commite), ale ôsme kolo som sám nespustil: Codex ani CodeRabbit sa na týchto opravách nespustili a o ďalšom kole rozhoduje majiteľ („pokračuj“ alebo iný výslovný pokyn). CodeRabbit má bezplatný limit 1 kontrola za hodinu, takže ďalšia je možná najskôr o hodinu po tomto behu. Opravy menia len manuál (krok 39), `README.md` a zápisy v zozname, kód aplikácie sa nezmenil.

**Nahlásené, nezmenené.** (a) Krok 38 („Premenovanie – jednotlivec“) žiada len „úplne iné“ meno (vymyslené slovo, ktoré sa nezhoduje s iným účtom ani s mestom alebo okresom účtu A), bez pravidla, že nové meno neobsahuje slovo pôvodného mena ani ako jeho časť; ide o rovnakú slabinu ako v riadku 19 tabuľky. Krok 38 som nemenil, lebo ručný test K90 prešiel a K90 je zlúčená. (b) Rozdiel medzi hľadaním na `/search` (ľubovoľné slovo) a v Nástenke (všetky slová), ktorý potvrdil aj scenár (d) jednorazového testu, ostáva nezapísaný a čaká na rozhodnutie majiteľa. (c) Dve nápovedy nástroja LanguageTool v komentári k riadku 319 (čiarka pred „ako“ pri „ani ako časť“ a pri „funguje ako doteraz“) nie sú nález CodeRabbitu a v týchto dvoch spojeniach sa čiarka bežne nepíše; text som kvôli nim nemenil.

**Overenie opráv siedmeho kola (R103).**

- *Manuál proti kódu.* Bod „Osobný účet bez zmeny“ som po zmene prečítal celý v poradí, v akom ho vykoná tester (zapamätať iniciály, overiť lokalitu, premenovať na nové meno bez slov pôvodného a s inými iniciálami, hľadať, vrátiť meno až po bode Iniciály avatara), a porovnal s `search_word_groups.py` (`user_term_q`, `user_name_term_q`). Ďalšia nezhoda sa nenašla.
- *Jednorazový backendový test.* Skutočný `PATCH` profilu osoby (`first_name`, `last_name`), hľadanie z účtu diváka na Nástenke (`dashboard_search`) aj na `/search` (`search_global`), SQLite, vypisovali sa len hodnoty áno/nie; súbor som po behu zmazal a strom ostal čistý. Výsledky päť scenárov sú v riadku 19 tabuľky.
- *README.* Porovnanie po slovách ukázalo len zamýšľané zmeny („Pred R134 agent po“ namiesto „Po“, odstránené „agent“ za „pripomienkami“, doplnená podmienka o výslovnom povolení majiteľa s vysvetlením v zátvorke); zvyšok `README.md` je zhodný a zmenené riadky majú najviac 139 znakov. Text rozhodnutia R134 sa nemenil.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (beh s čistou vyrovnávacou pamäťou bajtkódu): 770 prešlo a 2 preskočené po troch opravách, pred zápisom karty a denníka (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia); beh po ich zápise: 770 prešlo a 2 preskočené.
- *Diff.* Commity siedmeho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa.

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave siedmeho kola (ôsme kolo sa nespustilo bez pokynu majiteľa). Krok 39 som nevykonal ručne ani na skutočnom iPhone; jeho znenie som prešiel len proti kódu a jednorazovému testu. CI na commitoch siedmeho kola sa v čase zápisu ešte nezistila.


### Ôsme kolo (commit `052f4889`)

Ôsme kolo som spustil na výslovný pokyn majiteľa („Spustiť 8. kolo“); strop 5 kôl z R134 platí ďalej a deviate kolo bez nového pokynu sám nespustím. Komentár `@codex review` pridal agent o 07:35 UTC, komentár `@coderabbitai review` o 08:09 UTC (hodinový limit CodeRabbitu od jeho predošlého behu o 07:05 UTC uplynul). **Codex: bez nálezu** (potvrdenka „Didn't find any major issues“ na `052f4889da`, 07:37 UTC); je to jeho ôsma kontrola po sebe bez nálezu (potvrdenky na `47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd`, `d87ea8b6`, `36ac93b0` a `052f4889`). **CodeRabbit** dokončil kontrolu o 08:16 UTC (recenzia `6407010584` na `052f4889`): 1 inline pripomienka Minor (`dymovy_test.md` riadok 319) a 1 architektonický nález (Trivial) v tele recenzie. Svoj komentár zo siedmeho kola (`dymovy_test.md` riadok 319) označil sám ako „Addressed in commits 82a20b2 to 052f488“. CI na `052f4889`: `checks` (07:34 UTC) aj `backend-postgres` (07:33 UTC) prešli (success). Po tomto behu CodeRabbit hlási, že z bezplatného limitu 1 kontroly za hodinu mu ostáva 0.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 22 | `dymovy_test.md:319` (Minor) | premenovanie „Anna Bo“ na „Ziran'navik“ má rozdielne iniciály a nové meno neobsahuje slová pôvodného, no slug sa tvorí bez apostrofu (`zirannavik`) a `/search` účet nájde podľa „anna“ v slugu, takže by bod „Osobný účet bez zmeny“ nesprávne zlyhal; treba skontrolovať aj slug | čítanie `user.py` (`_generate_base_slug`: bez diakritiky, malé písmená, medzera na bodku, znaky mimo `a-z`, číslic, bodky a pomlčky sa vypustia), `search_global.py` (riadky 169 až 179: `accent_insensitive_contains_q("slug", term)`, teda zhoda s časťou slugu), `name_validation.py` (v mene sú povolené apostrof aj typografický apostrof `’`, ktorý dosadí klávesnica iPhonu) a `search_word_groups.py` (Nástenka slug nečíta) a jednorazový backendový test (SQLite, skutočný `PATCH` profilu, súbor po behu zmazaný): (a) osoba „Anna Bo“ premenovaná na „Ziran'navik“: slug `zirannavik`, „anna“ nie je v mene, ale je v slugu, `/search` „Anna“ účet nájde, Nástenka nie, nové meno sa nájde; (b) to isté s `’`; (c) firma „Anna“ premenovaná na „Ziran'navik“: rovnaké výsledky; (d) kontroly „Ziran Navik“ (slug `ziran.navik`), „Ziran-navik“ (slug `ziran-navik`) a „Zora Kováč“ (slug `zora.kovac`): hľadanie „Anna“ (pri „Zora Kováč“ aj „Bo“) účet nenájde | platný; pravidlo „žiadne slovo pôvodného mena ani ako časť dlhšieho slova“ platilo len pre samotné meno, nie pre slug, ktorý sa z mena skladá bez znakov mimo `a-z`, číslic, bodky a pomlčky; ide o nesprávne zlyhanie ručného testu, nie o chybu aplikácie (hľadanie podľa slugu je súčasťou `/search`) | bod „Osobný účet bez zmeny“: pravidlo o slugu s príkladom „Ziran'navik“ a odporúčanie písať nové meno len z písmen a medzier; rovnaká chyba je pri novom názve firmy B (potvrdil ju scenár (c)), preto tam odkaz na to pravidlo (susedný bod, rovnaká príčina), `175a8dc7` |
| 23 | `README.md`, postup kôl od R134 (architektonický nález, Trivial) | R134 deleguje spustenie kontrol na agenta, ale postup neviaže odoslanú požiadavku na commit, pre ktorý agent overil stav a oprávnenie na kolo; ak sa `head` zmení po overení a pred prevzatím požiadavky, integrácia môže skontrolovať inú revíziu a po piatom kole minúť kolo, na ktoré majiteľ dal súhlas (nález sám uvádza, že nie je doložené, že k tomu došlo) | čítanie `README.md` (postup kôl od R134 a „Stav pred spustením“) a textu R134 v `zaznamy_rozhodnutia_03.py`: spúšťací komentár `@coderabbitai review` ani `@codex review` neobsahuje commit a integrácia kontroluje `head` v čase prevzatia, takže medzera v postupe existuje; na vetve K91 však nahráva len agent a `head` som pred každým spustením overil tesne pred pridaním komentára. Pri ôsmom kole sa `commit_id` recenzie CodeRabbitu (`052f4889`) aj riadok „Reviewed commit“ v odpovedi Codexu (`052f4889da`) zhodujú s overeným `head`; k rozdielu nedošlo | platný ako medzera v postupe (Trivial, bez zistenej škody); do schváleného správania aplikácie ani do rozhodnutia R134 nezasahuje | `README.md`, postup kôl: nová veta „Väzba na commit“ (porovnať `head` a stav ešte raz tesne pred pridaním komentára, po ňom nenahrávať na vetvu do prevzatia kontroly, po dobehnutí porovnať skutočne skontrolovaný commit s overeným a pri rozdiele počítať kolo podľa skutočne skontrolovaného commitu a napísať to majiteľovi); text rozhodnutia R134 sa nemení, `234e7460` |

**Postup po R134.** Ôsme kolo sa spustilo na výslovný pokyn majiteľa a bolo posledným, ktoré som spustil. Nálezy z neho som overil a opravil (commity `175a8dc7` a `234e7460`, zápis v tomto commite), ale deviate kolo som sám nespustil: Codex ani CodeRabbit sa na týchto opravách nespustili a o ďalšom kole rozhoduje majiteľ („pokračuj“ alebo iný výslovný pokyn). CodeRabbit po tomto behu hlási 0 zostávajúcich kontrol z hodinového limitu, takže ďalšia by bola možná najskôr o hodinu po 08:09 UTC. Obe opravy sú v dokumentácii (manuál a README), takže zlúčenie aj bez deviateho kola nemení správanie aplikácie.

**Nahlásené, nezmenené.** (a) Krok 38 („Premenovanie – jednotlivec“) žiada len „úplne iné“ meno, bez pravidla o slove pôvodného mena a o slugu; ide o rovnakú slabinu ako v riadkoch 19 a 22 tabuľky. Krok 38 som nemenil, lebo ručný test K90 prešiel a K90 je zlúčená. (b) Rozdiel medzi hľadaním na `/search` (ľubovoľné slovo) a v Nástenke (všetky slová) ostáva nezapísaný a čaká na rozhodnutie majiteľa; jednorazový test ho znova potvrdil (hľadanie „Anna“ nájde účet so slugom `zirannavik` na `/search`, v Nástenke nie, lebo Nástenka slug nečíta). (c) Strop 5 kôl z R134 sa prekročil len na výslovné pokyny majiteľa (6., 7. a 8. kolo); deviate kolo bez nového pokynu nespustím.

**Overenie opráv ôsmeho kola (R103).**

- *Manuál proti kódu.* Po zmene som bod „Osobný účet bez zmeny“ a odsek prípravy kroku 39 (firma B) prečítal celé v poradí, v akom ich vykoná tester, a porovnal s `user.py` (`_generate_base_slug`), `search_global.py` (hľadanie podľa slugu), `search_word_groups.py` a `name_validation.py` (povolené znaky v mene). Ďalšia nezhoda sa nenašla.
- *Jednorazový backendový test.* Skutočný `PATCH` profilu osoby aj firmy, hľadanie z účtu diváka na Nástenke (`dashboard_search`) aj na `/search` (`search_global`), SQLite, vypisovali sa len hodnoty áno/nie; súbor som po behu zmazal a strom ostal čistý. Výsledky šiestich scenárov sú v riadku 22 tabuľky.
- *README.* Porovnanie po slovách ukázalo len zamýšľané zmeny (nová veta „Väzba na commit“ a presun začiatku vety „Po zániku relácie“ na nový riadok); zvyšok `README.md` je zhodný a zmenené riadky majú najviac 139 znakov. Text rozhodnutia R134 sa nemenil.
- *Zoznam.* `build.py --check` skončil kódom 0 (po opravách aj po zápise) a testy zoznamu prešli (770 prešlo, 2 preskočené, lebo testy presunu vo fronte vyžadujú dlhšiu frontu, než je terajšia).
- *Diff.* Commity ôsmeho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa.

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave ôsmeho kola (deviate kolo sa nespustilo bez pokynu majiteľa). Krok 39 som nevykonal ručne ani na skutočnom iPhone; jeho znenie som prešiel len proti kódu a jednorazovému testu. Jednorazové scenáre som nespúšťal na PostgreSQL (celý backendový balík beží v CI úlohe `backend-postgres`, no tieto scenáre v ňom nie sú). CI na commitoch ôsmeho kola sa v čase zápisu ešte nezistila.


### Deviate kolo (commit `64d43a70`)

Deviate kolo som spustil na výslovný pokyn majiteľa („Spustiť 9. kolo“); strop 5 kôl z R134 platí ďalej a desiate kolo bez nového pokynu sám nespustím. Komentár `@codex review` pridal agent o 08:55 UTC, komentár `@coderabbitai review` o 09:12 UTC (hodinový limit CodeRabbitu od jeho predošlého behu o 08:09 UTC uplynul). **Codex: bez nálezu** (potvrdenka „Didn't find any major issues“ na `64d43a7085`, 08:57 UTC); je to jeho deviata kontrola po sebe bez nálezu (potvrdenky na `47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd`, `d87ea8b6`, `36ac93b0`, `052f4889` a `64d43a70`). Obe kontroly bežali na overenom `head`: potvrdenka Codexu uvádza „Reviewed commit“ `64d43a7085` a súhrn CodeRabbitu „Last reviewed commit“ `64d43a70`. **CodeRabbit** dokončil kontrolu o 09:19 UTC (recenzia `6407835453` s `commit_id` `64d43a70`): 1 pripomienka Minor (Low value) v časti „Additional comments“ tela recenzie (`README.md` riadky 153 až 154), bez inline komentárov a bez architektonického nálezu. CI na `64d43a70`: `checks` (08:42 UTC) aj `backend-postgres` (08:38 UTC) prešli (success).

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 24 | `README.md:153–154` (Minor, Low value) | po zániku relácie obnovuje nový agent stav len z PR; spúšťací komentár neobsahuje overený commit, takže z PR nemusí zistiť nezhodu commitov (kontrola na inom commite než overenom) a pokyn „pozri ďalšie nálezy“ by tak mohol opraviť nález a spustiť ďalšie kolo; treba uložiť overený commit a stav zastavenia, alebo ich vyžiadať od majiteľa | čítanie `README.md` (riadky 144 až 155) a textu R134 v `zaznamy_rozhodnutia_03.py`; spúšťacie súbory (`trigger_codex.txt` a `trigger_coderabbit.txt`) naozaj neobsahujú commit, takže nezhodu od bežného priebehu (recenzia na staršom commite než je `head`) z PR rozlíšiť nemožno; počet kôl sa však z PR obnoví vždy: z recenzií CodeRabbitu (`commit_id`) a potvrdeniek Codexu („Reviewed commit“) vychádza v tomto PR 9 rôznych skontrolovaných commitov (`47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd`, `d87ea8b6`, `36ac93b0`, `052f4889`, `64d43a70`; každý má recenziu CodeRabbitu aj potvrdenku Codexu), takže kolo spotrebované na inom commite by sa započítalo ako každé iné; kolo nad 5 sa podľa riadkov 148 a 149 spúšťa len na výslovné povolenie majiteľa, ktoré platí pre jedno kolo; že pokyn „pozri ďalšie nálezy“ nie je takým povolením, text výslovne nehovoril, čo sa opravou doplnilo | platný ako nejasnosť v texte, nie ako chyba postupu: poistkou je počet kôl, nie uložený stav zastavenia; nový agent po nezhode do 5 kôl pokračuje v bežnej slučke R134 a nad 5 kôl sa zastaví. Doplnenie commitu do spúšťacieho komentára som nezvolil: komentár čítajú Codex aj CodeRabbit ako príkaz, ich reakciu na dodatočný text som neoveril a pätička komentára musí ostať doslovná; vyžiadať commit od majiteľa pri obnove by vrátilo každú obnovu k ručnému zadávaniu, ktoré R134 práve odstraňuje | `README.md`, postup kôl: nové vety „Zastavenie po nezhode commitov sa neukladá a netreba ho: poistkou je počet kôl, ktorý sa z PR obnoví vždy …“ a „Pokyn „pozri ďalšie nálezy“ nie je výslovným povolením kola nad 5 …“; text rozhodnutia R134 sa nemení, `55849a7d` |

**Postup po R134.** Deviate kolo sa spustilo na výslovný pokyn majiteľa a bolo posledným, ktoré som spustil. Nález z neho som overil a opravil (commit `55849a7d`); desiate kolo som sám nespustil: Codex ani CodeRabbit sa na tejto oprave nespustili a o ďalšom kole rozhoduje majiteľ (výslovný pokyn na jedno kolo). Bezplatný limit CodeRabbitu je zhruba jedna kontrola za hodinu (odhad z doterajších behov v tomto PR), takže ďalšia by bola možná najskôr o hodinu po 09:12 UTC. Oprava je v dokumentácii (README), takže zlúčenie aj bez desiateho kola nemení správanie aplikácie.

**Nahlásené, nezmenené.** (a) Krok 38 („Premenovanie – jednotlivec“) žiada len „úplne iné“ meno, bez pravidla o slove pôvodného mena a o slugu; ide o rovnakú slabinu ako v riadkoch 19 a 22 tabuľky. Krok 38 som nemenil, lebo ručný test K90 prešiel a K90 je zlúčená. (b) Rozdiel medzi hľadaním na `/search` (ľubovoľné slovo) a v Nástenke (všetky slová) ostáva nezapísaný a čaká na rozhodnutie majiteľa. (c) Strop 5 kôl z R134 sa prekročil len na výslovné pokyny majiteľa (6. až 9. kolo); desiate kolo bez nového pokynu nespustím. (d) Kód aplikácie a testy sa od commitu `7ac79978` (opravy nálezov 1. kola) nemenili; opravy nálezov 2. až 9. kola sú v dokumentácii.

**Overenie opravy deviateho kola (R103).**

- *README proti postupu.* Po zmene som odsek „Stav pred spustením“ prečítal ako nový agent po zániku relácie a prešiel tri prípady: (1) nezhoda commitov v 1. až 5. kole: nový agent počíta kolá z PR a pokračuje v bežnej slučke R134; (2) nad 5 kôl: kolo na inom commite sa započíta, výslovné povolenie majiteľa chýba, takže nový agent nič nespustí a napíše majiteľovi (riadky 148 a 149 a nová veta); (3) nejasný stav: pravidlo „nespustí nič a napíše majiteľovi“ ostáva.
- *Počet kôl z PR.* Zo všetkých recenzií CodeRabbitu a potvrdeniek Codexu v PR (`gh api`, strany po 100) vychádza 9 rôznych skontrolovaných commitov; každý z nich má obe kontroly.
- *README.* Porovnanie po slovách (`git diff --word-diff`) ukázalo 0 odstránených slov a len dve nové vety (4 pridané riadky, jeden riadok sa prelomil inak; najdlhší pridaný riadok má 136 znakov). Súbor s textom rozhodnutia R134 (`zaznamy_rozhodnutia_03.py`) sa nezmenil.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (beh s čistou vyrovnávacou pamäťou bajtkódu): 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia). Beh prebehol po oprave README, po zápise denníka a prepísaní `ZOZNAM.md`, pred zápisom tejto časti karty. Druhý beh po zápise karty: 770 prešlo a 2 preskočené.
- *Diff.* Commity deviateho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa: od commitu `7ac79978` sa nezmenil žiadny súbor mimo `docs/zoznam-nalezov/` (overené `git diff --stat` s vylúčením tejto cesty).

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave deviateho kola (desiate kolo sa nespustilo bez pokynu majiteľa). Krok 39 som nevykonal ručne ani na skutočnom iPhone. CI na commitoch deviateho kola sa v čase zápisu ešte nezistila.


### Desiate kolo (commit `6dc5ffa7`)

Desiate kolo som spustil na výslovný pokyn majiteľa („Spustiť desiate kolo“); strop 5 kôl z R134 platí ďalej a jedenáste kolo bez nového pokynu sám nespustím. Pred odoslaním som overil, že `head` je `6dc5ffa7`, že naň nebola žiadna recenzia ani potvrdenka a že po 09:45 UTC nepribudol žiadny komentár. Komentáre `@codex review` (10:21:33 UTC) a `@coderabbitai review` (10:21:34 UTC) som pridal po opätovnom overení `head` tesne pred každým z nich; hodinový limit CodeRabbitu od 09:12:53 UTC dovtedy uplynul. **Codex: bez nálezu** (potvrdenka „Didn't find any major issues“ s „Reviewed commit“ `6dc5ffa7f1`, 10:22:59 UTC; súhrn uvádza `has_any_findings: false` a `has_unresolved_findings: false`). Je to jeho desiata kontrola po sebe bez nálezu (potvrdenky na `47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd`, `d87ea8b6`, `36ac93b0`, `052f4889`, `64d43a70` a `6dc5ffa7`). **CodeRabbit** dokončil kontrolu o 10:30 UTC (recenzia `6408813223` s `commit_id` `6dc5ffa7`, zmeny `64d43a70` až `6dc5ffa7` v 4 súboroch): 1 architektonický bod (trivial), bez inline komentárov a bez ďalších pripomienok; starší architektonický bod z 8. kola sa v tejto recenzii neopakuje. CI na `6dc5ffa7`: `checks` (09:44 UTC), `backend-postgres` (09:41 UTC) aj kontrola CodeRabbit prešli (success).

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 25 | architektonický bod (trivial) v recenzii `6408813223`; postup kôl v `README.md` | po obnove R134 nový agent z PR nezistí, že majiteľ povolil dokončenie konkrétneho kola: ak majiteľ povolí 6. kolo, Codex ho dokončí a relácia zanikne pred odoslaním požiadavky pre CodeRabbit, commit je už započítaný ako šiesty a po pokyne „pozri ďalšie nálezy“ agent nad 5 kôl nič nespustí, hoci doplnenie kontroly na tom istom commite nie je podľa definície R134 siedme kolo; CodeRabbit tak chýba až do nového výslovného pokynu majiteľa (prípad nevyžaduje zmenu `head` ani neobchádza oprávnenie na zlúčenie) | čítanie `README.md` (riadky 134 až 158 na `6dc5ffa7`): kolo je podľa definície jeden beh CodeRabbitu a Codexu na jednom commite, počet kôl sa berie z rôznych skontrolovaných commitov, takže commit s jedinou dobehnutou kontrolou je už započítaný; pravidlá „Spustí len chýbajúcu kontrolu“ a „ak je stav nejasný, alebo by počet kôl presiahol 5 a majiteľ toto kolo výslovne nepovolil, nespustí nič a napíše majiteľovi“; spúšťacie komentáre (`trigger_codex.txt`, `trigger_coderabbit.txt`) obsahujú len spúšťací riadok a pätičku a súhrn Codexu uvádza len „Review trigger: Manual request“, takže povolenie majiteľa sa z PR zistiť nedá (je v správe majiteľa v relácii, ktorá mohla zaniknúť) | platný len ako upresnenie okrajového prípadu, nie ako chyba postupu: správanie je zámerné a bezpečné (po zániku relácie agent nad 5 kôl nič nespustí, lebo povolenie nevie overiť, a napíše majiteľovi), čo nález sám pripúšťa; definícia kola je správna a doplnenie CodeRabbitu na už započítanom commite je to isté kolo, nie ďalšie. Chýbalo však výslovné vyjadrenie, čo s takto rozbehnutým kolom nad 5 | `README.md`, postup kôl: nová veta „To isté platí pre kolo, ktoré sa našlo rozbehnuté nad 5 (napríklad Codex na commite dobehol a CodeRabbit chýba): …“ (commit `f389a7ac`); správanie sa nemení. Nezvolil som: nechať nového agenta doplniť chýbajúcu kontrolu sám, lebo by to rozvoľnilo pravidlo „povolenie platí len pre jedno kolo“ povolením, ktoré sa z PR nedá overiť; ani zaznamenanie povolenia komentárom v PR, lebo komentáre agenta sa zobrazujú pod menom majiteľa a nedalo by sa odlíšiť od povolenia, ktoré by si agent napísal sám |

**Postup po R134.** Desiate kolo sa spustilo na výslovný pokyn majiteľa a bolo posledným, ktoré som spustil. Nález z neho som overil a opravil (commit `f389a7ac`); jedenáste kolo som sám nespustil: Codex ani CodeRabbit sa na tejto oprave nespustili a o ďalšom kole rozhoduje majiteľ (výslovný pokyn na jedno kolo). CodeRabbit v recenzii uvádza, že jeho plán dáva najviac 1 zahrnutú kontrolu za hodinu a po tejto kontrole mu ostáva 0, takže ďalšia by bola možná najskôr o hodinu po 10:21 UTC. Oprava je v dokumentácii (README), takže zlúčenie aj bez jedenásteho kola nemení správanie aplikácie.

**Nahlásené, nezmenené.** (a) Nálezy 2. až 10. kola sa týkali len dokumentácie (manuál, README, zápisy v zozname) a nálezy 9. a 10. kola sú už len upresnenia okrajových prípadov postupu R134 (zánik relácie, počet kôl). Každá oprava vytvorí nový commit, ktorý nástroje ešte nevideli, takže ďalšie kolo formálne „bez nálezov na poslednom commite“ nepotvrdí, kým CodeRabbit nenájde ďalší okrajový prípad; odporúčam postup po tomto kole zastaviť. Zlúčenie je z hľadiska aplikácie bezpečné, lebo kód a testy aplikácie sa od commitu `7ac79978` nemenili. (b) Strop 5 kôl z R134 sa prekročil len na výslovné pokyny majiteľa (6. až 10. kolo). (c) Ostatné nahlásené položky z deviateho kola (slabšie znenie kroku 38 a rozdiel medzi hľadaním na `/search` a v Nástenke) ostávajú bez zmeny a čakajú na rozhodnutie majiteľa.

**Overenie opravy desiateho kola (R103).**

- *README proti postupu.* Po zmene som odsek „Stav pred spustením“ prečítal ako nový agent po zániku relácie a prešiel tri prípady: (1) kolo do 5 prerušené po dobehnutí Codexu: počet kôl sa vezme z PR, kolo je do 5 a platí „Spustí len chýbajúcu kontrolu“, takže agent doplní CodeRabbit; (2) kolo nad 5 prerušené rovnako: povolenie sa z PR nedá zistiť, agent nič nespustí a napíše majiteľovi, ktorá kontrola chýba (nová veta); (3) majiteľ odpovie, že sa má doplniť: agent spustí len chýbajúcu kontrolu na tom istom commite a podľa definície to nie je ďalšie kolo.
- *Zdroje v PR.* Potvrdenka Codexu (10:22:59 UTC, `6dc5ffa7f1`) a recenzia CodeRabbitu `6408813223` (10:30:43 UTC, `commit_id` `6dc5ffa7`) sú overené cez `gh api`. Údaj o limite 1 zahrnutej kontrole za hodinu je z tela tejto recenzie.
- *README.* Porovnanie po slovách (`git diff --word-diff`) ukázalo 0 odstránených slov a jednu novú vetu (3 pridané riadky, jeden riadok sa prelomil inak; najdlhší pridaný riadok má 135 znakov). Súbor s textom rozhodnutia R134 (`zaznamy_rozhodnutia_03.py`) sa nezmenil.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (beh s čistou vyrovnávacou pamäťou bajtkódu): 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia). Beh prebehol po oprave README, po zápise denníka, prepísaní `ZOZNAM.md` a zápise tejto časti karty.
- *Diff.* Commity desiateho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa: od commitu `7ac79978` sa nezmenil žiadny súbor mimo `docs/zoznam-nalezov/` (overené `git diff --stat` s vylúčením tejto cesty).

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave desiateho kola (jedenáste kolo sa nespustilo bez pokynu majiteľa). Krok 39 som nevykonal ručne ani na skutočnom iPhone. CI na commitoch desiateho kola sa v čase zápisu ešte nezistila.


### Jedenáste kolo (commit `e79f6211`)

Jedenáste kolo som spustil na výslovný pokyn majiteľa („Spustiť jedenáste kolo“); strop 5 kôl z R134 platí ďalej a dvanáste kolo bez nového pokynu sám nespustím. Pred odoslaním som overil, že `head` je `e79f6211`, že naň nebola žiadna recenzia ani potvrdenka, že CI je zelená (`checks` aj `backend-postgres`) a že po 10:41 UTC nepribudol žiadny komentár. Komentár `@codex review` (10:50:57 UTC) som pridal po opätovnom overení `head` tesne pred odoslaním. Hodinový limit CodeRabbitu od 10:21:34 UTC vtedy ešte neuplynul, preto som ho naplánoval; komentár `@coderabbitai review` (11:25:54 UTC) som pridal po novom overení stavu (`head` `e79f6211`, na ňom žiadna recenzia, po 10:50 UTC len môj spúšťací komentár pre Codex a jeho potvrdenka) a po opätovnom overení `head` tesne pred odoslaním. **Codex: bez nálezu** (potvrdenka „Didn't find any major issues. Bravo.“ s „Reviewed commit“ `e79f6211b7`, 10:52:23 UTC; súhrn uvádza stav „Completed“ o 10:52:25 UTC, `has_any_findings: false` a `has_unresolved_findings: false`). Je to jeho jedenásta kontrola po sebe bez nálezu (potvrdenky na `47185a93`, `7ac79978`, `751701e2`, `02e6b226`, `6e23a7bd`, `d87ea8b6`, `36ac93b0`, `052f4889`, `64d43a70`, `6dc5ffa7` a `e79f6211`). **CodeRabbit** dokončil kontrolu o 11:32 UTC (recenzia `6409702311` s `commit_id` `e79f6211`, odoslaná 11:32:56 UTC; zmeny `6dc5ffa7` až `e79f6211` v 4 súboroch: `README.md`, `ZOZNAM.md`, karta K91 a `stav.py`): 1 architektonický bod (trivial, „inferred“), bez riadkových komentárov. Skóre je **5/5 s rizikom zlúčenia „Minimal“** (v 10. kole 4/5 „Low“), riziko bezpečnostnej architektúry ostáva „Low“. Súhrn uvádza, že predtým nájdené nejasnosti postupu a manuálneho testu sú vyriešené a že v dodaných podkladoch nezostáva žiadny konkrétny problém blokujúci zlúčenie. Ponecháva však otvorený aj starší trivial bod z 10. kola (po zániku relácie nad stropom CodeRabbit nezačne, kým majiteľ nepotvrdí doplnenie) a sám uznáva, že doplnený postup správne rozlišuje chýbajúcu kontrolu od nového kola. CI na `e79f6211`: `checks` (10:47 UTC), `backend-postgres` (10:46 UTC) aj kontrola CodeRabbit prešli (success).

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 26 | architektonický bod (trivial, inferred) v recenzii `6409702311`; postup kôl v `README.md` | povinné zastavenie po kontrole iného commitu (ak integrácia skontroluje iný commit, než agent overil, agent to oznámi a ďalšie kolo nespustí) platí len v relácii, ktorá nezhodu zistila; ak relácia zanikne, nástupca po bežnom pokyne na obnovu vychádza z aktuálneho stavu PR a pri jednej chýbajúcej kontrole pod stropom ju môže spustiť bez samostatného vyriešenia nezhody; počet skontrolovaných commitov nenahrádza dôvod zastavenia (nález sám uvádza, že postup nedáva agentovi právo PR zlúčiť) | čítanie `README.md` (riadky 135 až 160 na `e79f6211`): pravidlo „Väzba na commit“ (po dobehnutí porovnať skontrolovaný commit s overeným, pri nezhode napísať majiteľovi a ďalšie kolo nespustiť) platí v relácii, ktorá nezhodu zistila, a veta v odseku „Po zániku relácie“ to výslovne uvádza („Zastavenie po nezhode commitov sa neukladá a netreba ho: poistkou je počet kôl…“); pravidlá „Stav pred spustením“ (spustí len chýbajúcu kontrolu, pri nejasnom stave alebo pri prekročení 5 kôl bez výslovného povolenia nič) a „Väzba na commit“ (`head` a stav sa overia tesne pred pridaním komentára, na vetvu sa nič nenahrá, kým kontrolu neprevezme integrácia) platia pre každého agenta pred každým spustením, takže nástupca po nezhode nespustí kontrolu na zastaranom stave; chýbajúca kontrola na už započítanom commite nie je podľa definície kola nové kolo (počet kôl sa berie z rôznych skontrolovaných commitov); nezhoda sama nič v PR nemení a agent len spúšťa kontroly, nezlučuje | platný len ako upresnenie zdôvodnenia, nie ako chyba postupu: správanie nástupcu (po overení `head` a stavu doplní len chýbajúcu kontrolu na aktuálnom commite pod stropom) je zámerné a bezpečné, čo nález sám pripúšťa. Moja veta však vynechanie zastavenia odôvodnila len počtom kôl, ktorý obmedzuje počet kontrol, ale neuvádzala dôvod zastavenia; presne to nález vytýka | `README.md`, postup kôl: veta teraz uvádza, že zastavenie po nezhode je oznámenie majiteľovi, že sa neukladá a netreba ho, lebo sa ďalej pokračuje až po pokyne majiteľa a pred každým spustením platia „Stav pred spustením“ a „Väzba na commit“, a že počet kôl len obmedzuje počet kontrol (commit `ef11c84a`); správanie postupu sa nemení. Nezvolil som: ukladať zastavenie do PR (komentáre agenta sa zobrazujú pod menom majiteľa a nedali by sa odlíšiť od jeho komentárov; čítať ho z časov komentárov a recenzií by pridalo zložitosť kvôli okrajovému prípadu bez dopadu na bezpečnosť), ani nútiť nového agenta, aby sa po každom zániku relácie zastavil (zablokovalo by to bežné doplnenie chýbajúcej kontroly na započítanom commite) |

**Postup po R134.** Jedenáste kolo sa spustilo na výslovný pokyn majiteľa a bolo posledným, ktoré som spustil. Nález z neho som overil a opravil (commit `ef11c84a`); dvanáste kolo som sám nespustil: Codex ani CodeRabbit sa na tejto oprave nespustili a o ďalšom kole rozhoduje majiteľ (výslovný pokyn na jedno kolo). CodeRabbit v recenzii uvádza, že jeho plán dáva najviac 1 zahrnutú kontrolu za hodinu a po tejto kontrole mu ostáva 0, takže ďalšia by bola možná najskôr o hodinu po 11:25 UTC. Oprava je v dokumentácii (README) a mení len zdôvodnenie vety, takže zlúčenie aj bez dvanásteho kola nemení správanie aplikácie.

**Nahlásené, nezmenené.** (a) Nálezy 2. až 11. kola sa týkali len dokumentácie (manuál, README, zápisy v zozname) a nálezy 9., 10. a 11. kola sú už len upresnenia okrajových prípadov postupu R134 (zánik relácie, počet kôl, nezhoda commitov). Každá oprava vytvorí nový commit, ktorý nástroje ešte nevideli, takže ďalšie kolo formálne „bez nálezov na poslednom commite“ nepotvrdí, kým CodeRabbit nenájde ďalší okrajový prípad; v 11. kole však skóre stúplo na 5/5 s rizikom zlúčenia „Minimal“ a súhrn uvádza, že nezostáva žiadny konkrétny problém blokujúci zlúčenie. Odporúčam postup po tomto kole zastaviť. Zlúčenie je z hľadiska aplikácie bezpečné, lebo kód a testy aplikácie sa od commitu `7ac79978` nemenili. (b) Strop 5 kôl z R134 sa prekročil len na výslovné pokyny majiteľa (6. až 11. kolo). (c) V súhrne CodeRabbitu ostáva otvorený aj starší trivial bod z 10. kola (po zániku relácie nad stropom CodeRabbit nezačne, kým majiteľ nepotvrdí doplnenie): je to zámerné správanie, lebo povolenie majiteľa sa z PR nedá zistiť, a CodeRabbit sám uznáva, že doplnený postup správne rozlišuje chýbajúcu kontrolu od nového kola; nemením ho. (d) Ostatné nahlásené položky (slabšie znenie kroku 38 a rozdiel medzi hľadaním na `/search` a v Nástenke) ostávajú bez zmeny a čakajú na rozhodnutie majiteľa.

**Overenie opravy jedenásteho kola (R103).**

- *README proti postupu.* Po zmene som odseky „Stav pred spustením“, „Väzba na commit“ a „Po zániku relácie“ prečítal ako nový agent po zániku relácie a prešiel tri prípady: (1) nezhoda commitov pod stropom, relácia zanikla po oznámení majiteľovi, na aktuálnom `head` chýba jedna kontrola: počet kôl sa vezme z PR, commit je už započítaný, takže chýbajúca kontrola nie je nové kolo a po overení `head` a stavu a po opätovnom overení tesne pred komentárom ju agent spustí; (2) rovnaká nezhoda nad 5 kôl: pokyn „pozri ďalšie nálezy“ nie je povolením kola nad 5, povolenie sa z PR nedá zistiť, agent nič nespustí a napíše majiteľovi, ktorá kontrola chýba; (3) po nezhode nie je na aktuálnom `head` žiadna kontrola a počet kôl je pod 5: spustí obe ako ďalšie kolo do 5, a ak by počet presiahol 5, nespustí nič a napíše majiteľovi.
- *Zdroje v PR.* Potvrdenka Codexu (10:52:23 UTC, `e79f6211b7`) a recenzia CodeRabbitu `6409702311` (11:32:56 UTC, `commit_id` `e79f6211`, 0 riadkových komentárov) sú overené cez `gh api`. Výpis recenzií a potvrdeniek ukázal 11 rôznych skontrolovaných commitov (od `47185a93` po `e79f6211`), na každom jednu recenziu CodeRabbitu a jednu potvrdenku Codexu. Údaj o limite 1 zahrnutej kontrole za hodinu je z tela recenzie.
- *README.* Porovnanie po slovách (`git diff --word-diff`) ukázalo, že z pôvodnej vety zmizli len slová zdôvodnenia („poistkou je počet kôl, ktorý“ a „lebo“) a zmenila sa interpunkcia na troch miestach; pôvodná veta sa rozdelila na dve. Podľa `git diff --stat` sa nahradili 2 riadky 4 riadkami (4 pridané, 2 odstránené; najdlhší riadok má 134 znakov) a `git diff --check` je čistý. Súbor s textom rozhodnutia R134 (`zaznamy_rozhodnutia_03.py`) sa nezmenil.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (beh s čistou vyrovnávacou pamäťou bajtkódu): 770 prešlo a 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu, než je terajšia). Beh prebehol po oprave README, po zápise denníka, prepísaní `ZOZNAM.md` a zápise tejto časti karty.
- *Diff.* Commity jedenásteho kola menia len súbory v `docs/zoznam-nalezov/`.
- *Dopad na E2E:* žiadny. `frontend/e2e` sa nemenil.
- *Kód aplikácie.* Nezmenil sa: od commitu `7ac79978` sa nezmenil žiadny súbor mimo `docs/zoznam-nalezov/` (overené `git diff --stat` s vylúčením tejto cesty).

**Čo som neoveril.** Beh Codexu a CodeRabbitu po oprave jedenásteho kola (dvanáste kolo sa nespustilo bez pokynu majiteľa). Krok 39 som nevykonal ručne ani na skutočnom iPhone. CI na commitoch jedenásteho kola sa v čase zápisu ešte nezistila.
