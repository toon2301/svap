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
- **Odhalil skutočnú chybu** v mojom pôvodnom opise: blacklist by sa spúšťal len podľa prítomnosti kľúča `is_active`, nie podľa jeho hodnoty – opravené v 8.2 vyššie (`kwargs.get("is_active") is False`, nie len „je v kwargs“). Toto je jediná vecná oprava, zvyšok je zapracovaný do rozsahu nižšie.
- **Menšie pripomienky**, zapracované do rozsahu: deduplikovať PK (`set(...)`) pre prípad `annotate()`/joinu s fan-out; import zdieľanej funkcie vnútri `update()` (konzistentné s existujúcim vzorom projektu, nie nutnosť); pri presune `_blacklist_user_tokens` odstrániť vedúci podčiarkovník.
- **Teoretický TOCTOU race** (riadok sa stane zasiahnuteľným až medzi zachytením PK a `UPDATE`-om pri súbežnej zmene iného poľa) – pri dnešných nula volajúcich sa zdokumentuje komentárom v kóde, nerieši sa `select_for_update()`; zodpovedá tvojej požiadavke na primeranú jednoduchosť (R122).

### 8.3b Správanie pri zlyhaní/vrátení transakcie (tvoja doplňujúca požiadavka)

Projekt už má na presne tento účel zavedený a hojne používaný vzor – `transaction.on_commit(...)` (over 40 výskytov v `backend/`, vrátane `accounts/signals.py`, `accounts/views/*`, `messaging/services/*`). Pri hľadaní existujúceho vzoru (R122) som našiel dva rôzne prístupy k invalidácii cache v projekte, ktoré stoja za upozornenie:

- `accounts/account_deletion.py`, `anonymize_user` (celá funkcia je `@transaction.atomic`, r. 303): `invalidate_user_auth_cache` aj `_blacklist_user_tokens` sa tam volajú **priamo**, nie cez `on_commit` (r. 344 a 347-349).
- `accounts/services/user_blocks.py` (r. 96-108, 120-133): pre vlastnú cache (skill-requests, dashboard-skills) explicitne používa `on_commit`, s komentárom v kóde prečo – „aby súbežné čítanie nemohlo cache znova naplniť dátami spred commitu".

To druhé je dôvod, prečo pre **nový** kód (variant D) navrhujem `invalidate_user_auth_cache` aj blacklist tokenov zabaliť do `transaction.on_commit(...)` vnútri preťaženého `update()` – nie volať priamo. Blacklist je síce DB zápis, ktorý by sa pri rollbacku vrátil späť sám (je v tej istej transakcii), ale cache invalidácia nie je súčasťou DB transakcie (Redis), takže len `on_commit` zaručí, že sa nespustí skôr, než je zmena naozaj trvalá – a zároveň zatvorí presne ten race, ktorý `user_blocks.py` rieši.

**Vedľajší nález, nie je súčasťou pôvodného 349:** ten istý race (súbežné čítanie medzi invalidáciou a commitom môže cache znova naplniť ešte-neplatnými dátami, ktoré potom vydržia až do vypršania 24 h TTL) teoreticky hrozí aj v existujúcej `anonymize_user` ceste, keďže tá invaliduje priamo, nie cez `on_commit`. Je to úzke okno (vyžaduje súbežný request toho istého používateľa presne počas trvania jednej atomickej transakcie) a ide o iný mechanizmus než pôvodné zadanie 349 (tam chýbal trigger úplne; tu by trigger existoval, len by mohol prísť v nevhodnom okamihu). Navrhujem to opraviť v tom istom commite ako variant D (zmena je lokálna – zabaliť dva už existujúce riadky do `on_commit`, presne ako to už `account_deletion.py` sám robí o pár riadkov vyššie pre mazanie súboru, r. 258) – **pýtam sa, lebo ide o úpravu existujúceho, už schváleného bezpečného kódu, nie len o nový kód**: súhlasíš, aby sa toto zabalilo do commitu pre 349, alebo to mám len zapísať ako samostatný nízky nález?

Obmedzenie pri priamom SQL (mimo Django ORM) sa zdokumentuje komentárom priamo pri novom `update()` override v `user.py` (žiadny mechanizmus na úrovni ORM ho nemôže zachytiť).

### 8.4 Rozsah zmien a testy

- `accounts/models/user.py` (dnes 379/500 riadkov): nový `UserQuerySet` s preťaženým `update()` + nastavenie manažéra cez `Manager.from_queryset(...)` – odhadom +30 až +40 riadkov, ostáva pod limitom. Cache invalidácia, blacklist tokenov aj (podľa časti 9) WS odpojenie sa spustia v jednom spoločnom `transaction.on_commit(...)` callbacku, nie priamo.
- `accounts/authentication_helpers.py`: `_blacklist_user_tokens` sa presunie sem ako verejná zdieľaná funkcia; pôvodné volanie v `account_deletion.py` sa len prepojí (zmena importu, správanie nezmenené) a podľa tvojej odpovede v 8.3b prípadne zabalí do `on_commit`.
- Žiadna zmena v `authentication.py`, `signals.py`, `token_refresh_cookie.py`, `ws_auth.py` ani inde na autentifikačnom „hot path“.
- **Nové regresné testy:** (1) `update(is_active=False)` na používateľovi s nahriatou cache → cache zmizne + jeho `OutstandingToken` dostanú `BlacklistedToken`; (2) to isté pre viacero zasiahnutých PK v jednom volaní; (3) `update(is_active=False)` na prázdnom querysete → žiadna chyba, žiadne volanie navyše; (4) `update(iné_pole=...)` bez `is_active` → žiadny extra query (napr. `ensure_slug`); (5) `update(is_active=True)` (reaktivácia) → cache sa invaliduje, tokeny sa NEblacklistujú (test na opravenú chybu z 8.3); (6) existujúca sada `test_account_deletion.py` prejde bez úprav (ide cez `save()`); (7) `User.objects.create_user(...)`/`create_superuser(...)` fungujú po výmene manažéra; (8) **nový, podľa 8.3b** – rollback okolitej `transaction.atomic()` po `update(is_active=False)` → žiadna z vedľajších akcií (invalidácia, blacklist, WS odpojenie) sa nespustí (`django_capture_on_commit_callbacks`, rovnaký vzor ako `accounts/test/test_account_deletion.py:169-184`).

### 8.5 Hranice riešenia (vedome nepokryté, R122 – neprimerané riešiť teraz)

Priamy SQL mimo Django ORM (nezachytiteľné na tejto úrovni žiadnym riešením – zdokumentuje sa komentárom pri `update()`); `bulk_update()` (iná cesta než `update()`, dnes sa pre `User.is_active` nikde nepoužíva – overené); teoretický TOCTOU race z 8.3 (zdokumentuje sa komentárom).

### 8.6 Odporúčanie

Nález 349 sa dá bezpečne vyriešiť v K94 variantom D (s opravenou podmienkou na blacklist, s `on_commit`) bez zvýšenia záťaže na autentifikovaný request – nevyžaduje samostatné kolo. WebSocket (bod 4 pôvodného mapovania) sa podľa tvojej požiadavky nerieši len ako odložený nález – mapovanie a návrh sú v časti 9 nižšie. Čaká sa na tvoju odpoveď k 8.3b a na schválenie časti 9, implementácia zatiaľ nezačala.

## 9. WebSocket pri deaktivácii – mapovanie a návrh (podľa tvojej druhej požiadavky)

