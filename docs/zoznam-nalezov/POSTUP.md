# Postup práce na zozname nálezov (dvaja rovnocenní agenti)

> **Stav: platí od 28. 11. 2026 ako skúška** (pripravené 26. 11. 2026 vo vetve 215). K62 a K63 sa dokončili podľa pôvodného systému
> (zápis urobil kolega, vetva K64, PR #346) a majiteľ potom napísal, že skúšame. Skúška trvá dve kolá (časť 10): prvé berie agent (dávka
> K65), druhé podľa striedania kolega; potom ju majiteľ vyhodnotí a rozhodne, či postup ostane, upraví sa, alebo sa vrátime k pôvodnému
> systému (`README.md`, časť „Postup s kolegom“). Čo tento postup neupravuje, platí `README.md` a `AGENTS.md`.
>
> **Doplnenie z 30. 11. 2026 (R93):** rozhodnutia majiteľa sa robia pri nálezoch, ktoré sa práve riešia, nie do zásoby (časť 9).
>
> **Doplnenie z 3. 12. 2026 (R103):** každá dávka, ktorá mení kód alebo testy, sa končí kontrolou po sebe (časť 12); dodržiavajú ju obaja agenti.
>
> **Doplnenie z 1. 1. 2027 (R176):** návrh má zoznam predpokladov a chyba sa pred opravou najprv ukáže (časť 3), pribudli dve pravidlá o otázkach (časť 9) a porovnanie výsledku so schváleným návrhom (časť 12).

Postup vznikol z odpovede majiteľa z 26. 11. 2026 (body 1 až 5 s doplneniami). Cieľ: obaja agenti (**agent** a **kolega**) vedia sami,
čo je ďalší krok, bez toho, aby všetko išlo cez jedného z nich, a zoznam nálezov zostáva jediným miestom, kde je vidieť stav práce.

## 1. Zásady

1. **Obaja agenti sú rovnocenní.** Agent aj kolega majú rovnaké právomoci: spravujú zoznam, prideľujú čísla nálezov, mapujú, opravujú
   kód a rozhodujú o zaradení nálezu do skupiny HNEĎ, PRED alebo PO (časť 5). Čo robí jeden, môže urobiť druhý rovnako.
2. **Vždy pracuje iba jeden.** Ďalší agent začína až po tom, čo majiteľ zlúči vetvu predošlého do `main`, a vždy z čerstvého `main`.
   Rozrobenú prácu eviduje vetva `K<n>` na GitHube: kým nie je zlúčená, nikto iný nezačína; ak ju agent nedokončil, rozhodne majiteľ,
   kto pokračuje.
3. **Dávka sa neuzatvára pred ručným testom.** Ak dávka vyžaduje ručný test majiteľa, je „hotová“ až po slove „prešiel“ (časť 8).
4. **Štart je vždy rovnaký:** najprv sa zapíšu výsledky ručných testov predošlej dávky, vyhodnotia sa nové nálezy a až potom sa berie
   ďalšia dostupná dávka (časť 2).
5. **Vzájomná kontrola práce nie je povinná.** Agent nekontroluje prácu druhého, kým o to majiteľ výslovne nepožiada.
6. **Rozhoduje majiteľ**, keď ide o zmenu vzhľadu (R49), nejasné požadované správanie, výnimku z pravidla 500 riadkov, zatvorenie nálezu
   bez opravy alebo poradie, ktoré pravidlá z časti 7 nevyriešia (časť 9). Agent sa ho pýta pri nálezoch, ktoré rozhodnutie potrebujú,
   pred ich opravou, nie do zásoby (R93, časť 9); na bežné technické rozhodnutia, ktoré nemenia schválené správanie aplikácie, sa nepýta.
