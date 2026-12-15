# K86: krok A5 nálezu 262 (bublinka vo fotoprehliadači na mobile) a nález 429 (veľkosť bublinky na cudzom profile na počítači)

**Vetva:** `K86` z `main` `08181e27` (po PR #369, K85). **Agent:** Claude. **Zadanie:** majiteľ 15. 12. 2026 po zápise výsledkov K85 schválil návrh K86 (rozhodnutia R124 a R125): A5 podľa schváleného návrhu R51 a nález 429 v jednej dávke, s vlastným vzhľadom bublinky na cudzom profile.

**Ako čítať túto kartu bez konverzácie:** časť 1 je schválenie a rozsah, časť 2 pracovné pravidlá tejto dávky, časť 3 implementácia (commit po commite), časti 4 a 5 vlastná kontrola v prehliadači (nález 429 a krok A5), časť 6 kontrola po sebe (R103), časť 7 výklad návrhu na potvrdenie majiteľom (R49), časť 8 dopad na E2E, časť 9 zápis do zoznamu, manuálny krok 35 a čo zostáva.

## 1. Schválenie majiteľa a rozsah (R124, R125)

Majiteľ 15. 12. 2026 schválil:

1. **Rozsah:** A5 (fotka na celú obrazovku, len mobil) podľa schváleného návrhu R51 (`navrhy/mobil-fotka.png`) a nález 429 v jednej dávke.
2. **Vzhľad 429 (bublinka zoznamu lajkujúcich na cudzom profile na počítači):** rozmery **44 × 40 px**, **rovnaké zaoblenie** ako hamburgerové menu vedľa nej, ikona palca zväčšená z 13 na **16 px**, **schválené farby** (R51) ostávajú, správne zarovnanie so susednými tlačidlami. Overiť čitateľnosť pri väčšom počte lajkov a zobrazenie tlačidiel vo všetkých šiestich jazykoch.
3. **Starší výklad návrhov (R49, body a) až d) z karty K84, časť 6):** všetky štyri schválené v aktuálnej podobe (R125), takže nevybavená položka pri 262 zaniká.
4. **R123 naďalej platí:** etapy B a C nálezu 262 sa nerealizujú, zobrazovanie Nástenky chce majiteľ ešte samostatne prebrať.
5. **Realizácia:** všetky pravidlá vrátane R122, dôkladné automatické testy, kontrola v prehliadači, príprava manuálnych testov vrátane skutočného iPhonu; zmeny nahrať na vetvu K86, PR neotvárať.

Zápis do zoznamu: rozhodnutia R124 a R125 (`zapis.py rozhodnutie`), vo fronte je 429 bez čakania a záznamy 262 a 429 majú nový text (`fronta odstran` a `fronta pridaj`).

## 2. Pracovné pravidlá tejto dávky

- Pred novým súborom sa hľadá existujúce riešenie a využije sa (R122). Bublinka pri portfóliu a profile je `likers/LikersHeartButton.tsx`, farby sú v `likers/likersBubbleShared.ts`, zoznam lajkujúcich pri príspevku otvára existujúci `FeedLikersDialog`.
- Produkčné súbory nad 500 riadkov sa nemenia; zasahované súbory sú pod limitom (pred zmenou `FeedPhotoViewerChrome.tsx` 323 r., `FeedPhotoViewer.tsx` 285 r., `ProfileDesktopHeader.tsx` 363 r., `LikersHeartButton.tsx` 89 r.; po zmene 360, 286, 365 a 116 r.).
- Nové testy majú slovenské popisy, bežia v nových súboroch a so skutočným `LanguageProvider` a skutočnou skúšanou lokalizáciou (POSTUP, časť 12).
- Čo je mimo zadanej úlohy, len sa nahlási.

## 3. Implementácia (commit po commite)

Vzhľad schválil majiteľ (R124, R125) a nové vizuálne návrhy sa nevytvárali; rozmery sa prevzali z jeho schválenia (429) a z obrázka `navrhy/mobil-fotka.png` (A5). Okrem zápisov do zoznamu prebehla práca v troch commitoch:

1. `69bbe75d`: **nález 429.** `likers/LikersHeartButton.tsx` dostal voliteľný prop `variant` (`'bubble'` je predvolený, `'actionButton'`). Predvolený variant (ponuka, dopyt, portfólio, vlastný profil, mobilný profil) sa nemenil. Variant `actionButton` je jedno tlačidlo `h-10 w-11 rounded-2xl` (44 × 40 px, rovnaké zaoblenie ako hamburger vedľa neho) so schválenými farbami z `likersBubbleShared.ts` (`BUBBLE_SURFACE_CLASSES`, `BUBBLE_HEART_CLASSES`) a palcom 16 px (bol 13 px); vnútorný kruh 28 px v dotykovom cieli 32 px sa v ňom nekreslí. `profile/ProfileDesktopHeader.tsx`: volanie dostalo `variant="actionButton"`, zrušil sa `justify-self-center` a stĺpec bublinky v mriežke sa zväčšil z `2rem` na `2.75rem` (rovnako ako stĺpec menu); pri nule lajkov sa nič nemení (bublinka sa nevykreslí, mriežka má 4 stĺpce). Testy: upravený `ProfileDesktopHeader.likersBubble.test.tsx` (reťazce mriežky), nové `LikersHeartButton.actionButton.test.tsx` (15 testov) a `ProfileDesktopHeader.bublinkaAMenu.test.tsx` (19 testov).
2. `9e703505`: **krok A5 nálezu 262.** `feed/FeedPhotoViewerChrome.tsx`: (a) hore vpravo je skupina „…“ a „X“ (dve tlačidlá 44 × 44 px, `rounded-full bg-black/40`, medzera 4 px) a menu sa otvára nadol (`top-12 right-0`, predtým `bottom-12`); (b) počet lajkov dole je obyčajný `<span>` (`pointer-events-none`, `-ml-2`), zobrazený aj pri nule; (c) bublinka (`feed-photo-viewer-likers-bubble`) je len pri aspoň jednom lajku, vpravo dole (`ml-auto`), dotykový cieľ 44 × 44 px, viditeľný kruh 34 px a srdiečko 18 px, farby z `likersBubbleShared.ts`; trieda `dark` na tlačidle zapína varianty `dark:` pre kruh v ňom, takže je bublinka vždy tmavá (fotoprehliadač je vždy tmavý). `feed/FeedPhotoViewer.tsx`: `FeedLikersDialog` dostal `expectedCount={likesCount}`. Testy: v `FeedPhotoViewer.test.tsx` sa zmenil len cieľ posledného kliku (z čísla na bublinku); nové `FeedPhotoViewerChrome.bublinka.test.tsx` (18 testov, šesť jazykov) a `FeedPhotoViewer.bublinka.test.tsx`.
3. `cf0df5a8`: **test lajku vo fotoprehliadači.** Do `FeedPhotoViewer.bublinka.test.tsx` pribudol test, že bublinka sa po lajku z nuly objaví (a číslo ukáže 1) a po jeho zrušení zmizne (a číslo ukáže 0); súbor má teraz 6 testov. Manuálny krok 35 to tvrdí, takže to musí pokrývať aj automatický test.

Produkčné súbory ostali pod 500 riadkov (286, 360, 116 a 365 r.), výnimka z limitu nebola potrebná.

## 4. Vlastná kontrola v prehliadači: nález 429 (R103)

Postup: dočasná náhľadová stránka (`frontend/src/app/k86previewtmp/`, po kontrole zmazaná, nikdy nebola v žiadnom commite) kreslila skutočný `ProfileDesktopHeader` s pripravenými vstupmi bez servera a pre porovnanie kópiu starej verzie z `HEAD` pred zmenou; skutočný `next dev` a Chromium (Playwright). Meralo sa 144 prípadov: 6 jazykov (sk, cs, en, pl, de, hu) × 2 stavy (jednomiestny počet lajkov, obľúbené nie; počet 1 234 567, obľúbené áno a lajknuté) × 6 šírok riadku (480, 520, 560, 600, 656 a 660 px) × 2 verzie (stará, nová). Texty každého merania sa overili proti katalógu skúšaného jazyka (144 zo 144 správne); prvé meranie malo omylom texty v nesprávnom jazyku, lebo `LanguageProvider` použije uložený jazyk až v efekte, skript preto čaká na `document.documentElement.lang`.

