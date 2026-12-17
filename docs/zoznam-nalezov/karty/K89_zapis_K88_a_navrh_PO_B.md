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

## 4. Rozhodnutie majiteľa (R132) a implementácia K89 (nálezy 247, 248, 250, 256)

**Rozhodnutie majiteľa (16. 12. 2026, R132, úplný text v `zaznamy_rozhodnutia_03.py`):** rozdelenie na dve samostatné kolá, K89 a K90, s jednorazovo upraveným postupom (neplatí natrvalo). K89 rieši len 247, 248, 250 a 256 podľa schváleného plánu (rozsah A z časti 2) so všetkými potrebnými automatickými testami; agent nahrá vetvu, **PR otvára majiteľ**; po otvorení čakáme na kontrolu CodeRabbitom a CI a opakujeme ju, kým nezostane žiadny nevyriešený platný nález; po zlúčení K89 agent pokračuje rovno prípravou K90 z aktuálneho `main` (nález 435 + `BlockedUsersModule.tsx` ako vlastný nález v tej istej vetve). Ručné testovanie oboch kôl sa urobí spoločne až po zlúčení a nasadení OBOCH vetiev; agent vopred pripraví scenáre (premenovanie, globálne vyhľadávanie, Nástenka, Google účty, zoznam blokovaných).

Táto časť zaznamenáva implementáciu nálezov 247, 248, 250 a 256; nález 435 a `BlockedUsersModule.tsx` idú do K90 podľa rozhodnutia.

### 4.1 Nálezy 247 a 248 – `search/hooks/useSearchApi.tsx`, `useSearchRequestGuard.ts` (commit `90fef07`)

Oba nálezy pri opätovnom overení kódu platili presne tak, ako ich zapísal kolega 6. 11. 2026, hoci súbor medzitým prešiel refaktorom (pribudli `useSearchRequestGuard`, `searchResultsCache`, `useSearchDiagnostics`) – rovnaká pretekárska podmienka v novej podobe.

- **247:** zdieľaný `searchAbortControllerRef` sa teraz ruší (`.abort()` + `null`) priamo v existujúcom `useLayoutEffect`e pri zmene kontextu (otázka/filter/účet), nie až keď o chvíľu napokon odošle 400 ms debounced `handleSearch` v `SearchModule.tsx`. Klik na položku histórie sa zruší hneď pri prvom stlačení klávesy, nie až po celom oneskorení.
- **248:** nový `isOwner(request)` v `useSearchRequestGuard.ts` – na rozdiel od `isCurrent` neberie do úvahy signál zrušenia, takže zostáva `true` aj vtedy, keď požiadavku zrušilo niečo mimo strážcu (klik na históriu cez zdieľaný controller) bez toho, aby jej miesto prevzala novšia. `handleSearch`'s `finally` dostal vetvu `else if (requestGuard.isOwner(request)) setIsRevalidating(false)` – zrušené hľadanie si tak samo vynuluje `isRevalidating`, keďže inak by to už nespravil nikto iný. `isSearching` sa v tejto vetve zámerne nemení (rieši si ho klik na históriu sám priamo) – predišlo sa tak riziku, že by sa počas vlastného overovania kliku na chvíľu zablysol stav „hľadanie skončilo“.

**Testy:** dva nové testy v existujúcom `useRecentSearches.race.test.tsx` (jeden v existujúcom `describe` bloku pre 247, jeden v novom samostatnom bloku pre 248). Mutačné overenie oboch (dočasné odstránenie opravy, test padol s presným, očakávaným rozdielom, potom obnovené) – podrobnosti v zázname `hotove` nálezov 247 a 248.

### 4.2 Nález 250 – chýbajúci test v `useDashboardNavigation.tsx` (commit `66247f5`)

Kód už bol správny (`setViewedUserSummary(null)` v `handleViewUserSkillFromSearch`, `setViewedUserSummary(summary ?? null)` v `handleViewUserProfileFromSearch`) – chýbal len test, presne ako uvádzal nález. Súbor (514 riadkov, nad limitom 500) sa nemenil, výnimka R49 teda netreba. Cesta používateľa overená čítaním kódu: obe obsluhy sú v produkcii zapojené cez `DashboardModuleContent.tsx` → `DashboardContentView` (`onViewUserSkillFromSearch`, `onViewUserProfile`). Nový súbor `useDashboardNavigation.viewedUserSummary.test.tsx` (2 testy); mutačné overenie (dočasné odstránenie riadku, test padol, obnovené).

### 4.3 Nález 256 – `FeedLikersDialog.tsx` (commit `b0da9af`)

