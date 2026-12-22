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