7. **Poradie fronty smú meniť obaja** podľa schválených pravidiel, závažnosti a závislostí (časť 7). Pri nejasnosti rozhoduje majiteľ.
8. **Čo ostáva ako doteraz:** PR otvára a zlučuje len majiteľ (agent vetvu nahrá a napíše, čo je v nej); platí `AGENTS.md` (500 riadkov,
   osobné údaje, testy po slovensky, nič nezmäkčovať, Playwright patrí Codexovi); v kóde pracuje len jeden; zlučuje sa len mimo behu
   Playwrightu; ďalšia dávka sa nezlučuje, kým neprešiel ručný test predošlej.
9. **Codex** ostáva v tom istom reťazci: spravuje E2E (`frontend/e2e/**`). Ak zmena aplikácie vyžaduje úpravu E2E testu, agent to uvedie
   v popise vetvy pod nadpisom „Dopad na E2E“ a majiteľ to odovzdá Codexovi. Položku, ktorá čaká na Codexa, označí `fronta caka … --kto Codex`.

## 2. Štart práce (každý agent, každá dávka)

1. `git fetch`, vetva z čerstvého `origin/main`. Na GitHube skontroluj otvorené PR a vetvy: ak predošlá vetva nie je zlúčená, **nezačínaj**.
2. Spusti `python docs/zoznam-nalezov/zapis.py stav`. Výpis ukáže hlavičku, počty, ďalšie voľné čísla (nález, rozhodnutie, dávka),
   **čo treba vybaviť ako prvé** a frontu s prvou voľnou položkou. Skontroluj, že `main` sa zhoduje s hlavičkou zoznamu.
3. **Najprv vybav, čo čaká** (v tomto poradí), a zapíš to ako prvý commit vetvy (len zoznam):
   - zlúčenie predošlej vetvy: `zapis.py zlucene --vetva K<n-1> --pr '#…' --merge <hash> --cas '…'`;
   - výsledok ručného testu z majiteľovej správy: `zapis.py rucny-test --vetva K<n-1> --vysledok prešiel|neprešiel --datum '…' [--nalezy <čísla…>]` (výber podľa časti 4);
   - nové nálezy z ručného testu a z kontroly: `zapis.py novy --json …` (filter v časti 6); pri `neprešiel` ide oprava ako prvá;
   - odpovede majiteľa na rozhodnutia: `zapis.py rozhodnutie --json` s poľom `id` existujúceho rozhodnutia (vzor
     `sablony/zapis/rozhodnutie-odpoved.json`): doplní `odpoved` a `datum` k `R<n>`, nové číslo nevznikne; potom prípadne `zatvor`.
4. **Potom si vezmi ďalšiu dostupnú dávku:** prvú **voľnú** položku fronty (nie slepo prvú): položka s „čaká na majiteľa“, „čaká na Codexa“
   alebo „čaká na dokončenie“ sa preskakuje. Dávku tvoria voľné položky s rovnakým označením `davka`. **Výnimka (R93):** ak je pred
   prvou voľnou položkou položka čakajúca na **rozhodnutie majiteľa**, jej rad prišiel skôr: spýtaj sa pri nej hneď (časť 9; najviac 3
   otvorené otázky naraz), po odpovedi ju odblokuj (`fronta volne`) a rieš ju. Ak majiteľ neodpovie alebo povie „teraz nie“, preskoč ju a
   dodrž pravidlo o blokovaní (časť 9). Čakanie na overenie alebo prácu majiteľa bez rozhodnutia a čakanie na Codexa sa len pripomenie
   v správe.
5. Ak nie je voľná žiadna položka, nezačínaj prácu. Napíš majiteľovi, na čo fronta čaká. Ak niektorá položka čaká na
   **rozhodnutie majiteľa**, polož v tej istej správe otázku k prvej takej položke vo fronte. Pridaj možnosti a odporúčanie podľa časti 9.

## 3. Cyklus jednej dávky: mapovanie, oprava, test, zápis, PR