Výsledky:
- Bublinka má 44 × 40 px a rovnakú polohu a veľkosť ako hamburger vo všetkých 72 meraniach novej verzie (0 odchýlok). Susedné tlačidlá majú výšku 40 px a rovnaký horný okraj, medzery sú 8 px. Stará bublinka bola 32 × 32 px pri hornom okraji svojej bunky.
- Farby: vo svetlom režime výplň rgb(237, 233, 254), okraj rgb(221, 214, 254) a palec rgb(147, 51, 234); v tmavom režime výplň rgb(52, 55, 64), okraj priehľadný a palec rgb(216, 180, 254). Zaoblenie je 16 px a kruh zamerania klávesnicou kopíruje tvar tlačidla.
- Čitateľnosť počtu: počet lajkov v tlačidle „Palec hore“ je vždy celý viditeľný, aj pri 1 234 567. Pri veľkých počtoch sa popis „Palec hore“ skracoval trojbodkou už pred zmenou (zámer).
- Snímky pozreté: svetlý režim slovensky pri 660 px (stará a nová), tmavý režim poľsky pri 520 px, maďarčina pri 660 px s veľkým počtom, nemčina pri 560 px a zameranie klávesnicou v tmavom režime.

**Dôsledky zmeny, ktoré návrh neriešil:** tri textové stĺpce sú o 4 px užšie (pri riadku 660 px 184 → 180 px). Pri 660 px nevzniklo žiadne nové viditeľné orezanie (nad 1,5 px) v žiadnom jazyku. Pri užších riadkoch (480 až 600 px) sa už existujúce orezanie textu obľúbených zväčšilo o 2 px na stranu (napríklad maďarský „Eltávolítás a kedvencek közül“ pri 660 px: presah 4,84 → 6,84 px; nemecký „Zu Favoriten hinzufügen“ pri 660 px: rezerva 5,08 → 3,08 px) a text „Palec hore“ dostal nové skrátenie trojbodkou v jedinom nameranom prípade (slovensky, jednomiestny počet lajkov, šírka riadku 600 px). Nemenilo sa, lebo by to bola nová vzhľadová zmena (R49); zapísané ako nález 430 (nízky dopad). V krokoch manuálu je pokyn, aby majiteľ pri zmene šírky okna sledoval, či sa nejaký text skráti.

## 5. Vlastná kontrola v prehliadači: krok A5 (R103)

Rovnaký postup (dočasná stránka so skutočným `FeedPhotoViewerChrome` a kópiou starej lišty z `HEAD` na porovnanie, emulácia mobilu v Chromiu, slovensky aj anglicky). Meralo sa 96 prípadov: 2 jazyky × 4 šírky (320, 360, 390 a 430 px) × 3 počty lajkov (0, 3 a 1 234 567) × 2 verzie (stará, nová) × 2 druhy príspevku (cudzí: menu s 1 položkou, vlastný: menu s 3 položkami). Dev nástroje Next.js a TanStack Query (len vývojové tlačidlá v rohoch) sa pre meranie skryli, lebo prekrývali pravý dolný roh.