`goToProfile` bez `onOpenProfile` (predvolené správanie Nástenky – `onOpenProfile` je vyplnené len na `/search` cez `useLikersProfileOpener`) teraz volá spoločné `openUserProfile(user, { beforeNavigate: onClose })` namiesto priameho `window.dispatchEvent`. Profil z dialógu lajkujúcich tak dostane aj predhriatie avatara, aj uloženie stavu Nástenky pre návrat. Cesta používateľa overená čítaním kódu: `onOpenProfile` sa v module `feed/` posiela len z `LikersDialog.tsx` (len `/search`), všetky ostatné produkčné miesta teda vždy prechádzajú opravenou vetvou. Nový test v `FeedLikersDialog.zdroje.test.tsx` (počúva `window` event `feed-return-capture`); existujúce testy na `goToUserProfile`/`onClose` prešli bez úpravy.

**Rovnaký vzor inde:** `messages/DraftConversationHeader.tsx` má identický priamy `dispatchEvent` – mimo rozsahu K89, zapísané ako **nález 436** (skupina PO, balík „Navigácia – drobnosti“ ako 256).

### 4.4 Kontrola po sebe (R103)

1. **Cesta používateľa pred kódom:** pri všetkých štyroch overené čítaním kódu (produkčné zapojenie cez `DashboardModuleContent.tsx`, resp. že `onOpenProfile` chýba na všetkých miestach `FeedLikersDialog` okrem `/search`) – podrobnosti v 4.1-4.3.
2. **Testy so skutočným jazykom:** netýka sa – žiadna zo štyroch zmien nemení ani nepridáva text rozhrania (potvrdené aj behom `check:missing-translations`, `check:used-translation-keys`, `check:translation-quality`).
3. **Vlastná kontrola v Chromiu:** nerobená zámerne – všetky štyri sú časovanie/race-condition alebo prepojenie na existujúci helper, bez zmeny DOM výstupu v bežnom behu; presné načasovanie preteku (247, 248) overí spoľahlivejšie Jest s riadenými prísľubmi než klik v prehliadači. Zhoduje sa so schválením R131 (automatické overenie bez ručných testov).
4. **Manuál prejdi sám:** netýka sa – R131 pre túto dávku ručný test vôbec nepredpisuje.
5. **Hraničné vstupy a rovnaký vzor inde:** pri 256 nájdené a zapísané ďalšie miesto (436, mimo rozsahu). Pri 250 `grep` na `setViewedUserSummary` nenašiel žiadne ďalšie miesto s rovnakou medzerou (len dve existujúce obsluhy, druhá už bola správna). Pri 247/248 ostatné výskyty `AbortController` v dashboard moduloch (`useProtectedImage.ts`, `ProfileOffersSection.tsx`, `useOfferWatches.ts` a ď.) sú nezávislé, jednosmerné fetch-cancel vzory vlastného hooku, nie dve rôzne akcie pretekajúce o jeden zdieľaný controller – rovnaká pretekárska podmienka tam nehrozí.
6. **Vlastný diff ako cudzí:** celý diff (6 súborov aplikácie) prečítaný pred pushom; žiadny vedľajší zásah mimo opravovaných nálezov.
7. **Overenie podľa tvrdenia:** pri každom náleze – **test so zapojením ako v produkcii** (nový aj existujúci Jest) a **len čítanie kódu** (dosiahnuteľnosť, hľadanie rovnakého vzoru); žiadne tvrdenie sa neopiera o prehliadač ani o skutočný iPhone (R131 to pre túto dávku nevyžaduje).

### 4.5 Celkové overenie

Celý frontend po všetkých zmenách: **873 súborov, 15 304 testov** (na čistom `main` `939909e`, teda pred touto vetvou: 872 súborov, 15 299 testov – delta presne zodpovedá piatim novým testom a jednému novému súboru testov tejto dávky). `tsc --noEmit`, `eslint .` (len vlastné zmenené súbory – zvyšných ~292 chýb v cudzích súboroch je mimo rozsahu K89, nezapríčinené touto vetvou), tri kontroly prekladov (`check:missing-translations`, `check:used-translation-keys`, `check:translation-quality`) a produkčný build (`npm run build`) prešli bez chýb. Pri úprave `useSearchApi.tsx` ESLint najprv nahlásil `react-hooks/exhaustive-deps` (chýbajúci `searchAbortControllerRef` v závislostiach efektu) – doplnené (ref je stabilný, `useRef` v `useSearchState.tsx`), opravené pred pushom. Pri `useSearchRequestGuard.ts` som si pri vlastnej kontrole diffu všimol, že som nový komentár k `isOwner` napísal po anglicky (podľa dovtedajšieho štýlu súboru) – v rozpore s AGENTS.md aj s vlastným komentárom v `useSearchApi.tsx` v tom istom commite; preložené do slovenčiny pred pushom.

