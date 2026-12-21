# K94 — zápis zlúčenia K93, výsledky kroku 41, mapovanie kandidátov a návrh rozsahu K94

## 1. Zápis zlúčenia K93 (PR #377)

PR #377 (vetva `K93`) zlúčil majiteľ 21. 12. 2026 o 19:35:23 UTC, merge `58f13791ffbb9aac43f394417ec546bf0deab6f4` (overené cez `gh api repos/toon2301/svap/pulls/377`: `state` closed, base `main`, head `K93`). `main` je po zlúčení `58f13791`.

`zapis.py zlucene --vetva K93 --pr '#377' --merge 58f13791 --cas '21. 12. 2026 o 19:35 UTC'` označil ako zlúčené nálezy **204, 252, 174, 450, 348 a 193**. Nález 17 sa týmto príkazom nezapisoval: bol už skôr zatvorený rozhodnutím majiteľa (R139, bod 5) bez zmeny kódu, takže sa v zozname „čakajúcich na zlúčenie“ nenachádzal. Hlavička zoznamu (`zapis.py zmena`) je prepísaná na `main` `58f13791` (nový segment pred reťazec „predtým `main` `07fa1b7c` …“, ktorý sa nemenil; dĺžka `kod` 8 931 → 10 232 znakov, strop je 20 000).

## 2. Ručný test kroku 41 (správa majiteľa, 21. 12. 2026)

Krok 41 (`sablony/dymovy_test.md`, r. 334 až 340) vyžaduje povinne 174 (dve časti: späť po nedostupnom obsahu a bežná história recenzií) a 450 (počítač aj iPhone) a má jednu nepovinnú kontrolu (193 – BMP a TIFF pri nahrávaní fotiek). Nálezy 252, 348, 17 a 204 sa podľa manuálu (r. 339, R130) ručne netestujú.

| Čo majiteľ nahlásil | Mapovanie na krok 41 | Zápis |
| --- | --- | --- |
| „174 – Späť po nedostupnom obsahu: PREŠLO“ | bod „Späť po nedostupnom obsahu (nález 174, povinné)“ | `rucny-test` 174 prešiel |
| „174 – bežná história recenzií: PREŠLO“ | bod „Bežná história recenzií (nález 174, povinné)“ | súčasť toho istého zápisu (rovnaký nález, rovnaký výsledok) |
| „450 – meno recenzenta: PREŠLO“ | bod „Meno recenzenta na stránke recenzií (nález 450, povinné)“ | `rucny-test` 450 prešiel |
| „193 – odmietnutie nepodporovaných formátov: PREŠLO (odmietnuté všetky tri súbory .bmp, .tiff a .png.bmp)“ | bod „BMP a TIFF pri nahrávaní fotiek (nález 193, nepovinné)“ | len poznámka (193 nemá čakajúci ručný test, pozri nižšie) |
| „Nálezy 252, 348, 17 a 204 sa podľa schváleného postupu manuálne netestovali“ | zhoduje sa s manuálom (r. 339, „Čo sa ručne netestuje“) | len poznámka |

Nálezy 174 a 450 mali po zlúčení `rucny_test='caka'`, obe majiteľ potvrdil ako prešlé, preto som ich zapísal jedným spoločným volaním (`rucny-test --vetva K93 --vysledok prešiel --datum '21. 12. 2026' --nalezy 174 450`) — POSTUP.md to dovoľuje, keď testy dopadli rovnako; krok 41 ich napriek tomu žiada hlásiť oddelene, čo majiteľova správa aj spravila. Nález 193 po zlúčení **nemá** pole `rucny_test` (jeho text v `ZOZNAM.md` hovorí „Ručný test nie je povinný (R130)“ a krok 41 ho označuje ako nepovinný) — `zapis.py rucny-test` by ho pri `--nalezy 193` odmietol ako nečakajúci. Jeho PREŠLO preto zapisujem len do tejto karty, nie cez `rucny-test`. Zároveň to vysvetľuje nedoriešenú poznámku zo záznamu 193 („NEOBJASNENÉ: pôvodný súbor majiteľa [….png.bmp, 7. 11. 2026] sa po obnovení zobrazoval“, karta K93 časť 8.3): majiteľ teraz s presne týmto súborom (`.png.bmp`) zopakoval skúšku a aplikácia ho odmietla, rovnako ako `.bmp` a `.tiff`. Nejde o nový dôkaz príčiny z 7. 11., ale terajšie správanie je potvrdené ako správne; nový nález som nezakladal (bez reprodukovateľného postupu z 7. 11. nie je čo ďalej skúmať, zhoda s kartou K93).