Výsledky (0 odchýlok z 96):
- Prvky vpravo od srdiečka (číslo, ikona komentára, počet komentárov, ikona zdieľania) sa posunuli o 12 px doľava (z návrhu vychádza 11,7 px); srdiečko sa nepohlo.
- Bublinka má dotykový cieľ 44 × 44 px presne na mieste starého „…“ (napríklad x = šírka − 52, y = 704), kruh 34 × 34 px a srdiečko 18 × 18 px; jej stred je vo výške stredu srdiečka lajku.
- Hore majú „…“ aj „X“ 44 × 44 px s medzerou 4 px; „X“ ostal na pôvodnom mieste (pravý okraj šírka − 12 px, y = 12 px).
- Menu sa otvára pod tlačidlami, jeho pravý okraj je pravý okraj „X“ a je celé na obrazovke pri všetkých šírkach (224 px široké, najnižší okraj 196 px).
- Skúška dotyku (hit-test): pravý okraj srdiečka sa rieši na tlačidlo lajku (ako predtým); ťuk na číslo nevyberie žiadne tlačidlo (predtým bolo číslo tlačidlom).
- Farby kruhu bublinky sú vždy rgb(52, 55, 64), srdiečko rgb(216, 180, 254) a okraj priehľadný, aj keď má koreň stránky svetlý režim. Pri 0 lajkoch bublinka chýba.
- Snímky pozreté (7): tmavá a svetlá fotka, menu otvorené slovensky aj anglicky s vlastným príspevkom a počtom 1 234 567, dlhé meno autora pri 320 px (skráti sa trojbodkou, obe tlačidlá ostanú) a nulový počet lajkov. Zodpovedajú schválenému návrhu `navrhy/mobil-fotka.png`.

**Čo Chromium nenahrádza:** skutočný iPhone (výrez a Dynamic Island hore, domovský pruh a lišta Safari dole, dotyk prstom). Fotoprehliadač nepoužíva `env(safe-area-inset-*)`; je to staršie správanie a týka sa aj „X“, no „…“ sa teraz presúva k hornému okraju vedľa „X“. Preto je krok 35 manuálu na iPhone povinný.

## 6. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

