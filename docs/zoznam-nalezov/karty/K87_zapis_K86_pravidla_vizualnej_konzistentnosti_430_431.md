# K87: zápis výsledkov K86 (PR #370), pravidlá vizuálnej konzistentnosti (R126), nález 431 a návrh ďalšieho kola

**Vetva:** `K87` z `main` `1c31a60` (po PR #370, K86). **Agent:** Claude. **Zadanie:** majiteľ 15. 12. 2026 po správe o výsledkoch kroku 35 (K86) a po predložení šiestich pravidiel vizuálnej konzistentnosti s kritickým posúdením agenta schválil všetkých šesť pravidiel vrátane všetkých štyroch úprav, ktoré agent odporučil, a zadal päť krokov: (1) zapracovať pravidlá a zaevidovať rozhodnutie, (2) zapísať výsledky kroku 35 K86 (6/6 prešlo), (3) aktualizovať stav nálezov a frontu, (4) zaevidovať nový vizuálny nález (posuvník a zaoblenie v rozbalenom popise vo fotoprehliadači), (5) navrhnúť ďalšie kolo K87. Dokumentačné zmeny sa smú nahrať na vetvu; s implementáciou prípadných opráv K87 majiteľ žiadal počkať na osobitné schválenie.

**Ako čítať túto kartu bez konverzácie:** časť 1 je zápis výsledkov K86 a kroku 35; časť 2 je nový nález 431; časť 3 je rozhodnutie R126 a zapracovanie pravidiel; časť 4 sú kontroly tohto kroku; časť 5 je návrh ďalšieho kola K87 (zatiaľ bez implementácie).

## 1. Zápis výsledkov K86 (PR #370) a kroku 35

PR #370 (`K86` → `main`) je zlúčený (15. 12. 2026 o 17:56 UTC, merge `1c31a60`; overené čítaním `git log`). Majiteľ vykonal ručný test kroku 35 (`sablony/dymovy_test.md`) a oznámil výsledok **6/6 prešlo**: mobil 5/5 (rozloženie fotoprehliadača na iPhone; číslo, bublinka a lajk; „…“ a menu; hraničné stavy; polohy a dotyky na iPhone — tento bod je v manuáli označený ako povinný, lebo fotoprehliadač nepoužíva safe-area insets a Chromium ho nenahradí) a počítač 1/1 (cudzí profil, nález 429: rozmery, zaoblenie, zarovnanie, farby aj funkčnosť bublinky vyhovujú). Nepovinné kontroly (skrytí lajkujúci, maďarčina, nemčina, väčší počet lajkov) majiteľ neuviedol ako samostatne potvrdené, čo manuál pripúšťa (sú `nepovinné`). Všetkých 6 povinných bodov kroku 35 prešlo, čo je podľa karty K86 (časť 9) a samotného manuálu podmienkou na nahradenie dvojitého dôvodu čakania nálezu 262 jediným dôvodom R123.

Zapísané:

- `zapis.py zlucene --vetva K86 --pr '#370' --merge 1c31a60 --cas '15. 12. 2026 o 17:56 UTC'` — nález 429 má `zlucene=True` (`zaznamy_hotove_04.py`).
- `zapis.py rucny-test --vetva K86 --vysledok prešiel --datum '15. 12. 2026' --nalezy 429` — nález 429 má `rucny_test='prešiel'`, s poznámkou o nepotvrdených nepovinných kontrolách.
- `fronta.py`, nález 262: pole `co` doplnené o výsledok kroku 35 (etapa A je tým hotová); `zapis.py fronta caka 262 --kto majiteľ --text …` nahradil dvojitý dôvod čakania (krok 35 + R123) jediným dôvodom R123 — etapy B a C čakajú na samostatné prebratie zobrazovania Nástenky; `fronta volne 262` sa zámerne nepoužilo (R123 trvá, nález 262 ostáva otvorený, nie voľný).
- `zapis.py zmena --json …` — nový záznam denníka (`stav.ZMENY`) a nový stav hlavičky `main` `1c31a60` (po PR #370: K86). Pôvodné pole `kod` malo 19 934 znakov a s novým zhrnutím by presiahlo strop `NAJVIAC_ZNAKOV = 20000` (`zapis_format.py`); história staršia než K83 (PR #367) bola preto skrátená na odkaz „staršie PR (K82 a staršie) sú zhrnuté v denníku zmien nižšie (ZMENY) a v `git log`“, rovnakým spôsobom, akým je už skrátená história pred K73 na konci toho istého poľa. Žiadny údaj sa nestratil — zostáva v `ZMENY` a v `git log`.

## 2. Nový nález 431: posuvník a zaoblenie v rozbalenom popise vo fotoprehliadači

**Nahlásené majiteľom 15. 12. 2026** pri manuálnom teste kroku 35, mimo samotných 6 bodov manuálu, ako samostatný vizuálny nález s dvoma bodmi (zadanie: zatiaľ neopravovať, len zaevidovať):

1. Posuvník rozbaleného popisu sa zobrazí len počas scrollovania a je mimo tmavého pozadia popisu; majiteľ chce, aby bol pri pravom okraji pozadia viditeľný už pred scrollovaním, nech používateľ vie, že text pokračuje.
2. Pravý dolný roh tmavého pozadia ostáva hranatý, kým sa nescrolluje úplne na koniec, hoci ostatné rohy sú zaoblené.

**Príčina (čítanie kódu, nie meranie v prehliadači):** tri rôzne prvky nesú tri rôzne vlastnosti. Tmavé pozadie so zaoblením na všetkých štyroch rohoch (`-mx-2 rounded-xl bg-black/60 px-2 py-1.5 backdrop-blur-sm`) je na koreňovom `<div>` v `FeedPostCaption.tsx` (okolo riadku 270, len keď `tone === 'onPhoto'` a `expanded`) a nemá `overflow-hidden`. Samotné scrollovanie/orezávanie textu je na vnútornom `<p>` toho istého komponentu (riadky 258 – 263 a 274 – 290). Posuvník (trieda `subtle-scrollbar`, `globals.css` riadky 597 – 630) patrí tretiemu, vonkajšiemu prvku vo `FeedPhotoViewerChrome.tsx` (`role="region"`, `data-testid="feed-photo-viewer-content"`, riadky 244 – 262: `-mx-2 min-h-0 max-h-[40vh] overflow-y-auto overscroll-y-contain px-2 subtle-scrollbar`), ktorý sám nemá pozadie ani zaoblenie. Presný mechanizmus hranatého rohu (prečo práve pravý dolný a prečo závisí od polohy scrollu) by sa mal overiť vizuálne v prehliadači až pri oprave.

Zapísané `zapis.py novy --json` (skupina P, dopad nízky, zložitosť S, balík „Vzhľad Nástenky“ — rovnaká kategória ako ostatné drobné vizuálne nezrovnalosti Nástenky/fotoprehliadača, napr. 259, 358); nález výslovne odkazuje na nové pravidlá vizuálnej konzistentnosti (R126, zaoblenie pri zmene stavu) ako na typ problému, ktorý majú do budúcna zachytávať skôr, než ho nahlási majiteľ. Nie je vo fronte — nič ho neblokuje, čaká len na zaradenie do dávky (návrh v časti 5).

## 3. Rozhodnutie R126: šesť pravidiel vizuálnej konzistentnosti

Agent navrhol šesť pravidiel (jednotné rozostupy; rovnaké prvky rovnaké rozmery; vizuálne zarovnanie; konzistentné zaoblenie; kontrast a čitateľnosť; vizuálna hierarchia) so záväznými obmedzeniami (neoslabiť vizuálnu identitu, funkčnosť, prístupnosť, responzivitu, preklady, R49, R103, R122; žiadny svojvoľný redizajn ani zásah mimo rozsahu úlohy; žiadne zbytočné abstrakcie; nezužovať testovanie). Pri výslovne vyžiadanom kritickom a nezávislom posúdení (pred akýmkoľvek zápisom) agent nenašiel priamy rozpor s existujúcimi pravidlami, ale upozornil na čiastočné prekrývanie s bodom 5 „Hraničné vstupy a rovnaký vzor inde“ (`POSTUP.md`, časť 12, R103) a navrhol štyri úpravy: zjednotiť formuláciu všetkých šiestich pravidiel (pôvodne zmiešaný štýl — vlastnosť kódu vs. kontrolný krok); preniesť obmedzenie rozsahu na menenú úlohu priamo do znenia pravidiel, nie len do prílohy; zlúčiť/prepojiť pravidlo o rovnakých rozmeroch s existujúcim bodom 5 namiesto duplicitnej kontroly na dvoch miestach; doplniť krátky krížový odkaz do `POSTUP.md`, časti 12.

Majiteľ 15. 12. 2026 schválil všetkých šesť pravidiel vrátane všetkých štyroch úprav a doplnil, že hĺbka vizuálnych kontrol pri každej úlohe má zodpovedať jej rozsahu, aby nevznikala zbytočná spotreba kreditov. Zapísané ako nové rozhodnutie `zapis.py rozhodnutie --json` (s rovno priloženou odpoveďou a dátumom) → **R126**.

Pravidlá zapracované do `.cursor/rules/svaply.mdc` ako nová sekcia „Vizuálna konzistentnosť (R126, 15. 12. 2026)“, všetkých šesť bodov jednotne formulovaných ako kontrolný krok („Over, že …“), s úvodným odsekom, ktorý explicitne obmedzuje rozsah na menené komponenty a ich priame náprotivky (nie audit celej appky) a opakuje záväzné obmedzenia aj priamo pri pravidlách, nie len v prílohe. Pravidlo o rovnakých rozmeroch odkazuje na postup z `POSTUP.md` bodu 5 namiesto toho, aby zavádzalo druhú samostatnú kontrolu. Do `POSTUP.md`, časti 12 (hneď za úvodný odsek, pred bod 1) pridaná jedna veta s krížovým odkazom späť na `svaply.mdc`.

## 4. Kontroly tohto kroku

- `py_compile` na všetky ručne upravené dátové súbory (`fronta.py`, `zaznamy_hotove_04.py`, `stav.py`, `zaznamy_nove_02.py`, `zaznamy_rozhodnutia_03.py`) — syntax OK.
- `python3 build.py` (plná regenerácia) a `python3 build.py --check` — `ZOZNAM.md` (1419 riadkov) zodpovedá dátam.
- `pytest docs/zoznam-nalezov/testy -q` — **773 prešlo, 1 preskočený** (zámerne, rovnako ako v K85), žiadne zlyhanie.
- Žiadny súbor mimo `docs/zoznam-nalezov` a `.cursor/rules/svaply.mdc` nebol v tomto kroku menený — dokumentačná dávka nezasahuje do `frontend/src`, `backend` ani `frontend/e2e`.
- Dopad na E2E: **žiadny** (dokumentačné a pravidlové zmeny, žiadny produkčný kód ani test).

## 5. Návrh ďalšieho kola K87 (bez implementácie, čaká na schválenie)

**Odporúčanie: v tej istej dávke K87 opraviť nálezy 430 a 431.** Dôvody:

- Oba sú **PRED NASADENÍM**, nízky dopad, malá zložitosť (430: S; 431: S) — podľa `POSTUP.md` časti 2 majú prednosť pred čímkoľvek v skupine PO NASADENÍ (napr. voľné položky fronty 22/23/24/26/247/248/250/256, všetky PO-A/PO-B).
- Oba **vznikli priamo z K86** (430 z vlastnej kontroly agenta, 431 z ručného testu majiteľa) v tej istej oblasti kódu (fotoprehliadač a hlavička profilu), ktorú agent práve dôkladne poznal — nižšie riziko chyby než pri otváraní úplne novej témy.
- Sú **vzájomne nezávislé** (430: `ProfileDesktopHeader.tsx`, mriežka tlačidiel cudzieho profilu na počítači; 431: `FeedPostCaption.tsx`/`FeedPhotoViewerChrome.tsx`, fotoprehliadač) — dajú sa robiť ako dva samostatné commity bez vzájomného rizika, a každý sa dá revertnúť zvlášť.
- Žiadny z nich sa nedotýka backendu, API ani dát — len CSS/rozloženie na frontende, s existujúcim testovým pokrytím (Jest) v oboch súboroch.
- Iné nálezy s vyšším dopadom v skupine PRED NASADENÍM (napr. 349, 252, 185) sú buď **NEJASNÉ a vyžadujú vlastné rozsiahle vyšetrovanie** (súbeh v cache autentifikácie, hľadanie slučky v onboardingu), alebo **čakajú na nezodpovedané rozhodnutie majiteľa** (185 čaká na R11 — čo s neaktuálnou bezpečnostnou správou) — téma úplne odlišná od vizuálnej konzistentnosti K86/K87; zlúčiť ich s drobnou vizuálnou opravou do jedného kola by zväčšilo rozsah a riziko bez súvisiacej výhody.
- Nález 358 (stredný dopad) výslovne **čaká na majiteľa** (jedno zdieľanie s textom priamo na produkcii) — nie je to krok, ktorý agent môže spraviť namiesto neho.

**Riziko a čo si táto dávka vyžiada pred kódom:** oba nálezy sú vzhľadové zmeny CSS, teda podľa R49 podliehajú predchádzajúcemu schváleniu — nejde o nový redizajn, ale úprava vzhľadu (orezávanie textu, poloha posuvníka, zaoblenie) si napriek tomu vyžaduje, aby majiteľ vybral spomedzi možností skôr, než sa zmení čo i len jeden riadok kódu:

- **430** už má v zázname tri možnosti (A: zmenšiť odsadenie/písmo textov tlačidiel; B: skrátiť preklady „obľúbené“; C: nechať bez zmeny, ak majiteľ takú šírku okna nepovažuje za reálnu) — treba len rozhodnutie, nie nový návrh.
- **431** zatiaľ možnosti nemá (zadanie bolo len zaevidovať); pred kódom agent pripraví 2 – 3 možnosti (napríklad presunúť `overflow-y-auto`/posuvník na ten istý prvok, ktorý nesie `rounded-xl`/pozadie, prípadne pridať `overflow-hidden` na koreňový div a presunúť zaoblenie tak, aby prežilo scroll vo všetkých stavoch) a predloží ich s odporúčaním podľa R93, skôr než sa dotkne kódu.

**Záver:** oba nálezy sa dajú bezpečne vyriešiť v jednom kole K87 — sú malé, nezávislé, dobre pokryté testami a v známej oblasti kódu; jediné, čo pred samotnou opravou chýba, je majiteľovo rozhodnutie o vzhľade (430: výber z už existujúcich možností A/B/C; 431: výber spomedzi možností, ktoré agent pripraví pri štarte implementácie). Dokumentačná časť tejto karty (časti 1 – 4) je hotová a nahraná; implementácia opráv 430/431 čaká na schválenie podľa zadania majiteľa.
