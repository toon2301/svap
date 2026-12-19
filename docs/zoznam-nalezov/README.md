# Zoznam nálezov

Hlavný zoznam nálezov projektu Svaply je v súbore [`ZOZNAM.md`](ZOZNAM.md). Súbor sa **generuje** z dát v tomto priečinku, preto sa
neupravuje ručne. Generátor pri každom spustení overí úplnosť (čísla nálezov a ID z registra sú práve raz, súčty sedia), takže zoznam
nemôže ticho prestať sedieť.

**Skúšobný postup pre dvoch agentov** (pripravené 26. 11. 2026; skúška začala 28. 11. 2026 po zápise K62 a K63 a trvá dve kolá): [`POSTUP.md`](POSTUP.md).
Zápisy do zoznamu v ňom robí skript `python docs/zoznam-nalezov/zapis.py` (nahrádza ručné upravovanie dátových súborov z časti „Ako
aktualizovať“; vzory vstupov sú v `sablony/zapis/`, testy v `testy/`). Čo skript nevie a čo sa dovtedy robilo ručne, opisuje všetko nižšie.

## Súbory

| Súbor | Obsah |
| --- | --- |
| `ZOZNAM.md` | Generovaný dokument, ktorý sa číta. |
| `povodny_zoznam.json` | Pôvodný zoznam nálezov 1–172 (texty bez úprav). |
| `polozky_povodne.py` | Roztriedenie otvorených položiek 1–172: skupina, dopad, zložitosť, balík, poznámka. |
| `polozky_nove.py` | Nové nálezy od 173 do 231. |
| `polozky_nove_dalsie.py` | Nové nálezy od 232 do 250. Samostatný súbor kvôli limitu 500 riadkov; `polozky_nove.py` ich pripája do `NEW_ITEMS`. |
| `polozky_nove_nastenka.py` | Nové nálezy od 251: zo zoznamu majiteľa „Svaply — otvorené nálezy a rozpracovaná práca“ (251 až 269) a nálezy po ňom (270 až 304: kolega pri K6 až K12, manuálne testy majiteľa zo 7. a 8. 11. 2026 a analýza Codexu). Samostatný súbor kvôli limitu 500 riadkov; `polozky_nove.py` ich pripája do `NEW_ITEMS`. |
| `polozky_nove_k14.py` | Nové nálezy od 305: kandidáti kolegu z K13 a K14 a ručné testy majiteľa po K14 (8. 11. 2026). Samostatný súbor kvôli limitu 500 riadkov; `polozky_nove.py` ich pripája do `NEW_ITEMS`. |
| `polozky_priprava.py` | Úlohy na prípravu ostrého nasadenia N1…. Samostatný súbor kvôli limitu 500 riadkov; `polozky_nove.py` ich sprístupňuje pod pôvodným názvom. |
| `register.py` | Stav ID z `docs/testing/findings-register.md` (otvorené, zatvorené, čaká živé overenie). |
| `stav.py` | Dátum a stav kódu, poradie práce, rozhodnutia, denník zmien (od 7. 11. 2026). |
| `zmeny_starsie.py` | Starší denník zmien (do 8. 11. 2026): `ZMENY_STARSIE`. Samostatný súbor kvôli limitu 500 riadkov; `stav.py` ich pripája na koniec `ZMENY`. |
| `zmeny_starsie_2.py` | Starší denník zmien (12. 11. 2026 až 19. 11. 2026): `ZMENY_STARSIE_2`. Samostatný súbor kvôli limitu 500 riadkov; `stav.py` ho pripája pred `ZMENY_STARSIE`. |
| `hotove.py` | Nálezy opravené po prvom vydaní do 5. 11. 2026 (`DONE_SINCE`), tabuľka PR a popis série Upozornenia. Samostatný súbor, aby žiadny súbor nepresiahol 500 riadkov; `stav.py` ich sprístupňuje pod pôvodnými názvami. |
| `hotove_dalsie.py` | Nálezy opravené od 6. 11. 2026 (`DONE_SINCE_DALSIE`). Samostatný súbor kvôli limitu 500 riadkov; `hotove.py` ich pripája do `DONE_SINCE`. |
| `hotove_k20.py` | Nálezy opravené od 13. 11. 2026 do PR #295 (K41) (`DONE_SINCE_K20`). Samostatný súbor, lebo `hotove_dalsie.py` má 496 riadkov; `hotove.py` ich pripája do `DONE_SINCE`. |
| `hotove_k40.py` | Nálezy opravené od PR #297 (19. 11. 2026; zatiaľ K43: 342 a 351) (`DONE_SINCE_K40`). Samostatný súbor, lebo `hotove_k20.py` má 481 riadkov; `hotove.py` ich pripája do `DONE_SINCE`. |
| `fronta.py` | Poradie prác pre kolegu (dávky K15, K16…, kľúč `davka`); smie obsahovať otvorené nálezy z ktorejkoľvek skupiny (HNEĎ, PRED aj PO NASADENÍ). Hotový nález sa odtiaľto odstráni. |
| `zatvorene_dalsie.py` | Nálezy zatvorené rozhodnutím majiteľa po prvom vydaní (`CLOSED_SINCE`); zobrazujú sa v časti 8. |
| `rozhodnutia_nastenka.py` | Rozhodnutia R13–R40: zo zoznamu majiteľa (R13–R19 a R22 rozhodnuté, R20 a R21 rozhodnuté 13. 11. 2026), R23 (rozhodnuté 13. 11. 2026: najprv deliť súbory Nástenky), R24 (výnimka z pravidla 500 riadkov pre nález 271, rozhodnuté), R25 (275 je zámer, rozhodnuté), R26 (dve výnimky pre testové súbory, rozhodnuté), R27 (pravidlo 500 riadkov a testy, rozhodnuté 13. 11. 2026), R28 (vstupné animácie modulov, rozhodnuté 13. 11. 2026) a R29 (animované obrázky, rozhodnuté 13. 11. 2026: statická snímka), R30 (starý endpoint ponúk, rozhodnuté (a)), R31 (výnimka pre osem `alert()`, rozhodnuté 9. 11. s podmienkou maximálnej opatrnosti), R32 (kategórie upozornení, rozhodnuté (a) 9. 11.: dokončiť pred štartom) a R33 (postupné zapínanie push na správy, rozhodnuté (a) 9. 11.) a R34 až R39 (kategórie upozornení, výnimky z pravidla 500 riadkov, uzavretie nálezu 311 a odznak žiadostí pri vypnutej kategórii) a R40 (porovnanie Windows a Docker pre nález 223, rozhodnuté (a) 15. 11.); `stav.py` ich pripája do `DECISIONS`. |
| `rozhodnutia_dalsie.py` | Rozhodnutia R41 a ďalšie: R41 (výnimka z pravidla 500 riadkov pre opravu 336, rozhodnuté 15. 11.), R42 (opis hlavného vypínača aj na počítači, rozhodnuté 16. 11.), R43 (E2E scenár odznaku Žiadostí sa nerobí, rozhodnuté 16. 11.) R44 (E2E UI scenár kategórií a kontrola výzvy na push, rozhodnuté (b) 16. 11.), R45 až R48 (delenie `FeedPostComments.tsx`, rozhodnuté 16. 11.), R49 (trvalé pravidlo: vzhľad sa najprv konzultuje s majiteľom, 16. 11.) a R50 (poistka `--repeat-each` v staršom API scenári volieb, rozhodnuté 17. 11.). Samostatný súbor kvôli limitu 500 riadkov; `stav.py` ich pripája do `DECISIONS`. |
| `priloha_nastenka.py` | Príloha D: mapovanie zoznamu majiteľa na tento zoznam (jeden riadok na jeho položku). Generátor overí odkazy v nej. |
| `navrhy/` | Schválené návrhy vzhľadu (R49, R51 až R56 a R68 až R75): obrázky pre karty kolegu, mobil `mobil-*.png` a počítač `pc-*.png` (obrázky s príponou `-schvalene.png` sú schválený vzhľad, ten z K57 `pc-okno-text-uzke-schvalene.png` platí len do R73); texty a mená na nich sú zástupné, bez osobných údajov. |
| `konstanty.py`, `model.py`, `vystup.py`, `priloha_hosting.py`, `build.py` | Generátor (len štandardná knižnica Pythonu). |
| `POSTUP.md` | Skúšobný postup pre dvoch rovnocenných agentov (štart, cyklus dávky, pravidlá zaradenia a poradia, ručné testy). |
| `zapis.py`, `zapis_*.py`, `fronta_pravidla.py` | Pomocný skript na zápis do zoznamu (`stav`, `novy`, `hotove`, `zlucene`, `rucny-test`, `zatvor`, `rozhodnutie`, `fronta`, `zmena`) a jeho moduly. |
| `zaznamy.py`, `zaznamy_nove_NN.py`, `zaznamy_hotove_NN.py`, `zaznamy_rozhodnutia_NN.py`, `zaznamy_zatvorene_NN.py` | Záznamy, ktoré zapisuje skript (nové nálezy, hotové, rozhodnutia, zatvorené); `zaznamy.py` ich načíta a pripojí k pôvodným zoznamom. Súbor sa po 350 riadkoch rozdelí na ďalší. |
| `sablony/zapis/`, `testy/` | Vzorové vstupy skriptu (JSON) a jeho testy (`python -m pytest docs/zoznam-nalezov/testy -q`). |

