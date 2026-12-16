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
