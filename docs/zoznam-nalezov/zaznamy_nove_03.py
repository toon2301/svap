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
    dict(n=461, bucket=P, imp=S_, eff=ES, pkg='Súkromie a krajina',
         kratko='Po vypršaní relácie ostanú v `localStorage` výsledky vyhľadávania (`searchRecentResults_<id>`) pri novom načítaní '
                'stránky: čistia sa len pri odhlásení a pri neplatnosti zistenej na načítanej stránke',
         what='Overené v Chromiu proti skutočnému lokálnemu backendu na pracovných údajoch (K95, agent, 22. 12. 2026; počítač '
              '1366×900 aj mobilné okno 390×844; krátke životnosti tokenov: prístupový 20 s a refresh 45 s, produkčné 15 minút a 7 '
              'dní som nepoužil). Po skutočnom vypršaní oboch tokenov a načítaní stránky nanovo (nová karta alebo obnovenie) '
              'aplikácia presmeruje na `/` (volania `me` končia 401, obnovenie sa nevolá, signál `auth:session-invalid` neprebehne), '
              'no `localStorage[\'searchRecentResults_<id>\']` ostane s jednou sadou výsledkov (výsledky vyhľadávania iných '
              'používateľov: zručnosti a používatelia; uložených sád môže byť až 20). Príčina: výsledky maže len '
              '`AuthContext.tsx:225` (obsluha signálu neplatnej relácie, ktorá potrebuje v pamäti známe `userRef.current?.id`) a '
              '`AuthContext.tsx:369` (výslovné odhlásenie). Pri nanovo načítanej stránke je id používateľa neznáme, takže sa nič '
              'nezmaže. Kľúče vznikajú v `useSearchApi.tsx:105-116`, `useRecentSearches.tsx:53`, `:151` a `:284` (náhradný kľúč '
              '`searchRecentResults` bez id, keď používateľ nie je známy) a `recentSearchStorage.ts:6`; iné údaje tento kľúč '
              'nepatria. Používateľské rozhranie ich inému účtu neukáže (kľúč je podľa id používateľa), ostávajú však v úložisku '
              'prehliadača (viditeľné v jeho nástrojoch) a po opätovnom prihlásení ich uvidí ten istý používateľ. Pri odhlásení a pri '
              'neplatnosti zistenej na už načítanej stránke sa kľúč maže správne (overené aj to). Na skutočnom iPhone a vo WebKit som '
              'to neskúšal.',
         note='JASNÉ. Zaradenie PRED NASADENÍM: ide o súkromie na zdieľanom zariadení (výsledky vyhľadávania iných ľudí ostávajú po '
              'vypršaní relácie v prehliadači, kým sa používateľ výslovne neodhlási) a oprava je malá. Vznikol pri overovaní OW-07 z '
              'registra; samotný OW-07 je tým overený: server po vypršaní nič nevydá (vyhľadávanie, obnovenie aj `me` končia 401). '
              'Rozhodnutie majiteľa (R93, agent sa opýta pred opravou; kód sa dovtedy nemení). Možnosti: (A) pri zlyhaní overenia '
              'totožnosti na nanovo načítanej stránke a pri neplatnosti relácie bez známeho id zmazať všetky kľúče '
              '`searchRecentResults_*` (nový pomocník v novom súbore, lebo `AuthContext.tsx` má 438 riadkov); zhoduje sa to s '
              'odhlásením a posledné výsledky po vypršaní relácie zmiznú; (B) zmazať cudzie kľúče až pri nasledujúcom prihlásení (iný '
              'používateľ už nič nezdedí, údaje však ostanú v úložisku do prihlásenia); (C) ponechať a zdokumentovať. Odporúčanie: A. '
              'Testy: Jest (po zlyhaní overenia sa kľúče zmažú, nesúvisiace kľúče ostanú), skúšobné pokazenie (vynechané čistenie) a '
              'kontrola v Chromiu s krátkymi životnosťami tokenov ako pri tomto overení. Dopad na E2E: žiadny známy; '
              '`search-cache-revalidation.spec.ts` číta kľúče `searchRecentResults_*` a počíta ich zápisy v prihlásenej relácii, '
              'oprava A maže len pri zlyhaní overenia totožnosti (po oprave to overí Codex). Odhad: stredný · S.',
         dec=None, src='overenie OW-07 v Chromiu (K95, agent, 22. 12. 2026)'),
]
