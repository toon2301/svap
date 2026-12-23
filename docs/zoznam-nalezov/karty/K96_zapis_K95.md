# K96 – zápis K95 a návrh ďalšieho kola

## 1. Zápis zlúčenia K95 (PR #379)

`main` je na `0f22216d` (zlúčené 23. 12. 2026 o 05:23 UTC, správa majiteľa: nasadené na Railway, všetkých päť služieb na
`0f22216d`). Nálezy 14, 457, 304 a 461 označené ako zlúčené (`zapis.py zlucene --vetva K95 --pr '#379' --merge 0f22216d`).

## 2. Ručný test kroku 42 (správa majiteľa, 23. 12. 2026)

| Položka | Zariadenie | Výsledok |
| --- | --- | --- |
| OW-17 (panel vyhľadávania, otočenie karty) | počítač | PREŠIEL – otočenie na prvé kliknutie, zatvorenie panela, Escape, označovanie textu aj prepínanie panelov v poriadku |
| Nález 14 (šípka v konverzácii) | iPhone Safari | PREŠIEL – všetky tri cesty (zoznam Správ, profil/160, priamy odkaz) |
| Nález 266 (politika S3 bucketu) | konzola AWS | zatiaľ nevykonaná, ostáva otvorená |

Žiadne nové nálezy z testovania. Zapísané `rucny-test --vetva K95 --nalezy 14 --vysledok prešiel`; OW-17 zatvorené ručne v
registri (nie je číslovaný nález). Nálezy 457 a 304 sa cez `rucny-test` nezapisujú (R130, bez viditeľnej zmeny pre 304;
457 len automaticky overené). Nález 266 ostáva otvorený, čaká na kontrolu majiteľa v AWS – nie je súčasťou tohto návrhu,
lebo ju nemôže urobiť agent.

## 3. Nový nález 463 a rozhodnutie R146

Karta K95 (časť 9) odporučila pri plánovaní K96 povýšiť poznámku o hrubom triedení straty prihlásenia na samostatný nález
a rozhodnutie R145 (3. kolo kontroly PR 379) výslovne žiadalo spojiť ju s oknom pri zápise nového hľadania „ako jednu
spoločnú medzikartovú synchronizáciu“. Zapísané ako **nález 463** (skupina P, balík „Bezpečnosť a produkčná odolnosť“,
stredný dopad, zložitosť L) s otázkou **R146** (podrobnosti v časti 4.5).

## 4. Mapovanie kandidátov na K96 (zrozumiteľné vysvetlenie, bez zmeny aplikačného kódu)

Všetky podrobné analýzy (dôkazy, súbor:riadok, možnosti A/B/C) sú už zapísané v `zaznamy_nove_02.py` a `zaznamy_nove_03.py`
z mapovania počas K95 – tu len zhrnutie pre rozhodnutie, nejde o novú analýzu (R122).

### 4.1 Nález 458 – Späť po zmazaní konverzácie/skupiny/žiadosti (PRED, stredný · M)

Keď zmažeš konverzáciu, opustíš alebo zmažeš skupinu, alebo zmažeš žiadosť o správu, tlačidlo Späť v prehliadači ťa vráti
na adresu práve zmazanej konverzácie namiesto na predchádzajúcu stránku. Je to presne ten istý druh chyby, ktorý opravil
nález 14 – len na štyroch ďalších miestach (`useConversationActionsController.ts:184`, `ConversationDetail.tsx:551`,
`ConversationsList.tsx:354` a `:394`), ktoré nález 14 nepokryl. Čo sa po takom Späť reálne zobrazí, nebolo overené v
prehliadači.

Otázka (R93): (A) len zapísať, rozhodnúť neskôr; (B) opraviť len jedno miesto (`useConversationActionsController.ts`,
súbor pod limitom); (C) opraviť všetky štyri vrátane dvoch výnimiek z limitu 500 riadkov. Odporúčam B – najmenšie riziko,
rieši najčastejší prípad (zmazanie konverzácie z jej ponuky), a C by pridalo dve výnimky z limitu za cenu troch
zriedkavých ciest (skupina, žiadosť, zoznam).

### 4.2 Nález 459 – push upozornenia prežijú odhlásenie aj obnovu hesla (PO, stredný · M)

Keď sa odhlásiš alebo si obnovíš heslo (napríklad po úniku hesla), zariadenie môže ďalej dostávať upozornenia „Nová
správa“ pre ten istý účet, kým odber push sám nezanikne. Doplnková analýza (na žiadosť majiteľa pri K95) potvrdila, že
obsah upozornenia neprezradí nič súkromné – len že „niektorý“ účet na zariadení dostal správu a kedy; to je signál, nie
únik dát. Napriek tomu by odber po odhlásení alebo obnove hesla nemal zostať aktívny.