Na otázku, či sa dá WS vyriešiť už v K94 namiesto odloženia do PO NASADENÍM, som zmapoval 5 bodov nižšie priamo v kóde (backend aj frontend – `frontend/src` je moja oblasť, `frontend/e2e` som sa nedotkol).

### 9.1 Aké dáta môže deaktivovaný používateľ naďalej prijímať

Vypísal som všetky miesta, ktoré posielajú WS udalosť (`notify_user`/`notification_dispatch.notify_user`, 24 volaní) – ide výlučne o typy: `notification_created`, `notification_read`, `profile_like_changed`, `skill_request`, `messaging_read`, `messaging_peer_read`, `messaging_message`, `messaging_message_deleted`, `messaging_pinned_message_updated`, `messaging_group_*`. Overil som konkrétne `messaging/api/message_views.py:287-293` (nová správa) – payload obsahuje len `conversation_id`, `message_id`, `sender_id`, `created_at` a počty neprečítaného – **nikdy nie je v ňom text správy**. `NotificationConsumer` (`accounts/consumers.py`) nemá `receive()` handler, takže sa ním nedá nič vypýtať – je to čisto jednosmerný kanál s tým, čo appka sama pošle. Záver: deaktivovaný účet môže už len dostať metadáta o udalosti, ktorá by sa mu poslala aj pred deaktiváciou (nový obsah/súkromné dáta sa cezeň nedajú vyčítať).

### 9.2 Ako dlho môže spojenie zostať aktívne

V appke samotnej nie je nastavený žiadny časový limit: `daphne` sa spúšťa bez prepínačov pre timeout/ping (`backend/start.sh`, `daphne -b 0.0.0.0 -p "$PORT" swaply.asgi:application`). Reálny horný strop preto závisí od infraštruktúry (Railway, sieťová cesta klienta), čo nie je overiteľné z repozitára – **nehádam číslo, poctivo priznávam, že to nevieme zistiť z kódu**. Dôležitejšie pre návrh: frontendový klient (`frontend/src/components/dashboard/contexts/RequestsNotificationsContext.tsx:320-340`) má už dnes vstavanú logiku pre kód zatvorenia `4401`/`4403` – skúsi obnoviť access token (`refreshAccessTokenForWs`) a ak sa to podarí, znova sa pripojí (`WS_REAUTH_RECONNECT_DELAY_MS`). Toto je kľúčové pre návrh v 9.4.

### 9.3 Existujúce mechanizmy na ukončenie spojenia

`self.close(code=...)` už appka používa (`accounts/consumers.py:28`, pri neúspešnej autentifikácii, kód `4401`). Channels (`channels==4.1.0`, `channels-redis==4.2.0`, potvrdené v `requirements.txt`) smeruje `group_send` správy na metódu pomenovanú podľa `"type"` poľa – dnes existuje len `"notify"` → `notify()` (`accounts/realtime.py:26-29` → `accounts/consumers.py:45-47`). `channel_layer` je v produkcii Redis-backed (`settings_split/channels_cfg.py`), takže `group_send` zasiahne spojenie na ktoromkoľvek worker procese – rovnaký mechanizmus, aký už bežne doručuje notifikácie. Žiadny mechanizmus na vynútené zatvorenie cudzieho spojenia dnes neexistuje.

### 9.4 Návrh najjednoduchšieho bezpečného odpojenia (R122 – žiadna nová infraštruktúra)

Pridať nový Channels message type `force_logout` a jeho handler v `NotificationConsumer`:
```python
async def force_logout(self, event):
    await self.close(code=4401)
```
a malú funkciu `force_disconnect_user(user_id)` v `accounts/realtime.py`, presne podľa vzoru `notify_user` (rovnaký fail-open `try/except`, rovnaký `group_send` na `f"user_{user_id}"`, len `{"type": "force_logout"}`). Zavolať ju z toho istého `transaction.on_commit(...)` callbacku ako cache invalidáciu a blacklist (8.3b, 8.4) – teda z `account_deletion.py` aj z nového `update()` override pre 349.

**Prečo kód `4401` (nie nový kód) rieši aj reconnect bez zmeny frontendu:** frontend pri `4401` skúsi obnoviť token (9.2). Keďže blacklist tokenov beží v tom istom callbacku PRED/so zatvorením spojenia, refresh token je už zablacklistovaný → `refreshAccessTokenForWs` zlyhá → `refreshed === false` → frontend sa podľa vlastného kódu (r. 329-330) **nepokúsi znova pripojiť**. Bez blacklistu (teda keby sa WS odpojenie riešilo bez 349) by refresh mohol uspieť (refresh token sám o sebe je ešte platný) a klient by sa pripojil znova – pripojenie by aj tak skončilo na auth kontrole v `connect()` (cache je už neplatná → DB → `is_active=False` → odmietnuté), len s jedným zbytočným kolom navyše. To je technický dôvod, prečo dáva zmysel riešiť 349 a WS spolu, nielen organizačný: zdieľajú presne to isté miesto spustenia aj závisia na tom istom blackliste.

### 9.5 Vplyv na výkon, ostatných používateľov a existujúcu funkcionalitu

Udalosť sa spustí len pri deaktivácii účtu (zriedkavé, nie hot path). `group_send` cieli výlučne na skupinu `user_{id}` DANÉHO účtu – iní používatelia majú vlastné skupiny, nie sú zasiahnutí (rovnaký mechanizmus, akým dnes fungujú bežné notifikácie, žiadna zmena v ich doručovaní). Existujúci handler `notify` sa nemení, `force_logout` je samostatná metóda. `self.close()` je lacná štandardná operácia bez DB/cache záťaže navyše.

### 9.6 R122/R136 a odporúčanie

**R122:** celý návrh znovupoužíva len existujúce mechanizmy – `group_send`/Channels type-dispatch, `self.close()`, `transaction.on_commit`, frontendovú 4401-reconnect logiku. Nepridáva sa žiadna nová infraštruktúra (žiadny nový kanál, knižnica ani proces).

**R136:** podľa kritéria v `AGENTS.md` (zložitosť L, vysoký dopad, rizikový zásah, alebo významná technická dilema → kontrola; zložitosť S/M so stredným/nízkym dopadom opakujúca overený vzor → rozhodujem sám) hodnotím tento návrh ako **S/M, nízky až stredný dopad, opakujúci trikrát samostatne už overený vzor** (group_send, close(), on_commit) – nespúšťam preto druhú nezávislú kontrolu. 349 (vlastný QuerySet/Manager nad autentifikáciou) kontrolu dostal, lebo menil správanie na autentifikačnom hot path; toto pridáva len jeden nový, úzko ohraničený handler na existujúcom kanáli.

**Odporúčanie:** áno, dá sa to bezpečne vyriešiť už v K94, v tom istom kole ako 349, so spoločným spúšťacím miestom (`on_commit`), ale samostatným commitom a samostatnými testami, ako si žiadal. Čakám na schválenie tejto časti aj na odpoveď k otázke v 8.3b.

## 10. Implementácia – záverečný zápis (349, WS, 453)

### 10.1 Rozhodnutie majiteľa

Schválil všetky tri opravy v jednom kole K94 (349 vrátane transakčného správania z 8.3b; WS podľa návrhu v časti 9; vedľajšia chyba z 8.3b ako samostatný zapísaný nález, opravený tiež v K94, samostatným commitom) a pred implementáciou si vyžiadal jednu cielenú nezávislú kontrolu (R136) doplneného návrhu – najmä nových transakčných a WS častí – s tým, že ak kontrola neodhalí zásadný problém, implementácia pokračuje bez ďalšieho schvaľovania.

