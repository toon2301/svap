# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=439, vetva='K90', pr='#374', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K90; commit `68227d4`). V zozname „Blokovaní používatelia“ nahradený interný `username` slugom – backend '
              '(`BlockedUserListItemSerializer`) aj frontend (`BlockedUsersModule.tsx`, `userBlocksApi.ts`) teraz posielajú a '
              'zobrazujú `slug` namiesto `username`; `slug` sa pri zmene mena automaticky prepočíta (rovnaký princíp ako nález 435). '
              'Frontend fallback mena `|| user.username` odstránený (backend `display_name` je vždy neprázdny, keď má používateľ '
              'akékoľvek meno). Funkčnosť odblokovania sa nemenila. OVERENIE: `test_user_blocks_api.py` upravený na `slug`; Jest (4 '
              'sady, 37 testov), `tsc --noEmit`, ESLint bez chýb. Podrobnosti v karte K90. Čaká na ručný test (krok 38 manuálu, '
              '`sablony/dymovy_test.md`).'
              ' ZLÚČENÉ (PR #374, 17. 12. 2026 o 8:02 UTC, merge `2ad9880`).'
              ' RUČNÝ TEST MAJITEĽA (17. 12. 2026): prešiel. Krok 38, Blokovaní používatelia (správa majiteľa 17. 12. 2026): po premenovaní účtu sa v zozname blokovaných ukáže aktuálny slug a odblokovanie funguje.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
