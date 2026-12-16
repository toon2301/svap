# K89: zápis zlúčenia K88 (PR #372), ručný test kroku 37 a návrh dávky PO-B

**Vetva:** `K89` z `main` `939909e` (po PR #372, K88). **Agent:** Claude. **Zadanie:** rutinný zápis zlúčenia predošlej dávky (rovnaký postup ako karta K88, časť 1, pre K87/PR #371) a podľa správy majiteľa z 16. 12. 2026 zápis výsledku ručného testu kroku 37 (nález 432); následne návrh ďalšej dávky K89 **bez implementácie** – kód sa v tejto vetve nemení.

**Ako čítať túto kartu bez konverzácie:** časť 1 je zápis zlúčenia K88 a výsledku kroku 37; časť 2 je návrh dávky K89 (bez implementácie, čaká na schválenie).

## 1. Zápis zlúčenia K88 (PR #372) a ručného testu kroku 37

PR #372 (`K88` → `main`) je zlúčený (16. 12. 2026 o 12:56 UTC, merge `939909e`; overené cez `gh api repos/toon2301/svap/pulls/372` a `git log origin/main`). Podrobnosti implementácie a kontroly PR sú v karte K88 (`karty/K88_zapis_K87_430_431.md`, časti 6 až 8); táto karta len formalizuje zápis po zlúčení.

**Čo PR #372 obsahoval (zhrnutie, podrobne v karte K88):**

- **Nález 432** (R129): bublinka zoznamu lajkujúcich na cudzom profile na mobile dostala vlastný štvrtý stĺpec mriežky (`variant="actionButton"`, 44 × 40 px, zaoblenie 16 px) – rovnaká výška, zaoblenie a zarovnanie ako ostatné tri tlačidlá, rovnaký vzor ako už schválený na počítači (nález 429). Overené meraním v Chromiu na skutočnom kóde (96 kombinácií, 0 odchýlok) a jediný ručný test tejto dávky bol krok 37 (nižšie).
- **Nálezy 22, 23, 24, 26 a 3** (R130): päť malých, nezávislých úprav bez zmeny vzhľadu – neplatné ID zvýraznenia v adrese sa teraz ignoruje (22); odstránené dva nedosiahnuteľné `catch` (23, 3) a nadbytočné `Number.isFinite` (3 a 26); záloha zvýraznenia v `sessionStorage` sa maže aj pri troch doteraz opomenutých cestách (24); odstránené ďalšie nadbytočné/nedosiahnuteľné miesta – zdvojené zatvorenie vyhľadávania, zbytočné `user?.`, zdvojené `?? null`, šesť nedosiahnuteľných `typeof window` (26). Všetkých 11 kódových commitov malo vlastný nový alebo upravený test a dôkaz (mutácie alebo dôkaz nedosiahnuteľnosti); tieto nálezy sa podľa R130 manuálne netestovali.
- **Nové nálezy 433** (štyri zdvojené `?? null` v `DashboardContent.tsx`, 711 riadkov – mimo rozsahu K88, súbor sa nemenil) **a 434** (testy sa nikde nekontrolujú kompilátorom TypeScript – rozsah nezistený, NEJASNÉ) boli len zapísané, neopravovali sa.
- Po otvorení PR majiteľom: Codex bez nálezu, CodeRabbit 1 platný nález (zastaraná veta v hlavičke zoznamu, ktorá ešte tvrdila, že nálezy 430/431 čakajú na ručný test kroku 36, hoci už mali `rucny_test='prešiel'') – opravené v karte K88, časť 8.

**Ručný test kroku 37 (majiteľ, 16. 12. 2026):** bublinka zoznamu lajkujúcich na cudzom profile na mobile, skutočný iPhone. **5/5 povinných kontrol prešlo bez výhrad, žiadne nové nálezy.**

Zapísané:

- `zapis.py zlucene --vetva K88 --pr '#372' --merge 939909e --cas '16. 12. 2026 o 12:56 UTC'` — nálezy 22, 23, 24, 26, 3 a 432 majú `zlucene=True` (`zaznamy_hotove_04.py`).
- `zapis.py rucny-test --vetva K88 --nalezy 432 --vysledok prešiel --datum '16. 12. 2026' --poznamka '…'` — nález 432 má `rucny_test='prešiel'`, s poznámkou o výsledku kroku 37.
- Nálezy 22, 23, 24, 26 a 3 nemajú pole `rucny_test` (R130: manuálne sa netestujú, rovnako ako 422/423 pri R121) – `zlucene=True` ich uzatvára úplne.
- `zapis.py zmena --json …` — nový záznam denníka (`stav.ZMENY`) a nový stav hlavičky `main` `939909e` (po PR #372: K88).

Nález 262 ostáva otvorený (R123, samostatné prebratie zobrazovania Nástenky pred etapami B a C). Nálezy 424, 425 a 427 (K84) ostávajú `caka`, bez zmeny.

## 2. Návrh dávky K89 (bez implementácie, čaká na schválenie)

**Východisko (fronta po zápise):** 1. až 4. (resp. 1., 2., 3. a 9.) čakajú na majiteľa (358, 379, 176, 262, 391 – bez zmeny), dávky PO-A (22, 23, 24, 26) sú vybavené v K88. **Prvá voľná položka fronty je dávka PO-B** (nálezy 247, 248, 250, 256) – pôvodný návrh kolegu zo 6. 11. 2026, po oprave APP-05 (K4) a reviewe K5, doteraz neriešený.

**Obsah dávky PO-B:**

| Nález | Súbor (riadkov) | Čo |
| --- | --- | --- |
| 247 | `search/hooks/useSearchApi.tsx` (223) | Klik na položku histórie sa pri písaní ruší až po odoslaní hľadania (debounce), nie hneď – rozbehnutý klik treba zrušiť hneď pri zmene textu v poli. |
| 248 | `search/hooks/useSearchApi.tsx` (223) | Pri zrušení kliku textovým hľadaním sa `isRevalidating` nezresetuje (v dnešnom UI nedosiahnuteľné, ale patrí k tej istej oprave ako 247). |
| 250 | `dashboard/hooks/useDashboardNavigation.tsx` (514 – **súbor sa nemení**, len test) | Chýba test na reset súhrnu profilu (`setViewedUserSummary(null)`) pri otvorení profilu z vyhľadávania. |
| 256 | `FeedLikersDialog.tsx` (209) | Otvára profil vlastným eventom namiesto spoločného `openUserProfile()` (vzor v `feedProfileNavigation.ts`); zjednotiť a doplniť test. |

Všetky štyri sú vo fronte označené **JASNÉ** (agent len overí, že nález platí, a opraví). Žiadna z nich nemení vzhľad (247 a 248 sú len načasovanie zrušenia, 250 je len nový test, 256 je zjednotenie na existujúci spoločný vzor) – R49 by sa pri doslovnej oprave nemal týkať. Žiadny zo súborov, ktorý sa má **meniť**, nie je nad 500 riadkov; `useDashboardNavigation.tsx` (514) sa podľa návrhu kolegu len dopĺňa o test, nie mení.

**Možnosti rozsahu K89:**

- **A (odporúčam): všetky štyri naraz, rovnako ako PO-A v K88.** 247 a 248 sú ten istý súbor a podľa kolegovho zadania patria k sebe; 250 je samostatný, izolovaný test; 256 je samostatná, izolovaná zmena. Žiadny súbor sa neprekrýva medzi nálezmi. Pred opravou pri každom znovu overím čítaním aktuálneho kódu, že nález stále platí presne tak, ako je zapísaný (podklad je zo 6. 11. 2026, teda viac než mesiac starý) – ak sa niečo medzičasom zmenilo, zastavím sa a nahlásim namiesto tichej opravy.
- **B: len 247 a 248** (jeden súbor, najmenšia uzavretá dvojica), 250 a 256 do ďalšej dávky.
- **C: iný výber alebo iná PRED/PO položka podľa vášho rozhodnutia** namiesto PO-B.

**Ručný test:** navrhujem žiadny (rovnako ako pri 22, 23, 24, 26 a 3) – všetky štyri sú buď časovanie vnútornej logiky, alebo len testy/zjednotenie na existujúci vzor, bez zmeny vzhľadu či používateľom viditeľného správania mimo opravovanej chyby. Potvrdíte pri schvaľovaní rozsahu.

**Čo potrebujem od majiteľa:** (1) rozsah K89 – A, B alebo C; (2) potvrdenie, že ručný test nie je pri tejto dávke potrebný. Po odpovedi zapíšem rozhodnutie (R131) a pustím sa do mapovania a opravy v tej istej vetve.

**Čaká na majiteľa zo skorších kôl (bez zmeny):** ručné testy 424, 425 a 427 (K84), 358, 379, 176, 391, samostatné prebratie zobrazovania Nástenky pred etapami B a C nálezu 262 (R123), staré rozhodnutia R1, R3 až R7, R10 až R12, a novo zapísané nálezy 433 (výnimka z limitu 500 riadkov pre `DashboardContent.tsx`, keď príde jeho rad) a 434 (NEJASNÉ, treba najprv zmerať rozsah).

**Kontroly tejto vetvy:** mení sa len `docs/zoznam-nalezov/` (zápis, karta); kód a testy aplikácie sa nemenili, Jest/`tsc`/ESLint teda nebežali. `build.py --check` a `pytest docs/zoznam-nalezov/testy` sú v commit správe nižšie.

## 3. Mapovanie nálezu 435 – vyhľadávanie nájde používateľa podľa pôvodného mena

**Zadanie majiteľa (16. 12. 2026):** pri hľadaní „sva“ sa v Nástenke zobrazí používateľ Peter, ktorý sa predtým volal Svaply; podozrenie, že vyhľadávanie pracuje aj po premenovaní so starým menom. Úloha: zmapovať proces, overiť skutočnú príčinu (podľa akých údajov sa hľadá), zistiť všeobecnosť, navrhnúť opravu skutočnej príčiny a posúdiť spojenie s PO-B. **Bez zmeny kódu** – len mapovanie.

### 3.1 Príčina (overené v kóde, nie odhad)

Pri **bežnej registrácii** (`frontend/src/components/register/useRegisterForm.ts`, r. 340-349) je na obrazovke jediný vstup „Používateľské meno“ (`auth.username` = „Používateľské meno“). Pri odoslaní sa táto hodnota uloží **naraz do dvoch polí**: do `username` (ako je) a do `first_name` (jednotlivec) alebo aj do `company_name` (firma) – `first_name: formData.username.trim()`. Pri **prihlásení cez Google** (`backend/accounts/views/google_oauth_simple.py`, r. 364-380) je to inak: `username` sa odvodí z emailu (časť pred `@`, s číselným rozlíšením kolízií), úplne nezávisle od `first_name`/`last_name`, ktoré prídu z Google účtu (`given_name`/`family_name`).

Zobrazené meno (`User.display_name`, `backend/accounts/models/user.py` r. 153-162, cez `get_canonical_display_name`) sa počíta z `first_name`+`last_name`, alebo z `company_name`; na `username` padá späť **len keď sú prázdne**. Pri bežnej registrácii je teda hneď na začiatku `username == first_name` (display_name ukáže to isté). Keď používateľ neskôr **zmení meno** cez úpravu profilu – `first_name`/`last_name`/`company_name` sú v `UserProfileSerializer` bežné zapisovateľné polia, nie `read_only` (`backend/accounts/profile_serializers.py`, r. 58-126) – zmení sa `display_name`, prepočíta sa aj `slug` (`User.save()`, r. 232-282, porovná starý a nový `display_name`), **ale `username` ostane presne taký, aký bol pri registrácii.** Nič v appke ho inak nemení: `backend/accounts/signals.py` (300 riadkov) `username` vôbec nespomína a profil naň nemá vstup (frontend nikde nerenderuje editovateľné pole `username` mimo registrácie – overené `grep` cez celý `frontend/src`).

Vyhľadávanie pritom `username` používa ako plnohodnotné kritérium zhody AJ ako signál relevancie, na **troch miestach**:

| Miesto | Súbor | Riadky |
| --- | --- | --- |
| Globálne vyhľadávanie (verejné, aj bez prihlásenia – `AllowAny`) | `backend/accounts/views/search_global.py` | 158-195 |
| Vyhľadávanie v Nástenke | `backend/accounts/views/dashboard_views/search.py` | 329-358 |
| Spoločná funkcia `user_term_q` (používa ju vyhľadávanie v Nástenke) | `backend/accounts/views/search_word_groups.py` | 67-77 |

Výsledok vyhľadávania (`SearchUserResultSerializer`, `search_global.py` r. 47-68: `id`, `display_name`, `slug`, `user_type`, `location`, `district`, `is_verified`, `avatar_url`, sociálne siete) **`username` vôbec neobsahuje** – hľadajúci teda nemá ako zistiť, prečo sa mu „Peter“ zobrazil pri hľadaní „sva“.

**Záver:** nejde o vyrovnávaciu pamäť ani o oneskorené prekreslenie (žiadny cache/index sa pri hľadaní nepoužíva – `search_lookups.py`'s `unaccent_lower` transform číta živý stĺpec priamo v SQL dopyte). Ide o to, že `username` je od registrácie **nezávislé** pole, ktoré sa po nej už nikde neaktualizuje, a vyhľadávanie ho napriek tomu rovnocenne prehľadáva.

### 3.2 Všeobecnosť

Nejde o chybu jedného účtu. Platí pre **každého používateľa**, ktorý si po registrácii zmenil meno cez nastavenia profilu – nech sa volal čokoľvek, jeho pôvodné meno (pri bežnej registrácii) alebo časť emailu (pri Google prihlásení) ostáva navždy súčasťou vyhľadávania, bez súvisu s tým, čo dnes vidno na profile. Mierne aj súkromie: pri Google účtoch je `username` časť emailu pred `@` a globálne vyhľadávanie je verejné aj bez prihlásenia – niekto, kto uhádne časť cudzej emailovej adresy, môže nájsť jej profil aj po zmene mena.

Ten istý koreň (zastaraný `username`) sa menej nápadne prejavuje aj v `frontend/src/components/dashboard/modules/BlockedUsersModule.tsx` (r. 63-65): zoznam blokovaných ukazuje pod aktuálnym menom aj „@“ + starý `username`. Je to iný kontext (nie vyhľadávanie) a zatiaľ sa to len zapisuje, nerieši – pozri otázku 3 nižšie.

**Zapísané ako nález 435** (skupina PRED NASADENÍM, dopad stredný, zložitosť stredná, balík „Vyhľadávanie a Sledovania“ – rovnaký balík už majú súvisiace nálezy 247/248).

### 3.3 Navrhovaná oprava skutočnej príčiny

Neopravovať prejav (napr. skrývať „čudné“ výsledky), ale odstrániť `username` z kritérií zhody a z relevancie vo všetkých troch miestach z tabuľky v 3.1:

- `search_global.py` r. 175 (`accent_insensitive_contains_q("username", term)` v `uq`) a r. 185 (`When(username__iregex=q_pattern, ...)` v `relevance`) – oba riadky odstrániť.
- `search_word_groups.py` r. 74 (`user_term_q`: odstrániť `accent_insensitive_contains_q("username", term)`).
- `dashboard_views/search.py` r. 348 (`When(username__icontains=raw_query, then=3)` – odstrániť; `build_user_search_query` použitý na r. 338 sa opraví automaticky cez `user_term_q`).

Stĺpec `username` v modeli sa nemení (ostáva Djangov interný, jedinečný stĺpec – naň sa viaže `REQUIRED_FIELDS`, registrácia aj Google prihlásenie). Keďže pri bežnej registrácii je `username` vždy zhodný s pôvodným `first_name`/`company_name`, odstránenie z vyhľadávania **nestratí žiadnu dnešnú zhodu** pre nepremenovaných používateľov (nájde ich aj naďalej cez `first_name`/`last_name`/`company_name`, ktoré majú rovnakú hodnotu) – zmení sa len to, že sa prestane nájsť **podľa starého mena po premenovaní** (presne to, čo malo prestať).

**Dôsledok pre testy:** časť existujúcich testov vyhľadávania (`backend/accounts/test/test_search_*.py`, `test_dashboard_search_*.py`) má vo fixture nastavené len `username` bez `first_name` – takýto test treba pri oprave prejsť jednotlivo a tam, kde by zhoda padla len na `username`, doplniť meno, nech test aj naďalej overuje to, čo má (pri rýchlej previerke v K89 som nenašiel test, ktorý by zhodu spoliehal výlučne na `username` odlišný od mena, ale úplné potvrdenie dá až beh testov pri implementácii). Nové testy (návrh): „hľadanie podľa starého mena po premenovaní nenájde nikoho“ a „hľadanie podľa aktuálneho mena funguje aj po premenovaní“ – pre globálne vyhľadávanie aj pre vyhľadávanie v Nástenke.

**Ručný test:** navrhujem jeden krátky manuálny test na produkcii presne scenárom majiteľa (premenovať testovací účet, počkať na nasadenie, vyhľadať staré meno → žiadny výsledok; vyhľadať nové meno → nájde) – ide o produkčné dáta (skutočné prihlásenie, skutočné vyhľadávanie), nie len o kód, podobne ako krok 37 pri náleze 432.

### 3.4 Spojenie s PO-B v jednej vetve K89 – posúdenie

**Neodporúčam spájať.** PO-B (247, 248, 250, 256) sú štyri drobné, izolované opravy frontendu/testov z fronty, bez vzhľadovej zmeny, bez rizika pre iné funkcie. Nález 435 je naproti tomu:

- zásah do **dvoch najpoužívanejších vyhľadávacích ciest appky naraz** (globálne aj Nástenka) – väčší dosah ako ktorákoľvek položka PO-B;
- vyžaduje **nové regresné testy** špeciálne pre scenár „po premenovaní“ (v PO-B stačí doplniť/upraviť existujúce testy);
- má **nevybavenú vedľajšiu otázku** (`BlockedUsersModule.tsx`, otázka 3 nižšie), kým PO-B je bez otvorených otázok;
- pravdepodobne vyžaduje **ručný test na produkcii** (iný druh overenia než automatické testy pri PO-B).

Miešanie by porušilo zásadu „malé, logicky oddelené zmeny“ (AGENTS.md) bez vecného dôvodu – obe dávky sú nezávislé (žiadny spoločný súbor) a dajú sa zlúčiť do `main` v ľubovoľnom poradí. Odporúčam: **K89 ostáva len PO-B** (rozsah A, už schválený), nález 435 ako **samostatné ďalšie kolo** (K90) hneď po K89, s vlastným plánom a testami nižšie.

### 3.5 Otázky pre majiteľa (pred implementáciou)

1. **Samostatné kolo, alebo predsa spolu s K89?** Odporúčam samostatné kolo K90 (dôvody v 3.4). Ak napriek tomu chcete oboje v jednej vetve, urobím to.
2. **`BlockedUsersModule.tsx` (zastaraný „@username“ v zozname blokovaných):** opraviť v tom istom kole ako nález 435 (rovnaký koreň), alebo zapísať ako samostatný nález a riešiť inokedy?
3. **Ručný test na produkcii** (premenovanie testovacieho účtu a overenie vyhľadávania pred/po) – súhlasíte, že je pri tomto náleze potrebný, podobne ako krok 37 pri náleze 432?

Po odpovedi zapíšem rozhodnutie (R132) a pustím sa do opravy – kód sa dovtedy nemení.