### 10.2 Druhá nezávislá kontrola R136 (transakcie a WS)

Kontrolór (čistý subagent, Plan, bez histórie) dostal doplnený návrh z 8.3b a časti 9, kód `account_deletion.py`/`authentication_helpers.py`/`realtime.py`/`consumers.py` a otázky majiteľa (poradie, správanie pri zlyhaní, súbežnosť, viac zariadení, reaktivácia). Každé tvrdenie som si pred prijatím overil proti skutočnému kódu/Django zdroju (R136 – nič sa neberie automaticky). Výsledok – jedna vecná oprava pôvodného návrhu z 8.4:

- **Pôvodný návrh (8.4)** počítal s JEDNÝM spoločným `on_commit` callbackom pre cache aj WS. Kontrolór upozornil, že to nesplní podmienku „zlyhanie jednej operácie nesmie bez povšimnutia ponechať druhú nevykonanú“, lebo `force_disconnect_user` by (podľa vzoru `notify_user`) zlyhanie ticho prehltol – vonkajší manuálny `try/except` by nemal čo zachytiť. Overil som priamo v nainštalovanom Django (5.2.18, `BaseDatabaseWrapper.run_and_clear_commit_hooks`), že `transaction.on_commit(..., robust=True)` izoluje zlyhanie presne PO JEDNOTLIVOM registrovanom hooku (Django ho samo zaloguje) – **riešenie: dve samostatné `on_commit(..., robust=True)` volania** (cache, potom WS), nie jeden callback. `force_disconnect_user` navyše (na rozdiel od `notify_user`) svoje zlyhanie sám loguje, aby `robust=True` malo čo zachytiť.
- **Poradie:** cache sa registruje PRED WS (v kóde), Django spúšťa zaregistrované hooky synchrónne v poradí registrácie – auth cache je teda vždy neplatná skôr, než sa čo i len odošle správa na zatvorenie WS spojenia.
- **Blacklist tokenov:** zostáva volaný PRIAMO (nie cez `on_commit`) – je to DB zápis v tej istej transakcii, pri rollbacku zanikne sám; naopak zámerne NEzabaľujem do vlastného `transaction.atomic()`, aby prípadné (dnes interne odchytávané) zlyhanie blacklistu nemohlo vrátiť späť aj samotnú deaktiváciu (horší výsledok, než aký rieši nález 349).
- **Súbežnosť:** cesta `anonymize_user` je nezmenená (zámok riadku `select_for_update`), nová poistka `UserQuerySet.update()` nemá vlastný zámok – pri súbežných `.update(is_active=False)` na tom istom riadku ich DB serializuje na úrovni riadku; prípadné duplicitné volanie blacklistu/invalidácie/WS odpojenia pre to isté `user_id` je neškodné (všetky tri operácie sú idempotentné – `get_or_create`, invalidácia cache, zatvorenie už zatvoreného/neexistujúceho spojenia).
- Kontrolór nenašiel zásadný problém v návrhu ako takom – implementácia pokračovala bez ďalšieho schvaľovania, presne podľa pokynu.

### 10.3 Čo sa reálne implementovalo

- `accounts/authentication_helpers.py`: nová zdieľaná `blacklist_user_tokens(user_id)` (presunuté z `account_deletion.py`) a `schedule_deactivation_side_effects(user_id, *, disconnect)` (nahradilo pôvodne navrhované `schedule_auth_cache_invalidation` – rozšírené o WS podľa 10.2).
- `accounts/account_deletion.py`: `anonymize_user` volá obe zdieľané funkcie namiesto pôvodného priameho kódu; nález 453 (on_commit namiesto priamej invalidácie) aj 349 sú v tejto funkcii vyriešené spolu.
- `accounts/models/user.py` (418/500 riadkov): nový `UserQuerySet` s preťaženým `update()` + `objects = UserManager.from_queryset(UserQuerySet)()` (zachováva `create_user`/`create_superuser`). PK-čka sa zachytávajú PRED `super().update()`; blacklist len pri `is_active is False`; `schedule_deactivation_side_effects(pk, disconnect=deactivating)` vždy.
- `accounts/realtime.py`: nová `force_disconnect_user(user_id)` (rovnaký `group_send` vzor ako `notify_user`, vlastné logovanie zlyhania).
- `accounts/consumers.py`: nový handler `force_logout` (`self.close(code=4401)`).
- Nález **453** zapísaný (`zapis.py novy`, skupina P, dopad S, zložitosť S, balík „Bezpečnosť a produkčná odolnosť“) a opravený v K94.
- 4 samostatné commity na vetve `K94`: zápis nálezu 453 (`c1b9199a`), oprava 453 (`bd71e5a2`), jadro 349 (`154b813a`), WS (`caaf6c21`).

### 10.4 Testy

Nové/upravené súbory: `test_account_deletion.py` (2 nové testy pre 453, patch cieľ opravený na `accounts.authentication_helpers.invalidate_user_auth_cache` po presune funkcie), `test_user_queryset_update.py` (10 testov: non-is_active no-op, deaktivácia, reaktivácia, kombinované pole, bulk, prázdny queryset, 2× reálny on_commit vrátane reaktivácie, rollback, create_user/create_superuser), `test_force_disconnect_ws.py` (3 testy: `group_send` payload, fail-open bez channel layera, reálny end-to-end cez `WebsocketCommunicator` + in-memory channel layer – kód 4401 **overené testom so zapojením ako v produkcii**, nie len mockom).

Celé `accounts/` (2326, potom 2860 s `swaply/`) prešlo bez zlyhania po oboch commitoch (349 aj WS) – **overené: test so zapojením ako v produkcii**. `python3 manage.py check` čisto po každej zmene – **overené: test so zapojením ako v produkcii**.

### 10.5 Kontrola po sebe (R103)

1. **Cesta používateľa pred kódom.** `anonymize_user` je jediná produkčná cesta deaktivácie (self-service zmazanie účtu, heslový aj OAuth flow) – dosiahnuteľné, overené čítaním kódu aj existujúcimi/novými testami. `UserQuerySet.update()` nemá dnes žiadneho produkčného volajúceho s `is_active` (overené grep, rovnako ako v 8.1/8.5) – je to vedome pripravená poistka pre budúce použitie, nie opravený „dosiahnuteľný" kód; karta aj commit správa to takto označujú.
2. **Testy so skutočným jazykom.** Neplatí – zmena nemá žiadny používateľsky viditeľný text ani UI.
3. **Vlastná kontrola v Chromiu.** Neplatí v zmysle tohto bodu – žiadna nová/zmenená obrazovka. Reálne správanie WS odpojenia (kód 4401) je namiesto toho overené automatizovaným testom nad skutočným Channels protokolom (`test_force_disconnect_ws.py`) – **test so zapojením ako v produkcii**.
4. **Manuál prejdi sám.** Neplatí – žiadny nový/zmenený krok v `sablony/dymovy_test.md` (zmena nemá viditeľný dopad pri bežnom používaní, len pri deaktivácii účtu).
5. **Hraničné vstupy a rovnaký vzor inde.** Vyskúšané: prázdny queryset, viac PK naraz, `is_active` kombinované s iným poľom, reaktivácia, chýbajúci channel layer, rollback transakcie. Rovnaký vzor inde (grep, čerstvo zopakované pri tomto zápise): žiadny iný `.update(is_active=...)` ani `bulk_update()` na `User` mimo tejto zmeny a testov; `invalidate_user_auth_cache` sa mimo tejto zmeny volá len na existujúcich, nezmenených miestach (login/onboarding/profile/signals) – **overené: len čítanie kódu**.
6. **Vlastný diff ako cudzí.** Prečítaný celý kumulatívny diff (453 + 349 + WS) znova pri tomto zápise; žiadny zvyšný odkaz na pôvodný názov `schedule_auth_cache_invalidation` v sledovanom kóde (nájdený len vo vlastnej commit správe a v negitovanom `htmlcov/`) – **overené: len čítanie kódu**.
7. **Označenie overenia** je uvedené pri každom tvrdení v 10.3–10.6 jednotlivo (test so zapojením ako v produkcii / len čítanie kódu); žiadne tvrdenie v tejto časti nie je označené ako „hotové" bez takéhoto označenia.

