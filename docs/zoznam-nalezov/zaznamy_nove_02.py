# -*- coding: utf-8 -*-
"""Nové otvorené nálezy zapísané skriptom `zapis.py novy` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `polozky_nove_k60.py`. Po oprave sa nález odstráni odtiaľto (`zapis.py hotove`) a zapíše do `zaznamy_hotove_NN.py`.
"""

from konstanty import A, EL, EM, ES, H, N, P, S_, V  # noqa: F401

NEW_ITEMS_ZAZNAMY = [
    dict(n=415, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='po oprave nálezu 411 ostali pokazené znaky v názvoch a popisoch dvoch modelov a dvoch migrácií (administrácia) a v '
                'komentároch dvoch súborov frontendu',
         what='Zistené pri oprave nálezu 411 (K76, agent, 6. 12. 2026), mimo rozsahu 411. Oprava 411 vrátila správny text odpovediam '
              'obľúbených, ktoré vidí používateľ. Pokazené znaky (UTF-8 prečítané ako cp1252 a uložené znova) ostali len v miestach, '
              'ktoré bežný používateľ nevidí: (a) `backend/accounts/models/reports.py` (10 riadkov: docstring, `verbose_name` a '
              '`__str__` modelu `FavoriteUser`), `backend/accounts/models/skills.py` (17 riadkov: `verbose_name` modelu projekcie '
              'vyhľadávania) a rovnaké `verbose_name` v migráciách `0054_dashboard_skill_search_projection.py` (17 riadkov) a '
              '`0058_favoriteuser.py` (5 riadkov): texty vidí len správca v Django administrácii; (b) komentáre (nie kód) v '
              '`frontend/src/components/dashboard/components/DashboardContent.tsx` (8 riadkov; súbor má 711 riadkov, nad 500 sa '
              'nemení) a v `frontend/src/components/dashboard/hooks/useDashboardRouteParams.ts` (1 riadok). Stráž '
              '`backend/accounts/test/test_zdrojove_subory_bez_pokazenych_znakov.py` ich zámerne toleruje s presným počtom riadkov '
              '(slovník `VYNIMKY`: 10, 17, 17 a 5), takže sa nezhoršia; pri oprave modelov počet klesne a test donúti výnimku '
              'upraviť. Stráž prehľadáva `backend` a katalógy prekladov, `frontend/src` nie. DÔKAZ: sken s rovnakým vzorom ako stráž '
              'cez `backend`, `frontend/src`, `frontend/public`, `frontend/scripts` a `docs` (6. 12. 2026) našiel okrem týchto '
              'súborov len texty, ktoré pokazené znaky citujú ako príklad (zoznam nálezov, karta K75, hotový záznam 408), a jeden '
              'popis testu o písmene s úvodzovkou (`swaply/test/test_name_validation_characters.py`, nie pokazenie). Súbor '
              '`reports.py` má navyše názvy bez diakritiky (napríklad r. 22, 30 a 44: „Nahlasena fotka ponuky“, „Nahlaseny pouzivatel '
              'avatara“, „Nahlasil“), ktoré tento nález nerieši; ďalšie takéto názvy som nehľadal.',
         note='JASNÉ (stav je overený skenom), dopad nízky: texty vidí len správca v administrácii a vývojár v komentároch. Zaradenie '
              'PO. NÁVRH: (1) v `reports.py` a `skills.py` nahradiť pokazené texty správnymi (len `verbose_name`, '
              '`verbose_name_plural`, docstringy a `__str__`; polia a tabuľky sa nemenia); (2) `python manage.py makemigrations '
              'accounts` vytvorí novú migráciu so zmenami `verbose_name`: skontrolovať, že obsahuje len zmeny názvov (žiadne '
              'pridanie, odstránenie ani zmena typu poľa, žiadne `RunSQL`), a že `backend/tests/test_migrations_up_to_date.py` '
              'prejde; pred zmenou spustiť `makemigrations --check --dry-run`, aby bolo jasné, že stav modelov je dnes voči migráciám '
              'čistý; migrácie 0054 a 0058 sa spätne nemenia (história) a ostanú v `VYNIMKY` stráže s počtom 17 a 5; (3) v stráži '
              'zmazať záznamy `accounts/models/reports.py` a `accounts/models/skills.py` z `VYNIMKY` (počet pokazených riadkov klesne '
              'na 0 a test to vyžaduje); (4) opraviť komentár v `useDashboardRouteParams.ts` (1 riadok, súbor má 85 riadkov); '
              '`DashboardContent.tsx` (711 riadkov) sa podľa pravidla 500 riadkov nemení a ostáva medzi súbormi nad 500 riadkov '
              '(TECH); (5) zvážiť rozšírenie stráže na `frontend/src` (súbory `.ts` a `.tsx`, jedna výnimka pre '
              '`DashboardContent.tsx` s počtom 8). Otázka pre majiteľa až pri oprave (R93): robiť novú migráciu len kvôli názvom v '
              'administrácii (A, odporúčam: malá migrácia bez zmeny schémy), alebo ponechať názvy modelov ako trvalú výnimku a '
              'opraviť len komentár (B). Zmena `verbose_name` nemení databázu (SQLite aj PostgreSQL), no migrácia sa pri nasadení '
              'spúšťa, preto ju má schváliť majiteľ. Súvisí: 411 (hotový), 385 (časť 5E). Odhad: nízky · S.',
         dec=None, src='oprava nálezu 411 (K76, agent, 6. 12. 2026)'),
    dict(n=433, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='`DashboardContent.tsx` (711 r.): štyri zdvojené `?? null` (r. 433, 434, 436, 441), ľavá strana už nemá typ '
                '`undefined`; súbor je nad limitom 500 riadkov',
         what='Zistil agent pri mapovaní nálezu 26 v K88 (16. 12. 2026, typová kontrola kompilátorom TypeScript): v '
              '`components/DashboardContent.tsx` sú štyri výrazy tvaru `a ?? b ?? null`, kde ľavá strana má typ `number | null` alebo '
              '`string | null` bez `undefined`, takže posledné `?? null` nič nerobí (r. 433 `initialOfferId ?? '
              'offerIdFromReviewsPath`, r. 434 `initialFeedPostId ?? feedPostIdFromPath`, r. 436 `initialPortfolioItemId ?? '
              'portfolioItemIdFromPath`, r. 441 `portfolioCreateOwnerIdentifierFromPath`). Rovnaký vzor v '
              '`useDashboardRouteParams.ts` r. 73 sa opravuje v K88 (nález 26).',
         note='JASNÉ, ale súbor má 711 riadkov (pravidlo 500 riadkov, TECH-zoznam), preto sa bez výnimky majiteľa nemení; v K88 ho '
              'majiteľ vylúčil (R130). Oprava je odstránenie štyroch `?? null` a overenie `tsc`; hodnota sa nemení, len sa zjednoduší '
              'kód. Najlepšie spolu s ďalšou úpravou tohto súboru alebo jeho rozdelením (TECH). Súvisí s 26 (K88) a 30 a 89 (mojibake '
              'v tom istom súbore).',
         dec=None, src='Mapovanie nálezu 26 v K88 (karta K88, časť 6.5, riadok g); schválené majiteľom 16. 12. 2026 (R130, bod 4)'),
    dict(n=434, bucket=A, imp=N, eff=EM, pkg='Upratovanie a architektúra',
         kratko='Testy (`*.test.ts`, `*.test.tsx`) sa nekontrolujú kompilátorom TypeScript nikde: `tsconfig.json` ich vylučuje, '
                '`@types/jest` chýba a CI to nerobí',
         what='Zistil agent v K88 (16. 12. 2026) pri pokuse skontrolovať typy nových testov. Žiadny test sa nekontroluje kompilátorom '
              'TypeScript: `frontend/tsconfig.json` ich vylučuje (`exclude`: `**/*.test.ts`, `**/*.test.tsx`, `**/*.test-utils.*`, '
              '`**/*.spec.*`), balík `@types/jest` nie je v `devDependencies` ani v `node_modules`, skript `lint` je len `eslint .` a '
              'CI (`deploy.yml`) spúšťa kontroly prekladov, celý Jest a `npm run build`, ktorý testy do kontroly typov nezahŕňa. Jest '
              'ich spúšťa cez `next/jest` (SWC), ktorý typy neskúma. Chyba typu v teste (zlý typ argumentu, chýbajúce pole v objekte, '
              'mock, ktorý po zmene typu v produkčnom kóde už nezodpovedá) preto neprejde žiadnou kontrolou a test môže byť zelený aj '
              's typovo nesprávnym vstupom. Rozsah existujúcich chýb v testoch (872 sád v poslednom behu) nie je známy: pokus o '
              'kontrolu s dočasnou konfiguráciou sa v K88 zastavil na chýbajúcich typoch Jestu a nič sa v repozitári nezmenilo.',
         note='NEJASNÉ: najprv treba zmerať rozsah. Návrh postupu: 1. samostatná konfigurácia TypeScriptu len pre testy a jednorazový '
              'beh na spočítanie chýb bez zmeny testov (`@types/jest` je zmena závislostí, samostatný commit); 2. podľa počtu chýb sa '
              'opýtať majiteľa (R93): opraviť všetky naraz, alebo zapnúť kontrolu len pre nové a zmenené testy; 3. až potom pridať '
              'krok do CI. Pri stovkách chýb nejde o zložitosť S. Nič z toho sa v K88 nerobilo.',
         dec=None, src='Zistenie agenta v K88 pri overovaní nálezov 22, 23, 24, 26, 3 a 432 (karta K88, časť 7); mimo schváleného rozsahu K88 (R130), preto len zapísané'),
    dict(n=436, bucket=A, imp=N, eff=ES, pkg='Navigácia – drobnosti',
         kratko='`DraftConversationHeader.tsx` otvára profil vlastným eventom namiesto spoločného `openUserProfile()`',
         what='Hlavička rozpísanej konverzácie (`messages/DraftConversationHeader.tsx`, `handleOpenProfile`) posiela priamo globálny '
              'event `goToUserProfile`, rovnako ako predtým `feed/FeedLikersDialog.tsx` (nález 256, opravené v K89). Chýba spoločné '
              '`openUserProfile()` z `feed/feedProfileNavigation.ts`, teda aj `preloadProfileAvatar(...)` – profil sa po kliku na '
              'meno/avatar v rozpísanej konverzácii otvára bez predhriateho avatara. `requestFeedReturnCapture(...)` tu prakticky nič '
              'nerieši (Nástenka v module správ nie je v DOM, žiadosť sa ticho stratí), ide len o chýbajúce predhriatie avatara.',
         note='Všimol agent (16. 12. 2026) pri hľadaní rovnakého vzoru inde počas kontroly po sebe (R103, bod 5) k nálezu 256/K89. '
              'Mimo schváleného rozsahu K89, preto neopravené v tejto vetve. Návrh: `handleOpenProfile` nech namiesto priameho eventu '
              'volá `openUserProfile({ id: targetUserId, slug: targetUserSlug, avatar_url: ... }, {})` – treba doplniť `avatarUrl` do '
              'vstupu (komponent ho už má v `avatarUrl` props, len ho zatiaľ nepoužíva pre preklik).',
         dec=None, src='Agent, 16. 12. 2026, pri R103 kontrole K89 (nález 256).'),
    dict(n=437, bucket=A, imp=N, eff=EM, pkg='Nástenka a zdieľanie',
         kratko='Návrat na Nástenku cez `openUserProfile` môže obnoviť zastaranú snímku – skôr viditeľné, medzičasom skryté/blokované '
                'príspevky ostanú zobrazené',
         what='Zistenie CodeRabbitu (PR #373, K89, kontrola po push `ab58b53`, 16. 12. 2026). Zdieľaný mechanizmus návratu na '
              'Nástenku (`feed/feedReturnState.ts`, `useFeedReturn.ts`, `useFeedInfiniteScroll.ts`): odchod cez '
              '`openUserProfile(...)` zavolá `requestFeedReturnCapture`, ktorý uloží AKTUÁLNY zoznam príspevkov (`getSnapshot`). Pri '
              'návrate `useFeedInfiniteScroll` (parameter `restore`) nasadí túto snímku namiesto nového dopytu na server. Ak sa počas '
              'neprítomnosti zmení viditeľnosť alebo blokovanie autora niektorého z UŽ zobrazených príspevkov, server by ho pri '
              'čerstvom dopyte (`visible_feed_posts`) vynechal – obnovená snímka ho ale ukáže ďalej, lebo server sa vôbec nepýta. '
              'Tlačidlo „Skontrolovať nové" (`refreshLatest`/`prependPosts`) rieši len PRVÚ stránku zhora, staršie už zobrazené karty '
              'neprekontroluje.',
         note='Všeobecná vlastnosť zdieľaného mechanizmu, nie chyba, ktorú K89 zaviedlo: rovnako sa správajú všetky doterajšie miesta '
              'volajúce `openUserProfile` (hlavička karty, zmienky v komentároch, prehliadač fotiek, zdieľaný/repost blok, mobilný '
              'detail – `FeedPostCardHeader.tsx`, `FeedPostTagsLine.tsx`, `FeedPostComments.tsx`, `FeedPhotoViewerChrome.tsx`, '
              '`FeedPostSharedBlock.tsx`, `FeedPostMobileDetail*.tsx`). Nález 256 (K89) podľa R131/R132 správne zjednotil '
              '`FeedLikersDialog.tsx` s týmto existujúcim vzorom – K89 preto správanie len rozšírilo na jedno ďalšie miesto, '
              'nespôsobilo ho. Oprava (napr. revalidácia viditeľnosti obnovených kariet pri návrate, alebo časovo obmedziť platnosť '
              'snímky) by zasiahla zdieľaný mechanizmus použitý na všetkých miestach naraz – mimo schváleného rozsahu K89.',
         dec=None, src='CodeRabbit, PR #373 (K89), kontrola po push `ab58b53`, 16. 12. 2026; overené agentom čítaním kódu (`FeedList.tsx`, `useFeedReturn.ts`, `useFeedInfiniteScroll.ts`).'),
    dict(n=438, bucket=A, imp=N, eff=EM, pkg='Nástenka a zdieľanie',
         kratko='`getSnapshot` môže pri súbežnom donačítaní uložiť nekonzistentný pár – starší zoznam so už novším kurzorom',
         what='Druhé zistenie CodeRabbitu v tej istej kontrole (PR #373, K89, `ab58b53`). V `useFeedInfiniteScroll.ts` (`loadMore`, '
              'r. 82-105) sa `nextUrlRef.current` zapíše synchrónne hneď po zavolaní `setPosts(...)`, kým samotný zoznam v stave (a '
              'teda aj v uzávierke, ktorú vracia `getSnapshot`) sa zmení až pri ďalšom vykreslení. Keby `requestFeedReturnCapture` '
              '(napr. klik na profil cez `openUserProfile`) zavolal `getSnapshot()` presne v tomto úzkom okne medzi zápisom '
              '`nextUrlRef` a commitom nového zoznamu, uložila by sa snímka so STARŠÍM zoznamom a NOVŠÍM kurzorom. Pri návrate by '
              '`restore` nasadil tento nekonzistentný pár – donačítaná stránka by sa stratila (kurzor už ukazuje za ňu, v zozname ale '
              'chýba).',
         note='Rovnako ako pri 437, ide o všeobecnú vlastnosť zdieľaného mechanizmu (zápis do ref je synchrónny, commit nového stavu '
              'nie), prítomnú už pri všetkých doterajších miestach volajúcich `openUserProfile` počas prebiehajúceho donačítania – '
              'K89 ju nezaviedlo, len rozšírilo na `FeedLikersDialog.tsx`. Ide o mimoriadne úzke okno (medzi zápisom do ref a '
              'commitom), bežným klikom prakticky nedosiahnuteľné – zhoduje sa s hodnotením CodeRabbitu (Trivial). Oprava (napr. '
              'kurzor držať v tom istom stave ako zoznam, nie v samostatnom ref) by zasiahla `useFeedInfiniteScroll` použitý na celej '
              'Nástenke – mimo schváleného rozsahu K89.',
         dec=None, src='CodeRabbit, PR #373 (K89), kontrola po push `ab58b53`, 16. 12. 2026; overené agentom čítaním kódu (`useFeedInfiniteScroll.ts`, r. 82-105).'),
    dict(n=443, bucket=A, imp=N, eff=EM, pkg='Profil a identita',
         kratko='Iniciály avatara sa v aplikácii skladajú šiestimi rôznymi pravidlami v asi 23 súboroch (rovnaké meno dá na rôznych '
                'miestach „MA“ aj „M“)',
         what='Pri mapovaní nálezu 442 (K91, 17. 12. 2026) sa našlo šesť rôznych algoritmov na výrobu iniciál a ďalší nepoužívaný. '
              '(1) `UserAvatar.tsx` (profil): obe mená -> prvé písmená, len krstné -> prvé dve písmená prvého slova, len priezvisko '
              '-> jedno písmeno, inak e-mail alebo U. (2) `shared/InitialsAvatar.tsx` (`getDisplayInitials`: prvé písmená prvých '
              'dvoch slov, pri jednom slove jedno písmeno, záložné U) s volaním z `FeedLikersDialog`, `SharedContentPreviewCard`, '
              '`FeedCommentItem`, `FeedPhotoViewerChrome`, `FeedPostMobileDetailHeader`, `FeedPostCardHeader` a rovnaký výsledok majú '
              'kópie v `SearchUsersResults.tsx`, `SearchOfferCardAuthorHeader.tsx`, `FavoritesModule.tsx`, `BlockedUsersModule.tsx` a '
              '`ProfileShareMessageCard.tsx`. (3) `requests/RequestMobileCard.tsx` a `RequestSummaryCard.tsx`: prvé písmeno prvého a '
              'POSLEDNÉHO slova, záložné „?“. (4) `reviews/addReviewModalShared.ts`, `ReviewCard.tsx`, `OfferReviewsMobile.tsx` (529 '
              'r.) a `notifications/NotificationItem.tsx`: pri dvoch a viac slovách prvé písmeno prvého a posledného, pri jednom '
              'slove prvé dve písmená, záložné „?“. (5) `modules/search/utils.ts` (`getUserInitials`, používa '
              '`search/components/SearchResults.tsx`): pri dvoch a viac slovách prvé písmená prvých dvoch slov, inak prvé dva znaky. '
              '(6) Jedno písmeno `(name || \'U\').slice(0, 1)` v správach: `ConversationDetailHeader`, `DraftConversationHeader`, '
              '`MessageRequestRow`, `ConversationMessageRow` (2 miesta), `GroupUserPicker`, `ConversationsListRow`, '
              '`GroupConversationAvatar` (záložné G), `GroupMembersList` a `MobileTopBar.tsx` (r. 270). (7) Nepoužívaný '
              '`modules/ProfileAvatar.tsx` (nález 239). Príklady: „Martin“ dá „MA“ v profile, recenziách, upozorneniach a výsledkoch '
              'v Nástenke, ale „M“ v Nástenke (príspevky), na stránke `/search`, v obľúbených, blokovaných, žiadostiach a správach; '
              '„Ján Peter Novák“ dá „JP“ alebo „JN“ podľa miesta.',
         note='JASNÉ, ale ide o vzhľad – zmena sa podľa R49 a R126 robí až po schválení majiteľa; zapísané len ako nález, nič sa '
              'nemení. Je nezávislý od opravy 442 (tá mení len ZDROJ písmen v `UserAvatar`, pravidlo nechá). Možnosti na rozhodnutie: '
              '(A) zjednotiť všetko na spoločnú funkciu podľa `getDisplayInitials` (jedno písmeno pri jednom slove) – zmení sa vzhľad '
              'na miestach, ktoré dnes ukazujú dve písmená; (B) zjednotiť na dnešné pravidlo profilu (dve písmená pri jednom slove) – '
              'zmení sa vzhľad v Nástenke, správach, obľúbených a blokovaných; (C) nechať, ako je (pravidlá sú aspoň v rámci jednej '
              'obrazovky konzistentné). Odporúčanie: A len ak majiteľ chce jedno pravidlo v celej aplikácii; inak C. Pri A alebo B '
              'ide asi o 23 súborov; nad 500 riadkov je z nich len `OfferReviewsMobile.tsx` (529 r.), takže spoločná funkcia by bola '
              'v novom súbore a pri tomto jednom súbore by bola potrebná výnimka z pravidla 500 riadkov (R93); `MobileTopBar.tsx` '
              '(463 r.) a `ConversationMessageRow.tsx` (452 r.) sú blízko limitu. Súvisí: 442, 239, 272. DOPLNENÉ pri kontrole PR #375 '
              '(17. 12. 2026): pravidlá (2) až (6) berú písmená po jednotkách UTF-16 (`slice`, `charAt`, `[0]`), takže pri názve, '
              'ktorý začína emoji alebo iným znakom mimo základnej roviny Unicode, ukážu len polovicu znaku (overené čítaním v '
              '`shared/InitialsAvatar.tsx`, `RequestMobileCard.tsx`, `reviews/addReviewModalShared.ts`, `NotificationItem.tsx` a '
              '`modules/search/utils.ts`; pri správach podľa zápisu vyššie). Profil to od K91 robí po bodoch kódu '
              '(`profileInitials.ts`, oprava pripomienky CodeRabbitu). Dosah je nízky: pri osobách validátor emoji v mene nepustí, '
              'pri firme sa názov s emoji uložiť dá. Pri možnosti A alebo B použiť rovnaký spôsob; pri C ostáva ako nízky dopad.',
         dec=None, src='Mapovanie nálezu 442 (K91), 17. 12. 2026; agent, čítanie kódu (zoznam súborov hľadaním vo `frontend/src`); '
                       'doplnené pri kontrole PR #375.'),
    dict(n=445, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='Po zmazaní ProfileEditForm.tsx (239) ostali dve polia profilu bez importu, tri majú len test a jest.config.js má '
                'výnimku na neexistujúci súbor',
         what='Po zmazaní nepoužívaného `ProfileEditForm.tsx` (nález 239, K91) ostali v '
              '`frontend/src/components/dashboard/modules/profile-edit/fields/` súbory, ktoré už nemá kto použiť. `BioInput.tsx` a '
              '`ProfessionInput.tsx` nemajú v `frontend/src` ani v `frontend/e2e` žiadneho importéra, ani produkčného, ani testového. '
              '`FullNameInput.tsx`, `LocationInput.tsx` a `WebsiteInput.tsx` importuje už len test '
              '`profile-edit/profileEdit.translations.test.tsx`. Živý formulár úpravy profilu na počítači používa iné súbory '
              '(`profile-edit/desktop/fields/*Field.tsx`). V `frontend/jest.config.js` navyše ostala výnimka z pokrytia na '
              'neexistujúci súbor `src/components/dashboard/modules/profile/ProfileAvatar.tsx` (z 35 výnimiek bez zástupných znakov '
              'je to jediná, ktorá neukazuje na existujúci súbor) a výnimky pre `FullNameInput.tsx` a `BioInput.tsx`.',
         note='JASNÉ – ZMAPOVANÉ (K91, 17. 12. 2026), kód sa nemenil. Nepoužívanosť je overená hľadaním celého slova názvu súboru v '
              '`frontend/src` a `frontend/e2e` po zmazaní komponentov z nálezu 239; dynamické importy ani názvy poskladané z reťazcov '
              'takéto hľadanie nezachytí, preto sa pri mazaní hľadanie zopakuje a spustí sa `tsc` a celý Jest. Test '
              '`profileEdit.translations.test.tsx` (225 r.) testuje aj živé komponenty (`HeaderCard`, `BusinessFieldsSection`, '
              '`FullNameField`, modálne okná), preto by sa z neho odstránili len tri testy, ktoré používajú `FullNameInput`, '
              '`LocationInput` a `WebsiteInput` (pole mena na mobile, pole lokality, pole webu), a ich importy. Z `jest.config.js` '
              'treba odstrániť výnimky pre `FullNameInput.tsx` a `BioInput.tsx` a neplatnú výnimku pre '
              '`modules/profile/ProfileAvatar.tsx`. Po zmazaní môžu osirieť aj preklady, ktoré tieto polia používali; kontrola '
              'prekladov hlási len chýbajúce kľúče, nie nepoužité, takže to treba overiť samostatne (`check:used-translation-keys`). '
              'Mazanie len s výslovným súhlasom majiteľa, rovnaký postup ako pri 239, 420 a 422. Dopad na E2E: žiadny (názvy týchto '
              'súborov sa v `frontend/e2e` nevyskytujú). Súvisí: 239 (príčina), 426 (ďalšie nepoužívané súbory portfólia).',
         dec=None, src='Mapovanie po oprave nálezu 239 (K91), 17. 12. 2026; agent, hľadanie importov celého slova v `frontend/src` a `frontend/e2e`.'),
    dict(n=446, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='V koreni repozitára sú sledované zatúlané súbory, ktoré nič nenačíta: `components/` (6 súborov), `app/globals.css`, '
                'prázdne `cd`, `git`, `main` a ďalšie',
         what='V koreni repozitára sú sledované súbory, ktoré s aplikáciou nesúvisia a nič ich nenačíta. (1) Adresár `components/` so '
              '6 súbormi: `dashboard/DashboardLayout.tsx` (100 r.), `dashboard/modules/ProfileEditFormDesktop.tsx` (41 r.), '
              '`dashboard/modules/ProfileEditFormDesktopLayout.tsx` (374 r.), '
              '`dashboard/modules/profile/ProfileAvatarActionsModal.tsx` (95 r.), `dashboard/modules/profile/ProfileDesktopView.tsx` '
              '(383 r.) a `dashboard/modules/useProfileEditFormDesktopLegacy.ts` (467 r.), a súbor `app/globals.css` (481 r.). '
              'Poslednú zmenu týchto ciest priniesol zlučovací commit PR #308 (21. 11. 2026). Štyri zo šiestich súborov sa líšia od '
              'súboru na rovnakej ceste vo `frontend/src/components/`, dva tam protipól nemajú. (2) Prázdne súbory `cd`, `git` a '
              '`main` (0 B) a súbor `out)` (52 B), ktoré vyzerajú ako stopa po omyle v príkazovom riadku. (3) Ďalšie súbory v koreni, '
              'ktorých použitie som neskúmal: `package-lock.json` (83 B; v koreni nie je `package.json`), `frontend-build.zip` (653 '
              'KB), dva archívy WinRAR, video `.mp4` (6,7 MB), `test-autosave.html`, `linecount.py` a `linecount_results.txt`, '
              '`subcategories_list.txt`, `DEPLOY_TRIGGER.txt`, `Dockerfile.backup` a staršie správy `.md` (napr. `CLEANUP_REPORT*.md` '
              'a `*429*.md`).',
         note='JASNÉ – ZMAPOVANÉ (K91, 17. 12. 2026), kód sa nemenil. Nepoužívanie je overené: v koreni nie je `package.json`, '
              '`tsconfig.json` ani konfigurácia Next.js, takže `components/` a `app/` sa nedajú zostaviť; v `Dockerfile*`, '
              '`docker-compose*`, `Makefile`, `Procfile` a súboroch `.yml`, `.yaml`, `.toml` a `.json` mimo `frontend/` sa na ne '
              'nikto neodvoláva (hľadanie v K91). Mýli pri hľadaní: pri overovaní nepoužívania v nálezoch 239 a 445 vrátilo hľadanie '
              'od koreňa aj cesty `./components/…`, ktoré treba odlíšiť od `frontend/src/components/…`. Oprava je len mazanie '
              'sledovaných súborov (`git rm`), aplikácia a testy sa nemenia. Rozhodnutie podľa R93 pri oprave: A – zmazať len '
              '`components/`, `app/globals.css` a prázdne súbory `cd`, `git`, `main` a `out)` (odporúčam); B – prejsť aj zvyšok '
              'koreňa po jednom súbore (niektoré správy, archívy a `Dockerfile.backup` môžu byť zámerná záloha alebo dokumentácia); C '
              '– nechať. Mazanie len s výslovným súhlasom majiteľa. Súvisí: 239 a 445 (nepoužívaný kód okolo úpravy profilu).',
         dec=None, src='Mapovanie po oprave nálezu 239 (K91), 17. 12. 2026; agent, `git ls-files` v koreni repozitára a hľadanie odkazov v konfigurácii.'),
    dict(n=447, bucket=A, imp=S_, eff=ES, pkg='Vyhľadávanie a Sledovania',
         kratko='Vyhľadávanie v správach (výber členov skupiny, zoznam konverzácií) nájde premenovanú firmu aj pod starým názvom a '
                'osobu aj podľa pozostatku company_name',
         what='Vyhľadávanie v správach nepozná typ účtu: pri každom používateľovi porovnáva `first_name`, `last_name` aj '
              '`company_name`. Platí to pre výber členov skupiny (`backend/messaging/api/group_candidates.py`, '
              '`_candidate_queryset_for_search`) aj pre hľadanie v zozname konverzácií '
              '(`backend/messaging/api/conversation_search.py`, `apply_conversation_list_search`; hodnoty dopĺňa '
              '`view_helpers_conversations.py`). Po oprave 440 a 441 (K91), po ktorej Nástenka a stránka `/search` hľadajú firmu '
              'podľa aktuálneho názvu, to znamená: (1) premenovaná firma sa v správach nájde aj pod starým názvom, lebo `first_name` '
              'ostáva starý (príčina je v nálezoch 440 a 448); (2) osoba, ktorej účet bol predtým firemný, môže mať v `company_name` '
              'pozostatok a v správach sa nájde aj podľa neho.',
         note='JASNÉ – ZMAPOVANÉ (K91, 17. 12. 2026), kód sa nemenil; zistené čítaním kódu oboch funkcií, správy som v prehliadači '
              'neskúšal. V rozpore s princípom R132 (vyhľadávanie pracuje s aktuálnymi verejnými údajmi, nie s historickými menami), '
              'preto v karte K91 nebol zaradený do dávky (R133 schválila len čítaciu opravu Nástenky a `/search`). Možnosti pri '
              'oprave (R93): A – použiť pri výbere členov skupiny rovnaký predikát ako Nástenka (`user_name_term_q` zo '
              '`search_word_groups.py`) a do anotácií zoznamu konverzácií doplniť typ druhého účastníka (`other_user_user_type`) s '
              'rovnakým pravidlom (odporúčam; čítacia oprava bez zásahu do údajov, backendové testy podľa vzoru K91); B – riešiť až '
              'zápisom (nález 448: po zosúladení `first_name` s `company_name` by firma pod starým názvom zmizla aj v správach, ale '
              'len pre účty, ktoré sa po oprave upravia, alebo po jednorazovom príkaze na dátach); C – nechať. Rozhranie správ sa '
              'nemení. Súvisí: 440, 441, 444 (správy, K91), 448 (príčina).',
         dec=None, src='Mapovanie nálezov 440 a 444 (K91), 17. 12. 2026; agent, čítanie `group_candidates.py`, `conversation_search.py` a `view_helpers_conversations.py`.'),
    dict(n=448, bucket=A, imp=N, eff=EM, pkg='Profil a identita',
         kratko='Pri premenovaní firmy ostáva v databáze starý `first_name`: e-mail o obnove hesla osloví firmu starým názvom a príkaz '
                '`normalize_profile_names` ho len hlási',
         what='Zápisová strana nálezu 440 sa v K91 neriešila (R133: variant A, oprava čítania, bez zásahu do údajov). Pri úprave '
              'firmy `normalize_profile_name_fields` (`backend/accounts/name_normalization.py`) ponechá existujúci `first_name` '
              '(`first or canonical_company_name`) a frontend (`buildPatchPayload` v '
              '`frontend/src/components/dashboard/modules/profile/profilePatch.ts`) pri firme `first_name` ani `last_name` neposiela, '
              'takže po premenovaní firmy ostane v `first_name` starý názov, kým ho niekto výslovne nezmení. Čítacia oprava K91 '
              'zabezpečila, že vyhľadávanie, iniciály avatara a popis fotky berú meno podľa typu účtu. Zostávajú miesta, ktoré '
              '`first_name` firmy čítajú priamo: (1) e-mail o obnove hesla oslovuje firmu `user.first_name or "používateľ"` '
              '(`backend/accounts/services/password_reset_email.py`, r. 117), teda starým názvom; (2) vyhľadávanie v správach (nález '
              '447); (3) príkaz `normalize_profile_names` takú firmu len hlási ako konflikt `first_name` ≠ `company_name` a '
              'neopravuje ju (`backend/accounts/management/commands/normalize_profile_names.py`).',
         note='JASNÉ – ZMAPOVANÉ (K91, 17. 12. 2026), kód sa nemenil. Príčina nálezov 440, 441 a 442 sa v K91 odstránila len na '
              'strane čítania (R133, variant A); tento nález eviduje zápisovú stranu, ktorú majiteľ nezaradil. Overené jednorazovým '
              'backendovým testom nad skutočnou cestou úpravy profilu (nezapísaný do repozitára): po premenovaní firmy „Stary“ na '
              '„Novy“ vráti API `first_name` „Stary“ a `company_name` „Novy“. Pri zmene typu účtu z osoby na firmu sa krstné meno '
              'zámerne ponechá (`carry_display_name_on_type_switch`, chránené testami s návratom späť), takže aj tam `first_name` '
              'nezodpovedá `company_name`. Možnosti pri oprave (R93): A – opraviť len e-mail o obnove hesla (oslovenie podľa typu '
              'účtu cez `get_canonical_display_name`); je to zmena obsahu e-mailu, preto ju treba schváliť; B – oprava zápisu: pri '
              'úprave firmy zosúladiť `first_name` s `company_name` a jednorazový príkaz na existujúce riadky; dotýka sa prepínania '
              'osoba ↔ firma a produkčných dát (záloha, suchý beh, spustenie majiteľom); C – nechať, kým čítacia oprava stačí. '
              'Odporúčanie: A spolu s 447; B až keď vznikne ďalší dôvod čítať `first_name` firmy. Súvisí: 440, 441, 442 (K91), 447.',
         dec=None, src='Mapovanie nálezov 440 a 442 (K91), 17. 12. 2026; agent, čítanie kódu a jednorazový backendový test (nezapísaný).'),
    dict(n=449, bucket=A, imp=N, eff=ES, pkg='Vyhľadávanie a Sledovania',
         kratko='Poradie osôb v Nástenke: zhoda v mene, meste a okrese sa pri hľadaní bez diakritiky nepočíta do relevancie, hoci ju '
                'filter nájde (osoba „Žofia“ je pri „Zofia“ za účtom s mestom „Zofiaville“)',
         what='Výpočet `relevance` v Nástenke (`backend/accounts/views/dashboard_views/search.py`) porovnáva meno osoby '
              '(`first_name`, `last_name`) a mesto a okres (`location`, `district`) cez `__icontains`, ktoré je citlivé na '
              'diakritiku. Filter toho istého hľadania (`user_term_q` v `search_word_groups.py`) je bez ohľadu na diakritiku: pre '
              'meno používa `accent_insensitive_contains_q`, pre mesto a okres vzor `iregex`. Osoba, ktorá sa pri zápise bez '
              'diakritiky nájde, preto dostane relevanciu 0 a predbehne ju účet, ktorý sa zhoduje len v meste alebo okrese '
              '(relevancia 1). Jednorazový test nad skutočným koncovým bodom (SQLite): osoba „Žofia Biela“ a účet s mestom '
              '„Zofiaville“; hľadanie „Zofia“ vráti najprv účet s mestom a potom osobu, hľadanie „Žofia“ vráti osobu. Na `main` bolo '
              'správanie rovnaké: výpočet relevancie osôb sa v K91 nemenil, pribudla len podmienka typu účtu. Firma s názvom sa po '
              'oprave kontroly PR #375 hodnotí už bez ohľadu na diakritiku (`accent_insensitive_contains_q("company_name", …)`), '
              'osoby, mesto a okres nie. Nepreskúmané (neoverené): relevancia v globálnom hľadaní (`search_global.py`) používa vzor '
              '`iregex` s vlastnou mapou diakritiky (nie `unaccent`), takže sa pri písmenách mimo tejto mapy môže líšiť od filtra.',
         note='JASNÉ – ZMAPOVANÉ (K91, kontrola PR #375, 17. 12. 2026), kód sa nemení; zistené pri oprave pripomienky CodeRabbitu k '
              'firme (R122: čo je mimo zadanej úlohy, len nahlásiť). Možnosti pri oprave (R93): A – pre `first_name`, `last_name`, '
              '`location` a `district` použiť tie isté funkcie ako filter, takže relevancia a filter sa zhodujú; test s osobou '
              '„Žofia“ a mestom „Zofiaville“ podľa vzoru z K91 (odporúčam; mení sa len poradie výsledkov v prospech správnych zhôd, '
              'vzhľad sa nemení); B – nechať. Pri A treba overiť výkon na PostgreSQL (`unaccent` vo výraze `CASE` pre každý riadok '
              'filtra) a zvážiť aj globálne hľadanie. Súvisí: 441 (firma), 435 (relevancia podľa aktuálneho mena).',
         dec=None, src='Kontrola PR #375 (CodeRabbit, `search.py`), 17. 12. 2026; agent, čítanie kódu, `git show 2ad9880:…/search.py` a jednorazový test (nezapísaný).'),
]
