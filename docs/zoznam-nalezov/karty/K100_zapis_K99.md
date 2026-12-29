# K100 – uzavretie K99, návrh a implementácia (454, 496)

Vetva `K100` z `main` `4d8f1295`, PR [#384](https://github.com/toon2301/svap/pull/384). **Schválený rozsah (496 a 454
variantom A, rozhodnutie R164) je implementovaný; aktuálny stav opisuje časť 8.**

Časti 1 až 7 sú historický návrh z 28. 12. 2026 spred implementácie; merania, stavy a otázky v nich zachytávajú vtedajší stav.

## 1. Uzavretie K99

- PR [#383](https://github.com/toon2301/svap/pull/383) je zlúčený 28. 12. 2026 o 07:54 UTC (`4d8f1295`) a podľa správy
  majiteľa nasadený na Railway.
- Ručný test kroku 46 prešiel 3/3 (č. 492 a 458; č. 456 a 493 ručný test nepotrebovali). Bez nových nálezov.
- CodeRabbit na PR #383 (jedno kolo): docstringy sú opravené (`4a5a5f51`). Architektonická pripomienka (udalosť tesne počas
  zmeny hesla, karta K99, časť 12.1) ostala bez rozhodnutia a PR sa zlúčil bez zmeny; pozri otázku 3.
- CI na `main` (`4d8f1295`): `checks` aj `backend-postgres` prešli, týždenný audit závislostí nie (nový nález 496).

## 2. Stav zoznamu (28. 12. 2026, po zápisoch)

496 nálezov: HNEĎ 0, PRED 34, PO 149, hotové 278 (z toho 3 čakajú na ručný test: č. 424, 425, 427; ďalej čaká test č. 319).
Fronta má 5 položiek a všetky čakajú na majiteľa (č. 358, 379, 176, 262, 391).

## 3. Nález 454 a súvisiace bezpečnostné nálezy

### Príčina

HTTP overenie (`SwaplyJWTAuthentication.get_user`, `accounts/authentication.py`) pri zásahu do auth cache nečíta databázu
a verí uloženému `is_active`. Heslo nekontroluje vôbec, hoci prístupový token od K99 nesie jeho odtlačok. WebSocket to isté
po K99 overuje priamo v databáze. Sú teda dve pravidlá pre to isté prihlásenie a HTTP je to slabšie.

### Dopad (vždy najviac 15 minút, kým platí prístupový token)

- **Po obnove hesla (vždy, bez súbehu):** starý prístupový token, napríklad na cudzom zariadení, cez HTTP ďalej číta aj
  zapisuje (odošle správu, zmení profil).
- **Po deaktivácii účtu (len pri nešťastnom súbehu):** súbežná požiadavka zapíše do cache starý stav „aktívny“ a účet cez HTTP
  ďalej číta aj zapisuje.

Prvý prípad som reprodukoval testom cez skutočné pohľady (SQLite): po obnove hesla dostal starý token `GET /me` 200,
zmena profilu sa uložila a obnova prihlásenia vrátila 401. Pri deaktivácii je prijatie zo zastaranej cache reprodukované v
karte K99; samotný súbeh nie, ten je z čítania kódu.

### Súvisiace nálezy

| Nález | Čo | Rovnaká príčina | V K100 |
| --- | --- | --- | --- |
| 454 (PRED) | zastaraný stav účtu a heslo cez HTTP | áno | áno |
| 494 (PO) | tokeny po opätovnej aktivácii platia, Google vydá tokeny deaktivovanému | nie (relácie sa pri deaktivácii neukončia) | nie |
| 495 (PO) | WebSocket po odhlásení ostáva | nie (prístupový token nenesie identitu relácie) | nie |
| 488, 460 (PO) | relácia pri overení e-mailu, čistenie tabuliek tokenov | nie | nie |

### Možnosti

