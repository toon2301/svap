# K104 – uzavretie K103, Matt Pocock Skills a návrh ďalšej dávky (1. 1. 2027)

Vetva `K104` z `main` `cf059e21` (po PR #387). Časti 1 až 12 sú uzavretie a návrh pred realizáciou (vtedy sa aplikačný kód ani
pravidlá nemenili). Realizácia fázy F1 nálezu 508 je v časti 13. Produkčné nastavenia sa nemenili a nič sa neinštalovalo.

## 1. Uzavretie K103

PR #387 bol zlúčený 1. 1. 2027 o 15:12 UTC a nasadený na Railway (správa majiteľa). Ručný test kroku 50 prešiel vo všetkých 12
bodoch na iPhone a na počítači (dátum testu neuvedený), bez nových nálezov. Zapísané k 504, 507, 506, 503 a 505; nález 500 ručný
test nevyžadoval (R130). Zápis: commit `aeb5b165`.

## 2. Stav zoznamu po zápise

Po uzavretí K103: 508 nálezov, otvorené HNEĎ 0, PRED 22, PO 151, hotové 300. Po mapovaní v tomto kole pribudol nález 509 (PRED 23)
a štyri otvorené otázky R173 až R176 (časť 10). Na ručný test stále čakajú **424, 425 a 427** (dávka K84). Ďalšie voľné po
mapovaní: nález 510, rozhodnutie R177, dávka K105 (stav po realizácii je v časti 13).

## 3. Matt Pocock Skills (Grill Me)

### 3.1 Čo to je a ako funguje (overené zo zdrojov)

Repozitár `mattpocock/skills` (licencia MIT) sa šíri ako plugin `mattpocock-skills` s 27 schopnosťami. V katalógu
`claude-plugins-official` je pripnutá verzia 1.3.1 (commit `49dd158` z 9. 10. 2026); `main` autora je o 83 commitov ďalej (1.3.2).
Sú to len textové inštrukcie v Markdowne: v pripnutej verzii ani v `main` nie sú hooky, MCP servery, predschválené nástroje ani
príkazy spúšťané pri načítaní.

- **`grill-me`** spúšťa len človek a jeho celý obsah je pokyn „zavolaj `grilling`“. **`grill-with-docs`** volá `grilling` a
  `domain-modeling`.
- **`grilling`**: rozhovor po rozhodovacom strome. V každom kole sa agent opýta na všetky rozhodnutia, ktorých predpoklady sú už
  vyriešené, očísluje ich a ku každému dá odporúčanie. Fakty si dohľadá sám (aj pomocou subagenta), rozhodnutia patria človeku.
  Končí, keď nič neostáva mlčky predpokladané, a koná až po potvrdení. **Počet otázok nemá strop** – autor ho vedome odmietol
  (`.out-of-scope/question-limits.md` uvádza prípad „Codex sa ma opýtal 200 otázok“).
- **`domain-modeling`**: slovník pojmov `GLOSSARY.md` a záznamy rozhodnutí `docs/adr/`, otázky na hraničné scenáre a porovnanie s kódom.
- Súvisiace: `diagnosing-bugs` (najprv rýchla spätná väzba, ktorá chybu ukáže, potom 3 až 5 vyvrátiteľných hypotéz), `tdd` (testy na
  vopred dohodnutých rozhraniach), `code-review` (dvaja čistí subagenti: pravidlá projektu a zhoda so zadaním), `wayfinder`, `to-spec`
  a `to-tickets` (plán ako tikety v sledovači úloh), `setup-matt-pocock-skills` (zapíše blok do `AGENTS.md`/`CLAUDE.md` a predpokladá
  GitHub Issues).
- 11 schopností smie agent spustiť sám podľa popisu (okrem iných `grilling`, `domain-modeling`, `diagnosing-bugs`, `tdd`,
  `code-review`, `research`); 16 spúšťa len človek.

### 3.2 Porovnanie s naším postupom

| Princíp pluginu | Ako to máme dnes | Záver |
| --- | --- | --- |
| Fakty dohľadá agent, rozhoduje človek | R93 (technické veci rozhodne agent), R103/7 (spôsob overenia) | chýba výslovná veta „na fakty sa majiteľa nepýtaj“ – **prevziať** |
| Pýtaj sa, až keď sú predpoklady rozhodnutia vyriešené | R93 (najviac 3 otázky), `fronta po` medzi nálezmi | závislosti medzi rozhodnutiami nevedieme – **prevziať** jednou vetou |
| Ku každej otázke odporúčanie | POSTUP časť 9 (2 až 3 možnosti a odporúčanie) | máme |
| Nič nie je mlčky predpokladané | R136 zdôrazňuje neoverené predpoklady, ale len pri zložitých návrhoch; R103 beží po kóde | **prevziať** zoznam predpokladov do každého návrhu |
| Nekonať pred potvrdením | R93, R49, schválenie dávky | máme |
| Kontrola návrhu inou hlavou | R136: čistý subagent s kódom, pred implementáciou; potom CodeRabbit a Codex | silnejšie než plugin (`grilling` je rozhovor, `code-review` pozerá až hotový diff) |
| Kontrola diffu proti zadaniu | R103/6 (diff ako cudzí) | doplniť „porovnaj so schváleným návrhom: čo chýba, čo je navyše“ |
| Najprv ukázať chybu, potom hypotézy | nález vyžaduje dôkaz; testy sa overujú pokazením | **prevziať** jednou vetou pre opravy chýb |
| TDD na dohodnutých rozhraniach | testy a skúšobné pokazenia | neprevziať (pridalo by otázky na technické veci) |
| Slovník pojmov a ADR | rozhodnutia R<n> a karty | duplicita |
| `wayfinder`, tikety, `to-spec` | zoznam nálezov, fronta, karty | duplicita a druhý zdroj pravdy – neprevziať |
| `setup-…` zapíše do `AGENTS.md` | – | menil by pravidlá bez schválenia – nie |

**Čo by to prinieslo pri skrytých problémoch.** Rozhovor s majiteľom odhalí najmä zámer a očakávania, ktoré nie sú v kóde (redesign
499, väčšie funkcie 261, 262, 265). Technické skryté problémy u nás odhaľujú pokusy a nezávislá kontrola: pri náleze 508 sa dnes
pokusmi našli tri cesty úniku, ktoré v texte nálezu neboli (časť 4), a na žiadnu z nich by otázky majiteľovi neviedli.

### 3.3 Bezpečnosť, oprávnenia, aktualizácie

- Inštalácia nepridáva nástroje ani oprávnenia, ale text pluginu riadi agenta, ktorý už smie meniť repozitár, pushovať a chodiť do
  siete. Je to preto závislosť rovnakého druhu ako kód: zmena textu = zmena správania agenta.
