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
    dict(n=430, bucket=P, imp=N, eff=ES, pkg='Profil a identita',
         kratko='cudzí profil na počítači: texty tlačidiel obľúbených a „Palec hore“ sa pri užšom riadku a v dlhých jazykoch orezávajú; '
                'K86 to zhoršila o 2 px na stranu (meranie agenta)',
         what='Zistila vlastná kontrola nálezu 429 v Chromiu (agent, K86, 15. 12. 2026; MERANIE, nie ručný test majiteľa): v riadku '
              'tlačidiel cudzieho profilu na počítači (`ProfileDesktopHeader.tsx`, mriežka najviac 660 px) je text tlačidla '
              'obľúbených pri užšom riadku (480 až 600 px) a v dlhších jazykoch širší než tlačidlo a orezáva sa; maďarský '
              '„Eltávolítás a kedvencek közül“ presahuje tlačidlo aj pri 660 px. Pri šírke riadku 480 až 520 px sa text obľúbených '
              'orezáva vo všetkých šiestich jazykoch (aspoň v jednom z dvoch meraných stavov). Stav pred K86: presah maďarského textu '
              '4,84 px na stranu pri 660 px. K86 (bublinka 44 px široká namiesto 32 px, vzhľad schválil majiteľ, R124) zúžila tri '
              'textové stĺpce o 4 px (184 → 180 px pri riadku 660 px), takže presah je 6,84 px (+2 px na stranu); nemecký „Zu '
              'Favoriten hinzufügen“ má pri 660 px rezervu 3,08 px (bola 5,08 px). Text „Palec hore“ v tlačidle lajku dostal novým '
              'rozmerom nové skrátenie trojbodkou v jedinom nameranom prípade (slovensky, jednomiestny počet lajkov, šírka riadku 600 '
              'px); počet lajkov ostáva vždy celý viditeľný. Merané: 6 jazykov × 2 stavy (jednomiestny počet lajkov, obľúbené nie; '
              'počet 1 234 567, obľúbené áno) × 6 šírok riadku (480, 520, 560, 600, 656 a 660 px), stará a nová verzia hlavičky, '
              'skutočné komponenty so zafixovanými dátami.',
         note='JASNÉ (príčina je zmeraná a vypočítaná: šírka riadku sa delí medzi tri textové stĺpce `minmax(0,1fr)` a texty '
              'tlačidiel sa do nich musia zmestiť v jednom riadku). Dôležitosť nízka: pri bežnom okne s riadkom 660 px sa orezáva len '
              'maďarský text; orezanie obľúbených pri užšom riadku (480 až 560 px, napríklad dashboard s pravým panelom na menšom '
              'počítači) je staršie než K86 a K86 ho len zväčšilo o 2 px na stranu. NEOVERENÉ: ako to vidí majiteľ na skutočnom '
              'počítači (skutočná šírka riadku závisí od okna a pravého panela); meranie bolo len v Chromiu s pripravenými dátami. '
              'Možnosti (vzhľad sa pred zmenou schvaľuje, R49): A) zmenšiť odsadenie alebo písmo textov v tlačidlách riadku; B) '
              'skrátiť preklady „obľúbené“; C) nechať, ak majiteľ také šírky okna nepovažuje za reálne. Odporúčanie: najprv ručný '
              'test kroku 35 (okno so šírkou riadku 480 až 660 px), potom rozhodnúť. Zatiaľ sa neopravuje. Odhad: nízky dopad · S.',
         dec=None, src='vlastná kontrola nálezu 429 po K86 (15. 12. 2026): meranie v Chromiu, 144 prípadov'),
    dict(n=431, bucket=P, imp=N, eff=ES, pkg='Vzhľad Nástenky',
         kratko='fotoprehliadač (mobil), rozbalený popis: posuvník je mimo tmavého pozadia (viditeľný až pri scrolle) a pravý dolný roh '
                'ostáva hranatý, kým sa nescrolluje na koniec',
         what='Zistil majiteľ pri ručnom teste kroku 35 (K86, 15. 12. 2026) v rozbalenom popise príspevku vo fotoprehliadači na '
              'mobile (`FeedPostCaption.tsx`, `tone=\'onPhoto\'` a `expanded=true`): (1) posuvník rozbaleného textu sa zobrazí len '
              'počas scrollovania a je mimo tmavého pozadia popisu, na jeho pravom okraji by mal byť viditeľný už pred scrollovaním, '
              'aby používateľ vedel, že text pokračuje; (2) pravý dolný roh tmavého pozadia ostáva hranatý, kým používateľ '
              'nescrolluje úplne na koniec, hoci ostatné rohy sú zaoblené. Čítaním kódu zistené: tmavé pozadie so zaoblením na '
              'všetkých štyroch rohoch (`-mx-2 rounded-xl bg-black/60 px-2 py-1.5 backdrop-blur-sm`) je na koreňovom `<div>` vo '
              '`FeedPostCaption.tsx` (okolo riadku 270) bez `overflow-hidden`; samotné scrollovanie/orezávanie textu je na vnútornom '
              '`<p>` (riadky 258 – 263 a 274 – 290), teda na inom prvku než je pozadie. Posuvník (trieda `subtle-scrollbar`, '
              '`globals.css` riadky 597 – 630) patrí vonkajšiemu kontajneru vo `FeedPhotoViewerChrome.tsx` (`role="region"`, '
              '`data-testid="feed-photo-viewer-content"`, okolo riadkov 244 – 262: `-mx-2 min-h-0 max-h-[40vh] overflow-y-auto '
              'overscroll-y-contain px-2 subtle-scrollbar`) – teda na treťom prvku, odlišnom od pozadia aj od scrollovaného textu. '
              'Tento vonkajší kontajner nemá vlastné pozadie ani zaoblenie.',
         note='PRAVDEPODOBNÉ (príčina je z čítania kódu, nie z merania v prehliadači): posuvník patrí inému prvku než tmavé pozadie, '
              'preto vizuálne nesedí dovnútra; pozadie nemá `overflow-hidden`, čo môže súvisieť s hranatým rohom, ale presný '
              'mechanizmus (prečo práve pravý dolný roh a prečo závisí od polohy scrollu) by sa mal overiť vizuálne v prehliadači až '
              'pri oprave. Len kozmetická CSS chyba bez dopadu na funkčnosť, prístupnosť ani preklady. Súvisí s nálezom 262 (krok A5 '
              'fotoprehliadača) a je príkladom typu problému, ktorý majú pokrývať nové pravidlá vizuálnej konzistentnosti (R126, '
              'zaoblenie a konzistencia pri scrolle/zmene stavu). Zatiaľ sa neopravuje (pokyn majiteľa). Odhad: nízky dopad · S.',
         dec=None, src='majiteľ, ručný test K86, krok 35, 15. 12. 2026'),
]
