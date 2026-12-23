# K95 — zápis zlúčenia K94, mapovanie kandidátov a návrh rozsahu K95

## 1. Zápis zlúčenia K94 (PR #378)

PR #378 (vetva `K94`, posledný commit `a95650d8`) zlúčil majiteľ 22. 12. 2026 o 12:48:07 UTC, merge `342a69dc140c02391d70536bef442ea87808fe03` (overené cez `gh api repos/toon2301/svap/pulls/378`: `state` closed, `merged` true, base `main`, head `K94`, zlúčil `toon2301`). `main` je po zlúčení `342a69dc` (`git merge-base --is-ancestor 342a69dc origin/main`: áno). Majiteľ potvrdil, že všetkých päť služieb na Railway beží na `342a69dc`.

`zapis.py zlucene --vetva K94 --pr '#378' --merge 342a69dc --cas '22. 12. 2026 o 12:48 UTC'` označil ako zlúčené nálezy **453 a 349**. Oba mali `zlucene=False` a žiadny z nich nemá pole `rucny_test`, takže po zlúčení nezostal nič čakajúce. Príkaz bežal najprv s `--na-sucho`, potom ostro.

Hlavička zoznamu a denník (`zapis.py zmena`): nový prvý segment `main` `342a69dc` pred reťazcom „predtým `main` `58f13791` …“, ktorý sa nemenil (dĺžka `kod` 10 232 → 11 214 znakov, strop je 20 000).

Stav vetiev a PR na GitHube (`gh api`, `git ls-remote`): vetva `K95` na origine pred touto prácou neexistovala; otvorený je jediný PR, a to starý diagnostický PR #191 („134-diag … NEZLUČOVAŤ“), ktorý s dávkami nesúvisí. Vetva `K94` na origine ostala (zlúčená). Staré vetvy z októbra 2026 (`auth-session-review`, `search-*`, `google-login-recovery`) nie sú zlúčené (stovky commitov za `main`) a týchto dávok sa netýkajú.

## 2. Ručný test K94 sa nevyžaduje (správa majiteľa, 22. 12. 2026)

Majiteľ napísal, že sa podľa schváleného postupu R130 ručné testy K94 nevyžadujú a nebudú sa vykonávať nad rámec stanoveného rozsahu bez reálneho prínosu. Zápis to zachytáva takto:

| Čo | Zápis |
| --- | --- |
| 453 a 349 | zlúčené, bez `rucny-test` (nemajú pole `rucny_test`, krok manuálu pre ne neexistuje) |
| Nové nálezy 454, 455, 456 | sú už v zozname z K94 (PRED NASADENÍM, bez opravy podľa rozhodnutia majiteľa); tento zápis ich nemení |
| Číslované rozhodnutie | žiadne nové: potvrdenie R130 nie je rozhodnutie o nálezoch, zapísané je v denníku a v tejto časti |

Ručné testy K84 (424, 425, 427) zostávajú čakať, ako boli.

## 3. Kontrola po sebe (R103, primerane rozsahu zápisu)

Zápis mení len dáta zoznamu (`zaznamy_hotove_05.py`, `stav.py`, `ZOZNAM.md`) a túto kartu, aplikačný kód, testy ani E2E nie. Plný rozsah R103 sa týka až implementácie K95.

- **Zdroj údajov o zlúčení:** `gh api repos/toon2301/svap/pulls/378` a `git log -1 --format=%cI 342a69dc` (13:48:07 +01:00 = 12:48:07 UTC), nie odhad.
- **Čas v hlavičke:** UTC, rovnako ako pri K93 (git ukazuje čas v pásme +01:00, preto sa líši o hodinu).
- **Počty:** `zapis.py stav` pred aj po zápise ukazuje 456 nálezov, HNEĎ 0, PRED 37, PO 132; hotové 249 a 3 čakajú na ručný test (252 pred zlúčením predstavovalo to isté, len 453 a 349 ešte čakali na zlúčenie).
- **Tvrdenia o nálezoch 454 až 456 v denníku:** prečítané proti ich záznamom v `zaznamy_nove_02.py` (HTTP je ohraničené životnosťou access tokenu, WebSocket nie; 455 sa týka deaktivácie a reaktivácie v jednej transakcii; 456 okna pred vstupom do skupiny), nie z pamäte. Pôvodný návrh textu tvrdil, že nálezy nemajú produkčného volajúceho; zistil som, že to platí len pre 455 (454 aj 456 sa týkajú skutočných ciest), a tvrdenie som z denníka odstránil.

## 4. Výsledok kontrol zápisu

- **`build.py --check`:** „ZOZNAM.md zodpovedá dátam“, kód 0.
- **Testy zoznamu** (`pytest testy`, plný beh po vymazaní `__pycache__`, so `PYTHONDONTWRITEBYTECODE=1`): 755 prešlo, 2 preskočené, 307,71 s, kód 0. Dva preskočené prípady sú `testy/test_prikazy_fronta.py:36` („fronta je kratšia než test vyžaduje“), rovnako ako po K93, kde bolo 751 prešlo a 2 preskočené. Po behu bajtkód v adresári zoznamu neostal.
- **Druhý beh po zápise nálezu 457, denníka a časti 5 a 6 tejto karty:** `build.py --check` kód 0; testy zoznamu 757 prešlo, 2 preskočené (rovnaké dva prípady), 274,92 s, kód 0. Tretí beh po oprave jednej vety v zázname nálezu 457 (zneplatnenie sa týka všetkých zariadení): 757 prešlo, 2 preskočené, 264,85 s, kód 0. Prírastok o dva prešlé testy oproti prvému behu (755) zodpovedá pribudnutému otvorenému nálezu 457: dve funkcie v `testy/test_celok.py` (r. 156 a 165) sú parametrizované podľa otvorených nálezov, takže každý nový otvorený nález pridá dva testy.
- **Dopad na E2E:** žiadny, zmenili sa len dáta zoznamu a táto karta.

## 5. Mapovanie kandidátov na K95 (čítaním kódu, bez zmeny aplikačného kódu)

Platí R122: neopakuje sa mapovanie z karty K94 tam, kde sa kód nezmenil; overené bolo len to, čo sa mohlo zmeniť alebo čo K94 nezmapovala. Všetko nižšie je z `main` `342a69dc`, bez reprodukcie na živom serveri.

### 5.1 OW-17: otvorený panel vyhľadávania pohltí prvý klik na otočenie karty (PRED, stredný · M)

- **Príčina (overené v kóde):** `SearchLayout.tsx:191` registruje na `document` poslucháča `mousedown` (`handleClickOutside`, r. 151 až 177). Ten pri stlačení myši mimo panela hneď zavolá `handleCloseAuxiliaryPanel()`. Mriežka sa tým prepne z `lg:grid-cols-[280px_280px_1fr]` (pri `xl` 384 px) na `[280px_0px_1fr]` (r. 199 až 201), takže sa výsledky posunú doľava ešte pred uvoľnením tlačidla. Tlačidlo „Otočiť“ je po posune inde, než kde sa stlačilo, a `click` preň nevznikne. Register (`docs/testing/findings-register.md`, r. 53) to potvrdil na Railway a uvádza posun karty z x ≈ 922 na x ≈ 666; po Escape (panel zatvorený, stĺpec má šírku 0) sa karta otočí hneď.
- **Súčasné výnimky** (r. 154 až 174): otvorený filter (`body.filter-modal-open`), stlačenie vnútri panela a tlačidlá Vyhľadávanie a Upozornenia v ľavom menu (zatvorenie pri stlačení by ich ťuk hneď znova otvoril). Panel otvárajú len tieto dve tlačidlá: jeho stav je lokálny `useState` (r. 28 a 29) a otvárajú ho iba obsluhy `handleSidebarSearchClick` a `handleSidebarNotificationsClick` (r. 58 až 66); ostatné miesta (r. 77, 96, 139 až 141) ho len zatvárajú.
- **Navrhované riešenie (A):** o tom, či sa panel zatvorí, sa rozhoduje naďalej pri `mousedown` (rovnaká klasifikácia a rovnaké výnimky), no zatvorí sa až pri následnom `click`. Príznak sa pri každom `mousedown` prepíše a po `click` zruší, takže klik z klávesnice bez stlačenia myši panel nezatvorí (ako doteraz) a nezostane zastaraný. Prvé kliknutie teda otočí kartu a panel sa zatvorí hneď po ňom.
- **Prečo nie jednoduchá výmena `mousedown` za `click` (C):** `click` po potiahnutí myši vznikne na spoločnom predkovi, takže výber textu potiahnutý z poľa v paneli von by panel zatvoril (doteraz ostáva otvorený, lebo stlačenie bolo vnútri). Poslucháč na `document` beží aj po obsluhách Reactu, takže ak klik odstráni prvok panela z DOM, `contains` je nepravdivé a panel by sa zatvoril omylom. Návrh A oba prípady rieši tým, že klasifikácia ostáva pri stlačení.
- **Prečo nie odložený posun rozloženia (B):** mení rozloženie mriežky a vzhľad (R49, R126) a rieši až následok.
- **Súbory:** `SearchLayout.tsx` (257 r., bez výnimky z 500 riadkov). Existujúce testy, ktoré dnešné správanie fixujú, v `SearchLayout.navigation.test.tsx` (354 r.): r. 268 (zatvorí na stlačenie mimo), r. 276 (stlačenie v ľavom menu), r. 284 (otvorený filter), r. 261 (vnútri panela ostane), r. 103 (komentár) a kontroly počtu poslucháčov r. 212 a 329 až 345. Pribudne nový súbor testov so skutočnými postupnosťami udalostí.
- **Viditeľná zmena:** panel sa zatvorí pri uvoľnení tlačidla myši, nie pri stlačení; vzhľad sa nemení. Preto krok manuálu na počítači.
- **Dopad na E2E:** podmienený, pravdepodobne žiadny. Špecifikácie `search-panel-return`, `search-panel-fixture` a `search-preview-tab-top` kliknú naplno (stlačenie aj uvoľnenie) a skončia v rovnakom stave; `page.mouse.down()` samostatne používa len `search-mobile-cards.spec.ts:169`, a to na mobile, kde sa tento panel nezobrazuje ako stĺpec. Overí Codex.

### 5.2 APP-03: slovenské literály vo vyhľadávaní (PRED, stredný · S): záznam je zastaraný

- **Zistenie:** K94 vychádzala z čísel K63 (9 miest v `app/search/page.tsx` a 7 v štyroch menších súboroch). Tie už neplatia: krok 4 nálezu 176 (K66, 29. 11. 2026) „hľadanie“ preložil (176 to uvádza: 84 nových kľúčov, `app/search/page.tsx` 648 → 649 r.). Záznam APP-03 sa nikdy nezatvoril, preto ostal v tabuľke PRED.
- **Overenie teraz:** (1) sken 11 súborov (`app/search/page.tsx` a desať komponentov z `components/search`: `SearchUsersResults`, `SearchOffersTab`, `FilterChips`, `SearchOfferCard`, `SearchOfferCardMobile`, `SearchFilterSelect`, `SearchSortSelect`, `SearchOfferCardAuthorHeader`, `SearchResultSkeleton`, `SearchLayout`) na riadky s diakritikou mimo `t()`: 0; (2) sken textov medzi značkami JSX a atribútov `aria-label`, `title`, `placeholder`, `alt`, `label` bez `t()` v `app/search/page.tsx` a vo všetkých `.tsx` súboroch `components/search` bez testov: 4 nálezy, všetko názvy značiek `Facebook`, `Instagram`, `LinkedIn`, `YouTube` v `SearchUsersResults.tsx:206-227` (vlastné mená, nie preklady); (3) kľúče `search.tabAll`, `search.tabPeople`, `search.tabOffers`, `search.showMorePeople`, `search.showMoreOffers`, `search.offerTypeAll`, `search.offerTypeSeeking` a `requests.userFallback` existujú neprázdne vo všetkých šiestich katalógoch (`sk`, `en`, `cs`, `pl`, `de`, `hu`); (4) existujú testy prekladov `FilterChips.translations.test.tsx` a `SearchUsersResults.translations.test.tsx`.
- **Čo som nerobil:** sken nechytí texty skladané za behu ani hlášky zo servera (nález 385) a nespúšťal som aplikáciu v každom jazyku.
- **Návrh:** zatvoriť ako už opravené v K66 (súčasť 176, krok 4), po súhlase majiteľa; zatvorenie bez novej opravy sa vždy pýta (AGENTS.md). Výnimka z 500 riadkov pre `app/search/page.tsx` sa teda nepotrebuje a K94 ju nemusela schvaľovať.

### 5.3 Nález 14: mobilné Späť v konverzácii pridá nový záznam `/dashboard/messages` (PRED, stredný · M)

- **Príčina (overené v kóde):** šípka v konverzácii volá `handleMobileMessagesBack` (`useDashboardBackHandlers.ts:69-79`). Keď konverzáciu neotvorila appka z profilu (nález 160), spadne na `navigateMessagesUrl()`, ktoré bez parametra robí `pushState` adresy zoznamu (`messagesRouting.ts:40-54`). Konverzácia sa z `ConversationsList.tsx` otvára tiež cez `pushState` (`navigateMessagesUrl(<id>)`, r. 283, 318, 673, 859). Z postupu zoznam (A) → konverzácia (B) → šípka vznikne história A, B, C (C = zoznam) a tlačidlo Späť v prehliadači vráti na B, teda na tú istú konverzáciu.
- **Už vyriešené (160):** konverzácia otvorená z profilu má v `history.state` značku (`messagesProfileOrigin.ts`) a šípka robí skutočné `history.back()`.
- **Navrhované riešenie (B, odporúčané):** značku „otvorené v aplikácii zo zoznamu“ nastaví `navigateMessagesUrl` pri `pushState` konverzácie, keď aktuálna adresa je zoznam; šípka potom použije existujúce `history.back()` (vrátane ochrany proti dvojitému ťuknutiu `backInFlight`). Bez značky (odkaz, F5 v novej karte, notifikácia) sa použije `navigateMessagesUrl(null, { mode: 'replace' })`, takže história nerastie. Reuse podľa R122: rovnaký mechanizmus ako pri 160 a 174.
- **Alternatíva (A, minimálna):** len `replace` namiesto `push` vo fallbacku. História nerastie, no po šípke ostane v histórii dvakrát zoznam, takže prvé Späť v prehliadači „nič nespraví“.
- **Súbory:** `messagesRouting.ts` (55 r.), `messagesProfileOrigin.ts` (172 r.) alebo nový malý súbor, `useDashboardBackHandlers.ts` (89 r.); `ConversationsList.tsx` (864 r.) sa nemení, lebo značka sa nastavuje v `navigateMessagesUrl`. Ak by sa to pri implementácii ukázalo ako nepravda, zastavím sa a opýtam sa na výnimku. Testy: nový súbor so skutočnou históriou jsdom (A → B → šípka: dĺžka histórie sa nezvýši a nasleduje `history.back()`; bez značky: `replace`; profil z 160 ostane); `useDashboardBackHandlers.test.ts` má 584 riadkov, preto doň len málo alebo nič.
- **Súvisiace, len nahlásené:** `ConversationDetail.tsx:551` a `useConversationActionsController.ts:184` volajú `navigateMessagesUrl()` s `pushState` zoznamu pri iných odchodoch z konverzácie (napr. po zmazaní). Mohli by mať rovnakú pascu; neoveroval som ich a v K95 ich nemením.
- **Overenie:** testy jsdom a skutočná história v Chromiu (mobilný viewport). Na iPhone Safari (potiahnutie späť od okraja) overiť nedokážem, preto krok manuálu.

### 5.4 OW-07: skutočné vypršanie prihlásenia (PRED, vysoký · S)

