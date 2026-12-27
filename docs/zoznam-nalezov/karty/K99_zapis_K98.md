# K99 – uzavretie K98 a návrh dávky (mapovanie, kód aplikácie sa nemení)

Vetva `K99` z `main` `dfbf86cc` (27. 12. 2026). Implementácia začne až po schválení majiteľom.

## 1. Uzavretie K98

- K98 je zlúčené (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`) a podľa správy majiteľa nasadené na Railway.
- CI na `main` po zlúčení prešla (`checks` aj `backend-postgres`).
- Ručný test kroku 45: **6/6 prešlo**, bez nových nálezov. Zapísané zvlášť pre č. 485 a 463 (č. 31, 486 a 487 ručný test
  nepotrebovali). Dávka K98 je uzavretá.
- V poradí vĺn boli tri zastarané vety o K98 a náleze 349; opravené.

## 2. Stav zoznamu (27. 12. 2026)

- 492 nálezov: hotové 274, otvorené **HNEĎ 0, PRED NASADENÍM 37, PO NASADENÍ 146**.
- Fronta má 5 položiek a všetky čakajú na majiteľa: 358, 379, 176, 262 a 391.
- Ručný test čaká pri 424, 425, 427 (K84) a 319 (K20).
- Rozhodnutia bez odpovede: R1, R3, R4, R5, R6, R7, R10, R11, R12, R140.
- Nový nález z mapovania: **492** (spojenie WebSocket prežije obnovu hesla).

## 3. Odporúčaný rozsah K99

| Č. | Čo vidí používateľ | Dôkaz | Zmena |
| --- | --- | --- | --- |
| 492 | Po obnove hesla dostáva cudzie, už pripojené zariadenie ďalej udalosti účtu | reprodukované testom | server |
| 456 | Spojenie, ktoré sa otvára presne pri deaktivácii účtu, ostane bez časového limitu | čítanie kódu | server |
| 454 (časť) | Deaktivovaný účet so starým záznamom v cache otvorí spojenie bez časového limitu | dôsledok reprodukovaný, samotný súbeh nie | server |
| 458 | Po zmazaní konverzácie, skupiny alebo žiadosti vráti Späť na zmazanú konverzáciu | volania overené v kóde | frontend |

492, 456 a 454 majú jednu príčinu a jedno miesto opravy. 458 je malá nezávislá oprava v samostatnom commite.

## 4. WebSocket po zmene stavu účtu (492, 456, 454)

**Príčina.** Účet sa overí len pri otvorení spojenia (`swaply/ws_auth.py`, `accounts/consumers.py`) a potom už nikdy.
Odpojenie sa posiela iba pri deaktivácii, jednorazovo, takže práve sa pripájajúce spojenie ho môže minúť. Prístupový token
nenesie odtlačok hesla (má ho len obnovovací, č. 469), takže server po obnove hesla starý token neodlíši.

**Skúška (27. 12. 2026, Channels, SQLite, dočasný test po behu zmazaný).** Po úspešnej obnove hesla pôvodné spojenie udalosť
dostalo a so starým prístupovým tokenom sa otvorilo nové. Deaktivovaný účet so starým záznamom „aktívny“ v cache sa pripojil.

**Dopad.** Bežného používateľa sa netýka. Týka sa účtu, ktorý bol deaktivovaný alebo zmazaný, a účtu, ktorému si majiteľ
obnovil heslo preto, že sa k nemu dostal niekto cudzí. Udalosti nesú titulky a texty upozornení a pri novej správe jej
odosielateľa a čas; text správy vtedy, keď ju niekto v konverzácii pripne.

### Varianty

- **A (odporúčam), len server, bez migrácie a bez zmeny relácií:**
  1. Pri pripojení sa spojenie najprv pridá do skupiny účtu a potom sa jedným dopytom mimo cache overí, že účet je aktívny a
     odtlačok hesla z tokenu sedí; inak sa zavrie kódom 4401. Poradie zatvára medzeru z č. 456: deaktiváciu pred kontrolou
     uvidí kontrola, po nej už správa o odpojení spojenie nájde.
  2. Prístupový token dostane odtlačok hesla. **Mení sa tým jedno tvrdenie testu z K97**
     (`test_login_stamps_refresh_token_only` dnes overuje, že ho nemá). Je to zámerná zmena správania, nie zmäkčenie testu.
  3. Po obnove hesla sa otvorené spojenia zavrú (`force_disconnect_user`, ako pri deaktivácii).
- **B:** A a navyše zavrieť spojenie, keď vyprší token, ktorým vzniklo. Pokryje aj ukradnutý token po obyčajnom odhlásení,
  ale frontend pri zavretí obnovuje prihlásenie, takže otvorená karta by si reláciu predlžovala donekonečna. Neodporúčam.
- **C:** identita relácie v prístupovom tokene a priebežná kontrola na serveri. Pokryje aj odhlásenie, je najväčšia; pred
  spustením ju netreba.

### Čo A nerieši

- Cez HTTP platí starý prístupový token po obnove hesla alebo deaktivácii ešte najviac 15 minút (známe, prijaté).
- Kto má kópiu tokenu z relácie, ktorá sa len odhlásila (bez obnovy hesla), si otvorené spojenie udrží, kým sa nepretrhne.
- Zmena hesla mimo aplikácie (Django admin) odmietne nové spojenia, otvorené nezavrie.
- Prístupový token bez odtlačku sa prijme: vydaný pred nasadením a pri relácii spred K97 ešte raz pri prvej obnove
  (knižnica ho vydá skôr, než odtlačok doplní). Po obnove hesla platí taký token najviac 15 minút, ako doteraz.

### Ostatné z tejto rodiny

- **455** (`UserQuerySet.update()` s vypnutím aj zapnutím účtu v jednej transakcii): dnes ho nikto takto nevolá. Navrhujem
  presunúť do PO NASADENÍ.
- **454 po oprave:** ostane len okno cez HTTP do vypršania tokenu, rovnaké ako po obnove hesla. Navrhujem 454 potom zatvoriť
  s touto poznámkou.

### Rozsah, riziká a testy

- Súbory: `consumers.py` (55 riadkov), `ws_auth.py` (83), `authentication.py` (484, riadok sa uberá),
  `password_reset.py` (252), nový testový súbor. Žiadna výnimka z limitu 500 riadkov.
- Riziko: chyba v kontrole pri pripojení by všetkým vypla živé upozornenia a počítadlá (HTTP by fungovalo ďalej, klient by
  skúšal znova). Ak databáza pri pripojení neodpovie, spojenie sa odmietne a klient to skúsi znova. Vrátenie je obyčajný revert.
- Testy: cez Channels platný token a starý token bez odtlačku sa prijmú; deaktivovaný so starou cache sa odmietne; po obnove
  hesla sa otvorené spojenie zavrie a starý token neotvorí nové; odpojenie poslané počas pripájania spojenie zavrie. Skúšobné
  pokazenie každej kontroly, celý backend na SQLite aj PostgreSQL 16, Chromium s dvoma kontextmi.
- Ručný krok 46: na počítači prihlásený A, v anonymnom okne obnova hesla A, z účtu B správa pre A; v prvom okne nesmie
  naskočiť živé upozornenie, po prihlásení novým heslom upozornenia fungujú.
- Dopad na E2E: žiadny známy.

## 5. Späť po zmazaní konverzácie (458)

- **Príčina.** Štyri cesty po zmazaní idú na zoznam správ novým záznamom v histórii: `ConversationsList.tsx` r. 354 a 394,
  `ConversationDetail.tsx` r. 551, `useConversationActionsController.ts` r. 184. Ostatné volania majú režim uvedený.
- **Oprava.** V `messagesRouting.ts` (78 riadkov) pri odchode z otvorenej konverzácie na zoznam predvolene nahradiť záznam
  (`replace`). Veľké súbory sa nemenia. Ostane jeden „prázdny“ krok Späť, rovnako ako inde.
- **Testy.** Jest na históriu a existujúce testy správ, Chromium na počítači aj v mobilnom zobrazení, ručne na iPhone
  (zmazať konverzáciu a ísť Späť). Dopad na E2E: žiadny známy (špecy som len čítal).

## 6. Čo do K99 nedávam

| Č. | Prečo nie teraz |
| --- | --- |
| 489 (upozornenia vždy po slovensky) | **Kandidát na K100.** Iná príčina, mení service worker aj server a treba iPhone. Spôsob (A/B/C v náleze) sa rozhodne pred ním; odporúčam A. |
| 358, 379, 176, 262, 391 | čakajú na majiteľa (fronta) |
| 186, OW-14, 185, 81, 74, 347 | čakajú na rozhodnutia R7, R5, R11, R3, R4, R140; 74 a 261 sú navyše veľké |
| 92, 207, 283 až 289, 294, RET-01 až 03 | treba overenie na iPhone |
| 180, 245 | treba logy z Railway |
| 189, 209, 223, 225, 295, TEST-… | E2E, oblasť Codexu |

Bez kódu môžete popri tom vybaviť: ručné testy 424, 425, 427 a 319, overenie 358 a 266, dopyty k 379 a 347.

## 7. Rozhodnutia pred implementáciou

1. **Rozsah:** 492, 456, 454 a 458 (odporúčam); alebo len WebSocket; alebo spolu aj 489.
2. **WebSocket:** variant A (odporúčam), B alebo C.
3. **S variantom A:** 455 presunúť do PO NASADENÍ a 454 po oprave zatvoriť s poznámkou o okne cez HTTP.

Po schválení: nezávislá kontrola návrhu podľa R136 (bezpečnosť), potom commity po nálezoch, kontrola po sebe (R103) a push do
`K99`. PR otvára a kontroly spúšťa majiteľ.