- Oficiálny katalóg sa predvolene aktualizuje sám (aj keď pripína commit), takže sa inštrukcie môžu zmeniť bez našej kontroly.
- Cloudové relácie (naše) nevidia pluginy nainštalované v používateľskom priečinku; museli by sa pridať na účet claude.ai, teda pre
  všetky projekty. Codex by sa inštaloval zvlášť (podľa návodu autora z jeho repozitára) a verzie by sa mohli rozísť.

### 3.4 Možnosti a odporúčanie

| Možnosť | Prínos | Nevýhody |
| --- | --- | --- |
| 1. Priama inštalácia | hotový rozhovor a postupy | rozpor s limitom 3 otázok, duplicity so zoznamom a R136, 11 schopností sa spúšťa samo, automatické aktualizácie, Codex zvlášť – **neodporúčam** |
| 2. Prevzatie princípov do pravidiel | rovnaké pre Claude aj Codex (`AGENTS.md` obaja načítajú), žiadna cudzia závislosť ani oprávnenia, text máme pod kontrolou | píšeme a udržiavame ho sami – **odporúčam** |
| 3. Kombinácia | `/grill-me` na vyžiadanie pri veľkých funkciách | v cloude sa inštaluje celý plugin na účet; to isté zabezpečí vlastná veta „kolo otázok“ – **netreba** |

### 3.5 Začlenenie (schválené R176, zapísané v commite „Pravidlá: R176“)

Do `AGENTS.md` (krátko, načítajú ho obaja):

> **Fakty dohľadá agent, rozhoduje majiteľ.** Pred otázkou agent sám overí všetko, čo sa dá zistiť z kódu, testov, dokumentácie
> alebo pokusom; v otázke uvedie, čo overil, a čo sa overiť nedalo a prečo.

Do `POSTUP.md`, časť 9:

> - **Predpoklady.** Návrh dávky má zoznam predpokladov, na ktorých stojí, s označením „overené (ako)“ alebo „neoverené“. Neoverený
>   predpoklad, od ktorého závisí riešenie, sa pred implementáciou overí alebo sa z neho stane otázka.
> - **Poradie otázok.** Pýtaj sa len na rozhodnutia, ktorých predpoklady sú vyriešené; ak od odpovede závisí ďalšie rozhodnutie,
>   napíš to. Limit 3 otvorené otázky ostáva.
> - **Najprv ukáž chybu.** Pred opravou chyby priprav test alebo pokus, ktorý ju spoľahlivo ukáže; príčinu a opravu rieš až potom.
> - **Kolo otázok pri veľkej funkcii.** Pri redesigne alebo funkcii so zložitosťou L môže majiteľ požiadať o kolo otázok: agent prejde
>   rozhodnutia po kolách (najviac 3 naraz) a návrh napíše až po nich.

Do `POSTUP.md`, časť 12, bod 6 doplniť: „a porovnaj ho so schváleným návrhom: čo z neho chýba a čo je navyše“.

## 4. Nález 508: kam sa token z adresy dostane

Pokusy boli s vymyslenými tokenmi; nič sa neodoslalo von a hodnoty sa nevypisovali. Na produkčných logoch sa neoverovalo.

| Miesto záznamu | Čo sa doň dostane | Ako overené |
| --- | --- | --- |
| Prístupový log gunicornu (`start-http.sh`) | celá adresa s parametrami aj hlavička `Referer` | test so zapojením ako v produkcii (gunicorn, predvolený formát, náhradná mini aplikácia) |
| Prístupový log daphne (režim `all`, predvolený v `start.sh`) | cesta s parametrami, `Referer` nie | to isté so skutočným daphne |
| `django.request` (konzola) | cesta obnovy hesla s tokenom pri odpovedi 4xx/5xx, aj keď token ešte platí | test so zapojením ako v produkcii |
| Backend Sentry, udalosť chyby | `url` a tag `http.route` (obnova hesla), `query_string` (overenie), `Referer`; v názve transakcie nie | test so zapojením ako v produkcii (WSGI, vymyslený DSN) |
| Backend Sentry, transakcie | `url` s tokenom v ceste, `Referer` | to isté |
| Frontend Sentry | drobčeky `navigation` a `xhr` na všetkých troch stránkach (overenie, obnova, zmazanie účtu); pri obnove aj transakcia | prehliadač (Chromium, dev server, vymyslený DSN) |
| Backend cez `Referer` | prehliadač posiela adresu stránky s tokenom pri volaniach API zo všetkých troch stránok | prehliadač |
| Okraj Railway (log HTTP požiadaviek) | odkaz z e-mailu aj adresy API | neoverené, formát logov sa odtiaľto overiť nedal |
| Server Next | pri chybe proxy vypíše celú adresu volania API (inak požiadavky neloguje) | len čítanie kódu knižnice |

Nad rámec textu nálezu:

- **Odkaz na zmazanie účtu** (`/delete-account/confirm?token=…`) je v rovnakej triede: nepoužitý platí 48 hodín a jedno volanie účet
  zmaže. Patrí do 508.
- **Použitý overovací token vracia e-mail účtu bez časového limitu** (400 dní starý token: odpoveď 200 s e-mailom; test so
  zapojením ako v produkcii).
- **Starší nepoužitý overovací token prihlási aj už overený účet** (opätovné odoslanie staré tokeny nezruší; pokusom: odpoveď 200 s
  prihlasovacími cookies).
- Pri registrácii ide e-mail v adrese (`/auth/check-email/<email>/`), takže sa loguje rovnako. Zapísané ako samostatný nález 509.
- Sentry sa týka len vtedy, keď sú nastavené `SENTRY_DSN` a `NEXT_PUBLIC_SENTRY_DSN`.

**Kto z toho môže škodiť:** každý, kto vidí logy Railway alebo projekt v Sentry (aj po úniku takého prístupu). Nepoužitým tokenom
nastaví nové heslo (do `PASSWORD_RESET_TIMEOUT`, predvolene 24 hodín), vstúpi do neovereného účtu alebo účet zmaže (do 48 hodín).

**Existujúce záznamy:** token obnovy hesla platí predvolene 24 hodín (podľa `PASSWORD_RESET_TIMEOUT` na Railway – over túto
premennú), overovací a zmazávací 48 hodín. Zalogované tokeny zaniknú po týchto lehotách od **posledného odkazu v starom formáte**,
teda od prepnutia formátu aj vo workerovi (F2 nižšie), nie od prvého nasadenia; po úprave odpovede z použitého tokenu neplynie ani
e-mail. Kľúče netreba meniť (odhlásilo by to všetkých). V Sentry sa jednotlivé udalosti mazať nedajú, len celé
`issue`, pravidlá čistenia platia pre nové udalosti a chyby sa držia 30 dní (Developer) alebo 90 dní (Team, Business) – podľa
dokumentácie Sentry. Ako dlho drží logy Railway, sa odtiaľto overiť nedalo. Ak mal k logom alebo Sentry prístup niekto cudzí, treba
to riešiť ako incident hneď, nečakať na opravu.

## 5. Nález 81: mapovanie (len čítanie kódu)