### 10.6 Stav

349, WS aj 453 sú opravené, otestované a pushnuté na `K94`. PR otvára majiteľ. Zostáva APP-03 (schválená výnimka 500 riadkov) a pôvodne navrhnuté OW-17/266/OW-07/347 – mimo rozsahu tohto zápisu, čakajú na pokračovanie K94.

## 11. Oprava CI a nálezov z kontroly PR #378 (22. 12. 2026)

Majiteľ otvoril PR #378 (`K94` → `main`, commit `980eccc7`). 2 CI joby (`checks`, `backend-postgres`) padli; CodeRabbit (1× Major, 2× Minor inline, 2× Architecture Findings, 6× docstring nit) a Codex (2× P2) pridali komentáre. Majiteľ požiadal o overenie a opravu podľa pravidiel Svaply.

### 11.1 CI pád – chýbajúca migrácia

`tests/test_migrations_up_to_date.py::test_models_and_migrations_are_in_sync` padol s „chýba migrácia: Change managers on user“. Príčina: `UserManager.from_queryset(UserQuerySet)()` je výsledok anonymnej triedy bez stabilnej cesty na import (`UserManagerFromUserQuerySet`), Django ju nevie serializovať do migrácie (`ValueError: Could not find manager… Please note that you need to inherit from managers you dynamically generated with 'from_queryset()'.`). Zhodne nahlásili aj Codex aj CodeRabbit (nezávisle od seba, inline).

### 11.2 Opravené (vlastný kód z tohto kola, commit `bb28d71e`)

1. **Neserializovateľný manažér** (Codex P2 + CodeRabbit Major) – pomenovaná trieda `class UserManager(DjangoUserManager.from_queryset(UserQuerySet)): pass` (stabilná cesta `accounts.models.user.UserManager`) + vygenerovaná migrácia `accounts/migrations/0127_alter_user_managers.py`. **Overené: test so zapojením ako v produkcii** (`makemigrations --check` → „No changes detected“, celá sada testov).
2. **Výrazy namiesto literálu `False` obchádzali poistku** (Codex P2 + CodeRabbit Minor, zhodne) – `kwargs.get("is_active") is False` nezachytilo `Value`/`Case`/`F` výrazy, ktoré `bulk_update()` reálne posiela namiesto doslovného `bool`; poistka by pre taký zápis vôbec nezabehla. Oprava: po zápise sa pre každý riadok zvlášť číta SKUTOČNÝ výsledný stav `is_active` z DB (nie tvar `kwargs`). Nový regresný test volá skutočné `User.objects.bulk_update(...)` s dvoma riadkami v opačných smeroch naraz a overuje, že poistka reaguje správne pre oba. **Overené: test so zapojením ako v produkcii.**
3. **Čítanie PK pred `update()` bez zámku** (CodeRabbit Minor) – súbežná transakcia mohla medzi čítaním PK a zápisom zmeniť, ktoré riadky filter zachytáva; vedľajšie účinky by sa mohli spustiť pre iné riadky, než update skutočne zasiahol. Oprava: celý blok (čítanie, zápis, dispatch) v `transaction.atomic()`; PK sa čítajú cez `self.select_for_update()`, zápis sa volá priamo ako `models.QuerySet.update(locked, **kwargs)` na riadkoch obmedzených na zamknuté PK (`locked = self.filter(pk__in=pks)`) – obchádza vlastné preťaženie `update()`, aby nevznikla nekonečná rekurzia. **Overené: len čítanie kódu** – správnosť vyplýva z konštrukcie (čítaná, zapisovaná aj dispatchovaná množina PK je teraz vždy tá istá zamknutá množina); skutočný pretekový beh s viacerými vláknami sa v projekte nikde netestuje, nová infraštruktúra len pre toto by bola neprimeraná (R122).
4. **6× chýbajúci docstring** (CodeRabbit, nízka hodnota, vynucuje vlastné pravidlo kódovania) – doplnené do `UserQuerySet.update()`, `NotificationConsumer.force_logout` a 6 testovacích funkcií/metód (commit `f2e6f7b3`).
5. **Zoznam nálezov nezodpovedal realite** (CodeRabbit) – 453 bol stále zapísaný ako otvorený, hoci opravený v tejto vetve; pozri 11.3.

### 11.3 Zvyškové riziko (CodeRabbit Major + 2 Architecture Findings) – nález 349 uzavretý s poznámkou, nový nález 454

CodeRabbit upozornil, že auth cache (Redis, TTL 24h) a jej opätovné naplnenie pri cache-miss (`authentication.py`, aj `warm_user_auth_cache`) sú nezávislé operácie bez verzovania – TOCTOU (CWE-367): súbežný cache-miss tesne pred deaktiváciou môže zapísať do cache stav spred commitu AŽ PO tom, čo `on_commit` invalidáciu zmazal. `schedule_deactivation_side_effects` navyše registruje cache invalidáciu a `force_logout` ako dve samostatné hooky (10.2) – `force_logout` sa odošle vždy, aj keby cache invalidácia zlyhala (poradie pokusov ≠ potvrdenie výsledku). Dôsledok: zariadenie s ešte platným (nezablacklistovaným) access tokenom by v tomto okne mohlo úspešne zavolať `/auth/me/` alebo otvoriť nové WS pripojenie proti zastaranej cache. Dôležité ohraničenie, ktoré CodeRabbit sám uvádza (Reachability: External, Exploitability: Difficult): náročnosť vyvolať samotnú zhodu časovania je nízka (Difficult), ale dôsledok sa líši podľa kanála – cez HTTP je ohraničený životnosťou access tokenu (≤15 min, `authentication.py` kontroluje pri každom requeste), cez WS NIE JE ohraničený vôbec: `NotificationConsumer.connect()` kontroluje auth len raz pri nadviazaní spojenia, po `accept()` sa už nekontroluje (žiadny `receive()` override, žiadna periodická revalidácia) – spojenie beží ďalej, kým sa nezatvorí z iného dôvodu. **Opravené pri 2. kole kontroly PR #378 (13.2)** – pôvodné znenie „15 min, nie 24h TTL cache" tu aj v zázname 349/454 nesprávne vzťahovalo HTTP-ohraničenie aj na WS; to som pôvodne takto nesprávne povedal aj majiteľovi, opravené v zázname a tu.