1. **Vetva `K<n>`** (n je ďalšie voľné číslo dávky zo `stav`) z čerstvého `main`; názov dávky je rovnaký pre oboch agentov.
2. **Mapovanie.** JASNÉ položka: pred opravou over čítaním kódu, že nález ešte platí (nie z textu zoznamu). NEJASNÉ položka: najprv len
   zmapuj a vráť zistenie majiteľovi, kód nemeň, kým majiteľ nepovie. Nález, ktorý už neplatí, sa nezatvára sám: odporúčanie ide
   majiteľovi (`rozhodnutie`), až po odpovedi `zatvor`. Ak mapovanie ukáže, že treba rozhodnutie majiteľa, spýtaj sa hneď, pred opravou
   tohto nálezu (časť 9). Návrh dávky má zoznam predpokladov, na ktorých stojí, s označením **overené** (ako) alebo **neoverené**;
   neoverený predpoklad, od ktorého závisí riešenie, sa pred implementáciou overí, alebo sa z neho stane otázka (R176).
3. **Oprava.** Malé logické commity (prvý riadok najviac 72 znakov, po slovensky), jeden nález = jeden commit. Pri oprave chyby najprv
   priprav test alebo pokus, ktorý ju spoľahlivo ukáže a pred opravou zlyhá; ak to technicky nejde, napíš prečo (R176). Nový test v novom súbore
   s názvami po slovensky; `tsc`, ESLint a celý Jest; zámerné zásahy do kódu (mutácie) dokazujú, že testy chybu zachytia. Súbory nad
   500 riadkov sa nemenia (len sa nahlásia). Čo je mimo úlohy, len nahlás. Pred zápisom do zoznamu urob **kontrolu po sebe** (časť 12).
4. **Zápis do zoznamu** (časť 4): každý hotový nález `hotove`, nové nálezy `novy`, poradie `fronta …`, hlavička a denník `zmena`.
   Ak dávka vyžaduje ručný test, doplň jeho kroky do `sablony/dymovy_test.md` (podmienený krok „Len po dávke K<n>“, samostatný
   posledný commit). Zápis je súčasťou vetvy dávky (posledné commity); samostatná vetva „len zoznam“ vzniká, len keď sa kód nemenil.
5. **Overenie a push.** `python docs/zoznam-nalezov/build.py --check` musí prejsť; `git push -u origin K<n>` bez force.
6. **Správa majiteľovi** (po slovensky, krátko): čo je vo vetve, výsledky kontrol (pri každom tvrdení, ako je overené: časť 12, bod 7),
   **Dopad na E2E** (žiadny, alebo špec a čo upraviť),
   po každom kole CodeRabbitu riadok **Ďalšia kontrola: netreba / odporúčam / treba** s dôvodom (R81), kroky ručného testu (ak sú
   požadované) a čo čaká na rozhodnutie. Pripomienky botov rieši vlastník vetvy: overí ich voči kódu a opraví oprávnené.

## 4. Pomocný skript `zapis.py`

Zápis ručným upravovaním desiatich súborov nahrádza `python docs/zoznam-nalezov/zapis.py <príkaz>` (z koreňa repozitára). Skript zmení
presne tie miesta, ktoré treba, hneď spustí `build.py`, prepíše `ZOZNAM.md` a pri akejkoľvek chybe všetko vráti. Dlhé texty sa dávajú
v súbore JSON (`--json subor.json`, alebo `-` zo štandardného vstupu); vzory sú v `sablony/zapis/` (polia začínajúce `_` sa ignorujú,
`null` je ako vynechané pole). **Dátové súbory zoznamu ručne neupravuj**, kým to skript vie.