- **Vznik slugu** je na jednom mieste: `User._generate_base_slug` so slučkou prípon v `ensure_slug` (`accounts/models/user.py`), pri
  registrácii, premenovaní aj prihlásení cez Google. Admin slug neupravuje; zmazanie účtu nastaví `deleted-user-…`.
- **Číselný slug vznikne** z názvu firmy „2024“, z mena z číslic doplneného bodkou (bodka je v mene povolená a zo slugu sa oreže),
  z mena účtu pri prázdnom mene (Google: časť e-mailu pred @) aj zo záložnej vetvy s číslom účtu.
- **Čítanie:** frontend berie `/^\d+$/` v adrese `/dashboard/users/<…>` ako číslo účtu asi na 20 miestach (10 stránok pod
  `app/dashboard/users/[userId]/`, `dashboardRoutes.ts`, `ownProfileAddress.ts`, `useDashboardUserProfile.tsx` a ďalšie). Backend má
  pre číslo a slug oddelené adresy, takže nejednoznačnosť je len v adrese stránky. Po otvorení `/dashboard/users/5` sa adresa prepíše
  na slug; ak je číselný, po obnovení stránky sa ukáže iný človek.
- **Odkazy v upozorneniach** sa skladajú pri čítaní z aktuálneho slugu, takže po premenovaní vedú správne.
- **Staré zdieľané odkazy** s číselným slugom vedú už dnes na číslo účtu, teda migrácia nič funkčné nerozbije; presmerovať ich na
  nový slug sa jednoznačne nedá.
- `user.py` má 505 riadkov, preto sa pri úprave logika slugu presunie do nového modulu (pravidlo pre backendové súbory).
- Koľko účtov s číselným slugom je na produkcii, sa odtiaľto nevie.

## 6. Priority a závislosti

- **508 je bezpečnostná chyba** (POSTUP, časť 5: HNEĎ). Zapísal som ho do „pred nasadením“ so stredným dopadom; po mapovaní je to
  podcenené, navrhujem HNEĎ s vysokým dopadom.
- **81** je skutočný, ale zriedkavý prípad po nasadení: ukáže cudzí profil, údaje neunikajú navyše a dnes ho nič nezhoršuje.
- Medzi otvorenými „pred nasadením“ je ešte bezpečnostne blízke OW-06 (overenie CORS na produkcii): to je tvoja kontrola podľa
  postupu z K102, nie dávka kódu, a dá sa urobiť kedykoľvek. 245 je čiastočne hotové, 266 a 186 sa týkajú súkromia, no nie prevzatia účtu.
- **509** (e-mail v adrese pri registrácii) je rovnaký druh problému s menším dopadom; samostatná malá oprava po 508 a 81.
- **Závislosti:** 498 upravuje tú istú stránku overenia e-mailu, robiť až po 508. 81 a 508 sa nedotýkajú tých istých súborov, takže
  ich poradie nič neblokuje. E2E: oprava 508 zmení overenie odkazu obnovy hesla (Codex).

**Odporúčané poradie:** K104 = 508, K105 = 81 (R3, variant A), potom ostatné podľa zoznamu. Nespájať ich: 81 mení údaje v databáze,
508 overovanie tokenov; spoločný rollback by bol horší.

## 7. Návrh opravy 508 (zložitosť M, po kontrole R136)

**Variant A – token mimo adresy, v dvoch nasadeniach.** Frontend a backend sa nasadzujú zvlášť a frontend sa zostavuje až pri štarte.
Naraz by pár minút nefungovalo overenie alebo obnova a vrátenie zmeny by rozbilo už odoslané odkazy.

**F1 (prvý PR v K104) – server aj stránky sa naučia nový tvar, e-maily sa ešte nemenia:**

1. Stránky overenia, obnovy hesla a zmazania účtu čítajú token z fragmentu (`#token=…`, `/reset-password#uid=…&token=…`, nová stránka
   `app/reset-password/page.tsx`) aj zo starých tvarov (`?token=`, `/reset-password/<uid>/<token>`).
2. Token posielajú v tele POST: overenie e-mailu POST už má (pred ním treba zabezpečiť CSRF token); pre obnovu hesla pribudnú
   `POST /api/auth/password-reset/check/` a `/confirm/` s `{uid, token}` a rovnakými limitmi. Zlé telo alebo typy (dnes 500) vrátia
   400 `reset_link_invalid`, rovnako overenie.
3. Zmena len fragmentu v tej istej karte stránku nenačíta, preto pri `hashchange` nové načítanie. Fragment sa z adresy neodstraňuje
   (po obnovení stránky by odkaz prestal fungovať).
4. „Už overené“ nevráti objekt `user`; podľa R175 sa overený účet z odkazu ani neprihlási.
5. Jedna rekurzívna funkcia skryje `token=` a token v cestách obnovy hesla v celej udalosti Sentry (backend `before_send` aj
   `before_send_transaction`, frontend `beforeSend` aj `beforeSendTransaction`). Dva vzory sú overené na vzorkách v Pythone aj Node.
6. Hlavička `Referrer-Policy: strict-origin` na stránkach s tokenom (staré odkazy inak pošlú token v `Referer` do logu gunicornu).
   Formát prístupových logov sa nemení.

Po F1 token nejde do adresy volaní API ani do `Referer`; v odkaze z e-mailu ostáva do F2.

**F2 (druhý PR, po tvojom ručnom teste F1):** tri riadky s tvarom odkazu (`verification.py`, `password_reset_email.py`; v HTML tele
adresu escapovať). Overiť, že e-mail obnovy z workera má nový tvar. Kým platia fragmentové odkazy, stránky s ich čítaním sa nevracajú.

**F3 (neskôr, najskôr po dlhšej z hodnôt 48 hodín a `PASSWORD_RESET_TIMEOUT` od F2):** zmazať staré API cesty a
`GET /api/auth/verify-email/` (token v adrese, cez `GET` vydáva cookies), potom aj starú stránku `[uidb64]/[token]`.
(Spresnené v K106: odkazy na overenie a zmazanie platia 48 hodín.)

Menia sa len backendové súbory a frontendové pod 500 riadkov; `lib/api.ts` (899 riadkov) sa nemení, nové cesty budú v novom module.

**Zamietnuté:** len filtrovať logy a Sentry (log okraja Railway sa filtrovať nedá, daphne sa nastavuje inak, filter sa ľahko obíde);
len POST telo bez zmeny odkazov (token by ostal v adrese odkazu).

**Testovanie:**

- Backend: nové cesty (platný, neplatný, vypršaný, deaktivovaný účet, zlé typy, limit, aj so zapnutým `CSRF_ENFORCE_API`), „už
  overené“, čistenie udalostí zo skutočného SDK, logy bez tokenu. V F2 sa zámerne zmenia presné kontroly tvaru odkazu
  (`test_email_verification_required_flow.py`, `test_password_reset_email_meno.py`, `test_password_reset_email_task.py`).
