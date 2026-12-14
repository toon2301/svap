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
    dict(n=422, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='po zmazaní useApi.ts (nález 420) ostáva bez použitia useErrorHandler.ts',
         what='Zistené pri dôkladnom overovaní závislostí nálezu 420 (K83, agent, 14. 12. 2026) pred zmazaním '
              '`frontend/src/hooks/useApi.ts`: grep cez celý frontend (`src` aj `e2e`) na volajúce miesta toho, čo `useApi.ts` '
              'importoval (`useErrorHandler` z `./useErrorHandler`, `useLoading` z `@/contexts/LoadingContext`). '
              '`frontend/src/hooks/useErrorHandler.ts` (jediný export `useErrorHandler`, r. 21): po zmazaní `useApi.ts` ho '
              'neimportuje žiadny produkčný súbor, len jeho vlastný test `__tests__/useErrorHandler.test.ts` a barel `hooks/index.ts` '
              '– celý súbor sa stáva nepoužívaným. OPRAVA (pripomienka CodeRabbit, PR #367, 14. 12. 2026): sem bol pôvodne nesprávne '
              'zaradený aj `useLoading` z `frontend/src/contexts/LoadingContext.tsx` – to neplatí, `useLoading` (r. 53) má aj po '
              'zmazaní `useApi.ts` aktívne volajúce miesto priamo v tom istom súbore: funkcia `GlobalLoadingOverlay` (r. 61-62) ho '
              'volá vždy, keď je vykreslená (nepodmienene vo vnútri `LoadingProvider`, r. 46-50), a `LoadingProvider` je aktívne '
              'pripojený v `frontend/src/app/layout.tsx` (r. 7, 95, 98). `useLoading` teda nie je osirený, pôvodný grep zachytil len '
              'externé importy a prehliadol toto interné volanie.',
         note='JASNÉ. Nízka závažnosť ako nález 420, z ktorého priamo vyplýva (jeho schválené zmazanie `useApi.ts` tento hook '
              'osirí) – bez dopadu na používateľa. Návrh: zmazať `useErrorHandler.ts` aj jeho test; potom `tsc`, `build` a celý Jest. '
              'Súbor nemá nad 500 riadkov. Zatiaľ sa neopravuje – nájdené mimo schváleného rozsahu K83 (pokyn majiteľa: nové nálezy '
              'len zaznamenať, nie opraviť bez súhlasu). Mazanie len so súhlasom majiteľa.',
         dec=None, src='overenie závislostí nálezu 420 (agent, K83, 14. 12. 2026): grep cez celý frontend; oprava tvrdenia o '
              'useLoading podľa pripomienky CodeRabbit na PR #367'),
]
