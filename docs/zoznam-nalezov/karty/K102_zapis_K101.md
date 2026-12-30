# K102 – uzavretie K101 a návrh K102 (287, 288, 289, 284, 36, OW-14)

Stav k 30. 12. 2026. Aplikačný kód sa nemenil, toto je len návrh. Príčiny sú overené čítaním kódu na `main`
`e0e23bde`, pri 284 aj náhľadom v Chromiu (dočasná kópia frontendu mimo repozitára, vymyslené dáta, po náhľade
zmazaná).

## 1. Uzavretie K101

- [PR #385](https://github.com/toon2301/svap/pull/385) je zlúčený (`e0e23bde`) a nasadený, CI na `main` prešlo.
- Krok 48: 489 a 92 prešli, 319 prešiel a je hotový. 287 je otestovaný a rozhodnutý (R166: vrátiť animáciu
  Obľúbených).
- Redizajn okien zdieľania a nového príspevku je zapísaný ako č. 499. Kód sa preň nemení, kým neschváliš vizuálne
  návrhy.
- Podrobnosti sú v karte K101, časť 11.

## 2. Stav zoznamu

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
  `feed-landed-post` ostáva a na kostru Správ ani na otváracie hodiny špecifikácie nesiahajú.

## 10. Na schválenie

1. **Jadro:** 287, 288, 289 (variant A), 284 (variant A), 36 a OW-14 (variant A).
2. **Prídavky:** pridať 185 (variant A alebo B) a 283 (s výnimkou)?