- Frontend (Jest): všetky tvary odkazu, `hashchange`, telo POST, čistenie udalostí.
- Skúšobné pokazenia a zopakovanie pokusov so skutočným backendom pod gunicornom a v Chromiu.
- Ručne na Railway po F1 so starými odkazmi: registrácia a overenie (iPhone), obnova hesla (PC a iPhone), zmazanie testovacieho účtu,
  kontrola logov bez kopírovania hodnôt. Po F2 to isté s novými odkazmi; navyše tvoja kontrola, že Resend nesleduje kliknutia a
  e-mailový klient fragment zachová.

**Dopad na E2E:** `reset-password-colors.spec.ts` ruší každý zápis a čaká `GET` overenia odkazu, takže po F1 padne; Codex ho upraví
hneď po F1. CI Playwright nespúšťa, ostane zelené. Diagnostika Codexu berie z adries len cestu a názvy parametrov, nové cesty ukáže
ako `:id` (bez úniku).

## 8. Návrh opravy 81 (R3, variant A; zložitosť S–M)

1. Slug zo samých číslic dostane predponu `u-` (aj záložná vetva s číslom účtu); kolízie rieši existujúca slučka a slug ostane do
   150 znakov (dĺžka poľa).
2. Logika slugu sa presunie z `user.py` do nového modulu.
3. Dátová migrácia premenuje existujúce číselné slugy v transakcii, dá sa spustiť znova a vypíše len počet. Bez databázového
   obmedzenia.
4. Návrat späť: starý kód berie `u-…` ako bežný slug, takže vrátenie verzie je bezpečné a údaje sa nevracajú. Krátke cache so slugom
   vypršia do 2 minút.
5. Po nasadení spočítať číselné slugy (stará inštancia beží, kým nová migruje, a starý kód po vrátení verzie ich tvorí ďalej). Ak je
   ich viac než 0, migráciu zopakovať (kým je posledná: `migrate accounts 0129` a znova `migrate accounts`).
6. Frontend sa nemení, E2E bez dopadu. Jediný viditeľný vedľajší účinok: vlastníkovi číselného slugu uložená záložka
   `/dashboard/users/<číslo>` po migrácii ukáže iný profil (číslo sa číta ako ID).
7. Testy: mená z číslic (`007`, celoširoké a horné číslice, `2024.`, `(2024)`, firma „2024“), prázdne meno, kolízia s existujúcim
   `u-2024`, opakované spustenie migrácie, SQLite aj PostgreSQL.

Pred nasadením si môžeš na produkcii zistiť počet číselných slugov (stačí číslo).

## 9. Nezávislá kontrola návrhu (R136)

Čistý subagent dostal úlohu, návrh, kód a pravidlá; v repozitári nič nemenil. Každú pripomienku som overil v kóde alebo pokusom:

| Pripomienka | Overenie | Záver |
| --- | --- | --- |
| 508: čítačka a nový formát odkazov naraz sa pri nasadení rozídu (vysoká) | `railway.json` (frontend sa zostavuje pri štarte), e-maily posiela worker | prijaté: F1 a F2 |
| 508: čistiť aj transakcie, zoznam polí je krehký | `Referer` chýba v oboch zoznamoch citlivých hlavičiek | prijaté: rekurzívna funkcia |
| 508: zmena fragmentu stránku nenačíta | `handlePopState` v Next bez stavu nerobí nič | prijaté; nie kvôli presmerovaniu po registrácii (`AuthContext.register` nikto nevolá) |
| 508: staré odkazy pošlú token v `Referer` | formát logu gunicornu, chýba `Referrer-Policy` | prijaté |
| 508: nové cesty musia overiť typy | pokusom: zoznam v tele dnes 500, číslo vyhodí `AttributeError` | prijaté |
| 508: veta o 48 hodinách platí len s podmienkami | lehota obnovy z prostredia | prijaté |
| 508: chýbajúce testy, E2E padne už pri F1 | testy a `deploy.yml` (Playwright nebeží) | prijaté |
| 508: starší nepoužitý token prihlási overený účet | pokusom: 200 a cookies | prijaté ako otázka R175 |
| 508: vedľajšie účinky POST (CSRF, limit) | kód limitov | prijaté do F1 a testov |
| 508: zmazať aj `GET` overenia; Next požiadavky neloguje | kód, `proxy-request.js` | prijaté (F3, tabuľka opravená) |
| 81: slug môže vzniknúť aj po migrácii; záložka; testovacie vstupy | `start-common.sh`, `isOwnProfileIdentifier`, pokusom s menami | prijaté |
| Mimo rozsahu: e-mail v adrese pri registrácii | kód | nález 509 |

Kontrolór navrhol nechať 81 číslo K104 a 508 dať ďalšie číslo. Keďže túto prípravu už nesie vetva `K104`, navrhujem 508 = K104.

## 10. Otvorené rozhodnutia

| Otázka | Možnosti a dôsledky | Odporúčanie |
| --- | --- | --- |
| **R173** poradie a skupina 508 | **A** K104 = 508, K105 = 81, 508 do HNEĎ: únik tokenov sa zavrie prvý, 81 počká o dávku. **B** K104 = 81 podľa R3: tokeny idú do logov o dávku dlhšie. **C** obe v K104: migrácia údajov a overovanie tokenov v jednej dávke, horší návrat a kontrola. | A |
| **R174** riešenie 508 | **A** dve nasadenia: bez výpadku a s bezpečným návratom, ale dva PR a dva ručné testy. **B** jeden PR: pár minút nefunguje overenie alebo obnova, návrat rozbije odoslané odkazy. **C** len filtre logov a Sentry: token ostane v odkaze a v logu okraja Railway. | A |
| **R175** starší overovací odkaz | **A** overený účet sa ním neprihlási: zriedkavý klik ukáže „už overené“. **B** bez zmeny: preposlaný alebo uniknutý starý e-mail vie až 48 hodín niekoho prihlásiť. | A |
| **R176** plugin | **A** prevziať princípy (texty v 3.5): platia pre Claude aj Codex, text udržiavame sami. **B** inštalovať: cudzie inštrukcie, ktoré sa samy aktualizujú, a rozpory s naším postupom. **C** oboje: plugin na účte pre všetky projekty, prínos malý. | A |

**Zodpovedané 1. 1. 2027: vo všetkých štyroch A** (podrobnosti v časti 13.1). Zapísal som ich (`zapis.py rozhodnutie`), upravil som frontu a skupinu 508 a až potom som začal meniť pravidlá a kód.

Od teba ešte potrebujem (nie sú to rozhodnutia):

- ručný test 424, 425 a 427 (K84),
- nastavenia Railway, Resend a Sentry k 508 (zoznam v časti 13.3),
- OW-06 podľa postupu z K102.

## 11. Kontrola po sebe (R103) – príprava

