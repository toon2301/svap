# K85: krok A4 nálezu 262 (profil, mobilný profil, cudzí profil) a nezalomenie dlhého názvu v detaile portfólia (nález 428)

**Vetva:** `K85` z `main` `c91bb2df` (po PR #368, K84). **Agent:** Claude. **Zadanie:** majiteľ 15. 12. 2026 po správe o výsledkoch K84 rozhodol (viď koreňová správa v konverzácii zo 14.–15. 12. 2026): krok A4 nálezu 262 (zoznam lajkujúcich na profile) v plnom rozsahu — počítač, mobilný profil (R119 i) aj cudzí profil (R119 ii) — a oprava nezalomenia dlhého názvu v detaile portfólia (nález 428) patria do K85; A5 (fotka na celú obrazovku) sa odkladá do K86; etapy B a C (nástenka, komentáre) nie sú v rozsahu K85 a čakajú na samostatný rozhovor o celkovom vzhľade Nástenky.

**Stav k 15. 12. 2026:** celý rozsah K85 je hotový na tejto vetve — zápis výsledkov K84 (časti 1–2), nový nález 428 (časť 3), rozhodnutia R119/R51/R122 (časti 4–5), implementácia kroku A4 aj opravy nálezu 428 (časť 7), vlastná kontrola v prehliadači vrátane jednej nájdenej a opravenej chyby (časť 8) a kontrola po sebe podľa R103 (časť 9). Majiteľ otvoril PR #369; 6 pripomienok botov (Codex, CodeRabbit) bolo overených a všetky oprávnené opravené (časť 12). Vetva je pripravená na zlúčenie; ručný test krok 34 na skutočnom zariadení (časť 11) príde až po nasadení a nebráni tomuto zlúčeniu, len zlúčeniu ďalšej dávky (K86).

**Ako čítať túto kartu bez konverzácie:** časť 1 zapisuje výsledky K84 (zlúčenie PR #368, krok 33); časť 2 rieši nálezy 424/425/427; časť 3 je nový nález 428; časť 4 sú rozhodnutia R119 a doplnenie R51; časť 5 je rozhodnutie R122 a nové pracovné pravidlá; časť 6 sú kontroly zápisu (časti 1–5); časť 7 je implementácia (commit po commite); časť 8 je vlastná kontrola v prehliadači a nájdená chyba; časť 9 je kontrola po sebe (R103); časť 10 je dopad na E2E; časť 11 je zápis nálezu 428 a čo zostáva.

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

## 7. Implementácia kroku A4 a opravy nálezu 428 (commit po commite)

Pred kódom majiteľ cez `AskUserQuestion` rozhodol tri otvorené otázky implementačného plánu: ikona pre bublinku na profile je **„palec hore“** (rovnaká ako doterajšie tlačidlo lajku profilu, nie srdiečko ako pri ponuke/portfóliu/komentároch); rozloženie bublinky vedľa tlačidla lajku na cudzom profile sú **dva oddelené prvky** (bublinka nie je súčasť toggle tlačidla); k zadaniu nálezu 428 **stačí textový popis**, mockup netreba. Implementácia potom prebehla v piatich malých commitoch na tejto vetve:

1. `4e7ecea4` — nález 428: trieda `break-words` na `<h1>` v `PortfolioDetailHero.tsx`; nový test `PortfolioDetailHero.zalomenieNazvu.test.tsx`.
2. `30c69459` — `LikersHeartButton` rozšírený o voliteľný prop `icon?: 'heart' | 'thumb'` (predvolené `'heart'`, doterajšie použitia pri ponuke a portfóliu bez zmeny správania).
3. `08ba77de` — nový `ProfileLikersBubble.tsx` (priečinok `likers/`, nie `profile/`, rovnako ako `LikersHeartButton`): klikateľná bublinka s ikonou palca a počtom, otvára `LikersDialog` s `kind="profile"`; pri nule lajkov alebo neplatnom ID nevykreslí nič; nový test `ProfileLikersBubble.test.tsx`.
4. `dd839554` — `ProfileDesktopHeader.tsx`: na vlastnom profile pôvodné neinteraktívne `ProfileLikeButton` (`showText`, text „Palec hore“) nahradené `ProfileLikersBubble`; podmienka zobrazenia celého riadku (čiary aj bublinka) rozšírená na `profileLikesCount > 0` (R51). Na cudzom profile pribudla samostatná bublinka `LikersHeartButton` (`icon="thumb"`) vedľa tlačidla lajku (R119 ii); mriežka rozšírená zo 4 na 5 stĺpcov (`grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2rem_2.75rem]`), bublinka má vlastný úzky stĺpec (`2rem`, presne podľa vlastného dotykového rozmeru `h-8 w-8`, rovnako ako existujúci stĺpec `2.75rem` zodpovedá hamburger tlačidlu `w-11`). Nový test `ProfileDesktopHeader.likersBubble.test.tsx`.
5. `5b6f6944` — `ProfileMobileView.tsx`: rovnaké dve zmeny, mobilná verzia. Na cudzom profile je bublinka vo flexe vedľa tlačidla lajku (mobilné tlačidlo nemá `showText`, len ikonu a počet, preto mu spoločný flex neskracuje text). Súbor má 771 riadkov (bolo 768, čistý rozdiel +3 riadky) — v medziach jednorazovej výnimky z pravidla 500 riadkov schválenej vopred (R119 i, časť 4). Nový test `ProfileMobileView.likersBubble.test.tsx`.

Každý commit obsahuje mutačný dôkaz (dočasné odstránenie podmienky/bloku v kóde, potvrdenie, že nový test padá, obnova zo zálohy — podrobnosti v časti 9).

## 8. Vlastná kontrola v prehliadači a nájdená chyba (R103)

Skutočný Railway backend ani pripojenie naň nie sú z tejto relácie dostupné (sieťové pravidlá kontajnera backend ani `railway.app` nepovoľujú) a stavať kvôli jednej vzhľadovej zmene celý lokálny Postgres/Redis/Django zásobník by bolo neprimerané (pravidlo č. 5/6, R122). Namiesto toho vznikla **dočasná náhľadová stránka** (`frontend/src/app/k85previewtmp/page.tsx`, mimo tejto vetvy v konečnom stave — zmazaná po kontrole), ktorá priamo importuje skutočné produkčné komponenty (`ProfileDesktopHeader`, `ProfileMobileView`, `PortfolioDetailHero`) s pripravenými vstupnými dátami (bez volania servera — `LikersDialog` sa pripája až po kliknutí). Spustený skutočný `next dev` a skutočné Chromium (Playwright), 10 prípadov: vlastný aj cudzí profil × 0/3 lajky × počítač/mobil, plus dlhý názov bez medzier a krátky názov v detaile portfólia (regresná kontrola nálezu 428) — svetlý aj tmavý režim.

**Nájdená a opravená chyba:** prvý pokus na cudzom profile vložil `LikersHeartButton` do toho istého stĺpca mriežky ako tlačidlo lajku (spoločný flex, trieda tlačidla zmenená na `!flex-1`) — na počítači sa text „Palec hore • 3“ viditeľne skrátil na „Palec h… • 3“. Príčina aj oprava sú v časti 7, commit `dd839554` (vlastný stĺpec mriežky namiesto spoločného flexu). Po oprave text zobrazený celý, overené znova v oboch režimoch.

Vedľajší nález tejto kontroly: `LanguageContext` zisťuje krajinu cez `ipapi.co`, čo sieť tejto relácie blokuje (`ERR_TUNNEL_CONNECTION_FAILED`) — závislosť od poradia, v akom sa zamietnutý sľub vybaví, spôsobovala náhodné prepínanie jazyka náhľadu medzi sk/en. Toto je artefakt sieťových pravidiel tejto relácie, nie chyba aplikácie (skutočný prehliadač užívateľa sa na `ipapi.co` pripojí bez problému); pre spoľahlivé testovanie bol jazyk vynútený na sk (`localStorage`) priamo v testovacom skripte. Nenahlasuje sa ako nález, neopravuje sa.

Dočasná náhľadová stránka aj vedľajší súbor `frontend/AGENTS.md` (automaticky vytvorený Next.js šablónou pri prvom spustení `next dev` v tomto checkoute, nesúvisiaci s koreňovým `AGENTS.md` projektu) boli po kontrole zmazané; `git status --porcelain frontend/src/app/` aj `git status` celého stromu potvrdzujú, že vo vetve z nich nezostala stopa.

## 9. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

| Kontrola | Výsledok | Ako je overené |
| --- | --- | --- |
| Cesta používateľa pred kódom | Vlastný profil: otvorenie profilu, kliknutie na bublinku lajkov, zoznam lajkujúcich, zatvorenie. Cudzí profil: rovnaké, bublinka oddelená od tlačidla lajku (neovplyvňuje `onToggleProfileLike`). Detail portfólia: otvorenie položky s dlhým názvom, zalomenie, poloha tlačidla lajku | čítanie schváleného plánu a kódu pred zásahom |
| Test so skutočným jazykom | Všetky 4 nové testy (`ProfileLikersBubble.test.tsx`, `ProfileDesktopHeader.likersBubble.test.tsx`, `ProfileMobileView.likersBubble.test.tsx`, `PortfolioDetailHero.zalomenieNazvu.test.tsx`) bežia so skutočným `LanguageProvider` (`jest.unmock('@/contexts/LanguageContext')`, `appLocale='sk'` v `localStorage`), nie len s globálnym mockom z `jest.setup.js` (`POSTUP.md` časť 12 bod 2); posledné tri súbory mali pôvodne len globálny mock, doplnené podľa pripomienky CodeRabbitu na PR #369 (overené behom testov, 5/5, 5/5, 3/3, bez regresií). Jeden omyl počas písania (`/Paci sa mi profil/` namiesto skutočného textu s mäkčeňmi „Páči sa mi profil“ z `messages/sk.json`) bol nájdený a opravený pred commitom | beh testov, `grep` v `messages/sk.json` |
| Vlastná kontrola v prehliadači | 10 prípadov (časť 8): vlastný aj cudzí profil, 0 aj 3 lajky, počítač aj mobil, svetlý aj tmavý režim, plus detail portfólia s dlhým a krátkym názvom. Našla a opravila sa jedna chyba (skrátenie textu), ktorú jsdom testy vidieť nemohli | Chromium (Playwright) proti skutočnému `next dev` a skutočným komponentom; **nie skutočný iPhone** — mobilné rozloženie v Chromiu nenahrádza test na skutočnom zariadení (R103), preto čaká ručný test (časť 11) |
| Manuál prejdi sám | Krok 33 (predošlý manuál, časti A1–A3) sa touto zmenou nemení; nový krok 34 (A4 a nález 428) pridaný do `sablony/dymovy_test.md` v tejto vetve (časť 11) | čítanie manuálu a kódu |
| Hraničné vstupy | Počet lajkov 0 (bublinka sa nevykreslí, na vlastnom profile zmizne aj riadok s čiarami), neplatné/chýbajúce ID (`validLikersId`), dlhý názov portfólia bez medzier aj s medzerami, krátky názov (regresia) | existujúce pomocníky `likersBubbleShared` (nezmenené) + nové testy |
| Rovnaký vzor inde | `ProfileLikeButton` sa po tejto zmene na cudzom profile ďalej používa len na samotný toggle (lajk/odobratie), nie na zobrazenie zoznamu — rovnaký rozdiel úloh ako pri `PortfolioLikeButton`/`LikersHeartButton` pri portfóliu (K84, krok A3) | čítanie `grep` výskytov `ProfileLikeButton` vo `frontend/src` |
| Vlastný diff ako cudzí | Prečítaný celý rozdiel proti `main` (5 commitov, časť 7); žiadne osobné údaje, tokeny ani texty odpovedí servera v kóde, testoch ani v tejto karte; dočasné súbory (náhľadová stránka, `frontend/AGENTS.md`) zmazané pred commitom | `git diff origin/main`, `grep` |
| Celý frontend | **861 súborov, 15 130 testov prešlo** | `jest --coverage=false` |
| `tsc`, ESLint, build | `tsc --noEmit` bez chyby; ESLint na všetkých 10 zmenených/nových súboroch bez chyby; `next build` prešiel (čistý zoznam ciest, bez stopy po zmazanej náhľadovej stránke) | `tsc --noEmit`, `eslint`, `npm run build` |
| Preklady | `check:missing-translations` a `check:used-translation-keys` prešli (0 chýbajúcich/navyše, 1502 použitých kľúčov); nový kľúč nebol potrebný, využili sa existujúce `feed.likersTitle` a `profile.thumbsUp` | `npm run check:…` |
| Backend a E2E | **Nezmenené** (v rozdiele proti `main` nie je žiadny súbor z `backend/` ani z `frontend/e2e/`) | `git diff origin/main --name-only` |
| Zámerné (mutačné) zásahy | Nález 428: 1 (odstránenie `break-words`); krok A4 integrácia (desktop aj mobil): 2 (odstránenie podmienky `profileLikesCount > 0`, odstránenie bloku `LikersHeartButton`) na každom z dvoch súborov — spolu 4; všetky zachytené príslušným novým testom, súbory po behu vrátené a porovnané (`diff` proti zálohe) | skripty a zálohy mimo repozitára |
| Manuálny krok | Po zlúčení treba krok 34 (profil, mobilný profil, cudzí profil na počítači aj mobile; nález 428) | `sablony/dymovy_test.md`, krok 34 |
| **Nie je overené** | Skutočný iPhone (dotyk, poloha a veľkosť bublinky vedľa tlačidla lajku na cudzom profile); skutočná produkcia (Railway); E2E sa nespúšťali | – |

## 10. Dopad na E2E

**Žiadny.** Zmenené súbory (`PortfolioDetailHero.tsx`, `ProfileDesktopHeader.tsx`, `ProfileMobileView.tsx`, `LikersHeartButton.tsx`, nový `ProfileLikersBubble.tsx`) nepridávajú, nepremenúvajú ani neodstraňujú žiadny atribút, text tlačidla alebo štruktúru DOM, ktorú čítajú existujúce testy v `frontend/e2e/**` (K84, časť 9, overovalo tie isté súbory/vzory pri `PortfolioCard`/`ProfileLikeButton`; A4 sa ich nedotýka — portfóliové karty sa v tomto kroku nemenili a tlačidlo lajku profilu (`ProfileLikeButton` toggle) ostáva na cudzom profile bezo zmeny vlastného markupu, len vedľa neho pribudol nový samostatný prvok). Nová bublinka na profile (`ProfileLikersBubble`, `LikersHeartButton`) nemá v `frontend/e2e/**` žiadny existujúci selektor.

## 11. Zápis nálezu 428 ako hotový a čo zostáva

Nález 428 je opravený a automaticky overený (časti 7–9), zapísaný `zapis.py hotove --json` s `vetva='K85'`, `zlucene=False` (PR k tejto vetve ešte nie je otvorený — otvára a zlučuje len majiteľ) a `rucny_test='caka'`, keďže R103 vyžaduje aj ručný test na skutočnom zariadení, ktorý táto relácia nemôže vykonať sama (precedens nálezu 382/K66: `hotove` so `zlucene=False` a `rucny_test='caka'`, doplnené až pri zlúčení budúcou dávkou príkazom `zapis.py zlucene --vetva K85 --pr '#…'`). Krok A4 (nález 262) ostáva otvorený v `polozky_nove_nastenka.py` — A5 a etapy B/C ešte neriešené; poznámka pri 262 sa dopĺňa o stav A4 hotové/čaká na ručný test.

Poradie (rovnako ako pri K84/krok 33, karta K84 časť 15): zlúčenie vetvy K85 → nasadenie (Railway) → ručný test krok 34 (`sablony/dymovy_test.md`) na skutočnom počítači aj iPhone, lebo ten sa dá vykonať až po nasadení → až po jeho úspechu sa smie zlúčiť ďalšia dávka (K86). K85 sama teda na svoj krok 34 pred zlúčením nečaká; čaká naň len K86. Po zlúčení K85 nasleduje zápis `zlucene`, po ručnom teste zápis výsledku do tejto karty, denníka a cez `fronta volne 262` (po úplnom úspechu).

### Výsledok kroku 34 a nálezu 428 (majiteľ, 15. 12. 2026)

PR #369 je zlúčený (15. 12. 2026 o 14:12 UTC, merge `08181e27`; overené cez `gh api`) a nasadený. Majiteľ ručné testy vykonal a výsledok oznámil 15. 12. 2026. Zapisuje sa tak, ako ho uviedol; čo neuviedol (napríklad zariadenie mobilu), sa nedopisuje.

| Údaj | Stav |
| --- | --- |
| Časť nálezu | 262, etapa A, krok A4: zoznam lajkujúcich pri profile (vlastný aj cudzí profil, počítač aj mobil) |
| Krok 34 | **prešiel** (majiteľ, 15. 12. 2026) |
| Rozsah | Mobil: vlastný profil prešiel, cudzí profil prešiel. Počítač: vlastný profil prešiel, cudzí profil prešiel **s novým vizuálnym nálezom (429)**. Skrytí lajkujúci na počítači aj na mobile prešli. Slovensky aj anglicky, svetlý aj tmavý režim. Spolu 8/8 funkčných testov prešlo (podľa správy majiteľa) |
| Nález 428 (dlhý názov v detaile portfólia) | **prešiel** (mobil aj počítač); zapísané cez `zapis.py rucny-test --vetva K85 --nalezy 428` (commit `f27b4b00`) |
| Nový nález | 429 (vizuálny): na cudzom profile na počítači chce majiteľ zjednotiť veľkosť celej bublinky zoznamu lajkujúcich s vedľajším tlačidlom hamburgerového menu (výšku a šírku celého prvku, nie len ikony); funkcia, čitateľnosť počtu lajkov a zarovnanie sa majú zachovať. Vzhľad sa nemení, kým ho majiteľ neschváli (R49) |
| Čakanie zrušené | `zapis.py fronta volne 262` (15. 12. 2026): dôvod čakania na krok 34 je zrušený; nález 262 ostáva otvorený pre A5 a etapy B a C |
| Neuvedené majiteľom | zariadenie mobilu (iPhone alebo iné) a podrobnosti jednotlivých pokusov |
| Nevybavené | R49: potvrdenie výkladu schválených návrhov (a) až d) z karty K84, časť 6) majiteľ neuviedol, ostáva otvorené; krok 34 ho nenahrádza |

