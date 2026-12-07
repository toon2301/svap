# K77: chyby Nástenky (príspevky, komentáre, úpravy, označenia, zdieľanie) majú kód a preklad: časť 5B nálezu 385

**Vetva:** `K77` z `main` `b8424a51` (po PR #360). **Agent:** Claude. **Zadanie:** majiteľ 7. 12. 2026: schválil K77 v navrhovanom rozsahu (len časť 5B nálezu 385; bez zmeny vzhľadu a bez výnimky z pravidla 500
riadkov; nález 385 sa nezatvára), potvrdil, že ručný test nálezu 414 prešiel na počítači aj mobile a že nálezy 410, 411 a 412 sa ručne netestovali, lebo sa nedajú bežne vyvolať (zápis je opravený v commite
`39ad2c53`), a požiadal o dôkladnosť a o dodržanie schváleného rozsahu. PR otvára a zlučuje majiteľ.

**Stav k 7. 12. 2026:** časť 5B (chyby Nástenky majú kód a preklad) je hotová a zapísaná v poznámke nálezu 385 (blok „STAV 5. OBLASTI“) a v denníku zmien. Nález 385 ostáva otvorený (zatvorenie je v K81 so
súhlasom majiteľa). Žiadny nový nález sa nezapísal; čo K77 zistil pre ďalšie časti, je v časti 4. Ručný krok po nasadení je **krok 26** manuálu `sablony/dymovy_test.md` (posledný commit vetvy). Vetva čaká na
zlúčenie a ručný test; `zapis.py zlucene` a `rucny-test` pre ňu zatiaľ nefungujú (časť 3, bod 9, a časť 7).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časť 2, ako sa v prostredí pracuje (dopĺňa karty K75 a K76); časť 3, čo je spoločné pre viac častí; časť 4, kam sa 385
posunul a čo K77 zistil; časť 5 je kontrola po sebe (R103); časť 6 dopad na E2E; časť 7 čo sa robí ručne po nasadení a čo robí ďalší agent.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | zápis po K76 | zlúčenie PR #360, ručný test K76 (414 prešiel; 410 až 412 netestované), štart K77 | pokyn majiteľa | zoznam | `b87ef92b`, `39ad2c53` | hotovo, už nahrané |
| 1 | 5B (server) | nový `accounts/feed_api_errors.py` (185 r.) a pohľady Nástenky (`feed_posts.py`, `feed_comments.py`, `feed_edits.py`, `feed_tags.py`, `feed_interaction_helpers.py`) posielajú popri texte `error_code` (pri čísle aj `error_params`); 26 nových kódov `feed_*`; katalógy `apiErrors` 159 → 185 kľúčov vo všetkých šiestich jazykoch; stráž kódov má súbory Nástenky (oblasť 5: 8 → 34 kódov); 42 nových testov v 4 súboroch | schválený rozsah K77 | poznámka 385, blok „STAV 5. OBLASTI“ | `5bcaf355` | hotovo |
| 2 | 5B (frontend) | nový `feedServerErrorMessage.ts` (23 r.) a päť miest, ktoré ukazujú text servera: nový príspevok (`FeedPostComposerForm.tsx`), zdieľanie (`FeedShareDialog.tsx`), nový komentár, odpoveď a úprava komentára (`useFeedCommentMutations.ts`); testy so skutočným jazykom | schválený rozsah K77 | poznámka 385 | `b4d433fd` | hotovo |
| – | zápis a karta | `zapis.py zmena` (denník), fronta (385 na K78 až K81), blok stavu v poznámke 385, táto karta | | zoznam | commit „Zoznam: …“ | hotovo |
| 3 | manuál | `sablony/dymovy_test.md`: nový podmienený krok 26 „Len po dávke K77“ a oprava jednej vety v kroku 25 | | krok 26 | posledný commit vetvy (`git log -1 --format=%h -- docs/zoznam-nalezov/sablony/dymovy_test.md`) | musí ostať posledný |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit (server a frontend sú dva); prvý riadok najviac 72 znakov, po slovensky (`K77: …` pre kód, `Zoznam: …` pre zápisy,
`Manuál: …` pre manuál); manuálny krok je POSLEDNÝ commit dávky; agent len `git push -u origin K77` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho` (globálny prepínač
pred podpríkazom), potom ostro, výstup presmerovať do súboru a čítať návratový kód (0 až 3; pri rúre `| tail` sa kód stratí), nakoniec `build.py` a `build.py --check`.

**Rozhodnutia majiteľa, o ktoré sa dávka opiera:** R96 a R98 (postup pre všetky oblasti nálezu 385: `error_code` popri texte, `error_params` pri texte s číslom, preklad na frontende cez katalógy `apiErrors`, texty bez
názvov polí) a pokyn z 7. 12. 2026 (rozsah K77 podľa návrhu). Vzhľad sa podľa R49 nemenil.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) nový pomocník `feedServerErrorMessage(error, fallback)` namiesto `getApiErrorMessage`: ten číta aj `detail`, `message` a správu výnimky, takže by pri výpadku siete alebo odpovedi brány ukázal technickú anglickú
vetu; pomocník berie len `error` a `error_code` a inak ponechá doterajší záložný text akcie;
(b) poradie textu: preklad podľa `error_code` v jazyku rozhrania, inak `error` zo servera (starší server bez kódu), inak záložný text akcie;
(c) starší kód `code` ostáva vedľa nového `error_code` pri odpovediach, ktoré ho už mali (`caption_required`, `text_required`, `reply_*`, `max_length`, `shared_source_*` a ďalšie); pri odpovedi, ktorá ho nemala, sa
nepridáva (`feed_error_response(..., legacy_code=...)`);
(d) 26 nových kódov má predponu `feed_`; stavy odpovedí sa nemenili (401: jeden, 403: štyri, 404: päť, 400: šestnásť);
(e) texty chýb majú diakritiku a tykanie ako inde v aplikácii; bez názvov polí a parametrov (R98): tri vety „Chyba shared_offer_id.“, „Chyba shared_portfolio_item_id.“ a „Chyba shared_feed_post_id.“ sú jedna veta
„Chýba zdieľaný obsah.“ (`feed_shared_source_required`);
(f) chyby modelu (`ValidationError`) sa mapujú podľa staršieho kódu len pre tie, ktoré API vie vyvolať (limit textu komentára a príspevku, chýbajúci rodič odpovede, odpoveď na odpoveď, blokované označenie a limit
označených); ostatné (`reply_self_reference`, `reply_would_nest_existing`, `reply_post_mismatch`, fotky pri zdieľanom príspevku, `_SHARED_SOURCE_LOCKS`) vyvolá len priamy zápis do modelu, nie požiadavka: ostávajú
bez kódu a bez prekladu, odpoveď je taká ako doteraz (`_unmapped_validation_error_response`);
(g) `SHARE_REASON_MESSAGES` (texty dôvodov zdieľania) pohľad nikdy nevráti: vždy ide jedna všeobecná odpoveď `feed_shared_source_missing`, aby sa nedali zisťovať cudzie ID; nemenil som ich;
(h) tri kódy s číslom (`feed_comment_text_too_long`, `feed_post_text_too_long`, `feed_tag_limit_reached`) posielajú `error_params` (`{max}`: 500 z `MAX_TEXT_LENGTH`, najviac označených z `MAX_FEED_POST_TAGS`);
(i) nový súbor `feed_api_errors.py` namiesto dopisovania do veľkých `feed_posts.py` (438 r.) a `feed_comments.py` (322 r.), aby sa dodržalo pravidlo malých súborov;
(j) formát: nové backendové súbory sú v tvare `black` pri 88 stĺpcoch (`pyproject.toml`); staré súbory majú zmiešaný štýl, preto menené riadky držia lokálny štýl a `black` v nich hlási rovnaké rozdiely ako na `main`
(`feed_posts.py` dokonca o dvanásť riadkov menej).

## 2. Ako sa pracuje v prostredí

Platí časť 2 kariet `K75_opravy_po_rucnom_teste_K74.md` a `K76_oprava_412_411_410_a_5A.md` (recept na backend, Jest a skúšku v prehliadači). Doplnky z K77:

- **Celé behy:** backend `cd backend && <venv>/bin/python -m pytest -o addopts= -p no:cacheprovider -q` (asi 147 s), frontend `npx jest --coverage=false` (asi 131 s; vypíše varovanie, že sa pracovný proces
  nezastavil riadne, a všetky testy prejdú; príčinu som nezisťoval), `npx tsc --noEmit`, `npm run check:missing-translations`, `npm run check:translation-quality`, `npm run check:used-translation-keys`;
  testy zoznamu `<venv>/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=` (asi 140 s, na pozadí).
- **Beh na pozadí:** oznámenie „completed“ patrí len spúšťaču; či test skončil, ukáže log (riadok `KONIEC rc=` na konci súboru) alebo `ps`. Harness blokuje `sleep` v popredí: čakať cez Monitor alebo `run_in_background`.
- **Lint a formát:** `ruff check` na zmenených súboroch bez nálezu. `black` číta `pyproject.toml` (88 stĺpcov): nové súbory prechádzajú; staré súbory sa porovnávajú s `main` (počet riadkov v `black --diff` zo
  `git show <rev>:<cesta>` cez `--stdin-filename`), nemá pribudnúť nový rozdiel. Frontend nemá Prettier, len ESLint (`eslint.config.mjs`).
- **Zámerné zásahy** (skúšobné pokazenia) sa robia v kópii MIMO repozitára, nikdy v pracovnom strome: zoznam `(názov, súbor, pôvodný text, nový text)` s kontrolou, že sa text nachádza presne raz, cielené testy,
  obnova súboru a na konci beh na nezmenenej kópii. K77 mal 117 zásahov na serveri a 21 vo frontende (časť 5, bod 7). Pozor: skúška v prehliadači na starom kóde sa robila v pracovnom strome (súbory z `main`
  cez `git checkout b8424a51 -- <cesty>`, potom `git checkout HEAD -- <cesty>`); po nej musí `git status` ukázať len zámerné zmeny.
- **Skúška v prehliadači** (postup z kariet K75 a K76: Chromium z `/opt/pw-browsers/chromium`, Django na SQLite mimo repozitára, `next dev`). Pasce zistené v K77:
  1. Nástenka je na `/dashboard` (nie `/dashboard/feed`).
  2. `next dev` sa musí otvárať cez `localhost:3000`, nie `127.0.0.1`: pre iný origin blokuje `/_next/hmr` a stránka sa nevykreslí.
  3. Úvodná prehliadka (onboarding) prekrýva stránku: skúšobným účtom nastaviť `mobile_onboarding_status` a `desktop_onboarding_status` na `skipped`.
  4. **Vývojárske prvky prekrývajú dolné rohy mobilu:** TanStack Query Devtools (palma vpravo dole; `components/providers.tsx:141`, len pri `NODE_ENV === 'development'`, vypne ich
     `NEXT_PUBLIC_HIDE_REACT_QUERY_DEVTOOLS=true`) a indikátor `next dev` (vľavo dole). Zachytia kliknutie na ikonu odoslania komentára a na „Zdieľať“ v okne zdieľania; skúška na mobile potom vyprší na časovom
     limite kliknutia. V produkcii tieto prvky nie sú; skript ich skrýva CSS (`.tsqd-open-btn-container`, `nextjs-portal`).
  5. `next dev` vytvorí nesledovaný súbor `frontend/AGENTS.md`: nepatrí do vetvy, pred commitom ho zmazať.
  6. Django server beží s `--noreload`: po zmene kódu ho treba reštartovať.
  7. Naraz len jeden skript: každý scenár začína upratovaním skúšobných dát. Oznámenie (toast) žije asi 5 s, preto skript zbiera všetky ukázané texty počas čakania, nielen stav na konci.
  8. Výpis skriptu: len áno/nie, stavy, počty, časy a druh ukázaného textu; texty sa porovnávajú v skripte (zhoda s katalógom a so zoznamom starých textov).
  9. **Zoznam komentárov sa obnovuje každých 8 s** (`useFeedCommentsPolling.ts`): zmazaný komentár z neho zmizne aj s poľom odpovede alebo úpravy. Skript preto klikne hneď po zmazaní; ak čaká dlhšie než 8 s,
     pole zanikne (v kontrole na starom kóde sa to ukázalo ako „text v poli ostal NIE“ len preto, že skript čakal na preklad, ktorý neprišiel). Playwright má každú stránku stále viditeľnú, takže prepnutie záložky
     skrytú stránku nevyvolá: skrytie sa simuluje prepísaním `document.visibilityState` a udalosťou `visibilitychange` (kód obnovy číta práve to).
 10. Kontrolu s `OBNOVA=1` (scenáre `odpoved_po_obnove`, `odpoved_skryta_zalozka`, `uprava_skryta_zalozka`, `komentar_pod_zmazany_po_obnove`, `zdielanie_po_obnove`, `nahlasenie_po_obnove`) a hlavnú maticu spúšťaj osobitne.

## 3. Spoločné pasce (viac častí naraz)

1. **Katalóg a pevné počty kľúčov.** Každý nový kľúč `apiErrors.*` ide do všetkých šiestich katalógov v tom istom commite a upraví sa pevný počet v `contexts/__tests__/apiErrorsCatalogs.auth.test.ts` (riadok 71) a
   `apiErrorsCatalogs.photos.test.ts` (riadok 47; počet je aj v texte `it(…)`). K77: 159 → 185 (26 kódov `feed_*`), v `sk.json` je po K77 4 703 kľúčov. Trojica kódov s `{max}` je aj v `apiErrorsCatalogs.test.ts`.
   Päť nových prekladov pri každom kľúči (cs, pl, en, de, hu) píše agent a čakajú na rodených hovorcov (nález 176): po K77 je to 170 nových prekladov v 5. oblasti (K76: 40, K77: 130).
2. **Stráž kódov chýb** (`backend/accounts/test/test_api_error_codes_catalogs.py`) číta zdroje oblastí stromom `ast`. Súbory Nástenky sú v `SUBORY_OBLASTI_5` (`feed_api_errors.py`, `feed_posts.py`, `feed_comments.py`,
   `feed_edits.py`, `feed_interaction_helpers.py`, `feed_tags.py`) a test pevne kontroluje množinu kódov oblasti 5 (po K77 34 kódov: 47, 42, 22, 32 a 34 v oblastiach 1 až 5). Skener teraz číta aj volanie
   `feed_error_response(text, kód, …)`. Pri pridaní kódu upraviť aj túto množinu.
3. **Dva kódy v jednej odpovedi.** `error_code` je nový kód pre frontend; `code` je starší kód, ktorý odpoveď nesie už dnes a ostáva len tam, kde už bol (technické rozhodnutie (c)). Frontend `code` nečíta.
4. **`JsonResponse` zapisuje diakritiku ako escape-sekvenciu Unicode** (pozri K76, bod 3): test, ktorý hľadá text v bajtoch odpovede, nič nenájde; telo sa číta ako JSON. Týka sa to len `JsonResponse`; pohľady Nástenky používajú
   `Response` z DRF a testy `test_api_error_codes_feed*.py` čítajú `response.data`.
5. **Limit 500 znakov má dve miery.** Pole v rozhraní počíta jednotky UTF-16 (`text.length`), server kódové body: emoji (dve jednotky, jeden kódový bod) sa v rozhraní započíta za dva znaky, takže je rozhranie
   prísnejšie a serverová chyba „príliš dlhý text“ je z rozhrania nedosiahnuteľná (overené v prehliadači len zmenou tela požiadavky). Nie je to chyba; ak sa niekedy zjednotí miera, pozri `MAX_TEXT_LENGTH` a
   `FEED_COMMENT_MAX_LENGTH`.
6. **Veľkosť súborov:** všetky produkčné súbory zmenené v K77 majú pod 500 riadkov (najväčšie `feed_posts.py` 438 a `FeedPostComposerForm.tsx` 384); nové testové súbory majú najviac 389 riadkov; staré testové súbory
   sa menili len minimálne (pevné počty kľúčov a stráž kódov: `test_api_error_codes_catalogs.py` má 456 r.). Do `feedApi.ts` (545 r.) sa nezasahovalo.
7. **Limit zápisu:** poznámka nálezu 385 má 18 822 znakov (strop 20 000, `NAJVIAC_ZNAKOV`). Nepridávať doplnok: nahradiť len vety medzi `STAV 5. OBLASTI` a `KONIEC STAVU 5. OBLASTI` a podrobnosti písať do karty
   dávky a do denníka (`zapis.py zmena`). Do K81 ostáva asi 1 100 znakov.
8. **Znaky Unicode pri zápise súborov cez nástroje:** pozri kartu K75, časť 3, bod 8 (escape-sekvencia v parametri nástroja sa môže zmeniť na skutočný znak; po zápise skontrolovať zdroj).
9. **Medzera v `zapis.py` pre dávku s časťou nálezu.** `zapis.py zlucene --vetva K77` aj `rucny-test --vetva K77` skončia s návratovým kódom 2, lebo fungujú len pre nález uzavretý s danou vetvou (`hotove`) a K77
   žiadny nález neuzavrela (385 ostáva otvorený). Zlúčenie a ručný test K77 sa preto zapíšu cez `zapis.py zmena` (denník) a úpravou bloku „STAV 5. OBLASTI“ v poznámke 385 (postup „Dokončená časť 5. oblasti“,
   `karty/K75_podklady_oblast5.md`, časť 9, bod 4); podrobne v časti 7. Úprava skriptu je mimo K77 (zasahuje do postupu v `POSTUP.md`), preto je len nahlásená.

## 4. Nález 385 po K77 a čo K77 zistil pre ďalšie časti

Stav častí 5. oblasti (plné znenie v `karty/K75_podklady_oblast5.md` a v poznámke nálezu 385): **5A hotová (K76)**, **5B hotová (K77; čaká na zlúčenie a ručný test)**, 5E čaká (K78), 5D čaká (K79; najprv otázka
o výnimke z pravidla 500 riadkov), 5J, 5G a 5H čakajú (K80), výnimky (5C, 5F, 5I, 5K), 5L, 5M a zatvorenie nálezu (K81; zatvorenie len po súhlase majiteľa). Fronta: položka 385 je na K78 až K81.

Čo K77 zistil, čo sa týka ďalších častí (nezmenené, len nahlásené):

- **Chyby modelov bez kódu:** `reply_self_reference`, `reply_would_nest_existing`, `reply_post_mismatch`, fotky pri zdieľanom príspevku (`feed_image(s)_on_shared_post`) a `_SHARED_SOURCE_LOCKS` API nevie vyvolať
  (vyvolá ich len priamy zápis do modelu). Ostávajú bez kódu; test `test_chyby_ktore_api_nevie_vyvolat_ostavaju_bez_kodu` ich drží v tom, aké boli. Ak by sa niekedy dali vyvolať cez API, treba kód a preklad.
- **`SHARE_REASON_MESSAGES`** (`services/feed_share_visibility.py`) sa nikdy neukážu: pohľad ich zlučuje do jednej odpovede (technické rozhodnutie (g)). Mŕtvy text, nemenený.
- **`feed_uploads.py` (5C)** sa nemenil: podľa mapovania text používateľ nevidí (ukážu sa len názvy súborov). Chyby nahrávania fotiek na Nástenke spadnú medzi výnimky v K81.
- **Označenie blokovaného používateľa** je z rozhrania nedosiahnuteľné (výber ho nepovolí) a blokovanie je symetrické (test v oboch smeroch); text sa dá vyvolať len súbehom (blokovanie po výbere) alebo zmenou
  požiadavky.
- **Pri nahlásení zmazaného príspevku** sa po 5B ukazuje „Príspevok nebol nájdený.“ („Post not found.“); v K76 to bola výnimka (text bez diakritiky, potvrdené v prehliadači). Krok 25 manuálu som upravil.
- **Obnova zoznamu komentárov:** otvorený zoznam komentárov sa obnovuje každých 8 s (`useFeedCommentsPolling.ts`, `COMMENTS_POLL_INTERVAL_MS`), kým je stránka viditeľná a používateľ bol v posledných 5 minútach aktívny;
  obnova (`mergeComments`) nahradí zoznam serverovým, takže zmazaný komentár z neho zmizne aj s poľom odpovede či úpravy a nič sa neodošle (nie je to chyba). Chyba „komentár nebol nájdený“ sa preto z rozhrania dá
  vyvolať len do približne 8 s po zmazaní alebo pri skrytej stránke (obnova vtedy nebeží); zmazaný príspevok sa z karty neodstráni (obnova počtov pri 404 mlčí). Chybu v kroku 26 som kvôli tomu označil ako nepovinnú
  a náročnú na načasovanie. Pôvodná verzia karty a manuálu tvrdila opak (zmazaný komentár ostane v zozname): oprava je z čítania kódu `mergeComments` a z merania v Chromiu (zmizol za 6,6 s). Nezmenené, nahlásené.
- **Starý test s mockom starého textu:** `FeedPostCard.interactions.test.tsx` (r. 373 a 382) má vymyslenú odpoveď „Tento prispevok si uz nahlasil.“; nemenil som ho (nejde o skutočný server).
- **Zdieľanie:** chyba zdieľania neexistujúceho alebo neviditeľného zdroja je zámerne jedna a tá istá odpoveď (nedá sa z nej zistiť, či zdroj existuje).
- **Ostatné moduly s čítačom `error` zo servera** (správy 5D, obľúbené 5E) sú v časti 4 karty K76 a v podkladoch 5. oblasti; K77 ich nemenil.
- **Čakajúce otázky pre majiteľa** (kladú sa pri probléme, R93): výnimka z pravidla 500 riadkov pre správy (5D; `messagingApi.ts` 542 r., `conversation_views.py` 504 r.), chyby profilovej fotky (5L, R99 (1) a (2)),
  R12 (2FA, 5M), text hlášky `name_invalid_characters` (nespomína apostrof a bodku), otázka 5 návrhu K76 (pravidlo o celom Jeste v `POSTUP.md`) a zatvorenie nálezu 385.

## 5. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

Pri každom bode je uvedené, ako je overené: **prehliadač** (Chromium; mobil 390 × 844 s dotykom alebo počítač 1280 × 900; nie skutočný iPhone), **skutočný iPhone** (len ručný test majiteľa), **test so zapojením
ako v produkcii** (Jest alebo pytest) alebo **len čítanie kódu**. Čo nie je overené, je tak aj nazvané. Mobilné zobrazenie v Chromiu nenahrádza skutočný iPhone.

1. **Cesta používateľa pred kódom.** Nástenka ukazuje používateľovi text servera na piatich miestach: nový príspevok, zdieľanie, nový komentár, odpoveď a úprava komentára (čítanie kódu: `grep` na `data?.error`,
   `.detail` a `getApiErrorMessage` v `components/dashboard/modules/feed` a `lib/feedApi.ts` nenašiel nič iné). Pred K77 to bola slovenská veta bez diakritiky aj v angličtine (napríklad „Zdielany obsah nie je
   dostupny.“). Dosiahnuteľné (prehliadač, lokálny skutočný backend): zdieľanie a nahlásenie príspevku, ktorý medzitým zmizol, a komentár pod zmazaný príspevok (zmazanie v druhom okne; príspevok ostáva v prvom okne aj po
   dlhšom čakaní), a s obmedzením aj odpoveď na zmazaný komentár a jeho úprava (zoznam komentárov sa obnovuje každých 8 s a zmazaný komentár zo zoznamu zmizne, takže chyba prichádza len do približne 8 s po zmazaní
   alebo pri skrytej stránke; časť 4). Z rozhrania nedosiahnuteľné: príliš dlhý text príspevku a komentára (rozhranie ho neodošle), označenie blokovaného používateľa a prázdny komentár (tlačidlo je zakázané), 403 pri
   úprave a zmazaní cudzieho obsahu (tlačidlá sa nezobrazia), odpoveď na odpoveď, neplatný odkaz na ďalšie odpovede, neplatný typ príspevku a zdieľanie dvoch zdrojov: tieto sa vyvolali zmenou tela požiadavky
   (len dva z nich, dlhý text a blokované označenie) alebo ich kryjú len testy.
2. **Testy so skutočným jazykom.** Nové frontendové testy, ktoré ukazujú text, bežia s `jest.unmock('@/contexts/LanguageContext')`, `LanguageProvider` a uloženým `appLocale`: `FeedPostComments.chybaServera`
   (komentár, odpoveď a úprava × 6 jazykov × kódy, neznámy kód, chyba bez kódu, zmiznutý príspevok 404, 403 a 410), `FeedPostComposerForm.chybaServera` (6 jazykov × kódy nového príspevku, výpadok siete, `detail`
   bez textu), `FeedShareDialog.chybaServera` (6 jazykov × kódy zdieľania, 404 bez textu, výpadok siete, 429 s `detail`), `feedServerErrorMessage.test.ts` (poradie prekladu, textu a záložného textu,
   chyby bez použiteľného textu) a `apiErrorsCatalogs.feed.test.ts` (26 kódov × 6 jazykov: neprázdny text, `{max}` práve pri troch kódoch, pevné znenie, žiadny cudzí preklad rovnaký ako slovenský, žiadne dva
   kódy s rovnakým textom). Očakávané texty sú pevné, nie odvodené z kódu. Označenie: test so zapojením ako v produkcii. Backend: 42 nových testov (`test_api_error_codes_feed*.py`) kontroluje pre každý kód
   stav, `error_code`, text so slovenským katalógom, `error_params` a starší `code`, vrátane úspešných ciest bez chyby.
3. **Vlastná kontrola v Chromiu** (prehliadač, nie iPhone). Proti lokálnemu skutočnému backendu (Django na SQLite, `next dev`), počítač (1280 × 900) aj mobil (390 × 844 s dotykom), slovensky aj anglicky: 15
   scenárov × 4 = 60 skúšok, **60 z 60 v poriadku** (beh 325 s). Skript je v scratchpade mimo repozitára; jeho zásady sú v časti 2.
   - Bežné cesty (komentár, odpoveď, úprava komentára, nový príspevok, zdieľanie): uložia sa bez chyby a bez oznámenia o chybe.
   - Chyby so skutočnou odpoveďou servera (skript zmaže obsah cez ORM medzi načítaním stránky a akciou, ako druhé okno, a hneď klikne): odpoveď na zmazaný komentár (404 `feed_reply_parent_missing`; text v poli
     ostane), úprava zmazaného komentára (404 `feed_comment_not_found`), zdieľanie zmazaného príspevku (400 `feed_shared_source_missing`; okno ostane otvorené), nahlásenie zmazaného príspevku (404
     `feed_post_not_found`) a komentár pod zmazaný príspevok (veta „príspevok nie je dostupný“ ako doteraz).
   - Chyby, ktoré rozhranie nedovolí vyvolať, sa vyvolali zmenou tela požiadavky (`page.route`): komentár a príspevok dlhší ako 500 znakov (400, v oznámení „… 500 …“) a označenie blokovaného používateľa (400
     `feed_tag_blocked`). Výpadok siete (zrušená požiadavka): záložný text akcie, nie anglická veta knižnice.
   - V každej chybovej skúške: v oznámení presne preklad kódu v jazyku rozhrania, žiadny iný text ani oznámenie (skript počíta aj ostatné texty: 0), žiadny záložný ani starý text, stav aj `error_code` odpovede sedia.
   - **Skúšky obnovy komentárov** (spustené s `OBNOVA=1`, lebo sa zistilo, že sa zoznam komentárov obnovuje každých 8 s): zmazaný komentár zmizol zo zoznamu aj s poľom odpovede za 6,6 s (počítač, slovensky). Pri simulovanom
     skrytí stránky (prepísanie `document.visibilityState`, lebo Playwright má každú stránku stále viditeľnú) a odoslaní hneď po návrate prišla preložená chyba pri odpovedi aj pri úprave (4 z 4: počítač, slovensky a
     anglicky). Zdieľanie, nahlásenie a komentár pod príspevok, ktorý sa zmazal 12 s predtým, prešli rovnako ako hneď (12 z 12: počítač aj mobil, slovensky aj anglicky); zmazaný príspevok sa z karty neodstráni.
   - **Kontrola na starom kóde** (súbory z `main`, backend aj frontend; len počítač, slovensky a anglicky): z 30 skúšok **16 prešlo a 14 neprešlo**. Prešlo 10 bežných ciest (5 × 2 jazyky) a 6 skúšok, ktoré sa dávkou
     nemenia (komentár pod zmazaný príspevok a výpadok siete pri komentári a zdieľaní). Neprešlo 7 skúšok v každom jazyku a v každej chýbal v odpovedi servera `error_code`: v odpovedi na zmazaný komentár, úprave
     zmazaného komentára, zdieľaní a nahlásení príspevku, ktorý zmizol, ukázalo rozhranie starý text bez diakritiky aj v angličtine (4 × 2); pri príliš dlhom komentári a príspevku a pri označení blokovaného
     používateľa neukázala angličtina preklad, ale vetu z modelu po slovensky (3 × 1; pri označení skript potvrdil zhodu so slovenským katalógom, pri dvoch dlhých textoch ide podľa kódu `text_limits.py` o slovenskú
     vetu s dosadeným číslom), kým slovenčina ukázala vetu zhodnú s novým prekladom (starý server posielal rovnaký text), takže ich od nového kódu v slovenčine odlišuje len chýbajúci `error_code`. Skript som pri tejto
     kontrole opravil: zoznam starých textov mal riadky v úvodzovkách, takže sa „starý text“ nikdy nezhodoval; po oprave sa starý text pozná a kontrola prebehla znova celá. Pri prvom behu na starom kóde sa pole odpovede
     po 8 s čakania na neprichádzajúci preklad stratilo („text v poli ostal NIE“): nie je to rozdiel kódu, ale obnova zoznamu komentárov (vyššie).
   - **Neoverené:** skutočný iPhone (mobil je emulácia Chromia; zamknutie obrazovky na iPhone ako skrytie stránky je len z čítania kódu); skutočné 401 a 403; výpadok siete v skutočnom lietadlovom režime; správanie na
     iných prehliadačoch.
4. **Manuál prejdený proti kódu** (čítanie kódu a katalógov, nie iPhone). Krok 26 som prešiel bod po bode: skriptom je overených všetkých 51 rôznych textov v úvodzovkách (46 sa zhoduje s hodnotou v
   `messages/sk.json` alebo `messages/en.json`; päť sú texty mimo katalógov: štyri staré texty servera bez diakritiky, ktoré sa dosiaľ ukazovali (overené v `main`: `feed_comments.py`,
   `feed_interaction_helpers.py`, `feed_posts.py`), a anglická správa knižnice pri výpadku siete) a cesty proti kódu: komentáre a odpovede (`FeedCommentItem.tsx`: „Odpovedať“, „Upraviť“, kôš „Zmazať komentár“;
   `FeedCommentMobileComposer.tsx`: jedno pole dole na mobile, ikona odoslania v poli; `FeedCommentEditComposer.tsx`: „Uložiť“), menu príspevku „Možnosti príspevku“ s „Nahlásiť príspevok“ a „Zmazať príspevok“
   (`FeedPostCardHeader.tsx`, `FeedPostMobileDetailHeader.tsx`), ikona zdieľania s názvom „Zdieľať ďalej“ (`FeedPostActionButton.tsx`: `aria-label` a `title`) a okno „Zdieľať na Nástenku“ s tlačidlom „Zdieľať“
   (`FeedShareDialog.tsx`). Pri prechode som upravil bod o úprave komentára tak, aby bol v oboch oknách prihlásený ten istý účet (upraviť smie len autor). Pri skúške v prehliadači som zistil, že sa otvorený zoznam
   komentárov sám obnovuje každých 8 s a zmazaný komentár z neho zmizne (v Chromiu za 6,6 s) aj s poľom odpovede či úpravy; body o odpovedi a úprave komentára som preto v manuáli označil ako nepovinné a doplnil
   skrytie prvého okna (iná záložka alebo zamknutá obrazovka) a odoslanie hneď po návrate. Overené v Chromiu so simulovaným skrytím stránky (slovensky aj anglicky, odpoveď aj úprava: chyba prišla), na skutočnom
   iPhone nie (zamknutie obrazovky je len z čítania kódu). Krok je skontrolovaný aj proti vete „Nie je chyba tejto dávky“ (posledný bod kroku).
5. **Hraničné vstupy a rovnaký vzor inde.** Hraničné vstupy (test): komentár a príspevok s 500 a 501 znakmi (príspevok aj pri úprave), prázdny a medzerový text, označenia: prázdny zoznam, nie zoznam, blokovaný v
   oboch smeroch, limit; zdieľanie: viac zdrojov, voľný príspevok so zdrojom, zdroj bez ID, viditeľný a neviditeľný zdroj; odpoveď: neplatné ID rodiča, rodič v inom príspevku, odpoveď na odpoveď, rodič, ktorý
   zmizne medzi kontrolou a uložením; kotva: neplatná, neexistujúca, platná a žiadna; cudzí príspevok a komentár (úprava, zmazanie, zmazanie autorom príspevku); posledná fotka príspevku bez textu; úspešné cesty bez
   chyby. Frontend: chyba bez odpovede, odpoveď bez tela, `error` nie je text, medzerový text, neznámy kód, kód bez parametrov, chýbajúca hodnota `{max}`, `detail` bez `error`. Rovnaký vzor inde (grep): v module
   Nástenky čítajú text servera len tieto päť miest (zvyšok používa pevné texty alebo `translateFeedActionError`); správy (`messagingApi.ts:196`, 5D) a obľúbené (5E) sú v ďalších dávkach.
6. **Vlastný diff ako cudzí** (čítanie kódu). Celý produkčný diff vetvy proti `main` som prečítal pred pushom (nový `feed_api_errors.py`, päť pohľadov, `feedServerErrorMessage.ts`, tri frontendové súbory a šesť
   katalógov) a nové testy som prešiel podľa názvov, veľkostí a popisov (9 nových testových súborov: 4 backendové a 5 frontendových, najväčší 389 riadkov; popisy po slovensky, žiadny test nie je zmäkčený ani preskočený). Skenom pridaných riadkov
   (vetva, zápisy do zoznamu a manuál) som hľadal osobné údaje a prihlasovacie údaje: skúšobné adresy sú `…@example.invalid` len v skripte mimo repozitára, vo vetve nie je žiadny token ani kľúč. Z čítania vyplynulo:
   riadok skenera v stráži kódov bol dlhší, než by nechal `black` (opravené do tvaru `black`, aby nepribudol nový rozdiel); skript kontroly v prehliadači mal na mobile dva zlé predpoklady (vývojárske prvky v
   dolných rohoch a metrika odpovede), opravené v skripte, nie v aplikácii. Nenašiel som nič, čo by si pred pushom vyžiadalo zmenu aplikácie.
7. **Plné behy na finálnom kóde** (test so zapojením ako v produkcii, nie iPhone ani produkcia). Backend: 3 162 prešlo, 24 preskočených (vo vetve pribudlo 42 nových testov v 4 súboroch); Jest: 830 sád a 14 093
   testov prešlo (5 nových súborov, 220 nových testov); `tsc --noEmit` bez chýb; kontroly prekladov prešli (4 703 kľúčov v `sk.json`, v ostatných jazykoch nič nechýba ani nepribudlo, 1 502 použitých
   kľúčov platných); ESLint v zmenených súboroch bez nálezu; `ruff` v zmenených súboroch bez nálezu. **Zámerné zásahy do kódu v kópii mimo repozitára (všetky zachytené testom): 117 na serveri** (kód každej z 26
   chýb premenovaný; zmenený text 22 chýb; stav odpovede 26 chýb; starší kód odstránený alebo zmenený v 18 odpovediach; `error_params` odstránené alebo zlé pri troch kódoch; mapovanie modelových chýb; zdroje
   stráže; katalóg) **a 21 vo frontende** (pomocník: bez prekladu, bez parametrov, preklad bez textu servera, prázdny text ako text servera a ďalšie; formulár príspevku; dialóg zdieľania; komentáre: odpoveď, úprava,
   nový komentár, zmiznutý príspevok; katalóg). Testy zoznamu (`docs/zoznam-nalezov/testy`, spustené po zápise do zoznamu): 751 prešlo, 1 preskočený (beh 140 s); `build.py --check` v poriadku („ZOZNAM.md zodpovedá dátam“).

## 6. Dopad na E2E

**Žiadny.** Overené skenom (7. 12. 2026, po opravách; E2E som nespúšťal a nemenil, to robí Codex): 37 odstránených slovenských textov bez diakritiky a starších kódov odpovedí („Prispevok nebol najdeny.“,
„Komentar nebol najdeny.“, „Zdielany obsah nie je dostupny.“, `caption_required`, `reply_parent_missing`, `shared_source_missing` a ďalšie) sa nenachádza v žiadnom zo 164 súborov v `frontend/e2e` ani v
`playwright.config.ts`; E2E nepoužíva ani nové kódy (`feed_*`, `error_code`). Rozhranie Nástenky sa nezmenilo (žiadne nové ani zmenené `data-testid`, štítky ani rozloženie); mení sa len text chyby, ktorý E2E nekontroluje.
`git status` ukazuje, že `frontend/e2e/**` a `frontend/playwright.config.ts` ostali bez zmeny.

## 7. Ručne po nasadení (majiteľ) a čo robí ďalší agent

Po zlúčení a nasadení vetvy `K77` je podrobný ručný krok **26 manuálu `sablony/dymovy_test.md`** (podmienený „Len po dávke K77“; je posledným commitom vetvy). Pokrýva úspešné cesty, odpoveď na komentár, ktorý
medzitým zmizol, úpravu takého komentára (tieto dva body sú nepovinné, lebo vyžadujú rýchlosť alebo skryté prvé okno: zoznam komentárov sa obnovuje každých 8 s), komentár pod zmiznutý príspevok, zdieľanie a nahlásenie príspevku, ktorý medzitým zmizol, a (nepovinne) výpadok siete, na iPhone aj počítači. Vyžaduje dva testovacie účty a
dve okná (alebo dve zariadenia), lebo obsah musí medzitým zmiznúť. Ručne sa nedajú vyvolať: príliš dlhý text, blokované označenie a ostatné chyby, ktoré rozhranie nedovolí (kryjú ich testy a skúška v prehliadači so
zmeneným telom požiadavky). Agent neoveril v skutočnom prostredí: ako sa chyby ukážu na skutočnom iPhone a výpadok siete v lietadlovom režime.

**Zápis po zlúčení** (`zapis.py zlucene` a `rucny-test` pre K77 nefungujú, časť 3, bod 9). Každý zápis najprv vyskúšaj s `--na-sucho` pred názvom príkazu, výstup presmeruj do súboru a skontroluj návratový kód:

1. `zapis.py zmena --json` s dátumom a textom „K77 zlúčená do `main` (PR #…, hash …), časť 5B čaká na ručný test (krok 26)“.
2. Po kroku 26 `zapis.py zmena --json` s výsledkom „prešiel“ alebo „neprešiel: krok 26, čo sa stalo“ a úprava vety o 5B v bloku „STAV 5. OBLASTI“ poznámky 385 (`zaznamy_nove_01.py`: „zlúčené, PR #…, ručný test prešiel“
   alebo „neprešiel“; nepridávať doplnok, dĺžka poľa pod 20 000 znakov), potom `fronta.py` (veta „vetva K77 čaká na zlúčenie a ručný test“ v položke 385) a `build.py` a `build.py --check`.
3. Ak ručný test neprejde, chyba sa zapíše ako nový nález (`zapis.py novy`) a oprava ide do ďalšej dávky pred K78.

Potom K78 = časť 5E nálezu 385 (obľúbené, lajky, vyhľadávanie): pred prácou prečítať kapitoly 1 až 4 podkladov a časť 5E, potom `zapis.py stav`. Čo čaká na rozhodnutie majiteľa, je v časti 4. Google prihlásenie so
zrušením (K74, krok 21) sa nikdy neoverilo ručne; ostáva nepovinné.