1. Cesta používateľa pred kódom: odkaz z e-mailu až po logy (časť 4), slug až po stránku (časť 5).
2. Texty aplikácie sa nemenili, test so skutočným jazykom netreba.
3. Prehliadač som použil len na mapovanie 508 (Chromium, dev server, vymyslený DSN); vzhľad sa nemenil.
4. Kroky ručného testu sú zatiaľ len návrh (časť 7); do `dymovy_test.md` pôjdu s opravou.
5. Rovnaký vzor (token alebo e-mail v adrese): v tejto vetve sa nič neopravovalo. Iba nahlásené: 508, 509 a Google prihlásenie
   (`poznamky.md`). Nenájdené: WebSocket sa overuje len cookie (čítaním kódu).
6. Vlastný diff: opravené zastarané počty v časti 2 a tvrdenie o logovaní servera Next.
7. Spôsob overenia je pri tvrdeniach v častiach 4, 5 a 9.

Bezpečnosť: karta ani zoznam neobsahujú skutočné tokeny ani osobné údaje. Závažnosť zistení: 508 vysoká, 509 stredná, prihlásenie
starším odkazom stredná.

## 12. Stav

- Príprava (mapovanie a návrh): `build.py --check` prešiel, testy zoznamu 767 prešlo, 1 preskočený; aplikačný kód sa vtedy nemenil.
- Realizácia F1 (časť 13): R173 až R176 zodpovedané, F1 hotová; zlúčená, nasadená a ručne overená (krok 51, časť 13.13).

## 13. Realizácia F1 (1. 1. 2027)

### 13.1 Rozhodnutia

- **R173 A:** 508 je HNEĎ s vysokým dopadom; K104 rieši iba 508, 81 je v K105, 509 ostáva v zozname.
- **R174 A:** F1 a F2 dvoma samostatnými PR, po každom nasadení ručný test; F3 (zmazanie starých ciest) neskôr. F2 nezačínam, kým
  F1 nebude zlúčená, nasadená, ručne overená a neschváliš pokračovanie.
- **R175 A:** starší overovací odkaz už neprihlási overený účet, ukáže, že účet je overený.
- **R176 A:** princípy z Grill Me sú v `AGENTS.md` a `POSTUP.md` (commit „Pravidlá: R176“), plugin sa neinštaluje.

### 13.2 Predpoklady

| Predpoklad | Stav | Ako |
| --- | --- | --- |
| Staré tvary odkazov (`?token=`, `/reset-password/<uid>/<token>`) fungujú aj po F1 | **overené** | Jest; skutočný backend pod gunicornom a Chromium |
| POST s tokenom v tele prejde s vynúteným CSRF (ako v produkcii) | **overené** | test s `CSRF_ENFORCE_API=True`; beh s `DEBUG=False` v Chromiu |
| Po F1 token nejde do adresy volaní API ani do `Referer` | **overené** | logy gunicornu a servera Next: 0 výskytov; obálky Sentry: 0, bez maskovania 11 |
| Stránky z odkazov posielajú `Referrer-Policy: strict-origin` | **overené** | `curl` proti `next start`; Jest nad `next.config.js` |
| Použitý starý overovací token už nevráti e-mail účtu (overený účet) | **overené** | test: odpoveď bez `user` aj cez `GET` |
| WebKit (iPhone) sa pri fragmente a `hashchange` správa ako Chromium | **neoverené** | WebKit tu nie je; ručný test na iPhone |
| E-mailový klient zachová fragment odkazu | **neoverené** | týka sa až F2; teraz sa e-maily nemenia |
| Okraj Railway nezapisuje cestu ani parametre požiadaviek | **neoverené** | logy Railway sa odtiaľto nedajú pozrieť |
| Resend pri tvojej doméne nesleduje kliknutia (prepisoval by odkazy) | **overené** | tvoja kontrola 1. 1. 2027: sledovanie kliknutí ani otvorení nie je nastavené |
| Railway nasadí backend skôr alebo naraz s frontendom | **neoverené** | frontend sa zostavuje pri štarte; poradie neurčujem |

### 13.3 Nastavenia Railway, Resend a Sentry

Z kódu je overené: `PASSWORD_RESET_TIMEOUT` je predvolene 24 hodín (dá sa prepísať premennou), overovací a zmazávací token
platia 48 hodín, e-maily idú cez Resend (anymail), Sentry beží len s nastaveným DSN. Z verejne dostupných informácií (nie je to
overenie tvojho účtu): Resend má sledovanie kliknutí predvolene vypnuté a v paneli ukazuje obsah e-mailov približne 30 dní; o
uchovávaní logov Railway sa zdroje rozchádzajú a či zapisujú parametre adresy, sa nedalo zistiť.

Od teba potrebujem (len áno/nie a čísla, nič tajné neposielaj):

1. Backend-http: je nastavená `PASSWORD_RESET_TIMEOUT`? Ak áno, koľko sekúnd.
2. Backend-http: hodnota `APP_SERVER_MODE` (očakávam `http`).
3. Je nastavená `SENTRY_DSN` (Backend-http, Backend-ws, Worker) a `NEXT_PUBLIC_SENTRY_DSN` (Frontend)? Len áno/nie.
4. Resend → Domains → tvoja doména: je vypnuté „Click tracking“ aj „Open tracking“?
5. Má prístup k Resend, Railway alebo Sentry niekto okrem teba?
6. Sentry: počet issues, ktorých adresa obsahuje `verify-email`, `password-reset`, `reset-password` alebo `delete-account` (len počet).
7. Railway: ako dlho drží logy tvoja tarifa, ak to panel ukazuje.
8. Frontend: nie je nastavená `NEXT_PUBLIC_OAUTH_TRACE` (očakávam, že nie)?

**Tvoje odpovede (1. 1. 2027):**

| Bod | Zistenie | Čo z toho plynie |
| --- | --- | --- |
| 1 | `PASSWORD_RESET_TIMEOUT` nie je nastavená | odkaz obnovy platí 24 hodín |
| 2 | štartovací log Backend-http: HTTP cez Gunicorn (priama hodnota premennej nedostupná) | rovnaké zapojenie, v akom som F1 skúšal |
| 3 | `SENTRY_DSN` na Backend-http, Backend-ws a Worker; `NEXT_PUBLIC_SENTRY_DSN` nie je | serverové udalosti maskuje F1; Sentry frontendu nebeží (nález 511, úloha N11) |
| 4 | sledovanie kliknutí ani otvorení nie je nastavené | Resend odkazy neprepisuje (dôležité aj pre F2) |
| 5 | prístup máš len ty | základ odporúčania v 13.9 |
| 6 | Errors 14 dní: 0; Traces: 79 spanov; názov transakcie so zástupkami; Logs prázdne | ktoré polia token niesli, je v 13.12 |
| 7 | Railway Hobby, logy 7 dní | záznamy logov do týždňa zaniknú |
| 8 | `NEXT_PUBLIC_OAUTH_TRACE=true` | 13.12 a nález 514 |

### 13.4 Čo sa zmenilo