Otázka (R93): (A) frontend zruší odber pri odhlásení aj backend zmaže všetky odbery pri obnove hesla; (B) len backend
(odbery sa mažú pri `logout_view` aj pri obnove hesla, bez zásahu do frontendu); (C) ponechať a zdokumentovať.
Odporúčam B – jedno miesto pravdy na serveri, funguje aj keď sa odhlásenie z prehliadača nedokončí; treba len rozlíšiť
odber aktuálneho zariadenia od ostatných zariadení toho istého účtu.

### 4.3 Nález 460 – tabuľky prihlasovacích tokenov sa nikdy nečistia (PO, stredný · S)

Databázové tabuľky `OutstandingToken` a `BlacklistedToken` (knižnica `simplejwt`) rastú bez hranice – každé prihlásenie
aj obnovenie tokenu pridá riadok, ktorý po vypršaní nikto nezmaže. Teraz to nikomu nič nespomaľuje, no o pár mesiacov to
zväčší databázu aj zálohy. Oprava je malá a bez vlastného kódu na mazanie: denná úloha Celery podľa vzoru, ktorý už v
projekte existuje (`purge_old_bug_reports_task`), zavolá hotový príkaz `flushexpiredtokens`.

Nejde o A/B/C voľbu, ale o jednu technickú otázku: **beží na Railway plánovač Celery** (aby úloha mala kde bežať), alebo
treba iný spôsob spúšťania? Ak áno, navrhujem pridať úlohu rovno do K96 (R93-Samostatnosť, bez zmeny správania pre
používateľa). Ak nie je jasné, zistím to pri implementácii a prípadne sa opýtam znova.

### 4.4 Nález 462 – rozpísaný registračný formulár ostáva v prehliadači bez limitu (PO, nízky · S)

Keď niekto na zdieľanom počítači začne vypĺňať registráciu (meno, e-mail, firma, web – heslo nikdy) a odíde bez
dokončenia, tieto údaje ostanú uložené v prehliadači navždy; ďalší človek na tom istom počítači ich uvidí predvyplnené,
ak otvorí registráciu znova.

Otázka (R93): (A) koncept dostane časovú značku a po limite (napríklad 24 hodín) sa zahodí; (B) neukladať meno,
priezvisko a e-mail, len nezávislé polia; (C) ponechať a zdokumentovať. Odporúčam A – zachová funkciu (rozpísaný
formulár sa dá dokončiť neskôr) a zároveň obmedzí, ako dlho údaje v prehliadači ostanú.

### 4.5 Nález 463 – medzikartová synchronizácia straty prihlásenia (PRED, stredný · L) – otázka R146

Pri krátkom výpadku (napríklad prechodná chyba servera) si aplikácia môže nesprávne vyložiť, že si stratil prihlásenie,
hoci tvoja relácia je v poriadku: na chvíľu ťa to odhlási naoko (kým sa pri ďalšej akcii znova neoverí) a zmaže históriu
hľadaní. Príčina sú tri miesta, ktoré takú chybu berú príliš doslovne (zdieľaný príznak obnovy v prehliadači, server mení
každú chybu pri overení na „neprihlásený“, a kontrola po neúspešnej obnove berie akékoľvek zlyhanie za definitívnu
stratu) – v Chromiu to bolo vynútene zopakované, mimo testu to pozorované nebolo. K tomu súvisiace, menšie okno: druhá
otvorená karta môže po vymazaní histórie kľúč na chvíľu znova vytvoriť, ak odpoveď na hľadanie z pred stratou prihlásenia
príde neskoro.

Toto je najzložitejší a najrizikovejší kandidát kola (zasahuje `api.ts`, `AuthContext.tsx` aj `useSearchApi.tsx`,
zložitosť L). Otázka R146 (A/B/C, podrobne zapísaná pri náleze): (A) riešiť v K96 s nezávislou kontrolou R136 pred
implementáciou; (B) odložiť na samostatné neskoršie kolo, podobne ako nálezy 454 až 456 pri K94; (C) ponechať natrvalo.
Agent odporúča medzi A a B podľa toho, koľko ďalších PRED NASADENÍM opráv K96 už aj tak má (najmä 458) – rozhodnutie
necháva na majiteľovi.

## 5. Návrh rozsahu K96 (čaká na schválenie majiteľa)