| | Čo sa zmení | Čo zatvorí | Cena |
| --- | --- | --- | --- |
| **A (odporúčam)** | `get_user` číta účet z databázy pri každej požiadavke a overí `is_active` aj odtlačok hesla (jedno pravidlo s WebSocketom); auth cache účtu a „lenivý“ používateľ sa zmažú | súbeh po deaktivácii (čítanie aj zápisy) aj starý token po obnove hesla | na väčšine koncových bodov 1 dopyt navyše; prepis testov viazaných na cache |
| **B** | cache ostáva; navyše databázová kontrola len pri zapisujúcich metódach | zápisy po deaktivácii aj po obnove hesla | čítanie ostáva možné do 15 minút (aj GET, ktorý zapisuje návštevu profilu); dve pravidlá ostávajú |
| **C** | verzia alebo náhrobný záznam v cache | len súbeh po deaktivácii | heslo sa nerieši; najviac nového kódu |

**Zmiernenie bez kódu:** premenná `AUTH_USER_REDIS_CACHE_TTL_SECONDS=0` na Railway vypne auth cache hneď, a tým aj súbeh po
deaktivácii (overené čítaním kódu a testami: cache sa vtedy nečíta ani nezapisuje). Heslo nerieši. Hodí sa len ako dočasné
opatrenie, lebo nastavenie nie je v repozitári.

### Meranie ceny variantu A

Počet dopytov pri prihlásení cez cookie (SQLite, jednorazové meranie; čas sa nemeral). „Po zmene“ je nasimulované vypnutou
cache (`AUTH_USER_REDIS_CACHE_TTL_SECONDS=0`), teda s načítaním účtu pri každej požiadavke:

| Koncový bod | Dnes | Po zmene |
| --- | --- | --- |
| `dashboard/home`, `feed/posts` | 11, 2 | 11, 2 |
| `auth/me` | 1 | 2 |
| `dashboard/profile` | 2 | 3 (po odstránení `refresh_from_db()` späť 2, z čítania kódu) |
| obľúbené, zoznam notifikácií, obe cesty správ | 1 | 2 |
| počet neprečítaných notifikácií, zoznam kariet, žiadosti | 0 | 1 |

Dopyt navyše je vyhľadanie jedného riadka podľa primárneho kľúča namiesto čítania z Redisu.

### Rozsah variantu A (dva commity: najprv oprava, potom zmazanie nepoužívaného)

- `accounts/authentication.py`: `get_user` číta účet cez `User.objects.get` a overí `is_active` aj odtlačok hesla jedným
  pravidlom s `swaply/ws_auth.py`. Starému obnovovaciemu tokenu sa odtlačok doplní už vo `verify()`, aby ho mal aj prvý vydaný
  prístupový token; `_fingerprint_for_old_token` a jeho vetva v `outstand()` sa zmažú. Očakávané odmietnutie nezapíše ERROR
  (dnes každé vytvorí udalosť v Sentry), odpoveď sa nemení.
- `accounts/authentication_helpers.py`: zmazať auth cache účtu a lenivého používateľa (približne polovica súboru); odpojenie
  WebSocketu pri deaktivácii ostáva.
- `accounts/viewer_location_cache.py`: po zmene nemá komu slúžiť (číta sa len pre lenivého používateľa), zmazať.
- `views/auth.py`, `token_refresh_cookie.py`, `google_oauth_simple.py`, `auth_registration_views.py`, `onboarding.py`,
  `profile.py`, `signals.py`: odstrániť zahrievanie a invalidáciu; `dashboard_views/profile.py`: `refresh_from_db()` je
  zbytočné (overiť pri implementácii s testami, ktoré používajú `force_authenticate`).
- Komentáre v `password_reset.py`, `authentication_helpers.py`, `views/push.py` a premenné v `env_example.txt`.
- Bez migrácie, bez zmeny frontendu a vzhľadu. Náročnosť: **M** (kód malý, väčšina práce sú testy).

### Čo sa po zmene bude správať inak