- **Server:** nové `POST /api/auth/password-reset/check/` a `/confirm/` s `{uid, token}` (rovnaké limity ako staré cesty, zlé telo 400);
  overenie e-mailu pri overenom účte nevracia `user` ani cookies a na telo, ktoré nie je objekt, neodpovie 500; tokeny z odkazov sa
  maskujú v celej udalosti Sentry (nový `swaply/sentry_scrubbing.py`) a `Referer` patrí medzi citlivé hlavičky.
- **Stránky:** overenie, obnova hesla a zmazanie účtu čítajú token z fragmentu aj zo starých tvarov, nová stránka `/reset-password`, po
  zmene fragmentu sa načítajú znova, `Referrer-Policy: strict-origin`; texty „Účet už je overený“ v šiestich jazykoch.
- **Navyše oproti návrhu:** na stránkach overenia a obnovy nahradil `console.error` s celou chybou (niesla adresu s tokenom) bezpečný
  `logClientError`. V produkcii nevypíše nič, takže sa token nedostane ani do konzoly, ani do drobkov Sentry.
- **Po nezávislej kontrole (13.6):** maskovanie Sentry zahadzuje strom smerovača Next (hlavičku aj atribút) a nemení názvy súborov
  Next; osamotený surogát v tokene obnovy vráti 400 namiesto 500; test logu sleduje všetky loggery.
- **E2E:** `reset-password-colors.spec.ts` napodobňuje `POST .../check/` namiesto `GET` (jednorazová výnimka pre tento súbor).
- Staré cesty API a odkazy v e-mailoch sa nemenili (F2 a F3).

### 13.5 Kontroly

| Kontrola | Výsledok | Spôsob overenia |
| --- | --- | --- |
| Testy pred opravou | chyby preukázané: nové cesty 404, zlé telo 500 a token v logu, starší odkaz prihlásil overený účet, token v udalostiach Sentry a v adrese volaní | test so zapojením ako v produkcii |
| Celá sada backendu (SQLite, prostredie ako v CI) | 3617 prešlo, 36 preskočených | test so zapojením ako v produkcii |
| Celá sada backendu na PostgreSQL 16 (CI používa 17) | 3651 prešlo, 2 preskočené | test so zapojením ako v produkcii |
| Celá sada Jest | 930 sád, 15834 testov, všetko prešlo | test so zapojením ako v produkcii |
| `tsc`, preklady, produkčný build | bez chýb | test so zapojením ako v produkcii |
| ESLint zmenených súborov | žiadne nové hlásenia; tri upravené súbory majú rovnaké hlásenia ako na `main` | porovnanie s `main` |
| Skúšobné pokazenia | 29 pri implementácii (server 14, stránky 15) a 1 po kontrole (token v logu), všetky odhalené; opravy po kontrole najprv zlyhali v teste; súbory obnovené zhodne | test so zapojením ako v produkcii |
| Skutočný backend (gunicorn, `DEBUG=False`) + `next start` + Chromium (počítač, emulovaný iPhone 13) | 23 z 23 kontrol; staré aj nové tvary odkazov, zmena fragmentu, obnova, zmazanie | prehliadač |
| Logy gunicornu a Next, obálky Sentry (server aj frontend), konečný kód | tokeny 0 (64 obálok servera, 26 z prehliadača); `Referer` v obálkach 0; pri prvom behu bez maskovania 11 z 23 obálok s tokenom | prehliadač |
| Snímky (sk mobil, en počítač) | stav „Účet už je overený“ a formulár obnovy sú zarovnané, vodorovné pretečenie 0 px | prehliadač |
| E2E `reset-password-colors.spec.ts` | 2 z 2 v Chromiu (nie WebKit) | prehliadač |
| Fragment a `hashchange` v Safari na iPhone | **neoverené** | ručný test |

Celé sady, build aj beh v prehliadači bežali na konečnom kóde (po úpravách z nezávislej kontroly). Dokumenty, ktoré prehliadač
načítal zo starého tvaru odkazu, token v adrese majú (to mení až F2); volania API a `Referer` nie.

### 13.6 Nezávislá kontrola opravy

Čistý subagent dostal hotovú opravu, schválený návrh a pravidlá; v repozitári nič nemenil. Kritickú ani vysokú chybu nenašiel.
Každú pripomienku som overil sám:

| Pripomienka | Overenie | Záver |
| --- | --- | --- |
| Starý odkaz obnovy a klik na tlačidlo na stránke pošle serveru Next hlavičku `next-router-state-tree` s tokenom; serverový Sentry by ju uložil (stredná) | prehliadač: token v hlavičke pri 40 zo 40 navigácií; dnes ju Sentry neukladá, lebo serverový Sentry frontendu nebeží (nález 511); so skutočným serverovým SDK mimo aplikácie bol token v `request.headers` aj v atribúte trace | opravené: maskovanie ju zahodí (test najprv zlyhal) |
| Osamotený surogát v tokene vráti na nových cestách 500 (nízka) | test: 500 | opravené: 400 `reset_link_invalid` |
| Nový frontend so starým backendom: obnova hesla 404 (nízka) | na `main` nové cesty nie sú (čítaním kódu) | postup nasadenia v 13.8 |
| Maskovanie prepisovalo aj názov súboru stránky (`%5Btoken%5D`), čo kazí zdrojové mapy v Sentry (kozmetická) | test: prepísal | opravené |
| Test logu nevedel zlyhať, chýbali dva prípady (nízka) | čítaním; po pokazení kódu pôvodný test prešiel by | nahradený testom nad všetkými loggermi (pokazením overený), prípady doplnené |
| Prihlásený účet A otvorí odkaz účtu B: stránka sa znovu načíta a ukáže „Účet už je overený“ (kozmetická) | čítaním kódu: len pri prepnutí účtu, overenie neprihláseného sa nenačítava | ponechané, hlásenie je pravdivé |

Veci, ktoré boli v kóde už pred F1: odkazy v starom tvare v logoch (F2), staré cesty API (F3), 500 pri tele, ktoré nie je objekt
(nález 510), prihlásenie cez cudzí overovací odkaz (nález 512), obnova hesla bez auditného záznamu (nález 513), surogát v hesle a
ladiace trasovanie OAuth (`poznamky.md`).

### 13.7 Porovnanie so schváleným návrhom (časť 7)

| Bod návrhu F1 | Stav |
| --- | --- |
| 1. token z fragmentu aj zo starých tvarov, stránka `/reset-password` | splnené |
| 2. POST s tokenom v tele, CSRF, rovnaké limity, zlé telo a typy 400 | splnené; chýbajúce alebo nie textové heslo vracia `password_required` |
| 3. nové načítanie pri `hashchange`, fragment sa neodstraňuje | splnené |
| 4. „už overené“ bez `user`, overený účet sa neprihlási (R175) | splnené |
| 5. maskovanie v celej udalosti Sentry na serveri aj frontende | splnené |
| 6. `Referrer-Policy: strict-origin`, formát logov bez zmeny | splnené |
| Navyše | `logClientError` namiesto `console.error`; úprava E2E testu (výnimka) |

