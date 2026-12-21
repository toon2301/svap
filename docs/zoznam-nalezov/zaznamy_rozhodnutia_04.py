# -*- coding: utf-8 -*-
"""Rozhodnutia zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R138', tema='Oslovenie v e-maile o obnove hesla pri oprave 448-A',
         otazka='Oprava 448-A (e-mail o obnove hesla, backend/accounts/services/password_reset_email.py:117) mala podľa nálezu použiť '
                'zdieľaný pomocník get_canonical_display_name, ktorý appka používa všade inde na zobrazované meno podľa typu účtu. Pre '
                'firmu to zhodne opraví starý first_name na aktuálny company_name. Pre osobný účet to ale zmení doterajší výstup: '
                'dnešný kód číta len first_name („Ahoj Ján,“), kým get_canonical_display_name vráti meno a priezvisko („Ahoj Ján '
                'Novák,“), keď je priezvisko vyplnené. Ako má e-mail osloviť osobný účet – A) meno a priezvisko cez '
                'get_canonical_display_name rovnako ako firmu (jeden zdieľaný pomocník, no mení doterajší text pre osobné účty), B) '
                'osoba ostáva presne ako doteraz (len first_name), len firma sa opraví cez vlastnú vetvu, alebo C) osoba ostáva „Ahoj '
                '{first_name},“, keď first_name existuje, a len ako záchranná sieť pri chýbajúcom first_name sa použije username '
                'namiesto rovno „používateľ“?',
         odporucanie='A – meno a priezvisko cez get_canonical_display_name pre oba typy účtu rovnako, bez osobitnej vetvy pre osobný účet '
                    '(rovnaký pomocník ako vo zvyšku appky, R122).',
         kedy='20. 12. 2026',
         odpoved='A. Meno a priezvisko cez get_canonical_display_name pre oba typy účtu (odporúčaná možnosť).',
         datum='20. 12. 2026'),
]