- Po obnove hesla sa iné zariadenia odhlásia hneď, nie až po 15 minútach (zámer).
- Registrácia push so starou reláciou po obnove hesla dostane 401 už pri overení (dnes 403). Nový prístupový a starý
  obnovovací token dostane naďalej 403.
- `/me` zmazaného účtu už nevymaže cookies (dnes to robí pri zahriatej cache). Ostanú neplatné do vypršania; klient po
  neúspešnej obnove reláciu zahodí (čítanie `api.ts` a `AuthContext.tsx`). Vlastné zmazanie účtu cookies maže samo.
  Navrhujem prijať.

### Riziká

- Chyba v overení by postihla všetkých prihlásených (401). Zníženie: celé sady na SQLite aj PostgreSQL, skúšobné pokazenia,
  prehliadač so skutočným backendom, ručný test a možnosť návratu nasadenia (bez migrácie).
- Mierne vyššia záťaž databázy pri častých dopytoch (počty neprečítaných).
- Po nasadení môže starý prístupový token bez odtlačku (prvá obnova relácie spred K97) dostať jedno 401; klient sa obnoví sám.
- Hranica opravy: požiadavka, ktorá prešla overením pred deaktiváciou alebo zmenou hesla (napríklad dlhé nahrávanie),
  sa dokončí.

### Plán testov

1. Regresie: deaktivácia (cez `save()` aj `update()`) → 401 na čítanie aj zápis a dáta nezmenené; po obnove hesla starý token
   401 a nový funguje; prístupový token bez odtlačku 401; starý obnovovací token → jedna obnova → `/me` 200; chyba databázy → 503.
2. Negatívne testy s platným odtlačkom, aby neprešli z nesprávneho dôvodu. Testy samotnej cache prepísať na správanie
   (s vypnutou cache ich dnes v ôsmich prihlasovacích súboroch padá 15 zo 128), upraviť testy, ktoré po obnove hesla čakajú 403.
3. Celý backend na SQLite a PostgreSQL 16, skúšobné pokazenia oboch kontrol.
4. Prehliadač (Chromium, skutočná aplikácia): prihlásenie v dvoch oknách, obnova hesla v jednom → druhé sa odhlási.
5. Ručne (majiteľ): prihlásenie, obnova hesla na počítači → iPhone sa odhlási; deaktivácia testovacieho účtu v administrácii.

### Nezávislá kontrola (R136)

Jedno kolo, 28. 12. 2026: čistý agent bez histórie rozhovoru. Verdikt: **variant A s úpravami**; B neodporúča (čítanie
ostáva otvorené a kód sa skomplikuje), C nerieši heslo, jednoduchšie rovnako bezpečné riešenie nenašiel. Vstavanú kontrolu
SimpleJWT (`CHECK_REVOKE_TOKEN`) použiť netreba: má iný odtlačok, takže by odhlásila všetkých.

Pripomienky som overil proti kódu a zapracoval vyššie:

| Pripomienka | Ako overené | Výsledok |
| --- | --- | --- |
| dopyt navyše dostanú aj `/me` a `dashboard/profile` | nové meranie | platí; moje prvé meranie bolo nesprávne |
| po A stratí zmysel aj cache polohy | čítanie kódu | platí, v rozsahu |
| zmena správania (push 401, cookies zmazaného účtu, testy) | čítanie kódu a testov | platí, v časti „Čo sa bude správať inak“ |
| očakávané odmietnutie vytvára udalosti v Sentry | čítanie kódu | platí, tichá vetva v rozsahu |
| `_fingerprint_for_old_token` bude zbytočný, `User.objects.get` ponechať | čítanie kódu a testov | platí, v rozsahu |


## 4. Nález 496: týždenný audit závislostí padá

- **Príčina:** nové bezpečnostné záznamy pre Django 5.2.18 (11 CVE), axios 1.20.0 (1 vysoký, 1 stredný) a Pillow 13.0.0 (1).
  Zoznam ich dosiaľ neevidoval.