| Príkaz | Čo robí |
| --- | --- |
| `stav` | Len čítanie: prehľad na štart (časť 2). |
| `novy --json` | Nový nález s ďalším voľným číslom; voliteľne rovno do fronty (`fronta`) a s rozhodnutím (`rozhodnutie`). Skupina, dopad, zložitosť a balík sa overia; pri zlom balíku skript vypíše povolené. |
| `hotove --json` | Presunie otvorený nález do hotových, odstráni ho aj z fronty a z vĺn; `zlucene`, `pr`, `rucny_test` (`caka`, ak je ručný test požadovaný) a voliteľne `cast_pr`. |
| `zlucene --vetva K<n> [--pr … --merge … --cas …]` | Označí hotové položky vetvy ako zlúčené a pripíše údaje o zlúčení. |
| `rucny-test --vetva K<n> --vysledok prešiel\|neprešiel --datum … [--nalezy <čísla…>]` | Zapíše výsledok ručného testu iba k vybraným nálezom; pri viacerých čakajúcich položkách je výber povinný. Pri `neprešiel` ostáva dávka neuzavretá. |
| `zatvor --json` | Zatvorí nález rozhodnutím majiteľa (rozhodnutie musí mať odpoveď). |
| `rozhodnutie --json` | Bez `id`: nové rozhodnutie `R<n>`, s odpoveďou alebo ako otázka majiteľovi. S `id`: odpoveď na už zapísané rozhodnutie (doplní `odpoved` a `datum`, číslo sa nemení, zapísanú odpoveď neprepíše). |
| `fronta pridaj\|odstran\|presun\|caka\|volne\|po` | Úprava poradia: pridanie, odstránenie, presun (`--na`), čakanie na majiteľa alebo Codexa (`--kto`, `--text`), voľné, závislosti (`--po`). |
| `zmena --json` | Dátum a stav kódu v hlavičke a nový záznam v denníku zmien (najnovší hore). |

`--na-sucho` (pred príkazom) vyskúša zmenu v dočasnej kópii a nič nezapíše. Návratový kód: **0** v poriadku (aj „Bez zmeny“), **1** model
po zápise neprešiel kontrolou (všetko je vrátené, výpis ukáže prečo), **2** neplatný vstup alebo stav (nič sa nezapísalo), **3** neočakávaná
chyba (nič sa nezapísalo; nahlás ju majiteľovi) alebo sa zmeny nepodarilo vrátiť (výpis povie, ktoré súbory a kde je záloha; obnov ich z gitu). Ak skript niečo nevie (napr. zatvorenie ID z registra `OW-…`, ktoré sa robí ručne podľa
`README.md`, časť „Ako aktualizovať“), upraví sa ručne a `build.py` skontroluje výsledok.

Testy skriptu: `python -m pytest docs/zoznam-nalezov/testy -q` (potrebujú `pytest`, trvajú asi 2 minúty, bežia na kópii skutočných dát a nie sú v CI). Spusti ich pri
každej úprave `zapis*.py`, `model.py`, `fronta_pravidla.py` alebo `vystup.py`.

Pri `rucny-test` vyber cez `--nalezy` iba tie nálezy, ktoré majiteľ skutočne overil (napr. `--nalezy 123 124`). Ak vetva obsahuje viac
zlúčených položiek čakajúcich na ručný test (`caka` alebo `neprešiel`), bez výberu sa nič nezapíše. Pri jedinej čakajúcej položke môže
výber zostať vynechaný. Čísla musia byť kladné, bez duplicít, z danej vetvy, zlúčené a čakajúce na ručný test; chybný výber sa odmietne
celý, bez čiastočného zápisu. Ostatné položky aj história ich ručných testov ostanú nedotknuté.

## 5. Zaradenie nálezu: HNEĎ, PRED, PO

Kritériá sú v časti 0 zoznamu a platia pre oboch rovnako:

| Skupina | Kritérium |
| --- | --- |
| **HNEĎ** | Bezpečnosť, strata alebo poškodenie dát, rozbitý základný tok; vec, ktorá bráni bezpečnému testovaniu; alebo vec lacná teraz a drahá neskôr. Zastav radu a hlás majiteľovi hneď. |
| **PRED NASADENÍM** | Viditeľné chyby, chyby na iPhone, preklady pre jazyky štartu, spoľahlivosť CI a monitoringu. |
| **PO NASADENÍ** | Kozmetika, upratovanie, mikrovýkon, architektonický dlh, väčšie nové funkcie, okrajové správanie. |

