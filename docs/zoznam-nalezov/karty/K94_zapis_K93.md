# K94 — zápis zlúčenia K93, výsledky kroku 41, mapovanie kandidátov a návrh rozsahu K94

## 1. Zápis zlúčenia K93 (PR #377)

PR #377 (vetva `K93`) zlúčil majiteľ 21. 12. 2026 o 19:35:23 UTC, merge `58f13791ffbb9aac43f394417ec546bf0deab6f4` (overené cez `gh api repos/toon2301/svap/pulls/377`: `state` closed, base `main`, head `K93`). `main` je po zlúčení `58f13791`.

`zapis.py zlucene --vetva K93 --pr '#377' --merge 58f13791 --cas '21. 12. 2026 o 19:35 UTC'` označil ako zlúčené nálezy **204, 252, 174, 450, 348 a 193**. Nález 17 sa týmto príkazom nezapisoval: bol už skôr zatvorený rozhodnutím majiteľa (R139, bod 5) bez zmeny kódu, takže sa v zozname „čakajúcich na zlúčenie“ nenachádzal. Hlavička zoznamu (`zapis.py zmena`) je prepísaná na `main` `58f13791` (nový segment pred reťazec „predtým `main` `07fa1b7c` …“, ktorý sa nemenil; dĺžka `kod` 8 931 → 10 232 znakov, strop je 20 000).

## 2. Ručný test kroku 41 (správa majiteľa, 21. 12. 2026)

Krok 41 (`sablony/dymovy_test.md`, r. 334 až 340) vyžaduje povinne 174 (dve časti: späť po nedostupnom obsahu a bežná história recenzií) a 450 (počítač aj iPhone) a má jednu nepovinnú kontrolu (193 – BMP a TIFF pri nahrávaní fotiek). Nálezy 252, 348, 17 a 204 sa podľa manuálu (r. 339, R130) ručne netestujú.

| Čo majiteľ nahlásil | Mapovanie na krok 41 | Zápis |
| --- | --- | --- |
| „174 – Späť po nedostupnom obsahu: PREŠLO“ | bod „Späť po nedostupnom obsahu (nález 174, povinné)“ | `rucny-test` 174 prešiel |
| „174 – bežná história recenzií: PREŠLO“ | bod „Bežná história recenzií (nález 174, povinné)“ | súčasť toho istého zápisu (rovnaký nález, rovnaký výsledok) |
| „450 – meno recenzenta: PREŠLO“ | bod „Meno recenzenta na stránke recenzií (nález 450, povinné)“ | `rucny-test` 450 prešiel |
| „193 – odmietnutie nepodporovaných formátov: PREŠLO (odmietnuté všetky tri súbory .bmp, .tiff a .png.bmp)“ | bod „BMP a TIFF pri nahrávaní fotiek (nález 193, nepovinné)“ | len poznámka (193 nemá čakajúci ručný test, pozri nižšie) |
| „Nálezy 252, 348, 17 a 204 sa podľa schváleného postupu manuálne netestovali“ | zhoduje sa s manuálom (r. 339, „Čo sa ručne netestuje“) | len poznámka |

Nálezy 174 a 450 mali po zlúčení `rucny_test='caka'`, obe majiteľ potvrdil ako prešlé, preto som ich zapísal jedným spoločným volaním (`rucny-test --vetva K93 --vysledok prešiel --datum '21. 12. 2026' --nalezy 174 450`) — POSTUP.md to dovoľuje, keď testy dopadli rovnako; krok 41 ich napriek tomu žiada hlásiť oddelene, čo majiteľova správa aj spravila. Nález 193 po zlúčení **nemá** pole `rucny_test` (jeho text v `ZOZNAM.md` hovorí „Ručný test nie je povinný (R130)“ a krok 41 ho označuje ako nepovinný) — `zapis.py rucny-test` by ho pri `--nalezy 193` odmietol ako nečakajúci. Jeho PREŠLO preto zapisujem len do tejto karty, nie cez `rucny-test`. Zároveň to vysvetľuje nedoriešenú poznámku zo záznamu 193 („NEOBJASNENÉ: pôvodný súbor majiteľa [….png.bmp, 7. 11. 2026] sa po obnovení zobrazoval“, karta K93 časť 8.3): majiteľ teraz s presne týmto súborom (`.png.bmp`) zopakoval skúšku a aplikácia ho odmietla, rovnako ako `.bmp` a `.tiff`. Nejde o nový dôkaz príčiny z 7. 11., ale terajšie správanie je potvrdené ako správne; nový nález som nezakladal (bez reprodukovateľného postupu z 7. 11. nie je čo ďalej skúmať, zhoda s kartou K93).

