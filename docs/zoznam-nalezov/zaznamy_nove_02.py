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
]