Zápis `hotove` pre všetky štyri nálezy je bez `rucny_test` (R131: automatické overenie, žiadny ručný test pri tejto dávke) a so `zlucene=False` – zlúčenie zapíše agent pri otvorení prípravy K90, rovnako ako sa teraz zapísalo zlúčenie K88 v časti 1 tejto karty.

## 5. Kontrola PR #373 (CodeRabbit) a odpovede

Majiteľ otvoril PR #373 (`K89` → `main`) a požiadal „over a oprav“ nálezy z kontroly (R132: „agent vyrieši všetky oprávnené nálezy z kontroly a kontrola sa opakuje, kým nezostane žiadny nevyriešený platný nález“). CI na `6bb1463` zelené (`CodeRabbit`, `backend-postgres`, `checks`), Codex bez nálezu. CodeRabbit dal 2 nálezy, oba značené **Minor**:

**1. Pole `rucny_test` na štyroch `hotove` záznamoch (247, 248, 250, 256) – nález odmietnutý.** CodeRabbit tvrdí, že podľa R132 („Ručné testovanie oboch kôl sa urobí spoločne až po úspešnom zlúčení a nasadení OBOCH vetiev“) majú tieto štyri záznamy mať `rucny_test='caka'`, inak ich neskorší príkaz `rucny-test` nenájde (mechanika príkazu opísaná presne). Záver o R132 nesedí: R131 (schválené pred R132, výslovne pre tieto štyri nálezy) znie „Súhlasím s automatickým overením bez manuálnych testov pri týchto štyroch nálezoch“ a R132 to nezrušilo – K89 sa v R132 spomína len vetou „so všetkými potrebnými automatickými testami a kontrolami“ (= R131). Veta o spoločnom ručnom testovaní sa viaže na vlastný ručný test nálezu 435/K90 (scenáre v R132 sú len premenovanie, globálne vyhľadávanie, Nástenka, Google účty a zoznam blokovaných – všetko K90, nič z K89). Odôvodnenie pridané priamo do vlákna na GitHube; `rucny_test` na štyroch záznamoch ostáva vynechané.

**2. Zastaraný text nálezu 435 (`zaznamy_nove_02.py`) – nález platný, opravené.** Posledná veta poznámky ešte znela „Čaká na rozhodnutie majiteľa… či ide do K89 spolu s PO-B alebo ako samostatné kolo, a či sa v tej istej vetve upraví aj `BlockedUsersModule.tsx`“, hoci R132 obe otázky už zodpovedalo. Poznámka nahradená znením podľa R132 (samostatné kolo K90; `BlockedUsersModule.tsx` sa zapíše ako samostatný nález a opraví v tej istej vetve K90; ručný test oboch kôl spoločne až po zlúčení a nasadení oboch vetiev) a `dec=None` nahradené za `dec='ROZHODNUTIE R132'`. `build.py` prebehol znova (regenerácia `ZOZNAM.md`), `build.py --check` aj `pytest docs/zoznam-nalezov/testy/` bez chýb.

Po opravách majiteľ vyvolal nové kolo (`@coderabbitai review`, `@codex review`) na commite `ab58b53`. Codex bez nálezu. CodeRabbit pôvodné 2 nálezy nezopakoval (nález 1 sám stiahol a vlákno vyriešil po mojej odpovedi vyššie), pridal však 2 nové **architektonické nálezy („Trivial")** k `FeedLikersDialog.tsx` (nález 256):

- Návrat na Nástenku cez `openUserProfile` môže obnoviť zastaranú snímku (skôr viditeľné, medzičasom skryté/blokované príspevky ostanú zobrazené) – zapísané ako **nález 437**.
- `getSnapshot` môže pri súbežnom donačítaní uložiť nekonzistentný pár (starší zoznam so už novším kurzorom, mimoriadne úzke okno) – zapísané ako **nález 438**.

Overené čítaním kódu (`FeedList.tsx`, `useFeedReturn.ts`, `useFeedInfiniteScroll.ts`): oba nálezy sú reálne, ale ide o všeobecnú vlastnosť zdieľaného mechanizmu návratu na Nástenku, ktorý už predtým (pred K89) používalo minimálne 7 iných miest volajúcich `openUserProfile` (hlavička karty, zmienky, komentáre, prehliadač fotiek, zdieľaný blok, mobilný detail). Nález 256 podľa R131/R132 len zjednotil `FeedLikersDialog.tsx` s týmto existujúcim vzorom – K89 teda správanie rozšírilo na jedno ďalšie miesto, nezaviedlo ho; oprava by zasiahla zdieľaný mechanizmus na celej Nástenke, mimo schváleného rozsahu K89 (R131). Oba zapísané (`zapis.py novy`), neopravované v tejto vetve.