Majiteľov súhrn „4/4, žiadne nové nálezy“ sedí s tabuľkou. Nezapísal som nič, čo majiteľ nepotvrdil.

## 3. Kontrola po sebe (R103, primerane rozsahu zápisu)

Zápis mení len dáta zoznamu (`zaznamy_hotove_05.py`, `stav.py`, `ZOZNAM.md`) a túto kartu, kód ani testy aplikácie nie. Plný rozsah R103 sa preto týka až implementácie K94; tu platí bod 7 (ako je čo overené).

- **Zdroj údajov o zlúčení:** `gh api repos/toon2301/svap/pulls/377` (nie odhad).
- **Zápis vs. správa majiteľa:** každý riadok tabuľky v časti 2 je citát alebo doslovné zhrnutie správy; mapovanie na krok 41 som overil čítaním `sablony/dymovy_test.md` (r. 334 až 340), nie z pamäti.
- **Nasucho:** `zlucene` a `zmena` som pred ostrým behom spustil s `--na-sucho`; `rucny-test` som spustil priamo (zápis sa overil výpisom `stav` a `build.py --check`).
- **Overenie, ktoré nálezy majú `rucny_test='caka'`:** čítaním `zaznamy_hotove_05.py` (grep `rucny_test='caka'`) pred zápisom, nie odhadom — potvrdilo presne 174 a 450 z K93 (plus tri staršie z K84, nesúvisiace).
- **Aplikačný kód, testy, E2E:** nezmenené. Jest, `tsc`, ESLint, backendové testy a CI nebežali, lebo sa nič z toho nezmenilo.

## 4. Build a testy zoznamu

- `python3 build.py --check`: prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam).
- `PYTHONDONTWRITEBYTECODE=1 python3 -B -m pytest testy -q -p no:cacheprovider -rs` (z adresára `docs/zoznam-nalezov`, po zmazaní `__pycache__`): **751 prešlo, 2 preskočené** za 248 s. Obe preskočenia sú podmienené dĺžkou fronty (`testy/test_prikazy_fronta.py:36`: „fronta je kratšia než test vyžaduje“); fronta má 5 položiek a nemenila sa.

## 5. Stav zoznamu a fronty

Podľa `zapis.py stav` (po zápisoch v časti 1 a 2): **452 nálezov**, otvorené HNEĎ 0, PRED NASADENÍM 35, PO NASADENÍ 132, hotové 247 (len K84: 424, 425, 427 čakajú na ručný test). Ďalšie voľné: nález 453, rozhodnutie R142, dávka K94.

**Fronta má 5 položiek a všetky čakajú na majiteľa**, takže žiadna nie je voľná pre K94: 358 (ručné overenie na produkcii), 379 (dopyt na čítanie v prostredí s dátami), 176 (kontrola prekladov rodenými hovorcami), 262 (samostatné prebratie zobrazovania Nástenky pred etapami B a C, R123) a 391 (správanie opätovného odoslania verifikácie). Rozhodnutia bez odpovede: R1, R3, R4, R5, R6, R7, R10, R11, R12 a **R140** (nález 347, otvorené z K93 — stop-and-ask podľa R139 bod 3, karta K93 časť 11).

## 6. Mapovanie kandidátov na K94

Zdroj: `zapis.py stav` (časť 5) a plné texty nálezov v `ZOZNAM.md`, časť 4 (PRED NASADENÍM, 35 otvorených). Zložitosť a dopad preberám z registra (R122 – neopakovať platnú analýzu, pokiaľ sa podmienky nezmenili); nové čítanie kódu až pri implementácii, okrem miest, kde to proposal potreboval overiť teraz (napr. dĺžka súborov pre APP-03).

