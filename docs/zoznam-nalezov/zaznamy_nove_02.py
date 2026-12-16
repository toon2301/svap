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
    dict(n=435, bucket=P, imp=S_, eff=EM, pkg='Vyhľadávanie a Sledovania',
         kratko='Vyhľadávanie nájde používateľa podľa pôvodného `username` z registrácie/OAuth aj po zmene mena; výsledok to nijako '
                'nenaznačí',
         what='Nahlásil majiteľ (16. 12. 2026): hľadanie „sva“ v Nástenke nájde používateľa Peter, ktorý sa predtým volal Svaply; '
              'podozrenie, že vyhľadávanie pracuje so starým menom aj po premenovaní. Agent overil priamo v kóde (bez úpravy): pri '
              'bežnej registrácii (`frontend/src/components/register/useRegisterForm.ts`, r. 340-349) sa jediný vstup „Používateľské '
              'meno“ uloží naraz do `username` AJ do `first_name` (jednotlivec) alebo `company_name` (firma) – obe polia dostanú '
              'rovnakú hodnotu. Pri prihlásení cez Google (`backend/accounts/views/google_oauth_simple.py`, r. 364-380) sa `username` '
              'namiesto toho odvodí z emailu (časť pred @), nezávisle od `first_name`/`last_name` z Google účtu. Zobrazené meno '
              '(`User.display_name`, `backend/accounts/models/user.py` r. 153-162, cez `get_canonical_display_name`) sa počíta z '
              '`first_name`+`last_name` alebo `company_name`, a len keď sú prázdne, padá späť na `username`. Keď používateľ neskôr '
              'zmení meno cez úpravu profilu (`first_name`/`last_name`/`company_name` sú v `UserProfileSerializer` zapisovateľné, nie '
              '`read_only` – `backend/accounts/profile_serializers.py` r. 58-126), `username` sa nezmení: nič v appke to nerobí '
              '(`backend/accounts/signals.py`, 300 riadkov, `username` sa v ňom vôbec nespomína; profil nemá naň vstup). `slug` sa '
              'pri zmene mena prepočíta (`User.save()`, r. 232-282), `username` nie. Vyhľadávanie pritom `username` priamo používa '
              'ako plnohodnotné kritérium zhody aj ako signál relevancie na troch miestach: globálne vyhľadávanie '
              '(`backend/accounts/views/search_global.py`, r. 168-195), vyhľadávanie v Nástenke '
              '(`backend/accounts/views/dashboard_views/search.py`, r. 338-356 cez `build_user_search_query`) a jeho spoločná funkcia '
              '`user_term_q` (`backend/accounts/views/search_word_groups.py`, r. 67-77). Výsledok vyhľadávania '
              '(`SearchUserResultSerializer`, `search_global.py` r. 47-68) pritom `username` vôbec nezobrazuje – hľadajúci nemá ako '
              'zistiť, prečo sa zhoda našla.',
         note='Všeobecné: platí pre každého používateľa, ktorý po registrácii zmenil meno v nastaveniach profilu, nie len pre tento '
              'jeden účet – `username` ostáva navždy také, aké bolo pri registrácii (pri bežnej registrácii zhodné s pôvodným menom, '
              'pri Google prihlásení odvodené z emailu). Mierne aj súkromie: pri Google účtoch je `username` časť emailu pred @, a '
              'globálne vyhľadávanie (`global_search_view`) je verejné aj bez prihlásenia (`AllowAny`) – niekto, kto uhádne časť '
              'cudzej emailovej adresy, tak môže nájsť jej profil aj po zmene mena. Rovnaký koreň sa menej nápadne prejavuje aj v '
              '`frontend/src/components/dashboard/modules/BlockedUsersModule.tsx` (r. 63-65): zoznam blokovaných ukazuje pod '
              'aktuálnym menom aj „@“ + starý `username` – rovnako zastaraný údaj, len v inom kontexte (nie vyhľadávanie), zatiaľ len '
              'zapísané, nerieši sa. Navrhovaná oprava (karta K89, časť 3): `username` odstrániť z kritérií zhody a z relevancie vo '
              'všetkých troch miestach vyhľadávania vyššie; stĺpec `username` samotný sa nemení (ostáva Djangov interný, jedinečný '
              'stĺpec, na ktorom stoja registrácia aj Google prihlásenie). Dôsledok pre testy: časť existujúcich testov vyhľadávania '
              '(`backend/accounts/test/test_search_*.py`, `test_dashboard_search_*.py`) môže mať vo fixture len `username` bez '
              '`first_name` – pri oprave treba každý taký test prejsť a prípadne doplniť meno, aby ďalej overoval to, čo má. '
              'Rozhodnutím majiteľa (R132): rieši sa ako samostatné kolo K90 (nie spolu s PO-B v K89); zastaraný „@username“ v '
              '`BlockedUsersModule.tsx` sa zapíše ako samostatný nález a opraví v tej istej vetve K90. Ručný test na produkcii '
              'potrebný (R132); urobí sa spoločne pre K89 aj K90 až po zlúčení a nasadení oboch vetiev.',
         dec='ROZHODNUTIE R132', src='Podozrenie majiteľa pri bežnom používaní (hľadanie „sva“ nájde Petra, bývalého Svaply); príčina overená agentom v K89 (karta K89, časť 3)'),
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
]
