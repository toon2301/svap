# K92 — zápis zlúčenia K91, výsledky kroku 39, posúdenie návrhu a rozsah K92

## 1. Zápis zlúčenia K91 (PR #375)

PR #375 (vetva `K91`) zlúčil majiteľ 20. 12. 2026 o 10:23:31 UTC, merge `72feacd4ea919875d5bba6699ef37a360e418835` (overené cez `gh api repos/toon2301/svap/pulls/375`). Vetva `K91` na origine vznikla ešte z môjho bookkeepingového commitu `69cee78b` (zápis zlúčenia K90), na ktorý nadviazala skutočná implementácia K91 v samostatnej relácii – nejde o konflikt ani o prepísanú históriu (`git merge-base --is-ancestor 69cee78 origin/main` → JE predkom). Obsah K91 aj celý priebeh kontroly PR #375 (20 kôl CodeRabbitu a Codexu) je zapísaný v `karty/K91_zapis_K90.md`, časti 1 až 12.

`zapis.py zlucene --vetva K91 --pr '#375' --merge 72feacd4 --cas '20. 12. 2026 o 10:23 UTC'` označil ako zlúčené nálezy **440, 441, 442, 444 a 239**. Hlavička zoznamu (`zapis.py zmena`) je prepísaná na `main` `72feacd4`.

## 2. Ručný test kroku 39 (správa majiteľa, 20. 12. 2026)

Krok 39 (`sablony/dymovy_test.md`) vyžaduje povinne 440, 441, 442 a 444 (počítač aj iPhone, slovenčina aj angličtina, svetlý aj tmavý režim) a má dve nepovinné kontroly (poradie výsledkov, prepnutie typu účtu); nález 239 sa cezeň ručne netestuje.

| Čo majiteľ nahlásil | Mapovanie na krok 39 | Zápis |
| --- | --- | --- |
| „440 – globálne vyhľadávanie: PREŠLO“ | firma po premenovaní na `/search` (povinné) | `rucny-test` 440 prešiel |
| „441 – vyhľadávanie na Nástenke, PC aj iPhone: PREŠLO“ | firma po premenovaní v Nástenke (povinné) | `rucny-test` 441 prešiel |
| „442 – iniciály avatara, PC aj iPhone: PREŠLO“ | iniciály avatara (povinné) | `rucny-test` 442 prešiel |
| „444 – vyhľadávanie v správach a výber členov skupiny: PREŠLO“ | vyhľadávanie v správach (povinné) | `rucny-test` 444 prešiel |
| „Relevancia výsledkov: PREŠLO“ | bod „Poradie“ (nepovinné) | poznámka, bez čísla nálezu |
| „Vyhľadávanie premenovaného osobného účtu: PREŠLO“ | bod „Osobný účet bez zmeny“ (kontrola, že sa nič nepokazilo pri osobe) | poznámka, bez čísla nálezu |
| „Prepínanie typu účtu: PREŠLO“ | bod „Prepnutie typu účtu“ (nepovinné) | poznámka, bez čísla nálezu |
| „239 – podľa dohody sa manuálne netestoval.“ | zhoduje sa s manuálom („Nález 239 sa cez `rucny-test` nezapisuje“) | len poznámka, `rucny-test` sa nevolá |

Majiteľov súhrn „9/9 PREŠLO“ sedí s počtom jednotlivých kontrol, keď sa 441 a 442 počítajú zvlášť za počítač a iPhone (440×1 + 441×2 + 442×2 + 444×1 + Poradie×1 + Osobný účet×1 + Prepnutie×1 = 9); do zoznamu sa to zapisuje po nálezoch (440, 441, 442, 444), nie po zariadeniach.

Zapísané: `zapis.py rucny-test --vetva K91 --nalezy 440 441 442 444 --vysledok prešiel --datum '20. 12. 2026'` (jedným volaním, lebo všetky štyri dopadli rovnako). Nález 239 nie je v zozname otvorený ani čakajúci na test – `zlucene` ho len uzavrelo ako hotový bez `rucny_test: "caka"` (nemenil nič, čo používateľ vidí).

**Výhrada, ktorú majiteľ uviedol a ktorú zapisujem doslovne:** „Samostatné overenie všetkých jazykových kombinácií nebolo potvrdené.“ Krok 39 vyžaduje povinne aj angličtinu a tmavý režim, no majiteľova správa nehovorí, že každú z nálezov 440/441/442/444 videl zvlášť v SK aj EN a vo svetlom aj tmavom režime – len že test ako celok prešiel. Zapisujem to tak: **prešiel** (podľa správy majiteľa), s touto výhradou v poznámke, nie ako samostatné overenie všetkých kombinácií jazyka a režimu. Ak by niektorá kombinácia zlyhala, ide o nový nález, nie o neplatnosť tohto zápisu.

Žiadne nové nálezy z ručného testu.

## 3. Kontrola po sebe (R103, primerane rozsahu)

Táto časť mení len dáta zoznamu (`stav.py`, `zaznamy_hotove_05.py`) a túto kartu – nemení kód ani testy aplikácie, preto plný rozsah R103 (body 1 až 7) sa netýka tejto časti; platí len bod 7 (označenie, ako je čo overené) a kontrola samotného zápisu.

- **Zdroj merge dát.** `gh api repos/toon2301/svap/pulls/375` (nie odhad): `merged_at`, `merge_commit_sha`, `merged_by`, `state`, `title`.
- **Zápis vs. správa majiteľa.** Každá položka tabuľky v časti 2 je priamy citát alebo doslovný preklad mapovania zo správy majiteľa; mapovanie na krok 39 je overené čítaním aktuálneho `sablony/dymovy_test.md` (krok 39, riadky 315 až 324), nie z pamäti.
- **`--na-sucho`.** `zlucene`, `rucny-test` aj `zmena` som pred ostrým behom spustil nasucho a skontroloval výpis, až potom bez tohto prepínača.
- **Reťazec `kod`.** Nový segment hlavičky som pripravil skriptom, ktorý číta `stav.STAV['kod']` priamo a predsunutý text mu len predradí (bez ručného prepisovania 8002 znakov).
- **Aplikačný kód, testy, E2E.** Nezmenené. Jest, `tsc`, ESLint, backendové testy a CI nebežali, lebo sa nič z toho nezmenilo.

