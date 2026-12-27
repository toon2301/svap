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
              'pozorované. Od 26. 12. 2026 (revízia PR #381, R157) obnova tokenu pri chybe databázy vracia 503, neoveruje '
              'prístupovú cookie a klient reláciu nezruší; z bodu (2) tak ostáva len overenie prístupového tokenu.',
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
              'v inej karte po odhlásení cookies vráti (podľa kódu, neoverené testom). ROZHODNUTÉ (27. 12. 2026, R146 a R159): rieši '
              'sa spolu s č. 485 (odber viazaný na reláciu) v samostatnom kole s kontrolou R136; kvôli súkromiu patrí medzi '
              'priority pred verejným spustením.',
         dec='ROZHODNUTIE R146', src='K95, kontrola R136 k náleze 461 a kontrola PR 379 (1. a 3. kolo); číslo pridelené pri plánovaní K96 podľa R145'),
    dict(n=473, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Vypnutie Správ, ktoré ešte čaká na odpoveď, zruší súhlas a odber aj po zapnutí v inej karte, ktorá ukazuje úspech',
         what='`disablePushMessages` po odpovedi na zápis `false` zruší súhlas zariadenia a odber v prehliadači bez ohľadu na to, čo '
              'sa stalo medzitým. Ak v inom okne alebo karte prebehne zapnutie ešte pred touto odpoveďou, zapnutie uspeje (voľba na '
              'serveri zapnutá, karta ukazuje „Zapnuté“ bez chyby), no následne sa zariadeniu zruší súhlas aj odber. Upozornenia naň '
              'nechodia, kým používateľ v Nastaveniach zapnutie znova nepotvrdí. Na `main` je poradie krokov rovnaké (bez súhlasu, '
              'ktorý pridal nález 459). Po oprave 472 to platí aj pre klik na „Vypnuté“ v staršej karte, lebo aj ten teraz čaká na '
              'server. Zreprodukované Jest sondou a v prehliadači so skutočným serverom (lokálny produkčný build, dve karty, zdržaná '
              'odpoveď na vypnutie, 23. 12. 2026).',
         note='JASNÉ. Navrhnuté PO NASADENÍ: treba vypnúť v jednej karte a zapnúť v druhej, kým odpoveď na vypnutie ešte nedošla '
              '(pomalá sieť). Možné riešenie: zapnutie zapíše svoj začiatok (obdoba `markPushDisableStart`) a oneskorené vypnutie '
              'potom súhlas ani odber nezruší; Jest test. Odhad S.',
         dec=None, src='overovanie nálezu 472 (K96, 23. 12. 2026)'),
    dict(n=474, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='V staršej karte klik na už vybranú voľbu kategórie upozornení nič nezapíše, hoci ju inde medzitým zmenili',
         what='`useNotificationCategories` volá `updatePreference` bez `force`, takže klik na hodnotu, ktorú karta už ukazuje, '
              'neposiela `PATCH`. Ak kategóriu medzitým zmenila iná karta alebo zariadenie, klik v staršej karte ju neopraví a chyba '
              'sa neukáže. Rovnaká skratka ako pri nálezoch 470 a 472, bez úkonov na zariadení. Hlavný vypínač ju nemá, lebo vždy '
              'zapisuje opak zobrazenej hodnoty. Overené len čítaním kódu.',
         note='JASNÉ. Navrhnuté PO NASADENÍ: treba dve karty alebo zariadenia a klik na už vybranú voľbu. Možné riešenie: kategórie '
              'zapisovať s `force`, prípadne voľby pri návrate na kartu načítať znova. Odhad S.',
         dec=None, src='kontrola po sebe k nálezu 472 (K96, 23. 12. 2026)'),
    dict(n=476, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Zlyhané vypnutie Správ v druhej karte ticho zruší zapínanie rozbehnuté v prvej',
         what='`disablePushMessages` zapíše začiatok vypínania (`markPushDisableStart`) ešte pred zápisom na server, takže ho '
              'zapínanie v inej karte uvidí aj vtedy, keď vypnutie potom zlyhá (chyba servera alebo siete). Zapínanie potom voľbu '
              'nezapíše, vytvorený odber zruší a skončí bez chyby; chybu ukáže len druhá karta. Nová regresia K96 (poistka z opravy '
              '470; na `main` zlyhané vypnutie zapínanie neruší). Pomôže nový klik na „Zapnuté“ (len čítanie kódu). Reprodukované '
              'Jest sondou so skutočným modulom (napodobnený prehliadač a API) s chybou servera aj bez internetu (druhý prípad je v '
              'praxi nepravdepodobný, lebo pripojenie majú obe karty spoločné); v skutočnom prehliadači neoverené.',
         note='JASNÉ. PO NASADENÍ rozhodnutím majiteľa (23. 12. 2026, R154): treba dve karty a zlyhané vypnutie práve počas '
              'zapínania. Rieši ho návrh B z karty K96 (časť 9.11). Odhad S.',
         dec='ROZHODNUTIE R154', src='recenzia PR #380, CodeRabbit (K96, 23. 12. 2026)'),
    dict(n=477, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Oneskorený zápis „Zapnuté“ môže na serveri prepísať novšie „Vypnuté“',
         what='Ak server spracuje zapnutie z jednej karty až po neskoršom vypnutí z druhej, voľba Správ ostane zapnutá, hoci posledný '
              'klik bol „Vypnuté“. Tento prehliadač nič nedostáva (zapínanie po odpovedi zbadá vypnutie, odber zruší a súhlas '
              'nezapíše), no iné zariadenia s odberom upozornenia dostávajú ďalej; prvá karta ukazuje „Zapnuté“, druhá „Vypnuté“. '
              'Súbeh dvoch zápisov voľby je aj na `main`; od opravy 470 ho vyvolá aj klik na „Zapnuté“ v karte, ktorá už „Zapnuté“ '
              'ukazuje. Reprodukované Jest sondou s prehodeným poradím spracovania (napodobnený prehliadač a API); so skutočným '
              'serverom neoverené.',
         note='JASNÉ. PO NASADENÍ rozhodnutím majiteľa (23. 12. 2026, R154): treba, aby server spracoval dve požiadavky v opačnom '
              'poradí. Návrh B z karty K96 (časť 9.11) to v jednom prehliadači vyrieši; medzi zariadeniami by bolo treba poradie '
              'alebo verziu na serveri. Odhad S.',
         dec='ROZHODNUTIE R154', src='recenzia PR #380, CodeRabbit (K96, 23. 12. 2026)'),
    dict(n=478, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Prerušené zapínanie môže zrušiť odber z novšieho zapnutia v tom istom prehliadači',
         what='Karta A zapína a čaká na server; v iných kartách sa medzitým Správy vypnú a znova zapnú. A po odpovedi zbadá vypnutie '
              'a zruší odber prehliadača, teda aj ten, ktorý vytvorilo novšie zapnutie. Potom si ho sama obnoví (automatická '
              'registrácia v `usePushMessagesPreference.ts`, lebo súhlas aj voľba platia), takže výsledok je v poriadku; keby obnova '
              'zlyhala, ukáže chybu a zariadenie ostane bez odberu do ďalšieho štartu aplikácie alebo otvorenia Nastavení (len '
              'čítanie kódu). Nový kód K96. Reprodukované Jest sondou s tromi kartami (napodobnený prehliadač a API).',
         note='JASNÉ. PO NASADENÍ rozhodnutím majiteľa (23. 12. 2026, R154): prakticky bez dopadu, lebo sa sám opraví. Rieši ho návrh '
              'B z karty K96 (časť 9.11). Odhad S.',
         dec='ROZHODNUTIE R154', src='recenzia PR #380, CodeRabbit (K96, 23. 12. 2026)'),
    dict(n=481, bucket=A, imp=N, eff=ES, pkg='Service worker a PWA',
         kratko='Odhlásenie bez pripojenia skončí na chybovej stránke prehliadača namiesto úvodnej obrazovky',
         what='Po kliknutí na „Odhlásiť sa“ bez internetu aplikácia zruší stav v karte a volá `router.replace(\'/\')` '
              '(`AuthContext.tsx`, riadok 454). Dáta stránky idú vždy zo siete (`public/sw.js`, požiadavky RSC bez zálohy), takže '
              'prehliadač ukáže vlastnú chybovú stránku. Reprodukované v Chromiu na počítači aj v mobilnom zobrazení; na `main` je '
              'rovnaký kód presmerovania.',
         note='JASNÉ. Nie je to únik relácie: od K97 (nález 466) sa odhlásenie dokončí pri ďalšom spustení aplikácie. Správanie '
              'obrazovky majiteľ v R156 ponechal. Možné riešenie: záložná stránka bez siete v service workeri alebo presmerovanie bez '
              'dopytu na server; zmena vzhľadu potrebuje schválenie (R49). Neoverené na iPhone.',
         dec=None, src='overenie K97 v Chromiu a kontrola vlastnej zmeny (24. 12. 2026)'),
    dict(n=482, bucket=A, imp=N, eff=ES, pkg='Navigácia – drobnosti',
         kratko='Na mobile lišta o stave pripojenia prekryje tlačidlo menu',
         what='`OfflineIndicator.tsx` (riadok 66) zobrazuje lištu pevne hore (`fixed top-0 … z-50`) a prekryje hlavičku s tlačidlom '
              '„Menu“ na mobile. Kým lišta svieti, menu sa nedá otvoriť, teda ani odhlásiť. Zistené v mobilnom zobrazení Chromia.',
         note='JASNÉ. Menu otvorené pred výpadkom ostáva použiteľné. Neoverené na iPhone (výrez a bezpečná zóna). Riešenie mení '
              'vzhľad, preto najprv návrh majiteľovi (R49).',
         dec=None, src='overenie K97 v Chromiu a kontrola vlastnej zmeny (24. 12. 2026)'),
    dict(n=483, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='Zoznam povolených hlavičiek CORS má meno, ktoré knižnica nepoužíva',
         what='`backend/swaply/settings_split/cors_csrf.py` (riadok 25) definuje `CORS_ALLOWED_HEADERS`, no django-cors-headers číta '
              '`CORS_ALLOW_HEADERS`. Hlavičky zo zoznamu (napríklad `sentry-trace`, `baggage`, `x-device-type`) sa preto pri '
              'predbežnej kontrole z inej domény nepovoľujú. K97 pridalo správne nastavenie len pre `X-Svaply-Account` (riadok 45).',
         note='JASNÉ (overené živou predbežnou kontrolou v K97). Dnes bez známeho dopadu; či produkcia volá API z inej domény, '
              'neoverené. Oprava: zlúčiť zoznamy do `CORS_ALLOW_HEADERS` po overení, ktoré hlavičky sú potrebné.',
         dec=None, src='overenie K97 v Chromiu a kontrola vlastnej zmeny (24. 12. 2026)'),
    dict(n=484, bucket=A, imp=N, eff=EM, pkg='Profil a identita',
         kratko='Odložené odhlásenie po pomalom prenose môže ukončiť novšie prihlásenie toho istého účtu.',
         what='`backend/accounts/views/auth.py`, `_targets_other_session`: server odvodzuje čas kliknutia z času spracovania (`time() '
              '- intent_age_ms`), takže prenos požiadavky posunie kliknutie neskôr. Reprodukované testom (26. 12. 2026): s 5 s '
              'prenosu server ukončil reláciu, ktorá vznikla po kliknutí; bez oneskorenia ju nechal. PODMIENKY: prvý pokus o '
              'odhlásenie zlyhal a zámer čaká, ten istý účet sa v inej karte prihlásil po kliknutí a pred odoslaním opakovania, a to '
              'v čase kratšom než prenos opakovanej požiadavky; prihlásenie heslom čakajúci zámer po úspechu zmaže, takže opakovanie '
              'ho musí prečítať ešte predtým. DÔSLEDOK: novšia relácia sa ukončí a používateľ sa musí prihlásiť znova; iný účet '
              'chráni `expected_user_id`.',
         note='JASNÉ (reprodukované na serveri; v prehliadači teoretické). Majiteľ túto úzku výnimku prijal (R157), oprava sa '
              'neplánuje. Presnú záruku by dala identita relácie, no podľa kontroly R136 ju treba čítať pri kliknutí z úložiska, inak '
              'by odhlásenie mohlo zlyhať opačným smerom (používateľ ostane prihlásený); spoločný zámok sa nezavádza (R155). Odhad: '
              'nízky · M.',
         dec='ROZHODNUTIE R157', src='kontrola PR #381 (Codex), overené 26. 12. 2026'),
    dict(n=485, bucket=P, imp=S_, eff=EM, pkg='Upozornenia a push',
         kratko='Push odber môže po odhlásení ostať na serveri, keď sa odložené odhlásenie nedostane k pôvodnej cookie.',
         what='`backend/accounts/views/auth.py`, `logout_view`: odložená požiadavka bez platnej refresh cookie vráti 200 bez zmazania '
              'odberu, rovnako `session_kept` pri cookie iného účtu, a klient zámer aj s adresou zahodí '
              '(`frontend/src/lib/pendingLogout.ts`, `settlePendingLogout`). Reprodukované testom na serveri (26. 12. 2026): po takej '
              'odpovedi riadok odberu ostal. PODMIENKY: (a) odhlásenie sa odložilo, lebo server neodpovedal; (b) prehliadač odber pri '
              'kliknutí nezrušil (stránka sa zavrela skôr alebo zrušenie zlyhalo); (c) pri opakovaní už nie je pôvodná cookie: '
              'vypršala (platí od poslednej obnovy, zámer 7 dní od kliknutia) alebo ju nahradilo prihlásenie iného účtu (napríklad '
              'odkazom na overenie e-mailu), prípadne odhlásenie opakovane zlyháva a následné prihlásenie heslom zámer po úspechu '
              'zmaže (`withPendingLogoutSettled`). DÔSLEDOK: upozornenia odhláseného účtu môžu na tomto zariadení chodiť ďalej, kým '
              'push služba odber nezruší, adresu si nezaregistruje iný účet alebo ich používateľ nevypne. DOPLNENÉ (27. 12. 2026, 4. '
              'kolo kontroly PR #381, R159): tá istá stavba odloženého odhlásenia vie zastaviť prihlásenie cez Google (novinka K97). '
              'Keď server pri opakovaní reláciu ukončí, ale mazanie odberu zlyhá v databáze, odpovie 400 `logout_failed` a cookies '
              'nezmaže; `useGoogleLogin` vtedy okno zavrie a ukáže chybu prihlásenia cez Google. Ďalší klik, obnovenie pripojenia, '
              'návrat na kartu alebo nové načítanie pokus zopakujú; po prvom úspechu sa Google odblokuje, najneskôr po 7 dňoch. '
              'Jeden záznam čakajúceho odhlásenia nesie dve úlohy: ukončiť reláciu (to prihlásenie vie prevziať, č. 471) a zmazať '
              'odber (potrebuje cookie odhláseného účtu). Samotné pustenie Google by nestačilo: po takej odpovedi starou prístupovou '
              'cookie ešte prešlo `/api/auth/me/` (overené dočasným testom; platí najviac 15 minút), takže aplikácia by odhlásený '
              'účet mohla prihlásiť späť (čítanie kódu).',
         note='JASNÉ (server reprodukovaný, časť v prehliadači z čítania kódu). Zvyčajne to nenastane: prehliadač odber ruší už pri '
              'kliknutí a server ho po odpovedi 404 alebo 410 vypne. Zaradenie PRED NASADENÍM určil majiteľ (R157). Súvisí s č. 463 '
              '(životnosť odberu nie je viazaná na reláciu, R147) a č. 459. Návrh: riešiť spolu s č. 463 na serveri (odber viazať na '
              'reláciu, ktorá ho zaregistrovala, a s jej koncom ho zmazať alebo prestať doručovať); mení model údajov. Majiteľ (R159): '
              'spoločné riešenie č. 485 a 463 v samostatnom kole s kontrolou R136, priorita pred verejným spustením; kolo má vyriešiť '
              'aj zastavené prihlásenie cez Google. Odhad: stredný · M.',
         dec='ROZHODNUTIE R157', src='kontrola PR #381 (CodeRabbit, súhrnná recenzia), overené 26. 12. 2026'),
    dict(n=486, bucket=A, imp=N, eff=EM, pkg='Údaje a cache',
         kratko='Oneskorená požiadavka so zneplatneným tokenom môže zmazať nanovo zaregistrovaný push odber toho istého účtu.',
         what='`backend/accounts/authentication.py`, `PresentedRefreshToken` neoveruje blacklist a `backend/accounts/views/push.py`, '
              '`remove_push_subscription_on_logout`, maže odber podľa účtu a adresy. Reprodukované testom (26. 12. 2026): po '
              'odhlásení, novom prihlásení a novej registrácii tej istej adresy zmazala opakovaná požiadavka so starou cookie nový '
              'riadok. PODMIENKY: požiadavka so starou cookie odíde pred novým prihlásením a server ju spracuje až po novej '
              'registrácii odberu. DÔSLEDOK: upozornenia na zariadení prestanú chodiť, kým sa odber neobnoví (automaticky pri ďalšom '
              'štarte aplikácie, ak je voľba zapnutá); nič sa neprezradí.',
         note='JASNÉ (reprodukované na serveri; v prehliadači teoretické). Vynechanie blacklistu je zámer: reláciu treba ukončiť aj '
              'tokenom, ktorý medzitým vymenila rotácia. Návrh: riešiť spolu s č. 463 (odber viazaný na reláciu). Odhad: nízky · M.',
         dec='ROZHODNUTIE R157', src='kontrola PR #381 (CodeRabbit, súhrnná recenzia), overené 26. 12. 2026'),
    dict(n=487, bucket=P, imp=S_, eff=ES, pkg='Upozornenia a push',
         kratko='Pri dvoch zámeroch odhlásenia sa posiela len najnovší a adresa odberu zo staršieho sa na serveri nepoužije.',
         what='`frontend/src/lib/pendingLogout.ts`, `settlePendingLogout` posiela len najnovší zámer; po úspechu server reláciu '
              'ukončí a cookies zmaže, takže starší zámer s adresou odíde až bez cookie a server odber nezmaže (č. 485). '
              'Reprodukované testom Jest (26. 12. 2026): odišla najprv požiadavka bez adresy, potom s adresou. PODMIENKY: dve '
              'kliknutia na odhlásenie toho istého účtu v dvoch kartách takmer naraz (inak sa druhá karta po udalosti úložiska '
              'odhlási sama), novší zámer bez adresy (zapamätaná adresa chýba, napríklad odber spred nasadenia alebo zmazané '
              'úložisko, a prehliadač neodpovedal) a miestne zrušenie odberu zlyhalo. DÔSLEDOK: upozornenia odhláseného účtu môžu na '
              'zariadení chodiť ďalej.',
         note='JASNÉ (reprodukované; v prehliadači teoretické). Obe karty adresu zvyčajne dostanú zo zapamätanej hodnoty. Zaradenie '
              'PRED NASADENÍM určil majiteľ (R157). Návrh: pri odoslaní vziať adresu z ktoréhokoľvek zámeru toho istého účtu a po '
              'úspechu zmazať staršie, alebo riešiť s č. 463. Odhad: stredný · S.',
         dec='ROZHODNUTIE R157', src='kontrola PR #381 (CodeRabbit, súhrnná recenzia), overené 26. 12. 2026'),
    dict(n=488, bucket=A, imp=N, eff=ES, pkg='Profil a identita',
         kratko='Overenie e-mailu prihlási používateľa bez ukončenia doterajšej relácie prehliadača.',
         what='`backend/accounts/views/auth_registration_views.py`, úspešné overenie e-mailu vydá nový refresh token a nastaví '
              'cookies, ale na rozdiel od prihlásenia heslom a cez Google (č. 471) reláciu z doterajšej cookie neukončí. Zistené '
              'kontrolou R136 a overené čítaním kódu (26. 12. 2026). DÔSLEDOK: refresh token doterajšej relácie, aj iného účtu, platí '
              'na serveri do vypršania, hoci ho prehliadač už nemá; push odber predošlého účtu neruší žiadne prihlásenie bez '
              'odhlásenia (patrí k č. 463).',
         note='JASNÉ (čítanie kódu, bez testu). Rovnako sa na `main` správalo každé prihlásenie, preto PO NASADENÍ. Návrh: po '
              'úspešnom nastavení nových cookies ukončiť reláciu z pôvodnej refresh cookie ako pri prihlásení heslom '
              '(`end_replaced_session`), s testom. Odhad: nízky · S.',
         dec='ROZHODNUTIE R157', src='kontrola R136 k 2. kolu PR #381'),
    dict(n=489, bucket=P, imp=S_, eff=EM, pkg='Upozornenia a push',
         kratko='Upozornenia na správy chodia vždy po slovensky a bez diakritiky, aj pre používateľa s iným jazykom aplikácie.',
         what='Server posiela v každom upozornení pevný nadpis „Nova sprava“ a text „Mas novu spravu v aplikacii Svaply.“ '
              '(`backend/accounts/services/webpush_delivery.py` riadky 27 a 28); `frontend/public/sw.js` má rovnako pevné náhradné '
              'texty „Spravy“ a „Mas novu spravu.“ (riadky 9 a 10) a tlačidlá „Otvorit“ a „Zavriet“ (riadky 147 a 152). Jazyk '
              'používateľa server pri účte ani pri odbere neukladá (hľadané v `backend/accounts`), aplikácia pritom podporuje šesť '
              'jazykov. DÔSLEDOK: anglicky, česky, nemecky, maďarsky alebo poľsky hovoriaci používateľ dostane upozornenie po '
              'slovensky; slovenský používateľ text bez diakritiky.',
         note='JASNÉ (čítanie kódu; na skutočnom zariadení neoverené). Zaradenie PRED NASADENÍM: preklady pre spúšťacie jazyky. '
              'Vzniklo pri mapovaní K98. Návrh na rozhodnutie pred opravou: (A) server pošle len typ upozornenia a service worker '
              'použije jazyk, ktorý mu uloží aplikácia (bez migrácie); (B) server uloží jazyk k odberu pri registrácii a pošle '
              'preklad (migrácia); (C) len opraviť diakritiku. Na iPhone treba overiť v nainštalovanej PWA. Odhad: stredný · M.',
         dec=None, src='mapovanie K98 (27. 12. 2026)'),
]
