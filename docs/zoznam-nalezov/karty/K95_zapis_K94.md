# K95 — zápis zlúčenia K94, mapovanie kandidátov a návrh rozsahu K95

## 1. Zápis zlúčenia K94 (PR #378)

PR #378 (vetva `K94`, posledný commit `a95650d8`) zlúčil majiteľ 22. 12. 2026 o 12:48:07 UTC, merge `342a69dc140c02391d70536bef442ea87808fe03` (overené cez `gh api repos/toon2301/svap/pulls/378`: `state` closed, `merged` true, base `main`, head `K94`, zlúčil `toon2301`). `main` je po zlúčení `342a69dc` (`git merge-base --is-ancestor 342a69dc origin/main`: áno). Majiteľ potvrdil, že všetkých päť služieb na Railway beží na `342a69dc`.

`zapis.py zlucene --vetva K94 --pr '#378' --merge 342a69dc --cas '22. 12. 2026 o 12:48 UTC'` označil ako zlúčené nálezy **453 a 349**. Oba mali `zlucene=False` a žiadny z nich nemá pole `rucny_test`, takže po zlúčení nezostal nič čakajúce. Príkaz bežal najprv s `--na-sucho`, potom ostro.

Hlavička zoznamu a denník (`zapis.py zmena`): nový prvý segment `main` `342a69dc` pred reťazcom „predtým `main` `58f13791` …“, ktorý sa nemenil (dĺžka `kod` 10 232 → 11 214 znakov, strop je 20 000).

Stav vetiev a PR na GitHube (`gh api`, `git ls-remote`): vetva `K95` na origine pred touto prácou neexistovala; otvorený je jediný PR, a to starý diagnostický PR #191 („134-diag … NEZLUČOVAŤ“), ktorý s dávkami nesúvisí. Vetva `K94` na origine ostala (zlúčená). Staré vetvy z októbra 2026 (`auth-session-review`, `search-*`, `google-login-recovery`) nie sú zlúčené (stovky commitov za `main`) a týchto dávok sa netýkajú.

## 2. Ručný test K94 sa nevyžaduje (správa majiteľa, 22. 12. 2026)

Majiteľ napísal, že sa podľa schváleného postupu R130 ručné testy K94 nevyžadujú a nebudú sa vykonávať nad rámec stanoveného rozsahu bez reálneho prínosu. Zápis to zachytáva takto:

| Čo | Zápis |
| --- | --- |
| 453 a 349 | zlúčené, bez `rucny-test` (nemajú pole `rucny_test`, krok manuálu pre ne neexistuje) |
| Nové nálezy 454, 455, 456 | sú už v zozname z K94 (PRED NASADENÍM, bez opravy podľa rozhodnutia majiteľa); tento zápis ich nemení |
| Číslované rozhodnutie | žiadne nové: potvrdenie R130 nie je rozhodnutie o nálezoch, zapísané je v denníku a v tejto časti |

Ručné testy K84 (424, 425, 427) zostávajú čakať, ako boli.

## 3. Kontrola po sebe (R103, primerane rozsahu zápisu)

Zápis mení len dáta zoznamu (`zaznamy_hotove_05.py`, `stav.py`, `ZOZNAM.md`) a túto kartu, aplikačný kód, testy ani E2E nie. Plný rozsah R103 sa týka až implementácie K95.

- **Zdroj údajov o zlúčení:** `gh api repos/toon2301/svap/pulls/378` a `git log -1 --format=%cI 342a69dc` (13:48:07 +01:00 = 12:48:07 UTC), nie odhad.
- **Čas v hlavičke:** UTC, rovnako ako pri K93 (git ukazuje čas v pásme +01:00, preto sa líši o hodinu).
- **Počty:** `zapis.py stav` pred aj po zápise ukazuje 456 nálezov, HNEĎ 0, PRED 37, PO 132; hotové 249 a 3 čakajú na ručný test (252 pred zlúčením predstavovalo to isté, len 453 a 349 ešte čakali na zlúčenie).
- **Tvrdenia o nálezoch 454 až 456 v denníku:** prečítané proti ich záznamom v `zaznamy_nove_02.py` (HTTP je ohraničené životnosťou access tokenu, WebSocket nie; 455 sa týka deaktivácie a reaktivácie v jednej transakcii; 456 okna pred vstupom do skupiny), nie z pamäte. Pôvodný návrh textu tvrdil, že nálezy nemajú produkčného volajúceho; zistil som, že to platí len pre 455 (454 aj 456 sa týkajú skutočných ciest), a tvrdenie som z denníka odstránil.

## 4. Výsledok kontrol zápisu

- **`build.py --check`:** „ZOZNAM.md zodpovedá dátam“, kód 0.
- **Testy zoznamu** (`pytest testy`, plný beh po vymazaní `__pycache__`, so `PYTHONDONTWRITEBYTECODE=1`): 755 prešlo, 2 preskočené, 307,71 s, kód 0. Dva preskočené prípady sú `testy/test_prikazy_fronta.py:36` („fronta je kratšia než test vyžaduje“), rovnako ako po K93, kde bolo 751 prešlo a 2 preskočené. Po behu bajtkód v adresári zoznamu neostal.
- **Dopad na E2E:** žiadny, zmenili sa len dáta zoznamu a táto karta.