**Vylúčené z výberu, s dôvodom:**

| Nález(y) | Dôvod vylúčenia |
| --- | --- |
| 185, 81, 74, OW-14, OW-05, 186, N10, 235 | čakajú na staré neodpovedané rozhodnutia R11, R3, R4, R5, R6, R7, R10, R12 (časť 6, evidencia podľa R93) |
| OW-06 | text výslovne hovorí „Rieši sa pri nasadení (N5)“ – kým nie je produkčná doména, nie je čo overovať |
| 176, 262 | už vo fronte, čakajú na majiteľa (preklady rodenými hovorcami; prebratie Nástenky pred R123) |
| 265 | veľká samostatná funkcia (L), patrí do vlastného kola, nie do K94 |
| 245 | hlavná otvorená otázka (príčina 403 vo WebKite) nie je potvrdená; z 15 výskytov za 7 dní žiadny nie je preukázateľne od skutočného používateľa (13 pravdepodobne z Codexových behov); zvyšok opravy navyše zasahuje `lib/api.ts` (912 r., nad limitom) – nízka istota prínosu voči cene, neradím teraz |
| 304 | potrebuje od teba skutočnú politiku produkčného S3 bucketu (JSON), kód sa bez nej nedá upraviť zmysluplne |
| 31 | čaká na tvoj súhlas a navrhovaná oprava (zvýšenie Jest timeoutu) je presne to, čo AGENTS.md zakazuje („nikdy nezmäkčuj test... nezvyšuj timeouty“); príčina sa nenašla a chyba sa pri opakovaných behoch nezopakovala – neodporúčam meniť test pre jedno izolované zlyhanie z 15 328 |
| 189, 207, 209, 223, 225, 295, TEST-03/04/09/12–16/18 | E2E/Playwright (`frontend/e2e/**`) – oblasť Codexu |
| 36, 259, 261, 283–289, 294, 353, RET-01/02/03 | nízky dopad, kozmetika/vzhľad alebo drobnosti bez bezpečnostného či funkčného rizika; 259 a 261 navyše menia vzhľad (R49) – netlačím ich do K94, aby sa držal rozsah a odpovede na otázky nižšie |
| 180 | na diagnostiku treba logy produkčného servera (WebSocket kód 1006) – závislosť mimo repozitára |

**Zostávajúce kandidáti (zoradení podľa závažnosti a pripravenosti):**

### 6.1 Zhluk „Vyhľadávanie" – OW-17 a časť APP-03 (stredný, pravdepodobne rovnaká oblasť kódu)

- **OW-17** (stredný · M): „Potvrdené na Railway; každý desktopový používateľ s otvoreným panelom to zažije“ – frekventovaný, potvrdený bug, žiadna čakajúca otázka.
- **APP-03, časť bez výnimky** (stredný · S): vo vyhľadávaní je podľa karty K63 spolu 16 slovenských literálov mimo `t()` v piatich súboroch; 9 z nich je v `app/search/page.tsx` (nad limitom, pozri nižšie), zvyšných **7 je v štyroch súboroch pod 500 riadkov** (`SearchResults.tsx` 391 r. – 2 miesta, `SearchUsersResults.tsx` 243 r. – 3, `SearchOffersTab.tsx` 247 r. – 1, `FilterChips.tsx` 85 r. – 1) a dajú sa opraviť bez výnimky; R2 už rozhodnuté (časť 6 zoznamu).
- **APP-03, `app/search/page.tsx`** (9 miest, 648 r., nad limitom): oprava bez zmeny súboru nejde (text nálezu to priznáva); potrebuje buď jednorazovú výnimku (ako pri 174+450 a 252 v K93, cca 15 riadkov zmeny) alebo najprv rozdelenie súboru. **Otázka nižšie (časť 7.1).**
- Obe časti pravdepodobne ležia v tej istej oblasti kódu (výsledky vyhľadávania, karty ponúk/ľudí) – pri implementácii overím, či ide spoločný prechod cez tie isté súbory namiesto dvoch samostatných.

