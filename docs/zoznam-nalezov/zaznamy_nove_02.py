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
    dict(n=416, bucket=P, imp=S_, eff=ES, pkg='Preklady a hlášky',
         kratko='Po zlyhaní otvorenia konverzácie ostane trvalá veta „Používateľovi momentálne nie je možné napísať.“ aj vtedy, keď '
                'používateľ písať môže',
         what='Postreh kolegu pri K79 (8. 12. 2026; karta `karty/K79_spravy_5D.md`, časť 4 bod 2), potvrdené čítaním kódu (agent, '
              'K80, 8. 12. 2026). Stránka `/dashboard/messages?targetUserId=…` '
              '(`frontend/src/components/dashboard/modules/messages/DraftConversationDetail.tsx`) ukáže po zlyhaní „otvoriť '
              'konverzáciu“ popri oznámení s presným dôvodom aj trvalú vetu `messages.openUnavailable` „Používateľovi momentálne nie '
              'je možné napísať.“: stav `draft` je `null` pri KAŽDEJ chybe (r. 37; nastaví sa len pri úspechu v r. 88, `catch` v r. '
              '89 až 104 ukáže len oznámenie) a vetva `!draft` (r. 327 až 337) vždy vypíše túto vetu. Pri obmedzení počtu požiadaviek '
              '(429), chybe servera, výpadku siete aj pri konverzácii so sebou je veta nepravdivá: používateľ písať môže, len '
              'otvorenie zlyhalo. Pri skutočnom zákaze písať je veta na mieste. Správanie je staré, K79 ani K80 ho nemenia.',
         note='NEJASNÉ: o vzhľade a texte rozhoduje majiteľ (R49; opýtať sa pri riešení nálezu, R93). Možnosti: (A) pri chybe, ktorá '
              'nie je zákaz písať, ukázať vlastný stav s textom podľa dôvodu a tlačidlom „Skúsiť znova“; (B) trvalú vetu nechať len '
              'pri zákaze písať a pri iných chybách ukázať všeobecné „Nepodarilo sa otvoriť konverzáciu. Skúste to znova.“ (kľúč '
              '`messages.openFailed` už je preložený); (C) nechať. Odporúčanie: B (najmenšia zmena, text už existuje v šiestich '
              'jazykoch). Dôležitosť: stredná, zaradenie PRED (viditeľná chyba v texte), no stav je vzácny; spolu s nálezom 417 '
              '(každá návšteva spotrebuje dve volania obmedzovača) sa 429 dostane bližšie k bežnému používaniu. Neoverené: stav som v '
              'prehliadači nevyvolal. Do fronty nezaradené (majiteľ 8. 12. 2026 nariadil nové nálezy zatiaľ neopravovať, R112). '
              'Odhad: S.',
         dec=None, src='postreh kolegu v K79 (karta K79, 8. 12. 2026), potvrdené čítaním kódu (agent, K80); zápis schválil majiteľ 8. 12. 2026 (R112, otázka 3)'),
    dict(n=417, bucket=A, imp=N, eff=ES, pkg='Výkon a plynulosť',
         kratko='Stránka písania novému používateľovi volá „otvoriť konverzáciu“ pri jednej návšteve viackrát, lebo účinok závisí od '
                '`t`',
         what='Postreh kolegu pri K79 (8. 12. 2026; karta `karty/K79_spravy_5D.md`, časť 4 bod 3), potvrdené čítaním kódu (agent, '
              'K80, 8. 12. 2026). `DraftConversationDetail.tsx` r. 74 až 115: účinok, ktorý volá `openConversation(targetUserId)`, má '
              'závislosti `[t, targetUserId]` (r. 115). `t` je v `frontend/src/contexts/LanguageContext.tsx` `useCallback` so '
              'závislosťou `messages` (r. 232 až 238), ktorá závisí od jazyka (`useMemo` r. 206 až 214), takže `t` dostane novú '
              'identitu pri každej zmene jazyka vrátane načítania uloženého jazyka po prvom vykreslení. Účinok sa potom spustí znova: '
              'predošlé volanie sa zruší len v rozhraní (`cancelled`), požiadavka na server už odišla. Každé volanie počíta '
              'obmedzovač `messaging_open_rate_limit` (`backend/swaply/rate_limiting.py` r. 357 až 364: 30 pokusov za 5 minút, po '
              'prekročení blokovanie 15 minút).',
         note='JASNÉ: oprava je malá a nemení vzhľad: účinok nemá závisieť od `t` (texty chýb sa vezmú až v `catch` z poslednej '
              'hodnoty, napríklad cez `useRef`), takže sa spustí len pri zmene `targetUserId`. Dôležitosť: nízka, zaradenie PO (bežný '
              'používateľ limit 30 za 5 minút nedosiahne; pri dvoch volaniach na návštevu stačí 15 návštev, a vtedy sa ukáže '
              'zavádzajúca veta z nálezu 416). Neoverené: presný počet volaní v prehliadači pri zmene jazyka (postreh kolegu bol z '
              'prehliadača; agent ho zmeria pri kontrole K80 a uvedie v karte K80). Súvisí s nálezom 416. Do fronty nezaradené '
              '(R112). Odhad: S.',
         dec=None, src='postreh kolegu v K79 (karta K79, 8. 12. 2026), potvrdené čítaním kódu (agent, K80); zápis schválil majiteľ 8. 12. 2026 (R112, otázka 3)'),
    dict(n=418, bucket=P, imp=V, eff=EM, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='E-mailové adresy a texty z formulárov môžu odísť do Sentry: telo požiadavky aj lokálne premenné sa posielajú '
                'predvolene (aj pri `send_default_pii=False`)',
         what='Majiteľ 8. 12. 2026 (R112) nariadil zapísať možný únik e-mailovej adresy do logov ako samostatný nález; agent naň '
              'upozornil v návrhu K80 pri `logger.exception` v kontakte. SKÚŠKA (agent, K80, 8. 12. 2026; jednorazový test mimo '
              'repozitára, vymyslená adresa s doménou `.invalid`, `sentry-sdk` 2.74.0, nastavenia ako v `backend/swaply/settings.py` '
              'r. 293 až 302: `DjangoIntegration`, `send_default_pii=False`, bez `include_local_variables` a '
              '`max_request_body_size`): skutočný pohľad `contact_form_view` (`backend/accounts/views/contact.py` r. 108 až 140) '
              'vrátil pri zlyhaní odoslania e-mailu (`EmailMultiAlternatives.send` vyhodí výnimku) 500 a vytvoril jednu udalosť '
              'Sentry úrovne error. Adresa je v nej na šiestich miestach: v poli `request.data.email` (telo požiadavky ide do Sentry '
              'predvolene, `max_request_body_size="medium"`) a v lokálnych premenných (`vars`) dvoch rámcov zásobníka (`serializer`, '
              '`user_email` v `contact_form_view` r. 119 aj v `_send_contact_email` r. 29, `safe_email`, `text_message`); lokálne '
              'premenné idú predvolene (`include_local_variables=True`) a čistič kľúčov (`EventScrubber`) pozná len heslá, tokeny, '
              'cookies a podobné názvy, nie e-mail ani správu. Rovnako ide do udalosti aj text správy z formulára '
              '(`request.data.message` a päť hodnôt v `vars`). Pomocná skúška (jednoduchý skript s rovnakými nastaveniami SDK): aj '
              '`logger.error(…, adresa)` odíde do udalosti a `logger.info(…, adresa)` do jej sledu krokov (breadcrumbs), lebo '
              '`LoggingIntegration` je predvolená. OSTATNÉ MIESTA V KÓDE (čítanie kódu a AST sken backendu mimo testov, 13 volaní '
              'logovania alebo `print` s názvom „mail“): `contact.py` r. 71 až 81 pri konzolovom e-mailovom backende loguje na úrovni '
              'INFO adresu odosielateľa a prvých 500 znakov správy (v produkcii sa nepoužije: `settings_production.py` r. 301 pripína '
              'Resend), logy s adresou len pri `DEBUG` (v produkcii `DEBUG = False`, `settings_production.py` r. 20; vo vetve `else` '
              'ide log bez adresy): `accounts/services/password_reset_email.py` r. 129, `accounts/views/auth_registration_views.py` '
              'r. 389, `accounts/views/google_oauth_simple.py` r. 344, 355, 383 a 398, `accounts/views/password_reset.py` r. 155; '
              '`swaply/image_moderation.py` r. 59 loguje e-mail služobného účtu Google (nie osobný údaj, len pri `DEBUG` a '
              '`SAFESEARCH_DEBUG_LOG`); skripty správcu `create_superuser.py` a `list_users.py` píšu na terminál, nie do logov.',
         note='NEJASNÉ: oprava je voľba nastavenia s dopadom na ladenie, rozhodne majiteľ pri riešení nálezu (R93). Možnosti: (A) '
              '`include_local_variables=False` a `max_request_body_size="never"` v `sentry_sdk.init` (r. 293): do Sentry nepôjdu ani '
              'lokálne premenné, ani telá požiadaviek, zásobník, správa a sled krokov ostanú; (B) len rozšíriť zoznam čističa '
              '(`EventScrubber`) o názvy `email`, `user_email`, `message`: slabšie, lebo čistí podľa názvu kľúča a odvodené premenné '
              '(`safe_email`, `text_message`, `serializer`) by prešli; (C) len nastavenia v samotnom Sentry (Data Scrubbing) a zmluva '
              'so spracovateľom (N3): nič v kóde, no osobné údaje by do služby odišli; (D) nechať. Odporúčanie: A, doplniť test, že '
              'udalosť z pohľadu kontaktu neobsahuje adresu ani text správy, a v tej istej oprave posúdiť `logger.exception` v '
              '`contact.py` r. 125 (text výnimky môže obsahovať adresu; vzor z `79e57b86`: do logu len názov operácie a typ výnimky). '
              'Dôležitosť: vysoká (osobné údaje používateľov odchádzajú tretej strane; súvisí s právnymi dokumentmi N3 a monitoringom '
              'N11), zaradenie PRED (podľa mňa stačí PRED, nie HNEĎ: nie je isté, či je `SENTRY_DSN` v produkcii nastavený a koľko '
              'takých udalostí je, a majiteľ nariadil nález zatiaľ len zapísať; zmenu na HNEĎ rozhoduje majiteľ). Neoverené: skutočné '
              'udalosti v Sentry (nemám prístup), text výnimiek Resend a Anymail (môže obsahovať adresu príjemcu), ostatné koncové '
              'body s e-mailom v tele (prihlásenie, registrácia, reset hesla, overenie e-mailu; ten istý mechanizmus SDK, ale '
              'nespúšťal som ich). Do fronty nezaradené (R112). Odhad: M (dve nastavenia, test a prehľad ďalších logov s e-mailom).',
         dec=None, src='pokyn majiteľa 8. 12. 2026 (R112), upozornenie agenta v návrhu K80; skúška a čítanie kódu (agent, K80)'),
]
