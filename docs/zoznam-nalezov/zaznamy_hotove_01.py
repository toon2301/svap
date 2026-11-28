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
              ' RUČNÝ TEST MAJITEĽA (28. 11. 2026): prešiel. podľa správy majiteľa k dávke K64; dátum samotného testu nebol uvedený, zapísaný je dátum správy; nové nálezy neboli hlásené'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
