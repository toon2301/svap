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
]
