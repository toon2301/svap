# -*- coding: utf-8 -*-
"""Nové otvorené nálezy zapísané skriptom `zapis.py novy` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `polozky_nove_k60.py`. Po oprave sa nález odstráni odtiaľto (`zapis.py hotove`) a zapíše do `zaznamy_hotove_NN.py`.
"""

from konstanty import A, EL, EM, ES, H, N, P, S_, V  # noqa: F401

NEW_ITEMS_ZAZNAMY = [
    dict(n=460, bucket=A, imp=S_, eff=ES, pkg='Údaje a cache',
         kratko='Tabuľky tokenov (`OutstandingToken`, `BlacklistedToken`) sa nikdy nečistia: každé prihlásenie a každé obnovenie pridá '
                'riadok, ktorý po vypršaní nikto nezmaže',
         what='Overené čítaním kódu, hľadaním v repozitári a jednorazovým testom (K95, agent, 22. 12. 2026; SQLite, test sa po behu '
              'zmazal). Aplikácia používa `rest_framework_simplejwt.token_blacklist` (`swaply/settings_split/apps.py:14`) s '
              '`ROTATE_REFRESH_TOKENS=True` a `BLACKLIST_AFTER_ROTATION=True` (`swaply/settings_split/jwt.py:22-25`; prístupový token '
              '15 minút, refresh token 7 dní). Simplejwt preto zapíše jeden `OutstandingToken` pri každom prihlásení a pri každom '
              'obnovení a pri každom obnovení aj jeden `BlacklistedToken`. Jednorazový test: po jednom prihlásení 1 '
              '`OutstandingToken` a 0 `BlacklistedToken`, po troch obnoveniach 4 a 3. Príkaz `flushexpiredtokens`, ktorým simplejwt '
              'maže vypršané záznamy (`OutstandingToken.objects.filter(expires_at__lte=…).delete()`, `BlacklistedToken` sa maže '
              'kaskádou), sa v repozitári nevolá nikde (hľadané vo všetkých súboroch mimo `node_modules`, `.git` a `venv`: 0 '
              'výskytov). Plánovač Celery (`swaply/celery.py:37-67`) čistí nahlásenia chýb, upozornenia a návštevy profilov, tokeny '
              'nie; `start-common.sh` spúšťa len `migrate`, `init_db` a `collectstatic`. Tabuľky teda rastú bez hranice: aktívny '
              'používateľ, ktorého prístupový token sa obnovuje každých 15 minút, pridá najviac približne 96 nových '
              '`OutstandingToken` a 96 `BlacklistedToken` denne (odhad z nastavenia, nie meranie na produkcii).',
         note='JASNÉ. Zaradenie PO NASADENÍ: pre používateľa nie je nič viditeľné a prvé mesiace tabuľky nezaťažia; čistenie sa dá '
              'doplniť kedykoľvek, lebo maže len záznamy, ktoré už vypršali. Dopad je stredný, lebo rast je bez hranice (veľkosť '
              'databázy a záloh, pomalšie dotazy v správe), prejaví sa však až po mesiacoch. Oprava je malá a bez vlastného kódu na '
              'mazanie (R122): denná úloha Celery podľa vzoru `purge_old_bug_reports_task` v `swaply/celery.py` (volanie '
              '`flushexpiredtokens`). Rozhodnutie majiteľa (R93): či sa čistenie pridá do plánovača Celery, ak na Railway beží '
              '(nezistené v tomto nálezu), alebo sa spúšťa inak (napr. samostatná naplánovaná úloha). Testy: backend (úloha zmaže '
              'vypršané záznamy aj ich `BlacklistedToken`, nevypršané ostanú a obnova platným tokenom po spustení funguje; skúšobné '
              'pokazenie: zmazanie aj nevypršaných). Dopad na E2E: žiadny. Ručný test sa nevyžaduje (R130, bez viditeľnej zmeny). '
              'Odhad: stredný · S.',
         dec=None, src='mapovanie K95 (agent, 22. 12. 2026), pri revízii nálezu 457 (nezávislý kontrolór R136 upozornil na chýbajúce čistenie)'),
    dict(n=462, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Rozpísaný registračný formulár (meno, e-mail, firma, web; bez hesla) ostane v `localStorage` (`registration_draft`) a '
                'maže sa len po úspešnej registrácii',
         what='Overené čítaním kódu (K95, agent, 22. 12. 2026), v prehliadači som to neskúšal. '
              '`frontend/src/components/register/useRegisterForm.ts:78-83` zostaví koncept formulára bez hesiel a `useAutoSave` '
              '(`frontend/src/hooks/useFormValidation.ts:146-205`) ho 30 s po poslednej zmene uloží do '
              '`localStorage[\'registration_draft\']`: meno, priezvisko, používateľské meno, e-mail, typ účtu, názov firmy a web. Pri '
              'ďalšom otvorení formulára ho `loadDraft` načíta a predvyplní (`useRegisterForm.ts:84-100`, heslá sa čistia). '
              '`clearDraft` sa volá len po úspešnej registrácii (`useRegisterForm.ts:394`), nie pri odchode zo stránky, nie pri '
              'vypršaní prihlásenia a nie po čase. Návštevník, ktorý registráciu rozpíše a odíde (typicky na zdieľanom zariadení), '
              'nechá svoje osobné údaje v prehliadači bez časového limitu a ďalší človek ich uvidí predvyplnené.',
         note='JASNÉ. Zaradenie PO NASADENÍ, nízky dopad: ide o osobné údaje len rozpísaného formulára (bez hesla) a len na zdieľanom '
              'zariadení; na rozdiel od nálezu 461 to nie sú údaje iných používateľov. Vznikol pri mapovaní nálezu 461 (iné údaje v '
              'úložisku prehliadača, K95). Rozhodnutie majiteľa (R93, agent sa opýta pred opravou; kód sa dovtedy nemení). Možnosti: '
              '(A) uložený koncept dostane časovú značku a po limite (napríklad 24 hodín) sa pri načítaní zahodí a zmaže; (B) '
              'neukladať meno, priezvisko a e-mail, len nezávislé polia (typ účtu, firma); koncept je potom menej užitočný; (C) '
              'ponechať a zdokumentovať. Odporúčanie: A, lebo zachová funkciu konceptu a obmedzí dobu uloženia. Mazanie pri odhlásení '
              'by tu nepomohlo, lebo koncept patrí neprihlásenému návštevníkovi. Testy: Jest (starší koncept sa nenačíta a zmaže, '
              'čerstvý sa načíta, heslá sa neukladajú) a skúšobné pokazenie (vynechaný limit). Dopad na E2E: žiadny známy. Odhad: '
              'nízky · S.',
         dec=None, src='mapovanie nálezu 461 (K95, agent, 22. 12. 2026), iné údaje v úložisku prehliadača'),
]