- **Čo už je pokryté testami:** backend `test_expired_refresh_cookie_is_rejected` (`test_auth_session_contract.py:129`) a `test_logout_blacklists_captured_refresh_cookie` (r. 115); frontend `api.ts:763-771` po zlyhanom obnovení zavolá `markSessionInvalid()` a vyšle `auth:session-invalid` (`api.test.ts:302`), `AuthContext.tsx` na to zruší `/me`, vynuluje používateľa, zmaže `searchRecentResults_<id>` z `localStorage`, zavolá `clearFeedReturn()` a na `/dashboard` a `/search` presmeruje na `/` (`AuthContext.test.tsx:221`). Pamäť posunu vyhľadávania (`sessionStorage`, `searchScrollMemory.ts`) ukladá polohu posunu, adresu stránky (aj s hľadaným výrazom) a číslo účtu, nie výsledky (komentár v kóde: „without putting results into storage“); snímka je viazaná na účet (`viewerId`). Pri overení sa pozriem, čo po vypršaní v `sessionStorage` ostane.
- **Čo pokryté nie je:** skutočné vypršanie v prehliadači a to, či po presmerovaní tlačidlo Späť (vrátane pamäte stránok prehliadača) neukáže staré výsledky. Register (r. 38): E12 overil odhlásenie v druhej karte a Späť, nie vypršanie.
- **Plán overenia (bez zmeny kódu):** Chromium proti lokálnemu backendu so skrátenou životnosťou tokenov nastavenou mimo repozitára (`SIMPLE_JWT` sa v `settings_split/jwt.py` nedá zmeniť premennou prostredia, preto samostatný súbor nastavení v scratchpade); počítač aj mobilný viewport; kontrola, že po vypršaní sa výsledky nezobrazia, `localStorage` je čistý a Späť po presmerovaní neukáže staré výsledky. Potvrdený únik by som nahlásil a zastavil sa (rozsah opravy je vtedy neznámy). WebKit a iPhone tu overiť nejde.

### 5.5 Nový nález 457: obnova hesla nezneplatní existujúce prihlásenia (PRED, stredný · S)

Zistené pri hľadaní, čo robí odhlásenie a čo obnova hesla (kontext OW-07). Podrobnosti sú v zázname nálezu 457: po `user.set_password()` a `user.save()` (`password_reset.py:151-152`) ostávajú refresh tokeny platné a pri `ROTATE_REFRESH_TOKENS=True` sa dajú obnovovať ďalej. Existuje hotový pomocník `blacklist_user_tokens` (`authentication_helpers.py:247`, používa ho anonymizácia a K94). Samostatná zmena hesla v nastaveniach neexistuje. Zmena správania, preto R93: majiteľ rozhoduje A, B alebo C (odporúčam A).

### 5.6 Nálezy 266 a 304: súkromie fotiek správ a S3 (PRED, stredný · S)

- **Kód (overené):** fotky správ idú do súkromného úložiska (`PrivateMessageStorage`: `default_acl = "private"`, `querystring_auth = True`, `messaging/storage.py:32-37`) pod prefix `messages/`, servíruje ich proxy `MessageImageView` (`messaging/api/message_views.py:241`). Verejné prefixy podľa kódu: `avatars/` (`accounts/avatar_images.py:26`), `conversation-avatars/` (`messaging/models.py:32`), `media/` (`feed_image_processing.py:221`, README r. 125). Čakajúce obrázky ponúk a Nástenky idú do `uploads/` (`skills_upload.py:99`, `feed_uploads.py:209`).
- **Nález 304:** README (r. 89 až 102) radí bucket policy s `Principal "*"` a `s3:GetObject` na `arn:aws:s3:::TvojBucket/*`, teda na celý bucket. Ak ju majiteľ použil doslova, sú verejné aj `messages/*` a `uploads/*`, čo odporuje súkromiu fotiek správ aj moderácii (neschválené obrázky). Kľúče obsahujú náhodné `uuid4`, takže nie sú uhádnuteľné, no súkromné nie sú.
- **Návrh:** (1) K95: prepísať časť README na politiku podľa prefixov (verejné len potrebné prefixy, výslovné upozornenie, že `messages/*` a `uploads/*` verejné byť nesmú); je to len dokumentácia. (2) Nález 266 a skutočný stav bucketu overí len majiteľ v konzole AWS (Permissions → Bucket policy a Block public access); stačí poslať text politiky s nahradeným názvom bucketu. Čo je v skutočnosti v bucketi, z kódu nezistím.

### 5.7 Čo do K95 nenavrhujem

| Nález | Dôvod |
| --- | --- |
| 454, 455, 456 | majiteľ ich 22. 12. odložil (spoločné riešenie, napr. pravidelné overovanie WS); ak sa vrátia, kandidát na R136 |
| 347 | čaká na R140 (výsledky dotazu majiteľa na účty `is_staff` a `is_superuser` s ponukami) |
| 92 | iPhone dialógy orezané hore (hypotéza `90vh` voči `dvh`, neoverená); v Chromiu sa nedá potvrdiť, potrebuje majiteľov iPhone |
| 31 | nestabilné Jest testy: oprava by si vyžadovala zvýšiť timeouty, čo `AGENTS.md` zakazuje bez dôkazu o príčine |
| 262 | Nástenku chce majiteľ najprv samostatne prebrať (R123), potom etapy B a C |
| 391 | skupina PO (nízky dopad); R93 ho pýta, až keď príde rad |
| 245 | príčina 403 vo WebKite nie je potvrdená (karta K94, časť 6) |
| 353, 319, 207, 36, 259, 261, 283 až 289, 294, RET-01 až RET-03 | vzhľad (R49), meranie na zariadení alebo nízky dopad; dôvody po jednom sú v karte K94, časť 6 |
| E2E položky (189, 209, 223, 225, 295, TEST-03/04/09/12 až 16/18) | oblasť Codexu |
| 358, 379, 176 | čakajú na majiteľa (fronta): kontrola v produkcii, dotaz na schválené fotky, kontrola prekladov rodeným hovorcom |

## 6. Návrh rozsahu K95 (schválené majiteľom 22. 12. 2026, R142)

Implementácia sa nezačala. Navrhovaná jedna vetva `K95`, samostatné commity:

| # | Obsah | Typ | Zložitosť a riziko | Testy |
| --- | --- | --- | --- | --- |
| 1 | Zápis schválenia (rozhodnutia, fronta) | zoznam | S | `build.py --check`, testy zoznamu |
| 2 | 457: zneplatnenie refresh tokenov po obnove hesla (ak A) | backend | S, stredné (zmena prihlásenia) | pytest: staré tokeny odmietnuté, nové prihlásenie funguje, cudzí používateľ nedotknutý, výpadok blacklistu neblokuje, zásahy do kódu |
| 3 | OW-17: zatvorenie panela na `click` s klasifikáciou pri `mousedown` | frontend | S až M, stredné | nový Jest súbor, úprava existujúcich testov v `SearchLayout.navigation.test.tsx`, zásahy do kódu, Chromium s reálnym rozložením pred a po oprave |
| 4 | 14: Späť v konverzácii skutočným krokom späť | frontend | M, stredné | nový Jest súbor s históriou jsdom, zásahy, Chromium (mobilný viewport) |
| 5 | 304: README podľa prefixov | dokumentácia | S | prečítanie proti kódu |
| 6 | OW-07: overenie vypršania (bez kódu), výsledok do zoznamu | overenie | S | Chromium, skrátené tokeny, počítač aj mobil |
| 7 | APP-03: zatvorenie ako opravené v K66 (po súhlase) | zoznam | S | sken z časti 5.2 |
| 8 | Karta, krok 42 manuálu, denník, hlavička | zoznam | S | `build.py --check`, testy zoznamu |

- **Výnimka z 500 riadkov:** nepotrebuje sa (všetky menené súbory majú pod 500 riadkov; test `useDashboardBackHandlers.test.ts` má 584, no zmení sa najviac málo, nové testy idú do nových súborov, R27).
- **R122:** používa sa existujúci `blacklist_user_tokens`, mechanizmus značky z 160 a 174 a existujúce `history.back()`; opravuje sa príčina (okamih zatvorenia, `pushState` pri Späť, chýbajúce zneplatnenie), nie prejav.
- **R126:** nemení sa vzhľad ani rozloženie, takže sa neuplatňuje; OW-17 mení len okamih zatvorenia panela.
- **R136:** nepoužije sa. Žiadna položka nie je zložitosť L ani rizikový zásah do dát; 457 je malé volanie hotového pomocníka s jasnou sémantikou. Ak by implementácia ukázala potrebu zásahu do WebSocketov alebo do modelu tokenov nad rámec A, zastavím sa a prehodnotím.
- **Ručné testy po nasadení (krok 42):** OW-17 na počítači; 14 na iPhone Safari (zoznam → konverzácia → šípka → Späť; konverzácia z profilu (160) ostane funkčná). 457: ručný test voliteľný (potrebuje e-mail a dve zariadenia), podľa R130 stačí automatický. 304 a 266: kontrola bucketu majiteľom v AWS.
- **Čo nebude overené:** iPhone a WebKit, živý S3 bucket, reálne vypršanie na zariadení majiteľa, a že obnova hesla naživo odhlási ďalšie zariadenie.

## 7. Schválenie majiteľa (22. 12. 2026, R142) a začiatok implementácie

Majiteľ schválil celý navrhovaný rozsah K95 vrátane nálezu 14 a plán automatických aj ručných testov. Znenie je v zázname R142 v zozname. Zhrnutie rozhodnutí:

- **457:** variant A (zneplatniť refresh tokeny po úspešnej obnove hesla existujúcim pomocníkom). **Pred implementáciou sa urobí nezávislá kontrola podľa R136**, hoci ju návrh v časti 6 neuvádzal (išlo o malé volanie hotového pomocníka). Kontrola má preveriť transakčné správanie, výpadok blacklistovania, súbežné obnovovanie tokenov, zachovanie funkčnosti nového prihlásenia a deklarovaný maximálny čas platnosti starých prístupových tokenov.
- **OW-17:** navrhovaná oprava je schválená.
- **14:** schválený. Pred implementáciou sa zmapujú aj dve ďalšie volania `navigateMessagesUrl()` (`ConversationDetail.tsx`, `useConversationActionsController.ts`). Ak majú rovnakú chybu, agent len predloží návrh ich zahrnutia a rozsah sa automaticky nerozširuje.
- **304 a 266:** oprava dokumentácie je schválená; skutočné nastavenie AWS sa preverí samostatne.
- **OW-07:** samostatné overenie v Chromiu je schválené.
- **APP-03:** zatvorenie ako opravené v K66 je schválené.
- Ak mapovanie a nezávislá kontrola neodhalia zásadný problém alebo potrebu rozšírenia rozsahu, agent pokračuje bez ďalšieho schvaľovania. Pri nepredvídanom riziku sa zastaví. PR otvára majiteľ.

**R136 a skúška pravidla.** R136 sa už raz použilo (K94, nález 349, karta `K94_zapis_K93.md`, časť 8.3). Kontrola pri 457 je teda druhé použitie. Údaje pre majiteľove vyhodnotenie skúšky (čo kontrolór našiel, koľko pripomienok bolo platných, približné trvanie) sa zapíšu do tejto karty po skončení kontroly.

**Prostredie na backendové testy.** V kontajneri nebol nainštalovaný Django. Virtuálne prostredie s Pythonom 3.11 a závislosťami z `requirements.txt`, `requirements-test.txt` a `requirements-dev.txt` je v pracovnom adresári mimo repozitára (nič sa nekomituje). Existujúce testy obnovy hesla a relácie (24) v ňom prešli.

## 8. Implementácia a výsledky (22. 12. 2026)