Dopad je vysoký (bezpečnosť, dáta, základný tok), stredný (viditeľná chyba, iPhone, jazyk) alebo nízky; zložitosť S (do pol dňa), M (1 až 2
dni), L (viac). Zaradenie zapíš do nálezu spolu s dôvodom v poznámke. Ak je nález na hrane a jeho zaradenie mení, čo sa stihne pred štartom,
**nerozhoduj sám**: odporúčanie ide majiteľovi (`rozhodnutie`).

## 6. Čísla a nové nálezy

- Číslo nálezu pridelí skript ako ďalšie voľné; čísla sa nikdy nemenia ani nepoužívajú znova. Číslo rozhodnutia `R<n>` pridelí skript
  rovnako. Čísla dávok `K<n>` berie agent zo `stav` (najvyššie použité plus jedna). ID z registra (`OW-…`) a úlohy `N…` sa nezakladajú skriptom.
- **Filter na nové nálezy** (README): číslo dostane len nález, ktorý má (a) dôkaz (reprodukciu, test, meranie alebo `súbor:riadok`) a
  (b) dopad na používateľa alebo riziko pre údaje a produkciu. Najviac 5 nových nálezov na dávku (viac len pri HNEĎ). Ostatné (štýl,
  hypotéza bez dôkazu, nitpick bota) ide do `poznamky.md` bez čísla alebo sa opraví v tej istej vetve.

## 7. Poradie fronty

Obaja agenti smú poradie meniť podľa týchto pravidiel (v tomto poradí dôležitosti):

1. **Rozhodnutia majiteľa** o poradí majú prednosť (napr. R84: oprava B, potom A, potom E2E).
2. **Skupina:** HNEĎ pred PRED pred PO.
3. **Závažnosť:** v rámci skupiny vyšší dopad pred nižším; pri rovnakom dopade menšia zložitosť a nižšie riziko pred väčšími.
4. **Závislosti:** položka, ktorá závisí od inej, ide až za ňu (`fronta po`); skript nedovolí poradie, ktoré to poruší.
5. **Čakanie:** položku, ktorá potrebuje vzhľad, odpoveď alebo overenie od majiteľa (alebo E2E od Codexa), označ `fronta caka --kto majiteľ|Codex
   --text '…'`; berie sa prvá voľná položka, takže čakajúca nikoho nezdržiava. Keď čakanie skončí, `fronta volne`. Čakanie na rozhodnutie
   je len záloha pre prípad, že majiteľ pri otázke neodpovie (časť 2, krok 4, a časť 9); položky, ktoré od nej závisia, musia mať `fronta po`.

Každá zmena poradia sa zapíše do denníka (`zmena`) s dôvodom. Ak pravidlá nedajú jednoznačnú odpoveď, položku neraď sám a opýtaj sa majiteľa.

## 8. Kedy je dávka uzavretá

Dávka je uzavretá, keď platí všetko z tohto: kód a testy sú hotové, zápis je vo vetve, majiteľ vetvu **zlúčil** (`zlucene`) a pri každom
náleze, ktorý vyžaduje ručný test, majiteľ tento test urobil a **prešiel** (`rucny-test --vysledok prešiel`, výber cez `--nalezy` podľa časti 4).

- **Ručný test je požadovaný**, keď dávka mení to, čo používateľ vidí alebo robí (vzhľad, správanie, texty, push). Netreba ho pri čistom
  zozname, E2E alebo refaktore chránenom testami. Vyžadovaný test označ pri `hotove` poľom `rucny_test: "caka"`; kým je `caka` alebo
  `neprešiel`, položka je v zozname označená a v počtoch vedená osobitne („čaká na ručný test“).
