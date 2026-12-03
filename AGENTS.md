# AGENTS.md – pravidlá pre agentov (Claude a Codex)

Tento súbor platí pre každého agenta, ktorý v repozitári pracuje. Kód, komentáre, commity a komunikácia s majiteľom sú po slovensky.

## Pravidlá, ktoré platia vždy

- Dodrž `.cursor/rules/svaply.mdc` (trvalé pravidlá projektu: malé zmeny, veľkosť súborov, testovanie, pravidlá pre Playwright) a `AGENT_SECURITY_RULES.md`.
- Redizajn a vzhľadové zmeny (Nástenka, komentáre, zoznam lajkujúcich a podobne) sa najprv prekonzultujú s majiteľom: agent pripraví návrh s možnosťami, majiteľ ho schváli a až potom sa vzhľad mení; bez schváleného vzhľadu v karte sa vzhľad nemení (R49, 16. 11. 2026).
- Rob malé, logicky oddelené zmeny. Čo je mimo zadanej úlohy, len nahlás, neopravuj to potichu.
- Produkčné súbory `.ts` a `.tsx` nad 500 riadkov sa nemenia, len sa nahlásia (zoznam je v `docs/zoznam-nalezov`, položka TECH-01…11). Novú logiku daj do nového súboru.
- Testové súbory (`*.test.ts`, `*.test.tsx`) nad 500 riadkov sa meniť smú, ale len málo: pridaj test alebo uprav mock; nové testy daj radšej do nového súboru (rozhodnutie majiteľa R27, 13. 11. 2026).
- Popisy nových testov (`describe`, `it`, `test` a pomenovania v `it.each`) píš po slovensky, rovnako ako ostatný kód a komentáre; staré testy sa kvôli tomu neprekladajú (rozhodnutie majiteľa R62, 20. 11. 2026).
- Do kódu, logov, výpisov a príloh nikdy nedávaj osobné údaje, tokeny ani heslá. Súbor `frontend/.env.e2e` ostáva len na počítači majiteľa.
- Nič nevypisuj z odpovedí servera ani z textov stránky. Z výpisov chýb môžu ísť len cesty bez ID a slugov, názvy parametrov, počty a časy.
- PR otvára a zlučuje len majiteľ. Agent vetvu nahrá (push) a napíše, čo je v nej. Odpovede a uzatváranie vlákien na GitHube robí tiež majiteľ.
- Nikdy nezmäkčuj test, aby prešiel: nezvyšuj timeouty ani tolerancie, nepreskakuj ani nevypínaj testy a nepridávaj automatické opakovania bez dôkazu o príčine.
- Pred odovzdaním urob kontrolu po sebe podľa `docs/zoznam-nalezov/POSTUP.md`, časť 12 (cesta používateľa pred kódom, test so skutočným jazykom, vlastná kontrola v prehliadači, manuál prejdený proti kódu, hraničné vstupy, vlastný diff a pri každom tvrdení uvedené, ako je overené); platí pre oboch agentov (rozhodnutie majiteľa R103, 3. 12. 2026). Mobilné zobrazenie v Chromiu nenahrádza test na skutočnom iPhone.

## Dvaja agenti, dve oblasti

| Oblasť | Vlastník |
| --- | --- |
| Playwright: `frontend/e2e/**`, `frontend/playwright.config.ts`, `docs/playwright-odovzdanie.md`, spúšťanie celých behov a rozbor pádov | Codex |
| Aplikácia: `frontend/src/**`, `backend/**`, Jest testy, závislosti, nasadenie | Claude |
| Zoznam nálezov: `docs/zoznam-nalezov/**` (čísla nálezov prideľuje len Claude, aby sa neopakovali) | Claude |

- Do oblasti toho druhého nezasahuj. Ak niečo treba zmeniť tam, napíš to majiteľovi vo vlastnej správe a majiteľ to odovzdá druhému agentovi.
- Ak zmena aplikácie vyžaduje úpravu E2E testu, Claude to uvedie v popise vetvy pod nadpisom „Dopad na E2E“ a test upraví Codex.

## Zoznam nálezov: skúšobný postup (po K62 a K63)

