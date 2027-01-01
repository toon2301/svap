# -*- coding: utf-8 -*-
"""Rozhodnutia zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R161', tema='K98: opravy po kontrole PR 382 a medzera pri obnove tokenu',
         otazka='Má sa v K98 opraviť obnova tokenu, ktorá pripojí odpojený odber push, spolu s testom súbehu, docstringami a '
                'dokumentáciou? Ako naložiť s medzerou medzi rotáciou tokenu a presunom väzby: (A) doručovanie nemeniť a zapísať nález, '
                '(B) presun v transakcii rotácie (návrh CodeRabbitu), (C) neskôr doručovať podľa toho, či má relácia ešte živý token?',
         odporucanie='Opraviť v K98; pri medzere variant A a variant C zapísať ako možné budúce riešenie.',
         kedy='Pred pokračovaním v K98 po kontrole PR 382.',
         odpoved='Majiteľ 27. 12. 2026: schvaľuje navrhované opravy v K98 a pri medzere počas obnovy tokenu variant A. Medzeru zapísať '
                'ako samostatný nález PO NASADENÍ vrátane variantu C ako možného budúceho riešenia; zlyhaný presun má byť vidno v '
                'Sentry bez citlivých údajov. Stratenú odpoveď pri obnove (push až 30 dní) preveriť z pohľadu súkromia na zdieľanom '
                'zariadení a zapísať samostatne s posúdením závažnosti, zatiaľ neimplementovať. Ostatné schválené opravy implementovať, '
                'dôkladne otestovať a nahrať do vetvy K98 bez force, bez zbytočného rozširovania rozsahu.',
         datum='27. 12. 2026'),
    dict(id='R162', tema='K99: rozsah a variant A pre overovanie WebSocket spojenia',
         otazka='Schváliť pre K99 nálezy 492, 456, 454 a 458 s variantom A (overenie pri pripojení z databázy, odtlačok hesla v '
                'prístupovom tokene, zatvorenie spojení po obnove hesla), presun nálezu 455 do PO NASADENÍ a zatvorenie nálezu 454 po '
                'oprave?',
         odporucanie='Variant A; variant B by držal reláciu otvorenej karty nažive donekonečna a variant C je najväčší.',
         kedy='Pred implementáciou K99.',
         odpoved='Majiteľ 27. 12. 2026: predbežne súhlasí s rozsahom K99 a variantom A, súhlasí s opravou 458 a s presunom 455 do PO '
                'NASADENÍ. Pred implementáciou preveriť: starší prístupový token bez odtlačku hesla po obnove hesla, zlyhanie '
                'vynúteného odpojenia a či zatvoriť celý nález 454; potom nezávislá kontrola podľa R136 a finálny návrh. Implementáciu '
                'zatiaľ nezačínať.',
         datum='27. 12. 2026'),
    dict(id='R163', tema='K99: finálny návrh kontroly spojenia WebSocket a rozsah',
         otazka='(1) Token bez odtlačku hesla: A = spojenie s ním odmietnuť; po nasadení budú živé udalosti najviac 15 minút (pri '
                'reláciách spred K97 najviac 30 minút) nahradené dopytovaním, nikoho to neodhlási. B = prijať ho do vypršania '
                'platnosti; bez tejto medzery, ale po obnove hesla taký token ešte do 15 minút dostáva udalosti a kód má o vetvu viac. '
                '(2) Zaradiť do K99 aj nález 493 (deaktivácia v administrácii; pokryje ho tá istá kontrola)? (3) Nález 454 po oprave '
                'neuzavrieť, zúžiť na zvyšok cez HTTP a preradiť do PO NASADENÍ?',
         odporucanie='1 A, 2 áno, 3 áno. Návrh prešiel nezávislou kontrolou R136. Oproti variantu A z R162: overenie aj pred každým '
                    'doručením, pri pripojení jeden dopyt namiesto doterajšieho get_user, pri chybe databázy kód 4503 a po obnove hesla sa '
                    'vynútené odpojenie nepridáva (kontrola pred doručením ho nahrádza).',
         kedy='Pred implementáciou K99.',
         odpoved='Majiteľ 27. 12. 2026: schvaľuje finálny návrh K99 vrátane kontroly pred každým doručením udalosti, odmietnutia tokenov '
                'bez odtlačku hesla (1 A), zaradenia nálezu 493 a opravy 458. Nález 454 sa zúži na zostávajúci problém cez HTTP, ale '
                'ostáva PRED NASADENÍM (deaktivovaný účet môže zapisovať); jeho HTTP časť sa v K99 nerieši. Dopad kontroly na výkon '
                'patrí do záťažového testu N14. Testovať aj výpadok databázy pri pripájaní aj doručovaní; nahrať K99 bez force a bez '
                'otvorenia PR.',
         datum='27. 12. 2026'),
    dict(id='R164', tema='K100: rozsah, variant opravy 454, nález 489 a okno z K99',
         otazka='(1) Nález 454: A = `get_user` číta účet z databázy pri každej požiadavke a overí aktívnosť aj odtlačok hesla, auth '
                'cache sa zmaže; B = databázová kontrola len pri zapisujúcich metódach. (2) Rozsah K100: 496 a 454, alebo aj 489? (3) '
                'Okno z K99 (udalosť tesne počas zmeny hesla, do 2,9 ms): ponechať, zámok riadku pri každom doručení, alebo tesnejšia '
                'kontrola?',
         odporucanie='1 A, 2 iba 496 a 454 (489 do K101), 3 ponechať bez zmeny. Návrh prešiel nezávislou kontrolou R136 (karta '
                    'K100_zapis_K99.md).',
         kedy='Pred implementáciou K100.',
         odpoved='Majiteľ 28. 12. 2026: schvaľuje K100 v rozsahu 496 a 454 variantom A, nález 489 presúva do K101 a okno z K99 ponecháva '
                'bez zmeny. Pri 454 doplniť porovnanie skutočného času odozvy pred opravou a po nej na PostgreSQL, najmä pri často '
                'používaných požiadavkách. Pri Pillow overiť dostupnosť opravenej verzie 13.1.0 (GHSA-rr9w-vmjp-9cg9); kým nie je na '
                'PyPI, výnimka len pre tento nález s termínom opätovného preverenia a podmienkou odstránenia. Dôkladne testovať vrátane '
                'regresií prihlásenia; vetvu nahrať bez force a bez PR.',
         datum='28. 12. 2026'),
    dict(id='R165', tema='K101: upravený rozsah a postupné riešenie starších nálezov',
         otazka='Schváliť K101 (489, 497, 353, 92, pokus 287, ručný test 319, uzavretie 189 a 209; bez 498) a postup so staršími '
                'nálezmi: v ďalších kolách 2 až 3 staršie nálezy a jedno čakajúce rozhodnutie?',
         odporucanie='Uprednostniť staršie nálezy, ktoré sa dajú overiť jedným testom, pri každom kole predložiť jedno čakajúce rozhodnutie '
                    'a nepridávať procesné pravidlá.',
         kedy='Od K101.',
         odpoved='Majiteľ 30. 12. 2026: schvaľuje K101 v upravenom rozsahu: 489 variant A s textami v šiestich jazykoch, 497 variant A, '
                '353, 92 (zachovať dizajn, opraviť len nesprávne zobrazenie), 287 iba ako pokus na Obľúbených podľa R28 (ostatné moduly '
                'až po jeho overení a schválení), 319 do ručného testu na iPhone, 189 a 209 uzavrieť po overení. Nález 498 vynechať. 92 '
                'a 287 sa vyhodnotia až na skutočnom iPhone; iné vzhľadové zmeny bez schválenia nie. Pri ďalších kolách uprednostniť 2 '
                'až 3 staršie nálezy a predložiť jedno čakajúce rozhodnutie, bez nových procesných pravidiel. Nálezy 225, 265, 207, 223 '
                'a 295 zatiaľ neuzatvárať ani nepresúvať do PO NASADENÍ.',
         datum='30. 12. 2026'),
    dict(id='R166', tema='Vstupné animácie modulov po pokuse na Obľúbených (287, mení R28)',
         otazka='Po pokuse z K101 (Obľúbené bez vstupnej animácie): rozšíriť úpravu na ďalšie moduly, alebo animáciu vrátiť?',
         odporucanie='Rozhodnúť až podľa ručného testu na iPhone (krok 48).',
         kedy='Po ručnom teste K101; pred ďalšou zmenou vstupných animácií (287, 288).',
         odpoved='Majiteľ 30. 12. 2026: Obľúbené bez animácie pôsobia príliš skokovo, Štatistiky s animáciou príjemnejšie a plynulejšie. '
                'Vrátiť pôvodnú animáciu do Obľúbených a ponechať animácie v ostatných moduloch, so zohľadnením systémového nastavenia '
                '„Znížiť pohyb“. Zjednotenie bez prelínania z R28 sa tým nerobí.',
         datum='30. 12. 2026'),
    dict(id='R167', tema='K102: schválený rozsah a varianty (287, 288, 289, 284, 36, OW-14, 283, 185)',
         otazka='Schváliť K102 (287, 288, 289 variant A, 284 variant A, 36, OW-14 variant A) a prídavky 185 a 283 (283 s výnimkou z '
                'pravidla 500 riadkov)?',
         odporucanie='Jadro s variantmi A a oba prídavky.',
         kedy='Pred implementáciou K102.',
         odpoved='Majiteľ 30. 12. 2026 schvaľuje K102: 287 vrátiť pôvodnú animáciu Obľúbených; 288 odstrániť dvojitú animáciu; 289 '
                'variant A; 284 variant A podľa schválených obrázkov; 36 drobné opravy vrátane technickej úpravy výšky obrazovky nového '
                'príspevku, bez redizajnu; OW-14 variant A (existujúce okno otváracích hodín); 283 s jednorazovou výnimkou z limitu 500 '
                'riadkov pre tieto konkrétne úpravy; 185 preveriť starú bezpečnostnú správu, preniesť stále platné a neevidované riziká '
                'do zoznamu a správu odstrániť. Pri OW-06 pripraviť postup overenia na Railway a riziká, nastavenia zatiaľ nemeniť. '
                'Redizajn 499 ostáva samostatný, bez implementácie do výslovného schválenia vizuálnych návrhov.',
         datum='30. 12. 2026'),
    dict(id='R168', tema='K102, PR #386: skratky dní v popoveri na profile (výnimka z limitu 500 riadkov)',
         otazka='Popover otváracích hodín na profile (počítač) ukazuje rovnaké pevné slovenské skratky ako okno. Je v '
                '`ProfileOffersSection.tsx`, ktorý má 1109 riadkov (limit 500). Povoľuješ jednorazovú výnimku na zmenu 3 riadkov '
                '(import, jazyk, skratka dňa)? Možnosti: áno, upraviť; nie, len nahlásiť.',
         odporucanie='Áno: bez toho by popover ostal po slovensky vo všetkých jazykoch.',
         kedy='Pred opravou nálezu z kontrol PR #386 o názvoch dní.',
         odpoved='Majiteľ 30. 12. 2026: áno, upraviť.',
         datum='30. 12. 2026'),
    dict(id='R169', tema='K102, PR #386: názvy dní v editoroch otváracích hodín',
         otazka='Editory, kde sa hodiny nastavujú (počítač aj mobil), majú vlastný zoznam dní mimo `HOURS_DAYS`: názvy sú po slovensky '
                'vo všetkých 6 jazykoch a prekladové kľúče, na ktoré sa odvolávajú, neexistujú. Opraviť ich tiež teraz? Možnosti: '
                'opraviť teraz; len zapísať ako nález.',
         odporucanie='Opraviť teraz: je to rovnaká chyba a ten istý pomocník na názvy dní.',
         kedy='Pred opravou nálezu z kontrol PR #386 o názvoch dní.',
         odpoved='Majiteľ 30. 12. 2026: opraviť teraz.',
         datum='30. 12. 2026'),
    dict(id='R170', tema='K103: ako oddeliť nový text od pôvodného pri prezdieľaní príspevku',
         otazka='Nález 504: nový aj pôvodný text majú rovnaký vzhľad. Variant A: rámček s riadkom pôvodného autora (ako zdieľaná '
                'ponuka), B: farebná linka vľavo s riadkom autora, alebo C: deliaca čiara s nápisom „Pôvodný príspevok“ a riadkom '
                'autora (nový text v 6 jazykoch)? Obrázky: `navrhy/*-zdielanie-texty*.png`.',
         odporucanie='A: hranica je najjasnejšia a vzhľad sa zhoduje so zdieľanou ponukou a portfóliom (R126). Vo dvojstĺpcovom okne s '
                    'fotkou treba rozloženie ošetriť zvlášť (C by tam bolo technicky najjednoduchšie).',
         kedy='Pred implementáciou nálezu 504.',
         odpoved='Majiteľ 1. 1. 2027: variant A – rámček s menom pôvodného autora podľa predložených návrhov, vrátane označenia „Znovu '
                'zdieľané“ v mobilnom detaile. Zachovať rovnaký vzhľad na počítači, mobile a v oboch farebných režimoch.',
         datum='1. 1. 2027'),
    dict(id='R171', tema='K103: rozsah dávky a výnimka z limitu 500 riadkov pre ConversationsList.tsx',
         otazka='Schváliť K103 (nálezy 500, 507, 506, 504, 503, 505) a jednorazovú výnimku pre '
                '`dashboard/modules/messages/ConversationsList.tsx` (864 riadkov) na opravu 505?',
         odporucanie='Áno: každý nález v samostatnom commite; súbor sa upraví bez zmeny počtu riadkov.',
         kedy='Pred implementáciou K103.',
         odpoved='Majiteľ 1. 1. 2027: schvaľuje rozsah aj poradie (500, 507, 506, 504, 503, 505). Výnimka platí výhradne na zarovnanie '
                'prepínača Správy/Žiadosti vrátane načítavacej kostry, bez navýšenia počtu riadkov; mobil bez zmeny. Pri 500 kontrola '
                'R136 pred implementáciou. Do ručného testu zaradiť aj 507 a 503 (skutočný iPhone). Nahrať vetvu K103 bez force, PR '
                'otvorí majiteľ. Nové rozhodnutie alebo rozšírenie rozsahu najprv predložiť.',
         datum='1. 1. 2027'),
    dict(id='R172', tema='K103: fotka pôvodného príspevku v ráme pri prezdieľaní (504)',
         otazka='Schválené návrhy variantu A fotku neukazovali. Po oprave 504 je fotka pôvodného príspevku vnútri rámu s menom autora, '
                'ako pri zdieľanej ponuke. Ponechať ju v ráme (A), alebo ju vrátiť mimo rámu ako predtým (B)?',
         odporucanie='A: rám potom ohraničuje celý pôvodný obsah (text aj fotku) a vzhľad sa zhoduje so zdieľanou ponukou a portfóliom.',
         kedy='Pred zlúčením PR #387.',
         odpoved='Majiteľ 1. 1. 2027: fotografiu vnútri rámu definitívne schvaľuje; pri oprave dlhého mena zachovať schválený vzhľad '
                'variantu A.',
         datum='1. 1. 2027'),
]