- **Dopad:** zneužiteľnosť v aplikácii sa nepreukázala (čítanie kódu: GeoDjango, `truncatechars_html`, cache middleware ani
  `ImageMath` sa nepoužívajú, SQL záznam vyžaduje alias alebo kľúč od používateľa). Červená kontrola ale od 14. 12. skrýva
  ďalšie nové záznamy a do ostrej prevádzky nemajú ísť balíky so známou opravou.
- **Rozsah:** Django 5.2.20 (`requirements.txt`, `constraints.txt`), axios 1.22.0 (`package.json`, `package-lock.json`;
  1.23.0 nie, vyšla 22. 12.), pre Pillow výnimka v `.github/dependency-audit-exceptions.json` s dôvodom a podmienkou
  odstránenia (opravená verzia zatiaľ neexistuje).
- **Riziká:** bezpečnostné vydania Django v rovnakej vetve sú nízkorizikové; axios obsluhuje obnovu prihlásenia, preto musia
  prejsť testy `api.ts`.
- **Testy:** celý backend (aj PostgreSQL), Jest, TypeScript, ESLint, build, skript auditu a jeho beh v CI.
- **Náročnosť:** S.

## 5. Nález 489: push upozornenia vždy po slovensky

- **Príčina:** server posiela pevný slovenský text (`accounts/services/webpush_delivery.py`), `public/sw.js` má rovnako pevné
  náhradné texty a tlačidlá; jazyk aplikácie je v `localStorage`, kam service worker nevidí.
- **Dopad:** používateľ v inom z 5 jazykov dostane slovenské upozornenie bez diakritiky. Bezpečnosti ani dát sa netýka.
- **Návrh (variant A z textu nálezu):** aplikácia uloží jazyk na miesto, ktoré service worker vie čítať (samostatná cache, ktorú
  aktivácia `sw.js` nezmaže), a `sw.js` zloží nadpis, text a tlačidlá z vlastnej tabuľky šiestich jazykov; server sa nemení,
  bez migrácie. Variant B (jazyk pri odbere na serveri) potrebuje migráciu a zasahuje do väzby odberu na reláciu z K98.
- **Riziká:** overiteľné až na skutočnom iPhone v nainštalovanej PWA; texty v šiestich jazykoch treba pred implementáciou
  schváliť.
- **Testy:** Jest nad `sw.js` (`ServiceWorkerPush.test.ts`), ručný test na iPhone.
- **Náročnosť:** S až M.
- **Vhodnosť pre K100:** odporúčam **K101**. Má inú príčinu aj inú vrstvu ako 454, potrebuje vlastný test na iPhone a zmena
  overovania prihlásenia sa ľahšie kontroluje a prípadne vracia samostatne.

## 6. Navrhovaný rozsah K100

1. **496** (samostatný commit, ide prvý, aby CI auditu bolo znova zelené).
2. **454** podľa zvoleného variantu (samostatné commity, ručný test).

Ostatné položky PRED do K100 nedávam: čakajú na rozhodnutie majiteľa (napríklad č. 74, 81, 185, 186, 347), potrebujú iPhone
(č. 92, 207, 283 až 289, 294, RET-01 až 03), logy Railway (č. 180, 245), patria Codexu (E2E: č. 189, 209, 223, 225, 295,
TEST-03 a ďalšie) alebo sú to úlohy majiteľa bez kódu (č. 266, 358, 379, ručné testy 319, 424, 425, 427).

## 7. Otázky pre majiteľa

Zodpovedané rozhodnutím R164: 1 – variant A; 2 – 496 a 454, 489 ide do K101; 3 – bez zmeny (A).

