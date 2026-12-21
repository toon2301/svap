# -*- coding: utf-8 -*-
"""Nálezy zatvorené rozhodnutím majiteľa, zapísané skriptom `zapis.py zatvor` (formát drží skript).

Rovnaký tvar ako `zatvorene_dalsie.py`: `dict(n=…, rozhodnutie='R85', datum='…', text='ZATVORENÉ …')`; rozhodnutie musí mať odpoveď.
"""

CLOSED_SINCE_ZAZNAMY = [
    dict(n=17, rozhodnutie='R139', datum='21. 12. 2026',
         text='ZATVORENÉ bez zmeny kódu rozhodnutím R139 (bod 5): súčasné správanie je schválené, prijaté čakajúce žiadosti sa po '
              'zobrazení ich zoznamu automaticky označia ako prečítané. Overené v skutočnom Chromiu proti skutočnému backendu '
              '(počítač 1280 × 800 aj mobil 390 × 844, lokálna databáza so syntetickými účtami): (1) otvorenie Žiadostí z domova '
              'označí neprečítané žiadosti (odznak pri položke 1 zmizne, v databáze 0 neprečítaných); (2) adresy `?tab=sent`, '
              '`?status=active`, `?status=completed` a `?status=cancelled` nič neoznačia (0 volaní, neprečítané ostáva); (3) '
              'prepnutie na záložku Čakajúce (počítač), resp. predvolená adresa (mobil), žiadosti označí. OPRAVA PRVÉHO MAPOVANIA: '
              'tvrdenie, že klik na položku menu `markAllRead` priamo nevolá, neplatilo. `Sidebar.tsx` (`handleItemClick`, r. 231 až '
              '235, komentár „Re-klik na Žiadosti … badge zmizne“) ho na počítači volá pri každom opätovnom kliku na položku '
              'Žiadosti, aj keď nič nie je neprečítané (dva kliky = dve volania pri nule neprečítaných); na mobile pri nule '
              'neprečítaných nevolá. Výsledok je rovnaký: klik z inej záložky (napríklad Aktívne) prepne zoznam na Prijaté a '
              'Čakajúce, kde sa nové žiadosti zobrazia a označia ako prečítané (počítač aj mobil). Na vývojovom serveri sa volanie '
              'pri prvom zobrazení niekedy zopakuje (dve rovnaké volania za sebou, idempotentné); v produkčnom builde som to nemeral. '
              'Nový test `useRequestUnreadAutoRead.test.tsx` (8 testov, 4 skúšobné pokazenia zachytené) chráni pravidlo automatického '
              'označenia. Skutočný iPhone ani Safari sa neoverili.'),
]
