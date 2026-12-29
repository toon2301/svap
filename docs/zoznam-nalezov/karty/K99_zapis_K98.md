# K99 – uzavretie K98, návrh a implementácia (nálezy 492, 456, 493 a 458)

Vetva `K99` z `main` `dfbf86cc` (27. 12. 2026). Majiteľ návrh schválil (R163); výsledok implementácie je v časti 11.
Časti 1 až 9 opisujú stav pred implementáciou.

## 1. Uzavretie K98

- K98 je zlúčené (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`) a podľa správy majiteľa nasadené na Railway.
- CI na `main` po zlúčení prešla (`checks` aj `backend-postgres`).
- Ručný test kroku 45: **6/6 prešlo**, bez nových nálezov. Zapísané zvlášť pre č. 485 a 463 (č. 31, 486 a 487 ručný test
  nepotrebovali). Dávka K98 je uzavretá.
- V poradí vĺn boli tri zastarané vety o K98 a náleze 349; opravené.

## 2. Stav zoznamu (27. 12. 2026, po overení)

- 495 nálezov: otvorené **HNEĎ 0, PRED NASADENÍM 37, PO NASADENÍ 149**; hotové 271 a ďalšie 3 čakajú na ručný test.
- Fronta má 5 položiek a všetky čakajú na majiteľa: 358, 379, 176, 262 a 391.
- Ručný test čaká pri 424, 425, 427 (K84) a 319 (K20).
- Rozhodnutia bez odpovede: R1, R3 až R7, R10 až R12, R140 a nové R163.
- Nové v tejto dávke: **492 a 493** (PRED), **494 a 495** (PO). Nález 455 je presunutý do PO NASADENÍ (R162).

## 3. Rozsah K99

| Č. | Čo vidí používateľ | Dôkaz | Zmena |
| --- | --- | --- | --- |
| 492 | Po obnove hesla dostáva cudzie zariadenie ďalej udalosti účtu | reprodukované | server |
| 493 (čaká na súhlas) | To isté po deaktivácii účtu v administrácii | reprodukované | server, rovnaký kód |
| 456 | Spojenie, ktoré sa otvára presne pri deaktivácii, ostane živé | súbeh z čítania kódu; stratené odpojenie reprodukované | server |
| 454 (časť WebSocket) | Deaktivovaný účet so starým záznamom v cache otvorí spojenie | následok reprodukovaný, samotný súbeh nie | server |
| 458 | Po zmazaní konverzácie vráti Späť na zmazanú konverzáciu | volania overené v kóde | frontend |

Prvé štyri majú jednu príčinu (spojenie sa overí len raz pri otvorení, z cache a bez kontroly hesla) a jedno miesto opravy.
458 je malá nezávislá oprava v samostatnom commite.

## 4. Tri otázky majiteľa

Skúška 27. 12. 2026: lokálny daphne 4.2.3, Redis, Chromium a syntetické účty, raz s dnešným kódom a raz s prototypom
navrhnutej kontroly (jednorazové skripty, v repozitári nie sú). Životnosť tokenu bola pri skúške vypršania skrátená.

### 4.1 Môže starší token bez odtlačku hesla po obnove hesla otvoriť spojenie funkčné aj po 15 minútach?

- **Dnes: áno.** Po obnove hesla (HTTP 200) starý token otvoril nové spojenie a to prijalo udalosť aj po vypršaní tokenu.
  Ďalšie nové spojenie po vypršaní už server odmietol.
- **Pôvodný variant A: tiež áno.** Overoval len pri pripojení. Veta o 15 minútach v pôvodnom návrhu pre otvorené spojenie neplatila.
- **Finálny návrh (R163, bod 1 A): nie.** Spojenie bez odtlačku sa vôbec neprijme. Pri možnosti B sa otvorí a dostáva
  udalosti len do vypršania tokenu.
- Koho sa to týka: tokeny vydané pred nasadením (15 minút) a prvá obnova relácií spred K97, pri ktorej knižnica vydá
  prístupový token skôr, než sa doplní odtlačok. Také relácie zaniknú do 3. 1. 2027.

### 4.2 Čo ak zlyhá vynútené odpojenie po obnove hesla alebo deaktivácii?

- **Dnes:** `force_disconnect_user` zapíše iba varovanie a neopakuje. Po obnove hesla a pri `save()` v administrácii sa
  nevolá vôbec. Reprodukované: spojenie ostalo otvorené a udalosti dostávalo ďalej.
- **Finálny návrh:** bezpečnosť od odpojenia nezávisí. Ďalšia udalosť sa neodošle a spojenie sa zavrie (4401). Nečinné
  spojenie môže ostať visieť najviac 24 hodín, ale nič nedostane. Pri chybe databázy sa nič neodošle a spojenie sa zavrie
  (4503); klient sa o chvíľu pripojí znova.

### 4.3 Je správne zatvoriť celý nález 454?

**Nie.** Opraví sa len časť cez WebSocket. Cez HTTP ostáva: po deaktivácii so zastaranou cache prijme server prístupový
token na **všetkých** prihlásených koncových bodoch vrátane zápisov, najviac 15 minút (obnova tokenu aj prihlásenie
čítajú databázu; reprodukované: `/api/auth/me/` 200, obnova 401). Prihlásenie cez Google deaktivovanému účtu tokeny vydá,
server ich však odmieta (nález 494). Návrh: po oprave nález nechať otvorený, text zúžiť na zvyšok cez HTTP, uviesť hotovú
časť a preradiť do PO NASADENÍ (nízky). Nové číslo netreba. **Majiteľ rozhodol inak v bode preradenia: nález ostáva
PRED NASADENÍM** (časť 10).

## 5. Finálny návrh pre WebSocket (server, bez migrácie)

1. **Jedna kontrola** v `swaply/ws_auth.py`: účet je aktívny (priamo z databázy, bez cache) a odtlačok hesla v tokene sedí
   s aktuálnym heslom. Chybu databázy zachytí sama a zapíše len jej typ.
2. **Pri pripojení** ju middleware použije namiesto `get_user`. Ostáva jeden dopyt. `get_user` pri prístupových tokenoch
   blacklist nekontroluje, takže sa žiadna kontrola nestratí. Neúspech znamená odmietnutie pred prijatím.
3. **Pred každým doručením** (`consumers.notify`): neúspech → neodoslať a zavrieť 4401; chyba databázy → neodoslať a zavrieť
   4503; po zatvorení sa ďalšie udalosti ignorujú. Kód 1011 server nepovolí.
4. **Prístupový token dostane odtlačok hesla** (`PASSWORD_CLAIM` von z `no_copy_claims`; identita a začiatok relácie ostávajú
   len v obnovovacom tokene). Zámerne sa tým mení jedno tvrdenie testu z K97
   (`test_login_stamps_refresh_token_only`) a docstringy, ktoré to opisujú. Nie je to zmäkčenie testu.
5. **Po obnove hesla sa vynútené odpojenie nepridáva** (bolo vo variante A): kontrola pred doručením ho nahrádza. Pri
   deaktivácii ostáva doterajšie.
6. Frontend sa nemení.

Súbory: `ws_auth.py` (83 riadkov), `consumers.py` (55), `authentication.py` (484, riadok ubudne), nový testový súbor.
Žiadna výnimka z limitu 500 riadkov.

### Riziká a zvyšky

- Po nasadení (možnosť 1 A) nebudú živé udalosti do najbližšej obnovy prihlásenia: najviac 15 minút, pri reláciách spred
  K97 najviac 30 minút. Nikoho to neodhlási. Počítadlá a otvorená konverzácia sa medzitým obnovujú dopytovaním po 10 s,
  zoznam konverzácií po 30 s.
- Chyba v kontrole by živé udalosti vypla všetkým; dopytovanie by ostalo. Vrátenie je obyčajný revert (starý kód údaj
  navyše v tokene ignoruje).
- Ak by sa nasadil WebSocket a webová služba nie, tokeny by odtlačok nemali a živé udalosti by stáli do nasadenia webu.
- Jeden dopyt na každé doručenie; databázové volania WebSocketu idú v procese jedným vláknom. Pri dnešnej prevádzke v
  poriadku, preveriť pri záťažovom teste N14.
- Starý prístupový token platí po obnove hesla cez HTTP ešte najviac 15 minút (známe, nemení sa).
- Po obyčajnom odhlásení (bez zmeny hesla) ostane spojenie s tokenom z tej relácie otvorené: nález 495, mimo K99.

## 6. Nezávislá kontrola (R136)

Čistý kontrolór bez histórie diskusie, jedno kolo, len čítanie: 95 volaní nástrojov, asi 16 minút a 366 tisíc tokenov.
Verdikt „implementovať s úpravami“, žiadna vysoká pripomienka. Pre vyhodnotenie skúšky R136: prínosom bola jedna vecná
chyba návrhu (kód 1011) a dve zjednodušenia (jeden dopyt pri pripojení, prísnejší variant).

| Pripomienka kontrolóra | Overenie | Rozhodnutie |
| --- | --- | --- |
| (stredná) zatvorenie kódom 1011 daphne neprejde | autobahn povolí len 1000 a 3000 až 4999; 4503 vyskúšané | prijaté |
| pri pripojení nepridávať druhú kontrolu popri `get_user` | `get_user` blacklist prístupových tokenov preskakuje | prijaté |
| kontrolu pri pripojení nechať v middleware, nie v konzumentovi | test z K94 nastavuje len `scope["user"]` | prijaté |
| po 4401 a neúspešnej obnove sa klient nepripojí znova | potvrdené v kóde klienta | pri možnosti 1 A sa bežného používateľa netýka; neriešiť |
| záťaž je vyššia než jeden dopyt | `CONN_HEALTH_CHECKS`, jedno vlákno | uvedené v rizikách |
| token bez odtlačku rovno odmietať | vyskúšané prototypom | prijaté ako odporúčanie (R163, 1 A) |
| nález 493 pokryje rovnaký kód | reprodukované | navrhnuté zaradiť (R163, bod 2) |
| zvyšok odhlásenej relácie zapísať | čítanie kódu | nový nález 495 |
| test, že ASGI aplikácia má WebSocket (pri chybe importu beží potichu len HTTP) | `swaply/asgi.py` | pridané do testov |

Skúška prísnejšieho variantu po kontrole: platný token prijíma; token bez odtlačku a zastaraná cache sa neprijmú; po zmene
hesla, stratenom odpojení a deaktivácii cez `save()` sa spojenie zavrie 4401 a udalosť nepríde; pri chybe databázy 4503;
v logu servera bez výnimiek. Prvý beh bol neplatný pre zlý povolený origin, odhalil ho kontrolný prípad.

## 7. Späť po zmazaní konverzácie (458)

- **Príčina.** Štyri cesty po zmazaní idú na zoznam správ novým záznamom v histórii: `ConversationsList.tsx` r. 354 a 394,
  `ConversationDetail.tsx` r. 551, `useConversationActionsController.ts` r. 184. Ostatné volania majú režim uvedený.
- **Oprava.** V `messagesRouting.ts` (78 riadkov) pri odchode z otvorenej konverzácie na zoznam predvolene nahradiť záznam
  (`replace`). Veľké súbory sa nemenia. Ostane jeden „prázdny“ krok Späť, rovnako ako inde.

## 8. Testy a ručný krok 46

- **Backend** (nový súbor, popisy po slovensky): pri pripojení odmietnuť token bez odtlačku, starý odtlačok, neaktívny účet
  so starou cache a chybu databázy; platný prijať a doručiť; po pripojení zmena hesla, `save()` s deaktiváciou, stratené
  odpojenie a chyba databázy; všetky cesty vydania tokenu dajú odtlačok; ASGI aplikácia má WebSocket. Testy s databázou a
  konzumentom ako `transaction=True`. Skúšobné pokazenie každej podmienky, celý backend na SQLite aj PostgreSQL 16, ruff a black.
- **Prehliadač:** Chromium so skutočným daphne a Redisom na hotovom kóde; pre 458 Jest a Chromium na počítači aj v mobilnom
  zobrazení.
- **Ručný krok 46** po nasadení, najskôr 30 minút po ňom alebo po novom prihlásení:
  1. A prihlásený na počítači aj iPhone, B pošle správu: v otvorenej konverzácii sa objaví hneď (do 2 s).
  2. Na počítači otvoriť vývojárske nástroje (Network → WS), v anonymnom okne obnoviť heslo A a z účtu B poslať správu:
     v pôvodnom okne cez WebSocket nepríde, spojenie sa zavrie a nové pokusy server odmieta. Počítadlá sa ešte do 15 minút
     môžu obnoviť dopytovaním cez HTTP, to je očakávané.
  3. Zmazať konverzáciu a ísť Späť (iPhone): nesmie sa vrátiť zmazaná konverzácia.
- **Dopad na E2E:** žiadny známy (špecy som len čítal).

## 9. Čo do K99 nedávam

| Č. | Prečo nie teraz |
| --- | --- |
| 489 (upozornenia vždy po slovensky) | **Kandidát na K100.** Iná príčina, mení service worker aj server a treba iPhone. Spôsob (A/B/C v náleze) sa rozhodne pred ním; odporúčam A. |
| 494, 495 | nízke, PO NASADENÍ |
| 358, 379, 176, 262, 391 | čakajú na majiteľa (fronta) |
| 186, OW-14, 185, 81, 74, 347 | čakajú na rozhodnutia R7, R5, R11, R3, R4, R140; 74 a 261 sú navyše veľké |
| 92, 207, 283 až 289, 294, RET-01 až 03 | treba overenie na iPhone |
| 180, 245 | treba logy z Railway |
| 189, 209, 223, 225, 295, TEST-… | E2E, oblasť Codexu |

Bez kódu môžete popri tom vybaviť: ručné testy 424, 425, 427 a 319, overenie 358 a 266, dopyty k 379 a 347.

## 10. Rozhodnutia pred implementáciou (R163)

1. **Token bez odtlačku:** A odmietnuť (odporúčam) alebo B prijať do vypršania.
2. **Nález 493** zaradiť do K99 (odporúčam áno).
3. **Nález 454** po oprave nechať otvorený, zúžiť na HTTP a preradiť do PO NASADENÍ (odporúčam áno).

**Odpoveď majiteľa (27. 12. 2026):** 1 A, 2 áno, 3 zúžiť, ale **ponechať medzi PRED NASADENÍM**, lebo deaktivovaný účet
môže robiť zápisy; HTTP časť 454 sa v tejto dávke nerieši. Dopad kontroly na výkon sa preverí v záťažovom teste N14.

## 11. Výsledok implementácie (27. 12. 2026)

| Commit | Obsah |
| --- | --- |
| `d37af4e3` | 492: pri pripojení sa účet a heslo overia priamo v databáze; prístupový token nesie odtlačok hesla |
| `562c978d` | 456, 493, 492: rovnaká kontrola pred každým doručením; zatvorenie 4401, pri chybe databázy 4503 |
| `1af2081f` | 458: pri odchode z konverzácie na zoznam sa záznam histórie nahradí |

Bez migrácie, nových premenných a zmeny frontendu pre WebSocket. Žiadny produkčný súbor neprekročil 500 riadkov
(`ws_auth.py` 130, `consumers.py` 86, `authentication.py` 484, `messagesRouting.ts` 87). Oproti návrhu jediný rozdiel: chybu
databázy kontrola nezachytáva sama, zachytí ju middleware a konzument; do logu ide v oboch prípadoch len typ chyby.

### Testy

- Backend: SQLite **3 573 prešlo, 36 preskočených**; PostgreSQL 16 **3 607 prešlo, 2 preskočené**; `manage.py check` bez
  chýb; ruff bez nálezov. Nový súbor `accounts/test/test_ws_session_check.py` (17 prípadov).
- Frontend: Jest **907 sád, 15 643 testov**, všetko prešlo; `tsc`, ESLint zmenených súborov a produkčný build prešli.
- Skúšobné pokazenia: 13 na serveri a 4 vo frontende, všetky zachytené.
- Zámerne zmenené tvrdenie testu z K97: prístupový token teraz odtlačok hesla nesie (`test_login_stamps_refresh_and_access_token`).

### Prehliadač (Chromium, skutočná aplikácia s daphne, Redisom a PostgreSQL 16, syntetické účty)

| Scenár | Výsledok |
| --- | --- |
| platné spojenie | udalosť doručená |
| obnova hesla cez skutočný koncový bod | pôvodné spojenie nedostalo nič, zavreté 4401; ďalšie pokusy server odmietol; obnova tokenu 401 |
| deaktivácia cez `save()` | zavreté 4401, nič nedoručené |
| zastavený PostgreSQL | nič nedoručené, zavreté 4503; pripojenia odmietnuté; po spustení sa spojenie samo obnovilo (13 s) a udalosť prišla |
| záznamy WebSocketu v logu pri výpadku | len typ chyby (`OperationalError`), žiadna adresa ani meno databázy |
| 458, počítač aj mobilné okno | po zmazaní konverzácie prvý Späť ostal na zozname správ, druhý odišiel na `/dashboard` |

**Pozorované správanie klienta (existujúce, nemenené):** po 4401 a neúspešnej obnove tokenu skúša spojenie znova, keď sa
obnovia počty neprečítaných (4 pokusy za prvých 15 s, potom asi jeden za 30 s). Server každý pokus odmietne. Správanie po
vypršaní prístupového tokenu som neoveroval.

### Kontrola bezpečnosti a zvyškové riziká

| Riziko | Závažnosť | Stav a ďalší krok |
| --- | --- | --- |
| HTTP prijme prístupový token po obnove hesla a pri zastaranej cache aj po deaktivácii, najviac 15 minút, vrátane zápisov | stredná | 454 ostáva PRED; verzovanie cache alebo overenie účtu v databáze pri zápisoch |
| po odhlásení ostane spojenie s kópiou tokenu | nízka | 495, PO NASADENÍ |
| po opätovnej aktivácii účtu platia staré tokeny | nízka | 494, PO NASADENÍ |
| nečinné spojenie ostane otvorené do limitu daphne (nič nedostáva) | nízka | netreba |
| jeden dopyt na doručenie, databázové volania WebSocketu v jednom vlákne | nízka pri dnešnej prevádzke | záťažový test N14 |
| udalosti počas výpadku databázy sa nedoručia | nízka | klient po opätovnom pripojení obnoví konverzácie a počty |

### Neoverené

- Railway, iPhone a Safari, E2E.
- Súbeh z nálezu 456 (spojenie presne počas deaktivácie) sám; overený je len následok strateného odpojenia.
- Výkon pri záťaži.
- Ručný krok 46 po nasadení (492 a 458).

## 12. Kontrola PR #383, prvé kolo (28. 12. 2026, commit `c4f34acf`)

CodeRabbit nemá riadkové vlákna, len súhrnnú recenziu a kontrolu názvu PR. Codex nenašiel nič. CI prešla.

| Pripomienka | Stav |
| --- | --- |
| Chýbajúce docstringy (Minor) | doplnené v `4a5a5f51`: 17 v testoch, 8 v `consumers.py` a `ws_auth.py`; spresnený aj popis v `password_reset.py` |
| Udalosť overená tesne pred zápisom zmeny sa ešte doručí (architektonická, Trivial) | platná; kód nezmenený, majiteľ rozhodol ponechať (variant A, R164; 12.1) |
| Názov PR „K99“ nič nehovorí | na majiteľovi |
| Poznámka k poradiu nasadenia pri oddelených službách | bez zmeny: ak WebSocket beží na novom kóde a web na starom, živé udalosti neprídu, kým sa nenasadí aj web |

### 12.1 Udalosť počas zmeny hesla alebo deaktivácie

**Mechanizmus.** Kontrola je jeden dopyt a odoslanie nasleduje o zlomok milisekundy. Zápis, ktorý padne medzi ne, už rozbehnuté
odoslanie nezastaví.

**Hranice.** Najviac jedna udalosť na spojenie (spojenie ich spracúva po jednej). Vždy vznikla pred zápisom. Udalosť
vzniknutá po zápise sa nedoručí, lebo jej kontrola beží až po nej.

**Reprodukcia** (dočasný test, necommitovaný; PostgreSQL 16, kanálová vrstva v pamäti):

- riadená, so spojením pozastaveným po kontrole: rozrobená udalosť odišla po zápise, ďalšie nie, zavreté 4401;
- prirodzený súbeh, udalosti bez prestávky a 300 zmien hesla: po zápise odišlo 51 rozrobených udalostí, najviac jedna na
  spojenie, žiadna vzniknutá po zápise, najneskôr 1,2 ms po ňom; okno dopyt → odoslanie medián 0,55 ms, najviac 2,9 ms.

Pri bežnej prevádzke je to zriedkavé: zápis by musel padnúť presne do okna dlhého najviac niekoľko milisekúnd (odhad,
na Railway nemerané).

**Dopad: nízky.** Obsah vznikol, kým relácia platila. Po obnove hesla navyše ten istý token platí cez HTTP ešte najviac
15 minút (454), čo je oveľa širší prístup.

| Možnosť | Čo to znamená | Cena a riziko |
| --- | --- | --- |
| **A (odporúčam)** | ponechať a mať hranicu zapísanú | žiadna |
| B | zámok riadku účtu (`FOR SHARE`) počas kontroly aj odoslania; zmena hesla počká na doručenie | transakcia na každé doručenie (lokálne medián 0,47 ms namiesto 0,17 ms jedného dopytu, na Railway dve cesty do databázy navyše), odoslanie v transakcii v jedinom databázovom vlákne procesu, čaká každý zápis do riadku účtu, len PostgreSQL; zložitosť stredná až vysoká, zásah do prihlasovania, najprv kontrola R136 |
| C | kontrola bližšie k odoslaniu alebo druhá kontrola po ňom | okno sa len zmenší, odoslané sa vrátiť nedá |

Pri B by zariadenie dostalo tie isté údaje, len o milisekundu skôr. Bezpečnostný prínos preto nevidím.