Jedna oprava môjho tvrdenia z R174: „bez výpadku“ platí pre odkazy, nie pre každú sekundu nasadenia. Ak sa nový frontend spustí skôr
ako nový backend, stránka obnovy hesla krátko ukáže „Neplatný odkaz“ a po dobehnutí backendu stačí stránku obnoviť. Záložnú cestu cez
staré volania som nepridal, token by sa znova posielal v adrese.

### 13.8 Bezpečnostný audit a zostávajúce riziká

Nové cesty sú verejné ako staré (bez prihlásenia); oprávnením je token z e-mailu viazaný na jeden účet (cudzie `uid` s cudzím tokenom
neprejde). Vstupy sa overujú na typ, dotazy idú cez ORM, limity sú spoločné so starými cestami a CSRF je v produkcii vynútený. Zmena
hesla sa do auditného logu nezapisuje (ani predtým, nález 513); aplikačný log zapíše len vetu o úspechu (e-mail iba pri `DEBUG`),
token nikdy.

**Nasadenie:** po zlúčení počkaj, kým na Railway nabehne backend aj frontend. Kým beží starý backend s novým frontendom, obnova hesla
ukáže „Neplatný odkaz“ (stačí potom stránku obnoviť). Backend nevracaj samostatne na staršiu verziu; vracajú sa obe služby spolu.

| Riziko | Závažnosť | Opatrenie |
| --- | --- | --- |
| Do F2 ide token z odkazu na server už pri načítaní stránky (prípadný log okraja Railway) | stredná | F2 hneď po tvojom ručnom teste |
| Token je v histórii prehliadača, vidia ho rozšírenia a ostáva v archíve Resend, a to aj po F2 (fragment sa z adresy neodstraňuje) | nízka (platí krátko) | obmedzuje ho platnosť tokenu |
| Staré cesty API a `GET /api/auth/verify-email/` ostávajú (otvorené staré karty) | nízka | F3 po lehote obnovy hesla |
| Už zapísané logy a transakcie Sentry obsahujú tokeny | nízka (prístup máš len ty; tokeny dnes platia najviac 48 hodín) | časť 13.9 |
| Či okraj Railway zapisuje cesty a parametre, ostáva neoverené | nízka (logy 7 dní, prístup máš len ty) | F2 |
| Safari na iPhone: fragment a `hashchange` | nízka | ručný test, krok 51 |
| Mimo rozsahu: tri verejné koncové body padajú na 500 pri tele, ktoré nie je objekt | nízka | nález 510 |
| Overovací odkaz prihlási toho, kto ho otvorí, do cudzieho neovereného účtu | vysoká (treba podvod) | nález 512, PRED NASADENÍM (R177) |
| Sentry frontendu nebeží vôbec (chýba `NEXT_PUBLIC_SENTRY_DSN`, server a edge sa nenačítajú) | stredná (chyby frontendu nikto neuvidí) | nález 511, úloha N11 |
| Obnova hesla nemá auditný záznam | stredná | nález 513 |
| Ladiace trasovanie bolo v produkcii zapnuté a ukladá do prehliadača adresu s tokenom | stredná, kým sa nevypne; uložené záznamy ostanú | vypneš ho pred zlúčením (13.12); kód a záznamy: nález 514 (R178) |

### 13.9 Už existujúce záznamy: riziko a opatrenia

Pred F1 sa tokeny zapisovali do prístupového logu Backend-http (cesta obnovy hesla, `?token=` pri overení e-mailu cez `GET`,
hlavička `Referer`), do konzoly `django.request` a do Sentry, prípadne do logu okraja Railway a do archívu e-mailov v Resend.
V Sentry ich niesli transakcie (a niesla by ich aj chyba pri obnove hesla; za 14 dní si žiadnu nenašiel), hoci názov
transakcie ukazoval zástupné hodnoty (13.12). Heslá ani e-maily sa v pokuse do Sentry nedostali (telo požiadavky ani lokálne
premenné sa neposielajú). Záznamy F1 nemaže.

- **Platnosť tokenov** (kedy sa dajú zneužiť): overovací a zmazávací 48 hodín od vydania (overovací len pre neoverený účet;
  F1: overený účet už neprihlási ani nevráti údaje; zmazávací len účty cez Google, po použití zanikne). Odkaz na obnovu hesla
  platí `PASSWORD_RESET_TIMEOUT` od vydania a zanikne aj zmenou hesla; Django pri overení použije aktuálnu hodnotu premennej,
  takže jej zmena sa týka aj už vydaných odkazov. Najdlhšia platnosť je dlhšia z hodnôt 48 hodín a `PASSWORD_RESET_TIMEOUT`.
  Premenná nie je nastavená (24 hodín, tvoja kontrola), takže dnes je to 48 hodín.
- **Uchovávanie záznamov** je iná lehota a s platnosťou nesúvisí: Railway drží logy 7 dní (Hobby, tvoja kontrola); Sentry podľa
  plánu (chyby 30 alebo 90 dní) a Resend obsah e-mailov približne 30 dní (verejná dokumentácia, na tvojich účtoch neoverené).
  Záznam teda môže byť vidieť aj po tom, čo token prestal platiť.
- **Logy backendu** prestávajú dostávať nové tokeny nasadením F1, okrem otvorených starých kariet na starých cestách (F3).
  **Okraj Railway** (ak cesty zapisuje) ich dostáva pri otvorení odkazu až do F2, lebo e-maily majú zatiaľ starý tvar.
- **Nič nemazať a žiadne tokeny hromadne nezneplatňovať** (R178). Prístup k Railway, Resend a Sentry máš len ty a tokeny vydané
  pred nasadením F1 prestanú platiť najneskôr 48 hodín po ňom (pri dnešnej hodnote `PASSWORD_RESET_TIMEOUT`). Zneplatnenie by
  ľuďom pokazilo platné odkazy bez merateľného zisku.
- **Keby prístup dostal niekto cudzí:** incident hneď: odobrať prístup, zmeniť heslá k službám a skontrolovať nezvyčajné obnovy
  hesla a zmazania účtov. Nepoužité overovacie a zmazávacie tokeny sa dajú zneplatniť zápisom do databázy (urobím len po tvojom
  schválení); obnovu hesla stačí nechať vypršať. Meniť `SECRET_KEY` neodporúčam, odhlásilo by všetkých.
- **Voliteľné, mení záznamy alebo nastavenie, bez schválenia nerobím:** v Sentry čistiť staré udalosti alebo zapnúť pravidlo na
  čistenie `token` na strane servera. Nové udalosti už maskuje kód.

### 13.10 Ručný test

Krok 51 v `sablony/dymovy_test.md` (po zlúčení a nasadení F1). F2 nezačínam, kým ho neuvidím prejsť a neschváliš pokračovanie.