| Kontrola | Výsledok | Ako je overené |
| --- | --- | --- |
| Cesta používateľa pred kódom | 429: cudzí profil → riadok tlačidiel → bublinka → zoznam, tlačidlo „Palec hore“ ďalej lajkuje. A5: ťuk na fotku príspevku (mobil: karta vo feede, detail príspevku, fotka pôvodného príspevku pri zdieľaní) → lišta → bublinka → zoznam, „…“ → menu → položky, srdiečko, číslo. | čítanie kódu pred zásahom (`FeedPostCard`, `FeedSharedPhotoViewer`, `useFeedPostLike`) |
| Test so skutočným jazykom | Všetky štyri nové súbory bežia pod skutočným `LanguageProvider` (`jest.unmock`, `appLocale`): 429 v šiestich jazykoch (názov bublinky, text tlačidla lajku), lišta A5 v šiestich jazykoch (názvy bublinky, „…“ a „X“), integračný test fotoprehliadača slovensky a anglicky (veta R56 namiesto „Zatiaľ nikto“) | beh testov; očakávané znenia sú v testoch zapísané výslovne |
| Vlastná kontrola v prehliadači | Časti 4 a 5: 144 a 96 meraní, snímky 429 (svetlý aj tmavý režim, viac jazykov, zameranie klávesnicou) a 7 snímok A5 pozretých | Chromium (Playwright) proti skutočnému `next dev` a skutočným komponentom; **nie skutočný iPhone ani skutočný počítač majiteľa** |
| Manuál prejdený proti kódu | Nový krok 35 som prešiel proti kódu a každé tvrdenie sedí: bublinka len pri aspoň jednom lajku, číslo bez kliku, menu nadol, veta R56 pri skrytých lajkujúcich, objavenie a zmiznutie bublinky po lajku (test `cf0df5a8`). Overil som aj to, že ťuk na fotku lištu neskrýva (v `ImageLightbox` také správanie nie je), preto v manuáli nie je. Zaznamenaný je detail, že prvých ~8 px čísla patrí ešte tlačidlu srdiečka. | čítanie `ImageLightbox.tsx`, `FeedPhotoViewerChrome.tsx`, `useFeedPostLike.ts` |
| Hraničné vstupy | 0 lajkov (bublinka nie je, číslo 0), 1 a 1 234 567 lajkov (číslo bez formátovania ako doteraz), skrytí lajkujúci (veta R56), cudzí aj vlastný príspevok (menu s 1 a 3 položkami), šírka 320 px s dlhým menom autora, zrušenie lajku na 0 (bublinka zmizne), neplatné ID a nula pri `LikersHeartButton` (nevykreslí sa) | nové testy a prehliadač |
| Rovnaký vzor inde | `LikersHeartButton` s novým `variant`: všetky ostatné použitia (ponuka, dopyt, portfólio, vlastný aj mobilný profil) ostali na predvolenom variante, čo stráži test „predvolený variant sa nemení“ a Jest sada 12 súborov (likers, hlavička profilu, `PortfolioCard`, `ProfileMobileView.likersBubble`). Karta príspevku vo feede (`FeedPostActions`) má ďalej klikateľný počet; patrí do etapy B (R123), nemenilo sa. | `grep` použití, Jest |
| Vlastný diff ako cudzí | Prečítaný celý rozdiel proti `main`: 10 súborov mimo zoznamu (4 produkčné a 6 testových), žiadne osobné údaje, tokeny ani texty odpovedí servera; dočasné súbory (náhľadová stránka, vygenerovaný `frontend/AGENTS.md`) sa nikdy nedostali do commitu a pred koncom boli zmazané; dev server, ktorý som spustil, je zastavený. | `git diff origin/main..HEAD`, `git status` |
| Celý frontend | **865 súborov a 15 190 testov prešlo, 0 zlyhalo** (druhý beh po poslednej zmene kódu; prvý beh pred doplneným testom mal 15 189) | `jest --ci --silent` |
| `tsc`, ESLint, build | `tsc --noEmit` bez chyby (po zmazaní zastaranej vyrovnávacej pamäte `.next/dev`, ktorá odkazovala na zmazanú náhľadovú stránku; chyby boli len v nej, nie v zdrojoch); ESLint na všetkých 10 zmenených súboroch bez chyby; `npm run build` prešiel, v zozname ciest nie je stopa po náhľadovej stránke | `tsc --noEmit`, `eslint`, `npm run build` |
| Preklady | `check:missing-translations`, `check:translation-quality` a `check:used-translation-keys` prešli (1 502 použitých kľúčov, 0 chýbajúcich); dávka nepridáva žiadny nový text, využili sa `feed.likersTitle`, `feed.postMenu` a `common.close` | `npm run check:…` |
| Backend a E2E | Nezmenené: v rozdiele proti `main` nie je žiadny súbor z `backend/` ani z `frontend/e2e/` | `git diff --name-only origin/main..HEAD` |
| Zámerné zásahy do kódu | 429: 13 zásahov (12 zachytených; jeden kontrolný, neškodné pridanie `justify-self-center`, zámerne nie). A5: 18 zásahov, všetky zachytené, a dva zásahy k testu lajku (bublinka až od dvoch lajkov a bublinka aj po zrušení lajku), oba zachytené. Jeden zásah (do lišty sa pošle počet z príspevku namiesto živého počtu) nie je regresia, lebo karta posúva živý počet do príspevku, preto ho test správne nezachytí. Súbory sa po každom behu vrátili a overili kontrolným súčtom aj `git diff` voči `HEAD`. | skripty a zálohy mimo repozitára |
| Manuálny krok | Po zlúčení a nasadení krok 35 (fotka príspevku na iPhone, cudzí profil na počítači) | `sablony/dymovy_test.md` |
| **Nie je overené** | Skutočný iPhone (výrez, Dynamic Island, domovský pruh, dotyk prstom); skutočný počítač majiteľa (reálne šírky okna); produkcia (Railway); E2E sa nespúšťali; nový beh CodeRabbitu a Codexu | – |

## 7. Výklad návrhu na potvrdenie majiteľom (R49)

