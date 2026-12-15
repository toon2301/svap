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
]