1. **454:** variant A (odporúčam), B, alebo zatiaľ len premenná `AUTH_USER_REDIS_CACHE_TTL_SECONDS=0` na Railway?
2. **Rozsah K100:** 496 a 454 (odporúčam), alebo k nim aj 489?
3. **K99, časť 12.1** (udalosť tesne počas zmeny hesla, okno do 2,9 ms): ponechať bez zmeny (A, odporúčam), zámok riadku pri
   každom doručení (B), alebo tesnejšia kontrola (C)?

**Dopad na E2E:** žiadny (návrh nemení obrazovky ani texty).

## 8. Implementácia K100 (28. 12. 2026)

Majiteľ schválil 496 a 454 variantom A, presun 489 na K101 a ponechanie okna z K99 bez zmeny (R164).

### Zmeny

- **496:** Django 5.2.20, axios 1.22.0, výnimka pre Pillow. Opravená verzia 13.1.0 z oznámenia GHSA-rr9w-vmjp-9cg9 nebola
  28. 12. na PyPI (`/pypi/Pillow/13.1.0/json` vracia 404, najnovšia 13.0.0), preto výnimka platí len pre tento záznam, s
  opätovným preverením najneskôr 11. 1. 2027 a podmienkou odstránenia „13.1.0 vyjde na PyPI: povýšiť a výnimku zmazať“.
- **454, oprava:** `get_user` číta účet z databázy a uplatní rovnaké pravidlo ako WebSocket (`account_accepts_claim`:
  aktívny účet a rovnaký odtlačok hesla). Výpadok databázy končí 503 (nie odhlásením), očakávané odmietnutie sa neloguje ako
  chyba. Starému obnovovaciemu tokenu sa odtlačok doplní už pri overení, takže nasadenie nikoho neodhlási.
- **454, upratanie:** zmazaná auth cache, lenivý používateľ, zahrievanie po prihlásení a cache polohy (−956 riadkov).
  Odpojenie WebSocketu po deaktivácii a zmazaní účtu ostáva (`schedule_ws_disconnect`).

### Čo sa po nasadení správa inak

- Po deaktivácii alebo zmene hesla sa ďalšia požiadavka odmietne (401) a klient sa po neúspešnej obnove odhlási: v Chromiu
  sa prihlasovací formulár objaví do 2,4 s od kliknutia (adresa `/`, nie `/login`). Platí to aj na verejnom vyhľadávaní.
- Deaktivácia jedným uložením v administrácii reláciu neukončí, len ju blokuje: po opätovnom zapnutí účtu znova platí
  (nález 494, K100 ho nerieši).
- Overenie e-mailu a opätovné odoslanie overenia berú neplatnú cookie ako neprihlásený stav (voliteľné overenie). Bez toho by
  starý token po obnove hesla zablokoval verejný odkaz z e-mailu chybou 401. Pôvodný návrh to neobsahoval (rozhodol som sám,
  správanie verejných ciest sa nemení).
- Registrácia push so starou reláciou počas obnovy hesla dostane 401 už pri overení (predtým 403 pri zámku); upravený
  súbehový test na PostgreSQL. Zámok pri obnove počas rozbehnutej registrácie overuje
  `test_obnova_hesla_pocas_registracie_odber_nezanecha`.
- Premenné `AUTH_USER_REDIS_*`, `AUTH_USER_CACHE_*` a `SEARCH_VIEWER_LOCATION_CACHE_TTL_SECONDS` už nič nerobia (na Railway
  sa môžu zmazať).

### Zmazané a prepísané testy

Testovacích funkcií v backende je 2985 (na `main` 2993): 30 názvov zmizlo a 22 pribudlo, premenovania sú v oboch počtoch.
Zmazané overovali auth cache, lenivého používateľa, cache polohy, zahrievanie a `_env_float`, alebo sú nahradené verziou pre
správanie bez cache (napríklad `test_relacia_spred_nasadenia_…` očakáva pripojenie už po prvej obnove). Hlavný nový súbor je
`accounts/test/test_auth_database_check.py` (7 testov, 11 behov). Celá sada backendu má 3608 behov vrátane preskočených
(na `main` 3609).

