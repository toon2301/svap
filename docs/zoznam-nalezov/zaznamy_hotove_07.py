# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=185, vetva='K102', pr='#386', zlucene=True,
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `29dae671` a `be97b14c`; R11, R167). OVERENIE: R1 až R10 z '
              '`SECURITY_AUDIT_REPORT.md` porovnané s dnešným kódom (tabuľka v karte K102, časť 13). Platné a neevidované riziká sú '
              'nálezy 500 (PRED, osobné údaje v auditnom logu), 501 a 502 (PO); ostatné sú opravené alebo bez praktického rizika. '
              'OPRAVA: správa zmazaná (ostáva v histórii gitu). Ručný test netreba. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
