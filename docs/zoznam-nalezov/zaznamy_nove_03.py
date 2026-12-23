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
    dict(n=463, bucket=P, imp=S_, eff=EL, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Hrubé triedenie straty prihlásenia (zdieľaný príznak, 401 pri každej výnimke, aj zlyhanie /auth/me/) môže pri výpadku '
                'odhlásiť naoko; druhá karta môže históriu hľadaní po vymazaní znova zapísať',
         what='Zistené pri kontrole R136 k mapovaniu nálezu 461 a pri 3. kole kontroly PR 379 (K95, 22. 12. 2026), číslo pridelené '
              'pri plánovaní K96 podľa rozhodnutia R145 (spája dva súvisiace zápisy z `poznamky.md`). Tri miesta hrubého triedenia: '
              '(1) príznak možnej obnovy `REFRESH_HINT_STORAGE_KEY` je v `localStorage`, ktorý zdieľajú všetky karty '
              '(`frontend/src/lib/api.ts` riadky 212 až 223 a 322 až 327) – falošné zneplatnenie v jednej karte ho zhodí a pri ďalšom '
              'studenom štarte v ktorejkoľvek karte sa platné cookies berú ako anonymné; (2) server mení akúkoľvek výnimku pri obnove '
              'tokenu aj pri overení prístupového tokenu na 401 (`backend/accounts/views/token_refresh_cookie.py` riadky 268 až 302 a '
              '`backend/accounts/authentication.py` riadky 224 až 226), teda aj chybu databázy; (3) `probeSessionAfterRefresh401` '
              '(`frontend/src/lib/api.ts`) berie akékoľvek zlyhanie `/auth/me/` po neúspešnej obnove za stratu prihlásenia – v '
              'Chromiu zachytené (scenár probe-503, K95): obnova 401 a `/auth/me/` 503 odhlásili používateľa naoko '
              '(`applyResolvedUser(null)`) a zmazali históriu hľadaní všetkých účtov. Kontrola PR 379 (CodeRabbit, 1. kolo, '
              'architektonický nález) to isté pozorovala na rozhraní medzi `api.ts` a `AuthContext`. K tomu samostatné, no súvisiace '
              'okno (R145, 3. kolo kontroly PR 379, CodeRabbit, Minor): zápis nového hľadania do histórie (`saveResultsToHistory`, '
              '`frontend/src/components/dashboard/modules/search/hooks/useSearchApi.tsx` riadky 102 až 120, volaný na riadku 184) '
              'môže po vymazaní histórie druhou kartou (ktorákoľvek z príčin 1 až 3, alebo skutočná strata prihlásenia) kľúč znova '
              'vytvoriť, ak odpoveď servera na požiadavku prijatú pred stratou prihlásenia príde až po vymazaní; druhá karta zmenu '
              'úložiska nezistí (jediný poslucháč udalosti `storage` v aplikácii je diagnostický, `feedKeyboardDiagnostics.ts`). '
              'Dôsledok oboch javov dnes (po opravách nálezu 461 a R144): používateľ aj pri nepotvrdenej strate prihlásenia vidí seba '
              'ako odhláseného, kým sa relácia pri ďalšej akcii neoverí znova, a história hľadaní sa zmaže (prípadne ju druhá karta '
              'na jednu požiadavku znova zapíše) – ide o lokálnu históriu hľadaní, nie o údaje na serveri. Pravdepodobnosť vyžaduje '
              'súbeh prechodného výpadku (5xx, sieť) presne s overovaním relácie na pozadí; mimo vynúteného testu v Chromiu to nebolo '
              'pozorované.',
         note='JASNÉ (diagnóza je overená čítaním kódu aj vynúteným testom v Chromiu; otvorený je rozsah a tvar opravy). Zaradenie '
              'PRED NASADENÍM: ide o ten istý druh chyby ako 454 až 456 (hrubé/predčasné vyhodnotenie stavu účtu pri prechodnom '
              'zlyhaní), v tom istom balíku, a dotýka sa základného toku „zostať prihlásený“, nie len histórie hľadaní. Dopad je '
              'stredný, nie vysoký: spúšťa ho len súbeh dvoch zriedkavých udalostí (prechodný výpadok a práve prebiehajúce overenie '
              'relácie) a používateľ sa pri ďalšej akcii opäť uvidí prihlásený, žiadne údaje na serveri sa nestrácajú ani neunikajú. '
              'Rozhodnutie majiteľa (R93, otázka R146): (A) navrhnúť a opraviť v K96 – odlíšiť potvrdenú stratu prihlásenia od '
              'zlyhanej kontroly (napríklad: za stratu brať len vtedy, keď obnova aj `/auth/me/` vrátia 401, nie iný stavový kód ani '
              'sieťovú chybu) a zatvoriť okno R145 jedným zdieľaným signálom (poslucháč udalosti `storage` namiesto nezávislých kópií '
              'tej istej logiky na 3 miestach); vzhľadom na dotknuté súbory (`api.ts` má 912 riadkov, výnimka z limitu 500 už platí; '
              '`AuthContext.tsx`, `useSearchApi.tsx`) a riziko zásahu do prihlásenia odporúčam pred implementáciou nezávislú kontrolu '
              'R136; (B) nechať zapísané ako zdokumentovanú hranicu a posunúť na samostatné, neskoršie kolo (rovnako ako boli pri K94 '
              'odložené 454 až 456), kým sa neobjaví dôkaz skutočného dopadu mimo vynúteného testu (napríklad z produkčných logov '
              'Railway); (C) ponechať natrvalo a len zdokumentovať. Odporúčanie: medzi A a B podľa toho, koľko ďalších PRED NASADENÍM '
              'opráv má K96 už aj tak (458) – zložitosť (L) je vyššia než pri ostatných kandidátoch K96, preto cenu a prínos necháva '
              'agent na zváženie majiteľovi. Testy pri variante A: Jest (`api.ts`, `AuthContext.tsx`, `useSearchApi.tsx`) so '
              'simulovaným 503 aj sieťovou chybou pri obnove aj pri `/auth/me/`, skúšobné pokazenie (vrátenie k pôvodnému stavu) a '
              'kontrola v Chromiu s dvoma kartami (scenár probe-503 aj zápis po vymazaní). Dopad na E2E: žiadny známy, no zmena '
              'triediacej logiky v `api.ts` je citlivá na prihlasovacie špecifikácie – Codex posúdi pri zmene popisu vetvy. Odhad: '
              'stredný · L. Doplnenie (23. 12. 2026, R147): sem patrí aj odber push po vypršaní relácie – ostáva aktívny, takže '
              'iný účet na tom istom zariadení môže vidieť upozornenia predchádzajúceho; a okno, v ktorom obnova tokenu rozbehnutá '
              'v inej karte po odhlásení cookies vráti (podľa kódu, neoverené testom).',
         dec='ROZHODNUTIE R146', src='K95, kontrola R136 k náleze 461 a kontrola PR 379 (1. a 3. kolo); číslo pridelené pri plánovaní K96 podľa R145'),
    dict(n=464, bucket=P, imp=V, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Odhlásenie s vypršaným prístupovým tokenom server odmietne: rozhranie ukáže odhlásenie, relácia však ostane a dá sa '
                'obnoviť',
         what='Overené v prehliadači (K96, agent, 23. 12. 2026): lokálny backend (daphne) s prístupovým tokenom skráteným na 60 s '
              'namiesto 15 minút, frontend s proxy na backend ako na Railway, Chromium; pomocné skripty mimo repozitára. Po vypršaní '
              'tokenu vráti `POST /api/auth/logout/` 401 aj po opakovaní s novým CSRF tokenom, lebo `logout_view` '
              '(`backend/accounts/views/auth.py:196`) vyžaduje `IsAuthenticated`; `AuthContext.logout` '
              '(`frontend/src/contexts/AuthContext.tsx`, okolo r. 350-403) chybu zahodí a v `finally` ukáže odhlásený stav. Cookies '
              '`refresh_token` a `auth_state` ostanú a refresh token ostane platný: po priamej obnove (200) ukázal `/dashboard` '
              'prihláseného používateľa. S dvoma kartami stačí návrat do druhej karty (udalosť focus): obnova tokenu prejde a nové '
              'otvorenie `/` v prvej karte je znova prihlásené. Po obnovení stránky bez toho vyzerá odhlásene (`/api/auth/me/` 401, '
              'obnova sa nespustí, lebo príznak obnovy sa vymazal). Kontrola: s platným tokenom server odhlásil (200) a cookies '
              'zmazal. Token platí 15 minút a s pripojeným WebSocketom ho počas nečinnosti nič neobnovuje (pri teste žiadna '
              'požiadavka); ako často k tomu dôjde na Railway, som nemeral.',
         note='JASNÉ. PRED NASADENÍM na pokyn majiteľa (23. 12. 2026): na zdieľanom zariadení môže ďalší človek pokračovať v relácii '
              'odhláseného účtu. Návrh po kontrole R136 (karta K96, časť 8): odhlásenie nevyžaduje prístupový token '
              '(`authentication_classes([])`, `AllowAny`), totožnosť sa berie len z platnej refresh cookie, cookies sa zmažú vždy, '
              'CSRF ostáva vynútený middleware a počet požiadaviek sa neobmedzuje (429 by cookies v prehliadači nechalo). Anonymné '
              'odhlásenie potom vráti 200, preto sa mení očakávanie 401 v `accounts/test/test_auth_session_contract.py:57`. Overené '
              'bez zmeny kódu dočasným prepnutím oprávnení: len s refresh cookie 200 a token zneplatnený, bez CSRF tokenu 403. Ide '
              'spolu s nálezom 459 (to isté `logout_view`). Sieťové zlyhanie odhlásenia je samostatný nález. Zložitosť S.',
         dec=None, src='preverenie pre nález 459 (K96, 23. 12. 2026)'),
    dict(n=465, bucket=P, imp=V, eff=ES, pkg='Upozornenia a push',
         kratko='Zmazaný aj deaktivovaný účet si ponechá push odbery a jeho zariadenie ďalej dostáva upozornenia na nové správy',
         what='Overené dočasným testom (K96, agent, 23. 12. 2026; SQLite, test sa po behu zmazal): po `anonymize_user` aj po '
              '`is_active=False` + `save()` ostal účtu riadok `WebPushSubscription`; iný účet mu cez API poslal správu (201), push sa '
              'zaradil a `send_web_push_request` sa pre toto zariadenie zavolal. `backend/accounts/account_deletion.py` odbery nikde '
              'nemaže; `get_active_web_push_subscriptions_for_users` (`backend/accounts/services/webpush_subscriptions.py:88`) '
              'nekontroluje `user__is_active` a priama správa kontroluje len blokovanie. Skutočné doručenie cez push službu som '
              'neskúšal.',
         note='JASNÉ. PRED NASADENÍM (upozornenia zmazanému účtu a jeho údaje o zariadení po zmazaní). Návrh po kontrole R136 (karta '
              'K96, časť 8): pri anonymizácii zmazať odbery účtu (v existujúcej transakcii) a vo výbere na doručenie vyžadovať '
              '`user__is_active=True` (pokryje deaktiváciu v admine aj neskorý zápis); pri deaktivácii sa riadky nemažú, aby sa po '
              'obnovení účtu push vrátil. Ide spolu s nálezom 459. Mimo nálezu: správu zmazanému účtu možno stále poslať (201), lebo '
              'odosielanie nekontroluje `is_active` príjemcu. Zložitosť S.',
         dec=None, src='preverenie pre nález 459 (K96, 23. 12. 2026)'),
    dict(n=466, bucket=A, imp=S_, eff=EM, pkg='Údaje a cache',
         kratko='Keď odhlásenie nedorazí na server, rozhranie ukáže odhlásenie, ale po novom otvorení je používateľ znova prihlásený',
         what='Overené v prehliadači (K96, agent, 23. 12. 2026; prostredie ako pri náleze o vypršanom tokene): odhlasovacia '
              'požiadavka prerušená na sieti, rozhranie ukázalo odhlásený stav, cookies `access_token`, `refresh_token` a '
              '`auth_state` ostali; po novom otvorení `/` prešlo `/api/auth/me/` (200) a zobrazil sa dashboard. Príčina: '
              '`AuthContext.logout` v `finally` vymaže stav bez ohľadu na výsledok a HttpOnly cookies vie zmazať len server.',
         note='JASNÉ. Zaradenie PO NASADENÍ (odporúčanie): treba výpadok siete presne pri odhlásení a rozhodnutie, čo má používateľ '
              'vidieť. Možnosti: ponechať ho prihláseného s hláškou, alebo odhlásenie zopakovať pri ďalšom spustení. Súvisí s nálezom '
              '464 (odhlásenie s vypršaným tokenom), ktorého oprava toto nerieši. Zložitosť M.',
         dec=None, src='preverenie pre nález 459 (K96, 23. 12. 2026)'),
]