- **Test dokončenej časti otvoreného nálezu:** `rucny-test` pracuje iba so zlúčenými hotovými nálezmi; otvorený nález sa kvôli testu
  neuzatvára. Jeho čiastočný test eviduj samostatne v karte dávky (stav, rozsah, výsledok a história) a cez `fronta caka` pri otvorenom
  náleze s odkazom na kartu. Po zlúčení a správe majiteľa zapíš výsledok do karty a denníka (`zmena`, najprv `--na-sucho`). Pri
  `neprešiel`, nevykonaní alebo neúplnom rozsahu čakanie zostáva; pri zlyhaní zapíš aj nález podľa nasledujúceho bodu. Až po úplnom
  úspechu zruš tento dôvod cez `fronta volne`, prípadne cez `fronta caka` ponechaj ostatné dôvody čakania. Číslo otvoreného nálezu
  nepoužívaj v `rucny-test --nalezy`. Príklad: K84, krok 33 pri náleze 262, karta K84 časť 15. Aj tento test musí prejsť pred
  uzavretím dávky a zlúčením ďalšej dávky. Počítadlo čakajúcich **hotových** nálezov ho nezahŕňa; nula neznamená uzavretie dávky.
  `fronta caka` blokuje výber daného nálezu, ostatné položky technicky nezastaví: zákaz zlúčenia ďalšej dávky platí podľa tohto
  postupu. Pri štarte aj uzatváraní preto kontroluj celú FRONTU a samostatné testy v karte, nielen počítadlo.
- **`neprešiel`:** dávka ostáva neuzavretá. Čo test odhalil, sa zapíše ako nové nálezy (`novy`; číslo uveď v poznámke k výsledku) a ide ako
  prvé na rad (`fronta … --na 1`); po oprave sa test zopakuje (opravnú dávku zlučuje majiteľ podľa výnimky nižšie).
- Ďalší agent smie začať po **zlúčení** predošlej vetvy (časť 2), no majiteľ zlúči jeho PR až po úspešnom ručnom teste predošlej dávky.
  **Výnimka: opravná dávka.** PR, ktorý opravuje nálezy z neprešlého ručného testu, sa zlučuje aj pred opakovaním testu: test sa dá
  zopakovať až po nasadení opravy, takže inak by sa postup zablokoval. Po nasadení opravy majiteľ test zopakuje a až potom sa zapíše
  `prešiel` pre pôvodnú aj pre opravnú dávku (`rucny-test --vetva … --vysledok prešiel` pre každú). Ak test neprejde znova, platí to isté
  znova. Pre dávky, ktoré s neprešlým testom nesúvisia, zákaz zlúčenia pred úspešným testom platí.

## 9. Pýtaj sa pri nálezoch, nie do zásoby (R93) a kedy sa zastav

Rozhodnutia majiteľa sa nerobia do zásoby. Majiteľ ich robí pri probléme, ktorý sa práve rieši: keď agent pri mapovaní alebo oprave nálezu
zistí, že treba rozhodnutie, opýta sa hneď a **pred opravou toho nálezu**. Stačí jedna krátka správa: v čom je problém, 2 až 3 možnosti,
odporúčanie a súvisiace nálezy (najviac 3 otvorené otázky naraz). Kód nálezu sa nemení, kým majiteľ neodpovie. Odpoveď sa hneď zapíše
(`zapis.py rozhodnutie`: ak otázka ešte nebola zapísaná, stačí jeden záznam s odpoveďou, inak odpoveď s poľom `id`) a nález sa opraví v tej istej
vetve. Rozhodnutie, ktoré sa týka viacerých nálezov alebo celého projektu (napr. hosting, chybové kódy), sa robí pri prvom takom nálezu a platí
pre ostatné.

1. **Samostatnosť.** Agent sa nemusí pýtať na bežné technické rozhodnutia, ktoré nemenia schválené správanie aplikácie (pomenovanie,
   členenie kódu, spôsob testu a podobne). Rozhodne sám a stručne ich uvedie v popise vetvy. Pýta sa vždy pri zmene vzhľadu (R49), výnimke z
   pravidla 500 riadkov, zatvorení nálezu bez opravy a zmene schváleného správania.
2. **Blokovanie.** Ak agent preskočí nález čakajúci na rozhodnutie (majiteľ neodpovedal alebo povedal „teraz nie“), nesmie začať riešiť nález,
   ktorý je od neho závislý. Pred preskočením označ položku `fronta caka --kto majiteľ --text '…'` a každej závislej položke daj `fronta po`
   (skript ju potom nepovažuje za voľnú, kým je tá prvá otvorená); skontroluj aj texty nálezov („súvisí“, „ide spolu s“), lebo nie každá
   závislosť je zapísaná. Ak si pri závislosti nie si istý, nezačínaj a opýtaj sa.
