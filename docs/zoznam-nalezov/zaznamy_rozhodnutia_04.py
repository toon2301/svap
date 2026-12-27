# -*- coding: utf-8 -*-
"""Rozhodnutia zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R138', tema='Oslovenie v e-maile o obnove hesla pri oprave 448-A',
         otazka='Oprava 448-A (e-mail o obnove hesla, backend/accounts/services/password_reset_email.py:117) mala podľa nálezu použiť '
                'zdieľaný pomocník get_canonical_display_name, ktorý appka používa všade inde na zobrazované meno podľa typu účtu. Pre '
                'firmu to zhodne opraví starý first_name na aktuálny company_name. Pre osobný účet to ale zmení doterajší výstup: '
                'dnešný kód číta len first_name („Ahoj Ján,“), kým get_canonical_display_name vráti meno a priezvisko („Ahoj Ján '
                'Novák,“), keď je priezvisko vyplnené. Ako má e-mail osloviť osobný účet – A) meno a priezvisko cez '
                'get_canonical_display_name rovnako ako firmu (jeden zdieľaný pomocník, no mení doterajší text pre osobné účty), B) '
                'osoba ostáva presne ako doteraz (len first_name), len firma sa opraví cez vlastnú vetvu, alebo C) osoba ostáva „Ahoj '
                '{first_name},“, keď first_name existuje, a len ako záchranná sieť pri chýbajúcom first_name sa použije username '
                'namiesto rovno „používateľ“?',
         odporucanie='A – meno a priezvisko cez get_canonical_display_name pre oba typy účtu rovnako, bez osobitnej vetvy pre osobný účet '
                    '(rovnaký pomocník ako vo zvyšku appky, R122).',
         kedy='20. 12. 2026',
         odpoved='A. Meno a priezvisko cez get_canonical_display_name pre oba typy účtu (odporúčaná možnosť).',
         datum='20. 12. 2026'),
    dict(id='R139', tema='Schválený rozsah dávky K93',
         otazka='Agent predložil návrh rozsahu K93 (karta K93_zapis_K92.md): nález 252 (nekonečná slučka pri zlyhanom uložení stavu '
                'sprievodcu na mobile, MobileOnboardingContext.tsx, 661 r.), nálezy 174 a 450 (OfferReviewsView.tsx, 682 r.: Späť po '
                'zlyhaní otvorenia kontextu a meno recenzenta podľa typu účtu), nález 347 (viditeľnosť ponúk administrátorských účtov), '
                'nález 204 (kľúč profile.photoRemovedError), nález 17 (automatické označenie prijatých žiadostí ako prečítaných), nález '
                '348 (recenzia neaktívneho používateľa) a nález 193 (serverové testy BMP a TIFF pre portfólio a Nástenku). Otázky: (1) '
                '252 a výnimka z pravidla 500 riadkov pri MobileOnboardingContext.tsx; (2) 174 a 450 a výnimka pri '
                'OfferReviewsView.tsx; (3) 347; (4) uzatvorenie 204; (5) uzatvorenie 17 bez zmeny kódu; (6) 348 a 193.',
         odporucanie='Agent odporučil možnosť A pri 252 (samostatný hook, súbor sa nezväčší), A pri 174 a 450 (jedna výnimka bez zvýšenia '
                    'počtu riadkov), A pri 347 (zjednotenie viditeľnosti) s overením rizika, označenie 204 za hotový, uzatvorenie 17 po '
                    'overení v prehliadači, opravu 348 a doplnenie serverových testov 193; ostatné nálezy mimo rozsahu K93.',
         kedy='Od implementácie dávky K93.',
         odpoved='Majiteľ 21. 12. 2026: schvaľuje realizáciu K93. (1) Nález 252, možnosť A: samostatný hook a jednorazová výnimka z '
                'pravidla 500 riadkov pre MobileOnboardingContext.tsx bez zvýšenia počtu riadkov; zastavenie slučky sa overí v '
                'skutočnom prehliadači, nielen v simulácii; overí sa výpadok aj následné obnovenie pripojenia a používateľ nesmie po '
                'jednom neúspešnom uložení zostať zaseknutý v sprievodcovi. (2) Nálezy 174 a 450, možnosť A: obe opravy a jednorazová '
                'výnimka pre OfferReviewsView.tsx bez zvýšenia počtu riadkov, existujúce riešenia podľa návrhu, doplnenie automatických '
                'testov navigácie Späť a overenie zachovania bežného správania histórie prehliadača. (3) Nález 347, podmienečne možnosť '
                'A: pred implementáciou sa prever ponuky administrátorských účtov a príznaky is_staff a is_superuser vrátane E2E; ak je '
                'zjednotenie viditeľnosti bezpečné, vykoná sa; ak hrozí skrytie legitímnych ponúk, narušenie E2E alebo sa bezpečnosť '
                'nedá overiť, agent sa zastaví a predloží výsledky; oprávnenia účtov ani existujúce údaje sa nemenia. (4) Nález 204 sa '
                'označí za hotový po overení kľúča vo všetkých šiestich katalógoch, jeho správneho použitia a odstránenia pôvodného '
                'problému. (5) Nález 17: súčasné správanie (prijaté čakajúce žiadosti sa po zobrazení zoznamu automaticky označia ako '
                'prečítané) je schválené; správanie sa overí v prehliadači a nález sa uzavrie bez zmeny kódu. (6) Nález 348 sa opraví '
                'podľa návrhu vrátane regresných testov; doplnia sa serverové testy BMP a TIFF pre portfólio a Nástenku (193); ak '
                'server neočakávane prijme BMP, agent sa zastaví a predloží výsledky a bez schválenia nemení pravidlá prijímania '
                'formátov. Zároveň: automatické testy, skúšobné pokazenia a kompletné kontroly frontendu aj backendu; manuálny krok 41 '
                'po nasadení pre 174 a 450, voliteľne 193; samostatné logické commity; nič mimo schváleného rozsahu (nové nesúvisiace '
                'nálezy sa len zapíšu); pri neočakávanom riziku, ďalšej výnimke alebo zásadnej zmene návrhu sa agent zastaví; R122, '
                'R126 a R136 platia, pri vyššej zložitosti alebo riziku sa použitie R136 prehodnotí; PR otvára majiteľ.',
         datum='21. 12. 2026'),
    dict(id='R140', tema='Nález 347 – viditeľnosť ponúk účtov is_staff a is_superuser pri priamom prístupe',
         otazka='Majiteľ v R139 (bod 3) schválil nález 347 len podmienečne: ak je zjednotenie viditeľnosti bezpečné, vykonať ho; ak '
                'hrozí skrytie legitímnych ponúk, narušenie E2E alebo sa bezpečnosť nedá overiť, zastaviť sa a predložiť výsledky. '
                'Agent 21. 12. 2026 prešetril kód a jednorazovou sondou (SQLite, súbor zmazaný) overil: pri vlastníkovi bežnom, '
                'is_staff a is_superuser dáva cudzí divák detail ponuky 200, lajk 201 (riadok sa uloží), profil podľa id aj slugu 200 a '
                'zoznam ponúk profilu 200 s ponukou. Pravidlo „administrátorské účty nie sú swap partneri“ platí vo vyhľadávaní, '
                'obľúbených, blokovaní, žiadosti o ponuku, sledovaní ponúk a v správach, ale neplatí v detaile ponuky, lajkoch, zozname '
                'lajkujúcich, recenziách ponuky, detaile profilu ani zozname ponúk profilu. Jedna podmienka v offer_hidden_from_user by '
                'skryla detail, lajk, lajkujúcich a recenzie, no karta by ostala v zozname ponúk na profile a jej otvorenie by dalo '
                '404; konzistentná oprava musí pokryť aj profilové koncové body (širší zásah). Príznaky is_staff a is_superuser na '
                'produkcii z pieskoviska nie sú čitateľné, takže sa nedá overiť, či majú účty s reálnymi ponukami (vrátane majiteľovho '
                'vlastného účtu a E2E účtov) tieto príznaky. E2E: spec offer-reviews-back.spec.ts otvára profil druhého testovacieho '
                'účtu a recenzie jeho ponuky, takže by padol, ak by bol druhý testovací účet staff alebo superuser. Kód ani údaje sa '
                'nezmenili. Otázka: A) skryť ponuky účtov staff a superuser pri priamom prístupe aj v zozname ponúk profilu (najprv '
                'potvrdiť read-only dotazom, že žiadny účet s ponukami ani E2E účet nie je staff či superuser), B) nechať ako zámer a '
                'len zdokumentovať, C) odložiť.',
         odporucanie='Najprv spustiť read-only dotaz (len počty, bez osobných údajov) v Django shelli na Railway: počet účtov staff a '
                    'superuser, počet ich ponúk, počet ponúk viditeľných cudzincom a počet takých účtov s aspoň jednou ponukou (znenie v '
                    'karte K93, časť 11). Ak vyjde 0 účtov s ponukami a zároveň sú oba E2E účty bežné (v administrácii stačí potvrdiť áno '
                    'alebo nie), odporúčam A ako jednu samostatnú dávku s testami. Ak vyjde viac, odporúčam B (zdokumentovať zámer), aby sa '
                    'neskryli legitímne ponuky.',
         kedy='Pred opravou nálezu 347; nález zostáva otvorený a v K93 sa nemení žiadny kód ani údaj.'),
    dict(id='R141', tema='Nález 252 – sprievodca po prechodnej chybe servera bez straty siete (ponechať súčasné správanie)',
         otazka='Pri kontrole PR #377 (2. kolo, architektonická pripomienka CodeRabbitu) sa ukázalo, že pri jednej prechodnej chybe '
                'servera pri uložení stavu sprievodcu na mobile, keď sieť funguje (udalosť `online` nepríde), hook '
                '`useMobileOnboardingReconcile.ts` ten istý prechod nezopakuje a sprievodca na profile ostane skrytý (krok `home`), kým '
                'používateľ z profilu neodíde a nevráti sa, nezmení sa stav alebo režim úprav, alebo sa stránka nenačíta znova. Pri '
                'výpadku siete s obnovením (`online`) a pri odchode z profilu a návrate sa uloženie skúsi znova. R139 (bod 1) žiadal, '
                'aby používateľ po jednom neúspešnom uložení nezostal zaseknutý v sprievodcovi. Možnosti: A) ponechať súčasné správanie '
                'a opísať ho v zázname 252; B) pridať jeden samočinný nový pokus pri návrate na kartu prehliadača (`visibilitychange`), '
                'čo je malá zmena hooku s dvoma testami, ktorá mení správanie schválené v R139.',
         odporucanie='Agent odporučil A: scenár si vyžaduje chybu servera presne pri vstupe na profil, nejde o stratu údajov ani o slučku '
                    '(pôvodný kód by uloženie opakoval bez konca, nález 252) a ďalšie správanie hooku by pribudlo bez dôkazu o potrebe.',
         kedy='Od kontroly PR #377 (dávka K93).',
         odpoved='Majiteľ 21. 12. 2026: A, ponechať súčasné správanie sprievodcu po prechodnej chybe servera. Samočinný nový pokus pri '
                'návrate na kartu prehliadača sa nepridáva.',
         datum='21. 12. 2026'),
    dict(id='R142', tema='Schválený rozsah dávky K95',
         otazka='Agent predložil návrh rozsahu K95 (karta K95_zapis_K94.md, časti 5 a 6): nález 457 (obnova hesla nezneplatní '
                'existujúce prihlásenia; varianty: A) po úspešnej zmene hesla zneplatniť refresh tokeny existujúcim pomocníkom '
                'blacklist_user_tokens, B) to isté a navyše odpojiť WebSockety (viazané na odložené nálezy 454 až 456), C) ponechať a '
                'zdokumentovať), položka OW-17 (otvorený panel vyhľadávania pohltí prvý klik na otočenie karty; zatvorenie panela na '
                'click s klasifikáciou pri mousedown), nález 14 (mobilné Späť v konverzácii pridá nový záznam /dashboard/messages; Späť '
                'skutočným krokom späť), nálezy 304 a 266 (súkromie fotiek správ a S3; oprava README podľa prefixov a samostatná '
                'kontrola AWS), položka OW-07 (skutočné vypršanie prihlásenia; overenie v Chromiu bez zmeny kódu) a položka APP-03 '
                '(slovenské literály vo vyhľadávaní; záznam je zastaraný, opravené v K66). Otázky: schváliť rozsah K95 vrátane nálezu '
                '14, variant pri 457, opravu OW-17, opravu dokumentácie 304 a 266, overenie OW-07, zatvorenie APP-03 a plán testov.',
         odporucanie='Agent odporučil: 457 variant A (volanie existujúceho pomocníka po úspešnej zmene hesla, best-effort, bez zásahu do '
                    'WebSocketov a modelu tokenov), OW-17 oprava zatvorenia na click, 14 Späť skutočným krokom späť so zachovaním pôvodu z '
                    'profilu, 304 oprava README podľa prefixov, 266 kontrola bucketu majiteľom v AWS samostatne, OW-07 overenie v Chromiu, '
                    'APP-03 zatvoriť ako opravené v K66. R136 sa v návrhu pri 457 nepoužívalo (malé volanie hotového pomocníka).',
         kedy='Od implementácie dávky K95.',
         odpoved='Majiteľ 22. 12. 2026: schvaľuje celý navrhovaný rozsah K95 vrátane nálezu 14 a navrhovaný plán automatických a '
                'manuálnych testov. (1) Nález 457: variant A; pred implementáciou sa urobí cielená nezávislá kontrola podľa R136 (ide o '
                'autentifikáciu a bezpečnosť), ktorá preverí transakčné správanie, výpadok blacklistovania, súbežné obnovovanie tokenov '
                'a zachovanie funkčnosti nového prihlásenia; overí sa aj deklarovaný maximálny čas platnosti starých prístupových '
                'tokenov. (2) OW-17: navrhovaná oprava je schválená. (3) Nález 14: schválený; pred implementáciou sa zmapujú aj dve '
                'ďalšie volania navigateMessagesUrl() (ConversationDetail.tsx a useConversationActionsController.ts), aby bol známy '
                'celý rozsah príčiny; ak majú rovnakú chybu, agent predloží návrh ich zahrnutia a rozsah sa automaticky nerozširuje. '
                '(4) Nálezy 304 a 266: oprava dokumentácie je schválená; skutočné nastavenie AWS sa preverí samostatne. (5) OW-07: '
                'samostatné overenie v Chromiu je schválené. (6) APP-03: zatvorenie ako opravené v K66 je schválené. Ak mapovanie a '
                'nezávislá kontrola neodhalia zásadný problém alebo potrebu rozšírenia rozsahu, agent pokračuje implementáciou bez '
                'ďalšieho schvaľovania; platia R122, R126, R136, limit 500 riadkov, samostatné commity a ostatné pravidlá projektu; '
                'existujúce testy sa nezmäkčujú; pri nepredvídanom riziku sa agent zastaví a informuje majiteľa; zmeny sa nahrajú do '
                'vetvy K95 a PR otvára majiteľ.',
         datum='22. 12. 2026'),
    dict(id='R143', tema='Nález 461: história hľadaní po strate prihlásenia – variant A (zmazať všetky kľúče)',
         otazka='Pri overení OW-07 (K95) sa ukázalo, že po skutočnom vypršaní prihlásenia a novom načítaní stránky ostane v '
                '`localStorage` história hľadaní (`searchRecentResults_<id>`), lebo ju maže len výslovné odhlásenie a obsluha signálu '
                'neplatnej relácie, ktorá potrebuje v pamäti známe id používateľa (nález 461). Možnosti: A) pri zlyhaní overenia '
                'totožnosti na nanovo načítanej stránke a pri neplatnosti bez známeho id zmazať všetky kľúče histórie hľadaní (zhoduje '
                'sa to s odhlásením); B) zmazať cudzie kľúče až pri nasledujúcom prihlásení; C) ponechať a zdokumentovať.',
         odporucanie='Agent odporučil A: maže údaje v tých istých prípadoch, v ktorých aplikácia už dnes zhodí identitu účtu, a údaje zmiznú '
                    'hneď, nie až pri ďalšom prihlásení (B), ani nezostanú bez ochrany na zdieľanom zariadení (C).',
         kedy='Od implementácie nálezu 461 (dávka K95).',
         odpoved='Majiteľ 22. 12. 2026: schvaľuje variant A pre nález 461 a chce ho bezpečne vyriešiť ešte v K95 pred otvorením PR. Pred '
                'implementáciou sa urobí cielené mapovanie: (1) existujúce mechanizmy čistenia údajov pri odhlásení a vypršaní '
                'prihlásenia, (2) rozlíšenie definitívne neplatného prihlásenia od dočasného výpadku internetu, servera alebo '
                'prebiehajúcej obnovy tokenu, (3) kontrola, či v úložisku prehliadača nezostávajú aj iné používateľské údaje s rovnakým '
                'problémom (ďalšie nálezy sa zapíšu, rozsah sa automaticky nerozširuje), (4) správanie pri viacerých otvorených kartách '
                'a pri prepínaní účtov. Využijú sa existujúce mechanizmy (R122) a vzhľadom na zásah do autentifikácie a ochrany údajov '
                'sa zohľadní R136. Doplnia sa regresné testy, zámerné pokazenia a zopakuje sa reprodukcia OW-07 v Chromiu na počítači '
                'aj v mobilnom zobrazení. Ak mapovanie potvrdí bezpečnosť navrhovaného rozsahu, agent pokračuje bez ďalšieho '
                'schvaľovania; pri zásadnom riziku alebo potrebe rozšírenia rozsahu sa zastaví. Nález 458 ostáva na plánovanie K96. Pri '
                'nálezu 459 sa má ešte preveriť, či push upozornenia po odhlásení nemôžu sprístupniť súkromné údaje inému používateľovi '
                'zariadenia. Zmeny sa nahrajú do vetvy K95, PR sa neotvára.',
         datum='22. 12. 2026'),
    dict(id='R144', tema='Kontrola PR 379, 2. kolo: zápis histórie hľadaní z pamäte druhej karty – variant A (poistka v K95)',
         otazka='CodeRabbit (2. kolo kontroly PR 379, architektonický nález stupňa Major) upozornil, že druhá karta s históriou v '
                'pamäti môže po vymazaní kľúčov (strata prihlásenia, odhlásenie v inej karte) zapísať históriu hľadaní späť do '
                '`localStorage`. Robia to dve miesta v `useRecentSearches.tsx` (obnova mien v efekte a obnova mien na pozadí po kliku '
                'na históriu), ktoré zapisujú celý zoznam z pamäte karty. Nové hľadanie (`saveResultsToHistory`) a odstránenie '
                'zablokovaného používateľa (`removeUserFromRecentSearches`) berú základ zo skutočného úložiska, takže zastaranú '
                'históriu nezapíšu. Možnosti: A) malá poistka „zapíš len ak kľúč ešte existuje“ na oboch miestach zápisu z pamäte, s '
                'Jest testami, zámernými pokazeniami a skúškou v Chromiu so dvoma kartami ešte v K95; B) nechať na plánovanie K96 ako '
                'samostatný nález spolu s poznámkou (4).',
         odporucanie='Agent odporučil A: je to ten istý problém ako nález 461 (údaje po strate prihlásenia), oprava je malá (dve miesta v '
                    'súbore s 302 riadkami, pomocník v existujúcom `recentSearchStorage.ts`) a bez nej by CodeRabbit nález zopakoval pri '
                    'každej ďalšej kontrole. Poistka zabráni opätovnému vytvoreniu vymazaného kľúča; neochráni pred prepísaním, ak sa kľúč '
                    'medzitým znova vytvoril novým hľadaním.',
         kedy='Od implementácie poistky (dávka K95, po 2. kole kontroly PR 379).',
         odpoved='Majiteľ 22. 12. 2026 odpovedal „Opraviť v K95“, teda schvaľuje variant A: poistka sa urobí ešte vo vetve K95. Rozsah '
                'sa nerozširuje: ostatné body architektonických nálezov (poznámka (4), zámer variantu A podľa R143, súbeh pri obnove '
                'hesla) sa nemenia. Platia R122, R126 a pravidlo 500 riadkov; nové testy idú do nového súboru so slovenskými popismi '
                '(R27, R62).',
         datum='22. 12. 2026'),
    dict(id='R145', tema='Kontrola PR 379, 3. kolo: zápis nového hľadania po zmazaní histórie druhou kartou – variant B (ponechať, naplánovať na '
              'K96)',
         otazka='CodeRabbit (3. kolo kontroly PR 379, architektonický nález stupňa Minor) upozornil, že hromadné čistenie histórie '
                'hľadaní (nález 461) neodoberá druhej karte možnosť uložiť výsledok hľadania, ktorý server obslúžil pred stratou '
                'prihlásenia. Zápis nového hľadania (`saveResultsToHistory` v `useSearchApi.tsx`) kľúč vytvorí, ak chýba, a poistka z '
                'R144 sa naň zámerne nevzťahuje, lebo pri prvom hľadaní musí kľúč vzniknúť. Druhá karta zmenu úložiska nezistí (jediný '
                'poslucháč `storage` v aplikácii je diagnostický) a `mayCommit()` chráni len pred zastaranou požiadavkou v tej istej '
                'karte. Okno je dĺžka jednej požiadavky počas straty prihlásenia a dôsledok je jeden záznam výsledkov hľadania pod '
                'kľúčom účtu do najbližšieho čistenia. Možnosti: A) opraviť ešte v K95 poslucháčom udalosti `storage` na kľúč histórie '
                'vlastného účtu v novom súbore, ktorý cez existujúce `clearSearchResultsCache()` zahodí rozbehnutú požiadavku (Jest '
                'testy a skúška v Chromiu s dvoma kartami; zmena v hlavnom toku hľadania); B) ponechať ako zdokumentovanú hranicu '
                'poistky a naplánovať na K96 spolu s tromi miestami možného falošného odhlásenia (poznámka z mapovania 461) ako jednu '
                'spoločnú medzikartovú synchronizáciu.',
         odporucanie='Agent odporučil B: okno vyžaduje súbeh jednej požiadavky so stratou prihlásenia, dôsledok je jeden záznam výsledkov '
                    'hľadania, ktoré aplikácia ukazuje každému prihlásenému, a iný účet ho nezobrazí (kľúč je podľa účtu). Ide o tú istú '
                    'príčinu (chýbajúci medzikartový signál) ako pri troch miestach možného falošného odhlásenia, takže ju lepšie rieši '
                    'jeden spoločný mechanizmus než ďalšia bodová oprava v hlavnom toku hľadania. Variant A by zmenil správanie hlavného '
                    'hľadania a odporúčanie k ďalšej kontrole by sa zmenilo na „treba (jedno kolo)“.',
         kedy='Od plánovania dávky K96 (po zlúčení K95).',
         odpoved='Majiteľ 22. 12. 2026 odpovedal „Ponechať na K96“, teda schvaľuje variant B podľa návrhu agenta. Dôsledok: kód sa v K95 '
                'nemení; hranica ostáva zdokumentovaná v `poznamky.md` a v karte K95 (časť 11, Tretie kolo, riadok 17); rieši sa pri '
                'plánovaní K96 spolu s tromi miestami možného falošného odhlásenia ako jedna medzikartová synchronizácia a nález '
                'dostane číslo až vtedy (K95 už využila päť nových čísel, 458 až 462).',
         datum='22. 12. 2026'),
    dict(id='R146', tema='Nález 463 – medzikartová synchronizácia straty prihlásenia: opraviť v K96, alebo odložiť?',
         otazka='Nález 463 (tri miesta hrubého triedenia straty prihlásenia + okno R145 pri zápise nového hľadania) je zložitosti L a '
                'dotýka sa základného toku prihlásenia cez `api.ts` (912 riadkov, existujúca výnimka), `AuthContext.tsx` a '
                '`useSearchApi.tsx`. Možnosti: (A) zaradiť do K96, navrhnúť opravu (jeden zdieľaný signál namiesto 3 nezávislých miest) '
                'a pred implementáciou urobiť nezávislú kontrolu R136; (B) odložiť na samostatné neskoršie kolo ako zdokumentovanú '
                'hranicu, podobne ako 454 až 456 pri K94; (C) ponechať natrvalo a len zdokumentovať.',
         odporucanie='Agent odporúča medzi A a B podľa toho, koľko ďalších PRED NASADENÍM opráv má K96 (najmä 458) – ide o najzložitejší a '
                    'najrizikovejší kandidát tohto kola, preto rozhodnutie necháva na majiteľa.',
         kedy='Od implementácie nálezu 463 (kým neodpovieš, kód sa nemení).',
         odpoved='Majiteľ 27. 12. 2026 (pri č. 485, R159): spoločné riešenie č. 485 a 463 ide na samostatné kolo s kontrolou R136; kvôli '
                'ochrane súkromia ich evidovať medzi prioritami pred verejným spustením.',
         datum='27. 12. 2026'),
    dict(id='R147', tema='Nález 459: smer riešenia po kontrole R136, odklad pri vypršaní relácie',
         otazka='Schváliť smer riešenia 459 (zrušenie odberu pri odhlásení a obnove hesla, obnova po prihlásení) a čo s odberom, keď '
                'relácia iba vyprší?',
         odporucanie='Prehliadač zruší odber pri odhlásení, server zmaže odbery pri odhlásení a obnove hesla a po prihlásení sa odber '
                    'obnoví; vypršanie relácie riešiť v rámci nálezu 463.',
         kedy='Pred implementáciou K96.',
         odpoved='Majiteľ 23. 12. 2026: smer riešenia 459 po kontrole R136 schvaľuje; automatické zrušenie odberu pri vypršaní relácie '
                'odkladá do riešenia 463. Pred implementáciou chce zmapovať odhlásenie s vypršaným tokenom (PRED NASADENÍM) a odbery po '
                'zmazaní účtu, navrhnúť ochranu zdieľaného zariadenia a overiť súbeh registrácie s odhlásením. Implementáciu zatiaľ '
                'neschválil.',
         datum='23. 12. 2026'),
    dict(id='R148', tema='K96 – implementácia nálezov 459, 464 a 465: existujúce odbery, zdieľané zariadenie, anonymné odhlásenie a zaradenie '
              'nálezu 466',
         otazka='1. Odbery push zapnuté pred zmenou nemajú v zariadení súhlas účtu: prijať jednorazové opätovné zapnutie, alebo súhlas '
                'doplniť migráciou? 2. Ako aktivovať push na účte bez súhlasu (napríklad druhý účet na zdieľanom zariadení): (a) bez '
                'zmeny vzhľadu, alebo (b) viditeľným tlačidlom (R49, šesť jazykov)? 3. Môže anonymné odhlásenie vracať 200?',
         odporucanie='1. Prijať jednorazové opätovné zapnutie. 2. (a) bez zmeny vzhľadu. 3. Áno, 200 pri zachovanej ochrane CSRF.',
         kedy='Pred implementáciou K96.',
         odpoved='Majiteľ 23. 12. 2026: predbežný test na skutočnom iPhone prešiel (push vypnutý na iPhone, zapnutý na PC; po opätovnom '
                'otvorení appky a Nastavení na iPhone sa ukázal ako zapnutý bez chyby a správa prišla na zamknutý telefón bez ďalšieho '
                'kliknutia). Implementáciu 459, 464 a 465 schvaľuje: 1. jednorazové opätovné zapnutie bez migrácie súhlasu; 2. variant '
                'B – viditeľné tlačidlo „Aktivovať na tomto zariadení“ v existujúcom dizajne (R49), vo všetkých šiestich jazykoch; 3. '
                'anonymné odhlásenie HTTP 200 pri zachovanej ochrane CSRF. Otestovať aj oneskorenú neplatnú registráciu, ktorej mazanie '
                'by mohlo odstrániť novšiu platnú. Nález 466 presunúť medzi PRED NASADENÍM a riešiť v ďalšom kole; 458, 460, 462 a 463 '
                'ostávajú mimo K96.',
         datum='23. 12. 2026'),
    dict(id='R149', tema='K96 – text karty aktivácie push na zariadení (nález 459)',
         otazka='Kartu vidia aj tí, komu push na zariadení práve chodí, a jej text im hovoril, že upozornenia tam ešte nie sú '
                'aktivované. Upraviť text karty vo všetkých šiestich jazykoch?',
         odporucanie='Áno, zmeniť ho na výzvu potvrdiť upozornenia na tomto zariadení, aby bol pravdivý pre nových aj existujúcich '
                    'používateľov.',
         kedy='Pred zlúčením K96.',
         odpoved='Majiteľ 23. 12. 2026: áno. Nadpis „Upozornenia na tomto zariadení“, text „Potvrď, že chceš na tomto zariadení dostávať '
                'upozornenia na nové správy.“, tlačidlo „Potvrdiť upozornenia“; vzhľad a logika ostávajú. Nahrádza názov tlačidla z '
                'R148.',
         datum='23. 12. 2026'),
    dict(id='R150', tema='K96 – pripomienka z recenzie PR #380 k mazaniu push odberov pri obnove hesla',
         otazka='CodeRabbit upozornil, že obnova hesla môže zmazať aj odber, ktorý medzitým zaregistrovala nová relácia. Opraviť v K96, '
                'alebo ponechať?',
         odporucanie='Neopravovať v K96: okno trvá jednu požiadavku a zariadenie sa zaregistruje znova. Agent vtedy uviedol, že oprava '
                    'potrebuje nový stĺpec a migráciu; pri zápise nálezu 467 sa ukázalo, že migrácia potrebná nie je.',
         kedy='Pred zlúčením K96.',
         odpoved='Majiteľ 23. 12. 2026: súhlasí s ponechaním pripomienky bez opravy v K96; chce ju zapísať ako samostatný nález PO '
                'NASADENÍ s príčinou, dôsledkami a možným riešením.',
         datum='23. 12. 2026'),
    dict(id='R151', tema='K96 – nález 467 opraviť ešte v K96 (prehodnotenie R150)',
         otazka='Nález 467 sa dá opraviť bez migrácie a nového stĺpca. Opraviť ho ešte v K96?',
         odporucanie='Opraviť po overení návrhu (tokeny, cache, čiastočné zlyhanie, súbeh na PostgreSQL) a kontrole podľa R136; pri väčšom '
                    'riziku zastaviť a informovať.',
         kedy='Pred zlúčením K96.',
         odpoved='Majiteľ 23. 12. 2026: prehodnocuje R150 a chce nález 467 vyriešiť ešte v K96; ak sa potvrdí malý a bezpečný rozsah bez '
                'neželaných zmien správania, schvaľuje implementáciu v samostatnom commite s regresnými testami a dokumentáciou; pri '
                'väčšom riziku chce byť informovaný.',
         datum='23. 12. 2026'),
    dict(id='R152', tema='K96 – závažnosť a termín opravy nálezu 471',
         otazka='Nález 471 (odhlásenie v jednej karte a prihlásenie iného účtu v druhej): overenie ukázalo, že relácia pôvodného účtu '
                'ostane na serveri platná a pri zlyhanom zrušení odberu môžu na zariadenie chodiť jeho upozornenia. Ostáva PO NASADENÍ?',
         odporucanie='Ponechať PO NASADENÍ: treba dve karty a prihlásenie iného účtu do 2,5 s po kliknutí na odhlásenie.',
         kedy='Pred zlúčením K96.',
         odpoved='Majiteľ 23. 12. 2026: presunúť medzi PRED NASADENÍM vzhľadom na potvrdené pretrvávanie relácie a možné doručovanie '
                'upozornení pôvodného účtu; oprava ostáva na K97.',
         datum='23. 12. 2026'),
    dict(id='R153', tema='K96 – zaradenie nálezov 473 a 474 a uzavretie rozsahu',
         otazka='Pri overovaní nálezu 472 pribudli nálezy 473 (oneskorená odpoveď na vypnutie zruší neskoršie zapnutie z inej karty) a '
                '474 (klik na už vybranú kategóriu v staršej karte nič nezapíše). Ostávajú PO NASADENÍ?',
         odporucanie='Áno, PO NASADENÍ: treba dve karty a presné načasovanie, resp. klik na už vybranú voľbu.',
         kedy='Pred zlúčením K96.',
         odpoved='Majiteľ 23. 12. 2026: súhlasí s ponechaním nálezov 473 a 474 medzi PO NASADENÍM; K96 sa už rozsahovo uzatvára a ďalšie '
                'opravy sa zatiaľ nerobia, počká sa na poslednú nezávislú kontrolu.',
         datum='23. 12. 2026'),
    dict(id='R154', tema='K96 – pripomienky z poslednej kontroly PR #380: čo pred zlúčením a čo v K97',
         otazka='Codex a CodeRabbit našli na `328e1649` súbehy push medzi kartami (podľa Codexu môže zariadenie ďalej dostávať '
                'upozornenia odhláseného účtu) a chybu v manuáli. Možnosti: (1) opraviť len dokumentáciu, zapísať nové nálezy a zlúčiť; '
                '(2) pred zlúčením pridať zapamätanú adresu odberu (návrh A); (3) pred zlúčením A aj jeden zámok pre prehliadač (návrh '
                'B).',
         odporucanie='Možnosť 1: K96 je pre súkromie lepšia než `main`; A aj B urobiť v K97 spolu s nálezom 471.',
         kedy='Pred zlúčením K96.',
         odpoved='Majiteľ 23. 12. 2026: schvaľuje možnosť 1 – opraviť dokumentáciu (krok 43, veta o OW-17), zapísať potvrdené nové '
                'nálezy podľa navrhovaného zaradenia, do karty K96 zapísať spoločnú príčinu, reprodukcie a návrhy A a B pre ďalšieho '
                'riešiteľa a aplikačný kód nemeniť; K97 bude riešiť kolega.',
         datum='23. 12. 2026'),
    dict(id='R155', tema='K97: rozsah a riešenie upozornení medzi kartami (návrhy A a B)',
         otazka='Ktorý rozsah K97? (A) 479, 471, 475 (zapamätaná adresa odberu, návrh A), 480, 469 a 466; zámok pre prehliadač (návrh '
                'B) sa teraz nerobí a 473 a 476 až 478 ostanú PO NASADENÍ. (B) to isté bez 469 a 466, tie prejdú do K98. (C) podľa '
                'zápisu K96 aj so zámkom (návrhy A a B), ktorý rieši aj 473 a 476 až 478. Schválením variantu A alebo C sa 469 '
                'potvrdzuje ako PRED NASADENÍM.',
         odporucanie='A: rieši prípady, keď sa úkon alebo údaje dostanú k inému účtu alebo relácia prežije odhlásenie či zmenu hesla. Zámok '
                    'by prepísal nedávno ručne otestovaný kód kvôli problémom, ktoré medzi účtami nič neprenášajú. Podrobnosti v karte K97, '
                    'časti 7 a 8.',
         kedy='Pred implementáciou K97.',
         odpoved='Majiteľ 24. 12. 2026: variant A. Implementovať 479, 471, 475, 480, 469 a 466 bez spoločného zámku pre karty; 469 '
                'potvrdzuje ako PRED NASADENÍM. Každá oprava samostatným logickým commitom. Pri 480 preveriť ochranu pred zápisom do '
                'nesprávneho účtu aj na serveri.',
         datum='24. 12. 2026'),
    dict(id='R156', tema='466: čo má aplikácia urobiť, keď server pri odhlásení neodpovie',
         otazka='(A) Obrazovka sa odhlási ako dnes a aplikácia si zapamätá nedokončené odhlásenie; dokončí ho pri najbližšom pripojení '
                'skôr, než znova overí prihlásenie; voliteľne s krátkou hláškou (nový text v šiestich jazykoch). (B) Ponechať '
                'používateľa prihláseného a ukázať chybu, že odhlásenie sa nepodarilo (mení doterajšie správanie; odber push na '
                'zariadení je v tej chvíli už zrušený).',
         odporucanie='A s krátkou hláškou: obrazovka sa správa ako dnes a relácia sa dodatočne ukončí. Podrobnosti v karte K97, časť 8.6; '
                    'pred implementáciou cielená kontrola R136.',
         kedy='Pred implementáciou nálezu 466.',
         odpoved='Majiteľ 24. 12. 2026: variant A. Pôvodná relácia sa po obnovení internetu nesmie sama obnoviť a oneskorené odhlásenie '
                'nesmie zasiahnuť novo prihlásený účet. Pred implementáciou plánovaná nezávislá kontrola R136.',
         datum='24. 12. 2026'),
    dict(id='R157', tema='PR #381, 2. kolo kontroly: opraviť 2, 3 a 7, body 1, 4, 5 a 6 zaevidovať',
         otazka='Ktoré zo siedmich pripomienok z 2. kola kontroly PR #381 opraviť v K97? Možnosti: A – opraviť 2 (chyba databázy pri '
                'obnove vracia 401), 3 (obnova sa zapne pred druhou kontrolou odhlásenia) a 7 (stará relácia končí pred vydaním novej), '
                'body 1, 4, 5 a 6 zapísať ako zvyškové riziká; B – opraviť len 3 a 7 a bod 2 zapísať ako samostatný nález; C – A a '
                'navyše identita relácie pre bod 1.',
         odporucanie='A. Návrh skontrolovaný podľa R136: identita relácie by pri bode 1 vytvorila horšie zlyhanie (karta by si mohla pamätať '
                    'starú identitu a používateľ by ostal prihlásený) a spoločný zámok sa podľa pomeru prínosu a rizika nezavádza (R155).',
         kedy='Pred opravami z 2. kola kontroly PR #381.',
         odpoved='Majiteľ 26. 12. 2026: schvaľuje variant A (body 2, 3 a 7 opraviť podľa návrhu po R136). Body 1, 4, 5 a 6 zaevidovať '
                'vrátane podmienok vzniku a dôsledkov; body 4 a 6 zaradiť medzi PRED NASADENÍM pre možné pretrvávanie upozornení po '
                'odhlásení. Pri bode 1 prijíma opísanú úzku výnimku týkajúcu sa novšieho prihlásenia toho istého účtu. Spoločný zámok '
                'zatiaľ nezavádzať. Nález o overení e-mailu zapísať samostatne. Ďalší rozsah bez schválenia nerozširovať.',
         datum='26. 12. 2026'),
    dict(id='R158', tema='PR #381, 3. kolo kontroly: obe pripomienky zapísať bez zmeny kódu, k návratu verzie postup v README',
         otazka='Ako naložiť s dvoma pripomienkami CodeRabbitu z 3. kola kontroly PR #381: po návrate backendu na staršiu verziu môže '
                'znova platiť token, ktorý K97 odmieta len vlastnou kontrolou; pri výpadku spojenia počas prihlásenia klient nemá starú '
                'ani novú reláciu? Možnosti: A – aplikačný kód nemeniť, k prvej zapísať postup pri návrate verzie a druhé správanie '
                'prijať; B – po návrate meniť podpisový kľúč; C – doplniť zneplatnenie v kóde.',
         odporucanie='A. Po návrate ochrana klesne na úroveň spred K97 a zneužitie je podľa odhadu veľmi nepravdepodobné; pri výpadku '
                    'spojenia stačí prihlásiť sa znova a oprava by pridala nový stav.',
         kedy='Po 3. kole kontroly PR #381, pred zápisom do dokumentácie.',
         odpoved='Majiteľ 27. 12. 2026: schvaľuje zapísanie oboch pripomienok bez ďalšej zmeny aplikačného kódu. Do README doplniť '
                'presný postup pri návrate na verziu spred K97 s príkazom, dôsledkami a kontrolou úspešnosti; preveriť bezpečné poradie '
                'krokov, súbežné požiadavky a neevidované tokeny a zapísať hranice. Obe pripomienky do karty K97, pripraviť odpovede na '
                'GitHub, nahrať do vetvy a počkať na CI. Ďalší rozsah nerozširovať.',
         datum='27. 12. 2026'),
    dict(id='R159', tema='PR #381, 4. kolo kontroly: kód K97 bez zmeny, zastavené prihlásenie cez Google dopísať k č. 485',
         otazka='Dve architektonické pripomienky CodeRabbitu zo 4. kola kontroly PR #381: prihlásenie cez Google sa zastaví, keď pri '
                'odloženom odhlásení zlyhá len mazanie push odberu; prihlásenie heslom po neúspešnom pokuse zahodí zámer aj s adresou '
                'odberu (č. 485). Možnosti: A – kód K97 nemeniť, prvú dopísať k č. 485 a riešiť spolu s č. 463; B – v K97 neopakovať '
                'odhlásenie, keď zlyhá len mazanie odberu.',
         odporucanie='A. Prvý prípad vyžaduje zlyhanie databázy práve pri mazaní odberu, variant B by vrátil pripomienku z 1. kola a '
                    'spoločnú príčinu rieši až viazanie odberu na reláciu na serveri.',
         kedy='Po 4. kole kontroly PR #381, pred zápisom do dokumentácie.',
         odpoved='Majiteľ 27. 12. 2026: schvaľuje variant A; kód K97 bez zmeny, prvú pripomienku doplniť k č. 485. Spoločné riešenie č. '
                '485 a 463 ide na samostatné kolo s kontrolou R136; kvôli ochrane súkromia ich evidovať medzi prioritami pred verejným '
                'spustením. Dokumentáciu dokončiť, nahrať a počkať na CI; rozsah K97 sa už nerozširuje.',
         datum='27. 12. 2026'),
    dict(id='R160', tema='K98: implementácia návrhu S pre č. 485 a 463 a oprava nestabilného testu (č. 31)',
         otazka='Schváliť upravený návrh S (odber push viazaný na reláciu, migrácia s jednorazovým vypnutím doterajších odberov, limit '
                '30 dní neaktivity, odpoveď 400 a prihlásenie cez Google bez zmeny, jednorazová výnimka z 500 riadkov pre api.ts) a '
                'opravu nestabilného testu č. 31?',
         odporucanie='Schváliť; limit 30 dní neaktivity.',
         kedy='Pred implementáciou v K98.',
         odpoved='Majiteľ 27. 12. 2026: schvaľuje implementáciu podľa upraveného návrhu S (č. 485, 487, 486, príslušná časť 488 a č. '
                '463), migráciu s jednorazovým vypnutím doterajších odberov, limit 30 dní neaktivity, ponechanie odpovede 400 pri '
                'neúspešnom odloženom odhlásení a správania prihlásenia cez Google, jednorazovú výnimku z limitu 500 riadkov pre api.ts '
                's čo najmenším rastom a opravu testu č. 31. Pred implementáciou preveriť súbeh starej a novej verzie pri nasadení '
                '(starý server môže po migrácii znova zapnúť odber bez väzby na reláciu), aj návrat na staršiu verziu a opätovné '
                'nasadenie, a upravený návrh raz nechať posúdiť podľa R136; bez ďalšieho zásadného problému pokračovať bez ďalšieho '
                'schvaľovania. Ostatné procesné zmeny zatiaľ neimplementovať.',
         datum='27. 12. 2026'),
]