## 4. Build a testy zoznamu

- `python docs/zoznam-nalezov/build.py --check`: prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam).
- `python -m pytest docs/zoznam-nalezov/testy -q`: 770 prešlo, 2 preskočené (testy presunu položky fronty vyžadujú dlhšiu frontu; fronta má 5 položiek a nemenila sa), beh s čistou vyrovnávacou pamäťou bajtkódu.

## 5. Posúdenie návrhu „nezávislá kontrola zložitých/rizikových návrhov pred implementáciou“

Majiteľ 20. 12. 2026 navrhol šesť pravidiel (zhrnuté nižšie) a výslovne požiadal o **kritické**, nie automaticky súhlasné posúdenie. Toto posúdenie nič nezavádza – je to len návrh na schválenie.

**Zhrnutie návrhu:** (1) nezávislá kontrola len pre zložité/rizikové zmeny, nie pre jednoduché a jednoznačné opravy; (2) kontrolór dostane úlohu, technický návrh, relevantný kód, záväzné pravidlá a schválené rozhodnutia majiteľa, ale **nie** históriu diskusie autora návrhu; (3) kontrolór kriticky preverí: skutočnú príčinu, pokrytie všetkých miest a závislostí, porušenie existujúcej funkcionality/bezpečnosti/schváleného správania, neoverené predpoklady, hraničné prípady a potrebné regresné testy, a existenciu jednoduchšieho rovnako bezpečného riešenia; (4) kontrolór nemení kód, len posudzuje návrh; každú pripomienku overí hlavný agent proti skutočnému kódu, nič sa neberie automaticky ako platné; (5) primeraná hĺbka – spravidla najviac jeden kontrolór, druhý len s dôvodom, žiadne automatické opakovanie; (6) zachováva R103/R122/R126, CodeRabbit, testy, manuálne testy aj schvaľovanie majiteľom, bez rozširovania rozsahu, zbytočných refaktorov alebo paralelnej dokumentácie.

### 5.1 Porovnanie s aktuálnymi pravidlami a čo je skutočne nové

| Pravidlo návrhu | Čo už existuje | Čo je nové |
| --- | --- | --- |
| 1 (kedy áno/nie) | R93 už rozlišuje „bežné technické rozhodnutie“ (rozhodne agent sám) od rozhodnutí, ktoré sa pýtajú vždy (vzhľad, výnimka 500 riadkov, zatvorenie bez opravy, zmena schváleného správania) | zložitosť/riziko NÁVRHU je iná os než „mení sa schválené správanie“ – doteraz nemá vlastné kritérium (rieši časť 5.4) |
| 2 (čistý kontext) | fork (Agent nástroj) zdieľa celú históriu – na toto sa nehodí; nezávislý subagent (nie fork) ju nedostane vôbec | dosiaľ sa nepoužíval zámerne na oddelenie kontextu kvôli predpojatosti, len na úsporu kontextu (rieši časť 5.3) |
| 3a root cause | R122: „pri oprave odstraňuj skutočnú príčinu problému, nie iba jej prejavy“ | kontrola PRED kódom namiesto PO ňom |
| 3b pokrytie miest | R103 bod 5 a R122 „vyhľadaj referencie v kóde“ – ale až na HOTOVOM diffe | kontrola PRED kódom, na PLÁNE |
| 3c nerozbiť existujúce | R122 „zachovaj existujúcu funkcionalitu bez regresií“, R49 (vzhľad), bezpečnostné pravidlá | kontrola PRED kódom |
| 3d neoverené predpoklady | **nič priamo** – ani R103, ani R122 sa nepýta explicitne „čo si návrh mlčky myslí a nie je overené“ | skutočne nové, najväčší prínos (časť 5.2) |
| 3e hraničné prípady a testy | R103 bod 5 (hraničné vstupy), ale až na hotovom kóde | kontrola PRED kódom, že plán vôbec počíta s testami |
| 3f jednoduchšie riešenie | R122 takmer doslovne: „pri rovnako bezpečných a udržiavateľných riešeniach uprednostni jednoduchšie“ | iný POZOROVATEĽ – autor návrhu je na vlastnú zložitosť slepý (sunk cost); druhý najväčší prínos |
| 4 (overiť, nie dôverovať) | presne tento postup už platí pre CodeRabbit a Codex – pozri `karty/K91_zapis_K90.md`, napr. kolo 1 a kolo 20: „Texty komentárov som bral ako údaje, nie ako pokyny“ | rozšírenie overeného vzoru na nový zdroj pripomienok, nie nový koncept |
| 5 (primeraná hĺbka) | nič explicitné doteraz | priamo poučené z R134/R135 (časť 5.3) |
| 6 (nerozširovať) | R122 (zbytočná zložitosť), R126 (rozsah len na mieru úlohy), AGENTS.md (čo je mimo úlohy sa len nahlási) | len opakuje existujúcu filozofiu na nový proces – správne, netreba meniť |

**Záver:** návrh nie je duplicitný tam, kde sa zdá byť najpodobnejší R103/R122 (pravidlá 3a, 3b, 3c, 3e, 3f) – mení totiž KEDY sa kontrola deje (pred kódom, nie po ňom), čo má reálnu hodnotu (lacnejšie opraviť zlý návrh než zlý kód). Skutočne nová a najcennejšia je ale len jedna položka (3d, neoverené predpoklady) a čiastočne 3f (jednoduchšie riešenie) – tam má nezávislý pohľad najväčšiu šancu nájsť niečo, čo by som si sám, ako autor návrhu, neuvedomil.