Majiteľov súhrn „4/4, žiadne nové nálezy“ sedí s tabuľkou. Nezapísal som nič, čo majiteľ nepotvrdil.

## 3. Kontrola po sebe (R103, primerane rozsahu zápisu)

Zápis mení len dáta zoznamu (`zaznamy_hotove_05.py`, `stav.py`, `ZOZNAM.md`) a túto kartu, kód ani testy aplikácie nie. Plný rozsah R103 sa preto týka až implementácie K94; tu platí bod 7 (ako je čo overené).

- **Zdroj údajov o zlúčení:** `gh api repos/toon2301/svap/pulls/377` (nie odhad).
- **Zápis vs. správa majiteľa:** každý riadok tabuľky v časti 2 je citát alebo doslovné zhrnutie správy; mapovanie na krok 41 som overil čítaním `sablony/dymovy_test.md` (r. 334 až 340), nie z pamäti.
- **Nasucho:** `zlucene` a `zmena` som pred ostrým behom spustil s `--na-sucho`; `rucny-test` som spustil priamo (zápis sa overil výpisom `stav` a `build.py --check`).
- **Overenie, ktoré nálezy majú `rucny_test='caka'`:** čítaním `zaznamy_hotove_05.py` (grep `rucny_test='caka'`) pred zápisom, nie odhadom — potvrdilo presne 174 a 450 z K93 (plus tri staršie z K84, nesúvisiace).
- **Aplikačný kód, testy, E2E:** nezmenené. Jest, `tsc`, ESLint, backendové testy a CI nebežali, lebo sa nič z toho nezmenilo.

## 4. Build a testy zoznamu

- `python3 build.py --check`: prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam).
- `PYTHONDONTWRITEBYTECODE=1 python3 -B -m pytest testy -q -p no:cacheprovider -rs` (z adresára `docs/zoznam-nalezov`, po zmazaní `__pycache__`): **751 prešlo, 2 preskočené** za 248 s. Obe preskočenia sú podmienené dĺžkou fronty (`testy/test_prikazy_fronta.py:36`: „fronta je kratšia než test vyžaduje“); fronta má 5 položiek a nemenila sa.

## 5. Stav zoznamu a fronty

Podľa `zapis.py stav` (po zápisoch v časti 1 a 2): **452 nálezov**, otvorené HNEĎ 0, PRED NASADENÍM 35, PO NASADENÍ 132, hotové 247 (len K84: 424, 425, 427 čakajú na ručný test). Ďalšie voľné: nález 453, rozhodnutie R142, dávka K94.

**Fronta má 5 položiek a všetky čakajú na majiteľa**, takže žiadna nie je voľná pre K94: 358 (ručné overenie na produkcii), 379 (dopyt na čítanie v prostredí s dátami), 176 (kontrola prekladov rodenými hovorcami), 262 (samostatné prebratie zobrazovania Nástenky pred etapami B a C, R123) a 391 (správanie opätovného odoslania verifikácie). Rozhodnutia bez odpovede: R1, R3, R4, R5, R6, R7, R10, R11, R12 a **R140** (nález 347, otvorené z K93 — stop-and-ask podľa R139 bod 3, karta K93 časť 11).
