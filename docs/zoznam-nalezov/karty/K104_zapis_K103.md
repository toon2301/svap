# K104 – uzavretie K103, Matt Pocock Skills a návrh ďalšej dávky (1. 1. 2027)

Vetva `K104` z `main` `cf059e21` (po PR #387). Aplikačný kód, migrácie, pravidlá ani nastavenia sa nemenili a nič sa neinštalovalo:
vo vetve je zoznam a táto karta.

## 1. Uzavretie K103

PR #387 bol zlúčený 1. 1. 2027 o 15:12 UTC a nasadený na Railway (správa majiteľa). Ručný test kroku 50 prešiel vo všetkých 12
bodoch na iPhone a na počítači (dátum testu neuvedený), bez nových nálezov. Zapísané k 504, 507, 506, 503 a 505; nález 500 ručný
test nevyžadoval (R130). Zápis: commit `aeb5b165`.

## 2. Stav zoznamu po zápise

Po uzavretí K103: 508 nálezov, otvorené HNEĎ 0, PRED 22, PO 151, hotové 300. Po mapovaní v tomto kole pribudol nález 509 (PRED 23)
a štyri otvorené otázky R173 až R176 (časť 10). Na ručný test stále čakajú **424, 425 a 427** (dávka K84). Ďalšie voľné: nález 510,
rozhodnutie R177, dávka K105.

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

### 3.5 Návrh začlenenia (nezapísaný, čaká na schválenie)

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
nastaví nové heslo (do 24 hodín), vstúpi do neovereného účtu alebo účet zmaže (do 48 hodín).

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

**F3 (neskôr, najskôr po `PASSWORD_RESET_TIMEOUT` od F2):** zmazať staré API cesty a `GET /api/auth/verify-email/` (token v adrese,
cez `GET` vydáva cookies), potom aj starú stránku `[uidb64]/[token]`.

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

Po odpovediach ich zapíšem (`zapis.py rozhodnutie`), upravím frontu a skupinu 508 a až potom začnem meniť kód či pravidlá.

Od teba ešte potrebujem (nie sú to rozhodnutia):

- ručný test 424, 425 a 427 (K84),
- pred opravou 508: pozrieť na Railway hodnotu `PASSWORD_RESET_TIMEOUT`, v Resend sledovanie kliknutí a kto má prístup k logom a Sentry,
- OW-06 podľa postupu z K102.

## 11. Kontrola po sebe (R103)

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

- `build.py --check` prešiel; testy zoznamu 767 prešlo, 1 preskočený.
- Testy aplikácie som nespúšťal, aplikačný kód sa nemenil.
- Vetva `K104` je nahraná bez PR; čaká na R173 až R176.