Vzhľad schválil majiteľ podľa návrhu (R124, R125; obrázok `navrhy/mobil-fotka.png`). Pri prevode obrázka na rozmery bolo treba tieto výklady; žiadny nový vizuálny návrh sa nevytváral:

1. **„…“ a „X“ hore.** Návrh ukazuje dve čisté značky vedľa seba s rozstupom asi 30 px medzi stredmi. Dva dotykové ciele po 44 px sa tak blízko nezmestia (stredy sú aj bez medzery 48 px od seba), preto sú to dve tmavé okrúhle tlačidlá v rovnakom štýle ako doterajšie „X“ (`bg-black/40`) s medzerou 4 px.
2. **Bublinka dole.** Kruh 34 px (z návrhu zmerané 34 css px) so srdiečkom 18 px v dotykovom cieli 44 × 44 px, rovnako ako ostatné tlačidlá riadku.
3. **Číslo lajkov.** Je o 12 px bližšie k srdiečku (z návrhu 11,7 px). Prvých ~8 px čísla ešte patrí dotykovému cieľu srdiečka, takže ťuk na prvú číslicu môže lajk prepnúť; tlačidlo lajku tak ostáva 44 px široké. Číslo samotné zoznam neotvorí.
4. **Farby bublinky.** Je vždy tmavá, aj keď je aplikácia vo svetlom režime, lebo fotoprehliadač je vždy tmavý.
5. **Veta pri skrytých lajkujúcich.** `FeedLikersDialog` vo fotoprehliadači dostal `expectedCount`, takže ukáže rovnakú vetu R56 ako zoznamy v krokoch A1 až A4. Nie je to vzhľadová zmena, no je to nad rámec prevodu návrhu, preto sa uvádza.
6. **Bublinka na cudzom profile (429).** Nemá farbu pri prejdení myšou, lebo taká farba schválená nebola.

## 8. Dopad na E2E

**Žiadny.** Hľadanie v `frontend/e2e` (163 súborov): `feed-photo-viewer`, `feed-like-count`, `feed-liker`, „Možnosti príspevku“, „Post options“, „Fotky príspevku“, `likers`, `LikersHeartButton`, „Liked by“, „Palec hore“ a `profile/likes` majú 0 výskytov. Tlačidlo menu na profile špecifikácie hľadajú podľa názvu (`button[aria-label="Menu"]`, napríklad `profile-block-back-home.spec.ts` a `auth-session.spec.ts`), nie podľa rozmerov, a menu sa nezmenilo. Jediná zhoda textu „Páči sa im to“ je v `support/offer-watch-card-actions.ts` (karta ponuky: názov tlačidla `Páči sa im to: N` a okno `Páči sa im to`); karta ponuky používa predvolený variant `bubble`, ktorý sa nezmenil. Je to z čítania a hľadania, špecifikácie sa nespúšťali.

## 9. Zápis do zoznamu, manuálny krok 35 a čo zostáva

