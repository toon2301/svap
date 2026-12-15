# K85: krok A4 nálezu 262 (profil, mobilný profil, cudzí profil) a nezalomenie dlhého názvu v detaile portfólia (nález 428)

**Vetva:** `K85` z `main` `c91bb2df` (po PR #368, K84). **Agent:** Claude. **Zadanie:** majiteľ 15. 12. 2026 po správe o výsledkoch K84 rozhodol (viď koreňová správa v konverzácii zo 14.–15. 12. 2026): krok A4 nálezu 262 (zoznam lajkujúcich na profile) v plnom rozsahu — počítač, mobilný profil (R119 i) aj cudzí profil (R119 ii) — a oprava nezalomenia dlhého názvu v detaile portfólia (nález 428) patria do K85; A5 (fotka na celú obrazovku) sa odkladá do K86; etapy B a C (nástenka, komentáre) nie sú v rozsahu K85 a čakajú na samostatný rozhovor o celkovom vzhľade Nástenky. **Produkčný kód sa v tomto kroku nemenil** — majiteľ si najprv vyžiadal podrobný a bezpečný implementačný plán na schválenie (časť 7); táto karta preto zatiaľ zachytáva len zápis výsledkov K84 a prípravu K85, nie samotnú implementáciu.

**Stav k 15. 12. 2026:** časti 1 až 6 (zápis zlúčenia K84, krok 33, nálezy 424/425/427, nový nález 428, rozhodnutia R119/R51/R122, zapracovanie nových pravidiel do `.cursor/rules/svaply.mdc`) sú hotové na tejto vetve. Implementácia kroku A4 a opravy nálezu 428 (časť 7) čaká na schválenie plánu majiteľom; karta sa po schválení a implementácii doplní o ďalšie časti rovnako, ako sa dopĺňala karta K84.

**Ako čítať túto kartu bez konverzácie:** časť 1 zapisuje výsledky K84 (zlúčenie PR #368, krok 33); časť 2 rieši nálezy 424/425/427; časť 3 je nový nález 428; časť 4 sú rozhodnutia R119 a doplnenie R51; časť 5 je rozhodnutie R122 a nové pracovné pravidlá; časť 6 sú kontroly tohto kroku; časť 7 je plán ďalšej práce (čaká na schválenie).

## 1. Zápis výsledkov K84 (PR #368) a kroku 33

Majiteľ 15. 12. 2026 odovzdal výsledky manuálneho testu K84 od kolegu (Codex): krok 33 (zoznam lajkujúcich, kroky A1 až A3) **prešiel** — počítač 4/4, mobil 3/3, scenár „skrytí lajkujúci“ prešiel. Zapísané:

- `zapis.py zlucene --vetva K84 --pr '#368'` — nálezy 422 až 427 majú `zlucene=True` (`zaznamy_hotove_04.py`).
- `zapis.py fronta volne 262` — zrušené čakanie nálezu 262 na výsledok kroku 33 (`fronta.py`); nález 262 ostáva otvorený pre A4/A5/etapy B a C.
- Karta K84 (`karty/K84_zoznam_lajkujucich_422_423.md`, časť 15 a úvodný odstavec) aktualizovaná: tabuľka „Ručný výsledok“ na **prešiel**, rozsah testu a stav K84 na zlúčené.
- Poznámka nálezu 262 v `polozky_nove_nastenka.py` doplnená o dodatok so stavom krok 33, rozhodnutím R119 a rozdelením zvyšnej práce na K85/K86/odloženie B a C.
- `zapis.py zmena` — nový záznam denníka (`stav.ZMENY`) a nový stav hlavičky `main` `c91bb2df` (po PR #368: K84).

## 2. Nálezy 424, 425 a 427: ručný test zatiaľ nevykonaný

Majiteľ v tej istej správe uviedol, že tieto tri nálezy sa ručne otestovať nedali, a majú ostať v stave čaká:

| Nález | Dôvod, prečo sa netestovalo |
| --- | --- |
| 424 | chýba pripravené testovacie prostredie |
| 425 | chýba pripravené testovacie prostredie |
| 427 | chýba ponuka s aspoň 1 000 lajkami |

Keďže `zapis.py rucny-test` vyžaduje skutočný výsledok prešiel/neprešiel a žiadny test sa nevykonal, príkaz by zápis odmietol. Dôvod je preto dopísaný priamo do poľa `text` každého z nálezov v `zaznamy_hotove_04.py` (ručná úprava, syntax overená `py_compile`, `build.py --check` po zápise zodpovedá dátam); pole `rucny_test` ostáva `caka`. Nález 426 ručný test nevyžaduje a nebol menený nad rámec automatického `zlucene`.

## 3. Nový nález 428: dlhý názov v detaile portfólia sa nezalamuje

**Nahlásené majiteľom 15. 12. 2026.** V otvorenom detaile položky portfólia sa dlhý názov nezalamuje: na počítači prekrýva tlačidlo lajku, na mobile spôsobuje horizontálne pretekanie. Správanie názvov na kartách portfólia (zoznam) sa meniť nemá — ide výlučne o otvorený detail.

**Overenie starý nález vs. spôsobené K84.** `git log --oneline -8 -- frontend/src/components/dashboard/modules/profile/PortfolioDetailHero.tsx` na `origin/main` aj `origin/K84` ukazuje rovnaký výsledok: posledná zmena súboru je `0025c124` (oprava nálezu 279, náhrada pokazeného obrázka), dávno pred K84. **K84 tento súbor vôbec neupravovala** (krok A3 mení len `PortfolioCard.tsx` a `likers/*`, nie detail). Bug je teda predchádzajúci, nie spôsobený K84.

**Príčina.** `frontend/src/components/dashboard/modules/profile/PortfolioDetailHero.tsx:56-58`: `<h1 className="min-w-0 text-xl font-semibold leading-tight …">{item.title}</h1>` v riadku `order-3 flex min-w-0 items-start justify-between gap-3 …` vedľa `PortfolioLikeButton` (`shrink-0`) — nadpisu chýba trieda na zalomenie (`break-words`/`overflow-wrap`), dlhé slovo bez medzier sa preto nezalomí a pretečie.

**Zadanie majiteľa.** Zobrazovať celý názov so zalamovaním vrátane dlhých slov bez medzier; zachovať správnu polohu tlačidiel; zabrániť horizontálnemu pretekaniu; správanie kariet portfólia nemeniť.

Zapísané: `zapis.py novy` (skupina P, dopad S, zložitosť S, balík „Profil a identita“), zaradené do rozsahu K85.

## 4. Rozhodnutie R119 (odpoveď) a doplnenie R51

Majiteľ 15. 12. 2026 zodpovedal rozhodnutie R119 (otvorené od K84):

- **(i) Mobilný profil.** Schválená jednorazová výnimka z pravidla 500 riadkov, približne 26 riadkov v `ProfileMobileView.tsx`, chránená dôkladnými testami. Výnimka platí **výhradne pre tento konkrétny zásah** a nesmie vytvoriť precedens pre ďalšie rozširovanie súboru.
- **(ii) Cudzí profil.** Opačne než odporúčanie agenta: bublinka so zoznamom lajkujúcich pribudne aj na cudzí profil, na počítači aj mobile. Zachovať všetky pravidlá súkromia a bezpečnosti.

Zapísané cez `zapis.py rozhodnutie --id R119` (CLI dopĺňa odpoveď k existujúcemu rozhodnutiu, číslo sa nemení). Keďže odpoveď (ii) mení pôvodné rozhodnutie R51 (ktoré pre profil výslovne hovorilo, že tlačidlo lajku na cudzom profile ostáva bezo zmeny, bez bublinky), R51 bola doplnená: pole `odpoved` v `rozhodnutia_dalsie.py` nemožno cez CLI prepísať (rozhodnutie už má odpoveď), preto bol pôvodný text zachovaný bezo zmeny a na jeho koniec pridaný dátovaný dodatok „Doplnok 15. 12. 2026 (R119, bod ii)“, ktorý ruší pôvodný bod o cudzom profile a zároveň pripomína, že portfólio sa nemení (tam bublinka na cudzom profile platí už dnes) a že sa zachovávajú pravidlá viditeľnosti podľa R20 a filtrovanie blokovaných/súkromných účtov.

## 5. Rozhodnutie R122: nové pracovné pravidlá

Majiteľ schválil všetkých sedem pravidiel navrhnutých v predchádzajúcej správe, vrátane dvoch úprav, ktoré navrhol agent:

1. pred novým riešením najprv overiť, či v aplikácii už vhodné riešenie neexistuje;
2. čo najviac využívať existujúce funkcie, komponenty a pomocníky;
3. uprednostniť štandardné možnosti jazyka a frameworku a existujúce závislosti pred novou knižnicou — **s výnimkou overených bezpečnostných knižníc** (kryptografia, autentifikácia, validácia), kde je vyskúšaná knižnica bezpečnejšia než vlastná implementácia (doplnenie agenta, schválené);
4. odstraňovať skutočnú príčinu problému, nie len jej prejavy;
5. a 6. nevytvárať zbytočné abstrakcie, vrstvy ani funkcionalitu pre hypotetické potreby a pri rovnako bezpečných a udržiavateľných riešeniach uprednostniť jednoduchšie s menším rozsahom zmien — **zlúčené do existujúceho pravidla o zbytočnej komplexite** namiesto samostatných bodov (doplnenie agenta, schválené);
7. neopakovať už vykonané a platné analýzy, pokiaľ sa kód alebo podmienky nezmenili.

Záväzné obmedzenia: efektivita a minimalizácia kódu nesmú ísť na úkor bezpečnosti, kvality, modularity, testovania, dokumentácie, prekladov ani existujúcej funkcionality; nové pravidlá neoslabujú žiadne existujúce schválené pravidlo; bez súhlasu majiteľa žiadny vedomý technický dlh; **externý plugin Ponytail sa neinštaluje**.

Zapísané ako nové rozhodnutie `zapis.py rozhodnutie` (bez `--id`, keďže ide o nové rozhodnutie, nie odpoveď na staršie) → **R122**. Pravidlá zapracované do `.cursor/rules/svaply.mdc`: pravidlá 5 a 6 rozšírili existujúci riadok „nevytváraj zbytočnú komplexitu … rešpektuj existujúcu architektúru“; pravidlo 3 pridané s bezpečnostnou výnimkou; pravidlá 1, 2, 4 a 7 pridané ako nové riadky do toho istého zoznamu; záväzné obmedzenia pridané ako samostatný tučný odsek s odkazom na R122.

## 6. Kontroly tohto kroku

- `python3 -c "import py_compile; py_compile.compile(...)"` pre každý ručne upravený dátový súbor (`zaznamy_hotove_04.py`, `fronta.py`, `polozky_nove_nastenka.py`, `zaznamy_nove_02.py`, `zaznamy_rozhodnutia_03.py`, `rozhodnutia_dalsie.py`, `stav.py`) — syntax OK.
- `python3 build.py` (plná regenerácia) a `python3 build.py --check` — `ZOZNAM.md` zodpovedá dátam.
- `pytest docs/zoznam-nalezov/testy -q` — **771 prešlo, 1 preskočený** (zámerne), žiadne zlyhanie.
- `ruff check` na zmenené `.py` súbory bol skúsený, ale **zámerne nepoužitý na úpravu**: priečinok `docs/zoznam-nalezov` nemá vlastnú konfiguráciu ruff (jediná je `backend/pyproject.toml`) a nahlásené pravidlá (napr. „Unnecessary `dict()` call“) by menili zámerný dátový formát `dict(...)` so stĺpcami kľúčov, ktorý `zapis_operacie.py`/`zapis_format.py` priamo parsujú a prepisujú (`zapis_format.py`: „Tvar zodpovedá existujúcim dátovým súborom“). Úprava podľa ruff by preto porušila existujúcu architektúru (nové pravidlo č. 2/R122) a reálne rozbila skript `zapis.py`; nálezy navyše ležia v starom, netknutom kóde (napr. staré záznamy K60/K32 vo `fronta.py`, staré nálezy 255–257 v `polozky_nove_nastenka.py`), nie v tomto zásahu. Len na vedomie, neopravuje sa.
- Docstringy (sekcia „Dokumentácia Python kódu“, `svaply.mdc`): v tomto kroku nebola upravená ani vytvorená žiadna funkcia, metóda ani trieda — len dátové literály (nové/doplnené položky zoznamov a reťazce), preto sa pravidlo docstringov neuplatňuje; v priečinku `docs/zoznam-nalezov` ani neexistuje samostatná kontrola dokumentačného pokrytia.

## 7. Čo zostáva: implementačný plán A4 + nález 428 (čaká na schválenie)

Produkčný kód sa v tomto kroku nemenil. Podrobný a bezpečný implementačný plán kroku A4 (profil, mobilný profil s výnimkou z R119, cudzí profil s bublinkou na počítači aj mobile) a opravy nálezu 428 (zalomenie dlhého názvu v detaile portfólia) je predmetom samostatnej správy majiteľovi na schválenie; kód sa nezačne meniť skôr, než majiteľ plán schváli. Táto karta sa po schválení a implementácii doplní o ďalšie časti (rozsah zásahov, commit po commite, testy, kontrola po sebe R103) rovnako, ako boli postupne dopĺňané časti 12 až 15 karty K84.
