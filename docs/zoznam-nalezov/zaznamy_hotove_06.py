# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=464, vetva='K96', pr='#380', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K96; commit d5c38d04). `logout_view` nevyžaduje prístupový token (`authentication_classes([])`, `AllowAny`): '
              'totožnosť sa berie len z platnej refresh cookie, cookies sa zmažú vždy, CSRF stráži `EnforceCSRFMiddleware`, počet '
              'požiadaviek sa neobmedzuje; bez cookie vráti 200 (predtým 401, upravené očakávanie v `test_auth_session_contract.py`). '
              'OVERENIE: 5 nových testov v `test_logout_expired_access.py` (vypršaný prístupový token, bez CSRF 403, bez cookies 200, '
              'neplatné telo) so zapojením ako v produkcii, skúšobné pokazenia zachytené, celé sady pytest prešli; Chromium na '
              'lokálnom produkčnom builde: bez cookie `access_token` odhlásenie 200, cookies zmazané a po obnovení stránky '
              '`/api/auth/me/` 401. NEOVERENÉ: Railway a skutočný iPhone. Dopad na E2E: žiadny známy (`googleLoginAudit.ts` očakáva '
              'pri odhlásení s platnou reláciou 200 ako doteraz).'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'
              ' RUČNÝ TEST MAJITEĽA (24. 12. 2026): prešiel. Krok 43: 459 v testoch 1, 4 až 7 a 9, 464 v teste 8, 472 v teste 3.'),
    dict(n=465, vetva='K96', pr='#380', zlucene=True,
         text='HOTOVÉ (K96; commity 895ea6b1 a 8e83e1c3). `anonymize_user` zmaže odbery push účtu v existujúcej transakcii, pod '
              'zámkom, ktorý už drží, a výber na doručenie vyžaduje `user__is_active=True`; pri deaktivácii sa riadky nemažú, takže '
              'po opätovnej aktivácii sa doručovanie obnoví. Bez migrácie. OVERENIE: 4 nové testy v `test_push_account_state.py` '
              '(anonymizácia, deaktivácia cez `save()` aj `update()`, odber iného účtu ostane), skúšobné pokazenie zachytené, celé '
              'sady pytest na SQLite aj PostgreSQL 16 prešli. Druhý commit: priame mazanie namiesto pomocníka, lebo celá sada '
              'odhalila dvojité zamknutie používateľa (`test_account_deletion_share_race.py`). NEOVERENÉ: doručenie cez skutočnú push '
              'službu. Mimo nálezu ostáva: správu zmazanému účtu možno stále poslať (201). Ručný test sa nevyžaduje (pri bežnom '
              'používaní nie je viditeľný rozdiel).'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'),
    dict(n=459, vetva='K96', pr='#380', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K96; commity bf4e7907, b7e058c9, a63c11de, 4a70e14c, 3563caf2, 101eaea8 a c5a6f205). Koreňová príčina: odber push patril '
              'prehliadaču, nie účtu, a odhlásenie ani obnova hesla ho nemazali. OPRAVA (návrh po dvoch kontrolách R136, rozhodnutia '
              'R147 a R148): (1) server registruje len s platnou reláciou (nové povinné `expected_user_id`, platná refresh cookie '
              'toho istého účtu; kontrola aj zápis pod zámkom riadka používateľa, inak 403 `push_session_mismatch`); (2) odhlásenie '
              'zmaže odber tohto zariadenia podľa `push_endpoint`, obnova hesla všetky odbery účtu, pod tým istým zámkom; (3) '
              'frontend pred odhlásením zruší odber prehliadača (každé čakanie najviac 2,5 s), súhlas si pamätá pre účet '
              'v zariadení, po prihlásení aktivované zariadenie obnoví aj bez Nastavení (najviac 3 pokusy, pri `online`) a '
              'neaktivovanému účtu v Nastaveniach ponúkne kartu s tlačidlom „Potvrdiť upozornenia“ (6 jazykov, text podľa R149); (4) doručovanie prežije odber '
              'zmazaný počas odosielania (`QuerySet.update()`; predtým `DatabaseError` zastavil push ďalším zariadeniam). ZMENA '
              'OPROTI NÁVRHU: namiesto dvojitej kontroly s kompenzačným zmazaním zámok riadka, lebo kompenzácia by mohla zmazať '
              'novšiu platnú registráciu (test). OVERENIE a NEOVERENÉ: karta K96, časť 9. Dôsledky: existujúci používatelia musia raz '
              'ťuknúť na „Potvrdiť upozornenia“ (karta sa ukáže aj tým, komu push doteraz chodí); starý načítaný frontend sa '
              'do obnovenia stránky nezaregistruje (400); vypršanie relácie bez odhlásenia odber neruší (nález 463). Po recenzii PR '
              '#380 (commity cf34dedb a be847f7d, karta K96, časť 9.6): zrušenie, ktoré presiahne limit odhlásenia, odber ďalšieho '
              'účtu nezruší a ďalšia registrácia ho najprv dokončí; automatická registrácia sa po zrušení súhlasu zastaví. Dopad '
              'na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'
              ' RUČNÝ TEST MAJITEĽA (24. 12. 2026): prešiel. Krok 43: 459 v testoch 1, 4 až 7 a 9, 464 v teste 8, 472 v teste 3.'),
    dict(n=467, vetva='K96', pr='#380', zlucene=True,
         text='HOTOVÉ (K96; commit e85a1561; R151, mení R150). Obnova hesla zmení heslo ako doteraz samostatným zápisom a potom v '
              'jednej transakcii pod zámkom používateľa zneplatní tokeny a zmaže odbery push: registrácia relácie prihlásenej po '
              'zneplatnení počká na jej koniec, takže o odber nepríde, a registrácia zrušenej relácie po nej neprejde kontrolou. '
              'Zmena hesla v transakcii nie je zámerne: kým nie je potvrdená, staré heslo by ešte fungovalo (pokus na PostgreSQL). '
              'Mazanie je posledný krok a chybu neprehĺta; ak spoločná transakcia zlyhá, prebehne zneplatnenie aj mazanie samostatne '
              'ako doteraz. Bez migrácie. Návrh pred implementáciou skontroloval nezávislý kontrolór (R136): odhalil tiché vrátenie '
              'transakcie pri rozbitom spojení, preto sa zmenilo poradie krokov. OVERENIE (test so zapojením ako v produkcii, '
              'PostgreSQL 16): test novej relácie počas obnovy na pôvodnom kóde zlyhal, po oprave prešiel; 5 nových testov, 7 '
              'skúšobných pokazení zachytených. ZOSTÁVA: pád procesu medzi zneplatnením a potvrdením (milisekundy) stratí aj '
              'zneplatnenie. Mimo tohto nálezu: prihlásenie starým heslom alebo obnova tokenu rozbehnuté počas obnovy ju môžu prežiť '
              '(nález 469) a chyba projekcie Nástenky potichu zahodí uloženie účtu (nález 468). Ručný test sa nevyžaduje (súbeh sa '
              'ručne nedá vyvolať).'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'),
    dict(n=468, vetva='K96', pr='#380', zlucene=True,
         text='HOTOVÉ (K96; commit 0bde09fc; pripomienka z recenzie PR #380). Obe synchronizácie projekcie Nástenky v `signals.py` '
              'bežia vo vlastnom savepointe: pri chybe databázy sa vráti len savepoint, účet aj karta sa uložia či zmažú a zaloguje '
              'sa typ výnimky. Keď sa nedá vrátiť ani savepoint, chyba ide k volajúcemu, lebo Django by inak celú transakciu vrátil '
              'bez výnimky. Postihnuté boli aj karty: úprava cez API aj zmazanie sa potichu stratili (overené testom na pôvodnom '
              'kóde), pôvodné „cesty neoverené“ už neplatí. ZMENA: synchronizácia kariet jedného používateľa je celá alebo žiadna '
              '(najviac 6 kariet). Návrh pred implementáciou skontroloval nezávislý kontrolór (R136). OVERENIE (test so zapojením ako '
              'v produkcii, PostgreSQL 16): 6 testov, na pôvodnom kóde všetky zlyhali; 4 skúšobné pokazenia zachytené. ZOSTÁVA: po '
              'zlyhaní ostane projekcia staršia do ďalšieho uloženia (príkaz na prestavbu neexistuje); vyhľadávanie na Nástenke a '
              'odporúčania pri zobrazení filtrujú podľa skutočných príznakov účtu. Ručný test sa nevyžaduje (chyba databázy sa ručne '
              'nedá vyvolať).'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'),
    dict(n=470, vetva='K96', pr='#380', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K96; commit 78093772; schválil majiteľ 23. 12. 2026). Tlačidlo „Potvrdiť upozornenia“ a zapnutie Správ zapíšu '
              'voľbu na server vždy (`force` v `updatePreference`), aj keď ju karta už ukazuje ako zapnutú; bez úspešného zápisu sa '
              'zapnutie nepotvrdí (karta aktivácie ostane a ukáže sa chyba). Aby vynútený zápis neprebil vypnutie, ktoré v inej karte '
              'ešte čaká na odpoveď, vypínanie zapíše svoj začiatok do prehliadača už pri kliknutí a rozbehnuté zapínanie potom nič '
              'nezapíše a odber zruší. OVERENIE: nové Jest testy (staršia karta, zlyhaný zápis, vypnutie počas potvrdzovania aj ešte '
              'neukončené, zápis s `force`), pred opravou zlyhali, skúšobné pokazenia zachytené; Chromium na lokálnom produkčnom '
              'builde so skutočným serverom a dvoma kartami. NEOVERENÉ: Railway a skutočný iPhone. Zrkadlový prípad pri vypnutí je '
              'nález 472. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'
              ' RUČNÝ TEST MAJITEĽA (24. 12. 2026): neprešiel. Krok 43, test 2 (dvakrát): po vypnutí na iPhone a zapnutí na počítači sa na iPhone po zatvorení a otvorení appky karta s tlačidlom „Potvrdiť upozornenia“ neukázala, Správy boli „Zapnuté“ a upozornenie prišlo na obe zariadenia. Východiskový stav tak nevznikol a samotná oprava sa neoverila. V Chromiu s obyčajným ťukaním sa karta ukáže; príčina na iPhone nepotvrdená, reprodukovateľná možnosť je nález 479.'
              ' RUČNÝ TEST MAJITEĽA (24. 12. 2026): prešiel. Zopakovaný test 2 kroku 43 v appke z plochy iPhonu bez dotyku riadkov „Zapnuté“ a „Vypnuté“ pri posúvaní: potvrdzovacia karta sa ukázala, po vypnutí Správ na počítači a potvrdení na iPhone zmizla bez chyby, po obnovení stránky bolo na počítači zapnuté a upozornenie prišlo na zamknutý iPhone. Súvislosť prvého neúspešného pokusu s nálezom 479 je pravdepodobná, ale nepotvrdená; 479 ostáva na opravu.'),
    dict(n=472, vetva='K96', pr='#380', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K96; commit 2e45578b; schválil majiteľ 23. 12. 2026). Vypnutie Správ zapíše voľbu na server vždy (`force`), aj '
              'keď ju karta už ukazuje ako vypnutú; bez úspešného zápisu sa súhlas ani odber nezruší a karta ukáže chybu. OVERENIE: '
              'nové Jest testy (staršia karta, zlyhaný zápis, vypnutie počas potvrdzovania v inej karte, striedanie dvoch kariet), '
              'pred opravou zlyhali; Chromium na lokálnom produkčnom builde so skutočným serverom (počítač aj mobilný režim), jedno '
              'kliknutie alebo dotyk odošle jeden zápis. Súbeh s vypnutím, ktoré ešte čaká na odpoveď, pri neskoršom zapnutí inde je '
              'samostatný nález 473. NEOVERENÉ: Railway a skutočný iPhone. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #380, 23. 12. 2026 o 22:08 UTC, merge `71da48ce`).'
              ' RUČNÝ TEST MAJITEĽA (24. 12. 2026): prešiel. Krok 43: 459 v testoch 1, 4 až 7 a 9, 464 v teste 8, 472 v teste 3.'),
    dict(n=479, vetva='K97', pr='#381', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K97; commit `887649bc`; schválil majiteľ 24. 12. 2026, R155 A). PRÍČINA: `OptionRow.tsx` vyberal už pri '
              'stlačení (`onPointerDown`), takže potiahnutie cez riadok zmenilo nastavenie. OPRAVA: voľbu potvrdí len klik; vzhľad sa '
              'nemení. OVERENIE: test, že stlačenie nevyberá a klik áno (nahradil test, ktorý vyžadoval výber pri stlačení); zámerné '
              'pokazenie zachytené; Chromium v mobilnom zobrazení: potiahnutie cez riadok nič nezapíše, ťuknutie zapíše. NEOVERENÉ: '
              'skutočný iPhone (krok 44). Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`).'
              ' RUČNÝ TEST MAJITEĽA (27. 12. 2026): prešiel. krok 44, 5/5 povinných bodov: 479 na iPhone, 480 na PC, 466 na PC aj v režime lietadlo na iPhone (po obnovení siete odhlásený aj po minúte, push neprišiel, opätovné prihlásenie prešlo), prihlásenie účtu B po odloženom odhlásení (466, 471) prešlo aj po F5. Nepovinná hláška pri nedostupnom serveri nevykonaná, nové nálezy žiadne.'),
    dict(n=471, vetva='K97', pr='#381', zlucene=True,
         text='HOTOVÉ (K97; commity `3eb7565c` server a `9b8d0426` klient; R155 A). PRÍČINA: odhlásenie bralo totožnosť z cookie v '
              'čase spracovania, nie pre účet, pre ktorý používateľ kliklo. OPRAVA: klient posiela odhlasovaný účet; cudziu alebo '
              'novšiu reláciu server nechá aj s cookies (`session_kept`), vlastnú ukončí celú (všetky tokeny prihlásenia); '
              'prihlásenie heslom aj cez Google ukončí doterajšiu reláciu prehliadača. OVERENIE: nové testy backendu a Jest, 21 '
              'zámerných pokazení zachytených, Chromium: účet prihlásený počas odhlasovania iného ostal prihlásený a starý token '
              'dostal 401. Zvyškové riziko: odhlásenie, ktoré práve letí počas prihlásenia iného účtu, môže zmazať jeho cookies. '
              'Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`).'),
    dict(n=475, vetva='K97', pr='#381', zlucene=True,
         text='HOTOVÉ (K97; commit `162df9ca`; R155 A, návrh A). PRÍČINA: adresu push odberu dodával pri odhlásení len prehliadač, '
              'ktorý do 2,5 s nemusel odpovedať. OPRAVA: po registrácii sa pre účet zapamätá adresa, odhlásenie ju pošle; čerstvo '
              'prečítaná má prednosť, cudzieho účtu sa nepošle. OVERENIE: 5 nových Jest testov, 5 pokazení zachytených, Chromium so '
              'zdržaním prehliadača 5 s: riadok odberu sa zmaže. Zvyšok: bez `localStorage` ako doteraz. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`).'),
    dict(n=480, vetva='K97', pr='#381', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K97; commity `61220854` server a `1cdcf1e9` klient; R155 A). PRÍČINA: karty neporovnávali prihlásený účet, '
              'zápisy zo starej karty išli pod novým. OPRAVA: karta si pamätá účet stránky a zápisy ho nesú v hlavičke; pri zmene '
              'účtu (iná karta, návrat na kartu, odpoveď `/me`) sa stránka načíta znova; odhlásenie zo starej karty neodhlási druhý '
              'účet; server zápis s iným účtom odmietne 409 `account_mismatch` (platí pre všetky prihlásené zápisy). OVERENIE: testy '
              'servera a Jest, 24 pokazení zachytených, Chromium s dvoma kartami. Zvyšok: rozpísaný text v starej karte sa stratí. '
              'NEOVERENÉ: dve karty v Safari na iPhone. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`).'
              ' RUČNÝ TEST MAJITEĽA (27. 12. 2026): prešiel. krok 44, 5/5 povinných bodov: 479 na iPhone, 480 na PC, 466 na PC aj v režime lietadlo na iPhone (po obnovení siete odhlásený aj po minúte, push neprišiel, opätovné prihlásenie prešlo), prihlásenie účtu B po odloženom odhlásení (466, 471) prešlo aj po F5. Nepovinná hláška pri nedostupnom serveri nevykonaná, nové nálezy žiadne.'),
    dict(n=469, vetva='K97', pr='#381', zlucene=True,
         text='HOTOVÉ (K97; commit `e540e4f3`; R155 A, zaradenie PRED potvrdil majiteľ). PRÍČINA: prihlásenie alebo obnova tokenu '
              'súbežná s obnovou hesla vydali token až po zneplatnení. OPRAVA: refresh token nesie HMAC odtlačok hesla, ktorý overuje '
              'obnova aj registrácia push; tokeny spred nasadenia ho dostanú pri prvej obnove. OVERENIE: 8 nových testov, 7 pokazení '
              'zachytených, súbeh na PostgreSQL 16 (na `main` obnova po zmene hesla 200, s opravou 401). Zvyšok: prístupový token '
              'platí ešte najviac 15 minút. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`).'),
    dict(n=466, vetva='K97', pr='#381', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K97; commit `2fd553a1`; R155 A a R156 A). PRÍČINA: HttpOnly cookies vie zmazať len server, po zlyhanej '
              'požiadavke sa vymazal len stav v karte a relácia sa dala obnoviť. OPRAVA: zámer odhlásiť sa sa zapíše pri kliknutí a '
              'dokončí pri štarte, po obnovení pripojenia, pri návrate na kartu a pred prihlásením; pôvodná relácia sa neobnoví, '
              'oneskorené odhlásenie nezasiahne novší účet, karta toho istého účtu sa odhlási hneď; hláška o odloženom odhlásení v '
              'šiestich jazykoch. OVERENIE: nové testy, 41 pokazení zachytených, dve kontroly podľa R136, Chromium. Zvyšné riziká v '
              'karte K97, časť 15. NEOVERENÉ: skutočný iPhone a Safari. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`).'
              ' RUČNÝ TEST MAJITEĽA (27. 12. 2026): prešiel. krok 44, 5/5 povinných bodov: 479 na iPhone, 480 na PC, 466 na PC aj v režime lietadlo na iPhone (po obnovení siete odhlásený aj po minúte, push neprišiel, opätovné prihlásenie prešlo), prihlásenie účtu B po odloženom odhlásení (466, 471) prešlo aj po F5. Nepovinná hláška pri nedostupnom serveri nevykonaná, nové nálezy žiadne.'),
    dict(n=31, vetva='K98', pr='#382', zlucene=True,
         text='HOTOVÉ (K98, čaká na zlúčenie; commit `c1d93e85`). HLÁSENIE: CI na `main` 2ce0032e zlyhalo v '
              '`Providers.reducedMotion.test.tsx` (K91 aj K98). PRÍČINA (dokázaná): test čakal pevných 60 ms na prvú snímku '
              '5-sekundovej animácie; keď bola slučka udalostí hneď po naplánovaní čakania zaneprázdnená aspoň 50 ms, snímka sa '
              'nestihla a zlyhali všetky štyri testy súboru. OPRAVA (len test, rozhodnutie R160): čaká sa na podmienku, že snímka '
              'naozaj bežala (`waitFor`); tvrdenia sa nemenili, žiadny časový limit sa nezvýšil (pôvodne navrhnuté `asyncUtilTimeout` '
              'a `jest.setTimeout` sa nepoužili). OVERENIE: 4 z 4; pri umelom zaneprázdnení 100 aj 500 ms 4 z 4; po odstránení '
              '`reducedMotion="user"` z `providers.tsx` dva testy zlyhajú. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`).'),
    dict(n=485, vetva='K98', pr='#382', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K98, čaká na zlúčenie; commity `ce91015b`, `352bc821`, `2bd28b97`, `bfcac178`, `cdfa4e03`; rozhodnutie R160). '
              'OPRAVA (návrh S po dvoch kontrolách R136): odber je naviazaný na reláciu, ktorá ho zaregistrovala (stĺpce '
              '`session_id`, `session_jti`, `session_bound_at`, migrácia 0128); doručí sa len na väzbu s nezneplatneným tokenom '
              'vlastníka z poslednej registrácie alebo obnovy, najviac 30 dní starú; odhlásenie, prihlásenie heslom a cez Google aj '
              'overenie e-mailu mažú odbery ukončenej alebo nahradenej relácie aj bez adresy od prehliadača; migrácia 0129 doterajšie '
              'odbery jednorazovo vypla. Keď odložené odhlásenie nemá platnú cookie, odber prestane chodiť najneskôr po 30 dňoch. '
              'Zastavené prihlásenie cez Google pri chybe databázy (R159) ostáva podľa R160. OVERENIE: testy servera na SQLite aj '
              'PostgreSQL vrátane súbehu a doslovnej kópie starého zápisu, skúšobné pokazenia, Chromium; karta K98, časť 10. '
              'NEOVERENÉ: skutočný iPhone, Apple push, ostré nasadenie (web a worker musia bežať na tom istom commite). Dopad na E2E: '
              'žiadny. DOPLNENÉ po kontrole PR 382 (R161): obnova tokenu nepripojí späť odber odpojený zápisom starším kódom '
              '(`4f3a1336`); zlyhaný presun vidno v Sentry (`1635e20e`). Zostávajúce medzery sú č. 490 a 491.'
              ' ZLÚČENÉ (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`).'
              ' RUČNÝ TEST MAJITEĽA (27. 12. 2026): prešiel. krok 45: nasadenie webu a workera, obnova upozornení po jednorazovom vypnutí (PC aj iPhone), odhlásenie na jednom zariadení a zmena účtu bez odhlásenia prešli (celý krok 6/6, bez nových nálezov).'),
    dict(n=486, vetva='K98', pr='#382', zlucene=True,
         text='HOTOVÉ (K98, čaká na zlúčenie; commit `bfcac178`). OPRAVA: odhlásenie zmaže odbery len svojej relácie a odber '
              'zariadenia podľa adresy len vtedy, keď nepatrí inej žijúcej relácii (`delete_web_push_subscriptions_for_session`), '
              'takže oneskorená požiadavka so starou cookie novú registráciu nezmaže. OVERENIE: regresný test '
              '`test_oneskorene_stare_odhlasenie_novy_odber_nezmaze` a skúšobné pokazenie bez podmienky žijúcej relácie. Dopad na '
              'E2E: žiadny.'
              ' ZLÚČENÉ (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`).'),
    dict(n=487, vetva='K98', pr='#382', zlucene=True,
         text='HOTOVÉ (K98, čaká na zlúčenie; commit `bfcac178`). OPRAVA: server pri odhlásení maže odbery podľa relácie overeného '
              'tokenu aj bez adresy od prehliadača, takže zámer bez adresy odber zmaže; klient sa nemenil. OVERENIE: testy odhlásenia '
              'bez adresy a s neplatným telom. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`).'),
    dict(n=463, vetva='K98', pr='#382', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K98, čaká na zlúčenie; commity `cbcdcf7a`, `c2addd14`, `9f35b3ba`; rozhodnutie R160, jednorazová výnimka pre '
              '`api.ts`, ktorý sa skrátil z 912 na 899 riadkov). OPRAVA: za stratu prihlásenia sa považujú až dve odpovede 401 z '
              '`/auth/me/` po neúspešnej obnove (`lib/sessionProbe.ts`), iná chyba neodhlási; chyba databázy pri overení prístupového '
              'tokenu vracia 503; zmazanú históriu hľadaní dobiehajúci zápis neobnoví (počítadlo zmazaní). Odber push po vypršaní '
              'relácie (R147) prestane chodiť po 30 dňoch neaktivity. OVERENIE: Jest a testy servera, 7 skúšobných pokazení '
              'zachytených, Chromium (na `main` pri nedostupnom overení odhlásenie a zmazaná história, po oprave nie). NEOVERENÉ: '
              'skutočný iPhone a Safari. Dopad na E2E: `auth-session.spec.ts` uvidí prihlasovaciu stránku o 1 až 2 s neskôr.'
              ' ZLÚČENÉ (PR #382, 27. 12. 2026 o 19:53 UTC, merge `dfbf86cc`).'
              ' RUČNÝ TEST MAJITEĽA (27. 12. 2026): prešiel. krok 45: nedostupné overenie prihlásenia so zachovanou históriou vyhľadávania a dve karty po zmazaní prístupovej cookie prešli (celý krok 6/6, bez nových nálezov).'),
    dict(n=492, vetva='K99', pr='#383', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K99, čaká na zlúčenie; commity `d37af4e3` a `562c978d`). HLÁSENIE: po obnove hesla cez e-mail ostávalo '
              'otvorené spojenie WebSocket (aj na cudzom zariadení) a ďalej dostávalo udalosti účtu; so starým prístupovým tokenom sa '
              'dalo otvoriť aj nové a to fungovalo aj po vypršaní tokenu (agent, mapovanie K99). PRÍČINA: `accounts/consumers.py` a '
              '`swaply/ws_auth.py` overovali účet len pri otvorení spojenia, z auth cache a bez hesla; prístupový token odtlačok '
              'hesla neniesol (`no_copy_claims`). OPRAVA (R163): jedna kontrola `ws_session_user` (účet je aktívny priamo v databáze '
              'a odtlačok hesla sedí) pri pripojení aj pred každým doručením; token bez odtlačku sa neprijme; pri neúspechu sa '
              'udalosť neodošle a spojenie sa zavrie 4401, pri chybe databázy 4503 (do logu ide len typ chyby); prístupový token '
              'dostáva odtlačok hesla, čím sa zámerne zmenilo jedno tvrdenie testu z K97. OVERENIE: '
              '`accounts/test/test_ws_session_check.py` (17 prípadov cez skutočný `JwtAuthMiddleware` a konzumenta), 13 skúšobných '
              'pokazení zachytených; celý backend na SQLite 3 573 prešlo a 36 preskočených, na PostgreSQL 16 3 607 prešlo a 2 '
              'preskočené; v Chromiu proti skutočnému daphne, Redisu a PostgreSQL po obnove hesla cez skutočný koncový bod pôvodné '
              'spojenie udalosť nedostalo, zavrelo sa 4401 a ďalšie pokusy server odmietol; pri zastavenom PostgreSQL nič neprišlo a '
              'po spustení sa spojenie obnovilo samo. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #383, 28. 12. 2026 o 07:54 UTC, merge `4d8f1295`).'
              ' RUČNÝ TEST MAJITEĽA (28. 12. 2026): prešiel. Krok 46, 3/3 povinné body: správy prichádzajú hneď na počítači aj iPhone; po obnove hesla pôvodné spojenie WebSocket neprijalo novú udalosť, čas spojenia sa zastavil a nové nevzniklo (podľa pozorovaní); po prihlásení novým heslom správy fungovali; Späť po zmazaní konverzácie na iPhone. Bez nových nálezov.'),
    dict(n=456, vetva='K99', pr='#383', zlucene=True,
         text='HOTOVÉ (K99, čaká na zlúčenie; commit `562c978d`). HLÁSENIE: spojenie WebSocket otvárané presne pri deaktivácii '
              'nezachytilo vynútené odpojenie a ostalo živé bez časového obmedzenia (CodeRabbit, PR #378). PRÍČINA: účet sa overil '
              'len pred vstupom do skupiny a `force_disconnect_user` je jednorazový `group_send`. OPRAVA: účet sa overí pred každým '
              'doručením udalosti, takže stratené ani predbehnuté odpojenie nevadí (R163). OVERENIE: test strateného odpojenia '
              '(deaktivácia bez `force_logout`) → udalosť nepríde a spojenie sa zavrie 4401; samotný súbeh sa nereprodukoval. Nečinné '
              'spojenie môže ostať otvorené do limitu daphne, ale nič nedostane. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #383, 28. 12. 2026 o 07:54 UTC, merge `4d8f1295`).'),
    dict(n=493, vetva='K99', pr='#383', zlucene=True,
         text='HOTOVÉ (K99, čaká na zlúčenie; commit `562c978d`). HLÁSENIE: deaktivácia účtu v administrácii neodpojila otvorené '
              'spojenie WebSocket a účet ďalej dostával udalosti (agent, overené v Chromiu pri návrhu K99). PRÍČINA: `post_save` iba '
              'maže cache; `force_disconnect_user` volajú len `update()` a mazanie účtu. OPRAVA: kontrola účtu pred každým doručením '
              '(R163); vynútené odpojenie pri `save()` sa nepridalo. OVERENIE: test so `save()` → 4401 a nič nepríde; v Chromiu proti '
              'skutočnému daphne, Redisu a PostgreSQL po deaktivácii cez `save()` prvá ďalšia udalosť neprišla a spojenie sa zavrelo '
              '4401. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #383, 28. 12. 2026 o 07:54 UTC, merge `4d8f1295`).'),
    dict(n=458, vetva='K99', pr='#383', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K99, čaká na zlúčenie; commit `1af2081f`). HLÁSENIE: po zmazaní konverzácie (aj po odchode zo skupiny, jej '
              'zmazaní a po zmazaní žiadosti o správu) krok Späť vrátil na adresu zmazanej konverzácie (agent pri náleze 14, K95). '
              'PRÍČINA: `navigateMessagesUrl` mal predvolený režim `push` a štyri cesty po zmazaní ho volali bez režimu. OPRAVA: pri '
              'odchode z otvorenej konverzácie na zoznam sa záznam predvolene nahradí (`messagesRouting.ts`); veľké súbory sa '
              'nemenili. OVERENIE: nové testy v `messagesRouting.test.ts`, 4 skúšobné pokazenia zachytené; v Chromiu proti skutočnej '
              'aplikácii na počítači aj v mobilnom zobrazení po zmazaní konverzácie prvý Späť ostal na zozname správ a druhý odišiel '
              'na `/dashboard`. Zostáva jeden „prázdny“ krok Späť, ako bolo v schválenom návrhu. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #383, 28. 12. 2026 o 07:54 UTC, merge `4d8f1295`).'
              ' RUČNÝ TEST MAJITEĽA (28. 12. 2026): prešiel. Krok 46, 3/3 povinné body: správy prichádzajú hneď na počítači aj iPhone; po obnove hesla pôvodné spojenie WebSocket neprijalo novú udalosť, čas spojenia sa zastavil a nové nevzniklo (podľa pozorovaní); po prihlásení novým heslom správy fungovali; Späť po zmazaní konverzácie na iPhone. Bez nových nálezov.'),
    dict(n=454, vetva='K100', pr='#384', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K100, čaká na zlúčenie; commity `75236005` a `83385633`; R164). PRÍČINA: `accounts/authentication.py` pri '
              'zásahu do auth cache nečítala databázu a heslo cez HTTP nekontrolovala, takže po obnove hesla (vždy) a po deaktivácii '
              '(pri súbehu) starý prístupový token až 15 minút čítal aj zapisoval. OPRAVA: `get_user` číta účet z databázy pri každej '
              'požiadavke a uplatní rovnaké pravidlo ako WebSocket (aktívny účet a rovnaký odtlačok hesla); auth cache účtu, lenivý '
              'používateľ a cache polohy sú zmazané; verejné overenie a opätovné odoslanie e-mailu berú neplatnú cookie ako '
              'neprihlásený stav. OVERENIE: nové testy `accounts/test/test_auth_database_check.py` (na starom kóde padlo 7 z 10 '
              'behov, ktoré sa tam dajú spustiť), skúšobné pokazenia, celý backend na SQLite a PostgreSQL 16, prehliadač so skutočným backendom (na starom kóde '
              'sa po obnove hesla zariadenie neodhlásilo ani po 15 s, s opravou do 2,4 s). Ručný test: krok 47. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #384, 29. 12. 2026 o 09:24 UTC, merge `cab2198f`).'
              ' RUČNÝ TEST MAJITEĽA (29. 12. 2026): prešiel. Krok 47, 3/3 povinné body: po nasadení ostalo prihlásenie; bežné prihlásenie a aplikácia fungujú na počítači aj iPhone; po obnove hesla sa odhlásili obe zariadenia, staré heslo server odmietol a nové fungovalo. Nepovinné testy deaktivácie účtu a registrácie s overením e-mailu sa nevykonali. Bez nových nálezov.'),
    dict(n=496, vetva='K100', pr='#384', zlucene=True,
         text='HOTOVÉ (K100, čaká na zlúčenie; commity `ad5dee58` a `3c1c66d1`). PRÍČINA: nové bezpečnostné záznamy pre Django '
              '5.2.18, axios 1.20.0 a Pillow 13.0.0. OPRAVA: Django 5.2.20 a axios 1.22.0; Pillow 13.1.0 z oznámenia '
              'GHSA-rr9w-vmjp-9cg9 ešte nie je na PyPI (28. 12. 2026), preto výnimka len pre tento záznam s preverením najneskôr 11. '
              '1. 2027. OVERENIE: lokálne tie isté kroky auditu ako v CI (porovnanie so zoznamom výnimiek skončilo v poriadku), celé '
              'sady a zostavenie frontendu; samotný workflow beží len podľa plánu alebo ručne, na GitHube neoverený. Dopad na E2E: '
              'žiadny.'
              ' ZLÚČENÉ (PR #384, 29. 12. 2026 o 09:24 UTC, merge `cab2198f`).'),
    dict(n=189, vetva='e2e/profilove-adresy', pr='#215', zlucene=True,
         text='HOTOVÉ (úprava E2E od Codexa, zlúčená v PR #215 30. 10. 2026; uzavreté v K101 30. 12. 2026 po overení, R165). '
              'HLÁSENIE: `mobile-language-header.spec.ts` vzal pre účet so slugom s bodkami číselné ID, aplikácia adresu prepísala na '
              'slug a stratila `/language`; aplikácia navyše pridáva `?tab=offers`. PRÍČINA: pomocník `ownProfilePath` púšťal len '
              '`A-Za-z0-9_-`. OPRAVA: `e2e/support/own-profile-paths.ts` pustí aj bodky a porovnáva cestu bez query, špec ho používa. '
              'OVERENIE (30. 12.): lokálne Node kontroly pomocníka 14/14; v celom behu 9. 11. (main `5bf32b26`) žiadny nový pád nebol '
              'na adrese profilu a jeden scenár „profile-section“ vo webkit-mobile padol raz a v troch opakovaniach prešiel. Nový beh '
              'proti Railway sa v K101 nerobil.'),
    dict(n=209, vetva='K101', pr='#385', zlucene=True,
         text='HOTOVÉ (K101, čaká na zlúčenie; overené 30. 12. 2026 zo záznamov behov, bez zmeny kódu, R165). HLÁSENIE: 28. 10. sedem '
              'pádov „Príprava:“: (a) druhý účet bez ponuky s tlačidlom recenzie, (b) chýbala vhodná konverzácia, (c) nenašla sa '
              'zdieľaná vlastná ponuka. VYRIEŠENIE: po obnovení dát hlavného účtu (9. 11., main `5bf32b26`) (b) aj (c) prešli; (a) v '
              'celom behu zlyhal raz vo webkit-desktop (opakovania 2 z 3 prešli) a v cielených behoch (K15) tlačidlo recenzie chýbalo '
              'v 1 zo 40 pokusov, ďalšie 3 pády boli až na otvorení recenzií. Zvyšné občasné pády patria k otvorenému nálezu 223. Pri '
              'stagingu (N4) pripraviť tieto tri dáta vopred. Medzery, ktoré spôsobujú iba SKIP, ostávajú v '
              '`docs/playwright-odovzdanie.md`. Nový beh sa v K101 nerobil.'
              ' ZLÚČENÉ (PR #385, 30. 12. 2026 o 11:22 UTC, merge `e0e23bde`).'),
    dict(n=353, vetva='K101', pr='#385', zlucene=True,
         text='HOTOVÉ (K101, čaká na zlúčenie; commit `f731e82f`). PRÍČINA: `useFeedCommentsLoader.ts`, `loadMoreReplies`: hláška '
              '`feed.repliesLoadError` bola len pod `!options?.silent`, poradie dopytu (`seq`) kontrolovalo iba pozastavenie. OPRAVA: '
              'hláška aj pozastavenie sú pod spoločnou podmienkou `seq === loadSeqRef.current && !options?.silent`, rovnako ako v '
              '`loadMore`. OVERENIE: nový test `useFeedCommentsLoader.zastaraneOdpovede.test.ts` (3 testy; pred opravou 2 hlášky, po '
              'nej 1), pokazenie pôvodnou podmienkou aj odstránením pozastavenia testy zachytili; Chromium s lokálnym serverom a '
              'vymyslenými účtami (mobil aj počítač, sk aj en): po uloženom novom komentári sa hláška neukázala, bez neho áno. Ručný '
              'test netreba (R130). Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #385, 30. 12. 2026 o 11:22 UTC, merge `e0e23bde`).'),
    dict(n=489, vetva='K101', pr='#385', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K101, čaká na zlúčenie; commit `1fcb7b02`; variant A, R165). Server posiela typ upozornenia ako doteraz; '
              'aplikácia uloží preložené texty (6 jazykov) do Cache API (`lib/pushNotificationTexts.ts`, pri zmene jazyka) a `sw.js` '
              'ich pri `message_push` použije (najviac 2 s čaká na čítanie, inak text zo servera). Náhradný text servera má '
              'diakritiku. OVERENIE: nový test `ServiceWorkerPush.jazyk.test.tsx` (16 testov; pokazenia zachytené), Chromium s umelo '
              'doručenou udalosťou push (CDP): všetkých 6 jazykov správne; bez uložených textov príde slovenský text servera. '
              'NEOVERENÉ: skutočný iPhone (krok 48 manuálu). Ručný test: krok 48. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #385, 30. 12. 2026 o 11:22 UTC, merge `e0e23bde`).'
              ' RUČNÝ TEST MAJITEĽA (30. 12. 2026): prešiel. krok 48: na iPhone prišli upozornenia v angličtine aj slovenčine vrátane diakritiky'),
    dict(n=497, vetva='K101', pr='#385', zlucene=True,
         text='HOTOVÉ (K101, čaká na zlúčenie; commit `64954829`; variant A, R165). Po HTTP požiadavke pod daphne (`request_finished` '
              'len od `ASGIHandler`, `swaply/asgi.py`) sa zavrú spojenia s databázou okrem spojenia v transakcii; Gunicorn (kam idú '
              'požiadavky aplikácie, potvrdil majiteľ) `asgi.py` nenačíta. MERANIE (PostgreSQL 16, limit 100 spojení, 400× '
              '`/api/auth/me/`, 16 súbežne, 2 opakovania): pred opravou 400×200, špička 100, po dávke 48 a 96 otvorených spojení '
              '(skoršie meranie pri mapovaní aj 13 až 16 odpovedí 503); po oprave 400×200, špička 17, po dávke 1; WebSocket 100 zo '
              '100. Testy `test_asgi_db_connections.py` (4, pokazenia zachytené). Na Railway neoverené. Ručný test netreba. Dopad na '
              'E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #385, 30. 12. 2026 o 11:22 UTC, merge `e0e23bde`).'),
    dict(n=92, vetva='K101', pr='#385', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K101, čaká na zlúčenie; commit `f5e82e87`, R165). PRÍČINA (z kódu, na zariadení nepotvrdená): tri okná '
              'zdieľania mali výšku `90vh`, čo na iPhone Safari počíta aj s plochou pod lištami. OPRAVA: `max-h-[90vh] '
              'supports-[height:100dvh]:max-h-[90dvh]` v `ProfileShareModal`, `OfferShareModal` a `FeedShareDialog`; '
              '`sm:max-h-[85vh]` a vzhľad bez zmeny. OVERENIE: nový test `shareSheets.viewportHeight.test.tsx` (pred opravou 3 z 3 '
              'padali), poradie pravidiel v CSS, Chromium: mobil 598 px z 664 (90 %), počítač 680 px z 800 (85 %), sk aj en; Chromium '
              'lišty iOS nenapodobní. Rovnaký vzor v lightboxoch je nález 36 (nemenený). Ručný test: krok 48 (iPhone Safari). Dopad '
              'na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #385, 30. 12. 2026 o 11:22 UTC, merge `e0e23bde`).'
              ' RUČNÝ TEST MAJITEĽA (30. 12. 2026): prešiel. krok 48: tri okná zdieľania fungujú pri oboch veľkostiach lišty Safari'),
    dict(n=319, vetva='K20', pr='#258', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (kód K20, PR #258, zlúčené 12. 11. 2026, commit `8525ce0e`; uzavreté 30. 12. 2026 po ručnom teste). HLÁSENIE: '
              'ručný test po K14 (8. 11. 2026, iPhone): bez internetu sa prepínač Správ prepol bez chybovej hlášky. OPRAVA (K20): pri '
              '`navigator.onLine === false` sa nič neodošle, hodnota sa nezmení a ukáže sa preložená chyba; pri zlyhaní uloženia sa '
              'vráti pôvodná hodnota. RUČNÝ TEST (krok 48, K101, 30. 12. 2026, iPhone) PREŠIEL: bez internetu správna chybová hláška '
              'a pôvodná voľba zostala aj po obnovení internetu a reštarte aplikácie. Dopad na E2E: žiadny.'),
    dict(n=287, vetva='K102', pr='#386', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `4f7a0169`; R166). HLÁSENIE (ručný test K101): Obľúbené bez vstupnej animácie '
              'pôsobia skokovo; vrátiť pôvodnú animáciu a v ostatných moduloch ju ponechať. OPRAVA: `FavoritesModule.tsx` má späť '
              'vstup modulu (prelínanie s posunom) a kariet (prelínanie s mierkou); so „Znížiť pohyb“ ostane len prelínanie (globálne '
              '`MotionConfig`). OVERENIE: nový test `FavoritesModule.vstup.test.tsx` (nahradil test „bez vstupu“ z K101), dve '
              'skúšobné pokazenia zachytené; Chromium (mobil a počítač): animácia sa prehrá, so „Znížiť pohyb“ len prelínanie. '
              'NEOVERENÉ: skutočný iPhone. Ručný test: krok 49. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 49, iPhone: vstupná animácia Obľúbených s bežnou animáciou aj so „Znížiť pohyb“ prešla.'),
    dict(n=288, vetva='K102', pr='#386', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `9eb95cc5`; R167). PRÍČINA: obal novej karty vo `FeedList.tsx` mal vlastnú '
              'vstupnú animáciu navyše k animácii karty. OPRAVA: obal je obyčajný `div` (`key`, `ref`, `data-testid` a '
              '`AnimatePresence initial={false}` ostávajú); `FeedPostCard.tsx` sa nemenil. OVERENIE: 2 nové testy vo '
              '`FeedList.entrance.test.tsx` (s pôvodným súborom a bez `initial={false}` padajú), Chromium mobil sk a počítač en: '
              'zdieľaná karta sa animuje raz. Ručný test: krok 49. Dopad na E2E: žiadny (`feed-landed-post` ostáva).'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 49, iPhone: animácia novej karty po zdieľaní príspevku prešla.'),
    dict(n=289, vetva='K102', pr='#386', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `44524a29`; variant A, R167). PRÍČINA: so „Znížiť pohyb“ sa posun panela '
              'Nastavení vypínal, panel zmizol naraz a stmavené pozadie dohasínalo nad novou obrazovkou. OPRAVA: nový '
              '`MobileSidebarDrawer.tsx`: vtedy sa panel len prelína a pozadie sa nestmavuje; bez nastavenia sa nemení nič. OVERENIE: '
              'nový test `MobileSidebarDrawer.test.tsx` (tri skúšobné pokazenia zachytené), Chromium mobil: bez nastavenia panel '
              'príde zľava nad stmaveným pozadím, so „Znížiť pohyb“ sa nehýbe a pozadie je priehľadné. NEOVERENÉ: skutočný iPhone '
              'vrátane jednosnímkového záblesku z pôvodnej nahrávky (v Chromiu sa nereprodukuje). Ručný test: krok 49. Dopad na E2E: '
              'žiadny.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 49, iPhone: bočný panel Nastavení so „Znížiť pohyb“ aj s bežnou animáciou prešiel.'),
    dict(n=284, vetva='K102', pr='#386', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `654a0271`; variant A, R167). HLÁSENIE: kostra Správ nemala hlavičku zoznamu a '
              'po načítaní riadky skočili (mobil o 184 px, počítač o 106 px). OPRAVA: `ConversationsListSkeleton.tsx` kreslí sivé '
              'zástupky záložiek, tlačidla skupiny (nie v bočnom paneli) a vyhľadávania. OVERENIE: nový test '
              '`ConversationsListSkeleton.test.tsx` (tri skúšobné pokazenia zachytené), Chromium mobil a počítač, sk aj en: posun '
              'prvého riadka po načítaní 0 px. NEOVERENÉ: skutočný iPhone. Ručný test: krok 49. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 49, iPhone aj počítač: načítavanie Správ prešlo.'),
    dict(n=283, vetva='K102', pr='#386', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `1b4289f9`; R167, jednorazová výnimka z limitu 500 riadkov). PRÍČINA: '
              '`ProfileOffersSection.tsx` a `ProfileOffersMobileSection.tsx` začínali s `isLoading=false`, takže prvý obraz ukázal '
              '„žiadne ponuky“. OPRAVA: začínajú v stave načítavania (po jednom riadku s komentárom). OVERENIE: nový test '
              '`ProfileOffers.prveVykreslenie.test.tsx` (pred opravou padal), Chromium mobil sk a počítač en: pri zdržanom načítaní '
              'sa prázdny stav neukázal. Ručný test: krok 49. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 49, počítač: načítavanie ponúk na profile prešlo.'),
    dict(n=36, vetva='K102', pr='#386', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `30f82277`; R167). OPRAVA: veľké fotky (`LightboxPhoto.tsx`, '
              '`MessageImageLightbox.tsx`) majú výšku podľa `dvh` so zálohou `vh` a obrazovka nového príspevku '
              '(`FeedPostCreateScreen.tsx`) `min-h-dvh` so zálohou; odstránených 15 tried `max-lg:` rovnakých ako základná trieda v '
              'prihlásení a registrácii; nepoužitý parameter v `SearchLayout.tsx`. Inak sa vzhľad nemení. OVERENIE: nový test '
              '`fullscreen.viewportHeight.test.tsx` (odstránenie `dvh` na každom z troch miest ho zhodí), Chromium: galéria cudzieho '
              'profilu 632 z 664 px (mobil) a 768 z 800 px (počítač), nový príspevok na mobile 664 z 664 px, prihlásenie a '
              'registrácia sa zobrazia bez vodorovného posunu. NEOVERENÉ: skutočný iPhone so zmenšujúcou sa lištou; fotka v správe '
              'len test. Ručný test: krok 49. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 49, iPhone Safari: veľké fotografie aj obrazovka nového príspevku prešli.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
