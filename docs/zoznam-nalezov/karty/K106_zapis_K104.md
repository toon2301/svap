# K106 – uzavretie F1 a fáza F2 nálezu 508 (2. 1. 2027)

Vetva `K106` z `main` `b271e901` (po PR #388). Rozsah je schválená fáza F2 z karty K104 (časti 7 a 9): e-maily posielajú
token vo fragmente adresy. F3 sa nezačína, nález 508 ostáva otvorený, nálezy 81, 512 a 514 sú mimo dávky. Produkčné nastavenia
sa nemenili, PR sa neotváral.

## 1. Uzavretie F1

- PR #388 bol zlúčený 1. 1. 2027 o 22:23 UTC a nasadený na Railway, CI zlučovacieho commitu prešlo a ručný test kroku 51
  prešiel (karta K104, časť 13.13). Nepovinné zmazanie účtu cez Google sa nerobilo.
- **Opatrenie k 514:** premenná `NEXT_PUBLIC_OAUTH_TRACE` je z Railway odstránená, Frontend sa nasadil a na prihlásení aj
  nástenke je `window.__OAUTH_TRACE__` `undefined` (tvoja kontrola). Nález 514 ostáva otvorený: trvalá oprava v kóde vrátane
  záznamov, ktoré už sú v `localStorage` (R178).
- **Hlásenia 503, 401 a COOP pri prihlasovaní:** dôkaz chyby aplikácie sa nenašiel (len čítanie kódu), preto bez čísla nálezu;
  zapísané v `poznamky.md`.

## 2. Rozhodnutia

**R179:** výnimka zo striedania – F2 robí agent vo vetve K106 (K105 ostáva pre nález 81). Počas práce nevzniklo nič, čo by
menilo schválený rozsah, bezpečnosť alebo správanie aplikácie, preto bez nových otázok.

## 3. Predpoklady (R176)

| Predpoklad | Stav | Ako |
| --- | --- | --- |
| `main` obsahuje F1: stránky čítajú token z fragmentu aj zo starších tvarov | **overené** | kód na `b271e901`, Jest, prehliadač |
| Odkazy s tokenom vznikajú len na troch miestach | **overené** | vyhľadanie v backende a frontende, nezávislá kontrola |
| Overenie a zmazanie posiela webová služba, obnovu hesla Celery worker | **overené** | kód; miestny beh s workerom |
| E-maily o overení a zmazaní sú len textové, obnova má text aj HTML | **overené** | kód |
| Platnosť: overenie a zmazanie 48 hodín, obnova podľa `PASSWORD_RESET_TIMEOUT` (predvolene 24 hodín) | **overené** | kód; premenná na Railway nie je nastavená (tvoja kontrola 1. 1. 2027) |
| Resend nesleduje kliknutia, takže odkazy neprepisuje | **overené** | tvoja kontrola 1. 1. 2027 |
| E-mailový klient a skener odkazov zachová fragment | **neoverené** | odtiaľto sa nedá; ručný test (krok 52) |
| Odkaz z e-mailu v Safari na iPhone | **neoverené** | WebKit tu nie je; ručný test |
| Railway nasadí zo zlučovacieho commitu aj službu Worker | **neoverené** | nastavenie služby nevidím; ručný test to odhalí |
| Okraj Railway zapisuje cesty a parametre požiadaviek | **neoverené** | logy okraja sa odtiaľto nedajú pozrieť |

## 4. Čo sa zmenilo

| Súbor | Zmena |
| --- | --- |
| `backend/accounts/models/verification.py` | odkaz na overenie (`/verify-email#token=…`) a na zmazanie účtu (`/delete-account/confirm#token=…`) má token vo fragmente |
| `backend/accounts/services/password_reset_email.py` | `/reset-password#uid=…&token=…`; v HTML tele je adresa escapovaná (`&amp;`) |
| `backend/swaply/sentry_scrubbing.py`, `frontend/src/lib/sentryEmailLinkScrubbing.ts` | maskovanie zachytí aj `&amp;token=` |
| testy | nový `accounts/test/test_email_link_fragment.py`; testy starého tvaru upravené na nový, prísnejšie |

Stránky, cesty API, závislosti, premenné ani nasadenie sa nemenia. Starší tvar odkazov stránky čítajú ďalej.

**Medzera z F1, nájdená pri F2:** v HTML tele je `&` zapísané ako `&amp;` a maskovanie Sentry token za ním nezachytilo. Kým
e-maily posielali token v ceste, neprejavilo sa to; s novým tvarom by sa token mohol dostať do udalosti, ktorá by niesla HTML
e-mailu. Opravené v oboch maskovaniach, test najprv zlyhal.

## 5. Staré a nové odkazy, nasadenie a návrat verzie

| Situácia | Výsledok | Spôsob overenia |
| --- | --- | --- |
| Odkaz poslaný pred F2 (`?token=`, cesta `/reset-password/<uid>/<token>/`) po nasadení F2 | funguje, stránky ani API sa nemenia | prehliadač |
| Nový odkaz a frontend F1 alebo novší (dnešná produkcia) | funguje | prehliadač |
| Backend-http nový, Worker ešte starý | e-mail obnovy má starý tvar: funguje, ale token ide na server pri načítaní stránky | len čítanie kódu |
| Vrátiť samotnú F2 | bezpečné, poradie nasadenia služieb je jedno | len čítanie kódu |
| Vrátiť frontend pred F1, kým platia nové odkazy (48 hodín; obnova podľa `PASSWORD_RESET_TIMEOUT`) | **nevracať:** obnova hesla skončí na 404, overenie a zmazanie ohlásia chýbajúci token | `git ls-tree` na `cf059e21` |
| Vrátiť backend pred F1 pri frontende F1 | **nevracať:** obnova hesla prestane fungovať (chýbajú nové cesty API) | len čítanie kódu |

**F3 (neskôr):** najskôr po **dlhšej z hodnôt 48 hodín a `PASSWORD_RESET_TIMEOUT`** od chvíle, keď nový tvar posielajú
Backend-http aj Worker. Odkazy na overenie a zmazanie platia 48 hodín, takže samotných 24 hodín obnovy nestačí (spresnenie
časti 7 karty K104, z nezávislej kontroly).

## 6. Kontroly

| Kontrola | Výsledok | Spôsob overenia |
| --- | --- | --- |
| Testy pred opravou | 5 z 5 nových testov zlyhalo na starom tvare; po zmene odkazov zlyhal test Sentry na `&amp;` | test so zapojením ako v produkcii |
| Celá sada backendu (SQLite, prostredie ako v CI) | 3623 prešlo, 36 preskočených | test so zapojením ako v produkcii |
| Celá sada backendu na PostgreSQL 16 (CI používa 17) | 3657 prešlo, 2 preskočené | test so zapojením ako v produkcii |
| Celá sada Jest | 930 sád, 15834 testov, všetko prešlo | test so zapojením ako v produkcii |
| `tsc`, ESLint zmenených súborov, produkčný build | bez chýb | test so zapojením ako v produkcii |
| `Referrer-Policy: strict-origin` na `/verify-email`, `/delete-account/confirm`, `/reset-password` | áno | `curl` proti `next start` |
| Gunicorn (`DEBUG=False`) + Celery worker + Redis + `next start`; e-maily zo skutočných služieb, klik v Chromiu (počítač, sk) a v emulovanom iPhone 13 (en) | 37 z 37 kontrol, dvakrát: nový tvar všetkých troch odkazov, HTML tlačidlo aj vypísaná adresa, overenie, obnova, prihlásenie novým heslom, zmazanie, použité odkazy, staré tvary | prehliadač |
| Token v adresách požiadaviek v prehliadači | len 3 načítania ručne zostavených starých odkazov; v `Referer` ani v konzole 0 | prehliadač |
| Logy gunicornu, workera a Next, obálky Sentry (18 tokenov z oboch behov) | tokeny 0 (35 obálok, 95 transakcií) | prehliadač |

Skúšobné pokazenia (testy musia zlyhať; súbory po nich obnovené): starý tvar každého z troch odkazov, `?` namiesto `#`,
zámena `uid` a tokenu, neescapovaná adresa v HTML, maskovanie bez `&amp;` na serveri aj vo frontende – **všetkých 8 zachytených**
(test so zapojením ako v produkcii).

## 7. Nezávislá kontrola opravy (R136)

Návrh F1 až F3 prešiel kontrolou v K104 (časť 9). Hotovú zmenu F2 teraz posúdil čistý subagent; nič blokujúce nenašiel.

| Pripomienka | Overenie | Záver |
| --- | --- | --- |
| Upravený test nemal docstring | čítanie kódu | doplnený |
| Návrat frontendu pred F1 by rozbil nové odkazy | `git ls-tree` na `cf059e21` | zapísané v časti 5 |
| F3 nestačí čakať `PASSWORD_RESET_TIMEOUT`, odkazy na overenie a zmazanie platia 48 hodín | kód (`is_expired`) | prijaté: časť 5, nález 508 a veta v karte K104 |
| Chýbal ručný test F2 | – | krok 52 v `sablony/dymovy_test.md` |

Iné miesta, kde vzniká odkaz s tokenom, kontrola nenašla; Django pohľady na obnovu hesla nie sú zapojené a presmerovanie
Google token nenesie.

## 8. Porovnanie so schváleným návrhom (karta K104, časť 7)

| Návrh | Stav |
| --- | --- |
| tri riadky s tvarom odkazu, v HTML tele adresu escapovať | splnené |
| e-mail obnovy z workera má nový tvar | miestne s Celery workerom overené; v produkcii krok 52 |
| kým platia fragmentové odkazy, stránky s ich čítaním sa nevracajú | časť 5 |
| navyše oproti návrhu | maskovanie `&amp;token=` (medzera z F1), docstringy |

## 9. Bezpečnosť a zostávajúce riziká

Nevznikli nové cesty API ani nové údaje; tokeny sa vytvárajú, overujú a platia ako doteraz. Token sa len presunul za `#`,
ktoré prehliadač serveru neposiela.

| Riziko | Závažnosť | Opatrenie |
| --- | --- | --- |
| E-mailový klient alebo skener odkazov zahodí fragment a stránka ohlási chýbajúci token | neznáma (neoverené) | krok 52 v skutočných schránkach; vrátenie F2 je bezpečné |
| Token ostáva v histórii prehliadača, vidia ho rozšírenia a je v archíve e-mailov a Resend | nízka (platí krátko) | obmedzuje ho platnosť; stránka fragment z adresy neodstraňuje |
| Odkazy poslané pred F2 posielajú token na server pri načítaní stránky | nízka | zaniknú najneskôr po 48 hodinách |
| Worker sa nenasadí a obnova hesla posiela starý tvar | nízka | krok 52 to odhalí |
| Staré cesty API a `GET /api/auth/verify-email/` ostávajú | nízka | F3 |

## 10. Dopad na E2E (Codex)

F2 nemení nič, na čo by E2E testy reagovali, a `frontend/e2e/**` som neupravoval. `reset-password-colors.spec.ts` otvára starší
tvar `/reset-password/e2e-uid/e2e-token`, ktorý funguje až do F3.

- **Teraz:** spustiť ho vo WebKite (desktop aj mobil). Doteraz prešiel len v Chromiu (2 z 2, K104); WebKit tu nie je.
- **Pri F3:** adresu zmeniť na `/reset-password#uid=e2e-uid&token=e2e-token`.

## 11. Ručný test

Krok 52 v `sablony/dymovy_test.md`. Jeho prvý bod treba urobiť **pred zlúčením**, inak sa funkčnosť už odoslaných odkazov
nedá overiť.

## 12. Kontrola po sebe (R103)

1. **Cesta používateľa pred kódom:** registrácia, „Zabudli ste heslo?“ alebo zmazanie účtu cez Google → e-mail zo služby alebo
   workera → klik → stránka prečíta fragment → `POST`. Dosiahnuteľné: dôkazom je beh, v ktorom e-maily vytvorili skutočné služby.
2. **Texty a jazyky:** dávka nemení žiadny text aplikácie ani e-mailu, mení sa len adresa.
3. **Prehliadač:** Chromium, počítač (sk) aj emulovaný iPhone 13 (en). Nenahrádza skutočný iPhone.
4. **Manuál:** kroky kroku 52 som prešiel proti kódu a textom stránok.
5. **Hraničné vstupy a rovnaký vzor:** `&` v HTML (tak sa našla medzera v maskovaní, opravená na serveri aj vo frontende);
   medzery okolo tokenu a zmenu fragmentu v tej istej karte riešia F1 a jej testy; iný odkaz s tokenom v e-mailoch nie je.
6. **Vlastný diff** porovnaný s návrhom (časť 8).
7. **Spôsob overenia** je pri tvrdeniach v častiach 3, 5 a 6.

Pri príprave miestneho behu som zle spustil pomocný skript a prepísal jeden súbor knižnice Django v prostredí kontajnera. Obnovil
som ho z oficiálneho balíka a kontrolný súčet sedí. Súbor používa len príkaz `manage.py shell`; repozitára ani produkcie sa to
netýka.
