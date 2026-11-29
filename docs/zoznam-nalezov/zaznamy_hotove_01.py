# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=380, vetva='K62', pr='#343', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K62, PR #343; tri commity: panel upozornení `cc80f2c8`, Správy a Štatistiky `fcbfc30c` a manuál ručných testov '
              '`d1b5ee71`; 3 súbory, +603 a −32 riadkov: `SearchLayout.tsx` (181 → 248 r.), nový súbor testov '
              '`SearchLayout.upozornenia.test.tsx` (500 r., 35 testov) a manuál ručných testov (krok 11); kolega ju urobil podľa '
              'karty `karty/K62.md`). HLÁSENIE (majiteľ, ručný test po oprave A, 26. 11. 2026): na stránke výsledkov vyhľadávania '
              '(`/search`) sa na počítači nedá otvoriť panel upozornení. PRÍČINA: `SearchLayout` nepodával menu '
              '`onNotificationsClick`, takže `Sidebar` zavolal `onItemClick(\'notifications\')`, ktoré rozloženie nepozná; rovnakú '
              'príčinu mali Správy a Štatistiky. OPRAVA: v `SearchLayout.tsx` (vzor `DashboardLayout`) panel upozornení v jednom '
              'stĺpci s vyhľadávaním (prepínače, zatvorenie klikom mimo a klávesom Escape), preklik z panela s kontrolou adresy, '
              'potvrdenie odznaku a upozornenie na zhodu so sledovaním ponuky (udalosť `goToUserProfile`); Správy a Štatistiky idú na '
              'svoje adresy. OVERENIE: nové testy pred zmenou padali (31 z 33, potom 2 z 2), po nej prechádzajú; zásahy do kódu 30 z '
              '30 a 6 zo 6 zachytených; `tsc`, ESLint a celý Jest (701 sád, 10 240 testov) bez pádu; Chromium 22 z 22 kontrol. '
              'KONTROLA BOTOV: CodeRabbit ani Codex k PR #343 nemali pripomienky (vlákna: 0). RUČNÝ TEST: manuál, krok 11 (majiteľ po '
              'nasadení). Dopad na E2E: žiadny teraz; po zlúčení pridá Codex jeden desktopový scenár pre stránku výsledkov (R84).'
              ' ZLÚČENÉ (PR #343, 26. 11. 2026 o 16:19 UTC, merge `38971af9`).'
              ' RUČNÝ TEST MAJITEĽA: prešiel (správa majiteľa k dávke K64 z 28. 11. 2026; dátum testu neuvedený; nové nálezy neboli hlásené).'),
    dict(n=381, vetva='K65', pr='#347', zlucene=True,
         text='HOTOVÉ (K65, kolo 1 skúšky nového postupu, agent; commit `9749ae2c`; 5 súborov, +118 a −20 riadkov: premenovaný '
              'komponent `FeedKeyboardDiagnostics.tsx` na `FeedKeyboardDiagnosticsPanel.tsx` a jeho test na '
              '`FeedKeyboardDiagnosticsPanel.test.tsx` (`git mv`), upravené importy v `FeedPostMobileDetail.tsx` a '
              '`FeedPhotoViewer.tsx` a nový súbor testov `components/__tests__/NazvySuborov.guard.test.ts`). HLÁSENIE (Codex, vetva '
              '`e2e/detail-prispevku-mobil`, 26. 11. 2026): na Windows hlási `tsc --noEmit` štyri chyby (TS1149, TS1261 a TS1192) a '
              'čerstvý checkout ukazuje miestnu zmenu jedného zo súborov testov. PRÍČINA: komponent `FeedKeyboardDiagnostics.tsx` a '
              'modul `feedKeyboardDiagnostics.ts` v `components/dashboard/modules/feed/` a ich dva súbory testov sa líšili len '
              'veľkosťou písmen (kolo 3c, commit `79a34b6c`); na Linuxe, v CI ani na Railway to nemalo dopad. OPRAVA: premenovanie '
              'komponentu a jeho testu (identifikátor `FeedKeyboardDiagnosticsPanel`); modul `feedKeyboardDiagnostics.ts` a jeho test '
              'ostávajú; správanie sa nemení. POISTKA: nový súbor testov prejde celý strom `src` a zlyhá, keď sa dva súbory v jednom '
              'priečinku líšia len veľkosťou písmen (CI beží na Linuxe, kde by to inak nikto nezachytil); pred premenovaním padal na '
              'dvoch kolíziách z tohto nálezu, po ňom prechádza (5 testov). Po pripomienke CodeRabbitu na PR #347 hlási poistka aj '
              'dva súbory, ktorých celé názvy sa líšia len veľkosťou písmen v prípone (`Foo.ts` a `Foo.TS`), a má 7 testov (commit '
              '`77b554ec`; overenie v denníku zmien). OVERENIE: `tsc --noEmit` bez chýb; ESLint na zmenených '
              'súboroch bez chýb; celý Jest 702 sád a 10 245 testov bez pádu; zásahy do kódu 6 zo 6 zachytených (pridaný súbor s '
              'kolíziou názvu, starý import v oboch súboroch, poistka bez zmenšenia písmen, poistka vždy bez kolízií a poistka bez '
              'čítania stromu). NEOVERENÉ: Windows a macOS (`tsc --noEmit --incremental false` bez chýb a čistý `git status` po '
              'čerstvom checkoute) overí Codex alebo majiteľ po zlúčení; ak by sa chyba ukázala, vznikne nový nález. Ručný test nie '
              'je požadovaný (refaktor chránený testami, nič sa nemení v tom, čo používateľ vidí). Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #347, 28. 11. 2026 o 21:04 UTC, merge `fc66a41f`).'),
    dict(n=383, vetva='K66', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K66, kolo 2 skúšky nového postupu, PR ešte nie je otvorený; commit `750eda3e`; 6 súborov: `messages/sk.json` '
              '(3 riadky), komentáre v `finance-law.ts`, `crafts.ts` a `marketing.ts` a dva nové súbory testov). HLÁSENIE: kolega v '
              'mapovaní K63 (kandidát 2); agent ho v K66 zmapoval a majiteľ 28. 11. 2026 schválil možnosť A (R87 (i)). PRÍČINA: '
              'slovenský zdroj prekladov mal tri české tvary skopírované z konštánt (`sk.json:3138`, `2285` a `1763`). OPRAVA '
              '(možnosť A, len zobrazenie): „Dane a daňové poradenstvo“, „Vernostné programy“ a „Výroba kovových nábytkových prvkov '
              '(skrine, regály)“; uložené identifikátory v konštantách ostali, lebo ich Sledovania a odporúčania porovnávajú presne, '
              'a pri nich je komentár, že sa nemenia bez migrácie dát; kľúč prekladu je z oboch pravopisov rovnaký (`slugifyLabel`) a '
              'hľadanie v modále kategórií porovnáva text bez diakritiky, takže nájde to, čo používateľ vidí. OVERENIE: dva nové '
              'súbory testov so slovenskými popismi (34 testov): v slovenskom katalógu nie je ě, ř ani ů, správny zobrazený názov, '
              'nezmenený identifikátor, rovnaký kľúč, hľadanie bez diakritiky, nový český tvar v konštantách test odhalí; modál na '
              'počítači aj obrazovka v mobile zobrazia opravený názov a do `onSelect` pošlú pôvodný identifikátor (prehliadanie aj '
              'hľadanie); osem zásahov do kódu (návrat starých hodnôt, zmena identifikátora, preklep, nový český tvar) zachytených; '
              '`tsc`, ESLint na zmenených súboroch a celý Jest (704 súborov, 10 281 testov) bez pádu. RUČNÝ TEST: manuál, krok „Len '
              'po dávke K66“ (majiteľ po nasadení). Dopad na E2E: žiadny (`offer-watch-zero-prices.spec.ts` počíta zobrazený názov zo '
              '`sk.json` a porovnáva uložený identifikátor, obe ostávajú zhodné).'),
    dict(n=384, vetva='K66', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K66, kolo 2 skúšky nového postupu, PR ešte nie je otvorený; dva commity: šesť súborov pod 500 riadkov '
              '`50f7041a` a dva súbory Žiadostí s výnimkou `2af22561`). HLÁSENIE: agent pri mapovaní 383 (K66). PRÍČINA: osem súborov '
              'ukazovalo uložený (slovenský) názov podkategórie priamo, takže preklad katalógu sa tam neprejavil a používateľ s iným '
              'jazykom videl slovenský text. OPRAVA: nový pomocník `shared/offerCatalogLabels.ts` (`offerCategoryLabel`, '
              '`offerSubcategoryLabel`, `offerTitleLabel`) prekladá cez `skillsCatalog` rovnako ako karta ponuky v profile, a pri '
              'chýbajúcom preklade alebo kategórii ostane uložený text; použitý v `RequestMobileCard.tsx`, '
              '`RequestProposalPreview.tsx`, `SearchResults.tsx` (karta výsledku aj posledné vyhľadávania), '
              '`SkillsDescriptionMobileLayout.tsx` (kategória aj podkategória), `HelpRequestModal.tsx` (tri miesta), '
              '`PortfolioRelatedOfferCard.tsx` (predtým podkategóriu posielal do funkcie na slugy kategórií portfólia, ktorá názov s '
              'pomlčkou rozbila, napr. „cross Platform“) a s výnimkou z pravidla 500 riadkov (R87 (ii), 28. 11. 2026) v '
              '`RequestSummaryCard.tsx` (683 → 686 r.) a `RequestDetailModal.tsx` (587 → 590 r.; v každom 3 riadky a jedna zmena). '
              'Kategóriu žiadosti nesie plochý údaj `offer_category` (súhrn ponuky `offer_summary` ju z backendu nemá). Preložený '
              'názov sa nedostáva do dát ani do porovnávania. OVERENIE: osem nových súborov testov (330 testov, každý komponent vo '
              'všetkých šiestich jazykoch z `messages/*.json`; pomocník a všetkých 2 681 podkategórií a 27 kategórií v každom '
              'jazyku); 23 zásahov do kódu (pomocník a návrat na surové zobrazenie na každom mieste) zachytených; `tsc` bez chyby; '
              'ESLint bez nových chýb (dve chyby `no-explicit-any` v `SkillsDescriptionMobileLayout.tsx` už existovali, nález 206); '
              'celý Jest 712 súborov, 10 611 testov. Podkategória zložená len z medzier sa v súvisiacej ponuke portfólia berie ako '
              'chýbajúca (zobrazí sa kategória). RUČNÝ TEST: manuál, krok „Len po dávke K66“ (majiteľ po nasadení). Dopad na E2E: '
              'žiadny (`frontend/e2e/**` nehľadá „Súvisiaca ponuka“ ani „Chcem pomôcť“, `subcategory` používajú len špecy sledovaní '
              'ponúk s uloženým identifikátorom a v slovenčine sa zobrazenie mení len pri šiestich podkategóriách, ktorých hodnota v '
              '`sk.json` sa líši od uloženej).'),
    dict(n=382, vetva='K66', pr='#348', zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K66, kolo 2 skúšky nového postupu, PR #348, čaká na zlúčenie; commit `63dd8276` v rámci kroku 3 plánu 176 a s '
              'výnimkou R85 (ii) pre `OfferReviewsView.tsx`; pomocník sa neskôr zovšeobecnil v commite `f7961240`). HLÁSENIE: '
              'mapovanie K63 (kolega); agent ho v K66 overil čítaním kódu. PRÍČINA: kľúče `skills.experience.oneYear` a '
              '`skills.experience.years` boli vo všetkých šiestich `messages/*.json` uložené s bodkou v názve vedľa reťazca '
              '`skills.experience`, takže ich `t()` nenašlo a dĺžka praxe na obrazovke recenzií bola v každom jazyku slovenská (a '
              'počet sa do textu nedosadzoval). OPRAVA: blok `skills.experienceYears` s tvarmi `one`, `few`, `many` a `other` so '
              'zástupným znakom `{{count}}` vo všetkých šiestich jazykoch (sk a cs rok / roky / rokov (let), pl rok / lata / lat, en '
              'year / years, de Jahr / Jahre, hu év); tvar vyberá pomocník `reviews/experienceYears.ts` podľa `Intl.PluralRules` '
              'jazyka rozhrania (poľské „22 lata“ a „25 lat“ sú správne), po zovšeobecnení tenký obal nad `lib/pluralLabel.ts`; '
              '`OfferReviewsView.tsx` 683 → 682 r. OVERENIE: 72 testov v dvoch nových súboroch so slovenskými popismi '
              '(`reviews/__tests__/experienceYears.test.ts` a `OfferReviewsView.experienceYears.test.tsx`; pred opravou padajú), 12 '
              'zásahov do kódu a prekladov zachytených; kontrola kvality prekladov odteraz hlási kľúč s bodkou, ktorý `t()` nenájde '
              '(krok 2 plánu 176); `tsc`, ESLint, `check:missing-translations`, `check:used-translation-keys` a celý Jest bez pádu. '
              'RUČNÝ TEST: manuál, krok 13 „Len po dávke K66“ (majiteľ po nasadení). Dopad na E2E: žiadny (`grep` v `frontend/e2e` '
              'nenašiel text o dĺžke praxe).'),
    dict(n=175, vetva='K66', pr='#348', zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K66, kolo 2 skúšky nového postupu, PR #348, čaká na zlúčenie; commit `bc523ab0` a okno recenzie v `309e016c`; '
              'časť Obľúbené bola hotová už v K7, PR #235). HLÁSENIE: vetva 138; mapovanie K63 (kolega), agent ho v K66 overil a '
              'opravil kartu: správny pomocník je `getFieldErrorMessage`, nie `profileActionErrorMessage`. PRÍČINA: '
              '`RequestsDesktop.tsx` a `RequestsMobile.tsx` skladali text chyby po odoslaní recenzie z okna po dokončení spolupráce z '
              '`message` knižnice axios, takže pri výpadku siete bolo vidieť „Network Error“ (pri chybe servera „Request failed with '
              'status code 500“); hlášky „Chýba ID ponuky“ a „Prosím, vyber hodnotenie (hviezdičky).“ boli pevne po slovensky vo '
              'všetkých jazykoch. OPRAVA: odoslanie je v novom súbore `requests/autoReviewSubmit.ts` (`submitAutoReview`), ktorý '
              'používajú oba súbory rovnako: chýbajúca ponuka a hodnotenie majú preložené kľúče `reviews.offerIdMissing` a '
              '`reviews.selectRatingRequired`, pri zlyhaní sa ukáže text zo servera (`error`, potom prvá chyba poľa) cez '
              '`getFieldErrorMessage`, inak preložené `reviews.addReviewFailed`; anglická hláška knižnice sa nezobrazí nikdy. Okná '
              '`AddReviewModalDesktop.tsx` a `AddReviewModalMobile.tsx` aj `OfferReviewsView.tsx` používajú rovnaké kľúče a popis '
              'hviezdičiek (`reviews.starsAria.*`) má správny tvar množného čísla v každom jazyku. Výnimka R85 (ii), počty riadkov '
              'pred a po: `RequestsDesktop.tsx` 646 → 612, `RequestsMobile.tsx` 706 → 671, `OfferReviewsView.tsx` 682 → 682 (súbory '
              'sa zmenšili). OVERENIE: tri nové súbory testov so slovenskými popismi (59 + 54 + 24 testov: šesť jazykov, platné aj '
              'neplatné hodnotenie, výpadok siete, chyba 500, odpoveď len s `detail`, text zo servera, označenie ponuky po úspechu), '
              '12 zásahov do kódu zachytených; celý Jest a `tsc` bez pádu. Text chyby zo servera ostáva slovenský aj v iných '
              'jazykoch: kódy chýb prekladané vo frontende rieši samostatný nález 385 (R85 (iv)). RUČNÝ TEST: manuál, krok 13 „Len po '
              'dávke K66“ (majiteľ po nasadení). Dopad na E2E: žiadny (v `frontend/e2e` nie sú texty týchto hlášok).'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
