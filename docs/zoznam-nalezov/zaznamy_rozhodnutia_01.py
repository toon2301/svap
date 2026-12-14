# -*- coding: utf-8 -*-
"""Rozhodnutia R85… zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R85', tema='Preklady do šiestich jazykov: maďarský pojem Žiadostí, výnimky z pravidla 500 riadkov, nemecký katalóg a text zo '
              'servera (176, 175, APP-03, 382)',
         otazka='Mapovanie K63 (`karty/K63_vysledok.md`, skupina B) potrebuje štyri rozhodnutia, kým sa začne kód. (i) Maďarský pojem '
                'pre sekciu Žiadosti: jeden výraz „Kérések“ (používa ho už nadpis stránky `requests.title`, v ľavom menu je '
                '„Kérelmek“); zjednotiť všetkých 7 hodnôt, alebo len ľavé menu a nastavenia upozornení a štyri hlášky o žiadostiach o '
                'správu v Správach (`messages.*`) nechať s odlišným slovom (mohlo byť zámerné)? V maďarčine „Kérés“ navyše znamená aj '
                'Dopyt (`create.request`) a Požiadať (`requests.request`). (ii) Výnimky z pravidla 500 riadkov (alebo najprv delenie '
                'súboru): `app/search/page.tsx` (648 r., asi 15 riadkov: štítky kariet, nadpisy, tlačidlá „Zobraziť viac“, „Žiadne '
                'ponuky.“, náhradné meno; APP-03), `RequestsDesktop.tsx` (646 r.) a `RequestsMobile.tsx` (706 r.) (po asi 14 riadkoch: '
                'zloženie chyby recenzie nahradiť existujúcim `getFieldErrorMessage`; 175) a `OfferReviewsView.tsx` (683 r., 3 až 5 '
                'riadkov; nález 382); bez výnimky ostanú tieto miesta slovenské. (iii) Nemecký katalóg `skillsCatalog`: vo vzorke je 30 '
                'zo 40 hodnôt slovenský text (odhad asi 230 zo 305 názvov): preložiť pred štartom (po úplnom roztriedení všetkých 305 '
                'hodnôt), alebo až po štarte? (iv) Text zo servera pri 175: backend posiela chyby recenzií vždy po slovensky bez ohľadu '
                'na jazyk rozhrania (sonda, 18 odpovedí); ponechať ho (oprava 175 odstráni len anglickú hlášku knižnice), alebo zaviesť '
                'kódy chýb a ich preklady (samostatná práca na backende)?',
         odporucanie='(i) Jeden výraz „Kérések“ pre ľavé menu, záložku a nastavenia; štyri hlášky v Správach nech posúdi rodený hovorca '
                    '(žiadosť o správu môže mať vlastné slovo). (ii) Schváliť výnimky na uvedené malé zásahy: každá s novým súborom testov '
                    'a počtom riadkov v commite; delenie štyroch veľkých súborov je podstatne väčšia práca (TECH) a zmeny sú malé. (iii) '
                    'Nemecký katalóg preložiť pred štartom, ak je nemčina jazykom štartu (R2: všetkých šesť jazykov), a to až po krokoch 2 '
                    'až 6 plánu; je to najväčšia časť (M až L). (iv) Ponechať slovenský text servera pri 175 a kódy chýb založiť ako '
                    'samostatný nález po štarte.',
         kedy='Od prác na nálezoch 176, 175, APP-03 a 382 (kroky 4, 5 a 7 plánu v `karty/K63_vysledok.md`, skupina B (f)); kontrola '
              'kvality (krok 2) a preklady okrem maďarského pojmu (krok 6) odpoveď nepotrebujú.',
         odpoved='Majiteľ 29. 11. 2026: (i) maďarský názov sekcie Žiadosti zjednotiť na „Kérések“; štyri hlášky o žiadostiach o správu v '
                'Správach (`messages.*`) ponechať na jazykovú kontrolu. (ii) Schvaľuje výnimky z pravidla 500 riadkov pre všetkých šesť '
                'súborov (`app/search/page.tsx`, `RequestsDesktop.tsx`, `RequestsMobile.tsx`, `OfferReviewsView.tsx`, '
                '`OfferReviewsMobile.tsx` a `ProfileModule.tsx`) výhradne v rámci nálezu 176, s testami a s evidenciou počtu riadkov. '
                '(iii) Dokončiť všetkých 245 prekladov katalógu pred spustením aplikácie, overiť ich správnosť, nemeniť uložené '
                'identifikátory a preveriť aj 100 pevných slovenských textov mimo JSX. (iv) Pre chybové hlášky zo servera založiť '
                'samostatný nález s prioritou PRED spustením; riešením budú chybové kódy prekladané vo frontende.',
         datum='29. 11. 2026'),
    dict(id='R86', tema='Zoznam lajkujúcich mimo Nástenky, etapa A: mobilný profil, cudzí profil, preklik na profil mimo dashboardu a text pri '
              'skrytých lajkujúcich (262)',
         otazka='Mapovanie K63 (`karty/K63_vysledok.md`, skupina A) potrebuje štyri rozhodnutia pred kódom etapy A. Vzhľad je schválený '
                '(R51 a R56) a nemení sa (R49). (i) Mobilný profil: `ProfileMobileView.tsx` má 768 riadkov a riadok s čiarami '
                '(r.403-428) sa má pri nule lajkov skryť celý; bublinka v mobilnom profile preto potrebuje výnimku z pravidla 500 '
                'riadkov (asi 26 riadkov, blok nahradí nový komponent), alebo najprv rozdelenie súboru, alebo etapu A bez mobilného '
                'profilu. (ii) Cudzí profil: R51 hovorí o bubline len pri vlastnom profile (tlačidlo lajku na cudzom profile ostáva '
                'bezo zmeny), hoci backend dovolí prihlásenému pozrieť zoznam lajkov aj cudzieho profilu; má to tak ostať? (iii) '
                'Preklik na profil mimo dashboardu: dialóg dnes otvára profil okennou udalosťou `goToUserProfile`, ktorú počúva len '
                'dashboard, takže na stránke výsledkov (`/search`) by klik na človeka v zozname z karty ponuky nič neurobil; otvoriť '
                'profil vo výsledkoch (`openUserProfileFromSearch`), alebo bublinku mimo dashboardu nepridať (nález 256 sa tým '
                'nerieši)? (iv) Text R56: odpoveď zoznamu nenesie počet, takže „všetci lajkujúci sú skrytí“ sa pozná len z počtu lajkov '
                'na karte (`expectedCount`), ktorý môže byť o chvíľu zastaraný; stačí táto heuristika?',
         odporucanie='(i) Výnimka na asi 26 riadkov (menší zásah než delenie, zmenu chráni test); ak ju majiteľ nechce, etapa A najprv bez '
                    'mobilného profilu. (ii) Ponechať bez bubliny na cudzom profile, ako hovorí R51. (iii) Otvoriť profil vo výsledkoch '
                    '(`openUserProfileFromSearch`, ako pri `SearchUsersResults.tsx`). (iv) Heuristika stačí: pri zastaranom počte sa '
                    'namiesto textu R56 ukáže „Zatiaľ nikto.“ alebo naopak, nič iné sa nestane.',
         kedy='Od kroku A1 etapy A (`karty/K63_vysledok.md`, skupina A (f)): (iii) a (iv) určujú dialóg a `onOpenProfile` (A1, A2), '
              '(i) a (ii) profil (A4).',
         odpoved='Majiteľ 14. 12. 2026 (zápis R118): „R86 (iii): súhlasím s otvorením profilu vo výsledkoch vyhľadávania. R86 (iv): '
                'súhlasím s navrhovanou heuristikou. R86 (i) a (ii): rozhodneme až pri A4.“ Teda: (iii) preklik na profil mimo '
                'dashboardu otvorí profil vo výsledkoch (`openUserProfileFromSearch`, ako pri `SearchUsersResults.tsx`); (iv) text R56 '
                'pri skrytých lajkujúcich sa pozná z počtu lajkov na karte (`expectedCount`), pri zastaranom počte sa namiesto textu '
                'ukáže „Zatiaľ nikto.“ alebo naopak, nič iné sa nestane; (i) mobilný profil a (ii) cudzí profil ostávajú nezodpovedané: '
                'ich pôvodný text a odporúčanie sú v otvorenom rozhodnutí R119 (krok A4).',
         datum='14. 12. 2026'),
    dict(id='R87', tema='Názvy podkategórií: české tvary v slovenskom zdroji (383) a surové zobrazenie v Žiadostiach, vo výsledkoch a na '
              'obrazovke opisu (384)',
         otazka='Mapovanie nálezu 383 (kolo 2 skúšky, vetva K66) ukázalo, že názov podkategórie nie je len štítok, ale uložený '
                'identifikátor: ukladá sa ako text v `OfferedSkill`, `OfferWatch` a `DashboardSkillSearchProjection`, Sledovania a '
                'odporúčania párujú karty presnou zhodou textu a frontend overuje výber Sledovania voči konštantám. (i) Nález 383 (tri '
                'české tvary „Daně a daňové poradenstvo“, „Věrnostné programy“ a „… skříně …“): A, len zobrazenie: opraviť tri hodnoty '
                'v `sk.json` (kľúč sa nemení, lebo `slugifyLabel` dá pre starý aj opravený pravopis ten istý kľúč), identifikátory v '
                'konštantách a v databáze ostanú; B, premenovať identifikátory: konštanty, `sk.json` a dátová migrácia v troch '
                'tabuľkách (riziko: presná zhoda, unikátne obmedzenia, staré klienty); C, ponechať. (ii) Nález 384 (názov podkategórie '
                'sa v Žiadostiach, vo výsledkoch vyhľadávania a na mobilnej obrazovke opisu ukazuje surový uložený text bez prekladu): '
                'súbory `RequestSummaryCard.tsx` (683 r.) a `RequestDetailModal.tsx` (587 r.) sú nad limitom 500 riadkov; schváliť '
                'výnimku na asi 3 riadky v každom (pomocník ide do nového súboru), alebo ich najprv rozdeliť, alebo opraviť len '
                'ostatných šesť súborov (pod limitom) a Žiadosti nechať na neskôr?',
         odporucanie='(i) A: opraviť len zobrazenie v `sk.json` (S, bez rizika pre dáta) a identifikátory ponechať s vysvetľujúcim '
                    'komentárom v konštantách; B len ak má mať aj uložený názov slovenský pravopis (riziko je väčšie než prínos troch '
                    'názvov); ak chcete B, najprv treba spočítať zasiahnuté riadky v produkcii (dopyt len na čítanie je v poznámke nálezu '
                    '383). (ii) Schváliť výnimky na asi 3 riadky v oboch súboroch (nový pomocník a test v nových súboroch, počet riadkov sa '
                    'zapíše do commitu); delenie dvoch veľkých súborov je podstatne väčšia práca (TECH) a zmena je malá.',
         kedy='(i) Od práce na nálezoch 383 a 176 (krok 2 plánu: kontrola kvality prekladov by hlásila české písmená v `sk.json`); '
              '(ii) od práce na nálezoch 384 (šesť súborov pod limitom sa dá robiť hneď).',
         odpoved='Majiteľ 28. 11. 2026: (i) pri nálezoch 383 schvaľuje možnosť A (len zobrazenie: tri hodnoty v `sk.json`; '
                'identifikátory v konštantách a v databáze ostanú); (ii) pri nálezoch 384 povoľuje výnimku z pravidla 500 riadkov pre '
                'oba súbory Žiadostí (`RequestSummaryCard.tsx` a `RequestDetailModal.tsx`; asi 3 riadky v každom, pomocník a test v '
                'nových súboroch). Majiteľ zároveň určil, že nálezy 383, 384 a 176 rieši agent vo vetve K66 samostatnými commitmi; pri '
                '176 najprv dokončiť mapovanie a otázky k R85 položiť konkrétne; PR zatiaľ neotvárať.',
         datum='28. 11. 2026'),
    dict(id='R88', tema='Preklady: výnimka z pravidla 500 riadkov pre štyri súbory so siedmimi pevnými slovenskými textami (176)',
         otazka='Po prácach vo vetve K66 ostáva v aplikácii 7 pevných slovenských textov v štyroch súboroch nad 500 riadkov, na ktoré '
                'sa výnimka R85 (ii) nevzťahuje: `ProfileOffersSection.tsx` (1 108 r.; „Karta nie je dostupná“, „Táto karta už nie je '
                'dostupná.“ a popis tlačidla „Zatvoriť“), `ProfileOffersMobileSection.tsx` (945 r.; tie isté dva texty), '
                '`ProfileMobileView.tsx` (768 r.; „IČO:“ na mobilnom profile) a `SkillsModuleRouter.tsx` (580 r.; popis „Vyber, čo '
                'hľadáš, aby ostatní hneď vedeli, s čím ti môžu pomôcť.“). Schváliť výnimku aj pre tieto štyri súbory, výhradne v rámci '
                'nálezu 176 (zmena v každom je jeden až tri riadky; každá s testom a s počtom riadkov pred a po v commite), alebo ich '
                'nechať po slovensky do delenia súborov (TECH)?',
         odporucanie='Schváliť. Ide o 7 riadkov; texty vidí používateľ v iných jazykoch (hláška pri nedostupnej karte ponuky, IČO v profile '
                    'na mobile), delenie štyroch veľkých súborov je podstatne väčšia práca (TECH) a výnimka by platila len pre nález 176.',
         kedy='Pred dokončením nálezu 176 (zvyšok kroku 4 plánu); ostatné práce na 176 odpoveď nepotrebujú.',
         odpoved='Majiteľ 30. 11. 2026: schvaľuje výnimku z pravidla 500 riadkov pre všetky štyri uvedené súbory '
                '(`ProfileOffersSection.tsx`, `ProfileOffersMobileSection.tsx`, `ProfileMobileView.tsx` a `SkillsModuleRouter.tsx`), '
                'výhradne v rámci nálezu 176. Platí navrhnuté testovanie (každá zmena s testom) a evidencia počtu riadkov pred a po v '
                'commite.',
         datum='30. 11. 2026'),
    dict(id='R89', tema='Preklady: päť hodnôt v češtine a poľštine s iným významom než slovenský originál (176)',
         otazka='Päť kľúčov má v češtine aj poľštine iný alebo dlhší význam než slovenský originál (češtinu priniesli návrhy K63, '
                'poľský text je pôvodný, K66 doplnilo len diakritiku): `requests.chatProfileRedirectHint` (sk „Klikni na kartu a otvorí '
                'sa profil s označenou ponukou.“; cs aj pl: po výbere ťa presmerujeme na profil, kde žiadosť dokončíš), '
                '`skills.savingOfferLong` (sk „Ukladám ponuku…“; cs aj pl: uloženie ponuky môže chvíľu trvať, prosím čakaj), '
                '`skills.uploadingPhotosLong` (sk „Nahrávam fotky, môže to trvať pár sekúnd…“; cs aj pl: nahrávanie fotiek môže chvíľu '
                'trvať, prosím čakaj), `skills.deletingPhotosLong` (sk „Odstraňujem fotky…“; cs aj pl: mazanie fotiek môže chvíľu '
                'trvať, prosím čakaj) a `profile.nameSaveFailed` (sk „Meno sa nepodarilo uložiť. Skontrolujte zadané údaje.“; cs aj pl '
                'bez výzvy skontrolovať údaje). Ponechať dnešné texty (skontroluje ich rodený hovorca), alebo zosúladiť význam so '
                'slovenčinou?',
         odporucanie='Tri dlhšie texty o priebehu (`skills.savingOfferLong`, `skills.uploadingPhotosLong`, `skills.deletingPhotosLong`) '
                    'ponechať: význam je rovnaký a text je prirodzený. Dva zosúladiť so slovenčinou v češtine aj poľštine: '
                    '`requests.chatProfileRedirectHint` (iný popis kroku) a `profile.nameSaveFailed` (chýba výzva skontrolovať údaje). '
                    'Zmena je len v texte súborov prekladov a robí sa po kontrole rodeným hovorcom. AKTUALIZÁCIA 29. 11. 2026: v kole 2 '
                    'kontroly vetvy K66-B (PR #349, zlúčený) agent zosúladil so slovenčinou v češtine, poľštine aj maďarčine osem '
                    'hlášok: všetkých päť z tejto otázky (aj tri dlhšie texty o priebehu, ktoré toto odporúčanie ponechávalo) a navyše '
                    '`requests.toastRequestCancelled`, `requests.loadOffersFailed` a `skills.uploadingPhotosMayTake`; popisky na '
                    'tlačidle sú tak krátke ako v slovenčine, angličtine a nemčine. Otázka je tým prekonaná: stačí potvrdenie majiteľa '
                    'alebo pokyn vrátiť niektorý text.',
         kedy='Pri kontrole prekladov rodenými hovorcami; kód odpoveď nepotrebuje.',
         odpoved='Majiteľ 30. 11. 2026: schvaľuje aktuálne zosúladené preklady všetkých ôsmich hlášok (päť z tejto otázky a '
                '`requests.toastRequestCancelled`, `requests.loadOffersFailed` a `skills.uploadingPhotosMayTake`; PR #349). Platí stav '
                'v `messages/*.json`.',
         datum='30. 11. 2026'),
    dict(id='R90', tema='Hľadanie podľa preloženého názvu kategórie a podkategórie (386): či sa má hľadať v jazyku rozhrania a ktorým spôsobom',
         otazka='Ručný test K66 (30. 11. 2026): pri jazyku rozhrania angličtina hľadanie `loy` nenájde ponuku „Loyalty programs“, kým '
                '`ver` ju nájde a ukáže po anglicky (krajina CZ, odpoveď servera 200). Server porovnáva zadaný text s uloženým '
                'slovenským názvom kategórie a podkategórie; preklady katalógu sú len vo frontende (`messages/*.json`). Treba '
                'rozhodnúť: (1) Má hľadanie rozumieť aj názvom kategórií a podkategórií v jazyku rozhrania (slovenské názvy fungujú '
                'ďalej)? (2) Ak áno, ktorým spôsobom: A) frontend pred odoslaním doplní k výrazu slovenské názvy katalógu, ktorých '
                'preklad v jazyku rozhrania výraz obsahuje (server sa nemení; rieši len katalóg, nie texty ponúk); B) server dostane '
                'preklady katalógu v šiestich jazykoch a jazyk dopytu (druhá kópia prekladov, ktorú treba držať v zhode s frontendom); '
                'C) názvy vo všetkých šiestich jazykoch sa uložia do vyhľadávacej tabuľky pri každej ponuke (migrácia a prepočet '
                'všetkých kariet). (3) Ide to pred spustením (PRED), alebo až po ňom (PO)?',
         odporucanie='(1) Áno: používateľ hľadá to, čo vidí na obrazovke. (2) A: najmenšia zmena (jeden pomocník nad existujúcim katalógom, '
                    'bez migrácie a bez nového parametra v serveri), pokrýva kategórie aj podkategórie; B alebo C sa oplatia, až keď sa má '
                    'hľadať aj v ďalších prekladaných poliach ponuky. (3) PRED: ide o základnú vec jazykov štartu, zložitosť M. Do '
                    'rozhodnutia sa kód nemení; po odpovedi by som spravil mapovanie (ako sa správa výraz s viac slovami: server ich berie '
                    'ako alternatívy, `backend/accounts/views/dashboard_views/search.py:211-228` v stave `main` `644d79ac`) a potom '
                    'opravu. '
                    'AKTUALIZÁCIA 30. 11. 2026 (K67, po schválení A a po preverení viacerých slov; oprava tretej pripomienky CodeRabbitu '
                    'na PR #351): čisté pripojenie slovenských názvov k hľadanému textu `q` by prinieslo nerelevantné výsledky, lebo server '
                    '`q` rozdelí na slová a každé slovo hľadá ako alternatívu aj v popisoch ponúk a medzi používateľmi (test '
                    '`backend/accounts/test/test_search_catalog_names.py` to ukazuje na slovách „programy“ a „a“ z názvu „Věrnostné programy“). '
                    'Preto K67 posiela názvy katalógu v samostatnom voliteľnom parametri `catalog_names` (JSON pole, najviac 60 názvov), '
                    'ktorý server porovná presne a len s poľami `category` a `subcategory` (zhoda s názvom má vyššiu relevanciu ako zhoda v '
                    'štruktúre); text `q` sa nemení. Je to najmenšia odchýlka od A: jeden voliteľný parameter v jednom endpointe, bez '
                    'migrácie a bez prekladov na serveri. Frontend nájde názvy takto: každé zadané slovo musí byť začiatkom slova v '
                    'preloženom názve (v ľubovoľnom poradí, bez ohľadu na diakritiku a veľkosť písmen), dokopy aspoň 3 písmená, pri viac ako '
                    '60 zhodách sa nepridá nič; slovenské rozhranie sa nemení. Posiela sa uložený tvar názvu (R87: napr. uložené '
                    '„Věrnostné programy“, zobrazené „Vernostné programy“). Stránka výsledkov `/search` parameter zatiaľ nepoužíva '
                    '(otázka R92, nález 388).',
         kedy='Pred opravou nálezu 386 (K67: kód sa nemení, kým majiteľ neodpovie).',
         odpoved='Majiteľ 30. 11. 2026: schvaľuje možnosť A, realizácia PRED spustením. Vyhľadávanie musí podporovať preložené názvy '
                'kategórií aj podkategórií a zachovať vyhľadávanie podľa slovenských názvov. Pokyn: preveriť aj správanie pri viacerých '
                'slovách a riziko nerelevantných výsledkov.',
         datum='30. 11. 2026'),
    dict(id='R91', tema='Predpona vlastnej správy v zozname konverzácií (387): šesť prekladov a výnimky pre češtinu a poľštinu v kontrole '
              'kvality prekladov',
         otazka='Nález 387: predpona „Ty:“ pred náhľadom vlastnej správy je kľúč `messages.ownMessagePrefix` (sk „Ty:“, cs „Ty:“, pl '
                '„Ty:“, en „You:“, de „Du:“, hu „Te:“). České a poľské „Ty:“ je rovnaké slovo ako slovenské, preto je kľúč v zozname '
                'výnimiek kontroly kvality prekladov (`scripts/translation-quality/allowlist.json`), ktorý sa podľa pravidiel dopĺňa až '
                'po kontrole rodeným hovorcom alebo majiteľom. Schváliť všetkých šesť prekladov a obe výnimky?',
         odporucanie='Schváliť: ide o rovnaké slovo (neformálne „ty“) a zodpovedá tónu ostatných textov (ostatné texty v Správach oslovujú '
                    'neformálne), „You:“, „Du:“ a „Te:“ sú bežné znenia.',
         kedy='Pri zlúčení PR vetvy K67 (nález 387).',
         odpoved='Majiteľ 30. 11. 2026: schvaľuje všetkých šesť prekladov vrátane výnimiek pre češtinu a poľštinu.',
         datum='30. 11. 2026'),
    dict(id='R92', tema='Hľadanie podľa preloženého názvu aj na stránke výsledkov `/search` (388): výnimka z pravidla 500 riadkov pre '
              '`app/search/page.tsx`',
         otazka='Po oprave 386 (K67) nájde hľadanie v paneli podľa preloženého názvu kategórie a podkategórie (`loy` nájde „Loyalty '
                'programs“), no tlačidlo „Zobraziť všetko“ otvorí stránku `/search?q=loy`, ktorá volá iné servery (`/auth/search/` a '
                '`/auth/search/global/`) a hľadá ďalej len podľa uloženého názvu, takže po kliknutí výsledky zmiznú. Súbor '
                '`frontend/src/app/search/page.tsx` má 649 riadkov, preto sa bez výnimky nemení. Možnosti: A) výnimka z pravidla 500 '
                'riadkov pre `page.tsx` výhradne v rámci nálezu 388 (zmena asi 3 až 4 riadky: pomocník `findCatalogSearchNames` je '
                'hotový, pridá sa parameter `catalog_names` k dvom volaniam servera) a rovnaký voliteľný parameter v oboch serveroch '
                '(`search.py` a `search_global.py`, každý asi 10 riadkov, rovnaká kontrola parametra a presné porovnanie len s poľami '
                '`category` a `subcategory`); B) najprv rozdeliť `page.tsx` (TECH) a až potom ho upraviť; C) stránku `/search` nechať '
                'bez tejto podpory.',
         odporucanie='A: zmena je malá a ide s rovnakými testami ako pri 386; bez nej sa hľadanie v paneli a na stránke výsledkov správa '
                    'rozdielne. Delenie súboru (B) je podstatne väčšia práca a zmena v ňom by bola rovnaká.',
         kedy='Pred opravou nálezu 388 (kód sa nemení, kým majiteľ neodpovie).',
         odpoved='Majiteľ 30. 11. 2026: schvaľuje odporúčanie A (výnimka z pravidla 500 riadkov pre `app/search/page.tsx` výhradne v '
                'rámci nálezu 388 a voliteľný parameter `catalog_names` v oboch serveroch) a pokyn opraviť nález 388 ešte v tej istej '
                'vetve K67 spolu s nálezmi z kontroly Rabbitom.',
         datum='30. 11. 2026'),
    dict(id='R93', tema='Rozhodnutia majiteľa sa robia pri nálezoch, ktoré sa práve riešia, nie do zásoby (pracovné pravidlo)',
         otazka='Majiteľ 30. 11. 2026 navrhol: rozhodnutia chce robiť pri probléme, ktorý sa práve rieši. Dnes sa otázky hromadia v '
                'zozname bez súvislosti s tým, čo sa robí (neodpovedané R1, R3 až R7, R10 až R12 a R86). Má sa pracovať tak, že agent '
                'začne mapovať alebo riešiť nález a keď treba rozhodnutie majiteľa, opýta sa pred opravou toho konkrétneho nálezu?',
         odporucanie='Áno. Agent mapuje alebo rieši nález podľa fronty a keď zistí, že treba rozhodnutie, spýta sa hneď pred opravou toho '
                    'nálezu (v čom je problém, 2 až 3 možnosti, odporúčanie, súvisiace nálezy). Po odpovedi ju zapíše do zoznamu a nález '
                    'opraví v tej istej vetve. Otázky do zásoby sa už nepridávajú; staré neodpovedané rozhodnutia ostávajú v zozname a '
                    'agent sa na ne opýta, keď príde rad na ich nález. Rozhodnutie pre viac nálezov sa robí pri prvom takom nálezu a platí '
                    'pre ostatné. Vzhľad (R49) a výnimky z pravidla 500 riadkov sa pýtajú vždy. Ak majiteľ neodpovie hneď, agent vezme '
                    'ďalší nález, ktorý rozhodnutie nepotrebuje.',
         kedy='Platí od 30. 11. 2026 (vetva K67): `AGENTS.md` a `docs/zoznam-nalezov/POSTUP.md` (časť 9).',
         odpoved='Majiteľ 30. 11. 2026: súhlasí a dopĺňa tri pravidlá. (1) Samostatnosť: agent sa nemusí pýtať na bežné technické '
                'rozhodnutia, ktoré nemenia schválené správanie aplikácie. (2) Blokovanie: ak agent preskočí nález čakajúci na '
                'rozhodnutie, nesmie začať riešiť nález, ktorý je od neho závislý. (3) Evidencia: staré neodpovedané rozhodnutia sa '
                'nesmú vymazať bez zachovania ich obsahu a prepojenia na príslušné nálezy.',
         datum='30. 11. 2026'),
    dict(id='R94', tema='Vzhľad označených používateľov (359, 372, skupina 8 v 261): schválený s podmienkou, kód píše agent (R76 c)',
         otazka='Agent poslal 30. 11. 2026 návrh vzhľadu označených používateľov (päť obrázkov vykreslených zo skutočných komponentov v '
                'kópii mimo repozitára: počítač, mobil, farba mena, okno na počítači, „Viac“ a desať označených). Návrh: (1) obyčajný '
                'text `@Meno` bez bubliny, 14 px polotučné; (2) vlastný riadok pod textom príspevku (pod „Viac“) a nad fotkou, pri '
                'zdieľanej ponuke, portfóliu a príspevku pod textom zdieľajúceho a nad náhľadom, na počítači aj na mobile; (3) viac '
                'označených sa zalomí; (4) vlastné označenie má „x“ (viditeľné 20 px, dotykový cieľ 44 px) s rovnakým potvrdením ako '
                'dnes; (5) meno je klikateľné a otvorí profil; (6) rovnaký riadok v detaile príspevku na mobile a vo fotoprehliadači; '
                '(7) v okne na počítači oprava 368 vyplynie z presunu. Otázky: farba mena (A fialová akcentová, B farba textu '
                'príspevku, C tlmená sivá), označení a „Viac“ (A vždy viditeľní, B skrytí spolu s textom pod „Viac“) a kto píše kód '
                '(R76 c).',
         odporucanie='Farba A (fialová, kontrast 7,0 : 1 vo svetlom a 9,0 : 1 v tmavom režime), označení A (vždy viditeľní) a kód píše '
                    'agent: ide o rovnaké súbory ako pri 368, kde výnimka R74 už platí.',
         kedy='Rozhodnuté 30. 11. 2026.',
         odpoved='Majiteľ 30. 11. 2026: súhlasí s odporúčaním agenta (farba A, označení vždy viditeľní, kód píše agent) s jednou '
                'podmienkou: pri označených sa ukážu najviac 3 mená; ak je ich 4 a viac, za tretím sa ukáže „Viac“ a po ťuknutí sa '
                'zobrazia všetci. Agent doplnil a majiteľ schválil dva detaily: „Viac“ aj „Menej“ ostávajú existujúce slová appky (nové '
                'preklady netreba) a ak je medzi označenými aj prihlásený, jeho meno sa ukáže vždy medzi tromi (na prvom mieste), aby '
                'mal „x“ na dosah. Platí všade, kde sa označení ukazujú: karta, okno na počítači, detail príspevku a prehliadač fotky '
                'na mobile. Kód píše agent (R76 c). Nález 385 sa v tomto kole (K68) nerobí.',
         datum='30. 11. 2026'),
    dict(id='R95', tema='Hľadanie viacerých slov v dashboarde (389): všetky slová musia vyhovieť, aj pri hľadaní používateľov',
         otazka='Dashboardové hľadanie (`/auth/dashboard/search/`) rozdelí výraz na slová a každé hľadá osobitne ako alternatívu ALEBO, '
                'preto `loyalty prog` ukáže okrem „Loyalty programs“ aj nesúvisiacu ponuku „Embedded systems programming“ (slovo „prog“ '
                'je aj v jej názve); poradie slov nehrá rolu. Verejné hľadanie (`/auth/search/`) berie celý výraz ako jednu frázu. '
                'Možnosti: (a) všetky slová musia vyhovieť (A medzi slovami, ALEBO medzi poľami a synonymami jedného slova); (b) '
                'ponechať ALEBO a nesúvisiace ponuky len zoradiť nižšie; (c) nechať a zosúladiť len opis (nález by sa zatvoril bez '
                'opravy). Podotázka: má (a) platiť aj pri hľadaní používateľov (dnes „Ján Novák“ nájde každého Jána aj každého Nováka, '
                'lebo stačí jedno slovo z mena, priezviska, prezývky, mesta alebo okresu)?',
         odporucanie='Možnosť (a) pre ponuky aj používateľov: K67 (386, 388) už pre názvy katalógu vyžaduje všetky slová, spresnenie výrazu '
                    'výsledky zúži a poradie slov nehrá rolu. Verejné hľadanie ostáva ako je (už berie celý výraz). Mení sa len backend, '
                    'bez zásahu do frontendu; po oprave ručný test.',
         kedy='Nález 389 (súvisí 386 a 388); rozhodnuté 1. 12. 2026 (vetva K69).',
         odpoved='Majiteľ 1. 12. 2026: schvaľuje možnosť A (všetky slová musia vyhovieť) aj pre vyhľadávanie používateľov.',
         datum='1. 12. 2026'),
    dict(id='R96', tema='Chybové kódy zo servera (385), 1. oblasť (recenzie a žiadosti): podoba odpovede, preklad vo frontende a štyri hlášky s '
              'internými názvami',
         otazka='Agent zmapoval prvú oblasť nálezu 385 (karta `karty/K69_chybove_kody_oblast1.md`): šesť súborov backendu, 72 výskytov, '
                '47 rôznych textov, teda 47 kódov (mimo oblasti je `Review.clean()`, ktorá sa z API nevolá, a úspešná správa „Recenzia '
                'bola nahlásená.“). Návrh: (1) text `error` ostáva a pribudne `error_code` (napr. `review_not_found`); pri chybách polí '
                '`error_codes` (pole a zoznam kódov); pole `code` sa nepoužije, lebo ho spracovateľ výnimiek už používa pre triedu HTTP '
                'chyby; (2) preklad na jednom mieste v `frontend/src/lib/apiError.ts`, kľúče `apiErrors.<kód>` v šiestich katalógoch; '
                'slovenčina ukazuje text zo servera a pri chýbajúcom kóde alebo preklade sa ukáže text zo servera; (3) preklady do cs, '
                'pl, en, de a hu píše agent a dá ich na kontrolu rodenými hovorcami spolu s nálezom 176. Štyri slovenské texty ukazujú '
                'interné názvy (`reason`, `owner_response`, `accepted`, `completion_requested`).',
         odporucanie='Schváliť postup a zoznam kódov. Štyri texty s internými názvami v prekladoch vynechať a slovenčinu nemeniť (mimo '
                    'zadania, len hlásené).',
         kedy='Nález 385, 1. oblasť (K69). Podľa R93 platí postup aj pre ďalšie oblasti nálezu (ponuky a nahrávanie fotiek, '
              'prihlásenie a registrácia, profil a zmazanie účtu, validátory).',
         odpoved='Majiteľ 1. 12. 2026: schvaľuje navrhovaný postup. Štyri hlášky s internými názvami sa upravia aj v slovenčine, aby '
                'boli zrozumiteľné používateľom.',
         datum='1. 12. 2026'),
    dict(id='R97', tema='Nález 395 (Google prihlásenie): aj backendová časť, tri JSON chyby štartu presmerovať na prihlasovaciu stránku '
              '(možnosť B)',
         otazka='Hlavná oprava nálezu 395 je len frontend (preklad hodnoty `error` z adresy `/auth/callback`). Tri chyby pri samotnom '
                'štarte prihlásenia cez Google (`google_oauth_simple.py` riadky 64, 149 a 159: nenastavené Client ID a dve všeobecné '
                'zlyhania servera, odpoveď 500 s JSON) ukáže okno ako holú stránku so slovenským textom. Možnosti: (A) len frontend, '
                'štart bez zmeny; (B) aj tieto tri chyby presmerovať na `/auth/callback?error=<kód>`, aby ich okno preložilo; (C) štart '
                'nikdy nemeniť.',
         odporucanie='A: ide o zriedkavé chyby servera, kolo ostane menšie a odpoveď koncového bodu sa nezmení.',
         kedy='Nález 395 (K72); súvisí s nálezom 385.',
         odpoved='Majiteľ 2. 12. 2026: možnosť B. Opraviť aj backendovú časť Google prihlásenia, pokiaľ mapovanie neodhalí väčšie '
                'riziko; ak áno, najprv sa opýtať.',
         datum='2. 12. 2026'),
    dict(id='R98', tema='Slovenské hlášky s internými a technickými názvami sa upravia na zrozumiteľné znenie (možnosť A), aj v ďalších '
              'oblastiach nálezu 385',
         otazka='R96 sa týkal štyroch hlášok. V ďalších oblastiach nálezu 385 sú ďalšie texty s internými názvami: „Typ účtu môže byť '
                'iba \'individual\' alebo \'company\'.“ (`profile_serializer_mixins.py`) a „Pole reason je povinné a nesmie byť prázdne.“ '
                '(`user_reports.py`) v 4. oblasti, podobný text pri nahlasovaní fotky (`photo_reports.py`, bez diakritiky) a anglický '
                'technický text v správach (`messaging/api/serializers.py`: „active_conversation_id is required when visible is '
                'true.“). Možnosti: (A) upraviť na zrozumiteľné slovenské znenie bez interných názvov a nové znenia uviesť v záverečnej '
                'správe; (B) len pridať kód a preklady, slovenčina ostane; (C) pýtať sa pri každom texte zvlášť.',
         odporucanie='A, rovnako ako pri R96.',
         kedy='4. oblasť nálezu 385 (K72); platí pre všetky ďalšie oblasti nálezu.',
         odpoved='Majiteľ 2. 12. 2026: možnosť A. Upraviť na zrozumiteľné znenie bez interných a technických názvov; nové znenia uviesť '
                'v záverečnej správe.',
         datum='2. 12. 2026'),
    dict(id='R99', tema='Chyby fotky profilu a súhrnné uloženie profilu v `ProfileModule.tsx` (563 riadkov): výnimka z pravidla 500 riadkov na '
              'preklad textov chýb',
         otazka='`frontend/src/components/dashboard/modules/ProfileModule.tsx` má 563 riadkov, takže sa podľa pravidla 500 riadkov '
                'nemení. V K72 (4. oblasť nálezu 385) sa preložili chyby polí v šiestich oknách profilu a v prepínačoch viditeľnosti, '
                'no tento súbor číta chyby priamo z odpovede servera, takže v iných jazykoch ako slovenčina ostanú slovenské tieto tri '
                'miesta: (1) chyba pri nahratí fotky profilu (riadky 402 až 412; server posiela `image_too_large` a '
                '`image_type_not_allowed` s číslom a zoznamom prípon v `error_field_params`), (2) chyba pri odstránení fotky (riadky '
                '462 až 469) a (3) súhrnné hlásenie pri uložení profilu (riadky 323 až 326). Ide o zriedkavé chyby (fotka nad limit, '
                'zlý typ súboru, odmietnuté uloženie). Možnosti: (A) povoliť minimálnu úpravu `ProfileModule.tsx`: tri miesta nahradia '
                'čítanie `avatarErrors?.[0] || data?.message || data?.error` a `firstMsg` volaním pomocníkov '
                '`firstTranslatedFieldMessage` a `getApiErrorMessage` (odhadom niekoľko riadkov, bez zmeny vzhľadu a bez zmeny textov v '
                'slovenčine; nový súbor testov); (B) nezasahovať: chyby fotky profilu a súhrnné uloženie ostanú v slovenčine a nález '
                '385 ich eviduje ako zvyšok; (C) najprv rozdeliť `ProfileModule.tsx` na menšie súbory (samostatná dávka bez zmeny '
                'správania) a až potom meniť texty.',
         odporucanie='A: zmena je malá a rovnaká ako v ostatných oknách profilu, takže používateľ s angličtinou neuvidí pri nahratí fotky '
                    'slovenský text; delenie súboru (C) je väčší zásah, ktorý s prekladom nesúvisí.',
         kedy='Pred opravou chýb fotky profilu a súhrnného uloženia profilu v `ProfileModule.tsx` (zvyšok 4. oblasti nálezu 385); kód '
              'sa dovtedy nemení.',
         odpoved='Majiteľ 3. 12. 2026: možnosť A, povolená minimálna úprava `ProfileModule.tsx` VÝHRADNE pre záverečné uloženie profilu '
                '(položka (3), `catch` v `handleSave`); používa ju nález 402 (K73). Chyby fotky profilu (položky (1) a (2)) výnimku '
                'nemajú: ostávajú otvorené v nálezu 385 a majiteľ sa opýta, keď na ne príde rad (rozhodnutie sa nedáva do zásoby, R93).',
         datum='3. 12. 2026'),
    dict(id='R100', tema='Mobil: okno Meno pri úprave profilu a meno s jedným písmenom (403)',
         otazka='V úprave profilu na mobile okno Meno po „Uložiť“ len zapíše meno do konceptu a zavrie sa bez overenia; server meno s '
                'jedným písmenom odmietne až pri záverečnom uložení profilu (po oprave 402 s hláškou v jazyku rozhrania). Na počítači '
                'sa meno posiela na server hneď pri opustení poľa a pri odmietnutí sa vráti pôvodné. Majiteľ pri ručnom teste K72 (3. '
                '12. 2026) označil, že mobil jedno písmeno „umožňuje uložiť“. Možnosti: (A) okno Meno hneď skontroluje aspoň 2 znaky v '
                'každej časti mena (a ukáže toast s rovnakým preloženým textom ako server, `apiErrors.name_too_short`); koncept sa '
                'nezmení a okno ostane otvorené; pravidlo sa v kóde zopakuje a server ostáva rozhodujúci pri záverečnom uložení; (B) '
                'okno Meno pošle meno na server hneď (ako počítač): pri odmietnutí ukáže hlášku, pri úspechu sa meno uloží ešte pred '
                'záverečným „Uložiť“, takže ho „Zrušiť“ už nevráti; (C) nechať overenie až pri záverečnom uložení (po oprave 402 s '
                'hláškou v jazyku rozhrania) a len upraviť popis ručného testu.',
         odporucanie='A: zachová sa doterajší koncept (meno sa uloží až záverečným „Uložiť“ a „Zrušiť“ ho vráti), mobil odmietne jedno '
                    'písmeno hneď ako počítač a hláška je už preložená v šiestich jazykoch (`apiErrors.name_too_short`); riziko je '
                    'zopakované pravidlo, ktoré kryje test. B mení zaužívané správanie (meno sa uloží skôr, než používateľ potvrdí úpravu), '
                    'C nechá mobil pôsobiť, akoby meno uložil.',
         kedy='Pred opravou nálezu 403 (mobilné okno Meno pri úprave profilu); majiteľ 3. 12. 2026: rozhodneme po oprave nálezu 402. '
              'Kód okna sa dovtedy nemení.',
         odpoved='Majiteľ 3. 12. 2026: možnosť A. Meno s jedným písmenom odmietnuť okamžite a zobraziť chybovú hlášku na mobile aj na '
                'počítači. Spresnenie po kontrole K74: najmenej dva znaky platia aj pre názov firmy na mobile, počítači a serveri.',
         datum='3. 12. 2026'),
    dict(id='R101', tema='Nález 400: okná Web a LinkedIn pri chybe uloženia nič neukážu (oprava len týchto dvoch okien)',
         otazka='Rozbor zapojenia okien profilu na mobile (agent, 3. 12. 2026, skúšobný test so zapojením ako v produkcii na `main` '
                '`83b1489d`): okná Meno, Bio, Lokalita, Kontakt, IČO, Profesia, Instagram, Facebook a YouTube ukladajú len koncept (na '
                'server ide všetko až pri záverečnom uložení), preto sa ich `catch` v produkcii nikdy nespustí; okná Kontaktný email, '
                'Web a LinkedIn ukladajú hneď na server (`ProfileEditModals.tsx` im `onEditableUserUpdate` neodovzdáva). Kontaktný '
                'email pri chybe ukáže toast, Web (`WebsiteModal.tsx:51`) a LinkedIn (`LinkedinModal.tsx:34`) nič; `WhatsAppModal` sa '
                'nikde nevykresľuje. Otázka: súhlas s opravou okien Web a LinkedIn preloženým toastom ako v okne Kontaktný email '
                '(rovnaký toast, nie redizajn) a s tým, že mŕtve vetvy v ostatných oknách sa nemenia?',
         odporucanie='Áno: najmenšia zmena, nemení správanie ani vzhľad a opravuje len to, čo používateľ naozaj dosiahne. Pôvodný text '
                    'nálezu 400 (sedem okien) sa upraví na dve okná.',
         kedy='Pred opravou nálezu 400 (K74).',
         odpoved='Majiteľ 3. 12. 2026: schvaľujem opravu Webu a LinkedInu podľa návrhu.',
         datum='3. 12. 2026'),
    dict(id='R102', tema='K74: obsah dávky (variant 1) a audit K72 a K73',
         otazka='Variant 1 (odporúčaný): menšia opravná dávka: štart (zápis K73), nález 403 podľa R100, nález 400 (Web a LinkedIn) a '
                'audit K72 a K73 so skutočnou obrazovkou (tabuľka „akcia, miesto v kóde, čo používateľ uvidí pri chybe“ pre profil, '
                'zmazanie účtu, nahlásenie používateľa a Google prihlásenie); zvyšná 5. oblasť nálezu 385 až v K75. Variant 2: 5. '
                'oblasť nálezu 385 hneď v K74. Čo s chybami, ktoré audit nájde?',
         odporucanie='Variant 1: veľký balík nových textov nám dával opravné kolá. Audit len zisťuje: chyby sa zapíšu s dôkazom, opravy nad '
                    'rámec 403 a 400 až po schválení majiteľa.',
         kedy='Pred začiatkom K74.',
         odpoved='Majiteľ 3. 12. 2026: K74 variant 1, menšia opravná dávka vrátane auditu K72 a K73. Ak audit objaví viac ako päť chýb, '
                'evidovať všetky (limit piatich nových nálezov na dávku z `POSTUP.md`, časť 6, sa pre audit neuplatní), ale bez '
                'schválenia majiteľa ich neopravovať. Majiteľ po kontrole K74 schválil ponechanie opravy 404. Limit sa počíta podľa '
                'samostatných príčin; tá istá chyba na viacerých miestach sa počíta raz.',
         datum='3. 12. 2026'),
    dict(id='R103', tema='Kontrola po sebe (sedem bodov) v POSTUP.md pre oboch agentov',
         otazka='Doplniť do `POSTUP.md` oddiel „Kontrola po sebe“ so siedmimi bodmi: (1) cesta používateľa pred kódom (odkiaľ sa kód v '
                'produkcii volá a s akými props; nález sa zapíše až po overení dosiahnuteľnosti), (2) testy so skutočným '
                '`LanguageProvider` a uloženým jazykom, (3) vlastná kontrola v Chromiu (mobil aj počítač, slovenčina aj angličtina), '
                '(4) každý krok manuálu prejsť sám proti kódu, (5) hraničné vstupy a hľadanie rovnakého vzoru inde, (6) vlastný diff '
                'prečítať ako cudzí, (7) pri každom tvrdení uviesť, ako je overené (prehliadač, test so zapojením ako v produkcii, len '
                'čítanie kódu)? Platilo by to aj pre kolegu.',
         odporucanie='Áno: K72 si vyžiadala opravnú dávku K73 práve preto, že sa overoval kód, nie to, čo vidí používateľ.',
         kedy='K74 (po opravnej dávke K73).',
         odpoved='Majiteľ 3. 12. 2026: schvaľujem doplnenie všetkých siedmich bodov kontroly po sebe; postup majú dodržiavať obaja '
                'agenti. Mobilné zobrazenie v Chromiu treba rozlišovať od testovania na skutočnom iPhone.',
         datum='3. 12. 2026'),
]