**História tohto samostatného testu:** čakanie založila časť 12 tejto karty (kontrola botov na PR #369) cez `fronta caka 262`. Majiteľ 15. 12. 2026 po zlúčení a nasadení oznámil výsledok kroku 34 oddelene od nálezu 428: krok 34 prešiel s jedným novým vizuálnym nálezom (429), nález 428 prešiel. Podmienka z `POSTUP.md`, časť 8, na zlúčenie ďalšej dávky je tým splnená.

## 12. Pripomienky botov na PR #369: overenie a opravy

Majiteľ otvoril PR #369 (`K85` → `main`). `chatgpt-codex-connector[bot]` a `coderabbitai[bot]` nechali spolu 6 vložených pripomienok (AGENTS.md: „Pripomienky botov rieši vlastník vetvy“ — každá overená voči skutočnému kódu/textu, nie len podľa znenia pripomienky).

| # | Bot, miesto | Pripomienka | Overenie a oprava |
| --- | --- | --- | --- |
| 1 | Codex, `ProfileDesktopHeader.tsx:255` | Pri nule lajkov na cudzom profile `LikersHeartButton` vráti `null`; CSS Grid auto-placement potom posunie tlačidlo Menu do 4. stĺpca (`2rem`) namiesto 5. (`2.75rem`) — zoskok pri prechode 0↔1 lajk | **Oprávnená.** Overené čítaním `ProfileDesktopHeader.tsx` (poradie detí gridu) a `LikersHeartButton.tsx:49` (`if (safeCount === 0 \|\| validId === null) return null;`). Opravené: `grid-cols` je teraz podmienené `profileLikesCount > 0` (5 stĺpcov) / `=== 0` (4 stĺpce, rovnako ako pred K85). Mobil nemá tento problém (statický `grid-cols-3`, bublinka je vnorená vo flexe vo vlastnej bunke, nie priamy súrodenec v gride) |
| 2 | CodeRabbit, rovnaké miesto | Rovnaký nález ako #1 | Duplicita #1, vyriešená tou istou opravou |
| 3 | CodeRabbit, `fronta.py:153` | Záznam 262 (A4) nemá `caka` na ručný test kroku 34, takže `zapis.py stav` by ho ponúkol ako voľný, hoci krok 34 ešte neprebehol | **Oprávnená.** Overené v `fronta.py` (chýbal `caka=`) a v `fronta_pravidla.py` (`dovod_blokovania` vracia `None` bez neho). Opravené cez `zapis.py fronta caka 262 --kto majiteľ --text …`; `build.py --check` potvrdil zhodu |
| 4 | CodeRabbit, `karty/K84_….md:258` | Veta o stave K84 nejasne naznačuje, že K85 čaká na vlastný ručný test pred zlúčením, hoci Railway nasadzuje až po zlúčení | **Oprávnená.** Overené v `POSTUP.md` časť 8: ďalšia dávka (K86) smie ísť až po úspešnom ručnom teste predošlej (K85), nie K85 sama pred svojím zlúčením. Opravená veta v karte K84 aj rovnaká nejasnosť vo vlastnom úvode tejto karty (časť 11) |
| 5 | CodeRabbit, táto karta, časť 9 (vtedy riadok 102) | Tri z 4 nových testových súborov bežia len pod globálnym mockom `LanguageContext` z `jest.setup.js`, nie so skutočným `LanguageProvider` (`POSTUP.md` časť 12 bod 2) | **Oprávnená.** Overené `grep`om (`jest.unmock`, `LanguageProvider`, `appLocale` chýbali vo všetkých troch). Opravené podľa vzoru `ProfileLikersBubble.test.tsx`: `jest.unmock('@/contexts/LanguageContext')` + skutočný `LanguageProvider` + `appLocale='sk'` v `localStorage`; všetky testy prešli bez regresie (5/5, 5/5, 3/3). Text tejto karty (časť 9) opravený |
| 6 | CodeRabbit, `zaznamy_hotove_04.py:43` | Záznamy 424–427 majú `zlucene=True` aj vetu „ZLÚČENÉ (PR #368)“, ale úvodná veta stále hovorí „čaká na zlúčenie“ | **Oprávnená.** Odstránená fráza „, čaká na zlúčenie“ zo všetkých štyroch záznamov; `ZOZNAM.md` regenerovaný (`build.py`), `build.py --check` prešiel |

Oprava #1 dostala nový test (`ProfileDesktopHeader.likersBubble.test.tsx`: grid má 4 stĺpce pri nule lajkov, 5 pri N) s mutačnou kontrolou (dočasné vrátenie pôvodného nepodmieneného `grid-cols` zhodilo práve tento test, obnovením opravy prešiel). Commity a push tejto série sú samostatné od pôvodných šestnástich (časť 7).