### 13.11 Kontrola po sebe (R103)

1. Cesta používateľa pred kódom: odkaz z e-mailu, stránka, volanie, log a Sentry (časti 4 a 7).
2. Nové texty „Účet už je overený“ sú testované so skutočným `LanguageProvider` a uloženým jazykom vo všetkých šiestich jazykoch.
3. Prehliadač: Chromium, počítač aj emulovaný iPhone, slovenčina a angličtina, skutočný backend lokálne. Nenahrádza skutočný iPhone.
4. Kroky ručného testu (krok 51) som prešiel proti kódu a textom.
5. Hraničné vstupy: prázdne, medzery, zlé typy, telo, ktoré nie je objekt, oba tvary naraz, deaktivovaný účet, limit, zmena fragmentu.
   Rovnaký vzor: token v adrese inde na frontende nenájdený (po kontrole: strom smerovača Next ho niesol v hlavičke, maskovanie ho
   zahodí); telo, ktoré nie je objekt: nájdené aj inde (nález 510, neopravované).
6. Vlastný diff porovnaný so schváleným návrhom (13.7).
7. Spôsob overenia je v tabuľkách 13.2 a 13.5.

### 13.12 Vyhodnotenie po tvojej kontrole nastavení (1. 1. 2027)

**Ktoré polia Sentry niesli token.** Pokus: backend z `main` a z vetvy K104 pod gunicornom, vzorkovanie stôp vynútené na 100 %,
miestny zberač namiesto Sentry, vymyslené účty, volania s `Referer` ako z prehliadača (na vetve aj dve nové cesty). Vypisovali
sa iba názvy polí a počty.

| | `main` (dnešná produkcia) | K104 |
| --- | --- | --- |
| transakcie s tokenom | 5 zo 7 | 0 z 9 |
| chybové udalosti s tokenom | 1 zo 4 (zlyhaná obnova hesla) | 0 z 5 |
| polia s tokenom | `request.headers.Referer` (všetky štyri toky), `request.url` (obnova hesla) | žiadne |
| heslo alebo e-mail účtu v obálke | 0 z 11 obálok | 0 z 15 obálok |

Názov transakcie so zástupkami teda neznamená, že udalosť token neniesla. V tvojom Sentry som to neoveril: vidno to v detaile
transakcie (Request: URL a hlavička `Referer`); či ich Sentry sám nezamaskoval, odtiaľto neviem.

**Diagnostika `NEXT_PUBLIC_OAUTH_TRACE`.**

- **Čo zapisuje** (`frontend/src/lib/api.ts`, čítaním kódu): pri každom načítaní stránky celú adresu; ďalej metódu, adresu API
  a stavový kód pri volaniach prihlásenia, obnovy relácie a opakovaní po chybe CSRF a kroky Google prihlásenia. Heslá, telá
  požiadaviek ani cookies nezapisuje.
- **Kam:** `localStorage` zariadenia (`__oauth_trace_v1__`, najviac 400 záznamov); na server sa neposiela. Prečíta ho skript na
  tej istej doméne, rozšírenie prehliadača alebo ten, kto má zariadenie.
- **Token** (prehliadač, miestny build so zapnutou premennou): je v uloženej adrese pri všetkých štyroch tvaroch odkazu vrátane
  nového s fragmentom a ostáva po prechode na inú stránku. F1 ani F2 to nemenia.
- **Odporúčanie: vypnúť.** Railway → Frontend → Variables → zmazať `NEXT_PUBLIC_OAUTH_TRACE` a Frontend nasadiť nanovo
  (hodnota sa vkladá pri builde). Mimo behu Playwrightu; najlepšie pred zlúčením K104. Kontrola: v súkromnom okne otvor
  prihlasovaciu stránku a `window.__OAUTH_TRACE__` v konzole vráti `undefined`. E2E testy premennú nepoužívajú.
- **Čo ostane:** záznamy, ktoré už v prehliadačoch sú; tokeny v nich prestanú platiť po lehotách z 13.9. Ich zmazanie
  (`localStorage.removeItem` pri načítaní aplikácie, aj po odstránení diagnostiky) a úpravu kódu rieši nález 514.
- **Rozhodnutie (R178):** premennú vypneš na Railway pred zlúčením; kód a uložené záznamy pôjdu do samostatnej dávky.
- Serverová premenná `OAUTH_TRACE` na Backende je samostatná; podľa kódu tokeny z e-mailov nezapisuje.

**Pripravenosť F1:** kód ani testy sa po tvojej kontrole nemenili. PR #388 je otvorené; dve pripomienky CodeRabbitu
k dokumentácii (platnosť tokenov podľa `PASSWORD_RESET_TIMEOUT`, popis nálezu 508) sú opravené vo vetve. Pred zlúčením vypni
`NEXT_PUBLIC_OAUTH_TRACE`; po nasadení nasleduje ručný test, krok 51. Safari na iPhone a správanie okraja Railway ostávajú
neoverené.

### 13.13 Zlúčenie, nasadenie a ručný test F1 (2. 1. 2027)

PR [#388](https://github.com/toon2301/svap/pull/388) zlúčený 1. 1. 2027 o 22:23 UTC (merge `b271e901`); CI na zlučovacom commite
zelené (`checks`, `backend-postgres`). Majiteľ hlási úspešné nasadenie.

Ručný test, krok 51 (správa majiteľa 2. 1. 2027):

| Časť | Výsledok |
| --- | --- |
| nasadenie backendu a frontendu | prešlo |
| registrácia a overenie účtu na skutočnom iPhone vrátane opakovaného použitia odkazu | prešlo |
| starší nepoužitý overovací odkaz po overení novším (počítač) | prešlo |
| obnova hesla na počítači vrátane opakovaného použitia odkazu | prešlo |
| obnova hesla na iPhone vrátane opakovaného použitia odkazu | prešlo |
| nový tvar odkazu na obnovu hesla s fragmentom (počítač) | prešlo; začiatočný problém s prihlásením bol zámenou testovacích účtov |
| zmazanie testovacieho účtu B | prešlo |
| logy Backend-http na Railway | prešlo: kontrolované požiadavky bez tokenov, `Referer` očistený, `?token=` ani `password-reset-verify/` sa nenašli |
| zmazanie účtu cez Google (nepovinné) | nevykonané |

Nález 508 ostáva otvorený (F2, F3).

Diagnostika (nález 514), vykonané opatrenie: majiteľ odstránil z Railway premennú `NEXT_PUBLIC_OAUTH_TRACE`, Frontend úspešne
nasadil a v konzole prihlasovacej stránky aj nástenky overil, že `window.__OAUTH_TRACE__` je `undefined`. Trvalá oprava a uložené
záznamy ostávajú v náleze 514.

Pozorovanie pri prihlasovaní (503, 401, COOP) je rozobraté v `poznamky.md`; dôkaz samostatnej chyby sa nenašiel.
