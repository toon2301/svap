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
    dict(n=429, bucket=P, imp=N, eff=ES, pkg='Profil a identita',
         kratko='cudzí profil na počítači: bublinka zoznamu lajkujúcich je menšia ako vedľajšie tlačidlo hamburgerového menu; majiteľ '
                'chce zjednotiť výšku a šírku celého prvku (vzhľad, R49)',
         what='Zistil majiteľ pri ručnom teste kroku 34 po K85 (15. 12. 2026): na cudzom profile na počítači (testované slovensky aj '
              'anglicky, svetlý aj tmavý režim; funkčný test prešiel) je bublinka zoznamu lajkujúcich (palec) menšia ako vedľajšie '
              'tlačidlo hamburgerového menu. Majiteľ chce zjednotiť veľkosť CELEJ bublinky s tlačidlom menu: výšku a šírku celého '
              'prvku, nie len ikony; funkcia, čitateľnosť počtu lajkov a správne zarovnanie sa majú zachovať. Z ČÍTANIA KÓDU (nie '
              'meraním v prehliadači): v riadku tlačidiel cudzieho profilu (`ProfileDesktopHeader.tsx`, grid '
              '`grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2rem_2.75rem]`, medzera `gap-2`, najviac 660 px) je bublinka '
              '(`likers/LikersHeartButton.tsx`) dotykový cieľ 32 × 32 px (`h-8 w-8`) s viditeľným kruhom 28 px a ikonou palca 13 px; '
              'leží v stĺpci `2rem` (32 px). Hamburger (`menuButtonClass`) je `h-10 w-11` (40 × 44 px), `rounded-2xl`, s fialovým '
              'okrajom a pozadím, a leží v stĺpci `2.75rem` (44 px). Susedné tlačidlá riadku („Poslať správu“, obľúbené, „Palec '
              'hore“) majú výšku riadku, teda 40 px. Pri nule lajkov sa bublinka nevykreslí a riadok má 4 stĺpce.',
         note='JASNÉ (zadanie majiteľa je zrejmé; VZHĽAD sa pred zmenou schvaľuje, R49). Dôležitosť nízka, zmena malá (niekoľko tried '
              'v jednom až dvoch súboroch). Všetko nižšie je z čítania kódu a výpočtu, NEMERANÉ v prehliadači; meranie patrí do '
              'vlastnej kontroly pri oprave (R103). (1) TVAR: hamburger nie je kruh, ale zaoblený obdĺžnik 44 × 40 px; bublinka je '
              'kruh. „Rovnaká výška aj šírka“ preto nemôže znamenať kruh (z kruhu 44 × 40 by vznikla elipsa). Rozhodnúť treba: A) '
              'bublinka dostane tvar a okraj tlačidla menu (zaoblený obdĺžnik 44 × 40, rovnaká výška aj šírka ako hamburger, farby '
              'bublinky ostávajú); B) kruh s výškou 40 px (výška sa zhodne, šírka 40 namiesto 44); C) ostane ako dnes. Odporúčanie: '
              'A, lebo je to jediná možnosť, ktorá spĺňa výšku aj šírku celého prvku. Farby, okraj a ikonu (palec, 13 px) určí '
              'schválenie vzhľadu; návrh s možnosťami patrí do karty dávky (R49). (2) ZAROVNANIE: cieľ bublinky má pevnú výšku `h-8` '
              '(32 px), v riadku výšky 40 px nemá `self-center` a položka mriežky s pevnou výškou sa nenaťahuje; podľa CSS Grid teda '
              'sedí pri hornom okraji riadku, stred bublinky je o 4 px vyššie než stred susedných tlačidiel (NEOVERENÉ meraním; možno '
              'je to práve to, čo majiteľ videl). Po zjednotení výšky na 40 px zmizne, pri inej voľbe treba pridať zarovnanie na '
              'stred. (3) ŠÍRKA STĹPCA: ak bublinka dostane šírku 44 px, stĺpec sa zväčší z 32 na 44 px a tých 12 px sa vezme trom '
              'stĺpcom `minmax(0,1fr)` (asi 4 px na stĺpec). Pri riadku 660 px je jeden stĺpec asi 184 px (po zmene 180 px), no pri '
              'užšom riadku na menšom počítači (`lg`) sa text „Palec hore • N“ v tlačidle lajku môže skrátiť; K85 pri vlastnej '
              'kontrole videla skrátenie „Palec h… • 3“, keď sa bublinka delila o stĺpec s tlačidlom lajku. Pri oprave skontrolovať '
              'všetkých šesť jazykov (najdlhší preklad „Palec hore“ aj so štvormiestnym počtom lajkov) pri šírke okna 1024 až 1920 '
              'px; počet lajkov sa nesmie skryť. (4) ROZSAH: len cudzí profil na počítači. Vlastný profil (bublinka s číslom), mobil '
              'a bublinka pri ponuke, dopyte a portfóliu sa nemenia. (5) SÚBORY A TESTY: `ProfileDesktopHeader.tsx` (363 r., pod '
              'limitom 500; stĺpec mriežky a triedy), prípadne nový variant v `likers/LikersHeartButton.tsx` (89 r.). Test '
              '`ProfileDesktopHeader.likersBubble.test.tsx` zamyká triedy mriežky (5 stĺpcov pri N lajkoch, 4 pri nule) a bude sa '
              'meniť; nové testy do nového súboru so slovenskými popismi. Dopad na E2E: neočakávaný, špecifikácie hľadajú tlačidlo '
              'menu podľa názvu (`button[aria-label="Menu"]`, napr. `profile-block-back-home.spec.ts` a `auth-session.spec.ts`), nie '
              'podľa rozmerov; overiť pri oprave. Zatiaľ sa neopravuje. Odhad: nízky · S.',
         dec=None, src='ručný test majiteľa po K85, krok 34 (15. 12. 2026): cudzí profil na počítači, vizuálny nález'),
]