Tento vzor cache (delete + lazy-refill bez verzovania) existoval už PRED K94 na viacerých miestach (rovnaký mechanizmus rieši `accounts/services/user_blocks.py`) – K94 ho nespôsobil ani nezhoršil, len naň prvýkrát stavia silnejšiu, explicitne požadovanú garanciu („nedá sa znova pripojiť“). Keďže ide presne o vlastnosť, ktorú mal agent podľa zadania (9.) overiť PRED implementáciou, predložené majiteľovi s možnosťami A) zdokumentovať ako ohraničené riziko a 349 uzavrieť (odporúčané), B) rýchla záplata – tombstone `cache.set` namiesto `delete` (zužuje okno, neodstraňuje race systematicky), C) systematická oprava – verzia/generácia v cache zázname. **Rozhodnutie majiteľa: A.** Nález 349 uzavretý s touto poznámkou (jadro – blacklist, cache invalidácia, odpojenie existujúcich WS spojení pri bežnej deaktivácii – funguje správne); zvyškové riziko zapísané ako samostatný **nález 454** (skupina P, dopad stredný, zložitosť M) pre budúce rozhodnutie o B/C. Zápis `453`+`349`+`454` v commite `f70d50c4`.

### 11.4 Testy a kontrola

Po všetkých opravách: `accounts/`+`swaply/`+`tests/test_migrations_up_to_date.py` spolu 2864 passed/20 skipped (0 zlyhaní), `manage.py check` aj `makemigrations --check` čisté, `ruff`/`black` čisté (black preformátoval 4 súbory – len zalomenia riadkov, žiadna zmena správania). `zapis.py hotove`×2 (453, 349) a `novy` (454) – `--na-sucho` overené pred ostrým behom. `build.py --check` → „ZOZNAM.md zodpovedá dátam“. Pytest zoznamu nálezov po všetkých zápisoch (`docs/zoznam-nalezov`): 751 passed, 2 skipped, 0 zlyhaní – **overené: test so zapojením ako v produkcii**.

### 11.5 Stav

CI oprava aj nálezy z kontroly PR #378 vyriešené na tej istej vetve `K94`, 3 commity (`bb28d71e`, `f2e6f7b3`, `f70d50c4`), pushnuté (4. commit `ea828ab7` – táto karta). Odpovede na vlákna CodeRabbitu/Codexu na GitHube a uzatváranie vlákien robí podľa AGENTS.md majiteľ, nie agent – agent len pushol opravy a nahlásil ich tu a v správe majiteľovi. CI po pushi zelené (`checks`, `backend-postgres` success), PR `mergeable_state: clean`. Majiteľ si na PR vyžiadal nové kolo kontroly (`@coderabbitai review`, `@codex review`).

## 12. Druhé kolo kontroly PR #378 – oprava nálezu Codexu v samotnej oprave (22. 12. 2026)

Codexova nová kontrola nad commitom `ea828ab7` našla ďalší, reálny a závažný nález (P2) priamo v mojej oprave z časti 11 – nie duplicitu, nové zistenie nad novým kódom.

### 12.1 Nález: spätné čítanie cez pôvodný filter

`backend/accounts/models/user.py:70` – po `UPDATE` som čítal skutočný stav cez `locked.values_list("pk", "is_active")`, kde `locked = self.filter(pk__in=pks)`. Lenže `self` je queryset AKO HO ZOSTAVIL VOLAJÚCI – ak obsahuje podmienku na `is_active` (napr. idiomatické `User.objects.filter(is_active=True).update(is_active=False)`), táto podmienka ostáva aj v `locked`. `UPDATE` samotný ešte prebehne správne (riadky v tej chvíli podmienke vyhovovali), ale `locked.values_list(...)` je LENIVÝ queryset – jeho opätovné vyhodnotenie PO zápise znova vykoná `SELECT … WHERE is_active=True AND pk IN (…)`, a keďže riadky už majú `is_active=False`, nenájde ani jeden. Cyklus sa pre takýto update nespustí vôbec – `blacklist_user_tokens` ani `schedule_deactivation_side_effects` sa nezavolajú pre ŽIADNY riadok, hoci `UPDATE` ich reálne zasiahol. Presne ten istý mechanizmus (znovupoužitie zastaranej podmienky po zápise), aký opravovala časť 11 pre finding C, len o krok ďalej – tentoraz v mojom vlastnom fixe.

Codex nález doložil vlastným izolovaným testom nad Django 5.2.18 (1 aktualizovaný riadok, 0 volaní oboch helperov). Grepom cez `backend/` potvrdené, že žiadny existujúci produkčný ani testovací volajúci dnes `.filter(is_active=...)` pred `.update(is_active=...)` nepoužíva – presne preto to moje testy z časti 11 neodhalili.

### 12.2 Oprava a jej vlastné overenie

Oprava: `UPDATE` aj spätné čítanie teraz idú cez queryset viazaný LEN na `pk__in=pks` (žiadna podmienka zo `self`) – `self.model._default_manager.using(self._db).filter(pk__in=pks)` (rovnaký idióm ako už v `authentication_helpers.py:215`, nie vlastná improvizácia). PK na zamknutie sa stále čítajú cez `self.select_for_update()` (časť 11 bod 3 ostáva v platnosti).

**R103 – vlastná kontrola nad rámec štandardného behu testov:** pred potvrdením som dočasne vrátil presne ten kód z commitu `bb28d71e` (pred touto opravou) a spustil nad ním nový test `test_filter_on_is_active_itself_still_dispatches_side_effects` – zlyhal presne na `blacklist_user_tokens` volané 0× namiesto 1× (zhoda s Codexovým vlastným nálezom). Až potom vrátený opravený kód a znova spustená celá sada – **overené: test so zapojením ako v produkcii**, nielen že nový test prejde, ale že by bez opravy skutočne zlyhal.

Testy po oprave: `test_user_queryset_update.py` 12/12 passed (nový test pridaný), `test_user_queryset_update.py`+`test_account_deletion.py`+`test_force_disconnect_ws.py` 35 passed, `ruff`/`black` čisté, celá regresia `accounts/`+`swaply/`+migrácie **2865 passed, 20 skipped** (o 1 viac ako v časti 11 – presne ten nový test).

### 12.3 Stav

Oprava a nový regresný test pushnuté (`b2472b03`), CI zelené. CodeRabbitova paralelná kontrola (spustená pred týmto pushom, viazaná ešte na `ea828ab7`) priniesla ďalšie nálezy – pozri časť 13.

## 13. CodeRabbitova kontrola nad `ea828ab7` – zvyšné nálezy (22. 12. 2026)

CodeRabbit dokončil kontrolu nad `ea828ab7` (teda PRED opravou z časti 12) a nahlásil 4 veci. Jedna (rovnaký neserializovaný-filter bug ako Codexov nález z časti 12, "Major", inline aj architektonický) bola už vyriešená v `b2472b03` skôr, než review dorazilo – žiadna ďalšia akcia. Zvyšné tri:

### 13.1 `self._result_cache` po zápise cez `affected` (Minor, quick win)

Štandardné `QuerySet.update()` na konci čistí `self._result_cache`. Keďže oprava z časti 11/12 zapisuje cez samostatný queryset (`affected`/pôvodne `locked`), táto cache sa na pôvodnom `self` nečistila – ak by volajúci queryset vopred vyhodnotil (`list(qs)`) a potom naň zavolal `.update()`, `qs[0]` by po zápise vrátil zastaranú hodnotu. Oprava: `self._result_cache = None` na konci `update()`. **R103 – vlastná kontrola:** nový test (`test_update_clears_result_cache_on_self`) najprv spustený BEZ tejto opravy – zlyhal presne na `qs._result_cache` (vrátil starý objekt namiesto `None`); až potom vrátená oprava a overená celá sada (13/13 passed).

### 13.2 Nepresné znenie v zázname 349/454 – force_logout ako „zaručené“ a dĺžka WS okna (dokumentačné, bez zmeny kódu)