### Čas odozvy na PostgreSQL pred opravou a po nej

Dva skutočné servery naraz (pred: po 496 bez 454, po: s 454), produkčné nastavenia, PostgreSQL 16 a Redis lokálne, účet so
60 upozorneniami, 15 konverzáciami po 40 správ, 30 príspevkami, 30 žiadosťami a 12 obľúbenými. Požiadavky sa striedali
v náhodnom poradí, jedno udržiavané spojenie, medián v ms. gunicorn = `APP_SERVER_MODE=http` (400 dvojíc; s 1 ms
oneskorenia DB aj Redisu 250), daphne = predvolený `all` (300 dvojíc).

| Požiadavka | gunicorn | gunicorn + 1 ms | daphne |
| --- | --- | --- | --- |
| `auth/me` | 10,2 → 10,5 | 14,2 → 14,9 | 22,8 → 23,0 |
| počet neprečítaných upozornení | 2,5 → 3,7 | 5,5 → 8,3 | 6,5 → 16,0 |
| súhrn neprečítaných správ | 5,7 → 6,4 | 9,8 → 10,6 | 18,6 → 20,3 |
| zoznam konverzácií | 34,3 → 35,5 | 36,1 → 37,0 | 44,8 → 45,6 |
| správy konverzácie (dopyt každých 10 s) | 40,8 → 41,7 | 94,3 → 95,4 | 53,2 → 53,7 |
| prítomnosť (každých 25 s) | 4,1 → 4,8 | 9,2 → 10,0 | 18,1 → 20,0 |
| domov Nástenky | 17,1 → 16,7 | 35,0 → 33,1 | 34,0 → 33,4 |
| nástenka príspevkov | 24,7 → 23,7 | 76,5 → 75,0 | 39,2 → 38,4 |
| zoznam upozornení | 9,0 → 9,6 | 55,9 → 55,9 | 24,2 → 24,6 |
| obľúbené | 5,5 → 6,1 | 9,5 → 10,1 | 17,8 → 18,5 |
| moje karty | 2,5 → 3,6 | 5,1 → 7,5 | 7,0 → 16,8 |
| žiadosti | 2,7 → 3,7 | 5,7 → 8,1 | 7,5 → 16,7 |

- **gunicorn:** +0,3 až +1,2 ms (s 1 ms sieťou +0,7 až +2,8 ms). Navyše je jeden dopyt podľa primárneho kľúča; požiadavky,
  ktoré sa predtým obslúžili z Redisu bez databázy, k nemu pridajú aj kontrolu spojenia. Ťažké požiadavky sa líšia v rámci
  šumu. Priepustnosť pri 16 súbežných klientoch rovnaká (128 až 133 pred, 127 až 128 po požiadaviek za sekundu), bez chýb.
- **daphne:** +0 až +2 ms, ale počet upozornení, moje karty a žiadosti +9 ms: predtým sa obslúžili z Redisu, teraz si
  otvoria nové spojenie s databázou (pod ASGI sa spojenia nepoužívajú znova). Priepustnosť sa nezmenila.
- Pod daphne sa pri `DB_CONN_MAX_AGE=300` spojenia hromadia (platí pred opravou aj po nej, po nej o niečo viac): nový nález
  497. Ktorý režim beží na Railway, odtiaľto nezistím.

### Overenie

