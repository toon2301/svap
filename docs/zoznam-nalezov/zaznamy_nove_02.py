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
    dict(n=432, bucket=P, imp=N, eff=ES, pkg='Profil a identita',
         kratko='cudzí profil na mobile: bublinka zoznamu lajkujúcich (kruh 28 px) je výrazne menšia ako ostatné tlačidlá riadka (40 '
                'px); majiteľ chce rovnakú výšku, zaoblenie a zarovnanie (vzhľad, R49)',
         what='Zistil majiteľ pri ručnom teste kroku 36 po K87 (16. 12. 2026, mobil): na cudzom profile je bublinka zoznamu '
              'lajkujúcich vedľa tlačidla s palcom výrazne menšia než ostatné tlačidlá v riadku. Majiteľ chce zjednotiť jej výšku, '
              'zaoblenie a vertikálne zarovnanie s ostatnými tlačidlami; funkcia bublinky sa nemá meniť. Ide o rovnaký druh '
              'nekonzistentnosti ako nález 429 na počítači. MERANIE (agent, K88, 16. 12. 2026; Chromium, skutočný `ProfileMobileView` '
              's pripravenými údajmi, šírka okna 320, 360, 375, 390, 414 a 430 px; NIE skutočný iPhone): bublinka je tlačidlo 32 × 32 '
              'px s viditeľným kruhom 28 × 28 px (zaoblenie 9999 px) a palcom 13 px. Tlačidlá „Poslať správu“, obľúbené a „Palec '
              'hore“ majú výšku 40 px a zaoblenie 16 px. Bublinka je v riadku odsadená o 4 px zhora aj zdola (vo všetkých šírkach '
              'rovnako) a medzera medzi tlačidlom lajku a bublinkou je 4 px, kým medzi ostatnými tlačidlami 8 px.',
         note='JASNÉ (zadanie majiteľa je zrejmé a príčina je zmeraná; VZHĽAD sa pred zmenou schvaľuje, R49). Dôležitosť nízka, zmena '
              'malá. (1) PRÍČINA: riadok tlačidiel cudzieho profilu na mobile (`profile/ProfileMobileView.tsx`, `grid grid-cols-3 '
              'gap-2`, r. 420) má v tretej bunke tlačidlo lajku (`ProfileLikeButton`, `!h-10 !flex-1 !rounded-2xl`) a vedľa neho '
              '`LikersHeartButton` s predvoleným `variant="bubble"` (kruh 28 px v cieli 32 × 32 px, `className="shrink-0"`, r. 483). '
              'Nález 429 (K86) pridal do `LikersHeartButton` variant `actionButton` (44 × 40 px, `rounded-2xl`, palec 16 px, '
              'schválené farby) a použil ho len v `ProfileDesktopHeader.tsx` (vlastný stĺpec mriežky `2.75rem`). Mobilné miesto '
              'použitia ostalo na pôvodnej bublinke: 429 bol nahlásený a schválený výslovne pre počítač (R124) a K86 vznikla pred '
              'pravidlom R126, ktoré vyžaduje skontrolovať rovnaké prvky inde v aplikácii. Variant teda nie je chybný, na mobile sa '
              'len nepoužíva. (2) SÚVISLOSŤ S 429: rovnaká komponenta a rovnaký rozmer cieľa; líši sa len umiestnenie (na počítači '
              'vlastný stĺpec mriežky, na mobile tretia bunka spolu s tlačidlom lajku). Vzor riešenia je už schválený a otestovaný v '
              '429, nič nové sa nevymýšľa. (3) MOŽNOSTI (vzhľad, R49). Rozmery sú MERANÉ v Chromiu na skutočnom `ProfileMobileView` '
              '(240 meraní: 6 jazykov, okno 320 až 430 px, počet lajkov 1 až 12 345); varianty A a B sú simulované úpravou DOM, nie '
              'hotovým kódom. A) `variant="actionButton"` v tretej bunke, kde je dnes (najmenšia zmena): bublinka 44 × 40 px, '
              'zaoblenie 16 px, odsadenie zhora aj zdola 0, ALE medzera lajk–bublinka ostáva 4 px (inde 8 px) a tlačidlo lajku sa '
              'zúži o 12 px (66 px pri okne 390 px, 42,7 px pri 320 px; dnes 78 a 54,7 px): počet lajkov presiahne okraj tlačidla v '
              '13 z 80 meraní (okno 320 a 360 px, počty 1 234 a 12 345, najviac 7,2 px na stranu); dnes je to 6 z 80 (len okno 320 px '
              'a počet 12 345, 1,2 px). B) ODPORÚČAM: ako na počítači (429): bublinka `variant="actionButton"` vo vlastnom 4. stĺpci '
              'mriežky `2.75rem` (pri nule lajkov bublinka nie je a mriežka ostáva na 3 stĺpce ako dnes); tlačidlo lajku je priamy '
              'potomok mriežky (`!w-full !min-w-0`, rovnako ako na počítači) a obaľujúci `div` odpadne. Namerané: bublinka 44 × 40 '
              'px, zaoblenie 16 px (rovnaké ako susedia), odsadenie zhora aj zdola 0, medzery 8 px medzi všetkými štyrmi tlačidlami, '
              'pravý okraj v rovine s okrajom riadku; tlačidlo lajku 96,7 px pri okne 390 px a 73,3 px pri 320 px (širšie než dnes), '
              'počet lajkov je vo všetkých 80 meraniach celý a najmenší odstup od okraja tlačidla je 8,1 px. Tri hlavné tlačidlá sú '
              'užšie (114 → 96,7 px pri 390 px; 90,7 → 73,3 px pri 320 px), no obsahujú len ikonu 20 px. C) ostane ako dnes. (4) '
              'KONTROLA PODĽA R126 (návrh, overí sa pri oprave): medzery rovnaké 8 px (dnes 8, 8, 4); rovnaký prvok má rovnaké '
              'rozmery ako protějšok: 44 × 40 px ako bublinka a hamburger na počítači; zarovnanie: horný a dolný okraj v jednej '
              'rovine so susedmi (dnes odsadené o 4 px); zaoblenie 16 px vo všetkých stavoch; farby sa nemenia (schválené v 429 a '
              'R51), kontrast vo svetlom aj tmavom režime sa overí snímkami; hierarchia: tlačidlo lajku ostáva hlavné. HĽADANIE '
              'PROTĚJŠKOV: ostatné výskyty bublinky lajkujúcich (karta ponuky a dopytu, portfólio, vlastný profil, fotoprehliadač) '
              'nie sú v riadku tlačidiel a vznikli podľa schválených návrhov (A2 až A5); iný protějšok riadka tlačidiel som nenašiel. '
              '(5) PLÁN OPRAVY (po schválení): `ProfileMobileView.tsx` má 771 riadkov (nad 500), takže treba NOVÚ výnimku (R119 '
              'platila len pre K85); cieľ je, aby sa počet riadkov NEZVÝŠIL (šablóna stĺpcov v jednom riadku a odstránenie '
              'obaľujúceho `div`; overí sa `wc -l`, inak sa zastavím a opýtam sa). Nové testy v novom súbore (napr. '
              '`ProfileMobileView.bublinkaVRiadku.test.tsx`, so skutočným `LanguageProvider`, podľa vzoru '
              '`ProfileDesktopHeader.bublinkaAMenu.test.tsx`); existujúci `ProfileMobileView.likersBubble.test.tsx` hľadá bublinku '
              'podľa názvu a nemení sa. Kontrola v Chromiu rovnakým meraním ako pri mapovaní a krok manuálu 37 (iPhone, cudzí profil, '
              'svetlý aj tmavý režim). Dopad na E2E: žiadny (v `frontend/e2e` je 163 súborov a žiadny nespomína bublinku lajkujúcich '
              'ani selektor mriežky tohto riadka). NEOVERENÉ: skutočný iPhone (Chromium ho nenahrádza) a Safari; varianty A a B sú '
              'merané simuláciou, nie hotovým kódom. Zatiaľ sa neopravuje. Odhad: nízky dopad · S.',
         dec=None, src='ručný test majiteľa po K87, krok 36 (16. 12. 2026): cudzí profil na mobile, vizuálny nález; príčina a rozmery zmerané agentom v K88 (Chromium, 240 meraní)'),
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
]
