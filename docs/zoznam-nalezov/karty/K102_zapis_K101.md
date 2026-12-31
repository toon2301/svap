# K102 – uzavretie K101 a návrh K102 (287, 288, 289, 284, 36, OW-14)

Stav k 30. 12. 2026. Časti 1 až 10 sú návrh (príčiny overené čítaním kódu na `main` `e0e23bde`, pri 284 aj náhľadom
v Chromiu s vymyslenými dátami). Majiteľ ho schválil (R167); realizácia je v časti 12, overenie starej bezpečnostnej
správy v časti 13 a kontrola po sebe v časti 14.

## 1. Uzavretie K101

- [PR #385](https://github.com/toon2301/svap/pull/385) je zlúčený (`e0e23bde`) a nasadený, CI na `main` prešlo.
- Krok 48: 489 a 92 prešli, 319 prešiel a je hotový. 287 je otestovaný a rozhodnutý (R166: vrátiť animáciu
  Obľúbených).
- Redizajn okien zdieľania a nového príspevku je zapísaný ako č. 499. Kód sa preň nemení, kým neschváliš vizuálne
  návrhy.
- Podrobnosti sú v karte K101, časť 11.

## 2. Stav zoznamu pred implementáciou

499 nálezov: HNEĎ 0, **PRED NASADENÍM 28**, PO 149; hotové 284 (+3 čaká na ručný test z K84: 424, 425, 427).

| Čo s nimi (28) | Nálezy |
| --- | --- |
| navrhnuté do K102 | 36, 284, 287, 288, 289 |
| čakajú na tvoje rozhodnutie | 74, 81, 185, 186, 283 (výnimka), 347 |
| čakajú na tvoj úkon, bez kódu (časť 6) | 180, 207, 245, 266, 294, 358 |
| Codex (E2E) | 223, 225, 295 |
| väčšia alebo neskoršia práca | 176, 259, 261, 262, 265, 285, 498, 499 |

Popri číslovaných nálezoch sú pred nasadením aj položky iných radov (OW, N1 až N16, RET, testy). Do návrhu z nich patrí
OW-14.

Jediná otvorená položka s vysokým dopadom je OW-06 (CORS na produkcii). Nie je to práca v kóde: over v Railway, že je
nastavená premenná `CORS_ALLOWED_ORIGINS`.

## 3. Jadro K102

Spoločná téma sú animácie a preblikávanie (287, 288, 289, 284), k tomu jedno nefunkčné tlačidlo (OW-14) a staré
drobnosti (36). Všetko je frontend, bez migrácie, nových premenných a zmeny API.

### 3.1 287 – vrátiť vstupnú animáciu Obľúbených (R166, S)

- **Príčina:** pokus v K101 (`cc446efc`) odstránil z `FavoritesModule.tsx` vyfadovanie s posunom celého modulu (0,3 s)
  a animáciu kariet.
- **Riešenie:** vrátiť presne túto časť (súbor sa odvtedy nemenil). „Znížiť pohyb“ rieši globálne `MotionConfig`:
  ostane len prelínanie bez posunu a zväčšovania, ako v Štatistikách, s ktorými sa v kroku 48 porovnávalo.
- **Riziko:** nepatrné. **Testy:** `FavoritesModule.bezVstupu.test.tsx` nahradí test, že sa modul pri vstupe vyfaduje.
- Po kroku 49 sa 287 zatvorí podľa R166. Ostatné moduly ostávajú, ako sú.

### 3.2 288 – nová karta na Nástenke sa animuje dvakrát (S)

- **Príčina:** `feed/FeedList.tsx` balí kartu do `motion.div` (0,25 s) a `FeedPostCard.tsx` má vlastnú animáciu článku
  (0,2 s). Pri karte, ktorá pribudne po zdieľaní alebo donačítaní, bežia obe naraz (dvojité vyfadovanie).
- **Riešenie:** obal v zozname zmeniť na obyčajný `div`. `key`, `ref`, `data-testid="feed-landed-post"` aj
  `AnimatePresence initial={false}` ostávajú, takže karty prítomné pri vstupe sa ďalej neanimujú (276).
  `FeedPostCard.tsx` (499 riadkov) sa nemení; detail ani profil sa nemenia.
- **Riziko:** nízke; obal nemá animáciu pri zmazaní, takže mazanie sa nezmení. **Testy:** so skutočným
  `framer-motion`: nová karta má jednu animáciu, staré žiadnu, zmazaná karta zmizne.

### 3.3 289 – „Znížiť pohyb“ a zoznam Nastavení (S, vzhľad – tvoja voľba)

- **Príčina:** mobilný zoznam Nastavení (`Sidebar.tsx`) sa zasúva zboku a pod ním sa stmavuje pozadie. So „Znížiť
  pohyb“ panel zmizne naraz (posun je vypnutý), ale stmavené pozadie sa ešte vyfaduje, takže nová obrazovka sa najprv
  ukáže tmavá a rozjasňuje sa.
- **A (odporúčam):** pri „Znížiť pohyb“ sa panel len plynulo prelne, bez posunu a bez stmavenia pozadia. **B:** žiadna
  animácia, okamžité prepnutie. **C:** nechať. Bez tohto nastavenia sa nemení nič.
- **Riziko:** nízke; súbor má 472 riadkov a ostane pod 500. Náhrada `framer-motion` v `jest.setup.js` dostane
  `useReducedMotion`. **Testy:** Jest pre obe nastavenia a Chromium s emulovaným „Znížiť pohyb“.

### 3.4 284 – kostra Správ nemá hlavičku zoznamu (S, vzhľad – tvoja voľba)

- **Príčina:** `messages/ConversationsListSkeleton.tsx` kreslí len riadky. Po načítaní sa nad ne vsunú záložky,
  tlačidlo skupiny a vyhľadávanie a riadky na mobile skočia asi o 180 px.
- **A (odporúčam):** zástupky v tvare záložiek, tlačidla a vyhľadávania (obrázok PRED/PO je poslaný v rozhovore).
  **B:** rovnaká výška, ale prázdne miesto bez sivých pruhov. **C:** nechať.
- Mení sa len súbor kostry (73 riadkov), nie `ConversationsList.tsx` (864). Na počítači (bočný zoznam) sú zástupky bez
  tlačidla, overené v náhľade. Kto nemá žiadnu konverzáciu, uvidí po načítaní prázdny stav, ako dnes.
- **Testy:** zástupky v oboch variantoch, riadkov ostáva 6; náhľad na mobile aj počítači po slovensky a anglicky.

### 3.5 36 – drobnosti (S)

- Upozornenie ESLint v `SearchLayout.tsx` (nepoužitá premenná).
- Fotka vo veľkom zobrazení (`shared/LightboxPhoto.tsx`, `messages/MessageImageLightbox.tsx`): `100vh` → `100dvh`, aby
  na iPhone nezasahovala pod lištu Safari (rovnaká príčina ako 92).
- 15 tried `max-lg:` rovnakých ako základ vo formulároch prihlásenia a registrácie: bez vizuálnej zmeny.
- `min-h-screen` → `min-h-dvh` vo `feed/FeedPostCreateScreen.tsx`. Nie je to redizajn č. 499, len výška na mobile; ak
  na okne nového príspevku nechceš meniť nič, vynechám to.
- **Riziko:** nízke. **Testy:** ESLint, TypeScript, celé Jest.

### 3.6 OW-14 – „Otváracie hodiny“ vo výsledkoch nič neurobia (rozhodnutie R5, dopad stredný, S)

- **Príčina:** karta vo vyhľadávaní na počítači (`search/SearchOfferCard.tsx`) a v zhodách Sledovaní
  (`offer-watch/results/OfferWatchMatchGrid.tsx`, aj na mobile) nedostáva obsluhu tlačidla. Mobilné vyhľadávanie,
  recenzie a profil fungujú.
- **A (odporúčam):** otvoriť existujúce okno hodín (ako v mobilnom vyhľadávaní a recenziách), jeden malý spoločný obal
  pre obe miesta. **B:** bublina pri tlačidle ako vo vlastnom profile (viac kódu, jej logika je v súbore s 1 108
  riadkami). **C:** tlačidlo vo výsledkoch skryť.
- V R5 je zapísané staršie odporúčanie B. Mením ho na A, lebo okno už funguje na mobile aj počítači a netreba kopírovať
  logiku z veľkého súboru.
- Pri firemnej ponuke bez vyplnených hodín ostane ťuk bez odozvy, rovnako ako dnes v profile.
- **Testy:** Jest pre obe miesta, náhľad na mobile aj počítači.

## 4. Voliteľné prídavky (potrebujú rozhodnutie)

### 4.1 185 (R11) – stará bezpečnostná správa vo verejnom repozitári (dopad stredný, bez aplikačného kódu)

- `SECURITY_AUDIT_REPORT.md` z roku 2024 opisuje „kritické riziká“ aj so súbormi a riadkami. Repozitár
  `toon2301/svap` je **verejný**, a teda aj zoznam nálezov vrátane bezpečnostných. Hľadanie vzorov tajných kľúčov
  v koreňových dokumentoch nič nenašlo.
- **A (odporúčam):** prepnúť repozitár na súkromný (robíš ty v nastaveniach GitHubu; vopred over podmienky
  CodeRabbitu, minúty GitHub Actions a prístup Railway), prejsť R1 až R10 zo správy proti dnešnému kódu, čo ešte platí zapísať ako
  nálezy a správu zmazať. **B:** ostať verejný a správu po prejdení zmazať (v histórii gitu ostane). **C:** nechať.

### 4.2 283 – prázdny stav ponúk v profile blikne (S, výnimka z pravidla 500 riadkov)

- **Príčina:** `ProfileOffersSection.tsx` (1 108) a `ProfileOffersMobileSection.tsx` (941) začínajú v stave
  „nenačítava sa“, takže prvá snímka ukáže „žiadne ponuky“.
- **A (odporúčam):** jednorazová výnimka na pár riadkov v každom súbore: začínať v stave „načítava sa“ a uložené
  ponuky ukázať hneď. **B:** až po rozdelení súborov (TECH-06, TECH-07). **C:** nechať.

## 5. Ostatné rozhodnutia (odporúčania, teraz ich nepotrebujem)

| Nález | Odporúčanie |
| --- | --- |
| 81 (R3), číselné slugy | predpona `u-` pri tvorbe adresy a migrácia existujúcich; samostatne v K103 (mení údaje, preto pred implementáciou kontrola R136) |
| 347 (R140), ponuky správcov | najprv dotaz z karty K93, časť 11: ak žiadny účet správcu nemá ponuky a oba E2E účty sú bežné, skryť ich všade; inak ponechať a zdokumentovať |
| 186 (R7), krajina cez `ipapi.co` | rozhodnúť spolu s hostingom (R1): zisťovať na serveri a volanie z prehliadača odstrániť |
| 74 (R4), zmazaný komentár | otvoriť príspevok s hláškou „komentár už nie je“; veľká práca, samostatne |
| N1 (R1), hosting | Hetzner Cloud (EÚ) + Coolify + Cloudflare + R2; rozhodnúť až pred prípravou nasadenia |
| 235 (R12), dvojfázové overenie | dokončiť až po nasadení |
| OW-05 (R6), Sledovania v PWA | po nasadení; predtým overiť, že tam nie je slepá ulička |
| N10 (R10), výpadok kontroly obrázkov | ponechať odmietnutie obrázka (dnešné správanie) |

## 6. Úkony, ktoré posunú nálezy bez kódu

- **358:** na produkcii zdieľaj jednu ponuku s textom a pozri, či sa text ukáže na karte, v okne aj na obrazovke.
- **266:** over, že fotka v správach ide z domény aplikácie a v súkromnom okne bez prihlásenia sa neotvorí, ani priamou
  adresou z S3.
- **294:** na iPhone s VoiceOverom zapni a vypni letecký režim; čítač má oznámiť výpadok aj obnovenie.
- **207:** na Railway zapni `SAFESEARCH_TIMING_LOG=true`, pošli jednu fotku a pozri časy v logu.
- **180, 245:** logy z Railway (postup je v popise nálezov).

## 7. Čo do K102 nedávam

285 (`useDashboardUserProfile.tsx` má 490 riadkov a ide o zásah do navigácie), 498 (v K101 bol na tvoje želanie
vynechaný; je malý, ak ho chceš teraz, pridám ho), 259 (spoločný vzhľad „bez fotky“, najprv PRED/PO), 176, 261, 262,
265 a 499 (veľké).

## 8. Nezávislá kontrola (R136)

Jadro, 185 ani 283 ju nepotrebujú: malé zmeny podľa overených vzorov, bez zásahu do údajov a bezpečnosti. Pri 81 áno.

## 9. Testovanie a dopad na E2E

- Jeden commit na nález, nové testy v nových súboroch; celé Jest, TypeScript, ESLint, build a vlastná kontrola
  v Chromiu (mobil aj počítač, sk aj en).
- Po nasadení krok 49 na iPhone a počítači: Obľúbené a zoznam Nastavení so „Znížiť pohyb“ aj bez neho, nová karta po
  zdieľaní, Správy pri pomalej sieti, otváracie hodiny vo výsledkoch a v Sledovaniach, fotka vo veľkom zobrazení.
- **Dopad na E2E:** žiadny očakávaný. 287 vracia stav, na ktorom špecifikácie bežali pred K101,
  `feed-landed-post` ostáva a na kostru Správ špecifikácie nesiahajú. Okno otváracích hodín na mobile otvára
  `search-mobile-cards.spec.ts` (spresnené 31. 12., časť 16).

## 10. Na schválenie (schválené 30. 12. 2026, R167)

1. **Jadro:** 287, 288, 289 (variant A), 284 (variant A), 36 a OW-14 (variant A).
2. **Prídavky:** pridať 185 (variant A alebo B) a 283 (s výnimkou)?

## 11. OW-06 – postup overenia na Railway (nič nemeň, len pozri)

**Čo sa overuje.** Povolené adresy frontendu berie produkcia z `CORS_ALLOWED_ORIGINS`. Ak chýba, použije záložné
`https://svaply.com` a `https://www.svaply.com` a pri štarte vypíše varovanie (`swaply/settings_production.py:279-290`).
Z tých istých adries sa odvodzuje aj `CSRF_TRUSTED_ORIGINS` (ak nie je nastavené) a povolené pôvody WebSocketu
(`swaply/ws_origins.py`). Varovanie samo ešte chybu nedokazuje.

**Kroky** (hodnoty premenných sú len adresy, nie tajomstvá; ostatné premenné neotváraj a nič neukladaj):

1. Railway → služby backendu (`backend-http` aj `backend-ws`, prípadne jedna spoločná) → **Variables**. Zapíš si, či
   existujú `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` a `FRONTEND_ORIGIN`. Ak je medzi nimi
   `DJANGO_SETTINGS_MODULE`, musí byť `swaply.settings_production`.
   - Správne: `CORS_ALLOWED_ORIGINS` je na **oboch** službách a obsahuje presne adresy, na ktorých používatelia appku
     otvárajú, v tvare `https://doména` bez lomky na konci a bez medzier. `CSRF_TRUSTED_ORIGINS` buď chýba, alebo má
     rovnaké adresy, tiež bez medzier. Žiadny `localhost`, cudzia doména ani `*`.
2. Railway → každá služba → posledné nasadenie → **Deploy Logs**:
   - hľadaj `CORS_ALLOWED_ORIGINS nie je nastavené`. Nič = dobre. Nájdené = táto služba beží na záložných doménach;
   - na službe s WebSocketom hľadaj `WebSocket allowed origins`. Je to skutočný zoznam, ktorý platí: musí v ňom byť
     adresa frontendu a nič neznáme (vlastná adresa backendu tam môže byť z `BACKEND_WS_ORIGIN`).
3. Z počítača (len čítanie, nič sa nezmení; vo Windows PowerShell píš `curl.exe`):

   ```
   curl -si -X OPTIONS "https://<backend-http>/api/auth/me/" -H "Origin: https://<frontend>" -H "Access-Control-Request-Method: GET"
   ```

   - s adresou frontendu musia prísť hlavičky `access-control-allow-origin: https://<frontend>` a
     `access-control-allow-credentials: true`;
   - s `-H "Origin: https://example.com"` hlavička `access-control-allow-origin` prísť **nesmie**.
4. Výsledok mi napíš jednou vetou pre každý krok (prešlo / neprešlo a čo), bez hodnôt iných premenných.

**Riziká, ak sa bude niečo meniť** (nie teraz):

- Zlá hodnota zastaví prihlásenie, registráciu a každé ukladanie (403) a upozornenia v reálnom čase. Pred zmenou si
  starú hodnotu odlož a po nasadení zopakuj kroky 2 a 3.
- Zmena premennej znamená nové nasadenie služby. Nie počas behu Playwrightu.
- Každá adresa navyše môže posielať požiadavky s prihlásením používateľa (`CORS_ALLOW_CREDENTIALS`), preto len vlastné
  domény.
- **Samotné `FRONTEND_ORIGIN` nestačí.** Bez `CORS_ALLOWED_ORIGINS` ho produkčné nastavenia z CORS aj CSRF zahodia,
  takže ukladanie z tej adresy dostane 403, hoci WebSocket prejde (appka by vyzerala napoly funkčná).
- Medzera za čiarkou v `CSRF_TRUSTED_ORIGINS` (`a, b`) spôsobí, že druhá adresa sa neuzná; lomka na konci adresy v
  `CORS_ALLOWED_ORIGINS` rovnako.

**Ako je to overené:** produkčné nastavenia spustené s čistým prostredím a vymyslenými hodnotami (varovanie, zahodenie
`FRONTEND_ORIGIN`, medzera, lomka a odpoveď na `OPTIONS` pre povolenú aj cudziu adresu). Skutočné hodnoty na Railway
nevidím, preto kroky 1 až 3 robíš ty. Keďže E2E testy proti Railway sa prihlasujú a zapisujú, pre súčasnú adresu
nastavenie pravdepodobne funguje (úsudok, nie overenie); overenie ukáže, či je nastavené výslovne a neobsahuje nič
navyše.

## 12. Realizácia (30. 12. 2026, R167)

Schválené a urobené: 287, 288, 289 (variant A), 284 (variant A), 36, OW-14 (variant A), 283 (jednorazová výnimka z
limitu 500 riadkov) a 185. Pri OW-06 len postup (časť 11), 499 bez kódu. Sedem číslovaných nálezov je v zozname hotových
(čakajú na zlúčenie, okrem 185 aj na krok 49); OW-14 ostáva v registri, kým neprejde krok 49. Backend, API ani databáza
sa nemenili.

| Nález | Commit | Čo sa zmenilo | Nové testy | Skúšobné pokazenia (test padol) |
| --- | --- | --- | --- | --- |
| 287 | `4f7a0169` | vstup modulu a kariet Obľúbených späť | `FavoritesModule.vstup.test.tsx` | vypnutý vstup modulu; test s „never“ |
| 288 | `9eb95cc5` | obal karty vo `FeedList.tsx` je `div` | +2 vo `FeedList.entrance.test.tsx` | pôvodný súbor; bez `initial={false}` |
| 289 | `44524a29` | nový `MobileSidebarDrawer.tsx` | `MobileSidebarDrawer.test.tsx` | nastavenie ignorované; vždy tmavé pozadie; vždy len prelínanie |
| 284 | `654a0271` | zástupky hlavičky v kostre Správ | `ConversationsListSkeleton.test.tsx` | tlačidlo aj v bočnom paneli; premenovaná značka; obrátená podmienka |
| 36 | `30f82277` | `dvh` pri fotkách a novom príspevku, 15 duplicitných `max-lg:`, ESLint | `fullscreen.viewportHeight.test.tsx` | odstránené `dvh` na každom z troch miest |
| OW-14 | `0d2be0c0` | `ProfileOfferCardWithHours.tsx` vo vyhľadávaní a Sledovaniach | `ProfileOfferCardWithHours.test.tsx` | bez obsluhy; otvorí sa aj bez zapnutého dňa; prázdna obsluha v hľadaní a v Sledovaniach |
| 283 | `1b4289f9` | obe sekcie ponúk začínajú v stave „načítava sa“ | `ProfileOffers.prveVykreslenie.test.tsx` | pred opravou padal |
| 185 | `29dae671`, `be97b14c` | nálezy 500 až 502, správa zmazaná | bez testov (len dokumenty) | – |

**Kontroly:** celé Jest 916 sád a 15 692 testov prešlo; `tsc --noEmit` bez chýb; ESLint na 32 zmenených súboroch frontendu
má rovnaké počty ako na `main` (len staré hlásenia); `npm run build` prešiel.

**Chromium** (produkčný build, vymyslené dáta, odpovede API nahradené; „mobil“ je emulácia telefónu, nie iPhone):

- 287: mobil sk a počítač en: karty sa animujú; so „Znížiť pohyb“ len prelínanie.
- 288: mobil sk a počítač en: zdieľaná karta sa animuje raz.
- 289: mobil: bez nastavenia panel príde zľava nad stmaveným pozadím; so „Znížiť pohyb“ sa nehýbe a pozadie je priehľadné.
- 284: mobil a počítač, sk aj en: posun prvého riadka po načítaní 0 px.
- OW-14: počítač sk aj en: okno hodín sa otvorí vo vyhľadávaní aj v Sledovaniach; mobilné vyhľadávanie funguje ako
  doteraz (výsledky Sledovaní mobil neukazuje).
- 283: mobil sk a počítač en: pri zdržanom načítaní sa prázdny stav neukázal.
- 36: veľká fotka v galérii cudzieho profilu 632 z 664 px (mobil) a 768 z 800 px (počítač); nový príspevok na mobile
  664 z 664 px; prihlásenie a registrácia bez vodorovného posunu; odstránené triedy len opakovali základné (porovnanie
  diffu).

**Dopad na E2E:** žiadny očakávaný (špecifikácie som len čítal, beh patrí Codexu): `mobile-settings-*` merajú panel cez
`[data-mobile-settings-scroll]` a bez „Znížiť pohyb“ sa štruktúra panelu nemení; `sharing-*` čakajú na
`feed-landed-post`, ktorý ostáva; kostru Správ, hodiny na počítači ani prázdny stav ponúk nekontroluje žiadna.

## 13. 185 – overenie R1 až R10 starej správy (len čítanie kódu)

| Riziko zo správy | Dnešný stav |
| --- | --- |
| R1 zápisy bez transakcie | vytvorenie a úprava ponuky, vytvorenie recenzie a žiadosti aj zmeny stavu žiadosti sú v transakcii; mazanie s kaskádou beží v transakcii Djanga; ostatné sú jeden zápis. Úprava profilu robí dva zápisy bez transakcie (profil a príznak ručne zmeneného mena), bez praktického dopadu – nezapisujem |
| R2 chýbajúci audit zápisov | pre obsah platí → 502 |
| R3 súbeh pri limite kariet | vyriešené zámkom; rovnaká chyba pri limite fotiek → 501 |
| R4 `SameSite` session cookie | nastavené výslovne |
| R5 OAuth bez transakcie | vytvorenie aj úprava účtu je jeden zápis |
| R6 IDOR pri stavoch žiadostí | dotazy filtrujú na prihláseného používateľa |
| R7 obnova hesla bez limitu | má `password_reset_rate_limit` |
| R8 token v logu | prvých 8 znakov neplatného alebo expirovaného overovacieho tokenu; na prístup nepoužiteľné, doplnené do opravy 500 |
| R9 CSRF cookie čitateľná z JS | zámer (frontend ju potrebuje) |
| R10 ošetrenie chýb | všeobecné odporúčanie bez konkrétneho miesta |

Mimo správy: auditný log pri úprave profilu zapisuje hodnoty polí (500, PRED NASADENÍM).

## 14. Kontrola po sebe (R103)

1. **Cesta používateľa:** všetky zmeny sú dosiahnuteľné: Obľúbené (srdce na Nástenke), Nastavenia (profil → Menu),
   kostra Správ (otvorenie Správ), hodiny (`/search` na počítači a výsledky Sledovaní), ponuky v profile, galéria ponuky,
   portfólia a správ, nový príspevok na mobile, prihlásenie a registrácia. V prehliadači okrem fotky v správe
   a portfóliu (test a čítanie kódu).
2. **Texty:** žiadne nové; existujúce preklady videné v Chromiu sk aj en.
3. **Chromium:** časť 12.
4. **Manuál (krok 49):** prejdený proti kódu: zdieľanie pod príspevkom otvára okno priamo; hodiny vo výsledkoch len na
   počítači; novú výšku veľkej fotky majú galéria ponuky, portfólio a správy (prehliadač fotiek na Nástenke má pevný rám).
5. **Hraničné vstupy a rovnaký vzor:** ponuka bez zapnutého dňa (nič sa neotvorí, test); pomalé načítanie (283, 284);
   „Znížiť pohyb“ (287, 289). Kostra pri 283 nemôže ostať visieť: obe sekcie načítanie vždy spustia a ukončia aj pri
   chybe (čítanie kódu). Rovnaký vzor: `90vh` bez `dvh` v 7 spodných oknách → nahlásené (503); počiatočný
   `isLoading=false` v Žiadostiach → `poznamky.md`, v prehliadači neoverené.
6. **Vlastný diff:** prečítaný celý aplikačný diff; nič na opravu.
7. **Ako je overené:** prehliadač: 287, 288, 289, 284, OW-14, 283, 36; test a čítanie kódu: fotka v správe a v portfóliu
   (36); len čítanie kódu: 185, OW-06 (produkčné nastavenia spustené s vymyslenými hodnotami); skutočný iPhone: nič
   (krok 49).

## 15. Kontrola PR 386 – štyri pripomienky (30. 12. 2026)

Codex a CodeRabbit mali pri [PR #386](https://github.com/toon2301/svap/pull/386) štyri pripomienky. Všetky som overil
proti zdroju a všetky platia. Nové čísla nálezov nedostávajú (limit piatich nových nálezov dávky K102 je využitý,
opravené sú v tej istej vetve). Rozhodnutia: R168 (popover na profile, jednorazová výnimka z limitu 500 riadkov na
3 riadky) a R169 (názvy dní aj v editoroch).

| Pripomienka | Overenie | Commit | Oprava | Nové testy | Skúšobné pokazenia (test padol) |
| --- | --- | --- | --- | --- | --- |
| Codex P2: úvodný stav v teste animácie Obľúbených je nestabilný | zopakované: 30 ms po vykreslení je opacita 0,044 namiesto 0 | `cbd98840` | test riadi čas framer-motion sám; overuje úvod, polovicu aj koniec | úprava `FavoritesModule.vstup.test.tsx` | bez vstupu modulu; bez vstupu kariet; nulová dĺžka; ignorované „Znížiť pohyb“ |
| CodeRabbit: okno hodín neriadi fokus, nemá rolu dialógu ani Escape | čítaním kódu | `01695a80` | existujúci `useFeedDialog` (pasca na fokus a Escape pre vrchnú vrstvu), rola `dialog` s názvom | `ProfileOpeningHoursMobileModal.pristupnost.test.tsx` (9) | bez `ref`; len pasca na fokus; bez roly a názvu |
| CodeRabbit: dni sú natvrdo po slovensky | platí v okne aj v popoveri na profile; rovnako v oboch editoroch (vlastné zoznamy dní, ich prekladové kľúče neexistujú) | `5d2fc8ed` | nový `lib/weekdayLabel.ts` (`Intl.DateTimeFormat`), editory používajú `HOURS_DAYS`; slovenské texty sú rovnaké ako doteraz | `OpeningHours.jazyky.test.tsx` (12), `ProfileOffersSection.hodiny.jazyky.test.tsx` (6) | pevné skratky; jazyk neodovzdaný; posunutý dátum; ostala poľská bodka; bez veľkého písmena; popover po slovensky a v otočenom poradí; editory po slovensky (3×) |
| CodeRabbit: chýba test so skutočným `LanguageProvider` | test karty mal vlastný `useLanguage` | `5d2fc8ed` | skutočný provider a `appLocale`, šesť jazykov | `ProfileOfferCardWithHours.jazyky.test.tsx` (12) | pozri vyššie |

**Kontroly:** celé Jest 920 sád a 15 731 testov prešlo; `tsc --noEmit` bez chýb; ESLint má v zmenených súboroch rovnaké
počty ako pred zmenou (staré: 2 chyby v okne hodín, 1 varovanie v mobilnom editore); `npm run build` prešiel. Test
animácie prešiel 20× bez záťaže a 10× popri záťaži procesora (commit `cbd98840`).

**Kontrola po sebe (R103):**

1. **Cesta používateľa:** okno hodín: vyhľadávanie a Sledovania na počítači, hodnotenia ponuky na počítači a detail
   karty v profile na mobile. Popover: vlastný aj cudzí profil firmy na počítači. Editory: úprava firemnej ponuky
   v „Ponúkam“ (počítač v dialógu, mobil na obrazovke popisu).
2. **Texty:** nové preklady netreba, názvy dní dáva `Intl`; overené so skutočným `LanguageProvider` a `appLocale` vo
   všetkých šiestich jazykoch.
3. **Chromium** (vývojový server, vymyslené dáta, odpovede API nahradené; „mobil“ je emulácia, nie iPhone):
   - okno (sk, en, pl; počítač aj mobil): fokus na „✕“, Tab ostáva v okne, Escape aj Enter na „✕“ ho zavrú a fokus sa
     vráti na tlačidlo; pri myši ani dotyku nepribudol viditeľný rámik; v slovenčine je karta okna pixelovo rovnaká
     ako pred zmenou;
   - editory (všetkých šesť jazykov; počítač 1280 px, mobil 390 a 320 px): názvy sa zmestia a nič sa neoreže; na mobile
     majú polia času vo všetkých jazykoch rovnakú šírku;
   - popover na profile (počítač): skratky podľa jazyka, odstup od časov rovnaký ako po slovensky.
   - Vidno jedno kozmetické zhoršenie: na počítači so šírkou 1024 až 1440 px posunie dlhší názov polia času v riadku
     o 2 px (en, de) až 6 px (pl, pondelok). Zarovnanie by menilo šírku stĺpca aj v slovenčine, preto som ho nemenil.
4. **Manuál (krok 49):** doplnené dni v okne a editore a klávesnica; prejdené proti kódu.
5. **Hraničné vstupy a rovnaký vzor:** okno bez zapnutého dňa (test); poradie kľúčov od servera (test); iné časové
   pásma (test spustený v `Pacific/Kiritimati` a `Pacific/Pago_Pago`). Nájdené mimo pripomienok a len nahlásené
   v `poznamky.md`: hodnotenia na mobile nemajú tlačidlo hodín; `sections/OpeningHoursSection.tsx` nikto nepoužíva.
6. **Vlastný diff:** prečítaný celý; doplnené docstringy k zmeneným funkciám (v `ProfileOffersSection.tsx` nie, výnimka
   platí len na 3 riadky).
7. **Ako je overené:** prehliadač: okno, editory, popover; test so zapojením ako v produkcii: jazyky a prístupnosť;
   test v jsdom s riadeným časom: animácia; len čítanie kódu: dve poznámky z bodu 5; skutočný iPhone: nič (krok 49).

**Dopad na E2E:** žiadny očakávaný. `search-mobile-cards.spec.ts` (riadky 179–197) na mobile otvorí a zavrie okno
otváracích hodín; názvy dní nekontroluje (spresnené 31. 12., časť 16).

**Ďalšia kontrola: treba** – mení sa správanie okna (klávesnica, fokus) a texty v rozhraní vo viacerých súboroch (R81).

## 16. Druhá kontrola PR 386 (31. 12. 2026)

CodeRabbit mal na commite `175ab301` tri menšie pripomienky (dve vlákna), Codex závažné problémy nenašiel. Všetky tri
platia a týkajú sa len dokumentácie; aplikačný kód sa nemenil.

| Pripomienka | Overenie | Oprava |
| --- | --- | --- |
| tvrdenie, že E2E testy otváracie hodiny nekontrolujú, je nesprávne | `search-mobile-cards.spec.ts` okno na mobile otvára a zatvára; moje hľadanie ho prehliadlo | opravené v časti 9 aj 15 |
| krok 49 nevyžaduje všetkých sedem dní | popover aj okno vypisujú len zapnuté dni | doplnená podmienka |
| krok 49 má zlý príklad zhrnutia | dni s rovnakým časom idú do jedného rozsahu | „Mon–Sun“, po slovensky „Po–Ne“ |

**Dopad na E2E (spresnený):** kroky uvedeného testu s rovnakými lokátormi prešli v Chromiu (rozmery iPhonu, napodobnené
API): otvorí sa jedno okno, fokus je na „Zavrieť“, po zavretí ostane detail ponuky. Samotný test (WebKit proti Railway)
som nespúšťal; patrí Codexu.

### 16.1 Potvrdená chyba bez čísla: zhrnutie hodín spája aj nesúvislé dni

- **Čo sa deje:** `buildSummary` zatvorený deň preskočí a ďalší deň s rovnakým časom pripojí k predošlej skupine.
- **Reprodukcia (Chromium, počítač aj emulovaný mobil, po slovensky, vymyslené dáta):** pondelok a streda 08:00–16:00,
  utorok zatvorený → „Po–St: 08:00–16:00“. Po rýchlom nastavení „Po–Pi 8:00–16:00“ a vypnutí utorka ostane
  „Po–Pi: 08:00–16:00“.
- **Z kódu (neskúšané):** zapnutý len pondelok a nedeľa s rovnakým časom → „Po–Ne“, teda celý týždeň.
- **Dotknuté miesta:** `skillDescriptionModal/OpeningHoursModal.tsx` (počítač) a `OpeningHoursContent.tsx` (mobil),
  dve kópie tej istej logiky. Iné miesto rozsahy netvorí (hľadané vo `frontend/src` a `backend`).
- **Dopad:** firma pri nastavovaní hodín vidí zatvorený deň ako otvorený, vo všetkých jazykoch. Zákaznícke zobrazenia
  vypisujú dni po jednom a sú správne; zhrnutie sa neukladá ani neposiela.
- **Pôvod:** logika je už na `main`; K102 zmenila len názvy dní.
- **Evidencia:** predtým neevidované (hľadané v dátach zoznamu, poznámkach a kartách). Číslo nedostal: K102 má päť nových
  nálezov (499–503) a nejde o HNEĎ (`POSTUP.md`, časť 6). Záznam je v `poznamky.md`. Návrh zaradenia: PRED NASADENÍM,
  dopad stredný, zložitosť S.
- **Návrh opravy (neimplementovaný):** logiku presunúť do jednej čistej funkcie v novom súbore
  `skillDescriptionModal/openingHoursSummary.ts` a použiť ju v oboch editoroch; zatvorený deň skupinu ukončí. Výstup
  „Po: 08:00–16:00, St–Pi: 08:00–16:00“ je doterajší formát, len pravdivý. Spojenie čiarkou („Po, St–Pi“) by bol nový
  formát a rozhodoval by o ňom majiteľ (R49).
- **Regresné testy:** funkcia: zatvorený deň v strede; len pondelok a nedeľa; celý týždeň („Po–Ne“); len víkend
  („So–Ne“); iný čas v strede; žiadny deň; poradie kľúčov od servera. Oba editory so skutočným `LanguageProvider`
  (sk, en): po vypnutí utorka sa zhrnutie zmení. Skúšobné pokazenie: bez ukončenia skupiny testy padnú.

**Ďalšia kontrola: netreba** – zmena je len v dokumentácii, bez zmeny správania (R81).