Dva samostatné CodeRabbit nálezy, oba len o presnosti ZÁZNAMU (nie kódu):
- Záznam 349 tvrdil, že `force_logout` sa „naplánuje“ bez výhrady – v skutočnosti ide o POKUS (`group_send`), ktorý pri chýbajúcom channel layeri alebo zlyhaní ticho nič neurobí a nezopakuje sa. Opravené znenie v `zaznamy_hotove_05.py` (text 349).
- Záznam 454 tvrdil, že reálne okno zneužitia je ohraničené životnosťou access tokenu (≤15 min) – **toto je chyba, ktorú som predtým povedal aj priamo majiteľovi**. Overené v `consumers.py`: `NotificationConsumer.connect()` kontroluje auth LEN raz, pri nadviazaní spojenia; po `accept()` sa už token ani `is_active` nekontroluje vôbec. 15-minútové okno platí pre HTTP (`authentication.py` kontroluje pri každom requeste), NIE pre WS – tam spojenie nadviazané proti zastaranej cache beží ďalej, kým sa nezatvorí z iného dôvodu (klient, výpadok, reštart, explicitný `force_logout`). Náročnosť VYVOLAŤ samotnú zhodu časovania sa nemení (CodeRabbit ju stále hodnotí „Difficult“), mení sa len dôsledok, keď sa to podarí.

  **Predložené majiteľovi** (oprava faktu, ktorý ovplyvňuje už prijaté rozhodnutie o 349/454): majiteľ zvolil opraviť len ZNENIE teraz (záznam 454 aj táto karta), ale explicitne nechať otvorenou otázkou AKO presne okno ohraničiť (nezmeniť nič / rýchla záplata / systematická oprava) až pri budúcom riešení 454 – nerozhoduje sa teraz. Opravené `what` aj `note` v `zaznamy_nove_02.py` (454) a text 349 v `zaznamy_hotove_05.py`.

### 13.3 Nový nález 455 – on_commit hooky sa nekolabujú pri deaktivácii+reaktivácii v jednej transakcii (Minor/reliability)

CodeRabbit (inferred, bez konkrétneho reprodukčného scenára): ak by budúci volajúci zavolal `.update(is_active=False)` a hneď `.update(is_active=True)` na toho istého používateľa v JEDNEJ transakcii, zaregistrujú sa DVE samostatné sady `on_commit` hookov – obe sa pri commite spustia, teda aj `force_logout` z prvého (deaktivačného) volania, hoci účet pri commite reálne skončil aktívny (Django on_commit hooky sa nedajú zrušiť/nahradiť po zaregistrovaní). Overené grepom: žiadny dnešný produkčný ani testovací volajúci toto nerobí – jediná produkčná cesta (`anonymize_user`) ide cez `save()`, nie `update()`. **Predložené majiteľovi:** zvolil zapísať ako nový nález bez opravy teraz (0 volajúcich dnes, oprava – kolabovanie na posledný naplánovaný stav per (transakcia, pk) – by bola netriviálna zmena v bezpečnostne citlivej časti bez dnešného prínosu). Zapísané cez `zapis.py novy` ako nález **455** (skupina P, dopad nízky, zložitosť M, rovnaký balík ako 454).

### 13.4 Nerelevantný nález – zamrznutý text vlny (stav.py)

CodeRabbit žiadal aktualizovať text vlny 3 v `stav.py` (stále odporúča rozhodnutie o 349, ktorý je už hotový). Toto je ZÁMERNÉ správanie vlastného nástroja, nie chyba: `zapis_operacie.py` explicitne dokumentuje, že text vlny `co` sa po uzavretí nálezu NEMENÍ („je to zamrznutý popis“ – `hotove()` to pri odstránení nálezu z vlny aj vypisuje). Nález odmietnutý bez zmeny kódu/dát – vysvetlené tu, nie samostatná otázka majiteľovi (nejde o rozhodnutie, len o overenie existujúceho zámeru nástroja).

### 13.5 Testy a kontrola

`test_user_queryset_update.py` 13/13 passed (2 nové testy pridané v tomto pod-kole). `ruff`/`black` čisté. Celá regresia `accounts/`+`swaply/`+migrácie: **2866 passed, 20 skipped** (o 2 viac ako v časti 11 – oba nové testy z časti 12 aj 13). `build.py --check` → „ZOZNAM.md zodpovedá dátam“ po zápise 455 aj oprave znenia 349/454.

### 13.6 Stav

Všetko pushnuté na `K94`. CI zelené (`78573780`, aj po malej doplňujúcej oprave karty `c7ac3340`), Codex dokončil kontrolu nad `78573780` bez nálezov. CodeRabbit narazil na limit bezplatných kontrol OSS repozitára pri prvom pokuse o novú kontrolu – majiteľ o pár minút zopakoval `@coderabbitai review`, tentoraz prebehla.

## 14. CodeRabbitova 3. kontrola nad `c7ac3340` (22. 12. 2026)

Táto kontrola priniesla 4 veci – 2 nové nálezy vyžadujúce rozhodnutie majiteľa (R93), 1 skutočnú chybu v kóde (vlastná regresia z časti 13) a 1 nitpick v teste.

### 14.1 Nový Major nález – medzera v jednorazovom WS odpojení (nález 456)

CodeRabbit: jednorazové `group_send` pri deaktivácii nepokrýva zariadenie, ktorého handshake `JwtAuthMiddleware` už schválil, ale ktoré ešte nestihlo `group_add` do WS skupiny. Osobne overené čítaním `swaply/ws_auth.py` (`database_sync_to_async(get_user)` – reálne prepnutie kontextu) a `accounts/consumers.py` (`connect()`: najprv číta `scope['user']`, AŽ POTOM `group_add()` + `accept()`, žiadna periodická revalidácia potom). Ak `force_disconnect_user()` (iná, súbežná deaktivácia) pošle svoj jednorazový broadcast presne v tomto okne, pripájané zariadenie ho nezachytí (ešte nie je členom skupiny), no pripojenie aj tak dokončí a zostane živé bez časového obmedzenia – rovnako ako pri 454/455. Nezávisí od zastaranej cache (454) ani od zlyhania odoslania (349); je to tretí, samostatný mechanizmus.

**Predložené majiteľovi** (Major, zásah do už schválenej architektúry 349) s možnosťami A) zdokumentovať a riešiť spolu s 454/455 neskôr (odporúčané – rovnaký typ kompromisu ako pri 454, Difficult vyvolať), B) rýchla záplata – priamy DB SELECT `is_active` tesne pred `group_add`/`accept()`, C) ponechať bez odporúčania. **Majiteľ zvolil A.** Zapísaný ako nález **456** (skupina P, dopad stredný, zložitosť M, rovnaký balík ako 454/455) – bez opravy teraz.

### 14.2 Nový Trivial nález – blacklist tokenov sa pri reaktivácii v tej istej transakcii neobnoví (doplnok k 455)

Rovnaký koreň ako 455 (deaktivácia+reaktivácia toho istého pk v jednej transakcii), iný dôsledok: `blacklist_user_tokens` sa volá OKAMŽITE (nie cez `on_commit`), takže prvé volanie zablacklistuje tokeny ihneď a druhé (reaktivačné) ich neobnoví – commit zachová zablokovanie pre účet, ktorý skončil aktívny. 0 dnešných volajúcich (rovnako ako 455). Keďže ide o ten istý už rozhodnutý nález (majiteľ: zapísať bez opravy), doplnené priamo do `what`/`note` nálezu 455 – bez novej otázky majiteľovi (R93 Samostatnosť: nemení schválené správanie, len dopĺňa opis).

