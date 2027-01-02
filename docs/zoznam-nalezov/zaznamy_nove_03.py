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
              '`OutstandingToken` a 96 `BlacklistedToken` denne (odhad z nastavenia, nie meranie na produkcii). DOPLNENÉ (27. 12. 2026, '
              'K98): push sa odteraz doručuje len na odber s nezneplatneným tokenom v `OutstandingToken` a najviac 30 dní od '
              'poslednej obnovy, preto čistenie musí vypršané tokeny nechať aspoň 30 dní; `flushexpiredtokens` hneď po vypršaní by '
              'limit neaktivity push potichu skrátil na 7 dní.',
         note='JASNÉ. Zaradenie PO NASADENÍ: pre používateľa nie je nič viditeľné a prvé mesiace tabuľky nezaťažia; čistenie sa dá '
              'doplniť kedykoľvek, ak maže len záznamy, ktoré už push nepotrebuje. Dopad je stredný, lebo rast je bez hranice '
              '(veľkosť databázy a záloh, pomalšie dotazy v správe), prejaví sa však až po mesiacoch. Oprava je malá (R122): denná '
              'úloha Celery podľa vzoru `purge_old_bug_reports_task` v `swaply/celery.py`, ktorá zmaže len `OutstandingToken` '
              'vypršané pred viac ako `WEB_PUSH_MAX_INACTIVITY` (30 dní; `BlacklistedToken` sa zmaže kaskádou). Priame volanie '
              '`flushexpiredtokens` nestačí: maže hneď po vypršaní a limit neaktivity push by skrátilo na 7 dní. Rozhodnutie '
              'majiteľa (R93): či sa úloha pridá do plánovača Celery (Celery Beat na Railway beží, potvrdil majiteľ 27. 12. 2026) '
              'alebo sa spúšťa inak. Testy: backend (úloha zmaže záznamy vypršané pred viac ako 30 dňami aj ich `BlacklistedToken`; '
              'vypršané v posledných 30 dňoch a nevypršané ostanú, odber naviazaný na taký token sa doručí a obnova platným tokenom '
              'po spustení funguje; skúšobné pokazenie: mazanie hneď po vypršaní). Dopad na E2E: žiadny. Ručný test sa nevyžaduje '
              '(R130, bez viditeľnej zmeny). Odhad: stredný · S.',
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
    dict(n=488, bucket=A, imp=N, eff=ES, pkg='Profil a identita',
         kratko='Overenie e-mailu prihlási používateľa bez ukončenia doterajšej relácie prehliadača.',
         what='`backend/accounts/views/auth_registration_views.py`, úspešné overenie e-mailu vydá nový refresh token a nastaví '
              'cookies, ale na rozdiel od prihlásenia heslom a cez Google (č. 471) reláciu z doterajšej cookie neukončí. Zistené '
              'kontrolou R136 a overené čítaním kódu (26. 12. 2026). DÔSLEDOK: refresh token doterajšej relácie, aj iného účtu, platí '
              'na serveri do vypršania, hoci ho prehliadač už nemá; push odber predošlého účtu neruší žiadne prihlásenie bez '
              'odhlásenia (patrí k č. 463). DOPLNENÉ (27. 12. 2026, K98, commit `bfcac178`): overenie e-mailu odteraz zmaže push '
              'odbery doterajšej relácie z cookie; jej refresh token však stále neukončí, ostáva teda len táto časť.',
         note='JASNÉ (čítanie kódu, bez testu). Rovnako sa na `main` správalo každé prihlásenie, preto PO NASADENÍ. Návrh: po '
              'úspešnom nastavení nových cookies ukončiť reláciu z pôvodnej refresh cookie ako pri prihlásení heslom '
              '(`end_replaced_session`), s testom. Odhad: nízky · S.',
         dec='ROZHODNUTIE R157', src='kontrola R136 k 2. kolu PR #381'),
    dict(n=490, bucket=A, imp=N, eff=EM, pkg='Údaje a cache',
         kratko='Upozornenie príde medzi rotáciou tokenu a presunom väzby odberu a stratí sa; po zlyhanom presune zariadenie nedostáva '
                'žiadne',
         what='Pripomienky CodeRabbitu k PR 382 (27. 12. 2026), overené dočasnými testami (K98, agent). Obnova prihlásenia zneplatní '
              'starý refresh token a vydá nový v jednej transakcii (`token_refresh_cookie_view`, '
              '`backend/accounts/views/token_refresh_cookie.py`); väzbu odberu na nový token presunie až potom samostatná transakcia '
              '(`_move_push_subscriptions` volá `refresh_web_push_session`). Doručovanie vyžaduje väzbu s nezneplatneným tokenom, '
              'preto: (1) upozornenie vyhodnotené v tomto okne sa zariadeniu nedoručí a neskôr sa neopakuje (SQLite aj PostgreSQL: '
              'worker s vlastným spojením videl 0 odberov; dĺžku okna som nemeral); (2) keď presun zlyhá (skúšobne '
              '`OperationalError`), obnova vráti 200, ale zariadenie nedostane žiadne upozornenie, kým neprejde ďalšia obnova alebo '
              'nová registrácia po spustení appky. Nikdy sa nedoručí viac, než je dovolené, ide len o dostupnosť. Kým je väzba '
              'zastaraná, oneskorené odhlásenie staršej relácie s tou istou adresou môže riadok aj zmazať '
              '(`delete_web_push_subscriptions_for_session`, z čítania kódu). Od K98 zlyhaný presun zapíše chybu s typom výnimky, '
              'takže ho vidno v Sentry.',
         note='JASNÉ. Rozhodnutie R161 (variant A): v K98 sa doručovanie kvôli tomuto nemení. Zaradenie PO NASADENÍ, dopad nízky '
              '(krátke okno alebo chyba databázy, len dostupnosť). Zamietnutý variant B (presun v transakcii rotácie, návrh '
              'CodeRabbitu): v skúške na PostgreSQL pri zámku používateľa až v presune vzniklo zablokovanie s obnovou hesla, ktorá '
              'chybu prehltla a token nástupcu nezneplatnila; so zámkom pred rotáciou zablokovanie nevzniklo, no mení sa cesta obnovy '
              'prihlásenia a zlyhaný presun to nerieši. Možné budúce riešenie (variant C): doručovať, kým má relácia odberu '
              '(`session_id`) ešte nejaký nezneplatnený token (`_belongs_to_session`, `backend/accounts/refresh_sessions.py`), '
              'namiesto väzby na konkrétny `jti`. Odstráni medzeru aj zlyhaný presun bez časových heuristík, ale mení schválené '
              'pravidlo K98, časť filtra by bežala v Pythone a súbeh s odhlásením by musela strážiť `session_is_revoked`; tento '
              'filter zatiaľ nie je implementovaný ani vyskúšaný. Testy pri oprave: doručenie v okne aj po zlyhanom presune; po '
              'odhlásení a obnove hesla sa nedoručí. Dopad na E2E: žiadny. Odhad: nízky · M.',
         dec='ROZHODNUTIE R161', src='recenzia CodeRabbitu k PR 382 a overenie agentom (K98, 27. 12. 2026)'),
    dict(n=491, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Po strate prihlásenia pri obnove chodia zariadeniu ďalej upozornenia pôvodného účtu, aj na zdieľanom zariadení',
         what='Overené testom (K98, agent, 27. 12. 2026, SQLite) a čítaním kódu. Ak sa odpoveď úspešnej obnovy nedostane do '
              'prehliadača (reprodukované v Chromiu zatvorením karty bez service workera; výpadok siete po zápise na serveri je len '
              'úvaha), prehliadač si nechá starý, už zneplatnený token: ďalšia obnova vráti 401 a appka ukáže prihlásenie. Odber je '
              'však na serveri naviazaný na nový token, ktorý nik nezneplatnil, a appka pri strate relácie odber v prehliadači neruší '
              '(obsluha `auth:session-invalid` v `AuthContext.tsx`; rušenie beží len pri odhlásení, `releaseDevicePushOnLogout`). '
              'Upozornenia pôvodného účtu tak na zariadení chodia ďalej, najviac 30 dní od poslednej obnovy. ZDIEĽANÉ ZARIADENIE '
              '(serverový test): prihlásenie, aj iného účtu, kým je stará cookie v prehliadači (najviac 7 dní), reláciu ukončí a push '
              'skončí; po vypršaní cookie ho prihlásenie iného účtu neukončí a chodí ďalej, kým ten účet na zariadení upozornenia '
              'nezapne. Upozornenie je všeobecné („Nova sprava“, „Mas novu spravu v aplikacii Svaply.“), bez textu správy a mena; ku '
              'konverzácii server pustí len účastníka (čítanie kódu).',
         note='JASNÉ. Posúdenie závažnosti: nízka. Prezradí len to, že pôvodný účet dostal správu (bez obsahu a mena), a musí sa '
              'stretnúť stratená odpoveď, zdieľané zariadenie a buď žiadne prihlásenie, alebo prihlásenie až po 7 dňoch bez zapnutia '
              'upozornení. Pred K98 chodili upozornenia v tomto prípade bez časového limitu. Zaradenie PO NASADENÍ; ak majiteľ '
              'považuje už samotné upozornenie na zdieľanom zariadení za neprijateľné, presunúť medzi PRED NASADENÍM. Príbuzný prípad '
              'vypršanej relácie (appka neotvorená viac ako 7 dní) je zvyškové riziko nálezu 463. Možné riešenie (neimplementované): '
              'pri potvrdenej strate relácie zrušiť odber priamo v prehliadači (`unsubscribe()`, bez volania servera); po novom '
              'prihlásení ho `PushDeviceSync` podľa súhlasu obnoví. Pokryje aj vypršanú reláciu, len čo sa appka na zariadení otvorí. '
              '`AuthContext.tsx` má 494 riadkov, logika patrí do nového súboru. Treba overiť na skutočnom iPhone. Dopad na E2E: '
              'žiadny známy. Súvisí s č. 463 a 490. Odhad: nízky · S.',
         dec='ROZHODNUTIE R161', src='kontrola návrhu podľa R136 a overenie agentom (K98, 27. 12. 2026)'),
    dict(n=494, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Tokeny deaktivovaného účtu po opätovnej aktivácii znova platia (administrácia aj Google prihlásenie)',
         what='Deaktivácia cez User.save() (administrácia) nezneplatní obnovovacie tokeny: blacklist_user_tokens volajú len '
              'UserQuerySet.update() a account_deletion. Prihlásenie cez Google (accounts/views/google_oauth_simple.py, existujúci '
              'účet) nekontroluje is_active, vydá tokeny a hlási úspech. Počas deaktivácie ich server odmieta (/api/auth/me/ 401, '
              'obnova 401), po opätovnej aktivácii platia (lokálne overené 27. 12. 2026: obnova 200 v oboch prípadoch).',
         note='JASNÉ. Nízke: počas deaktivácie nedávajú prístup. Prejaví sa, ak sa zablokovaný účet neskôr obnoví: stará relácia '
              'ožije, kým sa nezmení heslo. Oprava: zneplatniť tokeny pri prechode is_active na False aj v save() a v Google '
              'prihlásení odmietnuť neaktívny účet. Odhad S.',
         dec=None, src='vlastné overenie pri návrhu K99 (27. 12. 2026)'),
    dict(n=495, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Po odhlásení ostane spojenie WebSocket s tokenom z tej relácie otvorené a ďalej prijíma udalosti',
         what='Prístupový token nenesie identitu relácie a ani swaply/ws_auth.py, ani accounts/consumers.py ukončenú reláciu '
              'neoverujú. Odhlásenie zneplatní obnovovací token, otvorené spojenie však ostane (limit daphne je 24 hodín) a nové sa '
              'dá otvoriť, kým prístupový token nevyprší. Klient po opustení prihlásenej časti spojenie zatvorí; týka sa to kópie '
              'tokenu alebo klienta, ktorý spojenie nezatvorí. Overené čítaním kódu 27. 12. 2026, neskúšané.',
         note='JASNÉ. Nízke: treba skopírovaný token. Kontrola navrhnutá pre K99 to nerieši (overuje účet a heslo, nie reláciu). '
              'Oprava: identita relácie v prístupovom tokene a session_is_revoked (accounts/refresh_sessions.py) v tej istej '
              'kontrole. Odhad S.',
         dec=None, src='nezávislá kontrola R136 pri návrhu K99 (27. 12. 2026)'),
    dict(n=498, bucket=P, imp=N, eff=ES, pkg='Profil a identita',
         kratko='Po overení e-mailu stránka nepresmeruje a vyzýva na prihlásenie, hoci používateľ už prihlásený je',
         what='`backend/accounts/views/auth_registration_views.py` (`verify_email_view`, odpoveď úspechu okolo riadka 281) nastaví '
              'prihlasovacie cookies, ale v tele neposiela `tokens`. `frontend/src/app/verify-email/page.tsx:59` presmeruje na '
              'Nástenku len pri `response.data.tokens`, takže ukáže „Email bol úspešne overený! Teraz sa môžete prihlásiť“ s '
              'tlačidlom „Prihlásiť sa“ a sám nepresmeruje. Overené v prehliadači (K100, čistý prehliadač): po 8 s cesta '
              '`/verify-email`, účet overený, cookie prístupu nastavená, „Prihlásiť sa“ vedie na `/dashboard`. Je tak aj na `main` '
              'pred K100.',
         note='JASNÉ: zbytočný krok a zavádzajúci text pre každého, kto sa registruje e-mailom; dáta ani bezpečnosť neohrozuje. '
              'Návrh: stránka presmeruje pri `response.data.verified` s cookie reláciou (rozlíšiť odpoveď `already_verified`, ktorá '
              'cookies nenastavuje) a upraví sa text. Zmena správania a textu – pred opravou rozhodne majiteľ. · S',
         dec=None, src='kontrola v prehliadači pri K100 (28. 12. 2026)'),
    dict(n=499, bucket=P, imp=S_, eff=EL, pkg='Zdieľanie a obrázky',
         kratko='redizajn všetkých okien zdieľania a okna nového príspevku: najprv vizuálne návrhy, kód až po schválení',
         what='Požiadavka majiteľa: kompletne prerobiť vzhľad všetkých okien zdieľania (profil, príspevok, ponuka, portfólio a '
              'ďalšie) a okna vytvárania nového príspevku.',
         note='NEJASNÉ: najprv vizuálne návrhy, spoločné prebratie a doladenie; kód súvisiaci s redizajnom sa mení až po výslovnom '
              'schválení majiteľa (R49, správa majiteľa 30. 12. 2026). Zoznam okien a rozsah sa potvrdí pri návrhoch. Súvisí s 92 '
              '(hotový), 259 a 261. · L',
         dec=None, src='požiadavka majiteľa po K101 (30. 12. 2026)'),
    dict(n=501, bucket=A, imp=N, eff=ES, pkg='Údaje a cache',
         kratko='Súbežné nahratie fotiek môže prekročiť limit 6 fotiek na ponuku.',
         what='Potvrdenie nahratej fotky (`accounts/views/skills_upload.py:145`) najprv spočíta fotky a až `:209` vytvorí záznam, bez '
              'transakcie a zámku; rovnako vývojová záloha `accounts/views/skills.py:384` a `:412`. Dve súbežné požiadavky tak môžu '
              'prejsť kontrolou naraz. Overené len čítaním kódu.',
         note='JASNÉ. Obdoba R3 zo starej správy: limit kariet je už pod zámkom, limit fotiek nie. Riešenie: počítať a vytvoriť v '
              '`transaction.atomic()` po zámku riadka ponuky alebo používateľa (`lock_users_for_update`, ako pri kartách) a doplniť '
              'test. Dopad: vlastník si môže pridať viac než 6 fotiek k svojej ponuke. Odhad S.',
         dec=None, src='overenie správy SECURITY_AUDIT_REPORT.md (nález 185, K102)'),
    dict(n=502, bucket=A, imp=N, eff=EM, pkg='Upratovanie a architektúra',
         kratko='Vytvorenie a zmazanie ponúk, recenzií a žiadostí nezanecháva auditný záznam.',
         what='Auditné záznamy idú z prihlásenia, registrácie, obnovy tokenu a úpravy profilu, nie z obsahu: '
              '`accounts/views/skills.py:218` a `:317` (vytvorenie a zmazanie ponuky), `reviews.py:184` a `:278` (vytvorenie a '
              'zmazanie recenzie), `skill_requests.py:214` (žiadosť). Po tvrdom zmazaní neostane stopa. Overené len čítaním kódu.',
         note='JASNÉ. Zvyšok R2 zo starej správy; `AGENT_SECURITY_RULES.md` žiada, aby bola každá zápisová operácia auditovateľná. '
              'Riešenie: jeden spoločný pomocník s `AuditLog.log_data_change` (len model, ID a akcia, bez obsahu a osobných údajov) '
              'volaný po uložení transakcie. Súvisí s nálezom o hodnotách profilu v logu. Odhad M.',
         dec=None, src='overenie správy SECURITY_AUDIT_REPORT.md (nález 185, K102)'),
    dict(n=508, bucket=H, imp=V, eff=EM, pkg='Produkčná odolnosť aplikácie',
         kratko='Tokeny z e-mailových odkazov sa dostávajú do adries a odtiaľ do logov a Sentry; F1 je nasadená, F2 (nový tvar '
                'odkazov) čaká na zlúčenie a ručný test, potom ostávajú staré cesty API (F3).',
         what='PÔVODNÝ STAV (pred F1): overenie e-mailu sa volalo '
              '`GET /api/auth/verify-email/?token=…`, obnova hesla mala token v ceste API a odkazy v e-mailoch (aj na zmazanie '
              'účtu) ho niesli v adrese. Dostával sa do prístupového logu gunicornu (adresa aj `Referer`), do `django.request` a do '
              'Sentry backendu; drobčeky Sentry frontendu ho vedeli niesť tiež (v produkcii nebeží). Starší nepoužitý overovací '
              'token prihlásil aj už overený účet a použitý vrátil e-mail, používateľské meno a ID bez časového limitu. '
              'HOTOVÉ VO F1 (PR #388, commit `9268c5e3`, merge `b271e901`; zlúčené 1. 1. 2027 o 22:23 UTC, nasadené na Railway; '
              'ručný test kroku 51 prešiel, správa majiteľa 2. 1. 2027, nepovinné zmazanie účtu cez Google sa nerobilo; karta '
              'K104, časť 13.13): stránky z odkazov čítajú token aj z fragmentu a posielajú ho v tele `POST` (nové '
              '`password-reset/check/` a `confirm/`), Sentry ho maskuje a hlavičku `Referer` zahadzuje; stránky majú '
              '`Referrer-Policy: strict-origin`, takže prehliadač v `Referer` (aj do logu gunicornu) posiela len pôvod; overený '
              'účet sa zo starého odkazu neprihlási ani nevráti údaje. F2 (R179; vetva K106, čaká na zlúčenie a ručný test '
              'krok 52; karta K106): e-maily posielajú token vo fragmente (`#token=…`, pri obnove `#uid=…&token=…`), ktorý sa na '
              'server neposiela, a maskovanie Sentry zachytí aj `&amp;token=` v HTML. OSTÁVA: F3 – staré cesty API a '
              '`GET /api/auth/verify-email/` s tokenom v adrese server stále prijíma (otvorené staré karty a odkazy poslané '
              'pred F2). V histórii prehliadača a v archíve e-mailov ostane odkaz s tokenom aj po F2 (stránka fragment z adresy '
              'neodstraňuje), tam ho obmedzuje len platnosť.',
         note='JASNÉ. Zistené pri nezávislej kontrole R136 nálezu 500. Kto vidí logy alebo Sentry so záznamom spred F1 (pri '
              'načítaní stránky spred F2) alebo samotný odkaz, môže nepoužitým platným tokenom vstúpiť do neovereného účtu '
              '(48 hodín), nastaviť nové heslo (`PASSWORD_RESET_TIMEOUT`, predvolene 24 hodín) alebo zmazať účet (48 hodín). '
              'F2 schválená po úspešnom ručnom teste F1 (R179); F3 najskôr po dlhšej z hodnôt 48 hodín a '
              '`PASSWORD_RESET_TIMEOUT` od nasadenia F2 (Backend-http aj Worker), zmaže potom aj starú stránku '
              '`reset-password/[uidb64]/[token]` (karta K104, časti 7 a 13; karta K106). Ladiace trasovanie, ktoré ukladá '
              'adresu s tokenom do prehliadača, je samostatný nález 514. Podľa R173 je HNEĎ s vysokým dopadom. Odhad M.',
         dec='ROZHODNUTIE R174', src='nezávislá kontrola R136 nálezu 500 (K103, 1. 1. 2027)'),
    dict(n=509, bucket=P, imp=S_, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Kontrola dostupnosti e-mailu pri registrácii posiela e-mail v adrese, takže sa ukladá do logov.',
         what='Po opustení poľa e-mail volá registračný formulár `GET /api/auth/check-email/<email>/` '
              '(`frontend/src/components/register/useRegisterForm.ts:238`, `backend/accounts/urls.py:46`, '
              '`backend/accounts/views/email_check.py:24`). E-mail je v ceste: gunicorn zapisuje celý riadok požiadavky (overené '
              'pokusom pri mapovaní 508), backendová Sentry cestu s e-mailom nemaskuje (`backend/swaply/settings.py` skrýva len čísla '
              'a UUID) a frontendová Sentry nečistí drobčeky volaní (čítaním kódu).',
         note='JASNÉ. Zistené pri nezávislej kontrole R136 k nálezu 508. Pravidlo projektu zakazuje osobné údaje v logoch: kto vidí '
              'logy, má e-maily zadané v registrácii. Návrh: `POST` s e-mailom v tele, rovnaké limity; upraviť '
              '`test_email_check_view.py` a `test_api_error_codes_auth.py`. Samostatná malá oprava po 508. Odhad S.',
         dec=None, src='nezávislá kontrola R136 nálezu 508 (K104, 1. 1. 2027)'),
    dict(n=510, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='Prihlásenie a dva odkazové koncové body padajú na 500 pri tele, ktoré nie je objekt',
         what='`POST /api/auth/login/`, `/api/auth/password-reset/` a `/api/auth/account/confirm-deletion/` s telom `[]`, textom '
              'alebo číslom vrátia 500 (overené testovacím klientom 1. 1. 2027); ostatné verejné koncové body prihlásenia vracajú '
              '400, 200 alebo 401. Token v logu ani v Sentry z toho nevzniká.',
         note='Dopad: anonymný klient vie vyrábať chyby 500 v logoch a Sentry (obmedzené limitmi). Oprava: rovnaká kontrola typu tela '
              'ako pri nových cestách obnovy hesla, 400 a test. Nájdené pri K104 (R103, rovnaký vzor); mimo rozsahu 508.',
         dec=None, src='K104, pokus 1. 1. 2027'),
    dict(n=511, bucket=P, imp=S_, eff=ES, pkg='Produkčná odolnosť aplikácie',
         kratko='Serverový a edge Sentry frontendu sa v produkčnom builde nenačíta',
         what='`frontend/instrumentation.ts` je v koreni frontendu, ale aplikácia je v `src/app`, takže Next 16 hľadá '
              '`instrumentation` v `src/` a súbor preskočí: build nemá `.next/server/instrumentation.js`, `sentry.server.config.ts` a '
              '`sentry.edge.config.ts` sa nikdy nespustia a vyvolaná chyba 500 na frontend serveri neposlala do Sentry nič (lokálny '
              'produkčný build a skúšobný Sentry, 1. 1. 2027; na Railway neoverené).',
         note='Riziko: chyby vykreslenia na serveri nikto neuvidí (súvisí s úlohou N11). Oprava: presunúť `instrumentation.ts` do '
              '`src/`, overiť buildom a vyvolanou chybou. Serverové udalosti potom ponesú aj hlavičky Next; strom smerovača s tokenom '
              'K104 maskuje (overené so skutočným serverovým SDK).',
         dec=None, src='K104, overenie nezávislej kontroly 1. 1. 2027'),
    dict(n=512, bucket=P, imp=V, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Overovací odkaz prihlási toho, kto ho otvorí, do cudzieho neovereného účtu',
         what='Prvé overenie e-mailu nastaví prihlasovacie cookies účtu, ktorému odkaz patrí '
              '(`accounts/views/auth_registration_views.py`, vetva úspešného overenia; test `test_email_link_tokens.py` to '
              'potvrdzuje). Kto si zaregistruje účet, odkaz neotvorí a pošle ho niekomu inému, prihlási ho do svojho účtu; údaje, '
              'ktoré tam ten človek zadá, uvidí odosielateľ.',
         note='Bezpečnosť (podstrčené prihlásenie): treba, aby druhý človek odkaz otvoril a nevšimol si cudzie meno. Bolo tak aj pred '
              'K104, K104 to zúžila (už overený účet sa z odkazu neprihlasuje). Zaradené PRED, je na hrane s HNEĎ (POSTUP, časť 5) – '
              'o zaradení rozhoduje majiteľ. Možnosti: po overení neprihlasovať automaticky, alebo prihlásiť len v prehliadači, ktorý '
              'účet registroval.',
         dec=None, src='K104, nezávislá kontrola 1. 1. 2027'),
    dict(n=513, bucket=P, imp=S_, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Obnova hesla cez odkaz nezapisuje auditný záznam',
         what='Úspešná zmena hesla cez odkaz (`accounts/views/password_reset.py`, `_confirm_reset`) zapíše len riadok aplikačného '
              'logu, do auditného logu (`swaply/audit_logger.py`) nič: po prevzatí účtu sa nedá zistiť, kedy a odkiaľ sa heslo '
              'zmenilo (overené čítaním kódu).',
         note='`AGENT_SECURITY_RULES.md` žiada, aby bol každý zápis auditovateľný; súvisí s 502. Riešenie: auditný záznam s ID účtu, '
              'IP a prehliadačom (bez tokenu a hesla) po uložení. Pri tej istej oprave zvážiť zámok riadku účtu, aby dve súbežné '
              'potvrdenia jedným odkazom neprešli obe (neoverené pokusom).',
         dec=None, src='K104, nezávislá kontrola 1. 1. 2027'),
    dict(n=514, bucket=P, imp=S_, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Ladiace trasovanie OAuth vie do prehliadača uložiť adresu s tokenom z e-mailového odkazu; na produkcii '
                'vypnuté, ostáva oprava kódu a uložených záznamov',
         what='VYKONANÉ OPATRENIE (správa majiteľa 2. 1. 2027): premennú `NEXT_PUBLIC_OAUTH_TRACE` odstránil z Railway, '
              'Frontend úspešne nasadil a v konzole prihlasovacej stránky aj nástenky overil, že `window.__OAUTH_TRACE__` je '
              '`undefined`; nové záznamy teda nevznikajú. OSTÁVA: trvalá oprava v kóde a zmazanie už uložených záznamov. '
              'PÔVODNÝ STAV: na Frontende bolo `NEXT_PUBLIC_OAUTH_TRACE=true` (potvrdil majiteľ 1. 1. 2027). '
              '`frontend/src/lib/api.ts` (riadky 55 až 96) vtedy pri každom načítaní stránky zapíše do `localStorage` '
              '(`__oauth_trace_v1__`, najviac 400 záznamov) celú adresu stránky: pri odkazoch na overenie e-mailu, obnovu hesla a '
              'zmazanie účtu aj s tokenom. Overené 1. 1. 2027 v Chromiu proti miestnemu buildu: token je v `trace_bootstrap.href` '
              'pri všetkých štyroch tvaroch odkazu vrátane fragmentu a ostáva aj po prechode na inú stránku; podľa kódu ho nemaže '
              'ani odhlásenie.',
         note='JASNÉ. Riziko: token si prečíta každý skript na tej istej doméne (XSS), rozšírenie prehliadača alebo ten, kto má '
              'zariadenie; obnova hesla platí podľa `PASSWORD_RESET_TIMEOUT` (predvolene 24 hodín), overenie a zmazanie účtu 48 '
              'hodín. F1 ani F2 nálezu 508 to nerieši. Vypnutie premennej (a nový build Frontendu, vykonané) zastavilo nové '
              'zápisy, staré záznamy v prehliadačoch ostali. Oprava v samostatnej dávke (R178): (1) diagnostiku odstrániť, '
              'alebo neukladať '
              'parametre, fragment ani tokeny; (2) uložené záznamy zmazať: pri načítaní aplikácie `localStorage.removeItem('
              "'__oauth_trace_v1__')` v `try`, aj keď je diagnostika vypnutá, a tento riadok nechať aj po odstránení diagnostiky; "
              'zmaže sa až pri ďalšej návšteve z daného zariadenia, na tých, ktoré sa nevrátia, ostane (tokeny v ňom medzitým '
              'vypršia). `api.ts` má 899 riadkov, úprava potrebuje výnimku majiteľa z pravidla 500 riadkov. Odhad S.',
         dec='ROZHODNUTIE R178', src='kontrola nastavení majiteľom a pokus agenta v K104 (1. 1. 2027)'),
]