### 6.2 Zhluk „Účet a relácia" – 349, OW-07, 347

- **349** (stredný · M, auth cache po hromadnej deaktivácii): root cause aj tri možnosti (A/B/C) už zmapované pri K93 (doplnok 21. 12. 2026, tabuľka vyššie necituje – pozri `ZOZNAM.md` riadok 349). Odporúčanie z mapovania: **A** (zdokumentovať, presunúť do PO, B až pri reálnom pláne hromadných deaktivácií). Otázka pripravená, čaká len na tvoju odpoveď (časť 7.1).
- **OW-07** (vysoký · S, overenie vypršania prihlásenia): návrh je napísať a spustiť overenie (starý token/relácia po odhlásení alebo zmene hesla nesmie fungovať) – ak sa pri tom nájde skutočná diera, ide o samostatný nový nález, nie súčasť tohto plánu. Žiadna čakajúca otázka, môžem začať rovno.
- **347** (nízky · S): implementácia je pripravená (karta K93, časť 11), len čaká na **R140** – nie nová otázka, len staršia z K93, ktorej rad prišiel teraz.
- Tematicky príbuzné (nekonzistentný stav účtu/relácie), ale v rôznych súboroch – samostatné zmeny, nie jedna spoločná.

### 6.3 Samostatne – 266 (súkromie fotiek v správach)

**266** (stredný · S): kód už podľa čítania vyzerá správne (`messaging/storage.py` súkromné úložisko, proxy view s kontrolou členstva); chýba len živé overenie na Railway podľa postupu, ktorý nález sám navrhuje (adresa z domény appky, priamy S3 odkaz musí byť odmietnutý). Nízke riziko, bez čakajúcej otázky.

## 7. Návrh rozsahu K94 (implementácia čaká na schválenie)

**Navrhovaný balík:** OW-17, APP-03 (časť bez výnimky, 7 miest), 266, OW-07 (návrh a spustenie overenia) rovno; 349 a 347 hneď po tvojej odpovedi nižšie; APP-03 (`app/search/page.tsx`, 9 miest) len ak schváliš výnimku. Pri OW-17 a APP-03 pri implementácii overím, či ide o rovnaké súbory, a ak áno, spravím jeden spoločný prechod.

### 7.1 Otázky pre majiteľa (R93)

1. **Nález 349** – po hromadnom `update(is_active=False)` (mimo bežného kódu appky, napr. priamy zásah do DB alebo budúca administračná akcia) zostane cache autentifikácie až do vypršania (predvolene 24 h) myslieť si, že účet je aktívny. Možnosti: **A)** len zdokumentovať (poznámka pri `signals.py` a v prevádzkovom návode) a presunúť do PO – odporúčam, lebo dnes k tomu nevedie žiadna cesta v kóde appky; **B)** pridať administračný príkaz na bezpečnú deaktiváciu (`save()` + zneplatnenie cache aj tokenov); **C)** overovať `is_active` z databázy pri každom zásahu cache – cena na každej autentifikovanej požiadavke, zmena bezpečnosti, vyžadovala by R136 posúdenie. Súvisí so 339 (docstring).
2. **APP-03, `app/search/page.tsx`** (648 riadkov, 9 miest mimo `t()`) – chceš jednorazovú výnimku z limitu 500 riadkov (rovnaký vzor ako pri 174+450 a 252 v K93, odhadom +15 riadkov), alebo sa má táto časť počkať na rozdelenie súboru (mimo K94, samostatná úloha)?

### 7.2 Na zváženie, nie súčasť tejto otázky

Desať rozhodnutí v zozname nemá odpoveď (R1, R3–R7, R10–R12 – nálezy 185 [stará bezpečnostná správa], 81, 74, OW-14, OW-05, 186, N10, 235) a tri z nich sú priamo bezpečnostné alebo súkromné (185, 186, N10). Nie sú súčasťou tohto návrhu (K94 ich nepotrebuje) a R93 ich nevyžaduje do zásoby – spomínam len pre úplnosť stavu zoznamu; ak chceš, môžeme niektoré z nich otvoriť v ďalšom kole.

