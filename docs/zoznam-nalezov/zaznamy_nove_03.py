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
    dict(n=466, bucket=P, imp=S_, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Keď odhlásenie nedorazí na server, rozhranie ukáže odhlásenie, ale po novom otvorení je používateľ znova prihlásený',
         what='Overené v prehliadači (K96, agent, 23. 12. 2026; prostredie ako pri náleze o vypršanom tokene): odhlasovacia '
              'požiadavka prerušená na sieti, rozhranie ukázalo odhlásený stav, cookies `access_token`, `refresh_token` a '
              '`auth_state` ostali; po novom otvorení `/` prešlo `/api/auth/me/` (200) a zobrazil sa dashboard. Príčina: '
              '`AuthContext.logout` v `finally` vymaže stav bez ohľadu na výsledok a HttpOnly cookies vie zmazať len server.',
         note='JASNÉ. PRED NASADENÍM na pokyn majiteľa (23. 12. 2026), rieši sa samostatne v ďalšom kole po K96. Treba výpadok siete '
              'presne pri odhlásení a rozhodnutie, čo má používateľ vidieť. Možnosti: ponechať ho prihláseného s hláškou, alebo '
              'odhlásenie zopakovať pri ďalšom spustení. Súvisí s nálezom 464 (odhlásenie s vypršaným tokenom, opravené v K96), ktorý '
              'toto nerieši. Pri návrhu treba rátať s K96: miestny push odber sa zruší ešte pred požiadavkou na server, takže po '
              'nedoručenom odhlásení zariadenie push nedostáva, kým po obnovení relácie appka odber znova nezaregistruje (len čítanie '
              'kódu). Zložitosť M.',
         dec='ROZHODNUTIE R148', src='preverenie pre nález 459 (K96, 23. 12. 2026)'),
    dict(n=469, bucket=P, imp=V, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Prihlásenie starým heslom alebo obnova tokenu rozbehnuté počas obnovy hesla ju môžu prežiť',
         what='Príčina: prihlásenie ani obnova tokenu nie sú s obnovou hesla zoradené. Prihlásenie overí staré heslo (hašovanie trvá '
              'stovky milisekúnd) a token vytvorí, až keď obnova ostatné tokeny už zneplatnila; obnova tokenu '
              '(`TokenRefreshSerializer`) prejde kontrolou blacklistu pred potvrdením zneplatnenia a nový token vydá po ňom. '
              'Dôsledok: taká relácia ostane po zmene hesla platná. Požiadavka musí bežať práve v okamihu obnovy (prihlásenie so '
              'znalosťou starého hesla, alebo obnova tokenu s odcudzeným refresh tokenom). Overené pokusom na PostgreSQL 16 (23. 12. '
              '2026): obe cesty po obnove hesla ešte úspešne obnovili reláciu. Zneplatnenie pri obnove (457) ich nepokrýva a oprava '
              '467 ich nemení.',
         note='JASNÉ. Bezpečnostné, ale len pri presnom načasovaní: navrhnuté PRED, rozhodne majiteľ. Možné riešenie: odtlačok hesla '
              'v tokene (SimpleJWT `CHECK_REVOKE_TOKEN`), kontrolovaný pri obnove tokenu aj vo vlastnej autentifikačnej triede; '
              'zapnutie by jednorazovo odhlásilo všetkých. Alternatíva: zámok používateľa pri prihlásení a obnove tokenu. Odhad M.',
         dec=None, src='overovanie nálezu 467 (K96, 23. 12. 2026)'),
    dict(n=471, bucket=P, imp=N, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Odhlásenie v jednej karte môže odhlásiť účet z druhej karty a pôvodnému účtu nechá reláciu a odber na serveri',
         what='`AuthContext.logout` pred požiadavkou na odhlásenie čaká na zrušenie odberu push (najviac 2,5 s, nález 459). '
              '`logout_view` berie totožnosť z refresh cookie v čase požiadavky. Ak sa v tomto okne v inej karte prihlási účet B, '
              'server zneplatní reláciu B a zmaže cookies prehliadača, no reláciu odhlasovaného účtu A nezneplatní (platí do '
              'vypršania, 7 dní) a jeho odber na serveri ostane aktívny. V prehliadači po tom neostanú prihlasovacie cookies, takže sa '
              'z neho nedá dostať do žiadneho účtu. Ak sa navyše nepodarí zrušiť odber v prehliadači, všeobecné upozornenia účtu A '
              '(„Nova sprava“, bez textu a odosielateľa, s číslom konverzácie) môžu na toto zariadenie chodiť ďalej; po otvorení '
              'aplikácia ukáže len dáta prihláseného účtu. Pred K96 bolo okno len príprava a trvanie požiadavky. Overené v prehliadači '
              'so skutočným serverom (lokálny produkčný build, `PushManager` nahradený atrapou, 23. 12. 2026): B sa prihlásil do 0,9 s '
              'po kliknutí na odhlásenie A, potom obnova relácie A uspela a B nie, riadok odberu A ostal aktívny a pri zlyhanom '
              'zrušení ostal odber aj v prehliadači. Doručenie cez skutočnú push službu neoverené.',
         note='JASNÉ. PRED NASADENÍM rozhodnutím majiteľa (23. 12. 2026, R152) pre potvrdené pretrvávanie relácie pôvodného '
              'účtu na serveri a možné doručovanie jeho upozornení; oprava v K97. Treba dve karty, prihlásenie iného účtu do '
              '2,5 s po kliknutí na odhlásenie a pre doručovanie aj zlyhané zrušenie odberu. Nie je to len neželané '
              'odhlásenie: relácia A ostáva na serveri platná, hoci z tohto prehliadača už nedostupná. Možné riešenie: '
              'frontend pošle očakávaný účet a server pri nezhode neodhlási prihláseného ani mu nezmaže cookies; reláciu a '
              'odber A treba ošetriť zvlášť, ešte pred čakaním na prehliadač. Odhad M.',
         dec='ROZHODNUTIE R152', src='recenzia PR #380, CodeRabbit (K96, 23. 12. 2026)'),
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
    dict(n=475, bucket=P, imp=N, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Po odhlásení pri pomalom prehliadači môže na zariadení ostať odber odhláseného účtu a doručovať jeho upozornenia',
         what='Ak prehliadač pri odhlásení účtu A do 2,5 s neodpovie, server nedostane adresu zariadenia a riadok odberu A ostane; '
              'zrušenie odberu v prehliadači beží ďalej. Ak medzitým iná karta začne registráciu pre účet B, oneskorené zrušenie '
              'odber nechá (`unsubscribeExisting` v `pushDeviceRegistration.ts` porovná značku `svaplyPushRegistrationStampV1`), a '
              'keď registrácia B zlyhá, už ho nezruší nikto: zariadenie ďalej dostáva upozornenia účtu A („Nova sprava“, bez textu a '
              'odosielateľa, s číslom konverzácie). Rovnako dopadne zatvorenie karty skôr, než prehliadač odpovie (len čítanie kódu). '
              'Trvá, kým na zariadení úspešne nezaregistruje odber iný účet (server riadok prepíše), kým sa A neodhlási s '
              'odpovedajúcim prehliadačom alebo kým push služba odber neodmietne. Na `main` odber ostáva po každom odhlásení, takže '
              'to nie je regresia; poistka s touto značkou pribudla v K96 (`cf34dedb`). Reprodukované Jest sondou so skutočným '
              'modulom (napodobnený prehliadač a API, 23. 12. 2026): serveru neodišla adresa, `unsubscribe()` sa nezavolalo a odber '
              'ostal. Server overený len čítaním kódu; skutočný prehliadač a iPhone neoverené.',
         note='JASNÉ. PRED NASADENÍM rozhodnutím majiteľa (23. 12. 2026, R154); oprava v K97 spolu s 471, robí kolega. Podmienky sú '
              'úzke: prehliadač mešká viac než 2,5 s a buď registrácia iného účtu v druhej karte zlyhá, alebo sa karta zatvorí skôr, '
              'než prehliadač odpovie. Návrh A (zapamätaná adresa odberu poslaná pri odhlásení, server ju už prijíma) dôsledok '
              'odstráni, ak je úložisko dostupné; návrh B (jeden zámok pre celý prehliadač) rieši aj 473 a 476 až 478. Podrobnosti v '
              'karte K96, časť 9.11. Odhad S pre A, M pre A aj B.',
         dec='ROZHODNUTIE R154', src='recenzia PR #380, Codex (K96, 23. 12. 2026)'),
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
    dict(n=479, bucket=P, imp=S_, eff=ES, pkg='Upozornenia a push',
         kratko='Potiahnutie prstom cez riadok voľby v Upozorneniach zmení nastavenie (voľba sa potvrdí už pri dotyku)',
         what='Riadky voľby v Nastaveniach → Upozornenia (`OptionRow.tsx`) potvrdia voľbu už pri stlačení (`onPointerDown`), nielen '
              'pri kliknutí. Posúvanie stránky prstom začaté na riadku preto zmení nastavenie: na riadku „Zapnuté“ pri Správach '
              'zaregistruje zariadenie a udelí mu súhlas s push, na riadku „Vypnuté“ vypne Správy celému účtu. Reprodukované v '
              'Chromiu s dotykovým oknom 390×844 proti lokálnemu serveru, push služba nahradená simuláciou (24. 12. 2026); posun '
              'začatý na nadpise nič nezmenil. Rovnaké riadky má mobilná aj počítačová verzia a ďalšie voľby na tej obrazovke.',
         note='JASNÉ. Navrhnuté PRED NASADENÍM: nastavenie sa zmení bez úmyslu používateľa vrátane súhlasu s push na zariadení. '
              'Súvisí s testom 2 kroku 43 (nález 470): takto sa mohol po vypnutí obnoviť súhlas, nepotvrdené. Návrh: voliť len pri '
              'kliknutí a upraviť test `OptionRow.extra` („touch optimization“), ktorý dnešné správanie vyžaduje. Na skutočnom iPhone '
              'neoverené. Odhad S.',
         dec=None, src='mapovanie K97 po kroku 43 (agent, 24. 12. 2026)'),
    dict(n=480, bucket=P, imp=S_, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Po prihlásení iného účtu v druhej karte prvá karta ukazuje pôvodný účet, ale zapisuje do nového',
         what='Aplikácia neporovnáva prihlásený účet medzi kartami (`AuthContext` nemá poslucháča `storage` ani `visibilitychange`). '
              'Keď sa v druhej karte používateľ odhlási a prihlási iný účet, prvá karta ďalej ukazuje údaje pôvodného účtu, no jej '
              'požiadavky idú s cookies nového, takže zmena sa zapíše novému účtu. Reprodukované v Chromiu (24. 12. 2026): karta 1 na '
              'Upozorneniach účtu A, v druhej odhlásenie A a prihlásenie B; klik na „Vypnuté“ v karte 1 zapísal voľbu účtu B, nie A.',
         note='JASNÉ. Navrhnuté PRED NASADENÍM: údaje jedného účtu ostávajú na obrazovke a úkony sa vykonajú pod druhým, napríklad '
              'pri striedaní osobného a firemného účtu v jednom prehliadači. Čo presne prepíše uloženie formulára profilu, neoverené. '
              'Možné riešenie: zmena účtu sa zapíše do `localStorage` a ostatné karty sa pri udalosti `storage` a pri návrate do '
              'popredia načítajú znova. Súvisí s nálezom 471. Odhad S.',
         dec=None, src='mapovanie K97 (agent, 24. 12. 2026)'),
]
