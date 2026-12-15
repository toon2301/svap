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
    dict(n=428, bucket=P, imp=S_, eff=ES, pkg='Profil a identita',
         kratko='v otvorenom detaile portfólia sa dlhý názov nezalomí: na počítači prekrýva tlačidlo lajku, na mobile spôsobí vodorovné '
                'pretečenie',
         what='Majiteľ nahlásil ručným testom po K84 (15. 12. 2026): v otvorenom detaile položky portfólia '
              '(`PortfolioDetailModule.tsx` -> `PortfolioDetailHero.tsx`) sa dlhý text názvu nezalomí. `<h1>{item.title}</h1>` '
              '(PortfolioDetailHero.tsx, r. 56 až 58) má `min-w-0`, ale nemá `break-words`/`overflow-wrap`; riadok okolo neho (r. 55) '
              'je `flex items-start justify-between` s tlačidlom lajku (`shrink-0`). Na počítači preto dlhé jedno slovo bez medzier '
              'roztiahne `<h1>` a prekryje tlačidlo lajku; na mobile (bez `lg:` rozloženia) spôsobí vodorovné pretečenie celej '
              'obrazovky. OVERENÉ: `git log` pre PortfolioDetailHero.tsx ukazuje poslednú zmenu commitom `0025c124` (oprava nálezu '
              '279, náhrada pokazených fotiek), dávno pred K84; K84 (PR #368) sa tohto súboru vôbec nedotkla (bublinka z K84 je len '
              'na kartách PortfolioCard.tsx, nie v detaile) - ide o starší nález, nie dôsledok K84. Karty portfólia '
              '(PortfolioCard.tsx) dlhý názov už skracujú trojbodkou (R51), detail nemá žiadnu ochranu.',
         note='JASNÉ (príčina overená čítaním kódu a git log; zaradenie do K85 schválil majiteľ 15. 12. 2026). Oprava: na `<h1>` v '
              'PortfolioDetailHero.tsx pridať zalomenie vrátane dlhých slov bez medzier (CSS overflow-wrap/word-break, napr. Tailwind '
              'break-words alebo break-all podľa testu), zachovať správnu polohu tlačidla lajku (shrink-0 ostáva) a zabrániť '
              'vodorovnému pretečeniu na mobile. Správanie kariet portfólia (PortfolioCard.tsx, skracovanie trojbodkou) sa nemení. '
              'Odhad: S.',
         dec=None, src='ručný test majiteľa po K84 (otvorenie dlhého názvu v detaile portfólia, 15. 12. 2026)'),
]