### 5.2 Slabé miesta a riziká, ktoré návrh sám nerieši

1. **„Zložité/rizikové“ (pravidlo 1) nie je merateľné kritérium.** Bez čísla alebo tabuľky sa časom rozhodovanie o tom, čo sa kontroluje, rozpadne na vec nálady. Riešenie v časti 5.4.
2. **Pravidlo 2 nehovorí, KTO píše zadanie kontrolórovi.** Aj s technicky čistým kontextom môžem ako autor návrhu napísať zadanie presvedčivo („toto je správne riešenie, potvrď“) namiesto neutrálne a predpojatosť sa prenesie cez formuláciu, nie cez históriu. Riešenie v časti 5.3.
3. **Pravidlo 4 nehovorí, ČÍM sa zaistí, že kontrolór nemení kód.** Bez nástrojového obmedzenia je to len sľub v zadaní. Riešenie v časti 5.3.
4. **Pravidlo 5 nemá presne to, čo R134 zraziło.** „Žiadne automatické opakovanie“ je správny smer, no nehovorí, čo sa stane, keď kontrolór niečo nájde, ja to opravím a návrh sa tým zmení – práve TOTO v R134 spôsobilo, že 18 z posledných 19 kôl sa netýkalo aplikácie, ale vlastného textu postupu (karty `K91_zapis_K90.md`, časť 12). Riešenie v časti 5.4.
5. **Codex v návrhu („Claude aj Codex“) nemá dnes kanál na túto úlohu.** Rozpísané v časti 5.3.
6. Žiaden rozpor s existujúcimi pravidlami som nenašiel – len miesta, kde návrh potrebuje konkretizáciu, nie zmenu smeru.

### 5.3 Technická realizovateľnosť oddeleného kontextu

