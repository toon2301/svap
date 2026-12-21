# -*- coding: utf-8 -*-
"""Rozhodnutia zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R119', tema='Zoznam lajkujúcich, krok A4 (profil): mobilný profil a cudzí profil (262)',
         otazka='Pôvodné body (i) a (ii) rozhodnutia R86 (mapovanie K63, `karty/K63_vysledok.md`, skupina A; čísla riadkov sú z tohto '
                'mapovania a pri práci sa overia znova). (i) Mobilný profil: `ProfileMobileView.tsx` má 768 riadkov a riadok s čiarami '
                '(r. 403 až 428) sa má pri nule lajkov skryť celý; bublinka v mobilnom profile preto potrebuje výnimku z pravidla 500 '
                'riadkov (asi 26 riadkov, blok nahradí nový komponent), alebo najprv rozdelenie súboru, alebo krok A4 bez mobilného '
                'profilu. (ii) Cudzí profil: R51 hovorí o bubline len pri vlastnom profile (tlačidlo lajku na cudzom profile ostáva '
                'bezo zmeny), hoci backend dovolí prihlásenému pozrieť zoznam lajkov aj cudzieho profilu; má to tak ostať?',
         odporucanie='(i) Výnimka na asi 26 riadkov (menší zásah než delenie, zmenu chráni test); ak ju majiteľ nechce, krok A4 najprv bez '
                    'mobilného profilu. (ii) Ponechať bez bubliny na cudzom profile, ako hovorí R51.',
         kedy='Pred krokom A4 nálezu 262 (profil na počítači a na mobile). Majiteľ 14. 12. 2026 (R118): „R86 (i) a (ii): rozhodneme '
              'až pri A4“, preto do K84 nepatrí; je to pôvodná časť rozhodnutia R86 so zachovaným textom.',
         odpoved='Majiteľ 15. 12. 2026: (i) mobilný profil: schvaľuje jednorazovú výnimku z pravidla 500 riadkov (asi 26 riadkov v '
                'ProfileMobileView.tsx), chránenú dôkladnými testami; výnimka platí výhradne pre tento konkrétny zásah a nesmie '
                'vytvoriť precedens pre ďalšie rozširovanie súboru. (ii) cudzí profil: opačne než odporúčanie agenta - chce pridať '
                'bublinku so zoznamom lajkujúcich aj na cudzí profil, na počítači aj mobile; zachovať všetky pravidlá súkromia a '
                'bezpečnosti. Touto odpoveďou sa dopĺňa rozhodnutie R51 (bod o cudzom profile).',
         datum='15. 12. 2026'),
    dict(id='R120', tema='K84: dokončenie review a nálezov 424 až 427, cielená výnimka 500 riadkov',
         otazka='Dokončiť v existujúcej K84 review pripomienky aj nové nálezy 424 až 427 podľa bezpečného plánu. Pre 424 a 425 povoliť '
                'minimálne prepojenie nových pomocníkov v DraftConversationDetail.tsx (540 riadkov) a messagingApi.ts (539 riadkov), '
                'bez zmeny backendových oprávnení, CSRF kontroly alebo opakovania požiadaviek.',
         odporucanie='Malé samostatné opravy a commity. Pri 424 zjednotiť oznámenie a trvalú vetu iba pri skutočnej nedostupnosti pri '
                    'otvorení; pri 425 rozpoznať konkrétnu odpoveď CSRF a zachovať ostatné 403, stabilné kódy a hlášky. Novú logiku vložiť '
                    'do malých pomocníkov. Pred mazaním pri 426 overiť všetky referencie; pri 427 overiť jazyk a E2E.',
         kedy='Pred opravami 424 a 425 v pokračovaní K84, po mapovaní endpointov a pred zásahom do dlhých súborov.',
         odpoved='Majiteľ v tomto chate nariadil bezpečne vykonať celý predložený plán podľa pravidiel Svaply a po kontrolách všetko '
                'nahrať na vetvu. Následne výslovne povolil cielenú výnimku pre minimálne prepojenie v DraftConversationDetail.tsx a '
                'messagingApi.ts: Áno, povoľujem túto cielenú výnimku. Schválené sú aj odstránenie overeného nepoužívaného kódu pri 426 '
                'a formát počtu podľa jazyka pri 427. Vlastníkom pokračovania existujúcej K84 je na pokyn majiteľa Codex.',
         datum='14. 12. 2026'),
    dict(id='R121', tema='K84: požiadavka ručného testu nálezov 422 a 423',
         otazka='CodeRabbit v PR #368 upozornil, že 422 a 423 majú rucny_test=caka, hoci manuál ich ručne neoveruje. Odstrániť pri 422 '
                'požiadavku (zmazaný nepoužívaný kód) a pri 423 schváliť vykonané automatické overenie ako postačujúce, alebo pripraviť '
                'osobitný ručný scenár pre 423?',
         odporucanie='Pri 422 nepožadovať ručný test, lebo správanie aplikácie sa nemení. Pri 423 prijať existujúce automatické testy so '
                    'skutočným LanguageProvider v sk/en a kontrolu v Chromiu so syntetickou sieťou ako postačujúce overenie konkrétnej CSRF '
                    'vetvy. V oboch záznamoch vynechať rucny_test, pripojiť dôvod a odkaz na rozhodnutie; nezapisovať prešiel. Požiadavky '
                    'ostatných nálezov ostávajú.',
         kedy='Pred opravou evidencie 422/423 v treťom kole review existujúcej K84 (základ 60ac399c, PR #368).',
         odpoved='Majiteľ po vysvetlení nálezu a uvedenom odporúčaní v tomto chate nariadil: Dobre tak to oprav a pošli ešte raz na '
                'vetvu. Schválil tým nepožadovať ručný test 422 a prijať vykonané automatické overenie 423 ako postačujúce; odstráni sa '
                'požiadavka ručného testu, nevykonaný test sa neoznačí ako úspešný. Pokračuje Codex na K84.',
         datum='14. 12. 2026'),
    dict(id='R122', tema='Nové pracovné pravidlá efektivity a opakovaného použitia kódu',
         otazka='Agent navrhol 7 nových trvalých pracovných pravidiel (overiť existujúce riešenie pred novým; maximálne využívať '
                'existujúci kód, komponenty a pomocníky; uprednostniť štandardné možnosti jazyka a frameworku pred novými knižnicami; '
                'odstraňovať skutočnú príčinu problému, nie prejavy; nevytvárať zbytočné abstrakcie a funkcionalitu pre hypotetické '
                'budúce potreby; pri rovnako bezpečných a udržiavateľných riešeniach uprednostniť jednoduchšie s menším rozsahom zmien; '
                'neopakovať už vykonané a platné analýzy) a záväzné obmedzenia (efektivita a minimalizácia kódu nesmú ísť na úkor '
                'bezpečnosti, kvality, modularity, testovania, dokumentácie, prekladov ani existujúcej funkcionality; žiadny vedomý '
                'technický dlh bez súhlasu majiteľa; preveriť existujúce pravidlá a odstrániť duplicity/rozpory; neinštalovať externý '
                'plugin Ponytail). Agent navrhol pri zápise zlúčiť pravidlá 5 a 6 s existujúcou vetou svaply.mdc o zbytočnej komplexite '
                'a doplniť pravidlo 3 o výnimku pre overené bezpečnostné knižnice (kryptografia, auth, validácia).',
         odporucanie='Schváliť všetkých 7 pravidiel vrátane oboch úprav agenta a zapísať do .cursor/rules/svaply.mdc (platí pre oboch '
                    'agentov cez odkaz v AGENTS.md).',
         kedy='Platí od tejto odpovede pre všetky ďalšie dávky oboch agentov (prvá dávka: K85).',
         odpoved='Majiteľ 15. 12. 2026: schvaľuje všetkých sedem pravidiel vrátane navrhovaných úprav agenta (pravidlá 5 a 6 začleniť do '
                'existujúceho pravidla o zbytočnej komplexite; pravidlo 3 doplniť o ochranu používania overených bezpečnostných '
                'knižníc). Pravidlá zapracovať do .cursor/rules/svaply.mdc. Zachovať všetky záväzné obmedzenia z pôvodného návrhu. '
                'Externý plugin Ponytail sa neinštaluje.',
         datum='15. 12. 2026'),
    dict(id='R123', tema='Zmena zobrazovania Nástenky (etapy B a C nálezu 262): najprv samostatné prebratie s majiteľom',
         otazka='Etapy B (karta príspevku, detail príspevku a okno na počítači: bublinka a zoznam lajkujúcich namiesto klikateľného '
                'čísla) a C (komentáre; podľa R52 už splnené) nálezu 262 menia zobrazovanie lajkov na Nástenke. Majiteľ chce celkovú '
                'zmenu zobrazovania Nástenky najprv samostatne prebrať a až potom sa smie začať implementácia etáp B a C. Dovtedy sa v '
                'týchto častiach kód nemení a doterajšie schválené návrhy B a C (R51, `navrhy/*.png`) sa nepovažujú za definitívne.',
         odporucanie='B a C do dávky nezaraďovať, kým majiteľ samostatné prebratie neuzavrie; vo fronte ostáva nález 262 otvorený. Etapa A5 '
                    '(fotka na celú obrazovku) má schválený vzhľad (`navrhy/mobil-fotka.png`) a pri návrhu K86 sa majiteľa agent výslovne '
                    'opýta, či sa jej prebratie Nástenky dotkne (R93: pýta sa pri práci, nie do zásoby).',
         kedy='Pred začatím etáp B a C nálezu 262 (karta príspevku, detail príspevku, okno na počítači, komentáre).',
         odpoved='Majiteľ 15. 12. 2026 (správa po ručnom teste kroku 34): zmenu zobrazovania Nástenky chce ešte samostatne prebrať pred '
                'implementáciou etáp B a C; produkčný kód sa v nich dovtedy nemení.',
         datum='15. 12. 2026'),
    dict(id='R124', tema='K86: rozsah (A5 a nález 429 v jednej dávke) a vzhľad bublinky na cudzom profile na počítači (429)',
         otazka='Rozsah K86: A) A5 (fotka na celú obrazovku, len mobil) a nález 429 v jednej dávke; B) len A5, 429 v K87; C) len 429, '
                'A5 neskôr. Vzhľad 429 (R49): A) bublinka dostane veľkosť aj zaoblenie hamburgerového menu (44 × 40 px), farby podľa '
                'R51 ostávajú, ikona palca 13 alebo 16 px; B) kruh 40 × 40 px; C) ostane ako dnes.',
         odporucanie='Rozsah A (rôzne časti aplikácie, dva samostatné body manuálu). Vzhľad A s palcom 16 px, aby vo väčšom tvare nepôsobil '
                    'stratene.',
         kedy='Pred začatím implementácie K86.',
         odpoved='Majiteľ 15. 12. 2026: (1) rozsah K86 je možnosť A: A5 (fotka na celú obrazovku) podľa schváleného návrhu R51 a nález '
                '429 (zjednotenie veľkosti bublinky lajkujúcich s hamburgerovým menu) v jednej dávke. (2) Vzhľad 429: rozmery 44 × 40 '
                'px, rovnaké zaoblenie ako hamburgerové menu, ikona palca zväčšená z 13 na 16 px, schválené farby ostávajú, správne '
                'zarovnanie so susednými tlačidlami; overiť čitateľnosť pri väčšom počte lajkov a zobrazenie tlačidiel vo všetkých '
                'šiestich jazykoch. (3) R123 naďalej platí: etapy B a C nálezu 262 sa zatiaľ nerealizujú, zobrazovanie Nástenky chce '
                'majiteľ ešte samostatne prebrať. (4) Realizovať so všetkými pravidlami vrátane R122, s dôkladnými automatickými '
                'testami, kontrolou v prehliadači a prípravou manuálnych testov vrátane skutočného iPhonu; zmeny nahrať na vetvu K86, '
                'PR neotvárať.',
         datum='15. 12. 2026'),
    dict(id='R125', tema='R49: výklad schválených návrhov (body a) až d) pri bublinách ponuky a portfólia, karta K84, časť 6)',
         otazka='Pri náhrade riadku lajkov bublinkou (nález 262, kroky A2 a A3) sa agent v štyroch bodoch odklonil od obrázkov alebo '
                'ich musel vyložiť: (a) číslo pri bublinke ponuky v tmavom režime má farbu `gray-100`, návrh ju neurčuje; (b) srdiečko '
                'pri portfóliu má 13 px, návrhy ukazujú 10,5 až 11,8 px; (c) názov portfólia sa trojbodkou skracuje len pri karte s '
                'bublinkou (návrh ukazuje trojbodku aj pri karte bez lajkov, tá názov zalamuje ako doteraz); (d) bublinka pri portfóliu '
                'sa viaže na zapnutý lajk, takže v režime „Usporiadať“ nie je.',
         odporucanie='Potvrdiť všetky štyri body tak, ako sú na produkcii (krok 33 manuálu s nimi prešiel ručným testom).',
         kedy='Od kroku A3 (K84); potvrdené v K86.',
         odpoved='Majiteľ 15. 12. 2026: schvaľuje všetky štyri body v aktuálnej podobe: (a) svetlosivé číslo lajkov v tmavom režime; (b) '
                'ikona srdiečka portfólia s veľkosťou 13 px; (c) skracovanie názvu portfólia trojbodkou iba pri zobrazenej bublinke; '
                '(d) skrytie bublinky počas usporadúvania portfólia.',
         datum='15. 12. 2026'),
    dict(id='R126', tema='Šesť nových trvalých pravidiel vizuálnej konzistentnosti',
         otazka='Agent navrhol šesť nových trvalých pravidiel vizuálnej konzistentnosti pre .cursor/rules/svaply.mdc, objavených pri '
                'manuálnom teste K86 (nejednotný posuvník a zaoblenie v rozbalenom popise vo fotoprehliadači, nález 431): (1) Jednotné '
                'rozostupy – využívať existujúcu škálu odsadení, nie náhodné hodnoty; (2) Rovnaké prvky, rovnaké rozmery – zachovávať '
                'rovnaké rozmery tlačidiel, ikon a bublín rovnakého typu; (3) Vizuálne zarovnanie – kontrolovať spoločné línie, '
                'zarovnanie a vzájomnú polohu prvkov; (4) Konzistentné zaoblenie – zachovávať schválené zaoblenie aj pri scrolle alebo '
                'zmene stavu; (5) Kontrast a čitateľnosť – kontrolovať kontrast, čitateľnosť a viditeľnosť vo svetlom aj tmavom režime; '
                '(6) Vizuálna hierarchia – jasné rozlíšenie hlavnej a vedľajšej akcie, logické zoskupenie, žiadna zbytočná dekorácia. '
                'Návrh obsahoval záväzné obmedzenia: pravidlá nesmú oslabiť schválenú vizuálnu identitu, funkčnosť, prístupnosť, '
                'responzivitu ani preklady; nesmú oslabiť R49, R103 ani R122; agent nesmie svojvoľne redizajnovať ani meniť schválené '
                'farby, prechody, typografiu, ikony či rozmery; agent nesmie zasahovať do komponentov mimo rozsahu zadanej úlohy, len '
                'to nahlási; žiadne zbytočné abstrakcie, závislosti ani refaktory; nesmie sa zúžiť požadovaný rozsah testovania. Agent '
                'pri kritickom posúdení nenašiel priamy rozpor s R49/R103/R122, ale upozornil na čiastočné prekrývanie s existujúcim '
                'riadkom R103 „Rovnaký vzor inde“ a navrhol štyri úpravy: zjednotiť formuláciu pravidiel (niektoré sú napísané ako '
                'vlastnosť kódu, iné ako kontrolný krok); preniesť obmedzenie rozsahu na samotnú úlohu priamo do znenia pravidiel, nie '
                'len do prílohy so záväznými obmedzeniami; zlúčiť/prepojiť pravidlo 2 s existujúcim riadkom R103 „Rovnaký vzor inde“, '
                'aby rovnaká kontrola nebola na dvoch miestach mierne inak formulovaná; a doplniť krátky krížový odkaz do POSTUP.md, '
                'časti 12, aby sa kontrola reálne vynucovala cez tabuľku „Kontrola po sebe“ v každej karte.',
         odporucanie='Schváliť všetkých šesť pravidiel vrátane všetkých štyroch navrhovaných úprav agenta a zapísať do '
                    '.cursor/rules/svaply.mdc s krížovým odkazom do POSTUP.md, časti 12. Hĺbku vizuálnych kontrol pri každej úlohe '
                    'prispôsobiť rozsahu danej úlohy, aby sa nevytvárala zbytočná spotreba kreditov.',
         kedy='Platí od tejto odpovede pre všetky ďalšie dávky oboch agentov (prvá dávka: K87).',
         odpoved='Majiteľ 15. 12. 2026: schvaľuje všetkých šesť navrhovaných pravidiel vizuálnej konzistentnosti vrátane všetkých '
                'štyroch úprav, ktoré agent odporučil – zjednotenie formulácií, explicitné obmedzenie rozsahu úprav priamo v znení '
                'pravidiel, odstránenie duplicity s R103 („Rovnaký vzor inde“) a doplnenie krížového odkazu do POSTUP.md, časti 12. '
                'Hĺbka vizuálnych kontrol pri každej úlohe má zodpovedať rozsahu riešenej úlohy, aby sa nevytvárala zbytočná spotreba '
                'kreditov.',
         datum='15. 12. 2026'),
    dict(id='R127', tema='K87: schválenie opráv nálezov 430 a 431 a rozsah implementácie',
         otazka='Pri náleze 430 (orezávanie textu tlačidiel na cudzom profile) mal záznam tri možnosti (A: zmenšiť odsadenie/písmo len '
                'pri nedostatku priestoru; B: skrátiť preklady „obľúbené“; C: nechať bez zmeny). Pri náleze 431 (posuvník rozbaleného '
                'popisu mimo tmavého pozadia, hranatý pravý dolný roh) agent navrhol opraviť zaoblenie a opýtal sa, ako doriešiť '
                'posuvník. Agent sa tiež pýtal, či má oba nálezy implementovať v jednom kole K87.',
         odporucanie='Možnosť A pre 430 (zmenšiť odsadenie/písmo len pri nedostatku priestoru, pri bežnej šírke zachovať dnešný vzhľad); pre '
                    '431 gradient/indikátor priamo v tmavom pozadí namiesto len posunutia posuvníka; oba nálezy v jednom kole K87, v '
                    'samostatných commitoch.',
         kedy='Pred implementáciou K87 (nálezy 430 a 431).',
         odpoved='Majiteľ 15. 12. 2026: (1) pri náleze 430 súhlasí s možnosťou A za predpokladu, že sa odsadenie a písmo zmenšia iba pri '
                'nedostatku priestoru a pri bežnej šírke obrazovky zostane súčasný vzhľad zachovaný; (2) pri náleze 431 súhlasí s '
                'navrhovanou opravou zaoblenia, ale samotné zúženie medzery považuje za nedostatočné – chce, aby bol posuvník priamo vo '
                'vnútri tmavého pozadia a aby používateľ videl pokračovanie textu ešte pred scrollovaním, bezpečne overené aj na '
                'skutočnom iPhone, bez zbytočnej komplexity; (3) následne schvaľuje navrhnuté riešenia oboch nálezov vrátane mierneho '
                'zväčšenia celkového bloku pri označených používateľoch, pokiaľ nedôjde k prekrývaniu ostatných ovládacích prvkov ani '
                'na menších obrazovkách; pri gradiente má byť jemný, nesmie zhoršiť čitateľnosť textu a po dosiahnutí konca popisu má '
                'zmiznúť (overiť, či na to stačí existujúca podmienka `overflows`); pri náleze 430 overiť všetkých šesť jazykov; (4) '
                'implementáciu oboch nálezov robiť v jednom kole K87, v samostatných commitoch, s dodržaním R122 a R126, s primeranými '
                'testami a s prípravou manuálneho testu na skutočnom iPhone; po úspešných kontrolách nahrať na vetvu K87.',
         datum='15. 12. 2026'),
    dict(id='R128', tema='K87: nález 430 – meranie skutočného pretečenia namiesto šírkového prahu',
         otazka='Pri implementácii R127 (možnosť A, zmenšenie len pri nedostatku priestoru) sa ukázalo, že čistý prah podľa šírky okna '
                '(napr. 600 px) nestačí: nemčina pretečie v dnešnom (širokom) vzhľade aj pri úplne maximálnej šírke mriežky (660 px), '
                'takže žiadna šírka okna by širokému štýlu pre nemčinu nepomohla. Možnosti: (1) merať skutočné pretečenie textu (skryté '
                'sondy porovnajú prirodzenú šírku dnešného textu so šírkou stĺpca a podľa toho prepnú na užší štýl) – odporúčam; (2) '
                'natrvalo používať užší štýl pre nemčinu, poľštinu, češtinu a maďarčinu bez ohľadu na šírku; (3) nasadiť pôvodný '
                'šírkový prah podľa pôvodného zadania a problém nemčiny zapísať ako samostatný nový nález.',
         odporucanie='Možnosť 1 (meranie skutočného pretečenia): presne drží zámer R127 (zmenšiť len pri nedostatku priestoru) pri všetkých '
                    'šírkach a jazykoch, bez novej trvalej výnimky pre konkrétne jazyky.',
         kedy='Počas implementácie K87 (nález 430), po kalibrácii na šírke 660 px.',
         odpoved='Majiteľ 16. 12. 2026: merať reálne pretečenie (možnosť 1).',
         datum='16. 12. 2026'),
    dict(id='R129', tema='K88: vzhľad bublinky na mobilnom cudzom profile (nález 432), výnimka z limitu 500 riadkov pre `ProfileMobileView.tsx` '
              'a ručný test pri nálezoch 22 a 23',
         otazka='Vzhľad 432 (R49): A) `variant="actionButton"` v tretej bunke, kde je bublinka dnes; B) bublinka vo vlastnom 4. stĺpci '
                'mriežky ako na počítači (429); C) ostane ako dnes. Výnimka z limitu 500 riadkov pre `ProfileMobileView.tsx` (771 '
                'riadkov): áno alebo nie. Nálezy 22 a 23 (malé úpravy bez zmeny vzhľadu): ručný test áno alebo nie.',
         odporucanie='Vzhľad B (širšie tlačidlo lajku, v meraní žiadny presah čísla lajkov); výnimka len pod podmienkou, že sa počet riadkov '
                    'nezvýši; 22 a 23 bez ručného testu (rovnako ako R121 pri 422), s dôkladným automatickým overením.',
         kedy='Pred začatím implementácie K88.',
         odpoved='Majiteľ 16. 12. 2026: (1) Nález 432: možnosť B (bublinka `variant="actionButton"` 44 × 40 px vo vlastnom 4. stĺpci '
                'mriežky ako na počítači, zaoblenie ako susedné tlačidlá, farby a ikona sa nemenia). (2) Jednorazová výnimka z limitu '
                '500 riadkov pre `ProfileMobileView.tsx` pod podmienkou, že sa počet riadkov nezvýši. (3) Nálezy 22 a 23 sa opravujú '
                'bez ručného testovania, ale s dôkladným automatickým overením. (4) Pred implementáciou sa zmapujú aj nálezy 24 a 26; '
                'majiteľ ich chce podľa možností vyriešiť rovno v K88, aby nevznikali ďalšie kolá. Agent po mapovaní vysvetlí príčiny, '
                'riešenia a riziká a posúdi, či je bezpečné vyriešiť všetkých päť nálezov v jednom kole; ak áno, pripraví spoločný plán '
                'so samostatnými commitmi, ak nie, vysvetlí, ktorý nález treba oddeliť. Finálny rozsah K88 schváli majiteľ po mapovaní; '
                'kód sa dovtedy nemení. Platí R122 aj R126.',
         datum='16. 12. 2026'),
    dict(id='R130', tema='K88: finálny rozsah (432, 22, 23, 24, 26 a 3), overenie bez ručného testu a nový nález pre `DashboardContent.tsx`',
         otazka='(1) Rozsah K88: A) 432, 22, 23, 24, 26 a 3 v jednej dávke; B) bez 26 a 3; C) 26 bez šiestich kontrol `window`. (2) '
                'Overenie nálezov 24, 26 a 3 len automatickými testami (bez ručného testu), ako pri 22 a 23. (3) Nález 3 zaradiť do K88 '
                'a po oprave zatvoriť spolu s 23. (4) Štyri zdvojené `?? null` v `DashboardContent.tsx` (711 r.) zapísať ako samostatný '
                'nález PO (nízky), súbor sa v K88 nemení.',
         odporucanie='A: všetko v jednej dávke, 11 samostatných kódových commitov; 24, 26 a 3 bez ručného testu s dôkladným automatickým '
                    'overením (mutácie, skutočné hooky, integračný test sprievodcu); 3 zatvoriť spolu s 23; `DashboardContent.tsx` ako nový '
                    'nález PO.',
         kedy='Pred začatím implementácie K88 (po mapovaní v karte K88, časť 6).',
         odpoved='Majiteľ 16. 12. 2026 schválil všetky štyri rozhodnutia: (1) Rozsah K88 – možnosť A: všetkých šesť nálezov (432, 22, '
                '23, 24, 26 a 3) v jednej vetve podľa plánu 11 samostatných kódových commitov. (2) Automatické overenie bez ručného '
                'testovania pre nálezy 22, 23, 24, 26 a 3; zvýšená pozornosť pri 24 a 26: testy musia preukázať správne zvýrazňovanie, '
                'zachovanie navigácie a fungovanie sprievodcu. Ručný test robí majiteľ len pri 432 (krok 37). (3) Nález 3 zaradiť do '
                'K88 a po úspešnej oprave a overení ho zatvoriť. (4) `DashboardContent.tsx`: zaevidovať samostatný nález s nízkym '
                'dopadom do skupiny PO NASADENÍ, súbor sa v tomto kole neupravuje. Platí schválená jednorazová výnimka z limitu 500 '
                'riadkov pre `ProfileMobileView.tsx` bez zvýšenia počtu riadkov; žiadne ďalšie výnimky sa neschvaľujú. Ak agent narazí '
                'na nepredvídané riziko alebo potrebu zmeniť schválený plán, zastaví sa a informuje majiteľa. Pravidlá R122 a R126 a '
                'ostatné pravidlá projektu platia; PR otvára majiteľ.',
         datum='16. 12. 2026'),
    dict(id='R131', tema='Rozsah dávky K89 (PO-B)',
         otazka='Akým rozsahom ísť do dávky K89 (fronta PO-B – nálezy 247, 248, 250 a 256): A) všetky štyri naraz, B) len 247 a 248 '
                '(jeden súbor, zvyšok do ďalšej dávky), alebo C) iný výber namiesto PO-B; a či táto dávka potrebuje ručný test.',
         odporucanie='Možnosť A (všetky štyri naraz – žiadny súbor sa medzi nálezmi neprekrýva, 247 a 248 patria k sebe) a žiadny ručný test '
                    '– žiadna z úprav nemení vzhľad ani viditeľné správanie mimo opravovanej chyby.',
         kedy='návrh K89 po zlúčení K88 (PR #372), karta K89 časť 2',
         odpoved='Schvaľujem možnosť A – všetky štyri nálezy 247, 248, 250 a 256 v jednej vetve K89. Súhlasím s automatickým overením '
                'bez manuálnych testov pri týchto štyroch nálezoch.',
         datum='16. 12. 2026'),
    dict(id='R132', tema='Rozdelenie K89/K90, nález 435 a BlockedUsersModule',
         otazka='Pri mapovaní nálezu 435 (karta K89, časť 3.5): 1) samostatné ďalšie kolo K90, alebo spojiť s PO-B v K89; 2) zastaraný '
                '„@username“ v `BlockedUsersModule.tsx` (rovnaký koreň, iný kontext) opraviť v tom istom kole ako 435, alebo zapísať '
                'zvlášť a riešiť inokedy; 3) je pri náleze 435 potrebný ručný test na produkcii (premenovanie účtu, vyhľadávanie '
                'pred/po).',
         odporucanie='Samostatné kolo K90 pre nález 435 (väčší dosah – dve hlavné vyhľadávacie cesty naraz – a vlastné regresné testy, na '
                    'rozdiel od PO-B); `BlockedUsersModule.tsx` zapísať a riešiť spolu s 435 v K90, keďže ide o ten istý koreň; ručný test '
                    'na produkcii potrebný, podobne ako krok 37 pri náleze 432.',
         kedy='mapovanie nálezu 435, karta K89 časť 3.5, po zlúčení K88 (PR #372)',
         odpoved='Potvrdzujem rozdelenie na dve samostatné kolá, K89 a K90, s jednorazovo upraveným postupom (neplatí natrvalo): K89 '
                'rieši len nálezy 247, 248, 250 a 256 (PO-B) podľa schváleného plánu, so všetkými potrebnými automatickými testami a '
                'kontrolami; agent nahrá vetvu, PR otvára majiteľ; po otvorení počkáme na kontrolu CodeRabbitom a CI, agent vyrieši '
                'všetky oprávnené nálezy z kontroly a kontrola sa opakuje, kým nezostane žiadny nevyriešený platný nález; po úspešnej '
                'kontrole a zlúčení K89 do main agent pokračuje rovno prípravou K90 z aktuálneho main. K90 rieši nález 435 odstránením '
                'interného `username` z kritérií zhody aj z relevancie vyhľadávania na všetkých relevantných miestach (vyhľadávanie má '
                'pracovať s aktuálnymi verejnými údajmi, nie s historickými menami ani časťami emailu) a zároveň zahŕňa zastaraný '
                '„@username“ v `BlockedUsersModule.tsx` ako samostatne zapísaný nález s bezpečnou opravou v tej istej vetve; zachovať '
                'správnu identifikáciu používateľov a funkčnosť odblokovania; dôkladné automatické aj regresné testy; rovnaký postup '
                'nahratia vetvy, otvorenia PR majiteľom a opakovanej kontroly CodeRabbitom/CI do vyčistenia. Ručné testovanie oboch kôl '
                'sa urobí spoločne až po úspešnom zlúčení a nasadení OBOCH vetiev (K89 aj K90); agent vopred pripraví testovacie '
                'scenáre (premenovanie používateľa, globálne vyhľadávanie, Nástenka, Google účty, zoznam blokovaných používateľov). '
                'Platia R122, R126 a ostatné pravidlá projektu; žiadne zmeny mimo schváleného rozsahu; ak mapovanie K90 odhalí '
                'nepredvídané riziko alebo potrebu rozšírenia rozsahu, agent sa zastaví a informuje majiteľa pred pokračovaním. '
                'Implementácia K89 môže začať hneď.',
         datum='16. 12. 2026'),
    dict(id='R133', tema='Rozsah K91: hľadanie firiem po premenovaní, iniciály avatara, správy a mazanie nepoužívaného kódu',
         otazka='Po ručnom teste kroku 38 a mapovaní nálezov 440 až 444 (karta K91, časť 6.3): 1) oprava 440 a 441 (firma po '
                'premenovaní sa nenájde podľa nového názvu a nájde sa podľa starého) – A: oprava čítania, vyhľadávanie podľa '
                'zobrazovaného mena, bez zmeny ukladania a bez zásahu do údajov; B: oprava zápisu (zosúladiť `first_name` s '
                '`company_name` pri úprave firmy a jednorazovo opraviť existujúce riadky); C: obe naraz; 2) iniciály avatara (442) – A: '
                'pravidlo písmen ostane, mení sa len zdroj mena pri firme; B: zjednotiť všetkých šesť pravidiel v aplikácii (nález 443, '
                'mení vzhľad asi na 23 miestach); 3) zaradiť do K91 nález 444 (vyhľadávanie v správach podľa `username`); 4) voliteľné '
                'prídavky: zmazať nepoužívané komponenty z nálezu 239 a zaradiť nález 272 (meno v okne „Pridať recenziu“, potrebuje '
                'výnimku z limitu 500 riadkov); 5) typ účtu s iniciálami „TE“ pri mene „Martin“ a miesto, kde sa nenašla firma '
                '„Benjamin“ (Nástenka alebo stránka `/search`).',
         odporucanie='1) A (oprava čítania, bez zásahu do dát na produkcii); 2) A (vzhľad pre doteraz správne prípady sa nemení; nález 443 '
                    'je vzhľad a patrí do samostatného kola podľa R49); 3) áno (malá zmena nezávislá od ostatných); 4) nález 239 áno '
                    '(overenie ako pri 420 a 422, mazanie len so súhlasom majiteľa), nález 272 až v K92 (iný modul, vlastný ručný test a '
                    'výnimka z limitu 500 riadkov); nezaraďovať 443, 437, 438, 433 ani oslovenie v e-maile o obnove hesla; 5) predpoklad: '
                    'firemný účet a panel vyhľadávania v Nástenke, treba overiť.',
         kedy='mapovanie nálezov 440 až 444 a návrh dávky K91 (karta K91, časť 6), po zlúčení K90 (PR #374)',
         odpoved='Schvaľujem realizáciu K91 v rozsahu: nálezy 440 a 441 variant A (oprava čítania bez zásahu do existujúcich údajov); '
                'nález 442 variant A (oprava zdroja iniciál bez plošnej zmeny vzhľadu); nález 444 zaradiť; nález 239 odstrániť po '
                'dôkladnom overení nepoužívania; nález 272 odložiť na K92. Typ účtu „Martin“ s iniciálami „TE“ si majiteľ presne '
                'nepamätá, preto sa má overiť osobný aj firemný účet vrátane prepínania medzi typmi. Účet „Jozko“ premenovaný na '
                '„Benjamin“ hľadal majiteľ v hlavnom globálnom vyhľadávaní: pod novým názvom sa nenašiel ani po obnovení stránky, pod '
                'pôvodným áno. Agent má najprv dokončiť mapovanie hlavného vyhľadávania a iniciál avatara a overiť skutočnú príčinu '
                'pozorovaného správania. Ak doplnené mapovanie potvrdí, že schválený návrh bezpečne pokrýva všetky uvedené problémy, '
                'pokračuje rovno implementáciou bez ďalšieho schvaľovania; ak odhalí inú príčinu vyžadujúcu zásadnú zmenu návrhu, '
                'rozšírenie rozsahu, zásah do databázových údajov alebo výnimku z pravidiel projektu, zastaví sa a informuje majiteľa. '
                'Každá logická oprava je samostatný commit, treba dôkladné automatické a regresné testy, prípravu manuálnych testov a '
                'aktualizáciu dokumentácie; platia R122, R126 a ostatné pravidlá projektu. Po dokončení agent nahrá vetvu K91, PR '
                'otvorí majiteľ.',
         datum='17. 12. 2026'),
    dict(id='R134', tema='Trvalý postup kôl kontroly CodeRabbitu a Codexu po nahraní vetvy',
         otazka='Má agent po nahraní vetvy a otvorení PR (otvára ho majiteľ) sám prejsť celé kolá kontroly: prihlásiť sa na PR, '
                'komentármi `@coderabbitai review` a `@codex review` spustiť kontroly, každý nález overiť proti kódu a pravidlám, '
                'oprávnený (aj Minor) opraviť, nahrať na tú istú vetvu a po každom pushi kontroly spustiť znova, kým nehlásia nález, a '
                'potom len napísať majiteľovi, že môže zlúčiť a testovať? Možnosti: (A) sám opakovať kolá s hranicami z odporúčania, '
                '(B) ako doteraz po každom kole napísať majiteľovi a čakať na jeho pokyn.',
         odporucanie='A. Kolá sa opakujú sami, kým Codex aj CodeRabbit nemajú na poslednom commite nález a CI je zelená; potom agent napíše, '
                    'že PR je v poriadku. Hranice: (1) strop 5 kôl kontroly na PR (kolo je jeden beh CodeRabbitu a Codexu na jednom '
                    'commite, počítané od prvej kontroly PR); po 5. kole agent ďalšie kolo sám nespustí, napíše stav a nálezy s verdiktmi a '
                    'majiteľ rozhodne, či sa pokračuje. (2) Agent sa zastaví a napíše majiteľovi pri rozhodnutí, ktoré patrí jemu (vzhľad '
                    'R49, výnimka z 500 riadkov, nález zatvorený bez opravy, zmena schváleného správania aplikácie), pri E2E (oblasť '
                    'Codexu), pri nálezoch, ktoré podľa agenta nie sú platné (neopraví ich, takže kontrola by bez nálezu neskončila), a pri '
                    'červenej CI s nejasnou príčinou (testy sa nikdy nezmäkčujú ani nespúšťajú naslepo). (3) PR naďalej otvára a zlučuje, '
                    'odpovedá na komentáre a zatvára vlákna len majiteľ. (4) Spúšťacie komentáre sa na GitHube zobrazia pod menom majiteľa '
                    's pätičkou Claude Code (agent používa jeho prístup `gh`), iné komentáre agent nepíše. (5) Postup beží, kým beží '
                    'relácia agenta; po jej zániku stačí napísať „pozri ďalšie nálezy“.',
         kedy='Od 17. 12. 2026 pri každej vetve nahranej agentom, ktorej PR otvorí majiteľ.',
         odpoved='Majiteľ 17. 12. 2026: „Môže byť dobre dohodnuté“ (schválenie možnosti A ako trvalého pravidla, aj pre PR #375, s '
                'hranicami z odporúčania vrátane stropu 5 kôl). PR #375 mal pri schválení 4 kolá, takže po oprave štvrtého kola ide 5. '
                'a posledné automatické kolo.',
         datum='17. 12. 2026'),
    dict(id='R135', tema='Návrat k pôvodnému systému kontroly PR: kontroly spúšťa majiteľ (ruší R134)',
         otazka='Má sa po skúške postupu R134 na PR #375 postup ponechať (agent po otvorení PR sám spúšťa kontroly CodeRabbitu a Codexu '
                'a opakuje kolá), alebo sa vrátiť k pôvodnému systému (R81), v ktorom kontroly spúšťa majiteľ a agent po jeho pokyne '
                'nálezy overí, oprávnené opraví a v správe uvedie riadok „Ďalšia kontrola“? Možnosti: (A) vrátiť sa k R81 a R134 '
                'zrušiť, (B) R134 ponechať.',
         odporucanie='A. Dôvody zo skúšky na PR #375 (17. až 20. 12. 2026; karta K91, časti 11 a 12): 19 kôl a 42 pripomienok CodeRabbitu, '
                    'Codex nenašiel nič ani raz (19 z 19). Ku kódu a testom aplikácie sa týkali 3 pripomienky, všetky v 1. kole (po ňom sa '
                    'kód aplikácie nezmenil), 13 k textu kroku 39 manuálu, 25 k textu samotného postupu R134 a 1 nebola chyba. K textu '
                    'postupu sa týkala aspoň jedna pripomienka v každom kole od 5. do 19., takže kolá nekonvergovali. CodeRabbit dáva jednu '
                    'zahrnutú kontrolu za hodinu, takže ďalšie kolo je možné najskôr o hodinu po predchádzajúcej kontrole CodeRabbitu. '
                    'Od návratu platí R81: majiteľ spúšťa kontroly; agent '
                    'nespúšťa kontroly, nepíše spúšťacie komentáre a neplánuje pripomenutia na kontroly; po pokyne majiteľa („pozri '
                    'nálezy“) agent nálezy overí voči kódu a pravidlám, oprávnené (aj Minor) opraví, nahrá na tú istú vetvu bez force a v '
                    'správe uvedie riadok „Ďalšia kontrola: netreba / odporúčam / treba“ s dôvodom; PR otvára, zlučuje, odpovedá na '
                    'komentáre a zatvára vlákna len majiteľ.',
         kedy='Od 20. 12. 2026 pri každej vetve a každom PR; R134 sa od tohto dňa neuplatňuje.',
         odpoved='Majiteľ 20. 12. 2026: „Takto vrátime sa do pôvodného systému že kontroly budem púšťať sám ako sme to robili do '
                'teraz“ (voľba A). Odsek „Postup kôl od R134“ sa odstránil z `README.md` a `POSTUP.md`, ktoré sú znova rovnaké ako na '
                '`main` (commit `19ae6cc4`); starý text ostáva v histórii (`git show 8e30ae44:docs/zoznam-nalezov/README.md`, riadky '
                '135 až 194). Záznam R134 ostáva ako história. 19. kolo kontroly (commit `8e30ae44`) spustil majiteľ sám; jeho dve '
                'pripomienky (41 a 42) sa týkali odstráneného textu.',
         datum='20. 12. 2026'),
    dict(id='R136', tema='Nezávislá kontrola zložitých a rizikových technických návrhov pred implementáciou',
         otazka='Majiteľ navrhol 6 pravidiel nezávislej kontroly zložitých/rizikových návrhov pred implementáciou (kedy robiť kontrolu, '
                'čistý kontext kontrolóra, čo má kontrolór preveriť, oddelenie kontroly od implementácie s povinným overením '
                'pripomienok, primeraná hĺbka, zachovanie existujúceho postupu). Agent predložil kritické posúdenie (karta '
                'K92_zapis_K91.md, časť 5) s piatimi spresneniami: konkrétne kritérium cez existujúcu zložitosť/dopad z POSTUP.md '
                'namiesto vágneho \'zložité/rizikové\'; dôraz zadania na neoverené predpoklady a existenciu jednoduchšieho rovnako '
                'bezpečného riešenia; typ Plan (bez nástrojov na úpravu súborov) ako mechanizmus na vynútenie \'kontrolór nemení kód\'; '
                'kontrola raz na pevný návrh bez automatického opakovania (poučené z práve skončenej skúšky R134/R135, kde 18 z 19 '
                'posledných kôl kontroly PR #375 riešilo len text samotného postupu); umiestnenie do AGENTS.md (kritérium) a '
                '.cursor/rules/svaply.mdc (mechanika) bez nového súboru. Majiteľ mal tieto spresnenia schváliť, upraviť alebo '
                'odmietnuť.',
         odporucanie='Agent odporučil schválenie všetkých 6 pravidiel s uvedenými piatimi spresneniami a skúšobný režim (skúška na prvej '
                    'vhodnej rizikovej úlohe, potom vyhodnotenie prínosu, času a spotreby kreditov, rovnaký postup ako R134/R135) pred '
                    'trvalým zavedením.',
         kedy='Zapracovanie pravidla do AGENTS.md a svaply.mdc je súčasťou dávky K92; skutočná skúška kontroly prebehne až pri prvej '
              'úlohe, ktorá podľa kritéria nižšie skutočne kvalifikuje (v K92 nekvalifikuje žiadny nález).',
         odpoved='Majiteľ 20. 12. 2026: schvaľuje všetkých šesť pravidiel vrátane spresnení agenta, s touto úpravou kritéria \'kedy áno\': '
                'zložitosť L, vysoký dopad, rizikový zásah do bezpečnosti alebo dát, alebo významná technická dilema; samotná '
                'existencia možností A/B na výber nie je sama osebe dostatočným dôvodom na kontrolu. Použiť čistý subagent typu Plan '
                'bez histórie pôvodnej diskusie, s relevantným kódom, pravidlami a schválenými rozhodnutiami; dôraz na neoverené '
                'predpoklady a hľadanie jednoduchšieho, rovnako bezpečného riešenia; kontrolór nesmie meniť kód, hlavný agent musí jeho '
                'pripomienky overiť; jedna kontrola pevného návrhu, druhý kontrolór len pri odôvodnenej potrebe, žiadne automatické '
                'opakovanie do čistého výsledku; zachovať existujúce kompetencie Claude a Codexu, schvaľovanie majiteľom a všetky '
                'ostatné pravidlá projektu. Schvaľuje umiestnenie do AGENTS.md a .cursor/rules/svaply.mdc bez nového súboru. Pravidlo '
                'sa zapracuje v skúšobnom režime; v K92 sa nevykonáva nasilu, keďže podľa posúdenia agenta žiadny z jej nálezov nespĺňa '
                'kritériá; vyskúša sa pri prvej vhodnej rizikovej úlohe a následne sa vyhodnotí prínos, čas a spotreba kreditov.',
         datum='20. 12. 2026'),
    dict(id='R137', tema='Schválený rozsah dávky K92',
         otazka='Agent predložil návrh rozsahu K92 (karta K92_zapis_K91.md, časť 6): jadro nálezy 272, 447 a 449, čisté mazania 445 a '
                '446, voliteľne 448 možnosť A (oslovenie v e-maile o obnove hesla), nálezy 443, 391 a 434 mimo rozsahu. Tri otázky: (1) '
                'nález 272 a výnimka z pravidla 500 riadkov pri RequestsDesktop.tsx (646 r.) a RequestsMobile.tsx (706 r.) – možnosť A '
                '(jednoriadková výnimka v oboch súboroch, ako R24), B (najprv deliť súbor/y) alebo C (272 počká ďalej); (2) zahrnúť 448 '
                'možnosť A (oslovenie v e-maile podľa aktuálneho názvu firmy namiesto zastaraného first_name); (3) potvrdenie celého '
                'navrhovaného rozsahu.',
         odporucanie='Agent odporučil možnosť A pri 272, zahrnutie 448-A a potvrdenie rozsahu 272 + 447 + 449 + 445 + 446 (+ 448-A); nálezy '
                    '443 (potrebuje R49 najprv), 391 (už vo fronte, iná oblasť) a 434 (nesúvisiace, nejasné) nechať mimo K92.',
         kedy='Od implementácie dávky K92.',
         odpoved='Majiteľ 20. 12. 2026: schvaľuje všetkých šesť nálezov (272, 447, 449, 445, 446, 448-A) do rozsahu K92. Pri 272 '
                'schvaľuje možnosť A – jednorazovú, úzko vymedzenú jednoriadkovú opravu v oboch súboroch RequestsDesktop.tsx a '
                'RequestsMobile.tsx nad limitom 500 riadkov, bez zvyšovania počtu riadkov a bez nesúvisiacich zmien. Pri 445 a 446 '
                'vyžaduje dôkladné overenie nepoužívania pred zmazaním. Pri 448-A vyžaduje zachovanie bezpečnostnej logiky obnovy hesla '
                'a správneho oslovenia osobných účtov. Nálezy 443, 391 a 434 ostávajú mimo rozsahu K92 podľa návrhu agenta. '
                'Implementácia nasleduje priamo po zapracovaní R136, bez ďalšieho schvaľovania, pokiaľ mapovanie neodhalí neočakávané '
                'riziko, zásadnú zmenu návrhu, potrebu ďalšej výnimky alebo rozšírenia rozsahu.',
         datum='20. 12. 2026'),
]