- Súbor `docs/zoznam-nalezov/POSTUP.md` opisuje postup, v ktorom agent a kolega spravujú zoznam rovnocenne a striedavo (vždy len jeden, ďalší začína po zlúčení vetvy do `main`; zápisy robí skript `docs/zoznam-nalezov/zapis.py`). **Platí od 28. 11. 2026, keď majiteľ po zápise K62 a K63 (PR #346) potvrdil začiatok skúšky;** skúška trvá dve kolá a potom ju majiteľ vyhodnotí (`POSTUP.md`, časť 10). Čo `POSTUP.md` neupravuje, platí tabuľka vyššie a `docs/zoznam-nalezov/README.md`.
- Počas skúšky platí namiesto vety „čísla nálezov prideľuje len Claude“ pravidlo z `POSTUP.md`: číslo pridelí skript a smie ho zapísať ktorýkoľvek z agentov, ktorý práve pracuje. Vetva každej dávky sa volá `K<n>` (aj pre agenta, aj pre kolegu; číslo je ďalšie voľné zo `stav`). Codex ostáva pri E2E: zmenu E2E testu po zmene aplikácie určuje popis vetvy pod nadpisom „Dopad na E2E“.
- Vzájomná kontrola práce agentov nie je povinná, robí sa len na výslovnú žiadosť majiteľa. Pri zmene vzhľadu alebo nejasnom požadovanom správaní rozhoduje majiteľ.

## Rozhodnutia majiteľa: pýtaj sa pri nálezoch, nie do zásoby (R93, 30. 11. 2026)

- Majiteľ robí rozhodnutia pri probléme, ktorý sa práve rieši. Keď pri mapovaní alebo oprave nálezu treba jeho rozhodnutie, agent sa opýta hneď a **pred opravou toho nálezu**: v čom je problém, 2 až 3 možnosti, odporúčanie a súvisiace nálezy. Kód nálezu sa nemení, kým majiteľ neodpovie. Odpoveď sa hneď zapíše do zoznamu (`zapis.py rozhodnutie`) a nález sa opraví v tej istej vetve. Otázky „do zásoby“ sa nepridávajú. Čo sa týka viacerých nálezov naraz (napr. hosting, chybové kódy), agent sa opýta pri prvom takom nálezu a odpoveď platí pre ostatné.
- **Samostatnosť:** agent sa nemusí pýtať na bežné technické rozhodnutia, ktoré nemenia schválené správanie aplikácie; rozhodne sám a stručne ich uvedie v popise vetvy. Vzhľad (R49), výnimka z pravidla 500 riadkov a zatvorenie nálezu bez opravy sa pýtajú vždy.
- **Blokovanie:** ak agent preskočí nález čakajúci na rozhodnutie (majiteľ neodpovedal), nesmie začať riešiť nález, ktorý je od neho závislý. Závislosť zapíše do fronty (`zapis.py fronta po`) ešte pred preskočením a skontroluje aj texty nálezov („súvisí“, „ide spolu s“).
- **Evidencia:** staré neodpovedané rozhodnutia v zozname (časť 6) sa nesmú vymazať bez zachovania ich obsahu a prepojenia na príslušné nálezy. Ostávajú v zozname a agent sa na ne opýta, keď príde rad na ich nález.
- Podrobnosti sú v `docs/zoznam-nalezov/POSTUP.md`, časť 9.

## Vetvy a zlučovanie

- Každá úloha má vlastnú vetvu z čerstvého `main`. Claude používa čísla (`155`, `156`…), Codex používa `e2e/<krátky-názov>`.
- Nikdy nepíš do vetvy druhého agenta. Pred každou úlohou si stiahni aktuálny `main` (po každom zlúčení sa mení).
- Počas celého behu Playwrightu sa nič nezlučuje do `main` ani nenasadzuje na Railway: Railway po zlúčení nasadí novú verziu a rozbehnutý beh by padal.

## Playwright

- Podrobnosti sú v `docs/playwright-odovzdanie.md`: ako sa beh spúšťa, posledný stav, známe pády, pravidlo porovnania behov a bloky `[E2E-EVIDENCE]`.
- Testy bežia proti Railway, WebKit (desktop aj mobil) je povinný a test, ktorý niečo vytvára, musí použiť existujúci testovací obsah alebo po sebe upratať.

## Hlásenie chyby aplikácie

Ak pád testu ukazuje chybu aplikácie, Codex ju nehlási ako nález s číslom, ale napíše majiteľovi krátky popis pre Claude:
názov, spec a projekt (napr. `webkit-mobile`), kroky, čo sa čakalo a čo sa stalo, koľkokrát z koľkých pokusov sa to zopakovalo, blok `[E2E-EVIDENCE]` a podozrivé miesto v kóde. Claude chybu zmapuje, opraví na vlastnej vetve a zapíše do zoznamu nálezov.