Poradie podľa `POSTUP.md`, časť 7 (skupina PRED pred PO, v rámci skupiny vyšší dopad a nižšia zložitosť skôr) a podľa
rizika/nákladov:

| Poradie | Nález | Skupina | Dopad · zložitosť | Poznámka |
| --- | --- | --- | --- | --- |
| 1 | 458 | PRED | stredný · M | variant B (odporúčanie) – izolovaná zmena, rovnaký vzor ako opravený nález 14 |
| 2 | 460 | PO | stredný · S | najrýchlejšie, bez viditeľnej zmeny, ručný test netreba (R130) |
| 3 | 462 | PO | nízky · S | malé, nezávislé od ostatných |
| 4 | 459 | PO | stredný · M | variant B (odporúčanie) – zasahuje push odbery, väčší dosah testov |
| 5 | 463 | PRED | stredný · L | len ak R146 = A; inak sa presúva mimo K96 (zapísané, odložené) |

Všetkých päť nálezov je vzájomne nezávislých (žiadne spoločné súbory ani poradie opráv), takže spojenie 458, 460, 462 a
459 do jedného kola K96 je bezpečné a efektívne. Nález 463 (ak R146 = A) odporúčam zaradiť do K96 až ako poslednú časť,
po nezávislej kontrole R136 jeho návrhu opravy – je výrazne zložitejší než zvyšné štyri a dotýka sa základného toku
prihlásenia, takže netreba ho miešať s rýchlejšími opravami skôr, než má návrh kontrolu. Nález 266 (kontrola S3 bucketu)
nie je súčasťou K96 – čaká na kontrolu majiteľa v konzole AWS, nie na kód.

## 6. Plán testovania

- **458:** Jest s históriou `jsdom` (dĺžka histórie, Späť nevráti na zmazanú konverzáciu), skúšobné pokazenie (`push`
  namiesto `replace`), kontrola v Chromiu na mobilnej šírke (zmazať konverzáciu, potom Späť). Ručný test: áno (mení, čo
  používateľ vidí pri bežnej akcii), doplní sa do `dymovy_test.md` pri zápise dávky.
- **460:** backend test (úloha zmaže vypršané `OutstandingToken`/`BlacklistedToken`, nevypršané ostanú, obnova platným
  tokenom po behu funguje), skúšobné pokazenie (zmazanie aj nevypršaných). Ručný test: nie (R130, bez viditeľnej zmeny).
- **462:** Jest (starší koncept po limite sa nenačíta a zmaže, čerstvý sa načíta, heslá sa nikdy neukladajú), skúšobné
  pokazenie (vynechaný limit). Ručný test: pravdepodobne nie (R130 – zmena len predlžuje/skracuje životnosť konceptu v
  prehliadači), potvrdí sa pri zápise dávky.
- **459:** backend testy (odber zmizne po odhlásení aj po obnove hesla, odber iného používateľa ostane, odber iného
  zariadenia toho istého účtu ostane pri odhlásení z jedného zariadenia), skúšobné pokazenie (vynechané mazanie). Ručný
  test na skutočnom iPhone (push v nainštalovanej PWA) odporúčam ako voliteľný, nie povinný – signál sa dá overiť aj bez
  neho (backend testy pokrývajú mazanie odberu).
- **463 (ak R146 = A):** pred testami nezávislá kontrola R136 samotného návrhu opravy. Potom Jest (`api.ts`,
  `AuthContext.tsx`, `useSearchApi.tsx`) so simulovaným 503 aj sieťovou chybou pri obnove aj pri `/auth/me/`, skúšobné
  pokazenie, kontrola v Chromiu s dvoma kartami (scenár z K95 aj zápis po vymazaní). Ručný test: pravdepodobne nie (R130
  – ide o zriedkavú chybovú vetvu, nie bežné správanie), potvrdí sa pri zápise dávky.

Dopad na E2E: žiadny známy pre 459, 460 a 462. Pre 458 aj 463 ide o zmenu blízko prihlasovania/histórie – Codex posúdi
pri zápise popisu vetvy pod „Dopad na E2E“, ak sa K96 schváli.

## 7. Čaká na majiteľa

Implementácia nezačala (kód sa nemení, kým nepríde schválenie). Otvorené otázky R93 pred opravou: nález 458 (A/B/C),
nález 459 (A/B/C), nález 460 (beží plánovač Celery na Railway, alebo inak), nález 462 (A/B/C) a R146 pre nález 463
(A/B/C). Nález 266 čaká na kontrolu majiteľa v AWS, mimo rozsahu K96.