3. **Evidencia.** Neodpovedané rozhodnutie sa nesmie vymazať bez zachovania jeho obsahu (téma, otázka, možnosti, odporúčanie) a prepojenia na
   príslušné nálezy (pole `dec` nálezu a stĺpec „Kedy“ rozhodnutia). Ostáva v zozname do odpovede majiteľa a agent sa naň opýta, keď príde rad
   na jeho nález. Staré neodpovedané rozhodnutia (časť 6 zoznamu) sa preto nemažú ani neprepisujú.
4. **Poradie otázok (R176).** Pýtaj sa len na rozhodnutia, ktorých predpoklady sú vyriešené; ak od odpovede závisí ďalšie
   rozhodnutie, napíš to v otázke.
5. **Kolo otázok pri veľkej funkcii (R176).** Pri redesigne alebo funkcii so zložitosťou L, ktorá je práve na rade, môže majiteľ požiadať
   o kolo otázok: agent prejde rozhodnutia po kolách (v medziach limitu otvorených otázok) a návrh napíše až po nich.

Okrem toho zastav, napíš majiteľovi jednu správu s odporúčaním a nepokračuj v tom, čo od odpovede závisí, keď:

- ide o **zmenu vzhľadu** (R49) alebo požadované správanie nie je jasné;
- treba výnimku z pravidla 500 riadkov, alebo sa má nález zatvoriť bez opravy;
- pravidlá poradia (časť 7) alebo zaradenia (časť 5) nedajú jednoznačnú odpoveď;
- ide o **HNEĎ** (bezpečnosť, dáta, základný tok): zastav radu a hlás;
- test padá z neznámej príčiny, alebo skript skončil kódom 1 či 3 a príčina nie je jasná;
- stav na GitHube nesedí so zoznamom (neznáma vetva, otvorený PR, `main` iný ako v hlavičke);
- úloha zasahuje do oblasti druhého agenta (napr. Playwright patrí Codexovi) alebo mimo zadania: len nahlás, neopravuj potichu.

## 10. Skúška a vyhodnotenie

Skúška začne potvrdením majiteľa po zápise K62 a K63 a trvá **dve kolá** (kolo = jedna dávka jedného agenta od štartu po zlúčenie a zápis
ručného testu; agenti sa striedajú). Po každom kole agent do denníka zmien (`zmena`) krátko uvedie: čo sa podarilo cez skript, čo sa
muselo robiť ručne, koľkokrát skript skončil kódom 1 až 3 mimo chybných vstupov, či agent našiel všetko potrebné v `stav` bez doplňujúcej
otázky a či sa čísla neopakovali. Po dvoch kolách majiteľ rozhodne, či postup ostáva, upraví sa, alebo sa vrátime k pôvodnému systému.

## 11. Čo skript nerobí a čo sa už neaktualizuje

- **Ručne ostáva:** ID z registra (`OW-…`, `register.py`, `docs/testing/findings-register.md`), úlohy `N…`, karty (`karty/`), neočíslované
  poznámky (`poznamky.md`), manuál ručných testov (`sablony/dymovy_test.md`), jednotlivé návrhy vzhľadu (`navrhy/`).
- **Zamrznuté (už sa neaktualizuje):** príbeh „Ako to išlo“ a „Postup s kolegom“ v `README.md`, text schválenia vo `fronta.SCHVALENE`
  a popisy vĺn `stav.PORADIE[*].co`. Skript z vĺn odstraňuje len čísla hotových nálezov, aby kontrola vĺn nehlásila zastarané položky;
  história ostáva v denníku zmien, v `hotove*.py` a v PR.

## 12. Kontrola po sebe (R103)

