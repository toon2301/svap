# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=439, vetva='K90', pr='#374', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K90; commit `68227d4`). V zozname „Blokovaní používatelia“ nahradený interný `username` slugom – backend '
              '(`BlockedUserListItemSerializer`) aj frontend (`BlockedUsersModule.tsx`, `userBlocksApi.ts`) teraz posielajú a '
              'zobrazujú `slug` namiesto `username`; `slug` sa pri zmene mena automaticky prepočíta (rovnaký princíp ako nález 435). '
              'Frontend fallback mena `|| user.username` odstránený (backend `display_name` je vždy neprázdny, keď má používateľ '
              'akékoľvek meno). Funkčnosť odblokovania sa nemenila. OVERENIE: `test_user_blocks_api.py` upravený na `slug`; Jest (4 '
              'sady, 37 testov), `tsc --noEmit`, ESLint bez chýb. Podrobnosti v karte K90. Čaká na ručný test (krok 38 manuálu, '
              '`sablony/dymovy_test.md`).'
              ' ZLÚČENÉ (PR #374, 17. 12. 2026 o 8:02 UTC, merge `2ad9880`).'
              ' RUČNÝ TEST MAJITEĽA (17. 12. 2026): prešiel. Krok 38, Blokovaní používatelia (správa majiteľa 17. 12. 2026): po premenovaní účtu sa v zozname blokovaných ukáže aktuálny slug a odblokovanie funguje.'),
    dict(n=440, vetva='K91', pr='#375', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K91, čaká na zlúčenie). Oprava čítania podľa R133 (variant A), bez zmeny ukladania a bez zásahu do '
              'existujúcich údajov. Príčina: pri premenovaní firmy sa zmení len `company_name`, `first_name` ostáva starý (frontend '
              'ho pri firme neposiela a `normalize_profile_name_fields` ponechá existujúci), a obe vyhľadávania `first_name` '
              'porovnávali, takže sa firma našla aj pod starým názvom. Oprava: globálne vyhľadávanie '
              '(`backend/accounts/views/search_global.py`) používa spoločný predikát `user_name_term_q` zo `search_word_groups.py` '
              '(firma s neprázdnym `company_name` sa hľadá len podľa `company_name`, osoba a staršia firma bez názvu podľa mena a '
              'priezviska) a relevancia mena sa počíta podľa typu účtu (firma s názvom 3, osoba podľa mena 2); `slug`, mesto a okres '
              'sa nemenia (commit `02028714`). Osoba s pozostatkom `company_name` po návrate z firmy už nedostáva váhu 3 za názov '
              'firmy. Testy: nový súbor `backend/accounts/test/test_user_search_company_name.py` (18 testov spolu s nálezom 441; pre '
              'globálne vyhľadávanie premenovaná firma sa nájde podľa nového názvu a nie podľa starého, bez diakritiky, osoba a '
              'staršia firma bez názvu ako doteraz, `slug` a mesto ako doteraz, poradie podľa typu, zastaraný `first_name` nezvyšuje '
              'poradie, rovnaké zadanie vráti v Nástenke aj na `/search` rovnakých používateľov). Overenie (R103): 13 zámerných '
              'zásahov do backendového kódu hľadania a správ (M1–M4, R1–R3, G1–G4, U1–U2) zachytili testy všetky; existujúce testy '
              'vyhľadávania (78 a 251) a správ (122) prešli; celý backendový beh 3340 prešlo a 24 preskočených; `ruff` bez chyby; v '
              'Chromiu proti skutočnému backendu (SQLite) `/search?q=Jozko` už premenovanú firmu „Benjamin“ nenájde, pod novým názvom '
              'áno. Nezmenené a nahlásené: príčina ostáva v dátach, takže e-mail o obnove hesla ešte oslovuje firmu starým názvom '
              '(nález 448), a vyhľadávanie v správach nájde firmu aj pod starým názvom (nález 447). Neoverené: PostgreSQL lokálne '
              '(CI), skutočný iPhone. Ručný test: krok 39 manuálu po zlúčení a nasadení.'
              ' ZLÚČENÉ (PR #375, 20. 12. 2026 o 10:23 UTC, merge `72feacd4`).'
              ' RUČNÝ TEST MAJITEĽA (20. 12. 2026): prešiel.'),
    dict(n=441, vetva='K91', pr='#375', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K91, čaká na zlúčenie). Oprava čítania podľa R133 (variant A), bez zmeny ukladania a bez zásahu do '
              'existujúcich údajov. Príčina: `user_term_q` v `backend/accounts/views/search_word_groups.py` porovnával len '
              '`first_name`, `last_name`, mesto a okres, takže sa firma v Nástenke nenašla podľa názvu firmy (`company_name`). '
              'Pozorovanie majiteľa „nový názov sa nenájde ani po obnovení stránky, pôvodný áno“ zodpovedá presne panelu Vyhľadávanie '
              'v Nástenke (na mobile stránka `/dashboard/search`, rovnaký koncový bod); stránka `/search` nový názov našla od '
              'začiatku (nález 440). Oprava: nové predikáty `company_with_name_q` (firma s neprázdnym `company_name`) a '
              '`user_name_term_q` (firma s názvom sa hľadá podľa `company_name`, osoba a staršia firma bez názvu podľa `first_name` a '
              '`last_name` ako doteraz, bez ohľadu na veľkosť písmen a diakritiku); `user_term_q` ich skladá s mestom a okresom '
              '(commit `f5fa2de3`). Relevancia v `backend/accounts/views/dashboard_views/search.py` hodnotí firmu s názvom podľa '
              '`company_name` rovnako ako osobu podľa mena (zhoda dostane 2, mesto a okres 1) a zastaraný `first_name` firmy sa '
              'nečíta (commit `6eeb83a4`). Testy: nový súbor `backend/accounts/test/test_user_search_company_name.py` (18 testov '
              'spolu s nálezom 440: skutočné premenovanie firmy cez úpravu profilu, nový názov sa nájde a starý nie, hľadanie bez '
              'diakritiky a podľa časti viacslovného názvu, osoba a staršia firma bez názvu ako doteraz, osoba prepnutá na firmu a '
              'premenovaná, mesto, poradie výsledkov). Overenie (R103): 13 zámerných zásahov do backendového kódu hľadania a správ '
              '(M1–M4, R1–R3, G1–G4, U1–U2) zachytili testy všetky; existujúce testy vyhľadávania (78 a 251) a správ (122) prešli; '
              'celý backendový beh 3340 prešlo a 24 preskočených; `ruff` bez chyby; v Chromiu proti skutočnému backendu (SQLite) '
              'panel Nástenky na počítači aj stránka `/dashboard/search` v mobilnom okne 390 px nájdu firmu „Benjamin“ pod novým '
              'názvom a pod pôvodným („Jozko“) nie, pri troch divákoch. Nezmenené a nahlásené: príčina ostáva v dátach (nález 448), v '
              'správach sa premenovaná firma stále nájde aj pod starým názvom (nález 447). Neoverené: PostgreSQL lokálne (beží v CI '
              'po otvorení PR), skutočný iPhone. Ručný test: krok 39 manuálu po zlúčení a nasadení.'
              ' ZLÚČENÉ (PR #375, 20. 12. 2026 o 10:23 UTC, merge `72feacd4`).'
              ' RUČNÝ TEST MAJITEĽA (20. 12. 2026): prešiel.'),
    dict(n=442, vetva='K91', pr='#375', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K91, čaká na zlúčenie). Oprava zdroja iniciál podľa R133 (variant A), bez plošnej zmeny vzhľadu: pravidlo '
              'písmen ostalo, zmenil sa len zdroj mena pri firme. Príčina: `UserAvatar.tsx` skladal iniciály a `alt` fotky z '
              '`first_name` a `last_name` aj pri firme, takže po premenovaní firmy ostali staré iniciály (napr. „TE“ vedľa mena '
              '„Martin“); interné `username` s tým nesúvisí (avatar ho nepoužíva). Oprava: nový súbor '
              '`frontend/src/lib/profileInitials.ts` s funkciou `getProfileInitials(user)` (firma s neprázdnym `company_name` berie '
              'prvé dve písmená prvého slova názvu firmy, ostatní meno a priezvisko ako doteraz, záložne prvé písmeno e-mailu alebo '
              'U) a `UserAvatar.tsx` ju volá a skladá `alt` cez `getProfileDisplayName` (commity `ef583d88` a `f76a68e1`); rovnaký '
              '`alt` má zväčšená fotka cudzieho profilu v `SearchUserProfileModule.tsx` (commit `da3b6ee7`). Testy: '
              '`frontend/src/lib/__tests__/profileInitials.test.ts` (18), `profile/__tests__/UserAvatar.zobrazovaneMeno.test.tsx` (10) '
              'a `search/SearchUserProfileModule.altFotky.test.tsx` (5); existujúci `UserAvatar.test.tsx` ostal nezmenený a '
              'prechádza. Overenie (R103): 12 zámerných zásahov (F1–F6 a U1–U6) zachytili testy všetky; celý Jest 871 súborov a 15 '
              '315 testov prešlo; `tsc`, ESLint a kontroly prekladov bez chyby, `next build` prešiel; v Chromiu proti skutočnému '
              'backendu (počítač 1280 px aj mobil 390 px): firemný účet po premenovaní, osobný účet, prepnutie osoba → firma, '
              'premenovanie a späť firma → osoba, vlastný aj cudzí profil: iniciály vždy zodpovedajú zobrazovanému menu a nenasledujú '
              'zastaraný `first_name`. R126 (avatar, firma aj osoba, počítač aj mobil, svetlý aj tmavý režim): šesť kontrol '
              'nenájdených, nič sa neopravovalo (kruh 144 a 96 px rovnaký, text vycentrovaný, najširšie „WW“ sa zmestí, kontrast 4,56 '
              ': 1; tmavý variant avatara neexistuje, v tmavom režime je rovnaký ako predtým). Nahlásené, nemenené: šesť rôznych '
              'pravidiel iniciál v aplikácii (nález 443, vzhľad, R49) a `HeaderCard` v úprave profilu ukazuje avatar z uloženého '
              'účtu, nie z rozpísaných zmien (pôvodné správanie). Neoverené: skutočný iPhone a `alt` skutočne nahranej fotky v živom '
              'rozhraní (len testy Jestu). Ručný test: krok 39 manuálu po zlúčení a nasadení.'
              ' ZLÚČENÉ (PR #375, 20. 12. 2026 o 10:23 UTC, merge `72feacd4`).'
              ' RUČNÝ TEST MAJITEĽA (20. 12. 2026): prešiel.'),
    dict(n=444, vetva='K91', pr='#375', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K91, čaká na zlúčenie). Z vyhľadávania v správach sa odstránila zhoda podľa interného `username` (pri účte cez '
              'Google je to časť e-mailu pred zavináčom), v súlade s R132 a nálezom 435: z výberu členov skupiny '
              '(`backend/messaging/api/group_candidates.py`; radenie výsledkov už nejde podľa `username`, ale podľa `id`) a zo '
              'zoznamu konverzácií (`backend/messaging/api/conversation_search.py`). Hodnota `username` sa v odpovedi ďalej vracia '
              '(serializér ju používa), rozhranie správ ju nezobrazuje, takže používateľovi nezmizne žiadna zhoda, ktorú by poznal z '
              'obrazovky. Zhoda podľa mena, priezviska a názvu firmy ostala ako predtým (jej nedostatok je v nálezoch 447 a 448). '
              'Commit `0b9d8bce`. Testy: nový súbor `backend/tests/test_messaging_search_username.py` (7 testov: vo výbere členov '
              'skupiny ani zoznam konverzácií nenájde účet podľa `username`, vo výbere ani podľa časti e-mailu; meno a priezvisko a '
              'názov firmy účet nájdu ako doteraz). Overenie (R103): zámerné zásahy U1–U2 (vrátenie zhody podľa `username` na oboch '
              'miestach) zachytili testy; existujúce testy správ (122) prešli; celý backendový beh 3340 prešlo a 24 preskočených; '
              '`ruff` bez chyby. Neoverené: správy v prehliadači v tomto kole nie, PostgreSQL lokálne (CI). Ručný test: krok 39 '
              'manuálu po zlúčení a nasadení.'
              ' ZLÚČENÉ (PR #375, 20. 12. 2026 o 10:23 UTC, merge `72feacd4`).'
              ' RUČNÝ TEST MAJITEĽA (20. 12. 2026): prešiel.'),
    dict(n=239, vetva='K91', pr='#375', zlucene=True,
         text='HOTOVÉ (K91, čaká na zlúčenie). Zmazané tri nepoužívané komponenty profilu a ich testy so súhlasom majiteľa (R133): '
              '`frontend/src/components/dashboard/modules/ProfileEditForm.tsx` (432 r.), `modules/ProfileAvatar.tsx` (182 r.) a '
              '`modules/profile-edit/shared/AvatarActionsModal.tsx` (72 r.); testy `modules/__tests__/ProfileEditForm.test.tsx`, '
              '`ProfileEditForm.coverage.test.tsx`, `ProfileEditForm.extra.test.tsx`, `modules/__tests__/ProfileAvatar.test.tsx` a – '
              'nad rámec zoznamu v tomto náleze – `modules/profile/__tests__/ProfileAvatar.extra.test.tsx` (importoval '
              '`../../ProfileAvatar`; spolu 21 testov); z `frontend/jest.config.js` tri výnimky z pokrytia (`ProfileEditForm.tsx`, '
              '`modules/ProfileAvatar.tsx`, `AvatarActionsModal.tsx`). Nepoužívanosť overená: hľadanie celého slova názvu súboru v '
              '`frontend/src`, `frontend/e2e`, v konfiguráciách aj v celom repozitári (zhody len vo vlastných súboroch, ich testoch, '
              '`jest.config.js` a historickom dokumente `docs/SCROLL_RESET_ANALYSIS.md`; `AvatarActionsModal` importoval len '
              '`ProfileEditForm`). Commit `1c7c7fef` (1095 odstránených riadkov). Overenie (R103): `tsc` bez chyby; celý Jest 871 '
              'súborov a 15 315 testov prešlo; ESLint, kontroly prekladov a `next build` bez chyby. Ručný test netreba (zmazaný kód '
              'nemá správanie). Dopad na E2E: žiadny. Nahlásené, nemenené: po zmazaní ostali polia `profile-edit/fields/BioInput.tsx` '
              'a `ProfessionInput.tsx` bez importu, tri ďalšie len s testom a v `jest.config.js` neplatná výnimka (nález 445), a '
              'zatúlané súbory v koreni repozitára (nález 446).'
              ' ZLÚČENÉ (PR #375, 20. 12. 2026 o 10:23 UTC, merge `72feacd4`).'),
    dict(n=272, vetva='K92', pr='#376', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ: meno recenzenta v okne „Pridať recenziu" (RequestsDesktop.tsx, RequestsMobile.tsx) teraz berie zdieľaný '
              'pomocník getProfileDisplayName namiesto vlastného výpočtu z first_name/last_name s pádom na e-mail; firma a účet bez '
              'osobného mena tak dostanú company_name, resp. username, nie e-mail. Oba súbory ostali nad 500 riadkov, ale ich dĺžka '
              'klesla (výnimka dodržaná bez zvýšenia počtu riadkov). Pridaný test Requests.reviewerName.test.tsx (8 prípadov). Čaká '
              'na ručný test (krok 40).'
              ' ZLÚČENÉ (PR #376, 21. 12. 2026 o 08:12 UTC, merge `07fa1b7c`).'
              ' RUČNÝ TEST MAJITEĽA (21. 12. 2026): prešiel. Krok 40 (meno recenzenta v okne Pridať recenziu): prešlo na počítači aj na iPhone podľa správy majiteľa; ukázal sa aktuálny názov firmy namiesto e-mailu. Voliteľný scenár (recenzia osobného účtu bez vyplneného mena) sa samostatne nepotvrdil, nezapočítava sa.'),
    dict(n=447, vetva='K92', pr='#376', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ: company_with_name_q a user_name_term_q (search_word_groups.py) zovšeobecnené o voliteľné názvy polí; výber '
              'členov skupiny (group_candidates.py) aj vyhľadávanie v zozname konverzácií (conversation_search.py, cez existujúcu '
              'anotáciu other_user_type) teraz pri hľadaní rozlišujú typ účtu rovnako ako Nástenka, takže premenovaná firma sa už '
              'nenájde podľa zastaraného first_name. Rozšírený test test_messaging_search_username.py (4 nové prípady). Čaká na ručný '
              'test (krok 40).'
              ' ZLÚČENÉ (PR #376, 21. 12. 2026 o 08:12 UTC, merge `07fa1b7c`).'
              ' RUČNÝ TEST MAJITEĽA (21. 12. 2026): prešiel. Krok 40 (vyhľadávanie v správach po premenovaní firmy): prešlo; aktuálny názov firmy sa nájde v zozname konverzácií aj pri výbere členov skupiny, pôvodný názov sa už nenájde.'),
    dict(n=449, vetva='K92', pr='#376', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ: relevancia v Nástenke (search.py) počíta zhodu mena (first_name, last_name) aj lokality (location, district) '
              'rovnako bez ohľadu na diakritiku ako filter (accent_insensitive_contains_q, _build_accent_insensitive_pattern), nie '
              'cez icontains citlivý na diakritiku. Pridané 2 testy do test_user_search_company_name.py. Globálne hľadanie '
              '(search_global.py) ostáva mimo rozsahu (nález ho len zmapoval, neoveril). Čaká na ručný test (krok 40).'
              ' ZLÚČENÉ (PR #376, 21. 12. 2026 o 08:12 UTC, merge `07fa1b7c`).'
              ' RUČNÝ TEST MAJITEĽA (21. 12. 2026): prešiel. Krok 40 (relevancia bez diakritiky v Nástenke): prešlo na počítači aj na iPhone, obe časti: zhoda v mene má prednosť pred zhodou v lokalite, lokality s diakritikou a bez nej majú rovnakú relevanciu a poradie správne zohľadňuje čas úpravy.'),
    dict(n=445, vetva='K92', pr='#376', zlucene=True,
         text='HOTOVÉ: zmazané nepoužívané komponenty profile-edit/fields (BioInput, ProfessionInput, FullNameInput, LocationInput, '
              'WebsiteInput) a 3 testy v profileEdit.translations.test.tsx, ktoré ich používali; overené, že žiaden iný súbor ich '
              'neimportuje. Odstránené aj 2 osirelé preklady (profile.enterFullName, profile.enterLocation) zo všetkých 6 jazykov a 3 '
              'zastarané výnimky pokrytia v jest.config.js. Bez dopadu na správanie, ručne sa netestuje.'
              ' ZLÚČENÉ (PR #376, 21. 12. 2026 o 08:12 UTC, merge `07fa1b7c`).'),
    dict(n=446, vetva='K92', pr='#376', zlucene=True,
         text='HOTOVÉ: zmazaných 11 nepoužívaných ciest v koreni repozitára (app/globals.css, cd, git, main, out), 6 súborov pod '
              'components/dashboard) – overené, že na ne neodkazuje žiadny Dockerfile, docker-compose, Makefile ani iný konfiguračný '
              'súbor. Priečinky components/ a app/ v koreni repozitára už neexistujú. Bez dopadu na správanie, ručne sa netestuje.'
              ' ZLÚČENÉ (PR #376, 21. 12. 2026 o 08:12 UTC, merge `07fa1b7c`).'),
    dict(n=448, vetva='K92', pr='#376', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ: e-mail o obnove hesla (password_reset_email.py) teraz oslovuje podľa zdieľaného get_canonical_display_name '
              '(rovnaký pomocník ako inde v appke) – firma dostane aktuálny company_name namiesto zastaraného first_name, osoba meno '
              'aj priezvisko (rozhodnutie R138, zmena oproti doterajšiemu osloveniu len krstným menom). Účet bez mena naďalej dostáva '
              '„používateľ" (username sa do pozdravu zámerne nezavádza). Rozšírený test test_password_reset_email_meno.py (4 nové '
              'prípady). Bezpečnostná logika (overenie is_active, generovanie tokenu až pri odoslaní) nezmenená. Varianta B '
              '(zosúladenie first_name s company_name v databáze) zostáva mimo rozsahu, ako nález sám odporúča. Čaká na ručný test '
              '(krok 40).'
              ' ZLÚČENÉ (PR #376, 21. 12. 2026 o 08:12 UTC, merge `07fa1b7c`).'
              ' RUČNÝ TEST MAJITEĽA (21. 12. 2026): prešiel. Krok 40 (e-mail o obnove hesla): prešlo; správne oslovenie vo firemnom aj osobnom účte.'),
    dict(n=204, vetva='K93', pr='#377', zlucene=True,
         text='HOTOVÉ: nález sa označuje za hotový po overení (schválené majiteľom, R139 bod 4); kód sa v K93 nemenil, oprava je v '
              '`main` od 29. 11. 2026 (commit `49fce8f0`, nález 176 krok 4). Kľúč `profile.photoRemovedError` existuje vo všetkých '
              'šiestich katalógoch (sk, cs, de, en, hu, pl; neprázdne, šesť rôznych hodnôt). Jediné použitie v produkčnom kóde je '
              '`ProfileModule.tsx` r. 385 (v `catch` pri odstránení fotky cez `profilePhotoErrorMessage`), doslovný slovenský text '
              'ostal len ako záložný argument a iné doslovné znenie v produkčnom kóde už nie je (pôvodný `ProfileEditForm.tsx` je '
              'zmazaný nálezom 239). Overené: `npm run check:used-translation-keys` kód 0 (827 súborov, 1 500 použitých kľúčov, 0 '
              'chýbajúcich); Jest `ProfileModule.translations.test.tsx` a `ProfileModule.fotkaChybyKody.test.tsx` (2 súbory, 30 '
              'testov, `describe.each` cez šesť jazykov kontroluje aj hlášku pri zlyhaní odstránenia fotky). Ručne sa netestuje.'
              ' ZLÚČENÉ (PR #377, 21. 12. 2026 o 19:35 UTC, merge `58f13791`).'),
    dict(n=252, vetva='K93', pr='#377', zlucene=True,
         text='HOTOVÉ: zlyhané uloženie kroku mobilného sprievodcu sa už neopakuje bez konca. Príčina: efekt zosúladenia v '
              '`MobileOnboardingContext.tsx` po zlyhaní PATCH znovu nastavil ten istý stav a spustil sa nanovo (v skutočnom Chromiu '
              '124 neúspešných pokusov za 3 s). Oprava: nový hook `useMobileOnboardingReconcile.ts` si pamätá posledný pokus (odkiaľ, '
              'kam, režim úpravy profilu) a ten istý prechod po zlyhaní nezopakuje; pamäť aj počítadlo sa vynulujú udalosťou '
              '`online`, pri vypnutí a keď nie je čo zosúlaďovať, takže po obnovení pripojenia sa uloženie skúsi práve raz. Ak '
              'uspeje, sprievodca sa na profile ukáže; ak zlyhá znova, ostane na profile skrytý (krok `home`), kým nepríde nový '
              'podnet (ďalšia udalosť `online`, odchod z profilu a návrat alebo iný stav či režim úprav). Bez časovačov a bez '
              'opakovania bez konca. `MobileOnboardingContext.tsx` 661 → 660 riadkov '
              '(jednorazová výnimka z limitu 500 riadkov podľa R139, počet riadkov sa nezvýšil). Testy: 12 testov hooku a 5 testov s '
              'pravým providerom; skúšobné pokazenia hooku M1 až M11 všetky zachytené. Skutočný Chromium (mobil 390 × 844, skutočný '
              'backend): online ťuk na ikonu profilu = 1 PATCH a krok `profile_edit`; zlyhané uloženie = presne 1 pokus a žiadny '
              'ďalší za ďalšie 3 s, krok ostáva `home`; po výpadku a obnovení siete (jedna udalosť `online`) presne 1 nový PATCH a '
              'krok `profile_edit`. Ručne sa netestuje (R130, majiteľ v R139 žiada automatické overenie).'
              ' DODATOK PO KONTROLE PR 377 (CodeRabbit, commit `58de7fb9`): ak používateľ počas čakajúceho uloženia odišiel z profilu, '
              'vrátil sa a uloženie potom zlyhalo, pamäť pokusu ostala a sprievodca ostal na profile skrytý do ďalšieho odchodu a '
              'návratu. Oprava: pamäť sa zahodí pri každom odchode z profilu (mimo profilu sa nič nezosúlaďuje, opakovanie nehrozí) a '
              'návrat po zlyhaní spraví jeden nový pokus. Pridané 3 testy hooku (spolu 15) a 1 test s pravým providerom (spolu 6); pred '
              'opravou zlyhali 3 zo 4, päť skúšobných pokazení podmienky zachytených. V skutočnom Chromiu pôvodný kód 1 pokus a skrytý '
              'sprievodca, oprava 2 pokusy (1 zlyhaný, 1 úspešný) a viditeľný sprievodca.'
              ' DODATOK PO 2. KOLE KONTROLY PR 377 (CodeRabbit, commit `de1bd725`): po jednom zlyhaní PATCH pri serverovej chybe '
              'bez straty siete (prehliadač ostáva online, udalosť `online` nepríde) sa ten istý prechod nezopakuje a sprievodca '
              'ostane na profile skrytý, kým používateľ z profilu neodíde a nevráti sa (alebo sa nezmení stav či režim úprav). Je to '
              'zámerný kompromis, ktorý návrh opísal ako riziko variantu A (karta K93, časť 6.1) a ktorý majiteľ schválil v R139; '
              'samočinné opakovanie (napríklad pri návrate na kartu prehliadača) by bola zmena správania, preto o ňom rozhodol '
              'majiteľ samostatne: 21. 12. 2026 v R141 (možnosť A) ponechať súčasné správanie, samočinný nový pokus sa nepridáva.'
              ' ZLÚČENÉ (PR #377, 21. 12. 2026 o 19:35 UTC, merge `58f13791`).'),
    dict(n=174, vetva='K93', pr='#377', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ: v `OfferReviewsView.tsx` pri nedostupnom obsahu recenzií (404, 403 alebo odpoveď bez `reviewed_user_id`) '
              '`goToDashboardUnavailable` volá `router.replace` namiesto `push`, takže tlačidlo Späť nevráti na adresu recenzií a '
              'nezacyklí. Počet riadkov súboru sa nezvýšil (jednorazová výnimka z limitu 500 riadkov podľa R139; spolu s nálezom 450 '
              '682 → 678). Testy: upravený starý `OfferReviewsDeletedOffer.test.tsx` (kontroluje `replace` a že sa `push` nevolá) a '
              'nový `OfferReviewsView.nedostupnyObsah.test.tsx` (6 testov s modelom histórie push, replace a back; opakované Späť '
              'nikdy nepristane na adrese recenzií; úspešné presmerovanie na profil a existujúca ponuka históriu nemenia). Skúšobné '
              'pokazenia: `push` namiesto `replace` zhodí 7 testov z 18, odstránenie stráže zastaranej odpovede 1 test. Skutočný '
              'Chromium (počítač 1280 × 800, skutočný backend): s opravou dĺžka histórie 3 a prvé Späť vráti na predošlú stránku; '
              'pôvodný kód s `push`: dĺžka 4 a Späť dvakrát na `/dashboard`. Čaká na ručný test (krok 41).'
              ' ZLÚČENÉ (PR #377, 21. 12. 2026 o 19:35 UTC, merge `58f13791`).'
              ' RUČNÝ TEST MAJITEĽA (21. 12. 2026): prešiel.'),
    dict(n=450, vetva='K93', pr='#377', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ: meno recenzenta v `OfferReviewsView.tsx` (`reviewerName`) sa berie z `getProfileDisplayName` '
              '(`lib/profileDisplayName.ts`) podľa typu účtu: osobný účet meno a priezvisko, firemný `company_name`, v oboch '
              'prípadoch záloha používateľské meno; e-mail účtu sa ako záloha už nepoužije (ak sa používateľské meno náhodou rovná '
              'e-mailu, ukáže sa ako používateľské meno, lebo registrácia to nezakazuje). ZMENA SPRÁVANIA: firemný účet s prázdnym '
              'názvom firmy ukáže používateľské meno (rovnako ako profil), nie osobné meno ani e-mail. Zmena má 4 riadky, súbor 682 → 678 '
              '(výnimka podľa R139, počet riadkov sa nezvýšil). Nový test `OfferReviewsView.reviewerName.test.tsx` (19 testov). '
              'Skúšobné pokazenia: pôvodný kód zhodí 10 testov z 19, vynechanie `accountType` 3, záloha e-mailom 1, `useMemo` bez '
              '`accountType` 1. Skutočný Chromium (počítač, skutočný backend; príznak `can_review` vynútený len v prehliadači, '
              'uzavretý obchod sa nevytváral): osobný účet bez mena ukáže používateľské meno, osobný s menom, firma s názvom '
              'aj firma bez názvu sú v poriadku; pôvodný kód ukázal e-mail. Skúšané konto má používateľské meno bez `@`, odlišné od '
              'e-mailu, takže výsledok je jednoznačný; konto s menom rovným e-mailu by chybu nerozlíšilo, preto to krok 41 manuálu '
              'ošetruje výslovne. Čaká na ručný test (krok 41).'
              ' ZLÚČENÉ (PR #377, 21. 12. 2026 o 19:35 UTC, merge `58f13791`).'
              ' RUČNÝ TEST MAJITEĽA (21. 12. 2026): prešiel.'),
    dict(n=348, vetva='K93', pr='#377', zlucene=True,
         text='HOTOVÉ: recenzia bez ponuky (ponuka zmazaná) hodnoteného používateľa, ktorý je neaktívny alebo nemá verejný profil, je '
              'skrytá aj pri priamom prístupe (`review_hidden_from_user` v `accounts/services/offer_visibility.py`, vetva '
              '`offer=None`; lajk recenzie sa tak odmietne ako 404). Nový test `test_orphaned_review_inactive_user.py` (13 testov; '
              'pred opravou 7 zlyhalo), 103 súvisiacich starých testov prešlo, 3 skúšobné pokazenia zachytené, `ruff` a `black` '
              'čisté. Ručne sa netestuje (R130).'
              ' ZLÚČENÉ (PR #377, 21. 12. 2026 o 19:35 UTC, merge `58f13791`).'),
    dict(n=193, vetva='K93', pr='#377', zlucene=True,
         text='HOTOVÉ: doplnené serverové testy BMP a TIFF pri nahrávaní obrázkov do portfólia '
              '(`portfolio/test/test_portfolio_image_formats.py`) a príspevkov Nástenky '
              '(`accounts/test/test_feed_post_image_formats.py`), po 15 testov v každom súbore (spolu 30). Server BMP ani TIFF '
              'neprijal, takže sa pravidlá prijímania formátov nemenili a zastavenie podľa R139 (bod 6) nebolo potrebné. 4 skúšobné '
              'pokazenia (A až D) zachytené, `ruff` a `black` čisté. NEOBJASNENÉ: pôvodný súbor majiteľa (`….png.bmp`, 7. 11. 2026) '
              'sa po obnovení zobrazoval, čo tieto testy nevysvetľujú. Prekódovanie vo frontende to nie je (overené čítaním kódu: '
              '`materializeUploadFiles.ts` ponecháva názov aj typ súboru a v zdrojoch nie je `toBlob` ani canvas). Klient Nástenky '
              'odmieta `.bmp` už pri výbere (`isAllowedFeedImageName`), pri portfóliu ho odmieta server pri `upload-init`. Priamy '
              'nahrávací endpoint pre portfólio ani Nástenku neexistuje (`local-upload` je vývojový cieľ s rovnakým zoznamom prípon, '
              'obsah kontroluje až `upload-complete`). Ostáva nevysvetlené, čo sa 7. 11. skutočne nahralo (iné miesto, napríklad fotka '
              'ponuky, alebo iný súbor); voliteľne sa dá overiť v kroku 41 (sieťový panel). Ručný test nie je povinný (R130).'
              ' ZLÚČENÉ (PR #377, 21. 12. 2026 o 19:35 UTC, merge `58f13791`).'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
