# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=422, vetva='K84', pr='#368', zlucene=True,
         text='HOTOVÉ (K84, PR #368; commit `68a01b7e`). Zmazané (súhlas majiteľa 14. 12. 2026, R118): '
              '`frontend/src/hooks/useErrorHandler.ts` (94 r., hook `useErrorHandler`) aj jeho test '
              '`frontend/src/hooks/__tests__/useErrorHandler.test.ts` (168 r.); odstránený aj preexport v `hooks/index.ts` a riadok '
              'vylúčenia z pokrytia `\'!src/hooks/useErrorHandler.ts\'` v `jest.config.js`. OVERENIE: v `frontend/src` ani '
              '`frontend/e2e` nie je okrem vlastnej definície, testu a barelu žiadny výskyt názvu `useErrorHandler`; `tsc`, `eslint`, '
              'celý frontend (854 súborov, 15 065 testov) a produkčný build (`next build`) prešli čisto. Správanie aplikácie sa '
              'nemení. Pri pôvodnom overovaní sa našiel zvyšok z K83: riadok `\'!src/hooks/useApi.ts\'` v `jest.config.js` (súbor '
              'zmazal nález 420); v pokračovaní K84 bol odstránený v náleze 426 podľa R120. Podrobnosti sú v karte K84, časť 2. Dopad '
              'na E2E: žiadny. KONTROLA POŽIADAVKY RUČNÉHO TESTU (14. 12. 2026, R121, PR #368): majiteľ schválil nepožadovať ručný '
              'test, pretože ide o zmazanie nepoužívaného kódu bez zmeny správania. Pole rucny_test sa vynecháva; nevykonaný test sa '
              'nezapisuje ako prešiel. Pôvodné automatické overenie zostáva v tomto zázname.'
              ' ZLÚČENÉ (PR #368).'),
    dict(n=423, vetva='K84', pr='#368', zlucene=True,
         text='HOTOVÉ (K84, PR #368; commit `0e666cb6`). `DraftConversationDetail.tsx`: pri otvorení znamená potvrdenú nedostupnosť '
              'stav 404 alebo kód `recipient_unavailable` bez ohľadu na HTTP stav (teda aj pri 403); trvalá veta aj oznámenie vtedy '
              'ukážu „Používateľovi momentálne nie je možné napísať.“ (oznámenie zjednotené v pokračovaní 424, R120). Pri ostatných '
              'chybách vrátane rozpoznaného CSRF 403 je trvalá veta „Nepodarilo sa otvoriť konverzáciu. Skúste to znova.“; rozpoznané '
              'CSRF dostane túto vetu aj v oznámení (425, R120). Pri iných chybách môže oznámenie obsahovať preložený kód alebo '
              'použiteľný text servera; záložná veta sa použije, ak taký text chýba (možnosť A, schválil majiteľ 14. 12. 2026, R118). '
              'Súbor má 540 riadkov (bol 541, počet sa nezvýšil; výnimka z pravidla 500 riadkov schválená v R118). OVERENIE: nový '
              'súbor testov `DraftConversationDetail.chyba403.test.tsx` (10 testov, skutočný `LanguageProvider` v sk aj en, skutočné '
              'pomocníky chýb, telá chýb ako zo servera: obyčajný text ochrany CSRF a obálka z `custom_exception_handler`); na '
              'pôvodnom kóde padá 6 z 10 testov, po oprave prechádza všetkých 10; 5 zámerných zásahov do kódu zachytil vždy. Celý '
              'frontend (854 súborov, 15 065 testov), `tsc`, `eslint` a produkčný build prešli. Pri pôvodnom overovaní sa našiel '
              'rovnaký vzor pri ostatných akciách správ (425) a rozdiel oznámenia a trvalej vety pri nedostupnosti (424); obe chyby '
              'sú opravené v pokračovaní K84 podľa R120 (karta, časť 12). Rozpoznanú chybu CSRF pri otvorení bežné ovládanie '
              'aplikácie spoľahlivo nevyvolá; overujú ju automatické testy a pre túto vetvu majiteľ schválil R121 (krok 33 manuálu). '
              'Podrobnosti sú v karte K84, časť 3. Dopad na E2E: žiadny. KONTROLA POŽIADAVKY RUČNÉHO TESTU (14. 12. 2026, R121, PR '
              '#368): majiteľ schválil vykonané automatické overenie konkrétnej CSRF vetvy ako postačujúce (testy so skutočným '
              'LanguageProvider v sk/en a kontrola v Chromiu so syntetickou sieťou, karta K84 časti 3 a 12). Bežné ovládanie '
              'aplikácie túto chybu spoľahlivo nevyvolá. Pole rucny_test sa vynecháva; ručný test sa nevykonal a neoznačuje sa ako '
              'prešiel. Rozhodnutie sa netýka nálezov 424/425/427 ani kontroly na skutočnom iPhone.'
              ' ZLÚČENÉ (PR #368).'),
    dict(n=424, vetva='K84', pr='#368', zlucene=True, rucny_test='caka',
         text='HOTOVÉ (K84, PR #368; commit 124b9cd3, schválenie R120). Pri potvrdenej nedostupnosti pri otvorení '
              'dá nový malý pomocník conversationOpenError.ts oznámeniu rovnakú neutrálnu vetu ako stránke. Ostatné serverové texty a '
              'kódy ostávajú. Dlhý DraftConversationDetail.tsx má iba prepojenie podľa cielenej výnimky R120. OVERENIE: 404 s reálnym '
              'tvarom obálky a recipient_unavailable v sk aj en cez skutočný LanguageProvider; zrušenie opravy zhodilo 2 testy. '
              'Chromium v dvoch šírkach a jazykoch, celý Jest 15 099 testov, typy, lint a build prešli. Ručný test majiteľa po '
              'nasadení ešte neprebehol. Podrobnosti: karta K84 časť 12. Dopad na E2E: bez novej zmeny protokolu alebo akcií.'
              ' ZLÚČENÉ (PR #368). RUČNÝ TEST (15. 12. 2026): zatiaľ nevykonaný, chýba pripravené testovacie prostredie; pole '
              'rucny_test ostáva caka.'),
    dict(n=425, vetva='K84', pr='#368', zlucene=True, rucny_test='caka',
         text='HOTOVÉ (K84, PR #368; commit a89a7ef2, schválenie R120). Pred opravou zmapovaných 11 volajúcich a '
              'ich endpointy vrátane skutočnej 403 pre neautora pri mazaní správy. Nový malý messagingCsrfError.ts rozpozná konkrétny '
              'text alebo HTML ochrany CSRF bez zmeny backendu a obnovy tokenu. Iba tento prípad dostane záložný text aktuálnej '
              'akcie; prázdna alebo neznáma 403, stabilné kódy, žiadosti o správu, validácie, 404 a 429 zachovajú význam. V '
              'messagingApi.ts len minimálne prepojenie podľa výnimky R120. OVERENIE: 28 regresných testov, existujúce katalógy 6 '
              'jazykov a testy obnovy CSRF; vypnutie rozpoznania zhodilo 17 testov. Celý Jest 15 099 testov, typy, lint a build '
              'prešli; Chromium sk/en, počítač/mobil, so syntetickou sieťou. Nie produkčný beh ani iPhone. Ručný test majiteľa ešte '
              'neprebehol. Karta K84 časť 12. Dopad na E2E: nezmenený protokol a obmedzenia.'
              ' ZLÚČENÉ (PR #368). RUČNÝ TEST (15. 12. 2026): zatiaľ nevykonaný, chýba pripravené testovacie prostredie; pole '
              'rucny_test ostáva caka.'),
    dict(n=426, vetva='K84', pr='#368', zlucene=True,
         text='HOTOVÉ (K84, PR #368; commit a6ef29f6, súhlas R120). Opätovné hľadanie názvov a ciest vrátane '
              'dynamických importov cez frontend/src a frontend/e2e našlo iba vlastné definície. Zmazané PortfolioFeaturedCard.tsx a '
              'PortfolioGrid.tsx; odstránený zastaraný riadok !src/hooks/useApi.ts z jest.config.js. Používaný PortfolioCard a '
              'ostatné hooky sa nemažú. OVERENIE: celý Jest 15 099 testov, tsc, lint a produkčný next build prešli. Správanie sa '
              'nemení, ručný test sa nevyžaduje. Karta K84 časť 12. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #368).'),
    dict(n=427, vetva='K84', pr='#368', zlucene=True, rucny_test='caka',
         text='HOTOVÉ (K84, PR #368; commit 9151e97d, schválenie R120). OfferCardBack odovzdáva do numberLocale '
              'skutočný jazyk rozhrania ako mobil. Existujúci jazykový mock Sledovaných dopĺňa chýbajúce locale a očakáva konkrétny '
              'formát daného jazyka. E2E pomocník v commite 5017d51a kontroluje presnú lokalizovanú hodnotu, nie voľnejší regulárny '
              'výraz. OVERENIE: test so skutočným LanguageProvider v sk/en a počet 1234; Chromium v dvoch šírkach a jazykoch. Pevný '
              'sk-SK zámerne zhodí anglický test. Celý Jest 15 099 testov, typy, lint a build prešli. E2E objavenie 36 variantov a '
              'typová kontrola prešli; produkčný Railway a WebKit beh sa nevykonal (poverenia a knižnice nedostupné), iPhone ani '
              'ručný test majiteľa nie sú overené. Karta K84 časť 12. Dopad na E2E: expectWatchLikeSummary overuje presný formát; '
              'flipWatchCardBothWays zatvorí otvorený zoznam pred otočením karty.'
              ' ZLÚČENÉ (PR #368). RUČNÝ TEST (15. 12. 2026): zatiaľ nevykonaný, chýba ponuka s aspoň 1 000 lajkami; pole '
              'rucny_test ostáva caka.'),
    dict(n=428, vetva='K85', pr='#369', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K85; commit `4e7ecea4`). V PortfolioDetailHero.tsx pridaná trieda `break-words` na `<h1>` s názvom položky '
              'portfólia v otvorenom detaile: dlhý názov bez medzier sa teraz zalomí namiesto pretečenia, tlačidlo lajku ostáva na '
              'svojom mieste. Správanie názvov na kartách portfólia (zoznam) sa nemenilo. OVERENIE: nový test '
              '`PortfolioDetailHero.zalomenieNazvu.test.tsx` (trieda aj zachovanie pôvodného textu); zámerné odstránenie triedy test '
              'zachytil, súbor po behu vrátený a porovnaný so zálohou. Vlastná kontrola v Chromiu (dlhý názov bez medzier aj krátky '
              'názov, svetlý aj tmavý režim, počítač aj mobil): zalomenie funguje, žiadne vodorovné pretečenie, poloha tlačidla lajku '
              'nezmenená. Celý frontend (861 súborov, 15 130 testov), `tsc --noEmit`, ESLint a `next build` prešli. Podrobnosti v '
              'karte `karty/K85_profil_a_nazov_portfolia_428.md`, časti 3 (nález), 7 (oprava), 8 (vlastná kontrola) a 9 (kontrola po '
              'sebe). Dopad na E2E: žiadny (časť 10). KONTROLA POŽIADAVKY RUČNÉHO TESTU: R103 vyžaduje aj kontrolu na skutočnom '
              'zariadení, ktorú táto relácia nemôže vykonať sama (mobilné zobrazenie v Chromiu nenahrádza test na skutočnom iPhone); '
              'pole `rucny_test` preto ostáva `caka` až do ručného testu majiteľa/Codexu.'
              ' ZLÚČENÉ (PR #369, 15. 12. 2026 o 14:12 UTC, merge `08181e27`).'
              ' RUČNÝ TEST MAJITEĽA (15. 12. 2026): prešiel. Ručný test majiteľa po nasadení K85: dlhý názov položky portfólia sa v otvorenom detaile zalomí namiesto pretečenia a tlačidlo lajku ostáva na svojom mieste. Prešlo na počítači aj na mobile, slovensky aj anglicky, vo svetlom aj tmavom režime (zariadenie mobilu majiteľ neuviedol).'),
    dict(n=429, vetva='K86', pr='#370', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K86; commit `69bbe75d`; vzhľad schválil majiteľ 15. 12. 2026, R124). HLÁSENIE: majiteľ pri ručnom teste kroku '
              '34 po K85 (cudzí profil na počítači) zistil, že bublinka zoznamu lajkujúcich je menšia ako vedľajšie tlačidlo '
              'hamburgerového menu. PRÍČINA: `likers/LikersHeartButton.tsx` kreslil kruh 28 px v dotykovom cieli 32 × 32 px v stĺpci '
              '`2rem` mriežky v `profile/ProfileDesktopHeader.tsx`; hamburger je `h-10 w-11` (44 × 40 px) so zaoblením `rounded-2xl`. '
              'OPRAVA: `LikersHeartButton` dostal voliteľný prop `variant` (`bubble` predvolený, bez zmeny pre ponuku, dopyt, '
              'portfólio a vlastný profil; `actionButton` pre cudzí profil na počítači): jedno tlačidlo `h-10 w-11 rounded-2xl` so '
              'schválenými farbami (`BUBBLE_SURFACE_CLASSES`, `BUBBLE_HEART_CLASSES`) a palcom 16 px (bol 13 px); stĺpec bublinky v '
              'mriežke má `2.75rem` (bol `2rem`), rovnako ako stĺpec menu; pri nule lajkov sa nič nemení (bublinka sa nevykreslí a '
              'mriežka má 4 stĺpce). OVERENIE: nové testy `LikersHeartButton.actionButton.test.tsx` (15) a '
              '`ProfileDesktopHeader.bublinkaAMenu.test.tsx` (19) so skutočným `LanguageProvider` a šiestimi jazykmi, upravený '
              '`ProfileDesktopHeader.likersBubble.test.tsx`; 13 zámerných zásahov do kódu, 12 zachytených (kontrolný zásah, ktorý '
              'správanie nemení, zámerne nie). Kontrola v Chromiu (144 meraní: 6 jazykov, dva stavy počtu lajkov, šírky riadku 480 až '
              '660 px, stará aj nová verzia): bublinka má 44 × 40 px a rovnakú polohu a veľkosť ako hamburger vo všetkých 72 '
              'meraniach novej verzie (0 odchýlok), farby podľa R51 vo svetlom aj tmavom režime, zaoblenie 16 px, počet lajkov v '
              'tlačidle „Palec hore“ vždy celý viditeľný. DÔSLEDOK: tri textové stĺpce sú o 4 px užšie (184 → 180 px pri riadku 660 '
              'px); pri 660 px nevzniklo nové viditeľné orezanie žiadneho textu, no pri užších riadkoch sa už existujúce orezanie '
              'textu obľúbených zväčšilo o 2 px na stranu a „Palec hore“ dostalo v jedinom nameranom prípade nové skrátenie (zapísané '
              'ako nález 430). Celý frontend (865 súborov, 15 190 testov), `tsc --noEmit`, ESLint, tri kontroly prekladov a `next '
              'build` prešli. Podrobnosti v karte `karty/K86_fotoprehliadac_a_bublinka_profilu_262_429.md`, časti 3, 4 a 6. Dopad na '
              'E2E: žiadny (časť 8). KONTROLA POŽIADAVKY RUČNÉHO TESTU: vzhľad a čitateľnosť na skutočnom počítači (šírky okna) musela '
              'potvrdiť majiteľ (krok 35 manuálu); pole `rucny_test` bolo do jeho potvrdenia `caka` (pozri RUČNÝ TEST MAJITEĽA nižšie).'
              ' ZLÚČENÉ (PR #370, 15. 12. 2026 o 17:56 UTC, merge `1c31a60`).'
              ' RUČNÝ TEST MAJITEĽA (15. 12. 2026): prešiel. Krok 35, bublinka na cudzom profile na počítači: rozmery, zaoblenie, zarovnanie, farby aj funkčnosť vyhovujú (manuál, bod „Cudzí profil na počítači“). Nepovinné kontroly (maďarčina, nemčina, väčší počet lajkov) neboli samostatne potvrdené.'),
    dict(n=430, vetva='K87', pr='#371', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K87; vzhľad schválil majiteľ 15. 12. 2026, R127; spôsob merania schválil majiteľ 16. 12. 2026, R128). PRÍČINA: '
              'pôvodne navrhovaný čistý šírkový prah (napr. 600 px) by nestačil – kalibráciou v Chromiu (skutočné komponenty, mriežka '
              'na maximálnej šírke 660 px, štýl WIDE, všetkých 6 jazykov) sa ukázalo, že nemčina pretečie aj pri 660 px so širokým '
              '(dnešným) štýlom; žiadna šírka okna by teda širokému štýlu pre nemčinu nepomohla. OPRAVA: `ProfileDesktopHeader.tsx` '
              'namiesto `useMediaQuery(\'(max-width: 600px)\')` meria PRIAMO, či sa text zmestí – skryté sondy '
              '(`profile-actions-primary-probe`, `profile-actions-secondary-probe`, `profile-actions-like-probe`) s dnešnými '
              '(širokými) triedami vedľa skutočného prvého tlačidla porovnajú svoju prirodzenú šírku (`offsetWidth`) so šírkou stĺpca '
              '(`clientWidth` prvého tlačidla, stabilná vďaka `minmax(0,1fr)`); keď sonda pretečie, celý riadok prejde na užšie '
              'odsadenie/písmo (`NARROW_ACTION_BUTTON_LAYOUT_CLASS`), inak ostáva dnešný vzhľad (`WIDE_ACTION_BUTTON_LAYOUT_CLASS`) – '
              '`useLayoutEffect` pri zmene textov/počtu lajkov, `resize` aj `ResizeObserver` na stĺpci pri zmene veľkosti bez zmeny '
              'okna (bočné panely) a `document.fonts.ready` pre dobehnutie webfontu (nález CodeRabbitu, doplnené v revízii K87 po '
              'kontrole rabbita a Codexu). Text tlačidiel je vo vlastnom `<span className="min-w-0 truncate">`, nie priamo vo flex '
              'riadku (`text-overflow` na bežnom texte vo flex kontajneri elipsu nezobrazí, overené samostatným testom), takže '
              'zvyškový okrajový prípad (nemčina, presne 600 px, stĺpec s počtom lajkov) teraz namiesto orezaného písmena ukáže '
              'elipsu. OVERENIE: naživo v prehliadači (Playwright, skutočné komponenty) pre všetkých 6 jazykov pri šírkach 480 až 660 '
              'px vrátane screenshotov; Jest (`ProfileDesktopHeader.foreignActions.test.tsx`, mechanizmus so simulovanými šírkami '
              'vrátane návratu k širokému vzhľadu; nové `ProfileDesktopHeader.foreignActions.locales.test.tsx` so skutočným '
              '`LanguageProvider` a šiestimi jazykmi – skutočné preklady, nie len slovenský globálny mock, doplnené v revízii K87 po '
              'náleze Codexu, POSTUP.md časť 12 bod 2). Celý frontend (865 súborov, 15 200 testov), `next build` prešli. Dopad na '
              'E2E: žiadny (len CSS/rozloženie, žiadna zmena API ani smerovania).'
              ' ZLÚČENÉ (PR #371, 16. 12. 2026 o 08:51 UTC, merge `6bba65a`).'
              ' RUČNÝ TEST MAJITEĽA (16. 12. 2026): prešiel. Krok 36, riadok tlačidiel na cudzom profile na počítači: responzívne rozmery tlačidiel vyhovujú (manuál, krok 36, bod o riadku tlačidiel po náleze 430). Svetlý a tmavý režim a jazyky (nemčina, poľština, slovenčina) majiteľ samostatne neuviedol; orezané slovo bez bodiek na konci nenahlásil.'),
    dict(n=431, vetva='K87', pr='#371', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K87; zaoblenie a poloha posuvníka schválil majiteľ 15. 12. 2026, R127). PRÍČINA: tri rôzne prvky niesli tri '
              'rôzne vlastnosti (pozadie so zaoblením na koreňovom `<div>`, orezávanie textu na vnútornom `<p>`, posuvník na treťom, '
              'vonkajšom kontajneri vo `FeedPhotoViewerChrome.tsx`) – posuvník preto vizuálne nesedel do tmavého pozadia a pravý '
              'dolný roh ostával hranatý, kým sa nescrollovalo na koniec. OPRAVA: `FeedPhotoViewerChrome.tsx` stratil `max-h-[40vh]` '
              'na `feed-photo-viewer-content` (ponechaný `overflow-y-auto` ako poistka); `FeedPostCaption` dostal `boundedExpansion '
              'expansionBound="viewer"`, takže posúvanie aj tmavé pozadie teraz nesie ten istý prvok. Pridaný jemný gradient '
              '(`bg-gradient-to-t from-black/60 to-transparent`) dole nad popisom: viditeľný, keď text pokračuje, mizne presne pri '
              '`reachedEnd` (rovnaký výpočet ako existujúca podmienka `overflows`, len s toleranciou; prepočet pri `useLayoutEffect` '
              'pri rozbalení, pri `onScroll` a – po náleze CodeRabbitu, doplnené v revízii K87 – aj pri zmene výšky okna cez '
              '`resize`/`ResizeObserver` na odseku, keďže ohraničenie je vo `vh` jednotkách a mení sa aj bez posunutia textu). '
              'OVERENIE: naživo v prehliadači (Playwright, skutočná komponenta): postupnosť po rozbalení → v polovici → na konci → '
              'späť hore zodpovedá očakávaniu; kontrast (gradient skladá približne 84 % čiernej oproti 60 % mimo neho, čitateľnosť sa '
              'nezhoršuje); Jest (upravené existujúce testy `FeedPhotoViewer.caption.test.tsx`, '
              '`FeedPostCaption.fillParent.test.tsx`, `FeedPostCaption.tone.test.tsx`). Celý frontend (865 súborov, 15 200 testov), '
              '`next build` prešli. Dopad na E2E: žiadny (len vzhľad fotoprehliadača, žiadna zmena testovateľných ciest). NEOVERENÉ '
              'SKUTOČNÝM IPHONOM: scrollbar vnútri pozadia, zaoblenie a gradient na mobile – manuál `sablony/dymovy_test.md`, bod 36.'
              ' ZLÚČENÉ (PR #371, 16. 12. 2026 o 08:51 UTC, merge `6bba65a`).'
              ' RUČNÝ TEST MAJITEĽA (16. 12. 2026): prešiel. Krok 36, posuvník a gradient na iPhone: posuvník vo vnútri tmavého pozadia a zachované zaoblenie, gradient (zobrazenie a miznutie pri posúvaní) aj kontrola prekrytia textu a ovládacích prvkov vyhovujú (manuál, krok 36, tri body pre iPhone). Typ iPhonu, zväčšený Zoom textu a príspevok s označenými používateľmi majiteľ samostatne neuviedol.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