Platí pre každého agenta, ktorý mení kód alebo testy (agent aj kolega; pri E2E ju Codex uplatní primerane). Vznikla z dávky K72, ktorá
potrebovala opravnú dávku K73, lebo sa overoval kód, nie to, čo vidí používateľ: testy aj zámerné zásahy do kódu prešli, no obrazovka v
anglickom rozhraní ukázala slovenský text a niektoré opravené miesta sa v produkcii nikdy nespustia. Karta dávky má oddiel „Kontrola po
sebe“ a pri každom z nasledujúcich bodov v ňom je, čo sa urobilo a s akým výsledkom (alebo prečo bod nepatrí k tejto dávke).

Pri zmene vzhľadu alebo rozloženia platia navyše pravidlá vizuálnej konzistentnosti (R126, `.cursor/rules/svaply.mdc`: jednotné
rozostupy, rovnaké rozmery rovnakých prvkov, zarovnanie, zaoblenie, kontrast a vizuálna hierarchia), v rozsahu tejto kontroly po sebe.

1. **Cesta používateľa pred kódom.** Pred zmenou zisti, odkiaľ sa kód v produkcii volá a s akými `props` (nie z názvu súboru). Napíš
   „dosiahnuteľné“ alebo „nedosiahnuteľné“ aj s dôkazom (test, ktorý komponent vykreslí zapojený ako v produkcii, alebo prehliadač).
   Nález sa zapíše a oprava sa robí až po tomto overení. Kód, ktorý sa v produkcii nespustí, sa neopisuje ako opravený.
2. **Testy so skutočným jazykom.** Všetko, čo ukazuje text, testuj so skutočným `LanguageProvider` a uloženým jazykom (`appLocale`), nie
   len s globálnym mockom z `jest.setup.js`, ktorý pevne dáva slovenčinu a skrýva chyby načítania jazyka.
3. **Vlastná kontrola v Chromiu.** Čo používateľ vidí, pozri v skutočnom prehliadači (Playwright, Chromium) v mobilnom zobrazení aj na
   počítači, v slovenčine aj angličtine; pri obrazovkách po prihlásení nasimuluj odpovede API (`page.route`) a uveď, čo si videl.
   **Mobilné zobrazenie v Chromiu nie je skutočný iPhone:** neoverí Safari, klávesnicu iOS, bezpečné okraje ani PWA. Čo od nich závisí,
   ostáva ručnému testu majiteľa na iPhone a v správe sa to tak aj uvedie.
4. **Manuál prejdi sám.** Každý krok ručného testu, ktorý píšeš do `sablony/dymovy_test.md`, najprv prejdi proti kódu: presná cesta v
   aplikácii a čo sa naozaj ukáže (okno, ktoré ukladá len koncept, nemá toast pri uložení okna), a skontroluj ho aj proti vete „Nie je
   chyba tejto dávky“. Krok, ktorý sa nedá urobiť tak, ako je napísaný, oprav pred odovzdaním.
5. **Hraničné vstupy a rovnaký vzor inde.** Vyskúšaj prázdne a príliš dlhé hodnoty, adresu s ďalšími parametrami, iný jazyk a výpadok
   siete. Po oprave vyhľadaj rovnaký vzor inde v kóde (`grep`) a uveď výsledok: nájdené a opravené, nájdené a len nahlásené, nenájdené.
6. **Vlastný diff ako cudzí.** Pred pushom prečítaj celý diff, akoby ho písal niekto iný: čo chýba, čo sa môže rozbiť, kde kód robí
   niečo iné, než hovorí popis alebo karta. Porovnaj výsledok so schváleným návrhom a uveď, čo z neho chýba a čo je navyše (R176).
7. **Označ, ako je to overené.** Pri každom tvrdení v karte a v správe majiteľovi uveď jeden zo spôsobov: **prehliadač** (Chromium,
   mobilné zobrazenie alebo počítač), **skutočný iPhone** (len ručný test majiteľa), **test so zapojením ako v produkcii** alebo **len
   čítanie kódu**. Slovo „hotové“ sa bez tohto označenia nepoužíva; čo nie je overené, sa tak aj nazve.