**Claude (ja):** áno, reálne. Nástroj `Agent` s iným `subagent_type` než `"fork"` spustí celkom nový beh bez pamäti tejto konverzácie – dostane len to, čo mu dám do zadania. Tri konkrétne odporúčania:
- **Zadanie = text z návrhu, nie z diskusie.** Keď pri náleze podľa R93 aj tak píšem „v čom je problém, možnosti, odporúčanie“ (napr. časť 6.3 karty K91), presne TENTO text (opísaný neutrálne, možnosti vrátane tej, ktorú sám odporúčam, ale bez „however I think...") je správny vstup pre kontrolóra – nie nová, presviedčacia verzia. Toto rieši aj slabé miesto č. 2: kontrolór nedostane môj tón, len opísaný stav.
- **Nástrojové obmedzenie namiesto sľubu.** Typ `Plan` (zoznam agentov v tejto relácii) nemá k dispozícii `Edit`, `Write` ani `NotebookEdit` – kontrolór teda fyzicky nemôže zmeniť kód, nielen že je o to požiadaný. Odporúčam ho ako predvolený typ pre túto úlohu namiesto `general-purpose`.
- **Nikdy `subagent_type: "fork"`** pre túto úlohu – fork zdieľa presne tú históriu, ktorú má pravidlo 2 vylúčiť.
- Pre mimoriadne rizikovú úlohu (väčšia než bežné „zložité/rizikové“) je k dispozícii aj silnejšia izolácia (`isolation: "worktree"` alebo celkom nová cloudová relácia cez `create_session`), s vlastným priestorom na disku, nielen oddeleným kontextom – navrhujem ju len ako voliteľný, drahší stupeň, nie predvolené správanie.

**Codex:** nie, nie dnes. Podľa `AGENTS.md` Codex pracuje výlučne v oblasti `frontend/e2e/**` a na kontrole už OTVORENÉHO PR (`@codex review` na existujúcom diffe) – nemá kanál na posúdenie návrhu PRED implementáciou a jeho oblasť je E2E, nie všeobecná kontrola kódu alebo návrhov. Dať mu túto úlohu by znamenalo meniť rozdelenie oblastí v `AGENTS.md`, čo návrh nežiada. **Záver:** „nezávislý kontrolór“ v praxi dnes znamená druhú, čistú inštanciu Claude, nie Codex – pokiaľ majiteľ výslovne nechce inak.

### 5.4 Vlastné zlepšenia, zjednodušenia a kritériá kedy áno/nie

**A. Konkrétne kritérium namiesto „zložité/rizikové“ (odpovedá na explicitnú žiadosť o jednoznačné kritériá).** Namiesto novej škály opakovane použiť existujúcu zložitosť/dopad z `POSTUP.md` časti 5 (S/M/L, nízky/stredný/vysoký), ktorú má už každý nález:

- **Vykonaj nezávislú kontrolu**, keď návrh pre daný nález je **zložitosť L**, ALEBO **dopad vysoký**, ALEBO zasahuje bezpečnosť/dáta/migráciu, ALEBO existuje skutočná vidlica (dve naozaj odlišné možnosti s rôznym rizikom – rovnaký prípad ako „možnosť A/B“ pri R93).
- **Nevykonávaj ju**, keď je zložitosť S alebo stredná M so stredným/nízkym dopadom A návrh len opakuje už zavedený a overený vzor (napr. nález, ktorý použije pomocníka vytvoreného v predošlej dávke).
- **Hraničný prípad** (napr. M + vysoký dopad): rozhodne agent sám a stručne to uvedie v popise vetvy – rovnako ako iné „bežné technické rozhodnutia“ podľa R93; pýta sa majiteľa, len keď si naozaj nie je istý.
- Táto hranica sama sedí na príklade z tohto posúdenia: nález 272 (nízky · S, opakuje hotový pomocník `getProfileDisplayName`) kontrolu nepotrebuje; nález 448 možnosť B (zápis do produkčných dát, záloha, suchý beh) by ju potreboval, keby bola niekedy schválená.

**B. Ktoré z 3a–3f naozaj využiť.** Zadanie kontrolórovi nech výslovne zdôrazní 3d (neoverené predpoklady) a 3f (jednoduchšie riešenie) ako hlavné – pri 3a, 3b, 3c a 3e ide skôr o potvrdenie toho, čo má návrh aj tak už v sebe overiť (časť 5.1); kontrolór ich prejde, ale netreba od nich čakať najväčší objav.

**C. Poučenie z R134/R135 pre pravidlo 5 (najdôležitejšia zmena, ktorú navrhujem).** R134 ukázalo presne to riziko, ktoré pravidlo 5 chce predísť, len v inom mechanizme: pri 20 kolách kontroly PR #375 sa po 1. kole už nenašla žiadna chyba aplikácie, no 18 z posledných 19 kôl sa týkalo textu SAMOTNÉHO POSTUPU kontroly, lebo každá oprava textu vytvorila nový okrajový prípad, ktorý nástroje ešte nevideli (karta K91, časť 12). Druhý nástroj (Codex) nenašiel nič ani raz z 20 pokusov – priamy dôkaz, že druhý kontrolór „len pre istotu“ môže mať nulový prínos pri reálnych nákladoch. Preto spresňujem pravidlo 5 takto: **kontrola sa robí raz na daný (pevný) návrh.** Keď kontrolór niečo nájde a ja to opravím presne v rozsahu jeho nálezu, nejde automaticky o nové kolo. Ďalšie kolo má zmysel, len keď sa návrh zmenil mimo toho, čo už kontrolór videl (nová neznáma zložitosť), a aj vtedy sa agent najprv spýta sám seba, či nová zmena znova spĺňa kritérium z bodu A – nie „opakuj, kým nie je čisté“.

**D. Náklady na kredity a čas.** Nezávislý subagent „štartuje za studena“ – nezdieľa moju medzipamäť kontextu, takže ho treba zásobiť úlohou, návrhom, kódom aj pravidlami odznova; to niečo stojí AJ KEĎ nič nenájde. Presne preto má zmysel kritérium z bodu A (nie každý nález, len tie, kde je šanca na skutočný nález vyššia než táto réžia) a spresnenie z bodu C (jedno kolo, nie opakovanie). Čas: jedno kolo navyše pred implementáciou (minúty), nie dni ako pri R134 (tam šlo o opakované kolá CodeRabbitu s hodinovým limitom).

**E. Umiestnenie v dokumentácii (bez novej paralelnej dokumentácie).** Krátke pravidlo s kritériom (bod A) patrí do `AGENTS.md` vedľa R93, lebo tam sa dnes rieši „kedy sa agent pýta/zastaví“. Mechanický postup (ako napísať zadanie kontrolórovi, aký typ agenta použiť, čo robiť s jeho pripomienkami) patrí do `.cursor/rules/svaply.mdc` vedľa R122 a R126 – tie už dnes obsahujú podobné, podrobnejšie postupy. Nový samostatný súbor nenavrhujem (presne to pravidlo 6 zakazuje). Číslo (ak sa schváli): **R136** (ďalšie voľné podľa `zapis.py stav`).

**F. Vzťah k „vzájomná kontrola len na žiadosť majiteľa“.** Toto existujúce pravidlo (`POSTUP.md`, časť 1, bod 5) rieši inú vec – kontrolu UŽ HOTOVEJ práce JEDNÉHO agenta DRUHÝM, len na žiadosť majiteľa. Nový návrh je kontrola NÁVRHU PRED kódom, spravidla druhou inštanciou TOHO ISTÉHO agenta (časť 5.3), nie krížová kontrola medzi Claude a Codexom. Nejde teda o rozpor, len odporúčam, aby aj táto nová kontrola bežala podľa kritéria z bodu A automaticky (keď kritérium sedí), nie až na vyžiadanie pri každom náleze – inak by to pridalo ďalšiu otázku na každý zložitý nález namiesto toho, aby šetrila čas, v rozpore s R93 aj s pokynom „pracuj efektívne“.

### 5.5 Skúšobné použitie pred trvalým zavedením

Súhlasím so skúškou na jednej vhodnej úlohe, presne podľa poučenia z R134/R135 (skúška na jednej reálnej úlohe, majiteľ vyhodnotí, rozhodnutie sa zapíše a zachová aj pri zrušení). Podmienka: úloha musí podľa kritéria v bode A skutočne KVALIFIKOVAŤ (zložitosť L alebo dopad vysoký, alebo bezpečnosť/dáta, alebo skutočná vidlica možností) – inak by skúška nič nepreukázala. **Žiaden z nálezov navrhovaných do K92 (časť 6) túto podmienku nespĺňa** (najvyšší dopad medzi nimi je 447 so stredným dopadom a zložitosťou S) – vhodnú úlohu na skúšku preto navrhujem hľadať až v ďalšej dávke alebo pri náleze 448 možnosť B (keby ju majiteľ niekedy schválil: zápis do produkčných dát, prepínanie typu účtu, viacero miest). Vynucovať skúšku na jednoduchom náleze len preto, aby skúška už prebehla, by bolo proti zmyslu kritéria z bodu A.

### 5.6 Moje odporúčanie

Návrh ako celok dáva zmysel a neprotirečí žiadnemu existujúcemu pravidlu – odporúčam ho schváliť **s piatimi spresneniami**: konkrétne kritérium kedy áno/nie (bod A), dôraz na body 3d a 3f pri zadaní (bod B), „raz na pevný návrh“ namiesto otvoreného opakovania (bod C, priamo poučené z R134), Codex dnes nie je reálnym kontrolórom (časť 5.3) a umiestnenie R136 v `AGENTS.md` + `.cursor/rules/svaply.mdc` bez nového súboru (bod E). Bez bodu C by podľa R134 hrozilo presne to isté nezbiehanie, aké sa práve skončilo.

## 6. Návrh rozsahu K92 (len návrh – kód sa nemení, kým nepríde schválenie)

Nasleduje posúdenie nálezu 272 (podľa pokynu) a ostatných otvorených nálezov z rodiny K91 (440 až 449), ktoré by mohli ísť spolu s ním. Nič z tohto sa ešte neimplementuje.

### 6.1 Nález 272 (odložený, zahrnúť podľa pokynu majiteľa)

Meno recenzenta v okne „Pridať recenziu“ (`RequestsDesktop.tsx:74–78`, `RequestsMobile.tsx:92–96`) berie len osobné meno, inak e-mail – nečíta `company_name` ani `username`, takže firemný účet bez osobného mena ukáže v okne e-mail namiesto názvu firmy. Rovnaká rodina chýb ako 440/441/442 (zastaraný/chýbajúci zdroj zobrazovaného mena), len na ďalšom mieste. Oprava je navrhnutá ako jedna funkcia (nadstavba nad `getProfileDisplayName`, ktorý už K91 vytvorila a otestovala v `lib/profileDisplayName.ts`) a jedno volanie v každom z oboch súborov – nízke riziko, žiadny nový vzor.

**Prekážka:** oba súbory už dnes presahujú 500 riadkov (`RequestsDesktop.tsx` 646, `RequestsMobile.tsx` 706) – podľa `AGENTS.md`/`svaply.mdc` sa také súbory nemenia bez výnimky majiteľa. Keďže ide o pridanie jedného importu a nahradenie pár riadkov existujúcej logiky volaním (riadky nepribudnú, skôr ubudnú), navrhujem rovnaký druh výnimky ako pri R24 (jeden riadok v `useDashboardState.ts` pre nález 271) – **možnosť A**. Možnosť B (najprv rozdeliť jeden alebo oba súbory na moduly) by bola bezpečnejšia dlhodobo, ale výrazne väčší zásah za cenu opravy jedného nízkorizikového nálezu. Možnosť C (nechať 272 čakať ďalej) je k dispozícii, ak majiteľ radšej počká na samostatnú dávku delenia týchto súborov.

### 6.2 Priamo súvisiace nálezy z K91 (odporúčam zahrnúť)

| Nález | Dopad · zlož. | Čo rieši | Prečo sa hodí do K92 |
| --- | --- | --- | --- |
| **447** | stredný · S | vyhľadávanie v správach (výber členov skupiny aj zoznam konverzácií) nepozná typ účtu – premenovaná firma sa nájde aj pod starým názvom | priame pokračovanie opravy 440/441/444 (K91): použiť ten istý predikát (`user_name_term_q`), len čítanie, žiadny zásah do dát; už zmapované pri K91 |
| **449** | nízky · S | relevancia v Nástenke je pri mene osoby, meste a okrese citlivá na diakritiku, zatiaľ čo filter nie je (firma sa opravila pri kontrole PR #375) | mení len poradie výsledkov na tých istých riadkoch `search.py`, ktoré K91 už upravila; žiadna zmena vzhľadu ani dát |

Oba sú **JASNÉ – ZMAPOVANÉ** už z K91 (mapovanie sa pred samotnou opravou v K92 ešte raz overí čítaním kódu podľa `POSTUP.md` časti 3, ako obvykle).

### 6.3 Čisté mazanie, pripravené na jednoduché áno/nie (nízke riziko, bez voľby návrhu)

| Nález | Čo by sa zmazalo | Poznámka |
| --- | --- | --- |
| **445** | 2 celkom nepoužité súbory (`BioInput.tsx`, `ProfessionInput.tsx`) + 3 súbory, ktoré už používa len jeden test (ten sa primerane skráti) + 3 neplatné/osirelé výnimky v `jest.config.js` | žiadna zmena aplikácie, len mŕtvy kód po 239 |
| **446** | adresár `components/` (6 súborov), `app/globals.css`, prázdne súbory `cd`/`git`/`main`/`out)` v koreni repozitára (možnosť A z textu nálezu) | `git rm`, žiadna zmena aplikácie ani testov; zvyšok koreňa (archívy, staré správy) nechať (možnosť B by bola samostatná väčšia úloha) |

Oba vyžadujú len explicitný súhlas s mazaním sledovaných súborov (rovnaká podmienka ako pri 239) – nejde o voľbu medzi riešeniami, len o potvrdenie.

### 6.4 Nález vyžadujúci rozhodnutie o texte e-mailu

**448** (zápisová strana zastaraného `first_name` firmy) má tri dôsledky; len jeden z nich je primerane malý na K92: **možnosť A** – e-mail o obnove hesla oslovuje firmu podľa `user.first_name` (starý názov) namiesto `get_canonical_display_name` (aktuálny) – malá zmena, ale mení OBSAH e-mailu, preto podľa zvyku (vzhľad/obsah smerom k používateľovi) žiadam potvrdenie, nie že si to rozhodnem sám. Zvyšné dôsledky (vyhľadávanie v správach rieši 447; príkaz `normalize_profile_names` len hlási konflikt) nie sú súčasťou tejto otázky. **Možnosť B** (zosúladiť `first_name` s `company_name` priamo pri zápise + jednorazový príkaz na existujúce dáta) zostáva mimo K92 – zasahuje produkčné dáta a nemá nový dôvod na náhlenie (odporúčanie z vlastného textu nálezu 448).

### 6.5 Vylúčené z K92 (iný dôvod, patria inam)

- **443** (zjednotenie 6 rôznych pravidiel iniciál v ~23 súboroch): vzhľadová/behaviorálna zmena, podľa R49 potrebuje najprv schválenie majiteľa predtým, než sa čo i len pripraví návrh možností; aj tak väčší zásah (jeden súbor nad 500 riadkov, `OfferReviewsMobile.tsx`). Samostatná dávka, nie K92.
- **391** (únik existencie účtu cez opätovné odoslanie verifikácie): už je vo FRONTE a čaká na rozhodnutie majiteľa (nesúvisí s rodinou 440–449, iná oblasť – prihlasovanie/registrácia). Nepridávam do K92, nech ide normálnou cestou fronty, keď naň príde rad.
- **434** (testy nekontroluje TypeScript): nesúvisí s touto témou, navyše NEJASNÉ – najprv treba zmerať rozsah chýb samostatným krokom, než sa dá čokoľvek navrhnúť. Mimo K92.

### 6.6 Zhrnutie navrhovaného rozsahu

**Jadro K92:** 272, 447, 449 (tri opravy v kóde, rovnaká rodina, nízke až stredné riziko) + 445, 446 (dve čisté mazania). Voliteľne 448-A (e-mail), ak ho majiteľ schváli pri tejto otázke. **Mimo K92:** 443, 391, 434 a 448-B (dôvody vyššie). Podľa časti 5.5 **žiadny z nich nekvalifikuje na skúšku nezávislej kontroly** (najvyšší dopad je 447 so stredným dopadom a zložitosťou S) – skúšobnú úlohu treba hľadať v ďalšej dávke.

### 6.7 Čo potrebujem od vás pred implementáciou K92 (R93)

1. **Nález 272 a pravidlo 500 riadkov:** možnosť A (jednoriadková výnimka v oboch súboroch, ako R24), B (najprv rozdeliť súbor/y) alebo C (272 počká ďalej). Odporúčam **A**.
2. **Nález 448, možnosť A:** zahrnúť do K92 opravu oslovenia v e-maile o obnove hesla (firma podľa aktuálneho, nie starého názvu)? Odporúčam **áno**.
3. **Potvrdenie rozsahu:** súhlasíte s jadrom 272 + 447 + 449 + 445 + 446 (+ prípadne 448-A) ako dávka K92, so zvyškom podľa časti 6.5 mimo nej?

Kým nepríde odpoveď, K92 sa neimplementuje (pokyn majiteľa z tejto správy).

## 7. Zápis rozhodnutí R136/R137 a implementácia R136 (commit `072e34af`)

Majiteľ v jednej správe schválil R136 (nezávislá kontrola zložitých/rizikových návrhov, s doplnením „samotná existencia možností A/B nie je sama osebe dôvodom na kontrolu“) aj celý rozsah K92 (R137: 272, 447, 449, 445, 446, 448-A) a dal pokyn implementovať R136 a hneď pokračovať K92 bez ďalšieho kola schvaľovania, pokiaľ mapovanie neodhalí neočakávané riziko. Zapísané: oddiel „Nezávislá kontrola technických návrhov (R136, skúšobne)“ do `AGENTS.md` aj do `.cursor/rules/svaply.mdc` (mechanika: čistý subagent typu `Plan`, nikdy `fork`; neutrálne zadanie v duchu R93; dôraz na neoverené predpoklady a jednoduchšiu alternatívu; každá pripomienka sa overuje čítaním kódu; jedna kontrola na pevný návrh). Overené: `build.py --check` prešiel, `pytest docs/zoznam-nalezov/testy` prešiel (len čítanie kódu – zápis pravidla nemení aplikačný kód ani testy).

## 8. Implementácia K92 (272, 447, 449, 445, 446, 448)

Žiadny z nálezov pri mapovaní neodhalil neočakávané riziko ani potrebu ďalšej výnimky nad rámec R137 (výnimka 500 riadkov pri 272 bola už schválená vopred); jediná otázka navyše (448-A, pozri nižšie) bola v medziach pôvodného schválenia. Každý nález má vlastný commit.

### 8.1 Nález 272 – meno recenzenta v okne „Pridať recenziu“ (commit `d6ec9f6a`)

`RequestsDesktop.tsx` aj `RequestsMobile.tsx`: `reviewerName` teraz `getProfileDisplayName(user)` (existujúci pomocník z K91) namiesto vlastného `[first_name, last_name].join(' ') || user.email`. Výnimka nad 500 riadkov podľa R137 (bez zvýšenia počtu riadkov): `RequestsDesktop.tsx` 646 → 609, `RequestsMobile.tsx` 706 → 668 (oba súbory sa **zmenšili**). Nový test `Requests.reviewerName.test.tsx` (8 prípadov: firma s/bez názvu, osoba s/bez mena, Desktop aj Mobile). Overené: **test so zapojením ako v produkcii** (modul `AddReviewModal` sa mockuje a zachytáva `reviewerName` presne tak, ako ho komponent vypočíta a odovzdá), Jest 8/8 a následne celý modul requests 281/281, `tsc` aj ESLint čisté. Chromium nepoužitý (dôvod v časti 8.7, bod 3).

### 8.2 Nález 447 – vyhľadávanie v správach podľa typu účtu (commit `6c3534aa`)

`search_word_groups.py`: `company_with_name_q()` a `user_name_term_q()` zovšeobecnené o voliteľné názvy polí (predvolené pôvodné názvy, spätne kompatibilné – overené, že žiadne existujúce volanie nepoužíva kľúčové slová s inými menami). `group_candidates.py` (`_candidate_queryset_for_search`) teraz volá `user_name_term_q(term)` namiesto nepodmieneného OR cez `first_name`/`last_name`/`company_name`; `conversation_search.py` (`apply_conversation_list_search`) volá to isté s prefixom `other_user_*`, cez **už existujúcu** anotáciu `other_user_type` (`view_helpers_conversations.py:301`) – netreba novú anotáciu, hoci text nálezu „doplniť“ naznačoval opak. Rozšírený `backend/tests/test_messaging_search_username.py` o 4 testy (premenovaná firma sa nenájde podľa starého mena – výber členov aj zoznam konverzácií; osoba s pozostatkom `company_name` sa podľa neho nenájde – oba miesta). Overené: **len čítanie kódu** pre NULL-prípad skupinovej konverzácie bez „druhého“ účastníka (všetky `other_user_*` polia sú NULL naraz z tej istej subquery, takže sa správanie oproti pôvodnému kódu nemení – SQL trojhodnotová logika neprináša regresiu), **test so zapojením ako v produkcii** pre zvyšok (`pytest tests/test_messaging_search_username.py` 11/11, širší beh `-k messag` 239 prešlo/4 preskočené, `accounts/ -k search` 258/258), ruff čistý, black čistý na vlastných riadkoch (pôvodná nezhoda v `group_candidates.py` predexistujúca, overené `git stash`, nenahlásená zvlášť lebo ide o formátovanie bez funkčného dopadu – pozri poznámku nižšie).

### 8.3 Nález 449 – relevancia v Nástenke bez ohľadu na diakritiku (commit `912b251c`)

`search.py`: `relevance` (Case/When) teraz pre `first_name`/`last_name` používa `accent_insensitive_contains_q` a pre `location`/`district` `Q(...__iregex=location_pattern)` s `location_pattern = _build_accent_insensitive_pattern(_sanitize_search_term(raw_query))` – **presne tá istá** dvojica funkcií a ten istý tvar predikátu, aký skutočný filter používa v `search_word_groups.py:112-117` (overené čítaním oboch miest vedľa seba). Pridané 2 testy do `test_user_search_company_name.py` (osoba s diakritikou nájdená bez diakritiky má plnú relevanciu; mesto s diakritikou rovnako). Overené: **test so zapojením ako v produkcii** (`pytest accounts/test/test_user_search_company_name.py` 21/21, `-k "search or nastenka or dashboard"` 347/347), ruff čistý, black: 2 z 3 nových riadkov potrebovali preformátovanie (opravené), ostatné predexistujúce nezhody v súbore nechané (overené `git stash`). `search_global.py` ostáva mimo rozsahu presne podľa vlastného textu nálezu („Nepreskúmané“).

### 8.4 Nálezy 445 a 446 – mazanie nepoužívaného kódu (commity `f9656462`, `d74a2405`)

445: zmazané `BioInput.tsx`, `ProfessionInput.tsx` (nulová väzba) a `FullNameInput.tsx`/`LocationInput.tsx`/`WebsiteInput.tsx` (väzba len z jedného testu, ktorý sa primerane skrátil); 2 osirelé preklady (`profile.enterFullName`, `profile.enterLocation`) zmazané zo všetkých 6 jazykov – **každý kandidátny kľúč overený jednotlivo** (`enterName`/`enterProfession` ostali, lebo ich používajú živé komponenty); 3 neplatné výnimky v `jest.config.js`. 446: zmazaných 11 ciest v koreni (`components/`, `app/globals.css`, `cd`, `git`, `main`, `out)`) – overené `git ls-files` a hľadaním odkazov vo všetkých buildovacích/nasadzovacích súboroch (nič neodkazuje). Overené: **len čítanie kódu** (grep na celý `frontend/src`/`frontend/e2e`, dôkaz nulovej väzby), `check:used-translation-keys`/`check:missing-translations`/`check:translation-quality` čisté na všetkých 6 jazykoch, plný `npx jest` 872 sád/15 319 testov/0 zlyhaní, `tsc` čistý, ESLint čistý (1 predexistujúca chyba `jest.config.js:1:18`, nesúvisí s touto zmenou, overené `git stash`). Bez dopadu na správanie – ručne sa netestuje (krok 40).

### 8.5 Nález 448 – oslovenie v e-maile o obnove hesla (rozhodnutie R138, commity `6b5976fc`, `a8a8392a`)

**Otázka R93 pred opravou:** oprava firmy (čítať `company_name` namiesto zastaraného `first_name`) je jednoznačná, ale zdieľaný pomocník `get_canonical_display_name` by pri osobe zároveň zmenil doterajší text z „Ahoj {first_name},“ na „Ahoj {first_name} {last_name},“, keď je priezvisko vyplnené – nad rámec pôvodnej otázky (ktorá sa pýtala len na firmu/e-mail vo všeobecnosti). Majiteľovi predložené 3 možnosti (A – jeden pomocník pre oba typy účtu, zmení aj osobu; B – firma vlastnou vetvou, osoba bez zmeny; C – osoba zostáva pri `first_name`, len s `username` ako novou záchrannou sieťou namiesto „používateľ“). **Rozhodnutie R138:** A (zapísané do zoznamu pred opravou).

Implementácia: `password_reset_email.py` (r. 117-126) – `greeting_name = get_canonical_display_name(user_type=..., first_name=..., last_name=..., company_name=...) or "používateľ"`. **Úmyselne nepoužité:** parameter `username` pomocníka sa neposiela – inak by aj účet úplne bez mena dostal namiesto „používateľ“ vlastný `username` (pomocník naň interne padá), čo R138 ani pôvodná otázka neriešili; zachované presne pôvodné správanie pre tento okrajový prípad. Doplnený komentár priamo v kóde (commit `a8a8392a`, nájdené pri vlastnej kontrole diffu – bez neho by budúca úprava mohla `username` „vylepšujúco“ doplniť a nevedomky zmeniť schválené správanie). Bezpečnostná logika (opätovné overenie `is_active`, generovanie tokenu až pri odoslaní, `html.escape` mena) nezmenená – overené čítaním celej funkcie pred aj po zmene. Rozšírený `test_password_reset_email_meno.py` o 4 testy (osoba s priezviskom dostane celé meno; firma so zastaraným `first_name` dostane aktuálny `company_name`; firma bez `company_name` nespolieha na zvyškový `first_name`; firma úplne bez mena = „používateľ“ rovnako ako osoba). Overené: **test so zapojením ako v produkcii** (12/12 v module, `-k "password_reset or reset_email"` 33/33), ruff/black/mypy čisté. Varianta B z vlastného textu nálezu 448 (zosúladenie `first_name` s `company_name` priamo v databáze) zostáva mimo rozsahu, presne podľa odporúčania nálezu samého.

### 8.6 Nový nález 450 (nájdený pri sebakontrole R103, bod 5 – rovnaký vzor inde)

Pri hľadaní rovnakého vzoru ako 272 (`grep "join(' ')"` v `frontend/src`) sa našiel analogický výpočet v `OfferReviewsView.tsx` (682 riadkov; `reviewerName`/`formatDashboardName`, r. 102-122 a 375-391) – iné miesto okna „Pridať recenziu“ (nad ponukou, nie nad žiadosťou), rovnaký druh pádu na e-mail, keď chýba osobné meno. **Len nahlásené, nie opravené** – mimo schváleného rozsahu K92 (R137 menuje len 272, nie tento súbor), podľa AGENTS.md („čo je mimo zadanej úlohy, len nahlás“). Zapísané ako nález 450 (skupina A, nízky · S, balík „Profil a identita“) s presným návrhom opravy (rovnaký pomocník `getProfileDisplayName`) pre budúcu dávku. Pattern-search aj pre 447 (`first_name__icontains`/`last_name__icontains`/`company_name__icontains` mimo testov v celom `backend/`) a pre 448 (`.first_name` v `accounts/services`/`accounts/management`) nenašiel žiadne ďalšie neopravené miesto – len už zdokumentovaný dôsledok (`normalize_profile_names.py`, súčasť vlastného textu nálezu 448, zámerne mimo rozsahu) a 3 vývojárske `seed_test_*.py` skripty s konzolovým výpisom bez dopadu na používateľa.

### 8.7 Kontrola po sebe (R103, 7 bodov, za celú implementáciu K92)

1. **Cesta používateľa pred kódom.** Pri každom z 272/447/449/448 overené čítaním skutočných volajúcich miest (komponent/view/task), nie len podľa názvu súboru – podrobnosti v častiach 8.1-8.5. Pri 445/446 overená **ne**dosiahnuteľnosť (dôkaz: `grep` na celé slovo v `frontend/src` aj `frontend/e2e`, nulový výsledok).
2. **Testy so skutočným jazykom.** Netýka sa: 272 zobrazuje meno (nie preložený text), 448 je nepreložený slovenský e-mail bez `t(...)`. Pri 445 (zmazané preklady) je zodpovedajúcou formou tejto kontroly beh `check:used-translation-keys`/`check:missing-translations`/`check:translation-quality` na všetkých 6 jazykoch (čisté) – `LanguageProvider` sa netýka, lebo nič nové sa nerenderuje.
3. **Vlastná kontrola v Chromiu.** Nepoužitá v tomto kole: v tomto kontajneri nie je živý backend s reálnymi účtami/výmenami, takže by Chromium overil len existujúci, nezmenený layout (272 mení obsah textu, nie DOM/CSS). Živé/vizuálne overenie je zámerne presunuté na manuál majiteľa (krok 40, `sablony/dymovy_test.md`), presne ako pri obdobných backendových opravách 440-444 v K91.
4. **Manuál prejdi sám.** Krok 40 postavený na overenom nastavení kroku 39 (účet B, premenovanie) a na presných reťazcoch z kódu/nálezov („Žiadosti“, „Pridať recenziu“, „Zabudli ste heslo?“ – všetky overené grepom v `messages/sk.json` alebo v texte nálezu 272). Nebol vykonaný naživo mnou (rovnaký dôvod ako bod 3) – krok je pripravený na prvé reálne vykonanie majiteľom.
5. **Hraničné vstupy a rovnaký vzor inde.** Hraničné prípady pri každom náleze v testoch (časti 8.1-8.5: bez mena, so zastaraným menom, s pozostatkom cudzieho poľa). Rovnaký vzor inde: **nájdené a len nahlásené** (450, časť 8.6) pre 272; **nenájdené** pre 447 aj 448 (časť 8.6).
6. **Vlastný diff ako cudzí.** Celý diff každého commitu prečítaný znova pred odovzdaním (272, 447 vrátane NULL-prípadu v SQL trojhodnotovej logike, 449 vrátane overenia zhody s `search_word_groups.py:112-117`, 448). Pri 448 to viedlo k dopísaniu komentára (commit `a8a8392a`) k zámernému vynechaniu `username`.
7. **Označenie overenia.** Pri každom tvrdení vyššie uvedený spôsob (test so zapojením ako v produkcii / len čítanie kódu / prehliadač nepoužitý a prečo); „hotové“ sa nepoužíva bez tohto označenia.

### 8.8 Build, testy a zápis do zoznamu

- `python docs/zoznam-nalezov/build.py --check`: prešiel po každom zápise (R136/R137/R138, 6× `hotove`, 1× `novy`).
- `pytest docs/zoznam-nalezov/testy -q`: 760 prešlo, 2 preskočené (nezmenené – fronta s 5 položkami).
- Backend – celá sada: `pytest` (venv `/root/.venvs/svap-backend`, Python 3.11): **3351 prešlo, 24 preskočené, 0 zlyhaní.**
- Frontend – `tsc --noEmit`: čistý (beh v tomto kole, po 446 aj 448 – tie frontend nemenia). `npx jest`: 872 sád/15 319 testov/0 zlyhaní (beh po 445, pred 448 – 448 frontend nemení, takže číslo platí aj teraz). ESLint na zmenených súboroch: čistý (1 predexistujúca chyba mimo tejto dávky, časť 8.4).
- Zápis: `rozhodnutie` R136 (časť 7), R137 (majiteľova správa), R138 (časť 8.5); `hotove` pre 272, 447, 449, 445, 446, 448 (272/447/449/448 s `rucny_test: "caka"` – krok 40; 445/446 bez ručného testu); `novy` pre 450. Krok 40 pridaný do `sablony/dymovy_test.md`.
- Vetva `K92`: 11 commitov nad `main` (`3b8dede8` … `a8a8392a`), nahraná na `origin/K92`. PR otvorí majiteľ.
