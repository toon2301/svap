# K91: zápis zlúčenia K90 (PR #374)

**Vetva:** `K91` z `main` `2ad9880` (po PR #374, K90). **Agent:** Claude. **Zadanie:** zápis zlúčenia K90 po PR #374.

## 1. Zápis zlúčenia K90 (PR #374)

PR #374 (`K90` → `main`) je zlúčený (17. 12. 2026 o 08:02 UTC, merge `2ad9880`; overené cez `gh api repos/toon2301/svap/pulls/374` a `git fetch origin main`). Podrobnosti implementácie (nálezy 435 a 439) a všetkých štyroch kôl kontroly PR (CodeRabbit a Codex) sú v karte K90 (`karty/K90_zapis_K89_435_439.md`); táto karta len formalizuje zápis po zlúčení.

Zapísané: `zapis.py zlucene --vetva K90 --pr '#374' --merge 2ad9880 --cas '17. 12. 2026 o 8:02 UTC'` — nálezy 435 a 439 majú `zlucene=True` (`zaznamy_hotove_04.py`, `zaznamy_hotove_05.py`); `zapis.py zmena --json …` — nový záznam denníka (`stav.ZMENY`) a nový stav hlavičky `main` `2ad9880` (po PR #374: K90).

Nálezy 440 (zastarané `first_name` firmy po premenovaní) a 441 (Nástenka nehľadá firmu podľa `company_name`) ostávajú `caka` bez zmeny: obe zapísané ako mimo schváleného rozsahu K90, čakajú na rozhodnutie majiteľa podľa R93. Ručný test kroku 38 (nálezy 435 a 439) čaká na správu majiteľa.

## 2. Stav fronty pri otvorení K91

Pri otvorení tejto vetvy je fronta úplne zablokovaná na majiteľovi – žiadna položka nie je voľná na začatie bez jeho rozhodnutia alebo dodania dát (`zapis.py stav`, 17. 12. 2026):

1. č. 358 – ručné overenie na produkcii (jedno zdieľanie ponuky s textom, kód sa nemení).
2. č. 379 – dopyt len na čítanie v prostredí s dátami (koľko schválených fotiek ponúk má prázdny `approved_key`).
3. č. 176 – kontrola prekladov rodenými hovorcami.
4. č. 262 – samostatné prebratie zobrazovania Nástenky s majiteľom pred etapami B a C (R123).
5. č. 391 – rozhodnutie o správaní opätovného odoslania verifikácie pri neexistujúcom emaile (možnosti A/B/C).

Okrem fronty čakajú aj staršie nálezy na ručný test (424, 425, 427 z K84) a nové 435, 439 z K90; otvorené rozhodnutia R1, R3–R7, R10–R12 bez odpovede majiteľa ostávajú v zozname (časť 6) podľa R93 – „Evidencia“.