Vetva `K95` vychádza z `main` `342a69dc` (zlúčenie PR #378, K94). PR neotváram, otvorí ho majiteľ. Commity v poradí:

| Commit | Obsah |
| --- | --- |
| `1e1e4d8e`, `95f66d81`, `109fc27e` | zápis zlúčenia K94, mapovanie a návrh (nález 457), zápis schválenia majiteľa (R142) |
| `6f3092ba` | OW-17: panel vyhľadávania sa zatvára až pri kliknutí |
| `3978c187` | 14: šípka v konverzácii zo zoznamu nepridáva záznam |
| `587a9606` | 457: obnova hesla zneplatní refresh tokeny účtu |
| `bdd7199b` | 304: README, verejné čítanie S3 po prefixoch |
| `e16ac61d` | 14: šípka nahradí záznam len v adrese Správ (stráž) |
| `ed90bbcc` (zoznam) | hotové 14, 457 a 304, register (OW-07, OW-17, APP-03), nálezy 458 až 461, poznámky, táto časť karty, krok 42 manuálu, denník |
| `3ca62255` | 461: pomocník `clearAllRecentSearches()` na zmazanie histórie hľadaní všetkých účtov (časť 10) |
| `752cc972` | 461: história hľadaní sa maže pri strate prihlásenia (časť 10) |
| záverečné commity zoznamu (nález 461) | R143, hotové 461, nález 462, register (OW-07), poznámky, časť 10 tejto karty, denník |

**Úpravy oproti častiam 5 a 6.** Časť 5.3 uvádza dve ďalšie miesta s `navigateMessagesUrl()`; mapovanie pri implementácii našlo štyri (8.2, nález 458). Časť 6 uvádza, že R136 sa nepoužije; po pokyne majiteľa (časť 7) sa použilo pri nálezu 457 (8.3).

### 8.1 OW-17: panel vyhľadávania pohltí prvý klik (`6f3092ba`)

- **Oprava.** `SearchLayout.tsx` (257 → 272 r.): pri `mousedown` sa len posúdi, či je stlačenie mimo panela (rovnaká klasifikácia a rovnaké výnimky ako doteraz: panel, otvorený filter, tlačidlá Vyhľadávanie a Upozornenia v ľavom menu) a výsledok sa zapamätá. Panel sa zatvorí až v záchytnej fáze nasledujúceho `click`, takže ho zatvorí aj prvok, ktorý šírenie kliknutia zastaví. Každý kláves rozhodnutie zruší, aby neskoršie kliknutie z klávesnice panel nezatvorilo. Escape sa nemení. Je to variant A z časti 5.1. Rozloženie ani vzhľad sa nemenia (R49 a R126 sa neuplatňujú).
- **Testy.** V `SearchLayout.navigation.test.tsx` (354 → 466 r.) pribudol blok v slovenčine, ktorý kryje samotné stlačenie, zastavené šírenie, klávesnicu, označovanie z panela von a prepínanie z menu. Existujúce testy zatvárania teraz používajú celé kliknutie; v `SearchLayout.upozornenia.test.tsx` (506 r., nad 500) sa zmenilo 12 riadkov pridaných a 6 odobratých, teda len málo (R27). Jest `src/components/search`: 24 súborov, 363 testov prešlo. 7 zámerných pokazení kódu, každé zachytené aspoň jedným testom.
- **Chromium** (1366 × 900, skutočný lokálny backend, syntetické údaje): pred opravou stlačenie tlačidla „Otočiť“ zatvorilo panel ešte pred pustením tlačidla myši, tlačidlo sa posunulo (x 951 → 695) a karta sa neotočila. Po oprave jedno kliknutie kartu otočí a panel sa zatvorí.
- **Neoverené.** Prehliadače okrem Chromia. Dotykové zariadenia (panel je stĺpec len na počítači).

### 8.2 Nález 14: šípka v konverzácii (`3978c187`, `e16ac61d`)

- **Mapovanie ďalších volaní** (podmienka schválenia). `navigateMessagesUrl()` s predvoleným `push` volajú **štyri** miesta, nie dve ako uvádza časť 5.3: `useConversationActionsController.ts:184`, `ConversationDetail.tsx:551`, `ConversationsList.tsx:354` a `ConversationsList.tsx:394`. Zapísané ako nález 458 s možnosťami A, B a C; rozsah sa automaticky nerozšíril. Časť 5.3 sa tým opravuje.
- **Oprava (variant B z časti 5.3).** Konverzácia otvorená nad zoznamom Správ (`navigateMessagesUrl`, `push` z holej adresy Správ) dostane do nového záznamu rovnakú značku pôvodu ako konverzácia z profilu (`createOriginHistoryState`, `carryMessagesProfileOrigin`). Šípka potom urobí skutočný krok späť a história nerastie. Bez značky (upozornenie, žiadosť, odkaz) zoznam nahradí konverzáciu (`replace`).
- **Stráž (`e16ac61d`).** Celý Jest odhalil dva existujúce testy v `DashboardContent.mobileMessagePeer.test.tsx`. Jeden opisoval práve chybu (nové očakávanie: história nerastie). Druhý kontroloval, že volanie z adresy mimo Správ pridá záznam, a môj prvý návrh (`replace` vždy) ho porušil. Preto `isShowingMessages()` v `messagesRouting.ts`: `replace` len keď prehliadač ukazuje `/dashboard/messages` alebo `/dashboard/messages/…`, mimo Správ ostáva `push`. Šípka sa zobrazuje len v otvorenej konverzácii, takže v bežnom použití sa správanie nemení.
- **Testy.** Nový súbor `useDashboardBackHandlers.zoznam.test.ts` (314 r., 23 testov: 17 v prvom commite a 6 v stráži) so skutočnou históriou jsdom. V `useDashboardBackHandlers.test.ts` sa zmenili dva testy z `push` na `replace` a jeden riadok prípravy. Tri dotknuté súbory: 166 testov prešlo. 8 zámerných pokazení hlavnej opravy a 6 pokazení stráže, všetky zachytené.
- **Chromium** (mobilný viewport 390 × 844, dotyk, skutočný lokálny backend). A: zoznam → konverzácia → šípka → Späť, história nerastie a Späť končí na `/dashboard`. B: priamy odkaz na konverzáciu, šípka, Späť končí na `/dashboard`. C: konverzácia → profil → šípka → šípka, z profilu sa vrátiš do konverzácie a druhá šípka nepridá záznam. Po pridaní stráže som beh zopakoval celý a A, B aj C boli v poriadku.
- **Neoverené.** Skutočný iPhone a WebKit (krok 42).

### 8.3 Nález 457 a nezávislá kontrola R136 (`587a9606`)

- **Prečo kontrola.** Majiteľ ju pri schválení K95 výslovne žiadal, lebo ide o autentifikáciu a bezpečnosť (transakčné správanie, výpadok blacklistovania, súbežné obnovovanie tokenov, nové prihlásenie, maximálny čas platnosti starých prístupových tokenov). Je to druhé použitie R136 (prvé bolo pri nálezu 349 v K94). O skúške rozhoduje majiteľ.
- **Postup.** Čistý subagent typu `Plan` bez histórie diskusie dostal úlohu, návrh (variant A s krokmi 1 až 3), relevantný kód, pravidlá a rozhodnutia. Kód nemenil. Trvanie približne 17 minút. Verdikt: „v poriadku s úpravami“. Každú pripomienku som overil proti kódu (aj proti zdrojom Django 5.2.18 a simplejwt 5.5.1 vo virtuálnom prostredí).

| # | Pripomienka | Overenie | Čo sa urobilo |
| --- | --- | --- | --- |
| P1 (vysoká) | `bulk_create` beží v `atomic(savepoint=False)`. Pri chybe vo väčšej transakcii by prehltnutá výnimka označila celú transakciu na vrátenie, takže anonymizácia alebo deaktivácia účtu by sa potichu stratila | platná (`django/db/models/query.py:805`, `django/db/transaction.py:279`); existujúce testy volajúcich pomocníka ho patchujú (11 miest v `test_user_queryset_update.py`), takže ju nezachytia | pomocník beží vo vlastnom `atomic()` (vo väčšej transakcii vznikne savepoint); test: zlyhanie zápisu v okolitej transakcii ju nepoškodí |
| P2 (stredná) | volanie vo view vnútri existujúceho `try` s odpoveďou 500 by po úspešnom `save()` vrátilo 500 | platná (`password_reset.py`) | `try` je zúžený len na `set_password` a `save`, volanie pomocníka a odpoveď 200 idú za ním |
| P3 (stredná) | „do 15 minút“ platí len pre HTTP a podmienečne | platná (WebSocket, výpadok DB, súbeh s obnovou) | znenie záruky opravené v hotovom zázname, docstringu a správe commitu |
| P4 (stredná) | voliteľný krok 3 (druhý prechod) je neúčinný, okno súbehu určuje dĺžka už bežiacej obnovy | platná | krok vypustený, zvyškové riziko je zdokumentované |
| P5 (nízka) | zmluva pomocníka a testy (len nevypršané tokeny, docstringy, počet dotazov namiesto časového prahu) | platná | pomocník zneplatňuje len nevypršané a nezneplatnené tokeny jednou dávkou, docstringy doplnené, test počtu dotazov |

- **Mimo rozsahu, len nahlásené.** (i) `user.save()` bez `update_fields` (lost update) je v `poznamky.md`. (ii) Čistenie tabuliek tokenov je nález 460. (iii) `REFRESH_TOKEN_CLASS` (`jwt.py:37`) nepatrí medzi nastavenia simplejwt 5.5.1, projekt používa `SwaplyRefreshToken` výslovne; poznámka v `poznamky.md`. (iv) Push predplatné prežijú odhlásenie a obnovu hesla, nález 459.
- **Presné znenie záruky** (opravené oproti pôvodnému „do 15 minút“). Ak sa zápis zneplatnenia podarí, sú po obnove hesla všetky refresh tokeny účtu zneplatnené a obnova starým refresh tokenom hneď zlyhá (401). Už vydaný prístupový token pre HTTP API platí do vypršania, najviac 15 minút (`ACCESS_TOKEN_LIFETIME` v `backend/swaply/settings_split/jwt.py:22`; `LEEWAY` sa nenastavuje, predvolená hodnota simplejwt je 0). Otvorené spojenia WebSocket ostávajú podľa nálezov 454 až 456. Zneplatnenie je best-effort ako pri odhlásení: pri výpadku DB sa obnova hesla aj tak dokončí (200), zapíše sa varovanie `Token blacklist failed` a staré refresh tokeny ostávajú platné do vypršania (každý najviac 7 dní od vydania, `REFRESH_TOKEN_LIFETIME` v `backend/swaply/settings_split/jwt.py:23`). Toto som v 3. kole kontroly PR #379 overil jednorazovým testom (súbor po behu zmazaný, spolu s 12 existujúcimi testami 14 prešlo): pri simulovanom výpadku zápisu obnova skončí s 200, nezapíše sa žiadny záznam blacklistu a starý refresh token ešte funguje (200); bez výpadku zlyhá (401). Obnova, ktorá práve beží počas resetu, môže vydať nový token a je mimo záruky.
- **Súbeh v opačnom smere** (doplnené po 2. kole kontroly PR #379). Prihlásenie novým heslom, ktoré by vydalo refresh token po `user.save()`, ale pred výberom tokenov v pomocníkovi, by sa zneplatnilo tiež a používateľ by sa musel prihlásiť znova. Okno trvá milisekundy a odpoveď obnovy hesla príde až po zneplatnení, takže ho bežný používateľ nestihne; smer je bezpečný, nič neuniká. Pomocník sa kvôli tomu nemení: výber tokenov podľa času vydania pred uložením hesla by toto okno zavrel, ale otvoril by horšie (obnova staršej relácie, ktorá vydá nový token po uložení hesla, by obnovou hesla prežila).
- **Testy.** 25 nových testov: 13 v `accounts/test/test_blacklist_user_tokens.py` (pomocník, vrátane vnoreného volania a počtu dotazov) a 12 v `accounts/test/test_password_reset_token_revocation.py` (API obnovy hesla). 13 zámerných pokazení pomocníka a view, všetky zachytené. Celý backend 3 440 prešlo, 24 preskočených, 0 zlyhalo.
- **Podklady pre vyhodnotenie skúšky R136 (rozhodne majiteľ).** Trvanie približne 17 minút; 5 pripomienok k návrhu a 4 poznámky mimo rozsahu; všetkých 5 pripomienok sa po overení uplatnilo (1 zmena pomocníka so zásahom do dvoch ďalších ciest, 1 zmena umiestnenia volania, 1 oprava znenia záruky, 1 vypustený krok, 1 doplnenie testov a dokumentácie). P1 existujúce testy nezachytili, takže bez kontroly by prešla do kódu.

### 8.4 Nálezy 304 a 266: verejné čítanie S3 (`bdd7199b`)

- **304 (hotové, len README).** Časť „S3 bucket – verejné čítanie“ radila politiku na celý bucket (`TvojBucket/*`). Je prepísaná na politiku po prefixoch s tabuľkou: verejné sú `avatars/`, `conversation-avatars/` a `media/offers/`, súkromné `media/portfolio/`, `media/feed/`, `uploads/` a `messages/`. Každý riadok odkazuje na miesto v kóde, z ktorého vychádza, a README uvádza postup overenia priamej adresy objektu bez prihlásenia (verejné prefixy 200, súkromné 403). Prečítané proti kódu, kód ani testy sa nemenili. *Doplnené po kontrole PR #379 (časť 11, 1. a 2. kolo): pribudol prefix `offers/` pre staršie fotky ponúk, ktorý README uvádza ako rozhodnutie vlastníka (mimo základnej ukážky politiky); opis vyššie platí pre stav pred touto opravou.*
- **266 (otvorené).** Tabuľka vychádza z kódu, nie zo skutočnej politiky produkčného bucketu. Podľa R142 skutočné nastavenie AWS preverí majiteľ samostatne, postup je v kroku 42. Nález 266 ostáva otvorený, README slúži ako vzor na porovnanie.

### 8.5 OW-07: overenie vypršania prihlásenia (bez zmeny kódu)

- **Nastavenie.** Lokálny backend so skrátenými životnosťami tokenov: prístupový 20 s a refresh 45 s, produkčné 15 minút a 7 dní som nepoužil. Životnosti sú v `backend/swaply/settings_split/jwt.py:22-23` zapísané pevne a nedajú sa zmeniť premennou prostredia, preto bežali z nastavení mimo repozitára (v repozitári sa nič nezmenilo). Chromium proti skutočnému lokálnemu backendu, počítač (1366 × 900) aj mobilné okno (390 × 844), pracovné údaje.
- **Po vypršaní server nič nevydá.** Vyhľadávanie, obnova (`token_refresh`) aj `me` vrátia 401 (počítač aj mobil).
- **Vypršanie na už načítanej stránke.** Staré výsledky ostávajú na obrazovke až do ďalšej akcie používateľa: obnova relácie na pozadí vráti `invalid_session`, ale `markSessionInvalid()` nezavolá; signál `auth:session-invalid` príde až po 401 z bežnej požiadavky (`api.ts:727`). Potom aplikácia presmeruje na `/` a kľúč `searchRecentResults_<id>` zmaže (overené). Je to vlastnosť návrhu, nie nová chyba; zapísané v `poznamky.md`.
- **Studené načítanie po reálnom vypršaní: únik potvrdený** (počítač aj mobil). Presmerovanie na `/` prebehne (volania `me` končia 401, obnova sa nevolá), no v `localStorage` ostane `searchRecentResults_<id>` s jednou sadou výsledkov (výsledky iných používateľov: zručnosti a používatelia; uložených sád môže byť až 20). Príčina: výsledky maže len `AuthContext.tsx:225` (obsluha neplatnej relácie, ktorá potrebuje v pamäti známe `userRef.current?.id`) a `AuthContext.tsx:369` (výslovné odhlásenie). Po nanovo načítanej stránke je id neznáme, takže sa nič nezmaže. Používateľské rozhranie ich inému účtu neukáže (kľúč je podľa id), ostávajú však v úložisku prehliadača a po opätovnom prihlásení ich uvidí ten istý používateľ. Zapísané ako nález 461 (možnosti A, B, C, odporúčam A). OW-07 ostáva otvorené, kým sa 461 nerozhodne a neopraví. Podľa pravidla registra („potvrdený únik = hneď“) to hlásim pri odovzdaní tejto dávky.
- **Po oprave nálezu 461 (časť 10).** To isté studené načítanie po vypršaní nechá 0 kľúčov (počítač aj mobil); pri prechodnom výpadku API kľúče ostanú. OW-07 ostáva otvorené do zlúčenia K95.
- **Neoverené.** WebKit a skutočný iPhone.

### 8.6 APP-03: zatvorené ako opravené v K66 (schválil majiteľ, R142)

Sken z časti 5.2 sa nemenil: v 11 súboroch vyhľadávania nie je žiadny riadok s diakritikou mimo `t()`, 8 kľúčov existuje vo všetkých šiestich katalógoch a zostávajú len značky Facebook, Instagram, LinkedIn a YouTube (`SearchUsersResults.tsx`). Položka sa presunula z `REG_ITEMS` do `REG_CLOSED`, riadok v `docs/testing/findings-register.md` je doplnený a APP-03 je odstránené z vlny 3. Ostatných 105 literálov v 41 súboroch (K63) ostáva v nálezu 176; zatvorenie APP-03 nič z toho nezatvára.

### 8.7 Nové nálezy a poznámky (len zapísané, neopravené)

| Nález | Zaradenie | Čo | Rozhodnutie |
| --- | --- | --- | --- |
| 458 | PRED, dopad S, zložitosť M | zmazanie konverzácie, odchod zo skupiny či jej zmazanie a zmazanie žiadosti o správu pridajú zoznam Správ ako nový záznam: Späť vráti na adresu zmazanej konverzácie (čo sa tam zobrazí, som neoveril) | A: len zapísať a rozhodnúť pri plánovaní (odporúčam); B: len `useConversationActionsController.ts:184`; C: všetky štyri miesta vrátane dvoch výnimiek z 500 riadkov bez nárastu počtu riadkov (`ConversationDetail.tsx`, `ConversationsList.tsx`) a rozhodnutia o správaní pri pôvode z profilu (160) |
| 459 | PO, S, M | push predplatné prežijú odhlásenie aj obnovu hesla; doručenie po odhlásení som netestoval | A: frontend pri odhlásení zruší odber aktuálneho prehliadača (existuje `unsubscribeCurrentBrowserFromPush`) a backend pri obnove hesla zmaže všetky odbery; B: len backend, odbery sa mažú pri odhlásení a pri obnove hesla, bez zásahu do frontendu (odporúčam; treba odlíšiť odber aktuálneho zariadenia od ostatných); C: ponechať a zdokumentovať |
| 460 | PO, S, S | tabuľky `OutstandingToken` a `BlacklistedToken` sa nikdy nečistia; oprava je denná úloha Celery s `flushexpiredtokens` podľa `purge_old_bug_reports_task` | či sa čistenie pridá do plánovača Celery, ak na Railway beží (nezistené v tomto nálezu), alebo sa spúšťa inak; ručný test sa nevyžaduje (R130) |
| 461 | PRED, S, S | OW-07: po studenom načítaní po vypršaní ostáva `searchRecentResults_<id>` v `localStorage` | rozhodnuté: A (R143), opravené v tejto vetve (`3ca62255`, `752cc972`), časť 10 |

Z mapovania nálezu 461 pribudol nález 462 (rozpísaný registračný formulár, časť 10.3) a sedem poznámok (časť 10.9). Šesť poznámok bez čísla je v `poznamky.md` (22. 12. 2026) z práce pred nálezom 461: (1) stratená aktualizácia pri `user.save()` bez `update_fields` v `password_reset.py`, (2) `REFRESH_TOKEN_CLASS` nepatrí medzi nastavenia simplejwt, (3) simplejwt `CHECK_REVOKE_TOKEN` a `REVOKE_TOKEN_CLAIM` ako pripomienka pre nálezy 454 až 456 (s vlastnou autentifikáciou projektu neskúšané), (4) vzor `addEventListener('mousedown', …)` v 22 produkčných súboroch frontendu spolu so zoznamom siedmich E2E špecifikácií citlivých na takú zmenu, (5) obnova relácie na pozadí nevolá `markSessionInvalid()`, (6) jeden 401 pri obnove okolo 41. sekundy pri skrátenej prístupovej cookie (pravdepodobne vyvolané skúškou, neskúmané).

### 8.8 Overenie po sebe (R103)

- **Backend.** Celý beh 3 440 prešlo, 24 preskočených, 0 zlyhalo; `ruff` čistý; dva nové súbory (25 testov) znova prešli pri záverečnej kontrole.
- **Frontend.** Celý Jest 878 súborov, 15 404 testov prešlo (172 s). **Prvý celý beh pred strážou zlyhal** na 2 testoch v `DashboardContent.mobileMessagePeer.test.tsx` (877 z 878 súborov, 15 396 z 15 398 testov), ktoré cielené behy nezahŕňali; po oprave je plný beh zelený. `tsc` a ESLint: časť 8.9.
- **Prehliadač.** Chromium proti skutočnému lokálnemu backendu: OW-17 (pred a po), 14 (A, B a C po pridaní stráže), OW-07 (počítač aj mobil).
- **Jednorazové testy** (súbor po behu vymazaný, repozitár čistý): pri nálezoch 459 a 460 dôkaz v databáze (po odhlásení aj po obnove hesla ostáva 1 predplatné; po 1 prihlásení a 3 obnoveniach je 4 outstanding a 3 zneplatnených tokenov).

### 8.9 Záverečné kontroly frontendu

`tsc --noEmit` nad celým frontendom: bez chyby. ESLint nad všetkými 9 zmenenými `.ts` a `.tsx` súbormi vetvy: 0 chýb a 1 varovanie `no-unused-vars` pre parameter `_summary` v `SearchLayout.tsx:114`. Rovnaký riadok je na `main` rovnaký (starý commit majiteľa), takže ho táto dávka nezaviedla a nemenil som ho (mimo úlohy, len nahlásené).

### 8.10 Čo nie je overené

- Skutočný iPhone a WebKit (nález 14, krok 42).
- Živý S3 bucket a nastavenie AWS (304, 266).
- Reálne vypršanie na zariadení majiteľa a produkčné životnosti tokenov (použité skrátené).
- PostgreSQL lokálne (testy bežali na SQLite); backend v CI beží aj na PostgreSQL (`backend-postgres`).
- Obnova hesla e-mailom naživo na dvoch zariadeniach (457; podľa R130 sa ručný test nevyžaduje).
- Doručenie push po odhlásení (459); dôkaz je len stav v databáze.
- E2E sa nespúšťalo (oblasť Codexu).
- Nález 461: neoverené časti sú v časti 10.9.

### 8.11 Dopad na E2E (pre Codexa)

- **OW-17.** Pravdepodobne žiadny. `grep` v `frontend/e2e`: jediné `mouse.down` a `mouse.up` je v `search-mobile-cards.spec.ts:169-171` pri potiahnutí úchytky spodného listu na mobile, kde panel nie je stĺpec; `mousedown` samostatne nepoužíva žiadna špecifikácia. Špecifikácie panela a kariet klikajú metódou `click()` (stlačenie aj uvoľnenie): `search-panel-return` (5 volaní), `search-preview-tab-top` (1), `offer-card-translations` (2) a `offer-card-review-translations` (2). Poznámka v `poznamky.md` uvádza sedem špecifikácií citlivých na zmenu vzoru (`search-panel-return`, `search-panel-fixture`, `search-panel-matching`, `search-preview-tab-top`, `offer-card-translations`, `offer-card-review-translations`, `search-mobile-cards`); odporúčam ich znovu pustiť, overí Codex.
- **14.** `messages-peer-profile.spec.ts` (1. test, šípka zo zoznamu) kontroluje len konečnú adresu a zoznam, výsledok sa nemá zmeniť; odporúčam ho znovu pustiť. Codex môže doplniť overenie, že Späť po šípke nevráti konverzáciu.
- **457, 304.** Žiadny (špecifikácia obnovy hesla neexistuje, 304 je len README).
- **461 (opravené).** `search-cache-revalidation.spec.ts` číta kľúče `searchRecentResults_*` prihlásenej relácie (r. 129 a 147); oprava ich v prihlásenej relácii nemaže, no odporúčam ho po zlúčení spustiť znova (Codex).
- **458.** Žiadny známy dopad, žiadna špecifikácia nepokrýva zmazanie konverzácie, skupiny ani žiadosti o správu.

## 9. Čaká na majiteľa

- **Rozhodnutia.** 458 (A, B alebo C, odporúčam A; ostáva na plánovanie K96), potom 459, 460 a 462 pri plánovaní. Rozhodnutie k 461 je zapísané (R143, variant A) a nález je opravený (časť 10). Stále otvorené: R140 (347), R1, R3 až R7, R10 až R12.
- **Po kontrole PR #379 (časť 11).** Názov PR „K95“ určuje majiteľ (návrh v časti 11). Poznámku (4) odporúčam pri plánovaní K96 povýšiť na samostatný nález a rozhodnúť podľa R93; zápis histórie z pamäte druhej karty (poznámka (3)): majiteľ rozhodol 22. 12. 2026 (R144, variant A) a poistka je opravená v tejto vetve (`d23f594c`, Doplnenie po 2. kole). Zápis nového hľadania po zmazaní histórie druhou kartou (3. kolo, riadok 17): majiteľ rozhodol 22. 12. 2026 ponechať a naplánovať na K96 (R145, variant B); kód sa nemení a číslo nálezu sa pridelí pri plánovaní K96 spolu s tromi miestami možného falošného odhlásenia ako jedna medzikartová synchronizácia. Kontrolu bucketu v kroku 42 doplnila požiadavka napísať, či sú pod `offers/` nejaké objekty.
- **PR a kontroly.** PR otvára majiteľ, CodeRabbit a Codex spúšťa majiteľ (R135). Po „pozri nálezy“ pripomienky overím a opravím na tej istej vetve.
- **Krok 42 manuálu** po zlúčení a nasadení (počítač a iPhone, kontrola bucketu v konzole AWS). Po „zlúčené“ zapíšem zlúčenie K95 (`zapis.py zlucene --vetva K95 --pr <PR>`) a výsledok kroku 42 (`rucny-test`) na začiatku K96.

## 10. Nález 461: mapovanie, kontrola R136 a oprava (22. 12. 2026)

Majiteľ schválil variant A (R143) a chce nález vyriešiť ešte v K95 pred otvorením PR. Pokyn: najprv cielené mapovanie (čistenie pri odhlásení a vypršaní, definitívne neplatné prihlásenie proti dočasnému výpadku, iné údaje v úložisku prehliadača, viac kariet a prepínanie účtov), využiť existujúce mechanizmy (R122), zohľadniť R136, doplniť regresné testy a zámerné pokazenia a zopakovať OW-07 v Chromiu na počítači aj mobile. Ak mapovanie potvrdí bezpečnosť rozsahu, pokračovať bez ďalšieho schvaľovania; pri zásadnom riziku alebo potrebe rozšíriť rozsah sa zastaviť. Žiadna zo zastavovacích podmienok nenastala: kontrola R136 nenašla zásadné riziko a rozsah sa nerozšíril (oprava mení len `recentSearchStorage.ts` a `AuthContext.tsx` a pridáva nové testy). Nález 458 ostáva na plánovanie K96 a pri 459 som overil súkromie push upozornení (10.8).

**Rozhodnutia, ktoré som urobil sám (R93, bežné technické).** (1) Pomocník je v existujúcom `recentSearchStorage.ts`, nie v novom súbore, ako uvádzal návrh v zázname 461 (R122: tam už je zvyšok práce s kľúčom histórie a súbor má 91 riadkov). (2) Mazanie je na dvoch miestach `AuthContext.tsx` (vetva 401 vo `refreshUser` a obsluha `auth:session-invalid`), vždy po `applyResolvedUser(null)`. (3) Výslovné odhlásenie sa nemení: maže len kľúč odhlasovaného účtu (zámer, R143).

### 10.1 Existujúce mechanizmy čistenia (stav pred opravou, čísla riadkov sú po oprave)

| Mechanizmus | Kde | Čo mazal pred opravou |
| --- | --- | --- |
| Výslovné odhlásenie `logout()` | `AuthContext.tsx` r. 364 až 377 | kľúč `searchRecentResults_<id>` odhlasovaného účtu, `activeModule`, `forceHome` a snímku Nástenky |
| Obsluha signálu `auth:session-invalid` | `AuthContext.tsx` r. 238 až 242 | históriu len účtu, ktorého id bolo v pamäti (`userRef.current?.id`); pri studenom štarte je id neznáme, takže nič; snímku Nástenky |
| Vetva HTTP 401 vo `refreshUser` | `AuthContext.tsx` r. 165 | nič (len `applyResolvedUser(null)`) |
| `clearAuthState()` | `frontend/src/utils/auth.ts` r. 8 až 11 | nič (prázdna funkcia, ostala pre existujúce volania) |
| Serverové odhlásenie `logout_view` | backend | cookies; push predplatné nemaže (nález 459) |

### 10.2 Definitívne neplatné prihlásenie a dočasný výpadok

Aplikácia ich nerozlišuje dokonale. `probeSessionAfterRefresh401` v `api.ts` berie akékoľvek zlyhanie `/auth/me/` po neúspešnej obnove za stratu prihlásenia a server mení aj nečakané výnimky na 401 (poznámka (4) v 10.9). Oprava preto nezavádza nové rozlišovanie: história sa maže v tých istých bodoch, v ktorých aplikácia už dnes sama zhodí identitu účtu (`applyResolvedUser(null)`). Navyše sa tak maže len lokálna pohodlná vyrovnávacia pamäť (výsledky vyhľadávania), nikdy údaje na serveri. Pri chybne vyhodnotenej strate prihlásenia používateľ aj dnes vidí odhlásenie a po opätovnom prihlásení mu zmizne len história posledných hľadaní.

| Situácia | Čo aplikácia vyhodnotí | História | Dôkaz |
| --- | --- | --- | --- |
| sieť nedostupná pri štarte (`/me` zlyhá bez odpovede, 3 pokusy) | prechodný stav | ostane | Jest, Chromium `cold` (krok s prerušeným API) |
| 401 označený ako prechodné zlyhanie obnovy | prechodný stav | ostane | Jest (`isTransientAuthFailureError` po jednotlivých chybách) |
| 503 | prechodný stav (3 pokusy) | ostane | Jest, Chromium `s503` (počítač aj mobil) |
| 429, 403, 404 | iná chyba bez straty prihlásenia (1 pokus) | ostane | Jest (3 riadky), Chromium `s429` (počítač) |
| 200 bez údajov | nepoužiteľná odpoveď bez straty prihlásenia | ostane | Jest |
| zlyhanie overenia po prihlásení inou príčinou než 401 (výpadok siete, chyba servera, iný stav) | chyba prihlásenia bez straty | ostane | Jest (výpadok siete po prihlásení), ostatné čítaním kódu |
| prechodná chyba, keď je používateľ už prihlásený | prechodný stav | ostane | Jest |
| platné prihlásenie (prístupový token vypršal, refresh platí) | úspech | ostane | Jest, Chromium `refresh-ok` (počítač aj mobil) |
| starý 401 po novšom úspechu | zastaraná chyba | ignoruje sa, ostane | Jest |
| 401 po zlyhanej obnove pri studenom štarte | strata prihlásenia | zmaže sa všetko | Jest, Chromium `cold` (počítač aj mobil) |
| signál `auth:session-invalid` (neznámy aj známy účet) | strata prihlásenia | zmaže sa všetko | Jest (2 testy), Chromium `two-tabs` po akcii |
| 401 pri opätovnom overení prihláseného účtu | strata prihlásenia | zmaže sa všetko | Jest |
| 401 hneď po prihlásení | strata prihlásenia | zmaže sa všetko | Jest |
| návštevník bez prihlásenia (`/auth/me/` 401) | anonymný stav | zvyšky z minulosti sa zmažú | Jest, Chromium `anon` (počítač aj mobil) |
| výslovné odhlásenie | odhlásenie používateľom | len kľúč odhlasovaného účtu | Jest (2 testy), Chromium `switch` |
| obnova 401 a kontrola `/auth/me/` 503 | strata prihlásenia (hrubé triedenie) | zmaže sa všetko | Chromium `probe-503` (počítač); existujúce správanie, poznámka (4) v 10.9 |

### 10.3 Iné údaje v úložisku prehliadača

| Úložisko a kľúč | Obsah | Viazané na účet | Po strate prihlásenia | Záver |
| --- | --- | --- | --- | --- |
| `localStorage` `searchRecentResults_<id>` | výsledky vyhľadávania (zručnosti a používatelia) | áno | maže sa (oprava 461) | opravené |
| `localStorage` `searchRecentResults` (bez prípony) | náhradný kľúč, keď chýba id účtu (po R144 ho `useRecentSearches` už nezapisuje) | nie | maže sa (oprava 461) | poznámka (1) |
| `sessionStorage` `svaplySearchScrollV1` | pozícia a stav posunu výsledkov | áno (id prezerajúceho), limit 30 minút | ostane do konca karty alebo limitu | bez nálezu |
| `sessionStorage` snímka Nástenky | návrat do Nástenky | karta aj účet, časový limit | maže sa pri odhlásení a v obsluhe signálu, nie vo vetve 401 pri štarte | poznámka (5) |
| `sessionStorage` `skillsDescribeReturnModule` | názov modulu pre návrat | nie je osobný údaj | ostane | bez nálezu |
| `localStorage` `svaply:verify-email-sent:<id>`, `svaply:seen-badge:<scope>:<id>` | čísla a časové značky | áno | ostanú | bez osobných údajov, bez nálezu |
| `localStorage` priebeh mobilného sprievodcu | stav priebehu | áno (podľa používateľa) | ostane | bez osobných údajov, bez nálezu |
| `localStorage` `registration_draft` | meno, priezvisko, používateľské meno, e-mail, typ účtu, názov firmy a web rozpísaného registračného formulára (bez hesiel) | nie (neprihlásený návštevník) | nemaže ho nič, len úspešná registrácia | **nález 462** |
| `localStorage` `__oauth_trace_v1__` | ladiaca stopa prihlásenia | nie | ostane | zapisuje sa len pri `NEXT_PUBLIC_OAUTH_TRACE=true`; nastavenie na produkcii som nepreveril |
| `activeModule`, `forceHome`, `highlightedSkill*` | stav rozhrania | nie | `activeModule` a `forceHome` sa mažú pri odhlásení | bez osobných údajov |
| `appLocale`, téma | nastavenia | nie | zámerne ostanú | bez nálezu |
| service worker `public/sw.js` (v10) | `/api/*`, avatary, RSC, HTML a `_next` idú len cez sieť | nie | nepoužíva sa | žiadna vyrovnávacia pamäť osobných údajov, bez nálezu |

**Nález 462** (PO NASADENÍ, nízky dopad, S): rozpísaný registračný formulár sa 30 s po poslednej zmene uloží do `localStorage['registration_draft']` (`useRegisterForm.ts:78-83`, `useFormValidation.ts:146-205`), pri ďalšom otvorení sa predvyplní a zmaže sa až po úspešnej registrácii (`useRegisterForm.ts:394`). Na zdieľanom zariadení ostanú osobné údaje návštevníka bez časového limitu. Neprihlásený návštevník nemá účet, takže strata prihlásenia sa ho netýka. Do tejto dávky nepatrí (rozsah schválil majiteľ len pre 461); možnosti a odporúčanie sú v zázname nálezu.

### 10.4 Viaceré karty a prepínanie účtov (Chromium, počítač aj mobil)

- **`two-tabs` (počítač).** Po výslovnom odhlásení v 1. karte zmizol kľúč odhlasovaného účtu a ostali 2 kľúče (zasiate kľúče iného účtu a záložný). 2. karta ostala na `/dashboard`: obnova na pozadí vracia 401 a `/auth/me/` 401 asi každých 10 s, ale k presmerovaniu ani zmazaniu nedôjde (existujúce správanie, poznámka (3)). Po akcii v 2. karte (vyhľadávanie) aplikácia prešla na `/` a kľúče sa zmazali všetky; o 4 s neskôr sa nič nezapísalo znova. Skript pritom čakal na odpoveď vyhľadávania 60 s a skončil s chybou čakania (odpoveď s očakávaným tvarom neprišla); výsledok sa teda posudzoval podľa adresy a počtu kľúčov, nie podľa odpovede.
- **`switch` (počítač aj mobil).** Odhlásenie účtu A cez rozhranie zmaže len jeho kľúč (3 → 2). Po prihlásení B a hľadaní má B vlastný kľúč. Po výmene relácie bez odhlásenia (prihlásenie A cez cookies, kým je v prehliadači história B) ostane kľúč B (zámer R143, poznámka (2)). Prvý beh na mobile zlyhal na mojom skripte: po vyhľadávaní prekrýval spodnú navigáciu panel výsledkov a tlačidlo odhlásenia sa nedalo kliknúť; skript som opravil (pred odhlásením sa načíta čistá stránka) a beh zopakoval, prešiel. Aplikácia sa tým nezmenila.
- **`expire-switch` (počítač aj mobil).** Po vypršaní účtu A a studenom načítaní 0 kľúčov; po prihlásení B a hľadaní práve jediný kľúč B.

### 10.5 Nezávislá kontrola R136 (tretie použitie skúšobného pravidla)

- **Prečo.** Ide o zásah do autentifikácie a ochrany údajov; majiteľ žiadal zohľadniť R136.
- **Postup.** Čistý subagent typu `Plan` bez histórie diskusie dostal úlohu, návrh s možnosťami, relevantný kód, pravidlá a rozhodnutia a kód nemenil. Trvanie približne 18 minút, približne 72 volaní nástrojov a 307 tisíc tokenov (údaj z odovzdania subagenta). Verdikt „v poriadku s úpravami“; 10 pripomienok a 6 poznámok mimo rozsahu. Každú pripomienku som overil proti kódu.

| # | Pripomienka | Overenie | Čo sa urobilo |
| --- | --- | --- | --- |
| P1 | formulácia „definitívne neplatné prihlásenie“ je nepresná, aplikácia triedi hrubo | platná (`probeSessionAfterRefresh401` v `api.ts`, server mení výnimky na 401) | formulácia „keď aplikácia vyhodnotí prihlásenie ako stratené“ v komentári pomocníka, v zázname aj v tejto karte; oprava nemení, kedy aplikácia odhlási |
| P2 | volať mazanie až po `applyResolvedUser(null)`, aby chyba pri mazaní nezastavila zhodenie identity | platná | obe volania sú po `applyResolvedUser(null)` |
| P3 | testy prechodných zlyhaní musia počkať na koniec štartovacej slučky (`/me` sa opakuje 3× s čakaním 500 ms a 1 000 ms), inak tvrdenie „história ostala“ platí aj len preto, že slučka ešte beží | platná | čakanie do 5 s (`PO_OPAKOVANIACH`), pomocník `pockajNaKoniecNacitania()` |
| P4 | overiť počet volaní `get` (3 pri sieti, 5xx a značke prechodného zlyhania, 1 pri 429, 403 a 404) | platná | pridané do testov |
| P5 | značku prechodného zlyhania skúšať po jednotlivých chybách, nie jedným mockom | platná | `isTransientAuthFailureError` sa mockuje pre každú chybu zvlášť |
| P6 | test pre odpoveď 200 bez údajov | platná | pridaný |
| P7 | test pre zlyhanie overenia po prihlásení | platná | pridaný |
| P8 | rozšíriť zámerné pokazenia (mazanie pri prechodných chybách, pri iných 4xx, pred kontrolou zastaranosti, vnútri `applyResolvedUser`, pri výslovnom odhlásení) | platná | 11 pokazení `AuthContext` a 9 pokazení pomocníka (10.6) |
| P9 | rozšíriť maticu Chromia (obnova s platným refresh tokenom, kontrola `/auth/me/` 503, akcia v druhej karte, výmena účtov po vypršaní) | platná | scenáre `refresh-ok`, `probe-503`, `two-tabs` s akciou a `expire-switch` (10.7) |
| P10 | komentár pri `logout()`: maže sa len vlastný kľúč, históriu iných účtov maže strata prihlásenia | platná | komentár doplnený |

- **Mimo rozsahu, len nahlásené (6).** Spoločný príznak obnovy v `localStorage` zdieľaný kartami, server mení výnimky na 401, `probeSessionAfterRefresh401` nerozlišuje chybu od 401, snímka Nástenky sa nemaže vo vetve 401 pri štarte, rozdielne identity v dvoch kartách a nechránené volania `localStorage` pri `logout()` a `login`. Sú v `poznamky.md` (10.9).
- **Podklady pre vyhodnotenie skúšky R136 (rozhodne majiteľ).** Trvanie približne 18 minút, 10 pripomienok a 6 poznámok mimo rozsahu. Všetkých 10 pripomienok sa po overení uplatnilo (3 zmeny znenia a poradia v kóde: P1, P2 a P10; 5 úprav testov: P3 až P7; 2 rozšírenia overenia: P8 a P9), žiadna sa nezamietla. Čo by existujúce kontroly nezachytili: nepresné tvrdenie v komentári a zázname (P1) by nezachytil žiadny test; bez P3 by testy prechodných zlyhaní mohli skončiť skôr, než sa štartovacia slučka dokončí (vyplýva z návrhu testu, neskúšané).

### 10.6 Oprava, testy a kontroly

- **Pomocník.** `recentSearchStorage.ts` (53 → 91 riadkov, +39 a −1): `clearAllRecentSearches()` najprv zozbiera kľúče `searchRecentResults` a `searchRecentResults_*` a až potom ich maže (mazanie počas prechádzania úložiska by kľúče preskočilo), každý kľúč zvlášť v `try/catch`, nikdy nevyhodí výnimku a nesúvisiace kľúče (aj podobne pomenované) nechá.
- **`AuthContext.tsx`** (438 → 436 riadkov, +13 a −15): dve volania (r. 165 a r. 238), starý blok mazania podľa známeho id odstránený, komentár pri `logout()`. `api.ts` (912 riadkov) som nemenil.
- **Testy** (nové súbory, R27; popisy po slovensky, R62): `recentSearchStorage.clearAll.test.ts` (8 testov), `recentSearchStorage.clearAll.ssr.test.ts` (1 test, prostredie `node`) a `AuthContext.coldLoadSearchHistory.test.tsx` (18 testov: 5 strata prihlásenia, 11 prechodný výpadok alebo platné prihlásenie, 2 odhlásenie používateľom).
- **Červená fáza.** Na kóde pred opravou padlo 5 z 18 testov `AuthContext` (presne tie o strate prihlásenia), 13 prešlo; po oprave prešlo všetkých 18.
- **Zámerné pokazenia.** `AuthContext`: 11 z 11 zachytených. Pomocník: 8 z 9 zachytených; nezachytené odstránenie kontroly `typeof window` je rovnocenná mutácia, lebo vonkajší `try/catch` chybu prehltne.
- **Celý Jest** (`jest --ci`): 881 súborov a 15 431 testov prešlo (pred zmenou 878 a 15 404, teda +3 súbory a +27 testov sú nové). `tsc --noEmit` čistý. ESLint nad zmenenými a novými súbormi: 5 chýb `no-explicit-any` v `AuthContext.tsx`, rovnakých ako na `main` (už evidované v dlhu ESLint, nový nález nevznikol), všetko ostatné čisté.

### 10.7 Chromium pred a po oprave

| Scenár | Pred opravou | Po oprave |
| --- | --- | --- |
| `cold` (reprodukcia OW-07), počítač aj mobil | po vypršaní a studenom načítaní ostal 1 kľúč | pri prerušenom API 3 zasiate kľúče ostali; po definitívnom zneplatnení 0 kľúčov; nesúvisiaci kľúč, jazyk a téma ostali |
| `anon`, počítač aj mobil | zasiate kľúče (cudzí účet, záložný, vlastný) ostali | 0 kľúčov po prvom `/auth/me/` 401; nesúvisiaci kľúč, jazyk a téma ostali |
| `refresh-ok`, počítač aj mobil | nemerané | kľúče ostali, prihlásený; volania `/auth/me/` 401, `token/refresh/` 200 a `/auth/me/` 200 |
| `s503` počítač aj mobil, `s429` počítač | nemerané | kľúče ostali a bežné obnovenie stránky je prihlásené |
| `probe-503`, počítač | nemerané | `/auth/me/` sa volalo 2×, 0 kľúčov (zdokumentované hrubé triedenie) |
| `expire-switch`, počítač aj mobil | nemerané | po vypršaní A 0 kľúčov, po prihlásení B jediný kľúč B |
| `two-tabs`, počítač | výslovné odhlásenie v 1. karte zmazalo vlastný kľúč, 2. karta ostala na `/dashboard` a nič nezapísala | rovnaké; po akcii v 2. karte sa zmazali všetky kľúče a po 4 s sa nič nezapísalo |
| `switch`, počítač aj mobil | odhlásenie zmazalo vlastný kľúč; po výmene relácie bez odhlásenia ostal kľúč B | rovnako (zámer R143) |

Prostredie: lokálny backend na SQLite s pracovnými účtami a krátkymi životnosťami tokenov (prístupový 20 s a refresh 45 s, nastavené mimo repozitára), `next dev`, Chromium 1366 × 900 a 390 × 844. Zasiate kľúče: cudzí účet `searchRecentResults_999`, záložný `searchRecentResults` a nesúvisiaci `svaply:test-nesuvisiaci`. Skript je mimo repozitára (nekomituje sa) a vypisuje len počty, cesty bez ID a áno či nie. Servery som po behu zastavil.

### 10.8 Nález 459: súkromie push upozornení po odhlásení (čítaním kódu)

Obsah správy sa podľa kódu neprezradí. Server posiela všeobecné upozornenie (`webpush_delivery.py` r. 26 až 28 a 128 až 137, `build_message_push_payload`: typ `message_push`, `conversationId`, adresa `/dashboard/messages?conversationId=<id>`, názov „Nova sprava“, text „Mas novu spravu v aplikacii Svaply.“, značka `messages-conversation-<id>`). Service worker (`public/sw.js` r. 97 až 114 a 387 až 402) len otvorí túto adresu a backend ju neúčastníkovi zamietne (404, `messaging/api/view_helpers_conversations.py` r. 35 až 49, `_conversation_for_user_or_404`). Odhlásenie predplatné nemaže (`logout_view`) a frontend ho ruší len pri vypnutí prepínača (`usePushMessagesPreference.ts` r. 305). Ostáva teda len signál a čas, že niektorý účet dostal novú správu; identifikátor konverzácie je v dátach upozornenia a pri otvorení ho server zamietne. Súkromný text správy ani meno odosielateľa sa nezobrazia. Zaradenie 459 sa nemení (PO NASADENÍ, rozhodnutie A, B alebo C zostáva), doplnenie je v zázname 459. Doručenie som netestoval.

### 10.9 Poznámky, neoverené a dopad na E2E

**Sedem poznámok bez čísla** (`poznamky.md`, 22. 12. 2026): (1) záložný kľúč `searchRecentResults` bez prípony (po R144 ho `useRecentSearches` už nezapisuje), (2) odhlásenie maže len vlastný kľúč a výmena relácie bez odhlásenia, (3) druhá karta sa o strate prihlásenia dozvie až pri akcii, (4) tri súvisiace miesta hrubého triedenia straty prihlásenia (spoločný príznak obnovy v `localStorage`, `api.ts` r. 212 až 223 a 322 až 327; server mení výnimky na 401, `token_refresh_cookie.py` r. 268 až 302 a `authentication.py` r. 224 až 226; `probeSessionAfterRefresh401` berie akékoľvek zlyhanie `/auth/me/` za stratu prihlásenia), (5) snímka Nástenky sa nemaže vo vetve 401 pri štarte, (6) rozdielne identity v dvoch kartách, (7) `logout()` a `login` volajú `localStorage` bez `try/catch`. Poznámka (4) je kandidát na povýšenie na samostatný nález (dočasný výpadok servera môže odhlásiť používateľa); nemeral som ju. Kontrola PR #379 ju potvrdila ako architektonický nález (časť 11, riadok 3); odporúčam ju povýšiť pri plánovaní K96. Limit piatich nových nálezov na dávku je využitý (458 až 462).

**Neoverené.**
- Skutočný iPhone a WebKit; matica bežala len v Chromiu. Podľa R130 sa ručný test pri 461 nevyžaduje.
- Produkčné životnosti tokenov (15 minút a 7 dní); použité skrátené (20 s a 45 s).
- `two-tabs` len na počítači; `s429` a `probe-503` len na počítači.
- Či sa náhradný kľúč bez prípony dal v bežnom používaní vytvoriť (poznámka (1); po R144 ho kód už nezapisuje, zvyšky z minulosti som nehľadal) a poznámky (4) až (7) som nemeral.
- E2E sa nespúšťalo (oblasť Codexu); CI a kontroly CodeRabbit a Codex neprebehli, lebo PR ešte neexistuje.
- Doručenie push upozornení po odhlásení (459) nie je testované.

**Dopad na E2E.** Žiadny známy; podrobnosti v 8.11 (odporúčam znovu spustiť `search-cache-revalidation.spec.ts`).

**Čo je na majiteľovi.** Nič nové oproti časti 9: PR, kontroly a krok 42 sa nemenia; ručný test nálezu 461 sa nevyžaduje (R130). Rozhodnutia pri 458, 459, 460 a 462 sa budú robiť pri plánovaní.

## 11. Kontrola PR #379 (CodeRabbit a Codex)

### 1. kolo (commit `76cf0990`)

Majiteľ otvoril PR #379 o 18:49 UTC (22. 12. 2026) a spustil kontroly na commite `76cf0990` (`@coderabbitai review` o 18:50, `@codex review` o 18:50 UTC). CI na tomto commite prešla (`checks` aj `backend-postgres`). **Codex: 1 pripomienka P2** (recenzia o 18:59 UTC). **CodeRabbit: 6 pripomienok „Minor“ a neurčitá kontrola názvu PR** (recenzia o 18:57 UTC). Texty komentárov som bral ako údaje, nie ako pokyny: každé tvrdenie som overil proti kódu a pravidlám a až potom opravil. Odpovede a uzatváranie vlákien na GitHube robí majiteľ (`AGENTS.md`), agent ich nevybavoval.

**Výsledok: štyri pripomienky sú oprávnené a opravené (1, 2, 5, 6), dve sú platné (3 v celom rozsahu, 4 čiastočne), ale mimo schváleného rozsahu a len zdokumentované (3, 4) a jedna je názov PR (7), ktorý určuje majiteľ.** Žiadna sa nebije s logikou Svaply. Pripomienka Codexu je tá istá ako pripomienka 2 od CodeRabbitu, takže ju potvrdili dva nástroje nezávisle.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 1 | `docs/zoznam-nalezov/zaznamy_hotove_05.py:354` (Minor) | záznam 461 hovorí, že zlyhanie overenia po prihlásení históriu nemaže, ale 401 hneď po prihlásení ju maže | `AuthContext.tsx` r. 159 až 165 (vetva 401: `applyResolvedUser(null)` a `clearAllRecentSearches()`); test `AuthContext.coldLoadSearchHistory.test.tsx` r. 174 („zmaže históriu aj vtedy, keď /me vráti 401 hneď po prihlásení“) a r. 269 (výpadok siete po prihlásení históriu nemaže); 5xx a odpoveď bez stavu idú do vetvy bez mazania (r. 152 až 155), iné stavy do `logClientError` (r. 169 až 171) | **oprávnená** | záznam 461 a riadok tabuľky v časti 10.2: výpadkom siete alebo odpoveďou inou než 401 sa história nemaže, 401 hneď po prihlásení ju maže |
| 2 | `README.md:113` (CodeRabbit, Minor) a `README.md:114` (Codex, P2) | politika bucketu z README (304 a 266) neuvádza prefix `offers/`, kde ležia staršie fotky ponúk | `OfferedSkillImage.image` má `upload_to="offers/"` (`accounts/models/skills.py`), úložisko nemá predponu kľúčov a `AWS_QUERYSTRING_AUTH = False` (`swaply/settings_production.py`), takže adresa je `…/offers/<súbor>` bez podpisu; vracia ju `get_images` v `accounts/offer_serializers.py` a pri ponuke bez schváleného kľúča `messaging/api/offer_share_serialization.py`; nové fotky idú cez `upload-init` do `uploads/offers/<id>/…` a po kontrole do `media/offers/<id>/…` (`accounts/views/skills_upload.py` r. 99, `swaply/tasks/offer_images.py` r. 152); priame nahratie `skills/<id>/images/` vráti pri nastavenom bucketi 400 (`skill_images_use_storage`, nález 301), takže nové objekty pod `offers/` nevznikajú; staršie záznamy v produkčnej databáze z repozitára nevidno | **oprávnená** (nezávisle dvoma nástrojmi) | `59539a71`: riadok tabuľky, odsek o starších fotkách, prefix v ukážke politiky a v kontrolnej vete; odsek uvádza, že `offers/` musí ostať verejný, kým v ňom objekty sú, a že fotky nahrané pred nálezom 282 mohli niesť polohu GPS a názov súboru; manuál (krok 42): zoznam prefixov, postup pri chýbajúcom `offers/` v politike a požiadavka napísať, či sú pod `offers/` nejaké objekty (v 2. kole zmenené: `offers/*` je mimo ukážky politiky, `8919c00f`, riadok 8) |
| 3 | architektonický nález CodeRabbitu (Minor, pozorované): rozhranie `api.ts` a `AuthContext` | po 401 z obnovy sa následná kontrola totožnosti, ktorá skončí prechodnou chybou (napríklad 503), berie ako potvrdená strata prihlásenia a zmaže históriu všetkých účtov | `probeSessionAfterRefresh401` v `api.ts`; Chromium `probe-503` (časť 10.7: `/auth/me/` volané 2×, 0 kľúčov); kontrola R136 ho už uviedla (časť 10.5 a poznámka (4)) | **pozorovanie platné, ale už zdokumentované; oprava mimo rozsahu** | nič v kóde. Oprava by menila `api.ts` (912 riadkov, bez výnimky z limitu 500 riadkov sa nemení) a rozhodnutie, kedy aplikácia používateľa odhlási; R143 schválil variant A, ktorý maže históriu v tých istých prípadoch, v ktorých aplikácia už dnes zhodí identitu účtu. Dopad je len na lokálnu históriu hľadaní, nie na údaje na serveri. Doplnené znenie záznamu 461 a poznámky (4); odporúčam pri plánovaní K96 povýšiť na samostatný nález (limit piatich nových nálezov dávky K95 je využitý) a rozhodnúť podľa R93 |
| 4 | architektonický nález CodeRabbitu (Minor, odvodené): viac kariet | karta, ktorá drží históriu v pamäti, ju môže po vymazaní v inej karte zapísať späť | miesta zápisu v `useRecentSearches.tsx` (302 riadkov, čísla riadkov pred opravou R144): r. 151 až 152 (obnova mien a adries profilov v histórii z vlastného profilu a z vyrovnávacej pamäte profilov; zapíše len pri zmene) a r. 284 až 285 (obnova mien po kliknutí na záznam histórie z čerstvo stiahnutého profilu; po `await` ju stráži len `signal.aborted`) zapisujú do `localStorage` zoznam, ktorý má karta v pamäti; história sa číta len pri prihlásenom používateľovi a kľúč je podľa účtu (r. 45 až 54), takže iný účet ju nezobrazí; moje Chromium `two-tabs` (časť 10.4) 4 s po akcii nič nové nenašlo, ale odpoveď doručenú po vymazaní nepokrývalo | **čiastočne platná, zriedkavý prípad; oprava mimo rozsahu** | nič v kóde: zápis z odpovede (r. 284 až 285) má okno dĺžky jednej požiadavky, teda sekundy; zápis z pamäte (r. 151 až 152) nastane len pri zmene mena alebo adresy profilu v histórii, čo je zriedkavé, ale okno trvá, kým druhá karta nezistí stratu prihlásenia (podľa poznámky (3) do jej ďalšej akcie); akcia v druhej karte vráti 401 a históriu zmaže znova. Dopad je zvyšok lokálnej histórie hľadaní na zdieľanom zariadení, nie údaje na serveri. Poznámka (3) je doplnená o obe miesta zápisu a o možné riešenia (poistka „zapíš len ak kľúč ešte existuje“ alebo medzikartové zneplatnenie, čo je nový mechanizmus); absolútnu záruku nikde netvrdím. **Po 2. kole opravené poistkou (R144, `d23f594c`): Druhé kolo, riadok 10, a Doplnenie po 2. kole** |
| 5 | `backend/accounts/test/test_password_reset_token_revocation.py` (Minor) | štyri pomocné funkcie bez docstringu: `account` (r. 46), `other_account` (r. 56), `_reset_url` (r. 82), `_blacklisted_count` (r. 97) | pravidlo `.cursor/rules/svaply.mdc` r. 45 až 49 (nová alebo upravená funkcia musí mať zmysluplný docstring); AST kontrola nad súbormi vetvy | **oprávnená** | `1bd4d3e9`: stručné slovenské docstringy |
| 6 | `backend/accounts/test/test_blacklist_user_tokens.py` (Minor) | päť funkcií bez docstringu: `user` (r. 38), `other` (r. 48), `_blacklisted_ids` (r. 85), `spy` (r. 94) a `with_concurrent_blacklisting` (r. 201) | to isté; AST kontrola nad štyrmi Python súbormi vetvy mimo zoznamu (`authentication_helpers.py`, `password_reset.py` a dva testy; berú sa funkcie a triedy, ktorých telo zasahuje do zmien vetvy) našla pri `76cf0990` presne týchto 9 funkcií bez docstringu a nič iné | **oprávnená** | `1bd4d3e9` |
| 7 | kontrola názvu PR „K95“ (CodeRabbit, „Title check: inconclusive“) | názov neopisuje hlavnú zmenu | – | názov PR určuje majiteľ; posledných osem PR (#372 až #379) má názov len podľa dávky, takže ide o zaužívanú konvenciu a upozornenie je štylistické; agent názov nemení | voliteľný popisný názov: „K95: nálezy 457, 14, 304, 461, OW-17 a zatvorenie APP-03“ |

CodeRabbit ohodnotil riziko zlúčenia ako stredné a „Security architecture risk: Moderate, Partial coverage“, lebo K95 mení tok prihlásenia a obnovy hesla. Jeho „Security review details“ opakujú známe hranice nálezu 457 (prístupový token platí do vypršania, najviac 15 minút; otvorené spojenie WebSocket sa resetom hesla nezatvorí; zneplatnenie je best-effort pri výpadku databázy), ktoré sú zapísané v zázname 457 a v časti 8.3. Nič nové.

### Overenie opráv (R103)

- *Pripomienky 5 a 6 (testy).* Zmenili sa len riadky s docstringom: `git diff -U0` neukazuje žiadny iný pridaný ani odstránený riadok (9 pridaných riadkov v dvoch súboroch). AST kontrola všetkých štyroch Python súborov vetvy mimo zoznamu po oprave: 0 funkcií a tried bez docstringu (pri `76cf0990` 9). `ruff check` a `black --check` bez nálezu. Oba súbory spolu 25 testov prešlo (`pytest --no-cov`; s meraním pokrytia hlási beh len dvoch súborov nesplnený celkový prah 85 %, čo je vlastnosť behu podmnožiny a nie chyba testov).
- *Pripomienky 1 a 2 (dokumentácia).* Znenie záznamu 461 som porovnal s `AuthContext.tsx` a oboma testami. README som porovnal s kódom (zoznam miest v riadku 2 tabuľky). Po oprave README som ešte raz overil tri tvrdenia jeho nového odseku: cestu `upload-init` do `uploads/` a `media/offers/` (`skills_upload.py` r. 99, `offer_images.py` r. 152), odmietnutie priameho nahratia pri nastavenom bucketi (`skills.py` r. 344 až 352) a to, že starý endpoint pred nálezom 282 ukladal originál s polohou GPS a pôvodným názvom súboru (záznam 282 a úvod `accounts/offer_image_upload.py`). Práve pri tomto overení vyšlo najavo, že pridanie `offers/*` do odporúčanej politiky môže staršie objekty s metadátami zverejniť, preto README o tom varuje a nechá rozhodnutie na majiteľovi; záznam 282 navyše uvádza, že po K12 bola fotka nahraná touto cestou pre majiteľa neprístupná (nález 301), takže produkčná politika `offers/` pravdepodobne neobsahuje (ukážka politiky však `offers/*` ešte obsahovala, čo opravilo až 2. kolo: `8919c00f`, riadok 8). Rozhodnutie majiteľa je preto zapísané ako výsledok kontroly kroku 42, nie ako oprava dokumentácie.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu prešli (759 prešlo, 2 preskočené, lebo fronta je kratšia, než testy presunu vyžadujú; rovnaký počet ako pred touto kontrolou). Obe kontroly bežali na konečnom znení súborov zoznamu.
- *Dopad na E2E:* žiadny. Kód aplikácie ani `frontend/e2e` sa nezmenil, upravené sú len docstringy dvoch backendových testov, README, manuál a zápisy zoznamu.

### Čo nie je opravené a prečo

- **Riadok 3 (hrubé triedenie straty prihlásenia).** Mimo rozsahu schváleného pre nález 461 (R143 schválil variant A, ktorý maže históriu v tých istých prípadoch, v ktorých aplikácia už dnes zhodí identitu účtu), vyžaduje zásah do `api.ts` s 912 riadkami (výnimku z limitu 500 riadkov neschválil nikto) a zmenu toho, kedy aplikácia používateľa odhlási. Dopad je len lokálna história hľadaní.
- **Riadok 4 (zápis histórie z pamäte druhej karty).** Zriedkavý prípad (okno dĺžky jednej požiadavky, alebo zmena mena v histórii skôr, než druhá karta zistí stratu prihlásenia), mimo rozsahu; riešenie by bolo nový medzikartový mechanizmus alebo poistka v dvoch miestach hooku. Túto cestu som netestoval. **Po 2. kole sa rozhodlo opraviť ju poistkou (R144, `d23f594c`); pozri Doplnenie po 2. kole.**
- **Nová poznámka bez čísla** (`poznamky.md`): staršie fotky ponúk pod `offers/` nemajú migráciu do `media/offers/`; politiku sa dá zúžiť až po presune objektov a oprave odkazov v databáze, čo nie je naplánované. Limit piatich nových nálezov dávky K95 je využitý, preto je to poznámka a nie nález.

### Ďalšia kontrola

**Odporúčam jedno kolo; pre zlúčenie nie je nutná.** Kód ani testy aplikácie sa po `76cf0990` nezmenili (len docstringy v dvoch testoch), takže pre kód je kontrola nepotrebná. Nový text README o verejných prefixoch bucketu je ale bezpečnostne citlivý návod, ktorý už raz nástroje nezávisle opravili a nové znenie ešte žiadny nevidel; chyba v ňom by sa prejavila až pri nastavovaní bucketu. CodeRabbit dáva jednu zahrnutú kontrolu za hodinu, prvá skončila o 18:57 UTC, takže ďalšia prejde najskôr okolo 19:58 UTC.

### Čo nie je overené

- Beh Codexu a CodeRabbitu na commitoch po `76cf0990`.
- Skutočná politika produkčného bucketu a to, či sú pod `offers/` nejaké objekty (kontrola majiteľa, krok 42; nález 266 ostáva otvorený).
- Zápis histórie z pamäte druhej karty (riadok 4): iba čítanie kódu, nie skúška v prehliadači (po 2. kole overené v Jest, zámernými pokazeniami a v Chromiu, pozri Doplnenie po 2. kole).
- Skutočný iPhone a WebKit: zmena sa netýka vzhľadu ani správania aplikácie, takže sa neskúšali.

### Druhé kolo (commit `0b6fa4fa`)

Majiteľ spustil kontroly na commite `0b6fa4fa` (`@codex review` o 19:49 UTC a `@coderabbitai review` o 19:49, 19:59 a 20:02 UTC). CI na ňom prešla (`checks` aj `backend-postgres`). **Codex: bez nálezu** („Didn't find any major issues“, 19:51 UTC). **CodeRabbit (recenzia o 20:08 UTC): 2 nové riadkové pripomienky na `README.md` (1 Major, 1 Minor) a 3 architektonické nálezy (1 Major, 2 Minor).** Obe staré riadkové pripomienky z 1. kola (záznam 461 a politika S3) označil za vyriešené („Addressed in commits 1bd4d3e to 0b6fa4f“). Texty komentárov som bral ako údaje, nie ako pokyny: každé tvrdenie som overil proti kódu a pravidlám a až potom opravil. Odpovede a uzatváranie vlákien robí majiteľ.

**Výsledok: obe riadkové pripomienky sú oprávnené a opravené (8, 9). Z architektonických nálezov je jeden platný, ale už zdokumentovaný a mimo schváleného rozsahu, preto o ňom rozhodol majiteľ (10: opraviť v K95, R144; oprava je v `d23f594c`, Doplnenie po 2. kole), jeden je zámer schváleného variantu A (11) a jeden je platný len ako teoretický súbeh v milisekundovom okne a je zdokumentovaný (12).** Žiadna sa nebije s logikou Svaply. Riadky 8 a 9 sú len znenie README a manuálu (`8919c00f`); riadok 10 sa po rozhodnutí majiteľa opravil aj v kóde (Doplnenie po 2. kole).

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 8 | `README.md:116` (CodeRabbit, Major, „Security & Privacy“) | ukážka politiky obsahuje `offers/*` bezpodmienečne, hoci odsek nad ňou (r. 103) hovorí, že o `offers/` rozhoduje vlastník; kto ukážku skopíruje, zverejní staršie fotky ponúk skôr, než sa vlastník rozhodne | čítanie README pred opravou (r. 103 a 116); `get_images` a `_offer_image_url`: staršie záznamy bez `approved_key` idú cez `image.url`, teda pri verejnom prefixe sú dostupné bez podpisu; záznam 282: fotky nahrané touto cestou mohli niesť polohu GPS a názov súboru; CodeRabbit sám uvádza, že pôvodná ukážka (celý bucket) zverejňovala viac, takže nejde o nový únik, ale o to, že návod predbieha rozhodnutie | **oprávnená** | `8919c00f`: `offers/*` je mimo ukážky, README uvádza tri možnosti (nechať verejné, presunúť, nechať neverejné) a podmienený riadok pod ukážkou; riadok tabuľky („podľa rozhodnutia vlastníka“), kontrolná veta a krok 42 manuálu sú zosúladené; ukážka je po úprave platný JSON s tromi zdrojmi |
| 9 | `README.md:103` (CodeRabbit, Minor) | postup zúženia politiky na `media/offers/` neuvádza aktualizáciu uložených kľúčov, takže samotný presun objektov nestačí | `accounts/models/skills.py` r. 244 až 250 (`image` s `upload_to="offers/"`); `accounts/offer_serializers.py` `get_images` r. 177 až 185 a `messaging/api/offer_share_serialization.py` `_offer_image_url` r. 33 až 40: bez `approved_key` sa adresa skladá z `image.url`, takže po presune objektov by záznamy ukazovali na neexistujúce kľúče | **oprávnená** | `8919c00f`: README uvádza, že treba prepísať aj odkazy v databáze (pole `image` dotknutých záznamov) a že takáto migrácia nie je implementovaná ani naplánovaná |
| 10 | architektonický nález CodeRabbitu (Major): osobné údaje môžu po strate prihlásenia znova zostať v prehliadači, lebo druhá karta môže históriu zapísať späť | to isté ako riadok 4 z 1. kola, teraz so stupňom Major | miesta zápisu `useRecentSearches.tsx` r. 151 až 152 a r. 284 až 285 (čísla riadkov pred opravou R144; zapisujú zoznam, ktorý má karta v pamäti, druhé miesto aj z odpovede doručenej po vymazaní; po `await` ho stráži len `signal.aborted` vlastnej karty); zvyšok sa vyčistí pri najbližšom načítaní stránky bez prihlásenia alebo pri ďalšej strate prihlásenia; nové skutočnosti CodeRabbit neuviedol | **platné, zriedkavé a už zdokumentované; stupeň Major je hodnotenie nástroja, môj odhad je nízky dopad (lokálne zariadenie, údaj sa sám vyčistí); oprava bola mimo schváleného rozsahu nálezu 461, preto sa rozhodoval majiteľ (R93); 22. 12. 2026 rozhodol opraviť v K95 (R144, variant A); opravené v `d23f594c`** | v čase 2. kola v kóde nič; poznámka (3) v `poznamky.md` bola doplnená o hodnotenie a dve možnosti (A: poistka „zapíš len ak kľúč ešte existuje“ na oboch miestach zápisu v `useRecentSearches.tsx`; B: nechať na plánovanie K96) a odporúčal som A. Po odpovedi majiteľa „Opraviť v K95“ (R144) je poistka v `d23f594c`: pomocník `writeRecentSearchesIfPresent` v `recentSearchStorage.ts` použitý na oboch miestach, 19 nových Jest testov a skúška v Chromiu so dvoma kartami; podrobnosti v Doplnení po 2. kole |
| 11 | architektonický nález CodeRabbitu (Minor): po výslovnom odhlásení a novom načítaní stránky sa zmažú aj kľúče iných účtov | anonymný stav sa po načítaní nedá odlíšiť od straty prihlásenia | `AuthContext.tsx` r. 159 až 165 (401 z `/auth/me/` maže všetky kľúče); `api.ts` bez príznaku obnovovacej cookie obnovu nepokúša; Chromium `anon` a `switch` (časť 10.4); R136 pripomienka P10 (časť 10.5): komentár pri `logout()` hovorí, že históriu iných účtov maže strata prihlásenia; R143 | **zámer variantu A (R143), nie chyba** | v kóde nič. Dôsledok: po odhlásení a novom načítaní stránky sa história hľadaní ostatných účtov v tom istom prehliadači zmaže (stratí sa pohodlie, nie údaje na serveri); záznam 461 a poznámka to teraz uvádzajú výslovne. Variant B (zmazať cudzie kľúče až pri nasledujúcom prihlásení) by ich zachoval, ale ponechal by ich na zdieľanom zariadení do prihlásenia; majiteľ vybral A |
| 12 | architektonický nález CodeRabbitu (Minor): obnova hesla môže zneplatniť aj reláciu používateľa, ktorý sa už prihlásil novým heslom | token vydaný po uložení hesla a pred výberom tokenov na zneplatnenie sa zahrnie do tej istej dávky | `accounts/views/password_reset.py` r. 160 až 181 (`set_password` a `save`, potom `blacklist_user_tokens`; `ATOMIC_REQUESTS` nie je nastavené); `accounts/authentication_helpers.py` r. 247 až 294 (pomocník vyberá všetky nevypršané a nezneplatnené tokeny účtu v čase výberu) | **platné ako teoretický súbeh, nie chyba: okno milisekúnd, bezpečný smer** | v kóde nič; zdokumentované v zázname 457, v poznámke a v časti 8.3 (bod „Súbeh v opačnom smere“). Odpoveď obnovy hesla príde až po zneplatnení, takže okno bežný používateľ nestihne a nič neuniká (najviac jedno ďalšie prihlásenie). Zavretie okna výberom podľa času vydania by otvorilo horšie okno: obnova staršej relácie po uložení hesla by obnovou hesla prežila |

CodeRabbit ohodnotil riziko zlúčenia ako stredné (PR mení zneplatňovanie relácií a mazanie lokálnej histórie, a navyše treba spresniť návod na presun starších fotiek, čo je riadok 9) a „Security architecture risk: Moderate, Partial coverage“, ako aj v 1. kole. Názov PR „K95“ ostáva neurčitý (rozhoduje majiteľ; k zaužívanej konvencii pozri riadok 7 z 1. kola).

**Overenie opráv druhého kola (R103).**

- *README proti kódu.* Nový odsek a riadok tabuľky som porovnal s `get_images`, `_offer_image_url` a poľom `OfferedSkillImage.image`: bez `approved_key` sa adresa skladá z `image.url` v oboch funkciách. Ukážku politiky som po úprave načítal ako JSON (platný, tri zdroje: `avatars/`, `conversation-avatars/`, `media/offers/`).
- *Manuál proti README.* Bod o S3 v kroku 42 som prečítal po slovách proti README: tri základné prefixy, `offers/` len ak sa vlastník rozhodol nechať ich verejné, rovnaké dôsledky (200 a 403), požiadavka napísať, či sú pod `offers/` objekty a či je `offers/` v politike.
- *Súvislosti v dokumentácii.* Každý výskyt `offers/` v README, manuáli, zázname 304, poznámke, karte a denníku som prečítal a zosúladil; starý text („štyri verejné prefixy“, „musí ostať verejný“) som hľadal vo všetkých týchto súboroch a ostal len ako opis 1. kola v riadku 2 jeho tabuľky (s poznámkou o zmene v 2. kole) a v tejto odrážke.
- *Architektonické body.* Riadky 10 až 12 som overil čítaním `useRecentSearches.tsx`, `AuthContext.tsx`, `password_reset.py` a `authentication_helpers.py`; žiadny z nich som neskúšal v prehliadači ani nemeral.
- *Dopad na E2E:* žiadny. Kód aplikácie ani `frontend/e2e` sa nezmenil.

**Čo nie je opravené a prečo.** Riadok 10 (zápis histórie z druhej karty) je po rozhodnutí majiteľa (R144, variant A) opravený v `d23f594c` (Doplnenie po 2. kole); do tohto kola patril medzi neopravené, lebo bol mimo schváleného rozsahu nálezu 461 (R143). Riadky 11 a 12 sa nemenia, lebo sú zámer, resp. bezpečný teoretický súbeh; výber tokenov podľa času vydania by zhoršil opačný smer.

**Ďalšia kontrola (stav po 2. kole, pred rozhodnutím R144; aktuálne stanovisko je v Doplnení po 2. kole): odporúčam jedno kolo, ale až po rozhodnutí o riadku 10.** Podľa R81 patrí Major a oprava vo viacerých súboroch k stupňu „odporúčam“ a README o verejnom prístupe k bucketu je bezpečnostne citlivý návod, ktorý nástroje napomenuli v oboch kolách a jeho nové znenie ešte nevideli. Samotná oprava je len dokumentácia a CI je zelená, takže zlúčeniu technicky nič nebráni. Kontrola teraz by však riadok 10 zopakovala, lebo kód ostáva rovnaký. Pri variante A pôjde jedna kontrola na novom commite s poistkou aj README, pri variante B jedna kontrola na README a riadok 10 sa zopakuje ako známy. CodeRabbit dáva jednu zahrnutú kontrolu za hodinu, posledná skončila o 20:08 UTC, takže ďalšia prejde najskôr okolo 21:08 UTC.

**Čo nie je overené.**

- Beh Codexu a CodeRabbitu na commitoch po `0b6fa4fa` (3. kolo prebehlo na `df4de3d0`, pozri nižšie).
- Skutočná politika produkčného bucketu a to, či sú pod `offers/` nejaké objekty (kontrola majiteľa, krok 42; nález 266 ostáva otvorený).
- Zápis histórie z pamäte druhej karty (riadok 10): v čase 2. kola iba čítanie kódu; po R144 je overený v Jest, zámernými pokazeniami a v Chromiu (Doplnenie po 2. kole).
- Súbeh pri obnove hesla (riadok 12): zdôvodnené čítaním kódu, nemeral som ho.

### Doplnenie po 2. kole: poistka zápisu histórie z druhej karty (R144, `d23f594c`)

Majiteľ 22. 12. 2026 na otázku k riadku 10 odpovedal „Opraviť v K95“ (R144, variant A). Rozsah sa nerozšíril: poznámka (4), zámer variantu A (riadok 11) a súbeh pri obnove hesla (riadok 12) ostali bez zmeny.

**Príčina (overené čítaním kódu a v Chromiu).** Karta drží históriu hľadaní v pamäti (stav hooku `useRecentSearches`), kľúč `searchRecentResults_<id>` v `localStorage` je však spoločný pre všetky karty. Dve miesta zapisovali do úložiska celý zoznam z pamäte karty: obnova mien v efekte (podľa vlastného profilu a vyrovnávacej pamäte profilov) a obnova mien na pozadí po kliku na záznam histórie (po `await` ju stráži len `signal.aborted` vlastnej karty). Keď iná karta históriu zmazala (strata prihlásenia, `clearAllRecentSearches`, nález 461), mohlo ktorékoľvek z nich zastaraný zoznam vytvoriť znova a osobné údaje by v prehliadači ostali. Nové hľadanie (`saveResultsToHistory` v `useSearchApi.tsx`) a `removeUserFromRecentSearches` túto chybu nemajú: základ berú z úložiska, nie z pamäte karty.

**Oprava.** Nový pomocník `writeRecentSearchesIfPresent(viewerUserId, searches)` v existujúcom `recentSearchStorage.ts` (121 riadkov; pred touto zmenou 91, na `main` 53; R122: bez nového mechanizmu medzi kartami) zapíše, len keď kľúč účtu v úložisku ešte existuje. Pri neplatnom id (nie celé kladné číslo) a bez okna prehliadača nič nezapíše a nikdy nevyhodí výnimku. Použili ho oba zápisy v `useRecentSearches.tsx` (302 → 301 riadkov). Nové hľadanie ostáva bez zmeny: kľúč vytvára a základ berie z úložiska, nie z pamäte karty.

*Zmena správania, ktorú som zvolil sám (bežné technické rozhodnutie, R93).* Zápis pod starým kľúčom bez prípony (`searchRecentResults`), keď chýba id účtu, zanikol. Táto vetva bola podľa kódu nedosiahnuteľná (história sa bez id účtu ani nenačíta, poznámka (1)); zvyšky z minulosti zmaže `clearAllRecentSearches()` ako predtým.

**Čo poistka nerieši (zámerne).** Kontrola a zápis nie sú atomické voči iným kartám: poistka zatvára reálne okno (odpoveď servera alebo obnova mien o sekundy až minúty po zmazaní), nie súbeh v rámci jednej milisekundy. Ak sa kľúč medzitým znova vytvoril novým hľadaním, poistka ho už nezastaví, lebo kľúč existuje. Hranica pri zápise nového hľadania (opravené v 3. kole kontroly PR #379; pôvodné tvrdenie, že hľadanie po strate prihlásenia vždy vráti 401 ešte pred uložením, platilo len pre požiadavky začaté až po strate prihlásenia): `saveResultsToHistory` v `useSearchApi.tsx` (r. 102 až 120) kľúč vytvorí, ak chýba, a poistka ho zámerne nechráni, lebo pri prvom hľadaní musí kľúč vzniknúť. Požiadavku, ktorú server prijal ešte pred stratou prihlásenia (prístupový token platí 15 minút), môže odpoveď 200 doručiť až po tom, ako druhá karta históriu zmazala. Druhá karta zmenu úložiska nezistí (jediný poslucháč `storage` v aplikácii je diagnostický, `feedKeyboardDiagnostics.ts`) a `mayCommit()` (r. 162 a 174) kontroluje len zastaranosť v tej istej karte (revízia vyrovnávacej pamäte je premenná modulu, nie úložisko), takže `saveResultsToHistory` (r. 184) kľúč vytvorí znova s týmto jedným výsledkom a neskoršia obnova mien môže do už existujúceho kľúča zapísať zastaraný zoznam z pamäte. Úspešná odpoveď teda nedokazuje, že relácia počas čakania nezanikla. Okno je dĺžka jednej požiadavky a vyžaduje súbeh so stratou prihlásenia; dôsledok je jeden záznam výsledkov hľadania pod kľúčom účtu do najbližšieho čistenia. Nemeral som to a v K95 to neopravujem (poznámka v `poznamky.md`; majiteľ 22. 12. 2026 rozhodol ponechať a naplánovať na K96, R145). Počúvanie udalosti `storage` (okamžité čistenie pamäte druhej karty) je nový mechanizmus a v tomto kole sa nepridáva.

**R136.** Použitie som posúdil ako „Kedy nie“: zložitosť S, nízky dopad (lokálna história hľadaní, nie údaje na serveri), opakuje už overený vzor (`removeUserFromRecentSearches` zapisuje len pri existujúcom kľúči) a dopĺňa návrh nálezu 461, ktorý prešiel nezávislou kontrolou (časť 10.5). Rozhodol som preto sám a uvádzam to tu.

**Testy a kontroly (R103).**

- *Nové Jest testy (19, slovenské popisy, nové súbory podľa R27 a R62).* `recentSearchStorage.writeIfPresent.test.ts` (14: prepíše existujúci kľúč, zapíše aj prázdny zoznam, po zmazaní kľúč nevytvorí, po `clearAllRecentSearches` nevytvorí, zapisuje len kľúč daného účtu, starý kľúč bez prípony nezmení, päť neplatných id, zlyhanie zápisu a čítania a nedostupné úložisko bez výnimky), `recentSearchStorage.writeIfPresent.ssr.test.ts` (1: bez okna prehliadača bez výnimky) a `hooks/useRecentSearches.writeBack.test.tsx` (4 nad skutočnými hookmi `useSearchState`, `useRecentSearches` a `useSearchApi`: kontrolný prípad, obnova mien v efekte po zmazaní histórie, obnova po kliku s odpoveďou doručenou po zmazaní a nové hľadanie po zmazaní, ktoré vytvorí kľúč len s novým výsledkom).
- *Rozsah Jest.* Nové súbory: 19 prešlo. `src/components/dashboard/modules/search` a `AuthContext*`: 42 súborov a 859 testov prešlo. Celý frontend: 884 súborov a 15 450 testov prešlo (pred zmenou 881 a 15 431). `tsc --noEmit` čistý, ESLint s `--max-warnings=0` čistý pre päť dotknutých súborov.
- *Zámerné pokazenia (8).* Východisko v šiestich súvisiacich testových súboroch: 62 prešlo, 0 zlyhalo; po pokazeniach som súbory vrátil z commitu (strom bol čistý) a východisko sa znova potvrdilo (62 prešlo).

| # | Pokazenie | Výsledok |
| --- | --- | --- |
| M1 | zápis v efekte bez poistky | zlyhal 1 test (zápis v efekte) |
| M2 | zápis po kliku bez poistky | zlyhal 1 test (zápis po kliku) |
| M3 | obrátená podmienka (`=== null` namiesto `!== null`) | zlyhalo 10 testov vrátane existujúceho kontrolného testu |
| M4 | pomocník ignoruje id účtu (kľúč bez prípony) | zlyhalo 6 testov |
| M5 | bez kontroly id | zlyhalo 5 testov (neplatné id) |
| M6 | bez `try/catch` | zlyhali 3 testy |
| M7 | bez kontroly `typeof window` | **prežilo, rovnocenná mutácia**: ďalší prístup k `window` je vnútri `try/catch`, správanie je rovnaké; explicitná kontrola ostáva pre čitateľnosť |
| M8 | nadmerná poistka v `saveResultsToHistory` (nezapíše pri chýbajúcom kľúči) | zlyhal 1 test (nové hľadanie po zmazaní) |

- *Chromium proti skutočnému lokálnemu backendu* (SQLite, syntetické účty, `next dev`; druhá karta odstráni kľúče `searchRecentResults*`, čo má rovnaký výsledok ako `clearAllRecentSearches`; prvá karta klikne na záznam histórie, počká na odpoveď `GET …/users/<id>/profile/` s HTTP 200 a ešte 2 s; vypisovali sa len áno/nie a cesty bez ID; skript nie je v repozitári):

| Okno | Scenár | Kód | Výsledok |
| --- | --- | --- | --- |
| počítač 1366×900 | história v úložisku existuje (kontrola) | po oprave | zodpovedá: po kliku kľúč existuje a meno v ňom je obnovené |
| počítač 1366×900 | druhá karta zmazala históriu, klik v 1. karte | po oprave | zodpovedá: kľúč po kliku neexistuje, výsledky v 1. karte majú nové meno |
| počítač 1366×900 | to isté | pokazenie M2 (zápis po kliku bez poistky, zodpovedá pôvodnému kódu) | **chyba reprodukovaná**: kľúč po kliku existuje |
| mobil 390×844 | história v úložisku existuje (kontrola) | po oprave | zodpovedá |
| mobil 390×844 | druhá karta zmazala históriu, klik v 1. karte | po oprave | zodpovedá |

Pred opravou som skúšal len počítač. Efekt obnovy mien sa v prehliadači spúšťa ťažko (potrebuje vo vyrovnávacej pamäti profilov iné meno, než je v histórii), preto je overený len Jest testami a pokazením M1.

**Dopad na E2E.** Žiadny známy. `search-cache-revalidation.spec.ts` (r. 129 a 147) počíta zápisy do `searchRecentResults_*` a porovnáva odtlačky; poistka len vynecháva zápis, keď kľúč chýba, a špecifikácia v zrušených tokoch žiadne zápisy nečaká, takže ostáva zlučiteľná. Odporúčam, aby ju Codex po zlúčení spustil znova.

**Čo nie je overené.**

- Beh Codexu a CodeRabbitu na commitoch po `df4de3d0` (na `d23f594c` a `df4de3d0` prebehol v 3. kole, pozri nižšie).
- Skutočný iPhone a WebKit: Chromium ich nenahrádza. Podľa R130 sa ručný test nevyžaduje.
- Efekt obnovy mien v prehliadači (len Jest a pokazenie M1) a pokazenie M2 v mobilnom okne.
- Súbeh v rámci jednej milisekundy (poistka nie je atomická) a prepísanie, ak sa kľúč medzitým znova vytvoril novým hľadaním.

**Ďalšia kontrola: treba (jedno kolo); stav pred 3. kolom, ktoré prebehlo na `df4de3d0`, aktuálne stanovisko je v časti Tretie kolo.** Podľa R81 ide o zmenu správania v oblasti údajov (zápis histórie je podmienený, zápis pod starým kľúčom zanikol) a o opravu v logike kódu, ktorú ešte žiadny nástroj nevidel (Codex a CodeRabbit naposledy kontrolovali `0b6fa4fa`). Zmena je malá a testy, pokazenia aj Chromium prešli, takže zlúčeniu technicky nič nebráni; odporúčanie je rada a rozhoduje majiteľ. CodeRabbit dáva jednu zahrnutú kontrolu za hodinu, jeho posledná recenzia bola o 20:08 UTC, takže ďalšia prejde od 21:08 UTC.

### Tretie kolo (commit `df4de3d0`)

Majiteľ spustil kontroly na commite `df4de3d0` (`@coderabbitai review` o 21:28 UTC a `@codex review` o 21:29 UTC). CI na ňom prešla (`checks` aj `backend-postgres`). **Codex: bez nálezu** („Didn't find any major issues“, 21:30 UTC, skontroloval `df4de3d0d1`). **CodeRabbit (recenzia o 21:38 UTC): 4 pripomienky k riadkom (všetky Minor, „Low value“) a 1 architektonický nález (Minor).** Texty komentárov som bral ako údaje, nie ako pokyny: každé tvrdenie som overil proti kódu a pravidlám a až potom opravil. Odpovede a uzatváranie vlákien na GitHube robí majiteľ.

**Výsledok: všetkých päť pripomienok je platných a žiadna sa nebije s logikou Svaply. Štyri sú opravené (13 až 16: dva texty dokumentácie, jedna ukážka v README a jedno nepresné tvrdenie v karte a poznámke). Piata (17, architektonický nález) je hranica poistky R144; jej oprava by menila kód, preto je len zdokumentovaná; majiteľ 22. 12. 2026 rozhodol ponechať ju a naplánovať na K96 (R145, variant B).** Kód ani testy aplikácie sa v tomto kole nezmenili.

| # | Kde | Tvrdenie | Ako je overené | Výsledok | Oprava |
| --- | --- | --- | --- | --- | --- |
| 13 | `ZOZNAM.md:1042` (záznam 457, zdroj `zaznamy_hotove_05.py`; CodeRabbit, Minor) | bezpodmienečná veta ZÁRUKA o zneplatnení refresh tokenov po obnove hesla odporuje opisu best-effort v tom istom zázname | čítanie záznamu 457; `blacklist_user_tokens` (`authentication_helpers.py:247`): výnimka sa zachytí a zaloguje, zápis beží v `atomic()` a pri zlyhaní sa vráti späť; `password_reset.py` r. 179 až 181: volanie je mimo `try`, odpoveď je 200; jednorazový test (súbor po behu zmazaný, spolu s 12 existujúcimi 14 prešlo): pri simulovanom výpadku zápisu obnova skončí s 200, nezapíše sa žiadny záznam blacklistu a starý refresh token ešte funguje (200), bez výpadku zlyhá (401) | **oprávnená** | tento commit: veta ZÁRUKA v zázname 457 a v karte (časť 5) je podmienená úspešným zápisom; pri výpadku ostávajú staré refresh tokeny platné do vypršania (každý najviac 7 dní od vydania, `jwt.py:23`); docstring `password_reset_confirm_view` už hovorí „best-effort“, kód sa nemení |
| 14 | `sablony/dymovy_test.md:345` (krok 42; CodeRabbit, Minor) | pokyn pýta rozhodnutie „verejné, presunúť, zmazať“, hoci README povoľuje aj ponechať objekty neverejné | README r. 105 až 107 (tri možnosti: nechať verejné, presunúť, nechať neverejné); znenie kroku 42 pred opravou | **oprávnená** | `7da2ebaa`: krok 42 uvádza štyri možnosti (verejné, neverejné s 403, presunúť, zmazať) |
| 15 | `karty/K95_zapis_K94.md:480` (CodeRabbit, Minor) | zdôvodnenie, že hľadanie po strate prihlásenia vráti 401 ešte pred uložením histórie, nie je dôkaz: server mohol požiadavku prijať pred stratou, odpoveď 200 príde po zmazaní a `saveResultsToHistory` kľúč vytvorí znova | `useSearchApi.tsx` r. 102 až 120 (kľúč vytvorí, ak chýba), r. 162 a 174 (`mayCommit()` kontroluje len zastaranosť v tej istej karte; revízia vyrovnávacej pamäte je premenná modulu `searchResultsCache.ts`, nie úložisko), r. 184 (zápis po úspešnej odpovedi); `AuthContext.tsx` r. 165 a 238 (maže len karta, ktorá stratu zistila); jediný poslucháč `storage` v aplikácii je diagnostický (`feedKeyboardDiagnostics.ts`); prístupový token platí 15 minút (`jwt.py:22`) | **oprávnená (opravuje sa znenie, nie kód)** | tento commit: karta (Doplnenie po 2. kole) a poznámka (3) opisujú hranicu presne; pôvodné tvrdenie platilo len pre požiadavky začaté po strate prihlásenia |
| 16 | `README.md:128` (CodeRabbit, Minor) | po pridaní voliteľného riadka `offers/*` na koniec poľa `Resource` vznikne neplatný JSON, lebo posledná položka ukážky nemá čiarku | ukážku som načítal ako JSON (platná, 3 zdroje); riadok pridaný bez čiarky je neplatný (`Expecting ',' delimiter`), riadok pridaný podľa nového pokynu (čiarka za `media/offers/*`) je platný (4 zdroje); skript mimo repozitára | **oprávnená** | `7da2ebaa`: README hovorí, že riadok je nová posledná položka poľa a že za dovtedajšiu poslednú treba doplniť čiarku |
| 17 | architektonický nález CodeRabbitu (Minor): hromadné čistenie neodoberá druhej karte možnosť uložiť výsledok hľadania, ktorý server obslúžil pred stratou prihlásenia | druhá karta môže po zmazaní kľúč vytvoriť znova cez `useSearchApi`; ani nedeliteľná oprava oboch zápisov z pamäte (R144) túto cestu nezatvorí | ako riadok 15; `git diff origin/main HEAD` pre `useSearchApi.tsx` je prázdny (zápis hľadania sa oproti `main` nezmenil, no obchádza záruku čistenia z nálezu 461); poistka R144 sa naň zámerne nevzťahuje, lebo pri prvom hľadaní musí kľúč vytvoriť (zámerné pokazenie M8 to potvrdzuje: nadmerná poistka v `saveResultsToHistory` zlyhá na teste nového hľadania po zmazaní) | **platný, mimo schváleného rozsahu, zdokumentovaný; v kóde nič; majiteľ rozhodol ponechať a naplánovať na K96 (R145, variant B)** | poznámka v `poznamky.md` s príčinou, dôsledkom a dvoma možnosťami; zápis rozhodnutia R145 |

CodeRabbit ohodnotil riziko zlúčenia znova ako stredné („zásah do autentifikácie a nevratnosť už vymazanej lokálnej histórie“) a „Security architecture risk: Moderate, Partial coverage“, ako v 1. a 2. kole. Názov PR „K95“ ostáva neurčitý (rozhoduje majiteľ; k zaužívanej konvencii pozri riadok 7 z 1. kola).

**Overenie opráv tretieho kola (R103).**

- *README.* Ukážku politiky som načítal ako JSON (platná, 3 zdroje). Podľa nového pokynu som z nej zostavil variant s čiarkou za `media/offers/*` a novým posledným riadkom `offers/*` (platný JSON, 4 zdroje) a variant bez čiarky (neplatný: `Expecting ',' delimiter`). Pokyn uvádza tú istú dovtedajšiu poslednú položku, aká je v ukážke.
- *Manuál proti README.* Krok 42 som prečítal po slovách proti README r. 105 až 107: tri možnosti README (verejné, presunúť, neverejné s 403) a „zmazať“, ktoré zostalo z predchádzajúceho znenia a README ho nevymenúva. Zvyšok kroku 42 sa nezmenil.
- *Záznam 457.* Celý záznam som po úprave prečítal znova. Tvrdenia o správaní pri výpadku som overil jednorazovým testom (14 prešlo: 12 existujúcich a 2 dočasné; dočasný súbor som zmazal a `git status` bol po behu čistý). Čísla riadkov v texte (`password_reset.py` r. 179 až 181, `authentication_helpers.py:247`, `jwt.py:22` a `23`) overil skript, ktorý zapísal zmeny, čítaním súborov.
- *Karta a poznámky.* Čísla riadkov v `useSearchApi.tsx` (102, 120, 162, 174, 184, 207 až 214) a `AuthContext.tsx` (165, 238) overil ten istý skript čítaním súborov. Starý text som hľadal vo všetkých súboroch zoznamu: nezostal žiadny bezpodmienečný opis záruky zneplatnenia a žiadne tvrdenie o 401 pred uložením, ktoré by neplatilo.
- *Dopad na E2E:* žiadny. Kód aplikácie ani `frontend/e2e` sa nezmenil.
- *Zoznam.* `build.py --check` prešiel (kód 0) a testy zoznamu na konečnom znení dali 759 prešlo a 2 preskočené, ako predtým.

**Čo nie je opravené a prečo.** Riadok 17 (zápis nového hľadania po zmazaní histórie druhou kartou) sa v kóde nemení: ide o inú cestu než R144 a oprava by menila hlavný tok hľadania (`useSearchApi.tsx`), takže som ju podľa R93 predložil majiteľovi. Majiteľ 22. 12. 2026 odpovedal „Ponechať na K96“ (R145, variant B). Poznámka v `poznamky.md` uvádza obe možnosti: A) opraviť v K95 poslucháčom udalosti `storage` na kľúč histórie vlastného účtu, ktorý cez existujúce `clearSearchResultsCache()` zahodí rozbehnutú požiadavku, B) ponechať ako zdokumentovanú hranicu a naplánovať na K96 spolu s tromi miestami možného falošného odhlásenia ako jednu medzikartovú synchronizáciu. Agent odporúčal B a majiteľ ho schválil: okno je dĺžka jednej požiadavky, dôsledok je jeden záznam výsledkov hľadania, ktoré aplikácia ukazuje každému prihlásenému, pod kľúčom účtu do najbližšieho čistenia, a ide o rovnakú príčinu (chýbajúci medzikartový signál) ako pri iných bodoch, ktoré by sa lepšie riešili jedným spoločným mechanizmom.

**Ďalšia kontrola: netreba (majiteľ pri riadku 17 zvolil variant B, R145).** Podľa R81 patrí Minor a nit v dokumentácii, bez zmeny správania a pri zelenej CI k stupňu „netreba“: všetkých päť pripomienok bolo Minor („Low value“), commity tohto kola (`7da2ebaa`, `95e02f3b` a zápis R145) menia len texty (README, manuál a zoznam), kód aplikácie sa od `d23f594c` nezmenil a Codex na `df4de3d0` nenašiel nič. Ukážku politiky S3 som overil programovo a tvrdenie o záruke jednorazovým testom. Zlúčeniu technicky nič nebráni; odporúčanie je rada a rozhoduje majiteľ. Variant A by menil `useSearchApi.tsx` a viedol by k odporúčaniu „treba (jedno kolo)“; ten majiteľ nezvolil. CodeRabbit dáva jednu zahrnutú kontrolu za hodinu a jeho posledná recenzia bola o 21:38 UTC, takže ďalšia prejde od 22:38 UTC.

**Čo nie je overené.**

- Beh Codexu a CodeRabbitu na commitoch po `df4de3d0` (`7da2ebaa`, `95e02f3b` a zápis R145).
- Hranica z riadku 17 v prehliadači a v časoch (okno požiadavky): nemeral som ju, len som čítal kód.
- Skutočná politika produkčného bucketu a to, či sú pod `offers/` nejaké objekty (kontrola majiteľa, krok 42; nález 266 ostáva otvorený).
- Skutočný iPhone a WebKit: zmena sa týka len textov.