Samostatná poznámka mimo nálezov: od K70 po K93 (24 dávok) stav.py aj denník zmien vedú každú dávku ako „(agent)“, žiadna ako „(kolega)“ – skúška striedania podľa `POSTUP.md` časti 10 („agenti sa striedajú“) sa teda v praxi zatiaľ nenaplnila tak, ako je opísaná, hoci dve kolá formálne prebehli (K92, K93). Nie je to niečo, čo by K94 muselo riešiť, len to dávam na vedomie pred vyhodnotením skúšky.

## 8. Nález 349 – mapovanie a návrh riešenia (podľa tvojej odpovede na otázku 7.1/1)

Na otázku „len zdokumentovať, alebo riešiť“ si odpovedal: riešiť už v K94, ak existuje bezpečné a primerane jednoduché riešenie, po dôkladnom mapovaní 5 bodov nižšie, s preferenciou proti záťaži na každý autentifikovaný request, so zvážením R136. Mapovanie aj návrh sú hotové; nič z tohto zatiaľ nie je implementované.

### 8.1 Mapovanie (5 bodov)

1. **Cesty deaktivácie účtu vrátane administrácie.** Jediné produkčné miesto, ktoré nastaví `is_active=False`, je `accounts/account_deletion.py:287` (`_scrub_user_pii`) cez `user.save()` (r. 290) – bezpečné, spúšťa signál. Django admin (`accounts/admin/users.py`, `UserAdmin(BaseUserAdmin)`) nemá žiadnu vlastnú bulk akciu; overil som aj `messaging/admin.py` a `portfolio/admin.py` – nikde v projekte nie je definovaná vlastná `actions`/`@admin.action`. Jediná cesta cez admin je individuálna úprava (cez `save()`, bezpečná) alebo Django štandardné mazanie (nie deaktivácia). Žiadny z 18 management commands nemení `is_active`. Mimo appky nič ďalšie neexistuje – `.update(is_active=False)` sa vyskytuje len v testoch (napr. `accounts/test/test_feed_post_tags.py:293`) na vyvolanie stavu pre assert. Opačný smer (`is_active=True`) sa nastavuje v `accounts/views/google_oauth_simple.py:379` a v koreňovom skripte `create_superuser.py` – oba cez `save()`, bezpečné.
2. **Mechanizmus auth cache a jej zneplatnenia.** `accounts/authentication.py` (`SwaplyJWTAuthentication.get_user`): cache-hit vytvorí „lazy“ usera priamo z cache (`{id, is_active, is_staff, is_superuser}`) bez DB kontroly; cache-miss ide do DB a zapíše cache nanovo. TTL (`AUTH_USER_REDIS_CACHE_TTL_SECONDS`) je predvolene 86 400 s (24 h). Zneplatnenie rieši `accounts/signals.py` cez `post_save` signál na `User` → `invalidate_user_auth_cache`. Spúšťa sa len pri `.save()` – nie pri `.update()`, `bulk_update()` ani priamom SQL.
3. **Správanie tokenov po deaktivácii.** `/api/token/refresh/` (`accounts/views/token_refresh_cookie.py`) používa vanilla `TokenRefreshSerializer` (nekontroluje `is_active`), ale hneď po rotácii si sám urobí čerstvý DB fetch a cache prepíše (`warm_user_auth_cache_with_timing`, celé v `try/except: pass` – pomocné, nie záruka). Jediná reálna produkčná deaktivácia (`account_deletion.py`) navyše explicitne blacklistuje všetky `OutstandingToken` (`_blacklist_user_tokens`, r. 47-58, volané z `anonymize_user` na r. 344) – na tejto jedinej skutočnej ceste sú teda zneškodnené aj tokeny, nielen cache. Keby niekto (mimo appky) spravil priamy `.update(is_active=False)`, reálne okno zneužitia access tokenu je prakticky ohraničené jeho zostávajúcou platnosťou (≤ 15 min, `ACCESS_TOKEN_LIFETIME`), nie celých 24 h TTL – lebo každý pokus o refresh cache mimochodom opraví. 24 h platí len pre čisto teoretický prípad nekonečne platného access tokenu, čo v appke nenastáva.
4. **Vplyv na WebSocket.** `swaply/ws_auth.py` (`JwtAuthMiddleware`) overí `is_authenticated` len raz, pri `connect()` (`accounts/consumers.py`) – žiadne periodické opätovné overenie počas života spojenia a nikde v projekte neexistuje mechanizmus na vynútené zatvorenie už otvoreného spojenia (overené grepom na `group_send`/`force_disconnect`). `accounts/realtime.py` (`notify_user`) je striktne jednosmerný kanál (žiadny `receive()` handler) – posiela už vypočítané notifikácie, nedá sa ním vyčítať nové/súkromné dáta. Záver: nízka závažnosť a časovo neohraničené (nezávisí od TTL cache ani od access tokenu), ale samostatné od 349 – žiadne riešenie na úrovni `QuerySet`/manažéra ho nemôže pokryť, lebo nejde o zápis cez ORM. Navrhujem založiť ako nový, samostatný, nízky nález do PO NASADENÍM (nie súčasť opravy 349).
5. **Znovupoužiteľné mechanizmy (R122).** `invalidate_user_auth_cache(pk)` (`accounts/authentication_helpers.py`) – priamo použiteľná. `_blacklist_user_tokens(user)` (`account_deletion.py:47-58`) – existuje, ale je privátna a viazaná na jeden súbor; navrhujem presunúť ako verejnú zdieľanú funkciu vedľa `invalidate_user_auth_cache`, aby sa logika neduplikovala. Štandardný Django mechanizmus `Manager.from_queryset(...)` nevyžaduje žiadnu vlastnú infraštruktúru; `create_user`/`create_superuser`/`get_by_natural_key` ostanú zachované (dedia sa z pôvodného manažéra).