## Ako aktualizovať

Po **každom novom nálezi alebo oprave** (v tej istej vetve, v ktorej sa mení kód):

1. **Nový nález:** pridať do `NEW_ITEMS_DALSIE` v `polozky_nove_dalsie.py` (232 až 250; staršie sú v `NEW_ITEMS` v `polozky_nove.py`, od 251 v `polozky_nove_nastenka.py`; kým má súbor miesto pod 500 riadkov, nové nálezy patria do `polozky_nove_nastenka.py`) s ďalším voľným číslom (čísla sa nikdy nemenia ani nepoužívajú znova).
   Nové ID v registri treba zaradiť do `register.py`.
2. **Oprava nálezu:** odstrániť ho z `ORIG_OPEN` (`polozky_povodne.py`) alebo `NEW_ITEMS` a pridať do `DONE_SINCE_K40` v `hotove_k40.py` (od PR #297, 19. 11. 2026; z 13. 11. 2026 do PR #295 sú v `hotove_k20.py`, staršie v `hotove_dalsie.py`)
   (staršie opravy sú v `DONE_SINCE` v `hotove.py`; `n`, `text`, `vetva`, `pr` keď je známe, `zlucene=True` po zlúčení PR). Ak ho spomínala vlna v `stav.PORADIE`, upraviť ju.
   Čiastočne hotový nález ostáva otvorený: jeho text sa upraví na zvyšok a hotová časť sa v ňom uvedie s PR a commitom.
3. **Odpoveď na rozhodnutie:** vyplniť `odpoved` a `datum` v `stav.DECISIONS` (R13 až R40 sú v `rozhodnutia_nastenka.py` a R41 a ďalšie v `rozhodnutia_dalsie.py`). Nález, ktorý sa kvôli
   rozhodnutiu neopravuje, sa odstráni z otvorených a pridá do `CLOSED_SINCE` v `zatvorene_dalsie.py`.
4. Posunúť `stav.STAV` (dátum, stav kódu) a doplniť riadok do `stav.ZMENY`.
5. Z koreňa repozitára spustiť `python docs/zoznam-nalezov/build.py` a pridať do commitu aj `ZOZNAM.md`.

**Poradie prác pre kolegu:** po dokončení nálezu záznam v `fronta.py` odstrániť a nález presunúť do `DONE_SINCE_DALSIE` (kontrola zlyhá, ak záznam
odkazuje na nález, ktorý už nie je otvorený). Polia `kto`, `stav` a `od` sa pri práci kolegu nevyplňujú: v kóde pracuje vždy len jeden
a začiatok aj koniec práce hlási majiteľ.

Kontrola, či `ZOZNAM.md` zodpovedá dátam (nič nezapíše): `python docs/zoznam-nalezov/build.py --check`.

Podrobný denník položiek OW- / TEST- ostáva v `docs/testing/findings-register.md`.

## Postup s kolegom

Dohoda s majiteľom z 5. 11. 2026, upravená 6., 7. a 21. 11. 2026; platí, kým ju majiteľ nezmení.

- **V kóde pracuje vždy len jeden:** agent, kolega alebo Codex, nikdy dvaja naraz. Ďalšia práca sa začne, až keď majiteľ potvrdí, že
  predchádzajúca je úplne hotová. Výnimka R80 (25. 11. 2026): agent a kolega smeli pracovať súčasne, ak sa ich implementačné súbory neprekrývali (len tentoraz: kolo 3c agenta a karta K59 kolegu); majiteľ potvrdil, že ďalej neplatí.
- **Postupne, jedna vec naraz** (majiteľ 21. 11. 2026, výslovne: toto treba rešpektovať): kolegovi ide vždy len jedna karta a ďalšia až po
  zlúčení predchádzajúcej; agent bez pokynu majiteľa nemapuje, nepripravuje ďalšie karty ani rekapituláciu či návrh vzhľadu dopredu a robí
  len to, o čo ho majiteľ práve požiadal.
- **Manuál ručných testov** (majiteľ 21. 11. 2026): v každej karte aj v každom texte pre kolegu je pokyn, aby ručné testy dávky (ak existujú)
  doplnil aj do manuálu `sablony/dymovy_test.md` (nový podmienený krok „Len po dávke …“ alebo úprava existujúceho; samostatný posledný
  commit dávky); iný manuál ručných testov v repozitári nie je.
- **Striedanie 2 : 1** (od 6. 11. 2026): dve dávky kolegu (aspoň tri nálezy, každý vo vlastnom commite v jednej vetve), potom jedna vetva
  agenta, a tak ďalej. Kolega smie robiť aj nálezy PRED NASADENÍM a HNEĎ (predtým len PO NASADENÍ). Majiteľ môže pomer dočasne zmeniť
  (napr. na 1 : 1) a dá to agentovi vedieť. Predtým platilo striedanie 1 : 1; prvá práca kolegu bola skúšobná a mala jediný nález (192).
- **Ako to išlo:** K4 a K5 išli za sebou (výnimka z 6. 11. 2026) a potom prišla vetva agenta 166 (len zoznam). K6 a K7 išli za sebou podľa
  striedania 2 : 1 a po nich bola vetva agenta 167, ktorá je na pokyn majiteľa z 7. 11. 2026 len zoznam: opravy nálezov agentom sa
  odkladajú, kým majiteľ nedá vedieť. K8 (mapovanie nálezov 274, 275 a 276) sa robila na dva razy (PR #237 a #238; druhé kolo sa volalo
  K9) a dávka drobných opráv išla ako K10 (PR #239); po nich bola vetva agenta 168 (len zoznam). K11 (PR #241) a K12 (PR #242) sú
  hotové a po nich bola vetva agenta 169 (len zoznam). K13 (PR #244) a K14 (PR #245) sú hotové a po nich boli vetvy agenta 170 a 171
  (len zoznam). K15 (PR #250), K16 (PR #253, okrem mapovania 319), K17 (PR #254; nález 311 uzavrel majiteľ, R38) a K18 (PR #255, okrem toastu pri 325) sú hotové a po nich sú vetvy agenta 172 a 173 (len zoznam). K19 (PR #257, etapy 1 a 2 nálezu 321), K20 (PR #258, etapa 3a nálezu 321 spolu s kódom opravy 319), K21 (PR #260: 331, 332, 330 a 325), K22 (PR #264: 334 a 335), K23 (PR #266: výzva na push, etapa 3b nálezu 321), K24 (PR #269: 336) a K25 (PR #270: opis hlavného vypínača aj na počítači; tým je nález 321 hotový) sú hotové; opravu pripomienky CodeRabbitu k K21 urobil agent vo vetve K21 so súhlasom majiteľa, lebo kolega už vetvu nemohol upraviť (agent inak do vetvy iného agenta nepíše, `AGENTS.md`); po K21 je vetva agenta 174 (len zoznam, PR #262), jednorazová oprava vyhľadávania vo vetve 175 (výnimka majiteľa, PR #259), vetva 176 (pravidlá pre agentov `AGENTS.md` a `.cursor/rules/svaply.mdc`, R27; PR #263) po K22 vetva 177 (len zoznam, PR #265), po K23 vetva 178 (len zoznam, PR #268) a po K25 vetva 179 (len zoznam, PR #272) a po nej vetva 180 (len zoznam: odpoveď R44, PR #273), vetva 181 (len zoznam: mapovanie 262 a karta K27, PR #274) a vetva 182 (len zoznam: výsledok K26, K27 a PR #276, PR #277), vetva 183 (len zoznam: K28, odpoveď R50 a pravidlo R49 v `AGENTS.md`; PR #279) a vetva 184 (len zoznam, PR #282: PR #280 a PR #281 od Codexa, rozhodnutia R51 až R56 o vzhľade lajkov a komentárov, nálezy 343 a 344 a návrhy vzhľadu v `navrhy/`). K26 (mapovanie delenia `FeedPostComments.tsx`, R23; karta `karty/K26.md`), K27 (PR #275: backend zoznamu lajkujúcich, 262; karta `karty/K27.md`), K28 (PR #278: delenie `FeedPostComments.tsx`, dávka 1 z 5, len testy a dočasný odtlačok HTML; karta `karty/K28.md`), K29 (PR #283: delenie, dávka 2 z 5, kroky 1 až 3; karta `karty/K29.md`; ručný test majiteľa 18. 11. 2026: 14 z 14, dvaja kandidáti 345 a 346) a K30 (PR #286: oprava 339; karta `karty/K30.md`; mapovanie si urobil kolega sám, rozhodnutie majiteľa 18. 11. 2026, len tentoraz; ručný test majiteľa bez chýb) sú hotové, rovnako K36 (mapovanie 345 a 346 bez vetvy; karta `karty/K36.md`, výsledok `karty/K36_vysledok.md`), K37 (PR #289: delenie, dávka 3 z 5, krok 4; karta `karty/K37.md`; ručný test majiteľa bez nových nálezov), K38 (PR #291: delenie, dávka 4 z 5, kroky 5 a 6; karta `karty/K38.md`) a K39 (PR #292: oprava 345 a 350 podľa R57; karta `karty/K39.md`); ručný test majiteľa po K38 a K39 (19. 11. 2026, 16 testov) ukázal, že 346 pretrváva, a priniesol kandidáta 351. K40 (PR #294: oprava 346; karta `karty/K40.md`), K41 (PR #295: oprava 338 a mapovanie 351; karta `karty/K41.md`), K42 (PR #297: posledná dávka delenia `FeedPostComments.tsx`; karta `karty/K42.md`) a K43 (PR #298: opravy 342 a 351; karta `karty/K43.md`) sú hotové (výsledky `karty/K40_vysledok.md` až `karty/K43_vysledok.md`; ručný test majiteľa po K42 a K43 19. 11. 2026 prešiel bez nových nálezov). Vetvy agenta 185 (PR #285), 186 (PR #288), 187 (PR #290), 188 (PR #293), 189 (PR #296), 190 (PR #299), 191 (PR #303) a 192 (len zoznam) vznikli po K29, K30, K37, K39, K41, K43, K45 a K31. K45 (PR #302: testy pre medzery z K42 a mapovanie 344; karta `karty/K45.md`, výsledok `karty/K45_vysledok.md`) je hotová; K31 (PR #304: upgrade Next.js, 341; karta `karty/K31.md`, výsledok `karty/K31_vysledok.md`) je zlúčená (21. 11. 2026, commit `906f7c32`). Okno detailu na počítači (344) je zmapované kolegom a po odpovediach majiteľa na R63 a R68 (23. 11. 2026) malo kartu K57 (`karty/K57.md`, podklady `karty/K57_podklady.md`; kód písal kolega, R67), ktorá je zlúčená (PR #323, 23. 11. 2026). Text príspevku a okno detailu (357 a 364 až 367: jednotné „Viac“ a „Menej“, ponuka, portfólio a repost bez posúvania, okno len s textom v dvoch stĺpcoch) majú po odpovediach majiteľa na R71 až R73 (24. 11. 2026) kartu K58 (`karty/K58.md`, podklady `karty/K58_podklady.md`; kód písal kolega, R67; karta, podklady a obrázky boli vo vetve agenta 202, PR #325), ktorá je zlúčená (PR #326, 24. 11. 2026 o 19:29 UTC, merge `828753ff`); majiteľ ju nasadil a ručne otestoval s jednou výhradou, počtami riadkov „Viac“ (R77, nález 373; opravil ich agent vo vetve 204 podľa odpovedí majiteľa, PR #328, zlúčené 25. 11. 2026 o 06:44 UTC, merge `f0d4e355`), a našiel nálezy 371 a 372. Nález 368 (označení používatelia v okne s fotkou) opraví po zlúčení K58 sám agent na pokyn majiteľa (R74; výnimka z R67). Redizajn komentárov (261, K44: plochý vzhľad podľa R52, pole na komentár a odpoveď na mobile podľa R75, nálezy 369 a 370) má od 24. 11. 2026 schválený vzhľad a podľa R76 ho píše sám agent v samostatnej očíslovanej vetve (výnimka z R67; poistky z R64 ostávajú, PR otvára a zlučuje len majiteľ); podľa R79 (25. 11. 2026) ide v dvoch kolách: kolo 3a (plochý vzhľad podľa R52 a nálezy 343 a 369) je hotové (vetva 205, PR #329, zlúčené 25. 11. 2026 o 08:50 UTC, merge `6c1099d6`; ručný test majiteľa prešiel na 100 %), kolo 3b (pole na komentár a odpoveď na mobile podľa R75 a nález 370) je zlúčené (vetva 206, PR #330, 25. 11. 2026 o 14:28 UTC), no jeho ručný test majiteľa neprešiel na 100 %: v detaile príspevku je všetko v poriadku, v paneli komentárov nad fotkou boli tri chyby (nálezy 375 až 377), ktoré opravilo kolo 3c (agent, vetva 208, PR #333, zlúčené 25. 11. 2026 o 18:56 UTC; ručný test majiteľa prešiel bez nových nálezov, takže redizajn komentárov K44 je hotový); kolega urobil dávku K59 (nálezy 361 a 362; `karty/K59.md`, PR #332, zlúčené 25. 11. 2026 o 16:46 UTC; ručný test majiteľa prešiel okrem zvyšku 362, prekliku na profil pôvodného autora v obrazovke detailu na iPhone, ktorý opravila vetva 210, PR #335, zlúčené 25. 11. 2026 o 20:51 UTC, ručný test prešiel) a potom urobil dávku K60 (mapovanie nálezov 360, 13, 70, 371 a 358 bez zmeny kódu; `karty/K60.md`, vetva 209, PR #334, zlúčené 25. 11. 2026 o 19:36 UTC; výsledok `karty/K60_vysledok.md` je v PR #336, vetva K60; agent ho overil, `karty/K60_overenie_agenta.md`, a zapísal do zoznamu; PR #336 je zlúčený 26. 11. 2026 o 05:45 UTC) a potom urobil dávku K61 (oprava B z mapovania K60: nálezy 371, 91 a 378, len backend, bez migrácie; `karty/K61.md`, podklady `karty/K61_podklady.md`, PR #338, zlúčené 26. 11. 2026 o 08:06 UTC; agent ju overil a ručný test majiteľa prešiel na 100 %); po nej urobil agent opravu A (nálezy 360, 13 a 70: obrazovka detailu príspevku aj na mobile a zrušený starý modul; vetvy 212 a 213, PR #339 a #340, zlúčené 26. 11. 2026 o 10:48 a 12:07 UTC; ručný test majiteľa prešiel bez nálezov) a Codex upravil dva špecy E2E (PR #341, o 13:14 UTC); z ručného testu opravy A vznikol nález 380 a teraz je kolegovi pripravená dávka K62 (oprava nálezu 380: panel upozornení na stránke výsledkov vyhľadávania na počítači spolu so Správami a Štatistikami v ľavom menu tej istej stránky; `karty/K62.md`, podklady `karty/K62_podklady.md`; po nej ide malá oprava 381 (agent) a jeden E2E scenár (Codex), R84); pred tým kolega urobil krok K31 a podľa R65 (a), ktoré majiteľ schválil 21. 11. 2026, sa poriadne delí aj `FeedPostCard.tsx` (K46: delenie `FeedPostCard.tsx` a `FeedPostMobileDetail.tsx`, 333; dvojité mapovanie kolegu aj agenta je hotové a porovnané, `karty/K46_porovnanie.md`; ochrana testami v K48 a K49 je zlúčená (PR #306 a #307; karty `karty/K48.md` a `karty/K49.md`), presuny ide v K50 až K55 a opravy 355 a 356 v K56); potom návrh K32 (preklady, najprv mapovanie) a K34 (frontend zoznamu lajkujúcich, 262, etapa A, najprv mapovanie); úchytku panela nad fotkou (343) urobil podľa R78 agent vo vetve 205 (kolo 3a; PR #329); vzhľad zoznamu lajkujúcich a komentárov schválil majiteľ 17. 11. 2026 (R51 až R56) (poradie je v časti 2 zoznamu; dávky PO-A a PO-B sú staršie návrhy z nálezov PO NASADENÍ a číslo K dostanú, až keď pôjdu kolegovi).
- **Vetvy:** kolega K1, K2, K3…; agent číslované (163, 164…); Codex `e2e/<názov>`; majiteľ si drobné vzhľadové úpravy robí sám vo vetvách `VU1`, `VU2`… (R70). S Codexom pracuje len agent. Vetvu `VU` agent po oznámení majiteľa skontroluje z GitHubu a v kópii mimo repozitára a výsledok zapíše do zoznamu vo vlastnej očíslovanej vetve; do vetvy `VU` nikdy nepíše.
- **Čo dostane kolega:** opis nálezu a návrh najlepšej opravy (nálezy sú v častiach 3 až 5 zoznamu, poradie v časti 2). Nález overuje kolega pri
  práci. Od K15 agent pred zlúčením porovná výsledok kolegu s PR, CI a kódom (pozri „Postup od K15“). Nálezy, ktoré majiteľ určí na zmapovanie kolegovi (274, 275, 276 a od 18. 11. 2026 všetky ďalšie: pri K30 „iba pre tento raz“, potom „nech si ich kolega zmapuje sám“), agent nemapuje (výnimky: pri novom zlyhaní, nález HNEĎ, príčinu namapuje agent, pozri „Keď niečo zlyhá“; redizajn komentárov 261 po schválení vzhľadu mapuje a kód píše agent (R76), rozloženie okna príspevkov na počítači 344 mapuje agent a kód píše kolega podľa jeho presnej karty, R64 a R67; delenie `FeedPostCard.tsx` (K46) mapuje nezávisle aj agent a výsledky sa porovnajú, dvojité mapovanie, R65):
  zapíše ich presne podľa opisu, príčinu nájde kolega a agent overí kľúčové tvrdenia čítaním kódu. Rozdelenie práce je zapísané ako rozhodnutie R64 (rozhodnuté 20. 11. 2026); implementáciu redizajnu komentárov a okna príspevkov na počítači zmenilo R67 (23. 11. 2026): kód píše kolega podľa presnej karty agenta; redizajn komentárov (K44) potom R76 (24. 11. 2026) vrátil agentovi.
- **Redizajn a vzhľadové zmeny (R49, majiteľ 16. 11. 2026, trvalé pravidlo):** redizajn Nástenky, komentárov, zoznamu lajkujúcich a podobné zmeny vzhľadu sa vždy najprv
  prekonzultujú s majiteľom. Agent pripraví návrh s možnosťami a odporúčaním, majiteľ ho schváli a až potom sa píše karta pre kolegu; kolega vzhľad nemení
  bez schváleného vzhľadu v karte (v zozname je to uvedené pri nálezoch ako „Čaká na schválenie vzhľadu“). Od 17. 11. 2026 je pravidlo aj v `AGENTS.md`.
- **Výnimky z pravidla 500 riadkov:** schvaľuje len majiteľ a každá sa zapíše ako rozhodnutie (R24: jeden riadok v `useDashboardState.ts` pre
  nález 271; R26: dva testové súbory z K8 a K9; R31: osem výmen `alert()` v troch súboroch pre nález 302 v K17, 9. 11. 2026, s podmienkou maximálnej opatrnosti). Pravidlo platí ďalej; pre testy ho R27 (13. 11. 2026) uvoľnila: malé zmeny existujúcich testových súborov nad 500 riadkov sú povolené a nové testy idú radšej do nového súboru.
- **Po každej práci kolegu** majiteľ pošle agentovi číslo PR a krátky verdikt (testy po nasadení prešli alebo neprešli, nové nálezy). Výsledok
  dávky agent číta z GitHubu: texty commitov nesú overenie, testy, mutácie a odchýlky od karty, CI a boty sú v PR. Samostatnú stranu podľa
  `sablony/vysledok_davky.md` kolega píše len pri NEJASNÝCH nálezoch (mapovanie), keď v commitoch overenie chýba, alebo keď má kandidátov na
  nové nálezy. Agent zapíše hotové, nové nálezy podľa filtra a rozhodnutia.
- **Zoznam:** agent ho aktualizuje v každej vetve a ak to nezvláda, hlási to. Hotový nález kolegu sa z `fronta.py` presunie do
  `hotove_k40.DONE_SINCE_K40` (od PR #297, 19. 11. 2026; z 13. 11. 2026 do PR #295 sú v `hotove_k20.DONE_SINCE_K20`, staršie v `hotove_dalsie.DONE_SINCE_DALSIE`; vetva `K1`, číslo PR, `zlucene=True` po zlúčení).

## Postup od K15 (skúška)

Skúška, ktorú majiteľ odsúhlasil 8. 11. 2026; platí od dávky K15. Po K15 a K16 sa vyhodnotí (čas majiteľa na dávku, počet nových nálezov na
dávku, chyby zachytené dymovým testom, počet kôl správ; údaje z K15: samostatný výsledok dávky netreba, nové nálezy 0, chyby zachytené dymovým testom 0; údaje z K16: samostatná strana len pri 319, nové číslované nálezy 0 a dve poznámky bez čísla, chyby zachytené dymovým testom 0, ručný test prešiel) a pravidlá buď ostanú, alebo sa upravia. Vyhodnotenie po K16 (10. 11. 2026): majiteľ potvrdil, že postup ostáva; údaje z K17: samostatná strana len pri 311, nové číslované nálezy 0 (slovenské texty v `cs.json` patria do 176, štyri nedosiahnuteľné vetvy limitu kariet sú poznámka); údaje z K18: samostatná strana nebola potrebná, nové číslované nálezy z dávky 0 (325 až 327 vznikli z ručných testov po K17) a dve poznámky bez čísla, chyby zachytené dymovým testom 0, ručný test prešiel; údaje z K19: samostatná strana nebola potrebná, nové číslované nálezy z dávky 0 (328 vznikol z reportu Codexa, nie z K19) a dve poznámky bez čísla, dymový test sa samostatne nespustil (Codex spustil rovno celý beh), ručný test prešiel; údaje z K20: samostatná strana prišla len pri 319 (krok 0 mapovania) a k agentovi sa nedostala, nové číslované nálezy z dávky 0 (330 a 331 vznikli z ručných testov po K20 a 329 pri oprave vyhľadávania) a dve poznámky bez čísla, dymový test sa samostatne nespustil, ručné testy našli dve chyby (330 a 331); údaje z K21: samostatná strana prišla (kandidáti na nové nálezy), nové číslované nálezy z dávky 2 (334 a 335; oba uviedol kolega ako kandidátov a majiteľ ich potvrdil ručnými testami po nasadení) a ďalších šesť poznámok a kandidátov bez čísla (dva ako doplnok k 186 a 176, tri v `poznamky.md` a jedna v 325), CodeRabbit mal jednu pripomienku (Minor), ktorú kolega už nemohol opraviť a opravil ju agent s výslovným povolením majiteľa (`71f9cff4`), dymový test sa samostatne nespustil a ručné testy našli dve chyby (334 a 335); údaje z K22: samostatná strana prišla (jeden kandidát a štyri poznámky; z kandidáta o anglickom „Network Error“ v okne recenzie, ktorý kolega uvádza od K15, vznikol nález 336, ostatné sú poznámky v `poznamky.md`), nové číslované nálezy z dávky 1 (336, nie z ručných testov), CI, CodeRabbit aj Codex review bez pripomienok ku kódu (jediná poznámka CodeRabbitu: názov PR „K22“ je len kód), dymový test spustil Codex (41 prešlo, 0 zlyhalo, 10 preskočených na `main` `52626ab7`) a ručné testy majiteľa prešli bez nových nálezov; údaje z K23: samostatná strana nebola potrebná (výsledok je v textoch commitov), nové číslované nálezy z dávky 0, CI, CodeRabbit aj Codex review bez pripomienok, kolega uviedol jedno pozorovanie bez čísla (na iPhone mimo aplikácie sa ukáže červené varovanie aj karta výzvy), dymový test po K23 ešte nebežal (čaká na okno) a ručné testy majiteľa (vrátane iPhone) prešli bez nového nálezu; údaje z K24: samostatná strana nebola potrebná (výsledok je v textoch commitov), nové číslované nálezy z dávky 0, CI a CodeRabbit bez pripomienok, Codex review mal jednu neplatnú pripomienku P1 (zákaz úprav súboru nad 500 riadkov; výnimka R41), ručné testy prešli bez nového nálezu; údaje z K25: samostatná strana nebola potrebná, nové číslované nálezy z dávky 0, CI, CodeRabbit aj Codex review bez pripomienok, kolega upozornil na päť ďalších používateľov `MasterToggle`, ktorých karta nespomínala (poznámka bez čísla), dymový test po K24 a K25 spustil Codex (41 prešlo, 0 zlyhalo, 10 preskočených na `main` `91f58dbe`) a ručné testy prešli bez nového nálezu; údaje z K26: samostatná strana áno (mapovanie), nové číslované nálezy 1 (338), jedna oprava zastaranej vety v nálezu 257; údaje z K27: samostatná strana nebola potrebná (overenie aj kandidáti sú v texte commitov), nové číslované nálezy 1 (339), CI, CodeRabbit aj Codex review bez pripomienok, ručný test nie je (backend bez rozhrania); údaje z K28: samostatná strana nebola potrebná (overenie aj kandidáti sú v textoch commitov), nové číslované nálezy 2 (341 a 342), CI, CodeRabbit aj Codex review bez pripomienok, ručný test nie je (len testy). Nemení sa: v kóde pracuje len jeden, striedanie
2 : 1, výnimky z pravidla 500 riadkov schvaľuje len majiteľ a čísla nálezov prideľuje len agent.

**Kto čo robí**

| | Robí | Nerobí |
| --- | --- | --- |
| Majiteľ | schvaľuje poradie a výnimky, otvára a zlučuje PR, po nasadení robí dymový test na iPhone, posiela logy a odpovedá na rozhodnutia | neprepisuje dlhé reporty |
| Agent | drží zoznam, triedi nálezy, navrhuje vzhľad (návrhy schvaľuje majiteľ), pripraví kartu dávky (mapovanie nálezov od 18. 11. 2026 robí kolega; výnimky: nález HNEĎ, redizajn komentárov 261 (po schválení vzhľadu ho mapuje a kód píše agent, R76) a okna príspevkov na počítači 344 (po schválení vzhľadu ho mapuje agent a kód píše kolega podľa jeho karty, R64 a R67) a dvojité mapovanie delenia `FeedPostCard.tsx` (K46, R65)), pred zlúčením porovná výsledok kolegu s PR, CI a kódom; po 100 % dohode o vzhľade napíše presné karty redizajnu okna príspevkov na počítači (obrázok, tabuľka hodnôt, čo sa nesmie zmeniť; kód komentárov K44 píše sám, R76) a po každej časti kontroluje výsledok kolegu voči odsúhlasenému vzhľadu v prehliadači (R67, zmena R64) | neopravuje kód (kým majiteľ nepovie; redizajn okna píše kolega, R67; redizajn komentárov a nález 368 píše agent na pokyn majiteľa, R74 a R76), neotvára PR (kým majiteľ nepovolí), nezlučuje, nepíše do vetiev `VU` majiteľa (R70) |
| Kolega | pred opravou overí, že nález platí a že návrh drží; opraví s testami a mutáciami; pri NEJASNÝCH nálezoch najprv mapuje; redizajn robí presne podľa karty a pri nejasnosti sa zastaví a pýta (R67); overenie, mutácie a odchýlky od karty píše do textu commitov (samostatnú stranu len pri NEJASNÝCH nálezoch a kandidátoch na nové nálezy) | nemení súbory nad 500 riadkov, nálezom nedáva čísla |
| Codex | E2E: dymová sada `@smoke` po každom nasadení (zavedená v PR #251), plný beh v oznámenom okne | nemení aplikáciu |

**Jedna dávka**

1. **Karta dávky** (`sablony/karta_davky.md`): jedna strana, 3 až 4 nálezy jedného druhu rizika (vzhľad, backend logika, alebo závislosti, prihlásenie
   a infra; tretí druh vždy samostatne). Pri každom nálezi najlepšia oprava, test, ručná kontrola a značka **JASNÉ** (kolega len rýchlo overí a
   opraví) alebo **NEJASNÉ** (kolega najprv mapuje a vráti zistenie, kód nemení, kým majiteľ nepovie). Značka je aj na začiatku `preco` v `fronta.py`
   a model ju kontroluje. Hotové karty sú v `karty/` (prvá je `karty/K15.md`).
2. **Práca kolegu:** vlastná vetva z čerstvého `main`, commit na nález, testy a mutácie; overenie, mutácie a odchýlky od karty do textu
   commitu (výsledok dávky agent číta z PR). Samostatná strana podľa `sablony/vysledok_davky.md` len pri NEJASNÝCH nálezoch, keď overenie v
   commitoch chýba, alebo keď má kolega kandidátov na nové nálezy.
3. **Kontrola pred zlúčením:** majiteľ pošle agentovi číslo PR, agent porovná commity, CI, boty a kód s kartou (asi 10 minút) a nesúlady napíše
   skôr, než sa PR zlúči. Toto mení pôvodné „agent jeho PR pred zlúčením nekontroluje“.
4. **PR a boty:** CI (`checks` aj `backend-postgres`) musí byť zelené. CodeRabbit sa spúšťa na poslednom commite (limit je jedna kontrola za hodinu),
   Codex review sa spustí pri otvorení PR. Pred R134 agent po každej kontrole CodeRabbitu s pripomienkami v správe majiteľovi uvedie riadok
   „Ďalšia kontrola: netreba / odporúčam / treba“ a dôvod (R81, 25. 11. 2026). **Netreba:** len Minor alebo nit v dokumentácii, komentároch
   alebo texte, bez zmeny správania, CI zelené. **Odporúčam:** oprava v logike kódu alebo testu, stupeň Major alebo oprava vo viacerých
   súboroch (jedna ďalšia kontrola, zlúčiť až po nej). **Treba:** bezpečnosť, dáta, backend a migrácie, zmena rozhrania alebo správania,
   stupeň Critical. Pred R134 spúšťal kontrolu majiteľ komentárom (`@coderabbitai full review`) a odporúčanie bolo radou, rozhodoval
   majiteľ.
   **Postup kôl od R134 (17. 12. 2026):** po nahratí vetvy a otvorení PR majiteľom agent nečaká na pokyn, ale sám spustí chýbajúce kontroly
   komentármi `@coderabbitai review` a `@codex review` (na GitHube sa zobrazia pod menom majiteľa s pätičkou Claude Code, iné komentáre
   agent nepíše). Každý nález overí proti kódu a pravidlám, oprávnený (aj Minor) opraví, nahrá na tú istú vetvu a po každom pushi kolo
   zopakuje, kým Codex aj CodeRabbit nemajú na poslednom commite nález a CI je zelená; potom napíše majiteľovi, že môže zlúčiť a testovať.
   Riadok „Ďalšia kontrola“ sa uvádza v správe po poslednom kole a pri zastavení postupu. Hranice: (1) najviac 5 kôl na PR (kolo je jeden
   beh CodeRabbitu a Codexu na jednom commite, počítané od prvej kontroly PR); po 5. kole agent ďalšie kolo sám nespustí, napíše stav a
   nálezy s verdiktmi a majiteľ rozhodne, či sa pokračuje; (2) agent sa zastaví a napíše majiteľovi pri rozhodnutí, ktoré patrí jemu (vzhľad
   R49, výnimka z 500 riadkov, nález zatvorený bez opravy, zmena schváleného správania aplikácie), pri E2E (oblasť Codexu), pri nálezoch,
   ktoré podľa agenta nie sú platné, a pri červenej CI s nejasnou príčinou; (3) PR otvára a zlučuje, na komentáre odpovedá a vlákna zatvára
   len majiteľ. **Stav pred spustením:** pred každým spustením, aj prvým po otvorení PR, si agent zistí z PR stav pre aktuálny `head`:
   recenzie CodeRabbitu, zhrnutie a potvrdenky Codexu na tomto commite (stav „Running“ aj „Completed“), spúšťacie komentáre po poslednom
   pushi (aj tie spred neho, ak ich integrácia neprevzala a po nich nepribudla recenzia ani potvrdenka tej istej kontroly, alebo ak
   CodeRabbit odpovedal „Review limit reached“ a uvedený čas aj s 2 minútami navyše ešte neuplynul; pozri „Väzba na commit“) a počet kôl
   (počet rôznych commitov, na ktoré PR dostal recenziu CodeRabbitu alebo Codexu, vrátane commitu, na ktorom kontrola práve beží). Codex
   sa totiž po otvorení PR spustí sám, takže druhá požiadavka na ten istý commit je zbytočná. Spustí len chýbajúcu kontrolu, nikdy nie
   takú, ktorá už na tomto commite prebehla alebo beží; ak je stav nejasný, alebo by počet kôl presiahol 5 a majiteľ toto kolo výslovne
   nepovolil, nespustí nič a napíše majiteľovi (povolenie platí len pre jedno kolo, pre ďalšie treba nový pokyn). Ak kontrola beží na
   inom commite než `head` (zhrnutie CodeRabbitu „Review in progress“ alebo kontrola „CodeRabbit“ v stave `in_progress` v kontrolách
   commitu, zhrnutie Codexu „Running“) alebo sa nedá určiť, na ktorom, agent nespustí nič, kým nedobehne, a počet kôl určí až potom
   (inak by ho nezapísaná recenzia podhodnotila). Čakanie je ohraničené: ak taká kontrola beží dlhšie než 60 minút od začiatku (čas
   začiatku uvádza zhrnutie Codexu „Running since“ a kontrola „CodeRabbit“ v kontrolách commitu) alebo sa čas začiatku nedá zistiť,
   agent čakať prestane, nič nespustí a napíše majiteľovi, ktorá kontrola beží (a odkedy, ak to zistil); ďalej rozhoduje majiteľ.
   **Väzba na commit:** spúšťací komentár commit sám neurčuje (integrácia kontroluje `head`, ktorý PR má v čase prevzatia), preto agent
   `head` a stav porovná ešte raz tesne pred jeho pridaním (pri zmene nič nespustí), po pridaní nenahrá na vetvu nič, kým kontrolu
   neprevezme integrácia (CodeRabbit stavom „Review in progress“ v zhrnutí alebo kontrolou „CodeRabbit“ v stave `in_progress` v
   kontrolách commitu, lebo zhrnutie pri prevzatí môže ukázať len „Currently processing new changes in this PR“; Codex reakciou na
   komentár), a po dobehnutí porovná commit, ktorý kontrola skutočne skontrolovala (`commit_id` recenzie CodeRabbitu, riadok „Reviewed
   commit“ v odpovedi Codexu), s overeným. Ak sa líšia, kolo počíta podľa skutočne skontrolovaného commitu, napíše to majiteľovi a
   ďalšie kolo nespustí. Aj čakanie na prevzatie je ohraničené: ak integrácia komentár neprevezme do 60 minút od odoslania (CodeRabbit
   nezobrazí „Review in progress“, nezačne kontrolu „CodeRabbit“ ani nezobrazí „Review limit reached“, Codex nepridá reakciu), agent
   čakať prestane, nič nenahrá a napíše majiteľovi, ktorá kontrola komentár neprevzala; ďalej rozhoduje majiteľ, lebo oneskorená
   požiadavka sa ešte môže prevziať na novšom commite. Komentár spred posledného pushu (napríklad z relácie, ktorá zanikla), ktorý
   integrácia zatiaľ neprevzala (Codex nepridal reakciu ani odpoveď, CodeRabbit nezobrazil „Review in progress“, nezačal kontrolu
   „CodeRabbit“, nepridal recenziu ani „Review limit reached“) a po ktorom nepribudla recenzia ani potvrdenka tej istej kontroly, platí
   ako odoslaná požiadavka aj vtedy, keď je starší než 60 minút: agent tú istú požiadavku nezopakuje, nič nenahrá a čaká najviac do
   uplynutia 60 minút od jej odoslania (ak už uplynuli, nečaká), potom čakať prestane a napíše majiteľovi, ktorá kontrola komentár
   neprevzala a odkedy. „Review limit reached“ od CodeRabbitu je odpoveď integrácie, no kontrola sa nespustí, preto agent po nej nič
   nenahrá, počká čas, ktorý odpoveď uvádza (počítaný od času odpovede), a 2 minúty navyše, potom znova overí stav PR a požiadavku
   odošle znova (platí „Stav pred spustením“ a táto „Väzba na commit“); to isté platí pre odpoveď spred posledného pushu (napríklad po
   zániku relácie), ktorej čas aj s 2 minútami navyše ešte neuplynul: agent ju nájde v stave, nič neodošle ani nenahrá a počká do
   uplynutia uvedeného času a 2 minút navyše. Ak uvedený čas presahuje 60 minút alebo sa odpoveď po opätovnom odoslaní zopakuje, agent
   čakať prestane, nič nenahrá a napíše majiteľovi. Zopakovanie zistí aj nástupca po zániku relácie: pri každej odpovedi „Review limit
   reached“ skontroluje aj predchádzajúcu požiadavku CodeRabbitu a jej odpoveď, aj keď jej čas už uplynul, a ak aj tá skončila odpoveďou
   „Review limit reached“ a medzi nimi nepribudla recenzia CodeRabbitu, ide o zopakovanie. Zostatkové riziko, ktoré text neodstráni,
   lebo `head` volí integrácia a agent ho nezamkne: ak sa `head` zmení (napríklad majiteľ nahrá nový commit) po overení a pred prevzatím
   požiadavky, skontroluje sa nový commit a PR môže mať o jeden skontrolovaný commit viac, než povoľuje limit (o dva, ak agent odoslal
   obe požiadavky naraz, majiteľ zmení vetvu pred prevzatím každej z nich a zastavenie po prvej nezhode už odoslanú druhú požiadavku
   nezruší); následok je ohraničený (najviac jedno kolo navyše na každú odoslanú požiadavku, kód sa tým nemení a agent sa po nich
   zastaví a napíše majiteľovi), preto ho postup prijíma. **Po zániku relácie** nový agent nemá počítadlo kôl ani stav rozpracovaného
   kola (majiteľ napíše „pozri ďalšie nálezy“), preto sa riadi len týmto zisteným stavom. Zastavenie po nezhode commitov (oznámenie
   majiteľovi, že sa skontroloval iný commit, než agent overil) sa neukladá a netreba ho: ďalej sa pokračuje až po pokyne majiteľa a
   pred každým spustením platia „Stav pred spustením“ a „Väzba na commit“. Výnimka, ktorú text neodstráni: postup overený commit nikde
   neukladá (spúšťací komentár ho nenesie), takže ak relácia zanikne po odoslaní komentára a pred porovnaním, nový agent nezhodu nezistí
   a majiteľovi ju neoznámi (nezhodu spôsobí zmena `head`, napríklad nový commit majiteľa, a skontrolovaný commit je vidieť v PR); pod 5
   kolami po pokyne majiteľa pokračuje podľa zisteného stavu. Počet kôl sa z PR obnoví vždy (kolo spotrebované na inom commite sa počíta
   ako každé iné, podľa rôznych skontrolovaných commitov) a obmedzuje, koľko kontrol sa vôbec spustí. Pokyn „pozri ďalšie nálezy“ nie je
   výslovným povolením kola nad 5, takže po ňom nový agent nad 5 kôl nič nespustí a napíše majiteľovi. To isté platí pre kolo, ktoré sa
   našlo rozbehnuté nad 5 (napríklad Codex na commite dobehol a CodeRabbit chýba): chýbajúca kontrola na už započítanom commite nie je
   ďalšie kolo, ale povolenie majiteľa sa z PR nedá zistiť, takže ju agent sám nespustí a napíše majiteľovi, ktorá kontrola chýba;
   majiteľovi stačí odpovedať, že sa má doplniť.
5. **Zlúčenie** len mimo behu Playwrightu. Závislosti, prihlásenie/CSRF a infra sa nasadzujú samostatne, nikdy v jednej dávke s inou zmenou.
6. **Dymový test po nasadení** (`sablony/dymovy_test.md`, majiteľ, asi 5 minút). Výsledok agentovi jedným riadkom: „prešlo“ alebo „neprešlo + krok“.
   Kým neprejde, ďalšia dávka sa nezlučuje.
7. **Zápis:** agent zapíše hotové, nové nálezy podľa filtra a rozhodnutia (vetva len so zoznamom).

**Keď niečo zlyhá (nález HNEĎ):** rad sa zastaví a ďalšia dávka sa nezlučuje. Majiteľ pošle logy v štandardnej podobe (pri push počty z riadku
`message_push_delivery_summary`, bez ID). Najprv sa overuje nastavenie, až potom kód: pri 318 (push na iPhone po K14) ukázal log
`skipped_reason=rollout_5`, teda postupné zapínanie na 5 % v Railway, nie chybu kódu. Agent podľa vstupov namapuje príčinu (výnimka z mapovania kolegom, R64), kolega opraví v samostatnej vetve s jedným nálezom mimo striedania a po
oprave sa zopakuje dymový test. Ak je rozbitý základný tok a oprava nie je do pár hodín, majiteľ vráti predchádzajúce nasadenie v Railway; postup sa
overí vopred, nie v zhone.

**Nové nálezy (filter):** číslo dostane nález, ktorý má (a) dôkaz (reprodukciu, test, meranie alebo `súbor:riadok`) a (b) dopad na používateľa alebo
riziko pre údaje a produkciu. Najviac 5 nových očíslovaných nálezov na dávku; viac len pri HNEĎ. Ostatné (štýl, hypotéza bez dôkazu, pripomienka bota
typu nitpick) ide do `poznamky.md` bez čísla, alebo sa opraví v tej istej vetve. Kolega dáva len kandidátov (bez čísla), číslo prideľuje agent.

**Rozhodnutia:** najviac 3 otvorené naraz; agent ich pýta jednou správou s odporúčaním.

**Týždenne:** plný E2E beh v oznámenom okne bez zlučovania (Codex) a čistenie zoznamu: nálezy, ktoré sa nedajú reprodukovať, sa zatvoria rozhodnutím.
Týždenný audit závislostí beží sám (pondelok).

**Dymová sada v Playwrighte** (5 až 8 špecov, asi 5 minút, proti Railway) je v oblasti Codexa. Codex ju zaviedol v PR #251 (zlúčené 10. 11. 2026): sedem existujúcich špecov (`smoke`, `auth-session`, `messages-peer-profile`, `mobile-settings-navigation`, `dashboard-history-navigation`, `html-cache-control`, `sharing-from-feed`; 51 variantov) so značkou `@smoke` na krátkych scenároch a bez zmeny asercií, tolerancií, timeoutov a retry. Jedno meranie celého procesu: 2 min 36 s, 40 prešlo, 1 padlo a 10 projektových SKIP; nový pád `auth-session` po F5 pri vyčistených cookies vo WebKite mobile (3 opakovania prešli, príčina neurčená). Druhé meranie po K16 (10. 11. 2026): 2 min 44 s, 40 prešlo, 1 padlo (`messages-peer-profile` vo webkit-mobile pri priamom otvorení konverzácie; v celom behu aj v troch opakovaniach prešiel) a 10 projektových SKIP, `auth-session` 9 z 9. Spúšťa sa z priečinka `frontend`: `npm run test:e2e:docker -- --grep '@smoke' --workers=1 --retries=0`, až po nasadení a v okne bez zlučovania. Kým sa neosvedčí (niekoľko behov bez nového pádu), nie je podmienkou zlúčenia dávky. Ôsmy špec s fotkou patrí do 295. Okrem dymu platí ručný dymový test. Odosielanie správ sa do dymu nedáva (zmazaná správa ostáva v databáze ako prázdny záznam) a push sa v Playwrighte otestovať nedá, takže ostávajú na ručnom teste.