| Čo | Výsledok | Ako overené |
| --- | --- | --- |
| Celý backend, SQLite | 3572 prešlo, 36 preskočených | testy |
| Celý backend, PostgreSQL 16 | 3606 prešlo, 2 preskočené; súbehový súbor 6 z 6 päťkrát | test so zapojením ako v produkcii |
| Nové testy na starom kóde | padlo 7 z 10 behov, ktoré sa tam dajú spustiť | testy |
| Skúšobné pokazenia (bez kontroly hesla, bez `is_active`, bez doplnenia odtlačku, bez voliteľného overenia, prázdna poloha, bez odpojenia WebSocketu, okamžité odpojenie) | každé zachytili testy | testy |
| Frontend: preklady, `tsc`, Jest, build | 907 sád a 15 643 testov prešlo, build prešiel | testy |
| Kroky auditu závislostí ako v CI | porovnanie s výnimkami skončilo v poriadku (workflow beží len podľa plánu alebo ručne) | lokálny beh |
| Chromium, produkčné zostavenie + daphne, SQLite: bežné používanie, odhlásenie, obnova hesla, deaktivácia, overenie e-mailu so starou cookie | 16 kontrol prešlo; na kóde pred opravou sa po obnove hesla zariadenie neodhlásilo ani po 15 s | prehliadač |

Neoverené: skutočný iPhone, prihlásenie cez Google, režim servera na Railway a auditný workflow na GitHube.

### Kontrola po sebe (R103)

1. **Cesta používateľa pred kódom:** dosiahnuteľné. `SwaplyJWTAuthentication` je predvolené overenie všetkých prihlásených
   koncových bodov; obnova hesla na druhom zariadení je overená v prehliadači na starom aj novom kóde.
2. **Testy so skutočným jazykom:** nepatrí k dávke, žiadny text sa nemenil.
3. **Vlastná kontrola v Chromiu:** počítač aj mobilné zobrazenie so skutočným backendom (bez napodobnených odpovedí), len po
   slovensky, lebo K100 nemení texty. Skutočný iPhone ostáva ručnému testu.
4. **Manuál:** krok 47 prejdený proti `verify-email/page.tsx`, `ResetPasswordClient.tsx` a `authentication.py`; prihlásenie cez
   Google v ňom nie je overené.
5. **Hraničné vstupy a rovnaký vzor:** zmazaný účet, zmenené heslo, token bez odtlačku, starý obnovovací token, výpadok
   databázy (503), stará cookie na verejných cestách z e-mailu. Rovnaký vzor inde: WebSocket už číta databázu (K99), cache
   polohy zmazaná v tejto dávke; deaktivácia bez ukončenia relácie len nahlásená (494).
6. **Vlastný diff:** prejdený; v kóde, testoch ani dokumentoch nie sú tokeny, heslá ani osobné údaje.
7. **Označenie overenia:** v tabuľke „Overenie“.

### Pripomienky CodeRabbitu na PR #384 (29. 12. 2026)

- Docstringy doplnené všetkým 31 upraveným funkciám a triedam (CodeRabbit ich menoval 25) a 18 starším v šiestich súboroch,
  kde sa tým dosiahlo aspoň 80 %. Staršie funkcie v `signals.py`, `recommendations.py`, `onboarding.py` a štyroch testovacích
  súboroch ostali bez docstringu: bol by to veľký diff mimo K100.
- Test `test_avatar_update_…_after_cache_boundary` je premenovaný na `test_me_po_zmene_avatara_vrati_rovnaku_adresu`
  (hranica cache už neexistuje).
- Úvod karty a počty testov zodpovedajú implementácii.
- Správanie sa nemenilo: v 13 upravených súboroch je strom kódu bez docstringov zhodný s `fe847d20` (okrem premenovania).

### Nahlásené mimo rozsahu

- Nález 497 (spojenia s databázou pod daphne).
- Nález 498: po overení e-mailu stránka sama nepresmeruje a píše, že sa môžeš prihlásiť (chyba aj na `main`; prejavila sa
  pri kontrole v prehliadači).
- `accounts/test/test_authentication_fallback.py`, `test_authentication_with_blacklisted_token_redis_available` nič
  neoveruje (`assert False` zachytí vlastný `except Exception`); je to staré správanie, zapísané v `poznamky.md`.
- V `test_auth_authentication_extras.py` sa dva staršie testy volajú `…_returns_false`, hoci overujú `True`, a záplata
  `_is_redis_available` na triede prihlásenia nič neovplyvňuje (aplikácia tú metódu nevolá).