### 8.2 Návrh riešenia

Zvážené varianty: **A)** len dokumentácia – nezodpovedá tvojej požiadavke, keďže bezpečné a primerane jednoduché riešenie existuje; **B)** len administračný príkaz na bezpečnú deaktiváciu – je to opt-in (dá sa zabudnúť použiť, budúci priamy `.update()` by nález ticho vrátil); **C)** kontrola `is_active` z DB pri každej autentifikovanej požiadavke – priamo zamietnuté tvojou požiadavkou (cena na každom requeste).

**Odporúčaný variant D:** vlastný `QuerySet`/`Manager` pre `User` cez štandardný Django `Manager.from_queryset(...)`. Pri `update(is_active=False)` sa pred `super().update()` zachytia PK zasiahnutých riadkov (filter po update už nemusí sedieť), zavolá sa `super().update(**kwargs)` a až potom sa pre tieto PK zavolá `invalidate_user_auth_cache` (vždy, pri oboch smeroch zmeny – to naprav aj opačný prípad „cache neaktívny, DB aktívny“) a zdieľaná funkcia na blacklist tokenov (**len keď `kwargs.get("is_active") is False`** – pri reaktivácii, teda `is_active=True`, sa tokeny blacklistovať nesmú, inak by sa platné tokeny práve reaktivovaného účtu zbytočne zneplatnili). Žiadna zmena v `get_user()` ani inde na autentifikačnom „hot path“ – nulová cena pri bežnom prihlásenom requeste, cena len na (dnes nulovo používanej) hromadnej deaktivácii.

### 8.3 Nezávislá kontrola (R136)

Spustil som čistého `Plan` subagenta bez histórie tejto diskusie s neutrálnym zadaním (problém, varianty A–D, môj návrh, presné súbory/riadky, záväzné pravidlá z `AGENTS.md` a `.cursor/rules/svaply.mdc`, dôraz na neoverené predpoklady a jednoduchšiu alternatívu). Každé jeho tvrdenie som si sám overil v kóde (presné čísla riadkov, admin súbory, management commands, `bulk_update` výskyty, testy) – nič som neprevzal automaticky:

- **Potvrdil** diagnózu aj odporúčanie D po overení všetkých citovaných súborov; zamietol A (nespĺňa zadanie), aj alternatívy, ktoré som nenavrhoval (opt-in pomocná funkcia, skrátenie TTL, DB trigger/outbox) ako neprimerané alebo v rozpore s tvojou požiadavkou.
- **Doplnil** nuanciu k závažnosti – bod 3 vyššie (15 min, nie 24 h, pre API vektor) – vlastný dôsledok z JWT konfigurácie a správania refresh endpointu, ktorý som overil (`ACCESS_TOKEN_LIFETIME = timedelta(minutes=15)`, `swaply/settings_split/jwt.py`).
- **Odhalil skutočnú chybu** v mojom pôvodnom opise: blacklist by sa spúšťal len podľa prítomnosti kľúča `is_active`, nie podľa jeho hodnoty – opravené v 8.2 vyššie (`is is False`, nie len „je v kwargs“). Toto je jediná vecná oprava, zvyšok je zapracovaný do rozsahu nižšie.
- **Menšie pripomienky**, zapracované do rozsahu: deduplikovať PK (`set(...)`) pre prípad `annotate()`/joinu s fan-out; import zdieľanej funkcie vnútri `update()` (konzistentné s existujúcim vzorom projektu, nie nutnosť); pri presune `_blacklist_user_tokens` odstrániť vedúci podčiarkovník.
- **Teoretický TOCTOU race** (riadok sa stane zasiahnuteľným až medzi zachytením PK a `UPDATE`-om pri súbežnej zmene iného poľa) – pri dnešných nula volajúcich sa zdokumentuje komentárom v kóde, nerieši sa `select_for_update()`; zodpovedá tvojej požiadavke na primeranú jednoduchosť (R122).

### 8.4 Rozsah zmien a testy

- `accounts/models/user.py` (dnes 379/500 riadkov): nový `UserQuerySet` s preťaženým `update()` + nastavenie manažéra cez `Manager.from_queryset(...)` – odhadom +30 až +40 riadkov, ostáva pod limitom.
- `accounts/authentication_helpers.py`: `_blacklist_user_tokens` sa presunie sem ako verejná zdieľaná funkcia; pôvodné volanie v `account_deletion.py` sa len prepojí (zmena importu, správanie nezmenené).
- Žiadna zmena v `authentication.py`, `signals.py`, `token_refresh_cookie.py`, `ws_auth.py` ani inde na autentifikačnom „hot path“.
- **Nové regresné testy:** (1) `update(is_active=False)` na používateľovi s nahriatou cache → cache zmizne + jeho `OutstandingToken` dostanú `BlacklistedToken`; (2) to isté pre viacero zasiahnutých PK v jednom volaní; (3) `update(is_active=False)` na prázdnom querysete → žiadna chyba, žiadne volanie navyše; (4) `update(iné_pole=...)` bez `is_active` → žiadny extra query (napr. `ensure_slug`); (5) `update(is_active=True)` (reaktivácia) → cache sa invaliduje, tokeny sa NEblacklistujú (test na opravenú chybu z 8.3); (6) existujúca sada `test_account_deletion.py` prejde bez úprav (ide cez `save()`); (7) `User.objects.create_user(...)`/`create_superuser(...)` fungujú po výmene manažéra.

### 8.5 Hranice riešenia (vedome nepokryté, R122 – neprimerané riešiť teraz)

Priamy SQL mimo Django ORM (nezachytiteľné na tejto úrovni žiadnym riešením); `bulk_update()` (iná cesta než `update()`, dnes sa pre `User.is_active` nikde nepoužíva – overené); teoretický TOCTOU race z 8.3; otvorené WebSocket spojenia (bod 4 vyššie – samostatný nízky nález, nie súčasť tejto opravy).

### 8.6 Odporúčanie

Nález 349 sa dá bezpečne vyriešiť v K94 variantom D (s opravenou podmienkou na blacklist) bez zvýšenia záťaže na autentifikovaný request – nevyžaduje samostatné kolo. Navrhujem zároveň založiť nový samostatný nízky nález pre WebSocket (bod 4) do PO NASADENÍM. Čakám na tvoje schválenie, implementácia zatiaľ nezačala.