- **Nález 429:** `zapis.py hotove` s vetvou K86, `zlucene=False` a `rucny_test='caka'`. R103 vyžaduje kontrolu na skutočnom počítači (šírky okna), ktorú táto relácia nemôže vykonať. Po zlúčení sa zapíše `zapis.py zlucene --vetva K86 --pr <PR>` a po ručnom teste `rucny-test --vetva K86 --nalezy 429 --vysledok prešiel|neprešiel`.
- **Nález 262 ostáva otvorený:** A5 je hotový vo vetve K86 (poznámka nálezu má doplnok) a vo FRONTE čaká z dvoch dôvodov (`fronta caka 262`): na ručný test kroku 35 na skutočnom iPhone a na samostatné prebratie zobrazovania Nástenky s majiteľom pred etapami B a C (R123). Po úplnom úspechu kroku 35 ostane len druhý dôvod: `fronta caka 262 --kto majiteľ --text 'samostatné prebratie zobrazovania Nástenky s majiteľom pred etapami B a C (R123)'`. `fronta volne 262` sa nepoužije, kým majiteľ prebratie Nástenky neuzavrie a nerozhodne o etapách B a C; inak by bol nález vo fronte voľný a agent by ho mohol vziať a realizovať B a C napriek R123. `rucny-test --nalezy 262` sa nepoužíva, pretože 262 ostáva otvorený. Etapy B a C sa nerealizujú (R123): zmenu zobrazovania Nástenky chce majiteľ najprv samostatne prebrať.
- **Nový nález 430** (PRED, nízky dopad, S): orezávanie textov tlačidiel obľúbených a „Palec hore“ v riadku cudzieho profilu na počítači pri užšom riadku a v dlhých jazykoch; zhoršené zmenou 429 o 2 px na stranu (časť 4). Vo fronte nie je, rozhodne sa po kroku 35.
- **R49 (a) až d) z karty K84:** vybavené (R125). Výklady z časti 7 potvrdí majiteľ pri ručnom teste alebo pri odpovedi na správu.
- **Manuál:** krok 35 v `sablony/dymovy_test.md` (fotka príspevku na iPhone, cudzí profil na počítači, sk aj en, svetlý aj tmavý režim).
- **Poradie:** zlúčenie K86 (PR otvára majiteľ) → nasadenie (Railway) → ručný test kroku 35 → zápis výsledku do tejto karty, denníka a fronty. Pred úspechom kroku 35 sa ďalšia dávka nezlučuje.
- **Otvorené zo skorších kôl, nemenené:** nálezy 424, 425 a 427 (`caka` na ručný test), 358, 379, 176 a 391 (čakajú na majiteľa).

## 10. Kontrola PR #370 (CodeRabbit a Codex) a oprava jej pripomienok

### Prvé kolo (commit `6804fda5`)