### 14.3 Skutočná chyba – strata aliasov zo `self` pri `update()` (Minor, vlastná regresia z časti 13)

`affected` sa v časti 13 stavia nanovo cez `self.model._default_manager...` – to správne zbavuje čítanie pôvodného (potenciálne zastaraného) filtra zo `self`, ale ako vedľajší účinok stratí aj `self.alias(...)` definície. Výraz v kwargs odkazujúci sa na alias (napr. `update(is_active=F("nejaky_alias"))`) by zlyhal na `FieldError`, keďže `affected` o aliase nevie.

**R103 – vlastná kontrola:** najprv reprodukované priamo (dočasný pytest test s `.alias(target_active=Value(False))` + `update(is_active=F("target_active"))`) – skutočne zlyhalo presne na `FieldError: Cannot resolve keyword 'target_active'`. Oprava: `affected = affected.alias(**self.query.annotations)` pred samotným `update()`. Dočasný repro vymazaný, nahradený riadnym testom (`test_update_with_alias_on_self_resolves_in_kwargs`) v `test_user_queryset_update.py` – znova overené, že na kóde BEZ opravy zlyhá presne tou istou chybou, s opravou prejde. Dopad bol aj podľa CodeRabbitu obmedzený (výnimka pred zápisom, `transaction.atomic` by všetko vrátil, 0 produkčných volajúcich s `.alias()` dnes) – šlo o bežné technické rozhodnutie (R93 Samostatnosť), opravené bez otázky majiteľovi.

### 14.4 Nitpick – test neoveroval, že účinky nebežia pred commitom

`test_deactivation_registers_oncommit_cache_invalidation_and_disconnect` tvrdil v docstringu, že cache invalidácia a odpojenie bežia až po commite, ale asercie `assert_called_once_with` boli až PO skončení bloku `django_capture_on_commit_callbacks(execute=True)` – vnútri bloku sa nekontrolovalo nič. Doplnené `assert_not_called()` pre oba mocky hneď po `.update()`, ešte vnútri bloku. Dopad bol podľa CodeRabbitu obmedzený (rollback test by rovnaký regres aj tak zachytil) – opravené ako bežné zlepšenie testu.

### 14.5 Doplnená oprava znenia – nález 454 mal rovnaký problém ako 349

Časť 13.2 opravila znenie "force_logout sa odošle VŽDY" len v zázname **349**; CodeRabbit upozornil, že úplne rovnaká formulácia zostala aj vo VLASTNOM texte nálezu **454** (`zaznamy_nove_02.py`, pole `what`). Opravené na rovnaké "POKUS o odoslanie, nie zaručené" znenie.

### 14.6 Testy a kontrola

`test_user_queryset_update.py` 14/14 passed – **len 1 nový test** v tomto kole (`test_update_with_alias_on_self_resolves_in_kwargs`, časť 14.3); nitpick z časti 14.4 len doplnil asercie do existujúceho testu, nejde o nový test (CodeRabbit upozornil na nepresný počet v tomto riadku, opravené). `ruff`/`black` čisté. Celá regresia **`accounts/`+`swaply/` (bez `tests/test_migrations_up_to_date.py`)**: **2865 passed, 20 skipped, 0 zlyhaní**. `build.py --check` → „ZOZNAM.md zodpovedá dátam“ po všetkých úpravách (455 doplnok, 456 nový, 454 znenie). (Pôvodné znenie tu nesprávne porovnávalo tento rozsah s iným rozsahom z časti 13 – `accounts/`+`swaply/`+migrácie – ako keby šlo o rovnaké číslo; oprava a presné zosúladenie oboch rozsahov je v časti 16.3.)

### 14.7 Stav

Pushnuté na `K94` (commit `473470da`), CI zelené, `mergeable_state: clean`. Nasledovala 4. kontrola CodeRabbitu nad týmto stavom – pozri časť 15.

## 15. CodeRabbitova 4. kontrola nad `473470da` (22. 12. 2026)

Majiteľ spustil `@coderabbitai review` aj `@codex review` nad stavom z časti 14. Codex: bez nálezov. CodeRabbit: 2 nové Minor nálezy, obidva priamo na opravu aliasov z časti 14.3 (riadok 75) – oba vlastná regresia tohto PR, nie nález v existujúcom (mergnutom) kóde, preto bez čísla v `zaznamy_nove_02.py` (rovnaký prístup ako pri 14.3).

### 15.1 Alias pomenovaný ako reálne pole po `values()` zlyhá na ValueError

`User.objects.values("pk").annotate(is_active=Value(True)).update(is_active=False)` – anotácia `is_active` je na querysete zúženom cez `values()` platná (Django kontroluje kolíziu s poľami modelu len cez `self._fields`, ktoré `values()` obmedzí). Bezpodmienečný prenos `affected.alias(**self.query.annotations)` z časti 14.3 ale na `affected` (bez `values()`) skúša alias s rovnakým menom ako reálne pole – Django vyhodí `ValueError: The annotation 'is_active' conflicts with a field on the model.`, hoci `kwargs` túto anotáciu vôbec nepoužíva.

**R103 – vlastná kontrola:** reprodukované priamo (dočasný pytest test) – zlyhalo presne touto chybou, zhodne s CodeRabbitovým (nimi samými nespusteným) tvrdením. Oprava: pred `.alias()` sa vypočíta množina mien reálnych polí modelu (`field.name`/`field.attname` cez `model._meta.get_fields()`, rovnako ako to robí Django vo vnútri `_annotate()`) a anotácie s takým menom sa z prenosu vynechajú – rovnako, ako keby ich `self` nemal (čítanie `affected.values_list("pk", "is_active")` nižšie sa tak vždy viaže na reálne pole, nie je čím ho zatieniť). Dočasný repro nahradený trvalým testom `test_update_with_values_annotation_named_like_field_does_not_raise` – znova overené, že na kóde bez tejto opravy zlyhá tou istou chybou, s opravou prejde.

### 15.2 Sliced queryset s `is_active` sa potichu aktualizuje namiesto `TypeError`

`User.objects.all()[:1].update(is_active=False)` – bežný `QuerySet.update()` na začiatku kontroluje `self.query.is_sliced` a vyhodí `TypeError("Cannot update a query once a slice has been taken.")`. Vetva `is_active` ale `super().update()`/`QuerySet.update()` na `self` nikdy nevolá (len `self.select_for_update().values_list("pk", ...)`, čo na SQLite pri sliced querysete nespadne – `select_for_update()` je tam no-op), takže sa táto kontrola nikdy nespustí a jeden riadok (bez explicitného poradia, teda DB-závislý) sa potichu zapíše.

**R103 – vlastná kontrola:** reprodukované priamo – `pytest.raises(TypeError)` skutočne `DID NOT RAISE`, zhodne s nálezom. Oprava: guard `if self.query.is_sliced: raise TypeError(...)` (presne Djangovo vlastné znenie) hneď na začiatku `is_active` vetvy, pred `transaction.atomic()`. Trvalý test `test_update_on_sliced_queryset_raises_typeerror` – zlyhá rovnako bez opravy, prejde s ňou.

### 15.3 Oprava počtu testov v tejto karte (časť 14.6)

