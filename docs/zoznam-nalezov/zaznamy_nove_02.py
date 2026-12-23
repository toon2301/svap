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
    dict(n=451, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='nepoužívaný komponent `ProfileCard.tsx` (importuje ho len jeho test); `UserInfo.tsx` sa používa inde, takže ostáva',
         what='Agent pri mapovaní K93 (21. 12. 2026) overil čítaním importov, že '
              '`frontend/src/components/dashboard/modules/profile/ProfileCard.tsx` sa v aplikácii nikde neimportuje; importuje ho len '
              'jeho test `__tests__/ProfileCard.test.tsx`. `UserInfo.tsx`, ktorý `ProfileCard` volá, sa používa aj inde '
              '(`ProfileMobileView.tsx` r. 692 a `ProfileDesktopView.tsx` r. 184), takže ostáva. Tvrdenie agenta z K91 (karta '
              '`K91_zapis_K90.md`, časť o nahlásených veciach), že `UserInfo.tsx` používa len `ProfileCard.tsx` a jeho test, bolo '
              'nesprávne a týmto sa opravuje.',
         note='Rovnaký druh čistého mazania ako 239 a 445: zmazať `ProfileCard.tsx` a `ProfileCard.test.tsx`, overiť grepom, že ich '
              'nič iné neimportuje, a spustiť Jest, `tsc` a ESLint. Bez dopadu na správanie, ručne sa netestuje. Je to len zápis (21. '
              '12. 2026), neopravuje sa; mazanie sledovaných súborov vyžaduje súhlas majiteľa (rovnako ako pri 239 a 445). Majiteľ sa '
              'k zápisu tohto nálezu v K91 nevyjadril, preto sa zapísal až teraz.',
         dec=None, src='Agent, mapovanie K93 (21. 12. 2026): grep importov `ProfileCard` a `UserInfo` vo `frontend/src`; pôvodne nahlásené v K91.'),
    dict(n=452, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='tlačidlo „Skúsiť znova“ pri fotke portfólia, ktorú klient sám zamietol (zlý typ alebo veľkosť), pošle súbor zbytočne '
                'na server',
         what='Agent pri kontrole PR #377 (21. 12. 2026) čítaním kódu zistil: `usePortfolioImageUploadQueue.ts` (`uploadFiles`) '
              'zamietne súbor so zlým typom (`isSupportedImageFile`) alebo nad limit veľkosti (`PORTFOLIO_IMAGE_MAX_BYTES`) hneď, '
              'vloží ho do rady so stavom `failed`, s hláškou (`portfolio.invalidPhotoType`, `portfolio.photoTooLarge`) a s lokálnym '
              'náhľadom. `PortfolioImageUploadItem.tsx` ukáže pri každej položke `failed` tlačidlo „Skúsiť znova“ a `retryUpload` ju '
              'bez ohľadu na dôvod pošle cez `uploadOne` na server (`upload-init`). Server BMP a TIFF odmietne podľa prípony (HTTP '
              '400, serverové testy K93, nález 193) a veľkosť nad limit odmietne tiež už pri `upload-init` '
              '(`portfolio/image_views.py`, `_validate_upload_metadata`), takže dôsledkom je zbytočná požiadavka a nová chybová '
              'hláška, nie uloženie zlého súboru. Týka sa galérie existujúcej položky portfólia (`PortfolioImageGallery.tsx`) a '
              'mobilného editora fotiek (`PortfolioMobilePhotoEditor.tsx`); formulár novej položky (`PortfolioCreatePhotoPicker.tsx`) '
              'a príspevok Nástenky (`pickFeedImages.ts`) zamietnutý súbor do zoznamu nepridajú.',
         note='Dopad je nízky: server je poistka a nič sa neuloží. Možnosti: A) tlačidlo „Skúsiť znova“ ukázať len pri zlyhaní '
              'nahrávania (nie pri zamietnutí klientom), B) nechať a zdokumentovať, C) zamietnutú položku do rady vôbec nepridávať '
              '(ako pri novej položke); C mení vzhľad zoznamu (R49) a vyžaduje schválenie majiteľa. Je to len zápis, neopravuje sa. '
              'Súvisí: 193 (testy BMP a TIFF), krok 41 manuálu (opisuje toto správanie).',
         dec=None, src='Agent, kontrola PR #377 (2. kolo, 21. 12. 2026): čítanie `usePortfolioImageUploadQueue.ts`, `PortfolioImageUploadItem.tsx` a `portfolio/image_views.py`.'),
    dict(n=454, bucket=P, imp=S_, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='Zastaraná auth cache po deaktivácii môže krátko obnoviť prístup (TOCTOU)',
         what='accounts/authentication_helpers.py (invalidate_user_auth_cache, warm_user_auth_cache) a accounts/authentication.py '
              '(cache-miss vetva, riadky ~153-192): invalidácia cache pri deaktivácii (transaction.on_commit) a jej opätovné '
              'naplnenie pri cache-miss inej, súbežnej požiadavky sú dve nezávislé operácie bez verzovania/zámku (CWE-367, TOCTOU). '
              'Ak súbežný request prečíta z DB ešte nepotvrdený starý stav (is_active=True, legálne pod READ COMMITTED pred commitom '
              'deaktivujúcej transakcie) a jeho cache.set() prebehne AŽ PO cache.delete() z on_commit hooku, cache ostane nesprávne '
              '\'aktívna\' až do TTL (predvolene 24h). Naviac schedule_deactivation_side_effects registruje cache invalidáciu a '
              'force_logout ako dve samostatné on_commit hooky (K94, nález 349) – samostatný callback zabezpečí POKUS o odoslanie '
              'force_logout aj keby cache invalidácia zlyhala (nie zaručené odoslanie: group_send môže zlyhať, ak chýba channel '
              'layer alebo sa odoslanie nepodarí – realtime.py); poradie pokusov nie je potvrdenie výsledku. Dôsledok: zariadenie '
              's ešte platným '
              '(nezablacklistovaným) access tokenom môže v okne po 4401 úspešne zavolať /auth/me/ alebo otvoriť nové WS pripojenie '
              'proti zastaranej cache. Cez HTTP (napr. /auth/me/) je toto okno ohraničené životnosťou access tokenu (15 min, nie 24h '
              'TTL cache) – autentifikácia sa tam overuje pri KAŽDOM requeste. Cez WS NIE JE ohraničené vôbec: '
              'NotificationConsumer.connect() overí auth len raz pri nadviazaní spojenia (consumers.py), potom sa už nekontroluje – '
              'nové spojenie nadviazané proti zastaranej cache beží ďalej, kým sa nezatvorí z iného dôvodu (klient, výpadok siete, '
              'reštart servera, explicitný force_logout), nie len 15 minút. (Opravené tvrdenie – pôvodne uvedené ≤15 min aj pre WS, '
              'CodeRabbit upozornil pri 2. kole kontroly PR #378, 22.12.2026.)',
         note='DOPLNOK 22.12.2026 (5. kolo kontroly PR #378, CodeRabbit, Minor architecture finding): rovnaký mechanizmus aj v '
              'anonymize_user (account_deletion.py) – jeho jediný .save() na User (_scrub_user_pii) spustí post_save signál '
              '(invalidate_auth_cache_after_user_save, PRED commitom, accounts/signals.py) a schedule_deactivation_side_effects '
              'naplánuje DRUHÚ invalidáciu AŽ PO commite (on_commit). Táto druhá (po-commitová) invalidácia je presne mitigácia '
              'proti tomuto TOCTOU – ak ale HTTP proces skončí PO commite a PRED spustením on_commit callbacku (Django callbacky sú '
              'len in-process pamäť, reštart ich nezopakuje), druhý pokus sa stratí a zostáva len prvá (pred-commitová) invalidácia, '
              'ktorá samotný race nerieši. Nejde o nový, nezávislý mechanizmus – len presnejší popis toho, prečo mitigácia pridaná v '
              'K94 tento TOCTOU úplne neuzatvára (zhodné s už zdokumentovaným \'Difficult\' v `what`). Bez zmeny kódu – rovnaká '
              'dispozícia ako doteraz (A, zdokumentované, rieši sa spolu s 455/456), agentovo rozhodnutie (R93 Samostatnosť: rovnaká '
              'už rozhodnutá kategória nálezu, iná ilustrácia). '
              'Objavené pri kontrole CodeRabbitu (Major, Reachability: External, Exploitability: Difficult) a 2 \'Architecture '
              'Findings\' + Codex na PR #378 (K94, 22. 12. 2026). Tento vzor cache (delete+lazy-refill bez verzovania) existoval už '
              'PRED K94 na viacerých miestach (rovnaký mechanizmus rieši accounts/services/user_blocks.py) – K94 ho nespôsobil ani '
              'nezhoršil, len naň prvýkrát stavia silnejšiu garanciu (\'deaktivovaný účet sa nemôže znova pripojiť\'), ktorú tento vzor '
              'cache 100%-ne nezaručí pri nepriaznivom časovaní. Súvisí s nálezom 453 (rovnaká rodina: zastaraná auth cache po '
              'deaktivácii), ktorý rieši iný, priamy mechanizmus (poradie invalidácie v transakcii) a je už opravený. Nález 349 (K94) '
              'sa touto poznámkou uzatvára ako hotový – jadro (blacklist, cache invalidácia, odpojenie existujúcich WS spojení) '
              'funguje správne, toto je samostatná zvyšková medzera. Možnosti opravy pri budúcom riešení: A) nechať zdokumentované '
              'ako ohraničené riziko (zvolené teraz pre uzavretie 349), B) rýchla záplata – invalidácia zapíše krátkodobý \'is_active: '
              'False\' záznam namiesto cache.delete() (zužuje okno, neodstraňuje race systematicky), C) verzia/generácia v cache '
              'zázname, aby starší zápis nikdy neprepísal novší (systematicky odstraňuje celú triedu tohto TOCTOU race, zásah do '
              'zdieľanej cache vrstvy). Majiteľ rozhodol zapísať ako nový nález a 349 uzavrieť s touto poznámkou namiesto opravy '
              'teraz. DOPLNOK 22.12.2026 (2. kolo kontroly PR #378): opravené tvrdenie o dĺžke okna pre WS (pozri `what`) – ako presne '
              'okno ohraničiť (žiadna zmena/B/C) ostáva otvorená otázka na vyriešenie AŽ spolu s týmto nálezom, majiteľ ju teraz '
              'nerozhoduje.',
         dec=None, src='CodeRabbit+Codex, PR #378 (22.12.2026); rozhodnutie majiteľa v tej istej konverzácii'),
    dict(n=455, bucket=P, imp=N, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='UserQuerySet.update(): deaktivácia a reaktivácia toho istého pk v jednej transakcii môže vyvolať zbytočné WS odpojenie',
         what='accounts/models/user.py, UserQuerySet.update(): každé volanie s kľúčom is_active okamžite (v rámci '
              'transaction.atomic()) zavolá schedule_deactivation_side_effects(pk, disconnect=...) pre skutočný stav PO SVOJOM '
              'zápise. Ak by budúci volajúci v JEDNEJ DB transakcii zavolal .update(is_active=False) a následne '
              '.update(is_active=True) na toho istého používateľa (napr. cez nový bezpečnostný ORM postup), zaregistrujú sa DVE '
              'samostatné sady on_commit(robust=True) hookov – z prvého aj druhého volania. Pri commite transakcie sa spustia OBE: aj '
              'force_logout naplánovaný prvým (deaktivačným) volaním, hoci účet pri commite reálne skončil aktívny. Django on_commit '
              'hooky sa nedajú zrušiť/nahradiť po zaregistrovaní, takže raz naplánovaný force_logout sa odošle bez ohľadu na '
              'neskoršiu zmenu v tej istej transakcii. Dôsledok: platná relácia reaktivovaného používateľa by dostala zbytočné 4401 '
              'odpojenie. DOPLNOK z 3. kola (CodeRabbit, Trivial): ten istý vzor zasiahne aj blacklist_user_tokens – ten sa na '
              'rozdiel od on_commit hookov volá OKAMŽITE (nie cez on_commit), takže prvé (deaktivačné) volanie zablacklistuje '
              'existujúce refresh tokeny ihneď; druhé (reaktivačné) volanie ich neobnoví (žiadny mechanizmus na odstránenie z '
              'blacklistu neexistuje). Používateľ, ktorého účet pri commite skončil aktívny, by tak musel po vypršaní access tokenu '
              '(≤15 min) urobiť nové prihlásenie, aj keby sa vyššie opísané odpojenie WS opravilo.',
         note='Objavené pri 2. kole kontroly CodeRabbitu na PR #378 (K94, 22.12.2026), hodnotené ako Minor/reliability, \'inferred\' '
              '(žiadny konkrétny reprodukčný scenár, len analýza kódu). Overené grepom: žiadny dnešný produkčný ani testovací '
              'volajúci nerobí deaktiváciu+reaktiváciu toho istého pk v jednej transakcii – jediná produkčná cesta (anonymize_user) '
              'ide cez save(), nie update(). Je to medzera v bezpečnostnej poistke (349) pre BUDÚCE použitie, nie aktívna chyba. '
              'Možná oprava: namiesto okamžitého on_commit pri každom volaní update() sledovať len POSLEDNÝ naplánovaný stav pre '
              '(transakcia, pk) a zaregistrovať jediný finálny on_commit až s touto hodnotou (napr. cez transaction-scoped slovník) – '
              'kontajnovaná, ale nie triviálna zmena v bezpečnostne citlivej časti. Majiteľ rozhodol zapísať ako nový nález bez '
              'opravy teraz (žiadny dnešný prínos, 0 volajúcich). DOPLNOK 22.12.2026 (3. kolo): CodeRabbit nahlásil rovnaký koreň aj '
              'pre blacklist_user_tokens (Trivial, pozri `what`) – doplnené do tohto nálezu (agentovo rozhodnutie, R93 Samostatnosť: '
              'nemení schválené správanie, len dopĺňa opis už rozhodnutého nálezu), bez novej otázky majiteľovi.',
         dec=None, src='CodeRabbit, PR #378, 2. a 3. kolo (22.12.2026); rozhodnutie majiteľa v tej istej konverzácii'),
    dict(n=456, bucket=P, imp=S_, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='WS force-disconnect (349) nezasiahne zariadenie, ktoré sa pripája presne v okne medzi schválením a vstupom do skupiny',
         what='Overené v kóde (swaply/ws_auth.py + accounts/consumers.py): JwtAuthMiddleware rozhodne o autorizácii cez '
              'database_sync_to_async(self._auth.get_user)(validated) – reálne prepnutie kontextu (await) – a výsledok zapíše do '
              'scope[\'user\']. Konzument NotificationConsumer.connect() tento scope[\'user\'] prečíta a AŽ POTOM zavolá await '
              'self.channel_layer.group_add(group_name, channel_name) a await self.accept(). Medzi rozhodnutím middlewaru a '
              'dokončením group_add existuje nenulové okno (minimálne jeden ďalší await bod). force_disconnect_user() (realtime.py) '
              'robí JEDNORAZOVÝ channel_layer.group_send() do skupiny user_<id> – zasiahne len kanály, ktoré sú v tej chvíli UŽ '
              'členmi skupiny. Ak sa deaktivácia toho istého používateľa (a teda force_disconnect_user) spustí presne v tomto okne, '
              'broadcast prejde skôr, než pripájané zariadenie stihne group_add – spojenie ho jednoducho nezachytí, no napriek tomu '
              'dokončí handshake (group_add + accept()) a zostane živé. Keďže connect() je jediné miesto, kde sa auth kontroluje '
              '(žiadna periodická revalidácia, žiadny receive()-time re-check – rovnako ako pri 454/455), takéto spojenie potom beží '
              'ĎALEJ BEZ ČASOVÉHO OBMEDZENIA, kým sa nezatvorí z iného dôvodu. Nezávisí od zastaranej auth cache (454 je o tom, že '
              'SAMOTNÉ rozhodnutie middlewaru môže byť zastarané) ani od zlyhania odoslania (349 je o tom, že group_send môže zlyhať '
              'úplne) – ide o TRETÍ, nezávislý mechanizmus: aj dokonale čerstvé a správne rozhodnutie middlewaru môže prísť tesne '
              'PRED deaktiváciou, a jednorazový broadcast narodeniu/vstupu do skupiny nestihne.',
         note='Objavené pri 3. kole kontroly CodeRabbitu na PR #378 (K94, 22.12.2026), hodnotené ako Major/security, \'inferred\'. '
              'Overené osobne čítaním ws_auth.py a consumers.py (nie len prevzaté od CodeRabbitu) – mechanizmus je reálny. Predložené '
              'majiteľovi s možnosťami A) zdokumentovať a riešiť spolu s 454/455 (rovnaký postoj ako pri 454 – Difficult vyvolať, '
              'rovnaký typ kompromisu už vedome prijatý pri variante D), B) rýchla záplata – priamy DB SELECT is_active tesne pred '
              'group_add()/accept() v connect() (zužuje okno na minimum, nerieši koncepčne), C) ponechať bez odporúčania. Majiteľ '
              'zvolil A: zapísať ako nový nález bez opravy teraz, rozhodnúť spolu s 454/455 neskôr (prípadná spoločná oprava, napr. '
              'systematická periodická revalidácia, by mohla pokryť všetky tri naraz).',
         dec=None, src='CodeRabbit, PR #378, 3. kolo (22.12.2026); rozhodnutie majiteľa v tej istej konverzácii'),
    dict(n=458, bucket=P, imp=S_, eff=EM, pkg='Navigácia a Späť',
         kratko='Zmazanie konverzácie, odchod zo skupiny či jej zmazanie a zmazanie žiadosti o správu pridajú zoznam Správ ako nový '
                'záznam histórie: Späť vráti na adresu zmazanej konverzácie',
         what='Zistené pri oprave nálezu 14 (K95, agent, 22. 12. 2026), potvrdené čítaním kódu; v prehliadači nereprodukované. Nález '
              '14 opravil len šípku späť v mobilnej konverzácii (`useDashboardBackHandlers.ts`), ktorá teraz záznam konverzácie '
              'nahrádza (`replace`). `navigateMessagesUrl` (`messagesRouting.ts:66`) má predvolený režim `push`. Štyri ďalšie miesta '
              'ho volajú bez režimu, takže adresa zoznamu Správ sa pridá nad adresu práve zmazanej konverzácie a Späť v prehliadači '
              'vráti na jej adresu: (1) `useConversationActionsController.ts:184` po zmazaní konverzácie z jej ponuky, (2) '
              '`ConversationDetail.tsx:551` po opustení alebo zmazaní skupiny (`GroupSettingsModal.tsx:111` aj `:128` volajú '
              '`onDeleted`), (3) `ConversationsList.tsx:354` po zmazaní žiadosti o správu a (4) `ConversationsList.tsx:394` po '
              'zmazaní konverzácie zo zoznamu (oba len vtedy, keď je zmazaná konverzácia práve otvorená). Správne (`replace`) sú už '
              '`ConversationsList.tsx:299`, `ConversationDetail.tsx:54` a `DraftConversationDetail.tsx:89` a `:270`. Čo sa po takom '
              'Späť zobrazí (chyba, prázdna obrazovka alebo znova otvorená konverzácia), som nezisťoval. Súbory '
              '`ConversationDetail.tsx` (556 riadkov) a `ConversationsList.tsx` (864 riadkov) sú nad limitom 500 riadkov; '
              '`useConversationActionsController.ts` má 457 riadkov.',
         note='JASNÉ. Zaradenie PRED NASADENÍM: je to ten istý typ chyby ako nález 14 (Späť v prehliadači neurobí krok späť), na '
              'mobile, kde sa Späť používa najčastejšie. Rozhodnutie majiteľa (R93, agent sa opýta pred opravou; kód sa dovtedy '
              'nemení). Možnosti: (A) len zapísať a rozhodnúť pri plánovaní ďalšieho kola (odporúčam: pri zriedkavej akcii (zmazanie) '
              'ide o zbytočný krok Späť, no čo sa na adrese zmazanej konverzácie zobrazí, som neoveril, a oprava všetkých miest '
              'znamená dve výnimky z limitu 500 riadkov); (B) opraviť len `useConversationActionsController.ts:184` (súbor pod '
              'limitom, `replace` v jednom riadku a test); (C) opraviť všetky štyri vrátane dvoch výnimiek z limitu 500 riadkov '
              '(`ConversationDetail.tsx`, `ConversationsList.tsx`; zmena je jeden riadok v každom, počet riadkov by sa nezvýšil) a '
              'rozhodnúť, ako sa má Späť správať pri konverzácii otvorenej z profilu (nález 160, `carryMessagesProfileOrigin`). Testy '
              'pre B a C: Jest s históriou jsdom ako pri nálezoch 14 (dĺžka histórie sa nezmení, Späť nevráti na zmazanú '
              'konverzáciu), skúšobné pokazenie (`push` namiesto `replace`) a kontrola v Chromiu na mobilnej šírke (zmazať '
              'konverzáciu, potom Späť). Dopad na E2E: žiadny známy, špecifikácie v `frontend/e2e` zmazanie konverzácie, skupiny ani '
              'žiadosti nepokrývajú (hľadané `hideConversation`, `leaveGroup`, `deleteGroup`, `messageRequest`). Odhad: stredný · M.',
         dec=None, src='mapovanie K95 (agent, 22. 12. 2026), pri oprave nálezu 14'),
    dict(n=459, bucket=A, imp=S_, eff=EM, pkg='Service worker a PWA',
         kratko='Odhlásenie ani obnova hesla neodstránia odbery push zariadenia: účet môže na ňom ďalej dostávať upozornenia „Nová '
                'správa“',
         what='Overené čítaním kódu a jednorazovým testom (K95, agent, 22. 12. 2026; SQLite, test sa po behu zmazal). '
              '`WebPushSubscription` (`accounts/webpush_models.py`) sa maže len v `delete_web_push_subscription` '
              '(`accounts/services/webpush_subscriptions.py:79`), ktorý volá jediné miesto: `accounts/views/push.py:101` (používateľ '
              'výslovne vypne upozornenia; frontend `usePushMessagesPreference.ts:316` a `pushBrowser.ts:147`). `logout_view` '
              '(`accounts/views/auth.py:196-230`) zneplatní len refresh token z cookie a vymaže cookies; `AuthContext.logout` odber '
              'nezruší a obnova hesla (nález 457) sa odberov nedotýka. Jednorazový test: účet s jedným odberom mal po úspešnom '
              'odhlásení aj po úspešnej obnove hesla stále 1 odber a `is_active` ostalo pravdivé. Odoslanie správy vyberá odbery '
              'podľa príjemcu a príznaku `is_active` (`accounts/services/webpush_delivery.py:269-273`, '
              '`get_active_web_push_subscriptions_for_users`) a nekontroluje, či je používateľ prihlásený. Obsah upozornenia je '
              'všeobecný (`webpush_delivery.py:27-28`: „Nova sprava“, „Mas novu spravu v aplikacii Svaply.“), v dátach však je '
              '`conversationId` a adresa (`build_message_push_payload`, r. 128-137). Odber zanikne, až keď push služba vráti, že '
              'koncový bod neplatí, alebo keď používateľ upozornenia vypne. Skutočné doručenie po odhlásení som neskúšal (vyžaduje '
              'skutočnú push službu).',
         note='JASNÉ. Zaradenie PO NASADENÍ: obsah upozornenia je všeobecný a po kliknutí aplikácia vyžiada prihlásenie, takže ide o '
              'signál (zariadenie vie, že účet dostal správu), nie o únik obsahu; dopad je stredný len pri zdieľanom zariadení a pri '
              'obnove hesla po napadnutí účtu. Oprava mení správanie, preto rozhodnutie majiteľa (R93, agent sa opýta pred opravou; '
              'kód sa dovtedy nemení). Možnosti: (A) frontend pri odhlásení zruší odber aktuálneho prehliadača (existuje '
              '`unsubscribeCurrentBrowserFromPush`, R122) a backend pri obnove hesla zmaže všetky odbery účtu (rovnaký bod ako '
              'zneplatnenie tokenov v nálezu 457); (B) len backend: odbery sa mažú pri odhlásení (`logout_view`) a pri obnove hesla, '
              'bez zásahu do frontendu; (C) ponechať a zdokumentovať. Odporúčanie: B (jedno miesto pravdy na serveri a funguje aj '
              'vtedy, keď odhlásenie z prehliadača nedobehne), no pozor: odhlásenie z jedného zariadenia by tak zrušilo odber len '
              'toho zariadenia, ktorého refresh token prišiel v cookie, preto treba pri návrhu rozlíšiť odber aktuálneho zariadenia '
              'od ostatných. Testy: backend (odber po odhlásení a po obnove hesla zmizne, odber iného používateľa ostane, odber iného '
              'zariadenia toho istého účtu ostane pri odhlásení) a skúšobné pokazenie (vynechané mazanie). Dopad na E2E: žiadny '
              'známy; ručný test na skutočnom iPhone (push v nainštalovanej PWA) by bol potrebný. Odhad: stredný · M. '
              'Doplnok 22. 12. 2026 (K95, agent, na žiadosť majiteľa pri schválení opravy 461: či upozornenia po odhlásení nemôžu '
              'sprístupniť súkromné údaje inému používateľovi zariadenia; čítanie kódu, skutočnú push službu som neskúšal): '
              'PODĽA KÓDU SA SÚKROMNÝ OBSAH NEPREZRADÍ, ostáva len signál. Obsah upozornenia vytvára jediná funkcia '
              '`build_message_push_payload` (`webpush_delivery.py:26-28` a `:128-137`): typ `message_push`, `conversationId`, adresa '
              '`/dashboard/messages?conversationId=<id>`, nadpis „Nova sprava“, text „Mas novu spravu v aplikacii Svaply.“ a značka '
              '`messages-conversation-<id>`. Nie je v ňom text správy, meno odosielateľa ani iný osobný údaj. Service worker '
              '(`public/sw.js` r. 97-114 a 387-402) po kliknutí otvorí len túto adresu. Backend vráti pre konverzáciu, ktorej nie je '
              'používateľ účastníkom, 404 (`messaging/api/view_helpers_conversations.py:35-49`, `_conversation_for_user_or_404`), '
              'takže ani iný prihlásený používateľ na zariadení z nej nič nenačíta. Zostáva metaúdaj: zariadenie ukáže, že pôvodný '
              'účet dostal novú správu a kedy, a v dátach upozornenia je číslo konverzácie. Odber po odhlásení nezaniká '
              '(`logout_view` ho nemaže; frontend ho ruší len pri vypnutí upozornení, `usePushMessagesPreference.ts:305`), preto '
              'ostáva rozhodnutie o oprave podľa možností A až C vyššie a zaradenie PO NASADENÍ sa nemení.',
         dec=None, src='mapovanie K95 (agent, 22. 12. 2026), pri kontrole obnovy hesla (nález 457)'),
]