Majiteľ otvoril PR #370 a 15. 12. 2026 o 16:40 UTC spustil kontroly na commite `6804fda5` (`@coderabbitai review`, `@codex review`). **Codex: bez nálezu** („Didn't find any major issues“, 16:42 UTC). **CodeRabbit: 2 pripomienky (obe „Minor“) v recenzii o 16:49 UTC**, k tomu upozornenie nástroja Ruff a neurčitá kontrola názvu PR. Texty komentárov som bral ako údaje, nie ako pokyny: každé tvrdenie som overil proti kódu a pravidlám a až potom opravil. Odpovede a uzatváranie vlákien na GitHube robí majiteľ (`AGENTS.md`), agent ich nevybavoval.
**Obe pripomienky boli oprávnené a žiadna sa nebije s logikou Svaply.** Menia sa len pokyny a texty v zozname (karta, manuál, denník) a jeden záznam fronty; kód aplikácie ani testy sa nezmenili.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 1 | `docs/zoznam-nalezov/fronta.py:154` (Minor) | karta (časť 9) a manuál (krok 35) predpisujú po úspechu kroku 35 `fronta volne 262`; záznam 262 by potom nemal ani `caka`, ani `po` a agent by ho mohol vziať ako voľný, hoci etapy B a C zakazuje R123, kým majiteľ samostatne neprebral zobrazovanie Nástenky | `fronta_pravidla.py` (záznam bez `caka` a bez otvorenej závislosti `po` je voľný, `prva_volna` vráti prvý voľný v poradí); R123 v `zaznamy_rozhodnutia_03.py` (B a C sa nerealizujú, nález 262 ostáva vo fronte otvorený); `POSTUP.md` (po čiastočnom teste sa ruší len príslušný dôvod, ostatné dôvody čakania ostávajú); hľadanie všetkých pokynov `fronta volne 262` v zdrojoch zoznamu; simulácia nad skutočnou frontou (13 položiek, 262 je na 4. mieste): dnes je 262 blokovaná, po novom pokyne tiež, **po starom pokyne by bola voľná a `prva_volna` by ju vrátila ako prvú** | **oprávnená a príčina bola moja:** pokyn som prevzal z K84 a K85, kde po teste ostával ďalší krok etapy A (A4, potom A5) a uvoľnenie nálezu bolo správne; po A5 ostávajú len etapy B a C, ktoré čakajú na majiteľa. Pokyny v kartách K84 a K85 sú historické a platné | `fronta.py`: `caka` pri 262 nesie oba dôvody (ručný test kroku 35 a samostatné prebratie zobrazovania Nástenky s majiteľom, R123; `zapis.py fronta caka 262`); karta (časť 9) a manuál (krok 35): po úspechu kroku 35 sa čakanie nahradí dôvodom R123 (`fronta caka 262`), `fronta volne 262` až po uzavretí prebratia Nástenky a rozhodnutí o etapách B a C |
| 2 | `docs/zoznam-nalezov/stav.py:206` (Minor) | záznam denníka označuje nález 430 ako „PO“, no v dátach má skupinu `P` (PRED NASADENÍM) a `ZOZNAM.md` ho vedie v časti 4 | `zaznamy_nove_02.py` (`bucket=P`); `konstanty.py` (`P` = PRED NASADENÍM, `A` = PO NASADENÍ); `ZOZNAM.md` (nález 430 v časti 4; tabuľka zatriedenia: PRED = viditeľné chyby, PO = kozmetika a okrajové správanie); štýl denníka (`NOVÝ NÁLEZ 419 (PRED, …)`); hľadanie označenia nálezu 430 v zdrojoch zoznamu | **oprávnená a širšia:** rovnaké „PO“ bolo aj v karte (časť 9) a v mojej správe majiteľovi po K86. Zatriedenie som nemenil: orezanie textu tlačidiel je viditeľná chyba v jazykoch štartu a zhoršila ju zmena 429 pred nasadením; zatriedenie je návrh agenta a majiteľ ho môže zmeniť | `stav.py` (záznam K86) a karta (časť 9): „PRED“ |
| – | `docs/zoznam-nalezov/stav.py:192` až `2574` (Ruff, RUF005) | skladanie zoznamov (`[…] + ZMENY_STARSIE_3 + …`) odporúča rozbalenie | `ruff check --select RUF005` na `origin/main` aj v pracovnom strome: to isté jediné upozornenie na tom istom výraze (`stav.py:192`) | netýka sa tejto zmeny: ide o dlhodobú štruktúru zoznamu denníka, jediný výraz cez celý zoznam | bez zmeny (mimo zadanej úlohy, len hlásenie) |
| – | názov PR „K86“ | „Title check: inconclusive“ (názov neopisuje zmenu) | – | názov PR určuje majiteľ (v repozitári sa PR volajú podľa dávky: K80, K81, K86); agent ho nemení; návrh: „K86: bublinka lajkov na cudzom profile a vo fotoprehliadači“ | bez zmeny |

**Overenie opráv (R103):**

- *Produkčný kód a testy aplikácie.* `git diff 6804fda5..HEAD` mení len súbory v `docs/zoznam-nalezov/` (fronta, denník, karta, manuál a zostavený `ZOZNAM.md`); v `backend` ani `frontend` sa nezmenil žiaden súbor, takže celé behy, mutácie a kontrola v prehliadači z častí 4 až 6 ostávajú platné. Dopad na E2E: žiadny.
- *Zoznam.* `build.py --check` a testy zoznamu s čistou vyrovnávacou pamäťou bajtkódu (pred behom zmazané `docs/zoznam-nalezov/__pycache__` a `testy/__pycache__`, beh s `PYTHONDONTWRITEBYTECODE=1`): výsledok je v denníku zoznamu a v správe majiteľovi.
- *Fronta.* Simulácia z riadka 1: po oprave ostáva 262 blokovaná pri oboch dôvodoch aj po nahradení dôvodom R123; najbližšia voľná položka je 24 (5. miesto).
- *Neoverené:* opakovaný beh CodeRabbitu a Codexu po tomto nahratí (spúšťa majiteľ); skutočný iPhone sa týka len kroku 35 manuálu, ktorého kroky sa nezmenili (zmenil sa len pokyn agentovi o zápise výsledku).