CodeRabbit upozornil, že časť 14.6 tvrdila "15/15 passed, 2 nové testy", hoci v tom kole pribudol len 1 nový test (`test_update_with_alias_on_self_resolves_in_kwargs`); nitpick z 14.4 len doplnil asercie do existujúceho testu. Opravené v časti 14.6 vyššie (14/14, 1 nový test, jasne odlíšené od nitpicku).

### 15.4 Testy a kontrola

`test_user_queryset_update.py` 16/16 passed (2 nové testy z tohto kola: 15.1 a 15.2). `ruff`/`black` čisté (black doplnil zátvorky okolo ternárneho výrazu, kozmeticky). Celá regresia **`accounts/`+`swaply/` (bez `tests/test_migrations_up_to_date.py`)**: **2867 passed, 20 skipped, 0 zlyhaní** (o 2 viac ako v časti 14.6 v tom istom rozsahu – presne oba nové testy). `build.py --check` → „ZOZNAM.md zodpovedá dátam“ (žiadny nový nález so zoznamovým číslom – obe sú vlastná regresia tohto PR, opravená pred zlúčením, rovnako ako 14.3).

### 15.5 Stav

Pushnuté na `K94` (commit `b326057e`), CI zelené, `mergeable_state: clean`. Nasledovala 5. kontrola CodeRabbitu nad týmto stavom – pozri časť 16.

## 16. CodeRabbitova 5. kontrola nad `b326057e` (22. 12. 2026)

Majiteľ zopakoval `@coderabbitai review` (prvý pokus narazil na rate limit, druhý prebehol) aj `@codex review` nad stavom z časti 15. Codex: bez nálezov. CodeRabbit: 1 nový Minor architektonický nález (mimo zmien tohto PR), 1 nový Minor inline nález (ďalší hraničný prípad na rovnakom riadku 75 ako 15.1/15.2) a 1 presná pripomienka k vlastnému zápisu výsledkov testov v časti 14.6.

### 16.1 Architektonický nález – druhá (po-commitová) invalidácia cache sa môže stratiť pri páde procesu

CodeRabbit: v `anonymize_user` (`account_deletion.py`) spustí jediné `.save()` na `User` (`_scrub_user_pii`) `post_save` signál (`invalidate_auth_cache_after_user_save`, `accounts/signals.py`) PRED commitom; K94 pridáva DRUHÚ invalidáciu AŽ PO commite (`schedule_deactivation_side_effects` → `on_commit`). Ak HTTP proces skončí presne medzi commitom a spustením tohto callbacku, druhá invalidácia sa stratí (Django `on_commit` callbacky sú len pamäťový stav procesu, reštart ich nezopakuje) a zostáva len prvá, ktorá sama osebe TOCTOU rieši (rovnaká medzera, aká je už zdokumentovaná pri náleze 454).

**Vyhodnotenie:** nejde o nový, nezávislý mechanizmus – len presnejší popis toho, prečo mitigácia z K94 nález 454 úplne neuzatvára (454 ho už opisuje ako „Difficult“ vyvolať). Doplnené priamo do `note` poľa nálezu 454 v `zaznamy_nove_02.py` (bez zmeny kódu, bez novej otázky majiteľovi – R93 Samostatnosť: rovnaká už rozhodnutá kategória, iná ilustrácia na inom kóde).

### 16.2 Ďalší hraničný prípad na riadku 75 – F() odkazujúci na vynechaný alias

CodeRabbit: `values("pk").annotate(is_active=Value(True)).update(is_active=F("is_active"))` nad neaktívnym účtom vráti `rows=1`, ale účet zostane neaktívny – oprava z časti 15.1 (vynechanie anotácií kolidujúcich s reálnym poľom z prenosu) spôsobí, že `F("is_active")` v `kwargs` sa po vynechaní vyrieši proti REÁLNEMU poľu (nezmenená hodnota) namiesto proti pôvodnej anotácii `Value(True)` – zápis "uspeje" (žiadna výnimka), ale ticho bez zamýšľanej zmeny.

**Vyhodnotenie:** potvrdené mechanicky (rovnaká logika ako 15.1, len s F() navyše) – nejde o chybu v tom, čo bolo doteraz opravené (15.1/15.2 zostávajú správne pre všetky doteraz testované vstupy), len o ĎALŠÍ, ešte užší hraničný prípad nad tým istým riadkom (3. kolo za sebou). Systematická oprava (preniesť aj kolidujúci alias pod náhradným menom + prepísať zodpovedajúce `F()` v `kwargs`, alebo obísť Djangovu kontrolu priamo cez `query.add_annotation()`) by vyžadovala buď prepis výrazového stromu `kwargs`, alebo spoliehanie sa na interné (nie verejné) Django API – neprimeraný náklad/riziko pre vstup, ktorý dnes v kóde nikto nevolá (rovnaký dôvod, aký CodeRabbit sám uvádza pri 15.1: „0 produkčných volajúcich“). Zdokumentované priamo v kóde ako známa zvyšková medzera (komentár v `user.py` pred `if self.query.annotations:`) – agentovo rozhodnutie (R93 Samostatnosť: bežné technické rozhodnutie, nemení schválené správanie, keďže vstup dnes neexistuje), bez ďalšej opravy a bez zápisu ako nálezu (je to vlastná, nemergnutá regresia tohto PR, nie nález v existujúcom kóde).

### 16.3 Vlastná chyba vo vlastnom zápise – nesprávne porovnanie dvoch rôznych rozsahov testov

CodeRabbit presne upozornil, že časť 14.6 (môj predošlý zápis) porovnávala **dva rôzne rozsahy** pytest behu, akoby išlo o rovnaké číslo: časť 13 uvádzala 2866 passed pre `accounts/`+`swaply/`+`tests/test_migrations_up_to_date.py` (3 cesty), kým môj riadok uvádzal 2865 passed len pre `accounts/`+`swaply/` (2 cesty, bez migrácií) a tvrdil „rovnaký počet ako v časti 13“ – čo nesedí ani číselne (2865 ≠ 2866), ani rozsahovo.

**Overenie:** `tests/test_migrations_up_to_date.py` má presne 2 testy (`test_project_apps_are_detected`, `test_models_and_migrations_are_in_sync`). Spustenie presne rovnakého (3-cestného) rozsahu ako v časti 13, nad aktuálnym stavom (po 16 testoch v `test_user_queryset_update.py`): `accounts/`+`swaply/`+`tests/test_migrations_up_to_date.py` → **2869 passed, 20 skipped, 0 zlyhaní** = 2867 (časť 15.4, `accounts/`+`swaply/` samotné) + 2 (migrácie) – presne sedí, žiadna nezrovnalosť v samotných číslach, len v tom, ako boli doteraz oproti sebe porovnávané (časti 14.6 a 15.4 vyššie opravené, aby vždy uvádzali presný rozsah a neporovnávali ho s iným rozsahom ako rovnaké číslo).

### 16.4 Testy a kontrola

Bez zmeny v `test_user_queryset_update.py` v tomto kole (16/16 passed, nezmenené od časti 15.4) – 16.1 a 16.2 sú len zápis/komentár, bez nového testu (16.2 je zdokumentovaná medzera, nie oprava, preto bez regresného testu). `ruff`/`black` čisté. Celá regresia `accounts/`+`swaply/`+`tests/test_migrations_up_to_date.py`: **2869 passed, 20 skipped, 0 zlyhaní** (pozri 16.3). `build.py --check` → „ZOZNAM.md zodpovedá dátam“ po doplnení 454.

### 16.5 Stav

Pushnuté na `K94`. Čaká sa na CI a prípadnú ďalšiu kontrolu CodeRabbitu/Codexu.
