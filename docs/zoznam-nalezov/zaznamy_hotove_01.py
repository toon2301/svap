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
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
