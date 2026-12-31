# K101 – uzavretie K100 a návrh K101 (489, 497, 498, 319)

Vetva `K101` z `main` `cab2198f` (29. 12. 2026). **Zápis a návrh. Aplikačný kód sa nezmenil a implementácia čaká na
schválenie majiteľa.**

## 1. Uzavretie K100

- PR [#384](https://github.com/toon2301/svap/pull/384) zlúčený 29. 12. 2026 o 09:24 UTC (`cab2198f`), nasadený na Railway
  (správa majiteľa). CI na `main`: `checks` aj `backend-postgres` prešli.
- Krok 47: 3/3 povinných testov prešlo (prihlásenie ostalo po nasadení; prihlásenie a aplikácia na počítači aj iPhone;
  č. 454 po obnove hesla). Nepovinné testy (deaktivácia účtu, registrácia s overením e-mailu) neboli vykonané.
  Žiadne nové nálezy.
- Majiteľ overil, že Backend-http používa Gunicorn (zohľadnené v časti 4).

## 2. Stav zoznamu (29. 12. 2026, po zápise)

498 nálezov: HNEĎ 0, PRED 34, PO 149, hotové 280 (z nich č. 424, 425 a 427 čakajú na ručný test). Fronta má 5 položiek
(č. 358, 379, 176, 262, 391) a všetky čakajú na majiteľa. Bez odpovede ostávajú R1, R3 až R7 a R10 až R12.

## 3. Nález 489: push upozornenia vždy po slovensky (stredný, S až M)

**Príčina.** Server posiela pevný text bez diakritiky (`accounts/services/webpush_delivery.py`: „Nova sprava“, „Mas novu
spravu v aplikacii Svaply.“). `public/sw.js` má pevné náhradné texty a tlačidlá („Spravy“, „Otvorit“, „Zavriet“). Jazyk
aplikácie je v `localStorage` (`appLocale`), kam service worker nevidí. Server jazyk neukladá a preklady pre API nemá;
katalógy šiestich jazykov sú len vo frontende (`frontend/messages/`).

**Dopad.** Kto má aplikáciu v angličtine, češtine, nemčine, maďarčine alebo poľštine, dostane upozornenie po slovensky.
Slovenský používateľ ho dostane bez diakritiky. Bezpečnosti ani dát sa to netýka.

**Variant A (odporúčam): aplikácia odovzdá service workeru texty zo svojich katalógov.**

1. Nový malý súbor vo frontende zapíše do samostatnej cache (`svaply-push-texts`) štyri texty v zvolenom jazyku. Volá ho
   `LanguageProvider` pri načítaní aj pri zmene jazyka (`LanguageContext.tsx` má 253 riadkov).
2. `sw.js` pri upozornení typu `message_push` použije uložené texty. Ak chýbajú alebo sa nedajú prečítať, použije text
   zo servera ako dnes. Upozornenie sa zobrazí vždy.
3. Aktivácia `sw.js` dnes maže všetky cache okrem troch vlastných, novú musí ponechať.
4. Do šiestich katalógov pribudnú štyri kľúče. Náhradné slovenské texty na serveri a v `sw.js` dostanú diakritiku.

Bez migrácie, bez zmeny API a bez nových premenných. Jazyk upozornenia je jazyk, ktorý používateľ vidí na danom
zariadení. V cache nie sú osobné údaje, takže odhlásenie ju mazať nemusí.

**Variant B:** server uloží jazyk k odberu a preloží text sám. Vyžaduje migráciu, preklady aj na serveri a zásah do
väzby odberu na reláciu z K98; potreboval by kontrolu R136.
**Variant C:** len diakritika. Ostatné jazyky by ostali po slovensky.

**Navrhované texty (na schválenie).** Tlačidlo „Zavrieť“ preberá existujúci text `common.close`.

| Jazyk | Nadpis | Text | Tlačidlá |
|---|---|---|---|
| sk | Nová správa | Máte novú správu v aplikácii Svaply. | Otvoriť / Zavrieť |
| en | New message | You have a new message on Svaply. | Open / Close |
| cs | Nová zpráva | Máte novou zprávu v aplikaci Svaply. | Otevřít / Zavřít |
| pl | Nowa wiadomość | Masz nową wiadomość w aplikacji Svaply. | Otwórz / Zamknij |
| de | Neue Nachricht | Sie haben eine neue Nachricht in Svaply. | Öffnen / Schließen |
| hu | Új üzenet | Új üzenete érkezett a Svaply alkalmazásban. | Megnyitás / Bezárás |

**Obmedzenia a riziká.**

- Kým používateľ po nasadení aplikáciu neotvorí, texty nie sú uložené a upozornenie vyzerá ako dnes.
- Jazyk sa nastavuje na každom zariadení zvlášť, rovnako ako dnes jazyk aplikácie.
- Ak by sa po prijatí upozornenia nič nezobrazilo, Safari môže odobrať povolenie. Čítanie textov preto nesmie
  upozornenie zablokovať (pokryje test).

**Testy.** Nový súbor Jest testov nad `sw.js` (šesť jazykov, chýbajúca a poškodená cache, aktivácia cache nezmaže) a
test zápisu textov; skúšobné pokazenia. V Chromiu skutočný service worker s vloženou push udalosťou (bez push služby)
pre všetkých šesť jazykov. Ručne na iPhone v nainštalovanej aplikácii: angličtina, správa z počítača, upozornenie na
zamknutej obrazovke, potom späť slovenčina.

**R136:** pri variante A netreba (len klient, bez dát a bezpečnosti, overený vzor).

## 4. Nález 497: spojenia s databázou pod daphne (stredný, S)

**Po informácii majiteľa.** Požiadavky aplikácie idú na Backend-http s Gunicornom, ktorý spojenia používa znova a drží
ich ohraničene (meranie: 400 požiadaviek, 8 spojení). Bežná prevádzka chybou netrpí.

**Čo ostáva.** WebSocket služba beží pod daphne a tá istá aplikácia na nej obsluhuje aj celé HTTP API (`swaply/asgi.py`).
Do `ALLOWED_HOSTS` kód pridáva aj doménu z premennej `RAILWAY_PUBLIC_DOMAIN`, ktorú Railway nastavuje verejným
službám. Dávka požiadaviek na túto adresu preto vie vyčerpať spojenia spoločnej databázy a výpadok zasiahne aj
Backend-http. Všeobecné obmedzenie počtu požiadaviek projekt nemá (len pri niektorých koncových bodoch). Na Railway
som to neskúšal.

**Meranie** (lokálne, PostgreSQL 16, `max_connections=100`, `/api/auth/me/`, 400 požiadaviek, 16 súbežne, obmedzenie
počtu vypnuté, dve opakovania):

| | Odpovede | Špička spojení | Spojení po dávke |
|---|---|---|---|
| daphne dnes | 384 až 387 × 200, 13 až 16 × 503 | 100 (vyčerpané) | 21 až 34 |
| daphne so skúšobnou zmenou mimo repozitára | 400 × 200 | 17 | 1 |

Doručovanie cez WebSocket sa zmenou nezmenilo (100 zo 100 udalostí, 1 spojenie).

**Oprava predošlého odporúčania.** Text nálezu radil nastaviť službe s daphne `DB_CONN_MAX_AGE=0`. Na WebSocket službe
by to otvorilo nové spojenie pri každom doručení (meranie: 500 doručení = 500 nových spojení, pri hodnote 300 ani
jedno), lebo od K99 sa účet overuje pred každým doručením.

**Variant A (odporúčam):** v `swaply/asgi.py` po dokončení HTTP požiadavky zavrieť jej spojenia s databázou (okrem
spojenia v otvorenej transakcii). Týka sa len HTTP pod daphne: Gunicorn ten súbor nenačíta a WebSocket túto udalosť
neposiela. Výkon nezhorší, lebo daphne spojenie medzi požiadavkami ani dnes nepoužije (50 požiadaviek = 50 nových
spojení).
**Variant B:** bez kódu premenná `DB_CONN_MAX_AGE=0` na WebSocket službe; zdraží každé doručenie.
**Variant C:** WebSocket služba HTTP API vôbec neobsluhuje. Bezpečnejšie, ale väčší zásah a treba vedieť, či Railway
kontroluje jej dostupnosť cez HTTP.

**Rozsah A:** asi 10 riadkov a jeden testový súbor. **Testy:** zavrie mimo transakcie, v transakcii nechá, skúšobné
pokazenie, opakované meranie, CI `backend-postgres`. Ručný test netreba (R130). **R136:** netreba (jedno miesto, účinok
overený meraním).

**Voliteľné overenie majiteľom** (len čítanie): otvoriť `https://<adresa WebSocket služby>/api/` v prehliadači. Ak sa
zobrazí text so „Svaply API“, služba obsluhuje aj HTTP.

## 5. Nález 498: po overení e-mailu stránka vyzýva na prihlásenie (nízky, S)

**Príčina.** Server po overení nastaví prihlasovacie cookies, ale `verify-email/page.tsx` čaká `response.data.tokens`,
ktoré server neposiela.

**Dopad.** Používateľ je prihlásený, no vidí „Teraz sa môžete prihlásiť“ s tlačidlom „Prihlásiť sa“, ktoré ho
presmeruje na Nástenku. Týka sa každej registrácie e-mailom.

**Variant A (odporúčam):** pri prvom úspešnom overení (`verified` bez `already_verified`) ukázať existujúci text
„Email bol úspešne overený! Presmerovávam na dashboard...“ (je vo všetkých šiestich jazykoch) a po 2 sekundách
presmerovať. Počas presmerovania skryť vetu o prihlásení aj tlačidlo (viditeľná zmena, preto ju schvaľujete). Pri
`already_verified` ostane dnešná obrazovka, lebo vtedy cookies nevznikajú.
**Variant B:** zrušiť automatické prihlásenie na serveri; obrazovka potom bude pravdivá, ale mení sa správanie
prihlásenia.
**Variant C:** ponechať.

**Testy:** upraviť test úspechu (dnes očakáva starú obrazovku), pridať testy presmerovania a `already_verified`; v
Chromiu celé overenie proti lokálnemu serveru. Ručne po nasadení registrácia nového e-mailu (to je aj nevykonaný
nepovinný test z kroku 47).

## 6. Nález 319 (bez kódu)

Kód je hotový od K20 a kontrola bez pripojenia je v `useNotificationPreferences.ts` aj `usePushMessagesPreference.ts`.
Chýba len ručný test na iPhone: v režime lietadlo prepnúť upozornenia na Správy. Očakávané: voľba sa neprepne alebo sa
vráti a ukáže sa preložená chyba; po pripojení a obnovení ostane pôvodná hodnota. Po úspechu sa nález zatvorí.

## 7. Navrhovaný rozsah K101

1. **497 A** (samostatný commit).
2. **489 A** s textami z časti 3 (samostatný commit).
3. **498 A** (samostatný commit).
4. **319:** len ručný test v kroku 48 spolu s 489 na iPhone.

Tri opravy sú od seba nezávislé, nemajú spoločné súbory, nepotrebujú migráciu ani nové premenné. **Dopad na E2E:**
žiadny (špecifikácie overenie e-mailu ani push nepoužívajú).

**Do K101 nedávam:** č. 353 (hláška pri donačítaní odpovedí na Nástenke; iná oblasť, nízky dopad), č. 186 (potrebuje
rozhodnutie R7 o hostingu a krajine), OW-06 (patrí k nasadeniu N5), položky čakajúce na rozhodnutie, iPhone, logy
Railway alebo Codex (ako v karte K100, časť 6) a veľké úlohy 262, 265 a N1 až N16.

## 8. Na schválenie

1. **489:** variant A a texty z tabuľky.
2. **497:** variant A (odporúčam), B alebo C.
3. **498:** variant A (odporúčam), B alebo C.
4. **Rozsah:** 489, 497, 498 a test 319.

## 9. Schválenie (R165, 30. 12. 2026) a realizácia

Majiteľ upravil rozsah: 489 (variant A), 497 (variant A), 353, 92, 287 len ako pokus na Obľúbených, 319 do ručného testu,
189 a 209 uzavrieť po overení, 498 vynechať. Časti 5, 7 a 8 vyššie sú pôvodný návrh.

### 9.1 Zmeny (samostatné commity)

| Nález | Commit | Produkčné súbory | Nový test (počet) |
| --- | --- | --- | --- |
| 353 | `f731e82f` | `useFeedCommentsLoader.ts` | `useFeedCommentsLoader.zastaraneOdpovede.test.ts` (3) |
| 489 | `1fcb7b02` | `lib/pushNotificationTexts.ts` (nový), `LanguageContext.tsx`, `public/sw.js`, 6 katalógov, `webpush_delivery.py` | `ServiceWorkerPush.jazyk.test.tsx` (16) |
| 497 | `64954829` | `backend/swaply/asgi.py` | `test_asgi_db_connections.py` (4) |
| 92 | `f5e82e87` | `ProfileShareModal.tsx`, `OfferShareModal.tsx`, `FeedShareDialog.tsx` (len jedna trieda v riadku) | `shareSheets.viewportHeight.test.tsx` (3) |
| 287 (pokus) | `cc446efc` | `FavoritesModule.tsx` | `FavoritesModule.bezVstupu.test.tsx` (1) |

189 a 209 sú uzavreté bez zmeny kódu (commit `d34ab8dd`). Žiadny súbor neprekročil 500 riadkov, migrácie ani nové
premenné nie sú. R136 sa nepoužil: zložitosť S až M, známe vzory, bez zásahu do bezpečnosti alebo údajov.

### 9.2 Meranie 497 (PostgreSQL 16, limit 100 spojení, 400× `/api/auth/me/`, 16 súbežne, 2 opakovania)

| | Odpovede | Špička spojení | Otvorené po dávke | WebSocket |
| --- | --- | --- | --- | --- |
| Pred opravou | 400×200 | 100 | 48 a 96 | 100 zo 100 |
| Po oprave | 400×200 | 17 | 1 | 100 zo 100 |

Skoršie meranie pri mapovaní (časť 4) navyše ukázalo 13 až 16 odpovedí 503. Na Railway neoverené.

### 9.3 Overenie

- **Testy:** celý Jest 911 sád a 15 666 testov, `tsc` a build prešli, ESLint na zmenených súboroch 0 chýb (1 staršie
  upozornenie `no-img-element`); kontroly prekladov z CI prešli; pytest SQLite 3 576 (36 preskočených), PostgreSQL 16
  3 610 (2 preskočené). Skúšobné pokazenia zachytili testy 353, 489, 497; testy 92 a 287 pred opravou padali.
- **Chromium** s lokálnym serverom a vymyslenými účtami (mobil 390×664 aj počítač, sk aj en): Obľúbené sú od zobrazenia
  s priehľadnosťou 1,00 (to isté meranie na Štatistikách zachytilo 0,00); tri okná zdieľania majú 598 px z 664 na mobile
  a 680 px z 800 na počítači, vzhľad bez zmeny; pri 353 sa hláška po uloženom novom komentári neukázala a bez neho áno.
  Pri 489 (všetkých 6 jazykov) bola udalosť push doručená umelo.
- **Neoverené:** skutočný iPhone (489, 92, 287, 319), Railway (497), E2E.

### 9.4 Riziká

| Riziko | Závažnosť |
| --- | --- |
| 92: príčina je len z kódu; ak okno ostane na iPhone orezané, treba nové mapovanie na zariadení. | stredná |
| 489: ak iOS zmaže Cache API alebo sa appka po nasadení ešte neotvorila, upozornenie príde po slovensky. | nízka |
| 489: na zariadení s viacerými účtami platí jazyk, v ktorom bola appka naposledy otvorená. | nízka |
| 497: pod daphne sa po každej HTTP požiadavke otvára nové spojenie; týka sa len domény WebSocket služby. | nízka |

**Dopad na E2E:** žiadny známy. **Ručný test:** krok 48 manuálu (`rucny-test` pre 489 a 92; 287 a 319 do tejto karty).

## 10. PR #385: pripomienky CodeRabbitu (30. 12. 2026)

Codex na `046c48da` nenašiel nič. CodeRabbit dal štyri riadkové pripomienky (všetky Minor), jeden nepotvrdený bod v súhrne a výhradu k názvu PR.

| Pripomienka | Overenie | Riešenie |
| --- | --- | --- |
| Vo vývoji neukladať texty upozornení (`LanguageContext.tsx`) | Platná, reprodukovaná: v `next dev` po ručnom obnovení 4 až 6 načítaní namiesto jedného (vývojové upratovanie zmazalo cache a stránku obnovilo). | `savePushNotificationTexts` vo vývoji nič nezapisuje (`eb6e3354`). |
| Chýbajúce docstringy v `test_asgi_db_connections.py` | Platná: sedem funkcií. | Doplnené (`028e1042`). |
| Manuál 319: „voľba sa nesmie prepnúť“ | Platná: pri vypnutí bez odpovede servera sa voľba najprv prepne a po chybe vráti (`updatePreference`). Kód sa správa správne. | Opravený text kroku 48 (`d89e8e34`). |
| Manuál: `rucny-test --nalezy 489 92` dá obom rovnaký výsledok | Platná: `rucny_test` v `zapis_operacie.py`. | Samostatný príkaz pre každý vykonaný nález (`d89e8e34`). |
| Nepotvrdený bod: `shareSheets.viewportHeight.test.tsx` pod skutočným `LanguageProvider` | Neuplatnené: test kontroluje len triedy výšky okna, ktoré od jazyka nezávisia; provider by nič nepridal. | Bez zmeny. |
| Názov PR „K101“ | Úkon majiteľa. | Bez zmeny. |

**Overenie opravy vývojového režimu**

- **Vývoj (Chromium, `next dev`):** pred opravou 4 až 6 načítaní na jedno ručné obnovenie, po oprave vždy 1.
- **Produkcia (Chromium, `next build` + `next start`):** jedno načítanie na obnovenie; skutočný service worker ukázal upozornenie doručené cez CDP vo všetkých šiestich jazykoch, bez uložených textov text zo servera.
- **Jest:** 2 nové testy v `ServiceWorkerPush.jazyk` (vývoj a produkcia); tri skúšobné pokazenia podmienky testy zachytili.
- **Neoverené:** skutočný iPhone (krok 48).

**Dopad na E2E:** žiadny známy.

## 11. Ručný test kroku 48 a uzavretie K101 (30. 12. 2026)

PR [#385](https://github.com/toon2301/svap/pull/385) zlúčený 30. 12. 2026 o 11:22 UTC (`e0e23bde`), nasadený na
Railway (správa majiteľa). CI na `main`: `checks` aj `backend-postgres` prešli. Výsledky na iPhone:

| Nález | Výsledok | Ďalej |
| --- | --- | --- |
| 489 | **Prešiel**: upozornenia prišli v angličtine aj slovenčine vrátane diakritiky. | uzavretý |
| 92 | **Prešiel**: tri okná zdieľania fungujú pri oboch veľkostiach lišty Safari. | uzavretý |
| 319 | **Prešiel**: bez internetu správna chybová hláška, voľba zostala aj po obnovení a reštarte. | hotový |
| 287 | Otestovaný: Obľúbené bez animácie pôsobia príliš skokovo, Štatistiky s animáciou plynulejšie. Majiteľ chce pôvodnú animáciu Obľúbených späť a v ostatných moduloch ju ponechať, so zohľadnením „Znížiť pohyb“ (R166). | K102 |
