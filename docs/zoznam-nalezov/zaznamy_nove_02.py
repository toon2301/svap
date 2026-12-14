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
    dict(n=424, bucket=P, imp=N, eff=ES, pkg='Preklady a hlášky',
         kratko='pri skutočnom zákaze písania ukáže oznámenie pri otvorení konverzácie všeobecnú vetu servera, trvalá veta na stránke '
                'inú',
         what='Zistené v K84 (agent, 14. 12. 2026) pri overovaní nálezu 423, čítaním kódu a dočasnou sondou (test so skutočným '
              '`LanguageProvider` a skutočnými pomocníkmi chýb, po behu zmazaný; vypisovali sa len áno/nie a počty, nie texty). `POST '
              '/auth/messaging/conversations/open/` odpovie pri každom nedostupnom cieli (blokovanie, staff účet, neverejný, '
              'neexistujúci alebo neaktívny účet) jednotným 404 s telom `code: NOT_FOUND` a `error_code: request_failed` (overené '
              'sondou v Django test klientovi: stav 404, kľúče tela `code`, `details`, `error`, `error_code`, `message`, '
              '`timestamp`). `getMessagingErrorMessage` (`frontend/src/components/dashboard/modules/messages/messagingApi.ts`, r. 200 '
              'až 202) vracia v tejto vetve `responseMessage || unavailableFallback || fallback`, kde `responseMessage` je preklad '
              '`error_code` (`messagingServerErrorText`, zámer K79, test `messagingApi.chybaServera.test.ts`). Pre `request_failed` '
              'je to všeobecná veta „Došlo k chybe pri spracovaní požiadavky“ („An error occurred while processing the request“), '
              'takže veta o zákaze (`unavailableFallback`) sa k slovu nikdy nedostane. Výsledok v `DraftConversationDetail.tsx` pri '
              'skutočnom zákaze: oznámenie ukáže túto všeobecnú vetu a trvalá veta na stránke „Používateľovi momentálne nie je možné '
              'napísať.“ (`messages.openUnavailable`), teda dve rôzne vety pre ten istý stav. Sonda potvrdila v sk aj en: oznámenie '
              'sa zavolalo raz a jeho text sa nerovná ani vete o zákaze, ani vete „Nepodarilo sa otvoriť konverzáciu. Skúste to '
              'znova.“.',
         note='JASNÉ (kód prečítaný a sonda spustená); oprava je na rozhodnutí majiteľa (R93). Dopad: len text oznámenia pri vzácnom '
              'prípade (blokovanie, súkromný alebo zmazaný účet pri otvorení konverzácie); nič sa nestratí a trvalá veta na stránke '
              'je správna. MOŽNOSTI: A (odporúčam) v `DraftConversationDetail.tsx` ukázať pri skutočnom zákaze v oznámení priamo '
              '`messages.openUnavailable` (rovnakú vetu ako trvalá veta), bez zmeny `messagingApi.ts`; súbor má 540 riadkov a výnimka '
              'R118 platila len na zásah nálezu 423, takže by bolo treba novú výnimku, alebo výber vety dať do malého nového súboru '
              '(čistá funkcia s vlastnými testami). B zmeniť prednosť vo vetve 403/404 v `messagingApi.ts` (539 r., nad 500, treba '
              'výnimku; zasiahne všetkých volajúcich, pozri nález 425). C nechať tak. SÚVISÍ: 423 (hotový), 425 (rovnaká vetva tej '
              'istej funkcie, rozhodnúť spolu). Test patrí do nového súboru k `DraftConversationDetail.chyba403.test.tsx` (skutočný '
              '`LanguageProvider`, telo chyby ako zo servera), mutačne overiť. Zatiaľ sa neopravuje. Odhad: nízky · S.',
         dec=None, src='overenie nálezu 423 (agent, K84, 14. 12. 2026): čítanie kódu, sonda v Jeste a v Django test klientovi'),
    dict(n=425, bucket=P, imp=S_, eff=EM, pkg='Preklady a hlášky',
         kratko='stav 403 sa v oznámeniach akcií správ berie ako zákaz písania aj pri zlyhaní ochrany CSRF (ostatní volajúci '
                'getMessagingErrorMessage)',
         what='Zistené v K84 (agent, 14. 12. 2026) pri hľadaní rovnakého vzoru po oprave nálezu 423, čítaním kódu (nič sa '
              'nespúšťalo). `getMessagingErrorMessage` (`frontend/src/components/dashboard/modules/messages/messagingApi.ts`, r. 200 '
              'až 202) vráti pri stave 403 alebo 404 text `responseMessage || unavailableFallback || fallback`, teda vetu o '
              'nedostupnosti, ak server nepošle preložiteľný kód. Nález 423 opravil len `DraftConversationDetail.tsx` (pri otvorení '
              'konverzácie môže 403 prísť len z ochrany CSRF), aby `unavailableFallback` pri 403 neposielal. Ostatní volajúci ho '
              'posielajú vždy: `ProfileOffersSection.tsx` r. 249, `ProfileOffersMobileSection.tsx` r. 236 a '
              '`useForeignProfileActions.ts` r. 59 (otvorenie konverzácie z profilu a z ponuky, rovnaký koncový bod ako pri 423), '
              '`ProfileShareModal.tsx` r. 207 a `OfferShareModal.tsx` r. 238 (zdieľanie), `ForwardMessageModal.tsx` r. 96 '
              '(preposlanie), `useConversationComposerController.ts` r. 147 (odoslanie správy), `useConversationActionsController.ts` '
              'r. 153 a 192, `ConversationsList.tsx` r. 403 a `DraftConversationDetail.tsx` r. 281 (odoslanie prvej správy). Pri '
              'zlyhaní ochrany CSRF (403 s obyčajným textom, bez `code` aj `error_code`) tak oznámenie ukáže vetu o nedostupnosti '
              'namiesto všeobecnej vety o zlyhaní. NEZMAPOVANÉ: ktoré z týchto koncových bodov vedia vrátiť skutočné 403 (napríklad '
              '`PermissionDenied` pre nečlena konverzácie, kód `recipient_unavailable`, kódy `message_request_*`), takže 403 sa nedá '
              'všade brať ako dočasné zlyhanie.',
         note='NEJASNÉ (najprv mapovanie, potom otázka majiteľovi, R93). Dopad: oznámenie pri vzácnom zlyhaní CSRF (musí zlyhať aj '
              'automatické opakovanie s novým tokenom v `lib/api.ts`) ukáže zavádzajúcu vetu; nič sa nestratí. NÁVRH MAPOVANIA: pre '
              'každý z uvedených koncových bodov (`backend/messaging/api/*`) vypísať stavy a kódy, ktoré vie vrátiť, a podľa toho '
              'rozhodnúť, či sa 403 má brať ako nedostupnosť podľa kódu a tvaru chyby (ochrana CSRF posiela obyčajný text bez '
              'obálky), alebo len pri vybraných volajúcich. `messagingApi.ts` má 539 riadkov (nad 500): pred zásahom sa opýtať na '
              'výnimku, alebo novú klasifikáciu dať do nového súboru ako pri K79. SÚVISÍ: 423 (hotový), 424 (rovnaká vetva tej istej '
              'funkcie, rozhodnúť spolu). Zatiaľ sa neopravuje. Odhad: stredný · M.',
         dec=None, src='hľadanie rovnakého vzoru po oprave nálezu 423 (agent, K84, 14. 12. 2026): čítanie kódu'),
    dict(n=426, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='nepoužívané komponenty portfólia PortfolioFeaturedCard.tsx a PortfolioGrid.tsx a zvyšný riadok useApi.ts v '
                'jest.config.js',
         what='Zistené v K84 (agent, 14. 12. 2026) pri práci na bublinke lajkov v karte portfólia (nález 262, krok A3). (1) '
              '`frontend/src/components/dashboard/modules/profile/PortfolioFeaturedCard.tsx` (32 r.) a `PortfolioGrid.tsx` (38 r.): '
              'hľadanie celého názvu (hranica slova) cez `frontend/src` aj `frontend/e2e` (importy, testy aj reťazce) nenašlo nič '
              'okrem vlastnej definície, takže ich neimportuje ani produkčný súbor, ani test. Kartu portfólia vykresľuje v aplikácii '
              'len `PortfolioCard.tsx`, a to cez `PortfolioReorderableLayout.tsx` (volaný z `ProfilePortfolioSection.tsx`); oba '
              'nepoužívané súbory len obalujú `PortfolioCard`. (2) `frontend/jest.config.js` r. 67 má vylúčenie z pokrytia '
              '`\'!src/hooks/useApi.ts\'` pre súbor, ktorý zmazal nález 420 (K83); nález 422 (K84) odstránil len riadok pre '
              '`useErrorHandler.ts`, tento ostal (je navyše zbytočný aj inak: o riadok nižšie je `\'!src/hooks/**\'`). Obe veci nemajú '
              'dopad na správanie.',
         note='JASNÉ. Nízky dopad, rovnaký postup ako pri nálezoch 420 a 422: pred zmazaním znova hľadať názov aj bez prípony '
              '(dynamický import, reťazce v E2E), zmazať súbory, `tsc`, `next build`, celý Jest; mazanie len so súhlasom majiteľa. '
              'Súbory nemajú nad 500 riadkov. Zatiaľ sa neopravuje (mimo schváleného rozsahu K84). Odhad: nízky · S.',
         dec=None, src='práca na nálezoch 262 (A3) a 422 (agent, K84, 14. 12. 2026): hľadanie importov cez frontend/src a frontend/e2e'),
    dict(n=427, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='počet lajkov na zadnej strane karty ponuky na počítači sa formátuje vždy po slovensky, na mobile podľa jazyka '
                'rozhrania',
         what='Zistené v K84 (agent, 14. 12. 2026) pri náhrade riadku lajkov bublinkou (nález 262, krok A2); správanie je staršie a '
              'krok A2 ho zámerne zachoval (parameter `numberLocale` v `likers/LikersBubble.tsx`). `OfferCardBack.tsx` (zadná strana '
              'karty ponuky na počítači) formátuje počet lajkov vždy cez `Intl.NumberFormat(\'sk-SK\')`, kým '
              '`ProfileOfferDetailMobileContent.tsx` (mobilný detail) cez jazyk rozhrania. Pri angličtine sa tak 1234 lajkov ukáže na '
              'počítači ako „1 234“ (pevná medzera) a na mobile ako „1,234“. Dosah je malý (tisíce lajkov na jednej ponuke).',
         note='JASNÉ. Nízky dopad, malá zmena: v `OfferCardBack.tsx` odovzdať do `numberLocale` jazyk rozhrania (overiť, čo komponent '
              'z `useLanguage` už dostáva) a upraviť test `OfferCardBack.bublinka.test.tsx`, ktorý dnes formát `sk-SK` zamyká. Pozor '
              'na E2E (Codex): `expectWatchLikeSummary` v `frontend/e2e/support/offer-watch-card-actions.ts` povoľuje v čísle lajkov '
              'len cifry a medzery (regulárny výraz `/^\\d[\\d\\s\\u00a0\\u202f]*$/`); anglický formát s čiarkou od tisíca by ho nesplnil, '
              'testovacie dáta majú malé počty. Zatiaľ sa neopravuje. Odhad: nízky · S.',
         dec=None, src='náhrada riadku lajkov bublinkou, krok A2 nálezu 262 (agent, K84, 14. 12. 2026): porovnanie počítača a mobilu'),
]
