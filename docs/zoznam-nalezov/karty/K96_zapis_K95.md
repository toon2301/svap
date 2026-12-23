# K96 – zápis K95 a návrh ďalšieho kola

## 1. Zápis zlúčenia K95 (PR #379)

`main` je na `0f22216d` (zlúčené 23. 12. 2026 o 05:23 UTC, správa majiteľa: nasadené na Railway, všetkých päť služieb na
`0f22216d`). Nálezy 14, 457, 304 a 461 označené ako zlúčené (`zapis.py zlucene --vetva K95 --pr '#379' --merge 0f22216d`).

## 2. Ručný test kroku 42 (správa majiteľa, 23. 12. 2026)

| Položka | Zariadenie | Výsledok |
| --- | --- | --- |
| OW-17 (panel vyhľadávania, otočenie karty) | počítač | PREŠIEL – otočenie na prvé kliknutie, zatvorenie panela, Escape, označovanie textu aj prepínanie panelov v poriadku |
| Nález 14 (šípka v konverzácii) | iPhone Safari | PREŠIEL – všetky tri cesty (zoznam Správ, profil/160, priamy odkaz) |
| Nález 266 (politika S3 bucketu) | konzola AWS | zatiaľ nevykonaná, ostáva otvorená |

Žiadne nové nálezy z testovania. Zapísané `rucny-test --vetva K95 --nalezy 14 --vysledok prešiel`; OW-17 zatvorené ručne v
registri (nie je číslovaný nález). Nálezy 457 a 304 sa cez `rucny-test` nezapisujú (R130, bez viditeľnej zmeny pre 304;
457 len automaticky overené). Nález 266 ostáva otvorený, čaká na kontrolu majiteľa v AWS – nie je súčasťou tohto návrhu,
lebo ju nemôže urobiť agent.

## 3. Nový nález 463 a rozhodnutie R146

Karta K95 (časť 9) odporučila pri plánovaní K96 povýšiť poznámku o hrubom triedení straty prihlásenia na samostatný nález
a rozhodnutie R145 (3. kolo kontroly PR 379) výslovne žiadalo spojiť ju s oknom pri zápise nového hľadania „ako jednu
spoločnú medzikartovú synchronizáciu“. Zapísané ako **nález 463** (skupina P, balík „Bezpečnosť a produkčná odolnosť“,
stredný dopad, zložitosť L) s otázkou **R146** (podrobnosti v časti 4.5).

## 4. Mapovanie kandidátov na K96 (zrozumiteľné vysvetlenie, bez zmeny aplikačného kódu)

Všetky podrobné analýzy (dôkazy, súbor:riadok, možnosti A/B/C) sú už zapísané v `zaznamy_nove_02.py` a `zaznamy_nove_03.py`
z mapovania počas K95 – tu len zhrnutie pre rozhodnutie, nejde o novú analýzu (R122).

### 4.1 Nález 458 – Späť po zmazaní konverzácie/skupiny/žiadosti (PRED, stredný · M)

Keď zmažeš konverzáciu, opustíš alebo zmažeš skupinu, alebo zmažeš žiadosť o správu, tlačidlo Späť v prehliadači ťa vráti
na adresu práve zmazanej konverzácie namiesto na predchádzajúcu stránku. Je to presne ten istý druh chyby, ktorý opravil
nález 14 – len na štyroch ďalších miestach (`useConversationActionsController.ts:184`, `ConversationDetail.tsx:551`,
`ConversationsList.tsx:354` a `:394`), ktoré nález 14 nepokryl. Čo sa po takom Späť reálne zobrazí, nebolo overené v
prehliadači.

Otázka (R93): (A) len zapísať, rozhodnúť neskôr; (B) opraviť len jedno miesto (`useConversationActionsController.ts`,
súbor pod limitom); (C) opraviť všetky štyri vrátane dvoch výnimiek z limitu 500 riadkov. Odporúčam B – najmenšie riziko,
rieši najčastejší prípad (zmazanie konverzácie z jej ponuky), a C by pridalo dve výnimky z limitu za cenu troch
zriedkavých ciest (skupina, žiadosť, zoznam).

### 4.2 Nález 459 – push upozornenia prežijú odhlásenie aj obnovu hesla (PO, stredný · M)

Keď sa odhlásiš alebo si obnovíš heslo (napríklad po úniku hesla), zariadenie môže ďalej dostávať upozornenia „Nová
správa“ pre ten istý účet, kým odber push sám nezanikne. Doplnková analýza (na žiadosť majiteľa pri K95) potvrdila, že
obsah upozornenia neprezradí nič súkromné – len že „niektorý“ účet na zariadení dostal správu a kedy; to je signál, nie
únik dát. Napriek tomu by odber po odhlásení alebo obnove hesla nemal zostať aktívny.

Otázka (R93): (A) frontend zruší odber pri odhlásení aj backend zmaže všetky odbery pri obnove hesla; (B) len backend
(odbery sa mažú pri `logout_view` aj pri obnove hesla, bez zásahu do frontendu); (C) ponechať a zdokumentovať.
Odporúčam B – jedno miesto pravdy na serveri, funguje aj keď sa odhlásenie z prehliadača nedokončí; treba len rozlíšiť
odber aktuálneho zariadenia od ostatných zariadení toho istého účtu.

### 4.3 Nález 460 – tabuľky prihlasovacích tokenov sa nikdy nečistia (PO, stredný · S)

Databázové tabuľky `OutstandingToken` a `BlacklistedToken` (knižnica `simplejwt`) rastú bez hranice – každé prihlásenie
aj obnovenie tokenu pridá riadok, ktorý po vypršaní nikto nezmaže. Teraz to nikomu nič nespomaľuje, no o pár mesiacov to
zväčší databázu aj zálohy. Oprava je malá a bez vlastného kódu na mazanie: denná úloha Celery podľa vzoru, ktorý už v
projekte existuje (`purge_old_bug_reports_task`), zavolá hotový príkaz `flushexpiredtokens`.

Nejde o A/B/C voľbu, ale o jednu technickú otázku: **beží na Railway plánovač Celery** (aby úloha mala kde bežať), alebo
treba iný spôsob spúšťania? Ak áno, navrhujem pridať úlohu rovno do K96 (R93-Samostatnosť, bez zmeny správania pre
používateľa). Ak nie je jasné, zistím to pri implementácii a prípadne sa opýtam znova.

### 4.4 Nález 462 – rozpísaný registračný formulár ostáva v prehliadači bez limitu (PO, nízky · S)

Keď niekto na zdieľanom počítači začne vypĺňať registráciu (meno, e-mail, firma, web – heslo nikdy) a odíde bez
dokončenia, tieto údaje ostanú uložené v prehliadači navždy; ďalší človek na tom istom počítači ich uvidí predvyplnené,
ak otvorí registráciu znova.

Otázka (R93): (A) koncept dostane časovú značku a po limite (napríklad 24 hodín) sa zahodí; (B) neukladať meno,
priezvisko a e-mail, len nezávislé polia; (C) ponechať a zdokumentovať. Odporúčam A – zachová funkciu (rozpísaný
formulár sa dá dokončiť neskôr) a zároveň obmedzí, ako dlho údaje v prehliadači ostanú.

### 4.5 Nález 463 – medzikartová synchronizácia straty prihlásenia (PRED, stredný · L) – otázka R146

Pri krátkom výpadku (napríklad prechodná chyba servera) si aplikácia môže nesprávne vyložiť, že si stratil prihlásenie,
hoci tvoja relácia je v poriadku: na chvíľu ťa to odhlási naoko (kým sa pri ďalšej akcii znova neoverí) a zmaže históriu
hľadaní. Príčina sú tri miesta, ktoré takú chybu berú príliš doslovne (zdieľaný príznak obnovy v prehliadači, server mení
každú chybu pri overení na „neprihlásený“, a kontrola po neúspešnej obnove berie akékoľvek zlyhanie za definitívnu
stratu) – v Chromiu to bolo vynútene zopakované, mimo testu to pozorované nebolo. K tomu súvisiace, menšie okno: druhá
otvorená karta môže po vymazaní histórie kľúč na chvíľu znova vytvoriť, ak odpoveď na hľadanie z pred stratou prihlásenia
príde neskoro.

Toto je najzložitejší a najrizikovejší kandidát kola (zasahuje `api.ts`, `AuthContext.tsx` aj `useSearchApi.tsx`,
zložitosť L). Otázka R146 (A/B/C, podrobne zapísaná pri náleze): (A) riešiť v K96 s nezávislou kontrolou R136 pred
implementáciou; (B) odložiť na samostatné neskoršie kolo, podobne ako nálezy 454 až 456 pri K94; (C) ponechať natrvalo.
Agent odporúča medzi A a B podľa toho, koľko ďalších PRED NASADENÍM opráv K96 už aj tak má (najmä 458) – rozhodnutie
necháva na majiteľovi.

## 5. Návrh rozsahu K96 (čaká na schválenie majiteľa)

Poradie podľa `POSTUP.md`, časť 7 (skupina PRED pred PO, v rámci skupiny vyšší dopad a nižšia zložitosť skôr) a podľa
rizika/nákladov:

| Poradie | Nález | Skupina | Dopad · zložitosť | Poznámka |
| --- | --- | --- | --- | --- |
| 1 | 458 | PRED | stredný · M | variant B (odporúčanie) – izolovaná zmena, rovnaký vzor ako opravený nález 14 |
| 2 | 460 | PO | stredný · S | najrýchlejšie, bez viditeľnej zmeny, ručný test netreba (R130) |
| 3 | 462 | PO | nízky · S | malé, nezávislé od ostatných |
| 4 | 459 | PO | stredný · M | variant B (odporúčanie) – zasahuje push odbery, väčší dosah testov |
| 5 | 463 | PRED | stredný · L | len ak R146 = A; inak sa presúva mimo K96 (zapísané, odložené) |

Všetkých päť nálezov je vzájomne nezávislých (žiadne spoločné súbory ani poradie opráv), takže spojenie 458, 460, 462 a
459 do jedného kola K96 je bezpečné a efektívne. Nález 463 (ak R146 = A) odporúčam zaradiť do K96 až ako poslednú časť,
po nezávislej kontrole R136 jeho návrhu opravy – je výrazne zložitejší než zvyšné štyri a dotýka sa základného toku
prihlásenia, takže netreba ho miešať s rýchlejšími opravami skôr, než má návrh kontrolu. Nález 266 (kontrola S3 bucketu)
nie je súčasťou K96 – čaká na kontrolu majiteľa v konzole AWS, nie na kód.

## 6. Plán testovania

- **458:** Jest s históriou `jsdom` (dĺžka histórie, Späť nevráti na zmazanú konverzáciu), skúšobné pokazenie (`push`
  namiesto `replace`), kontrola v Chromiu na mobilnej šírke (zmazať konverzáciu, potom Späť). Ručný test: áno (mení, čo
  používateľ vidí pri bežnej akcii), doplní sa do `dymovy_test.md` pri zápise dávky.
- **460:** backend test (úloha zmaže vypršané `OutstandingToken`/`BlacklistedToken`, nevypršané ostanú, obnova platným
  tokenom po behu funguje), skúšobné pokazenie (zmazanie aj nevypršaných). Ručný test: nie (R130, bez viditeľnej zmeny).
- **462:** Jest (starší koncept po limite sa nenačíta a zmaže, čerstvý sa načíta, heslá sa nikdy neukladajú), skúšobné
  pokazenie (vynechaný limit). Ručný test: pravdepodobne nie (R130 – zmena len predlžuje/skracuje životnosť konceptu v
  prehliadači), potvrdí sa pri zápise dávky.
- **459:** backend testy (odber zmizne po odhlásení aj po obnove hesla, odber iného používateľa ostane, odber iného
  zariadenia toho istého účtu ostane pri odhlásení z jedného zariadenia), skúšobné pokazenie (vynechané mazanie). Ručný
  test na skutočnom iPhone (push v nainštalovanej PWA) odporúčam ako voliteľný, nie povinný – signál sa dá overiť aj bez
  neho (backend testy pokrývajú mazanie odberu).
- **463 (ak R146 = A):** pred testami nezávislá kontrola R136 samotného návrhu opravy. Potom Jest (`api.ts`,
  `AuthContext.tsx`, `useSearchApi.tsx`) so simulovaným 503 aj sieťovou chybou pri obnove aj pri `/auth/me/`, skúšobné
  pokazenie, kontrola v Chromiu s dvoma kartami (scenár z K95 aj zápis po vymazaní). Ručný test: pravdepodobne nie (R130
  – ide o zriedkavú chybovú vetvu, nie bežné správanie), potvrdí sa pri zápise dávky.

Dopad na E2E: žiadny známy pre 459, 460 a 462. Pre 458 aj 463 ide o zmenu blízko prihlasovania/histórie – Codex posúdi
pri zápise popisu vetvy pod „Dopad na E2E“, ak sa K96 schváli.

## 7. Čaká na majiteľa

Implementácia nezačala (kód sa nemení, kým nepríde schválenie). Otvorené otázky R93 pred opravou: nález 458 (A/B/C),
nález 459 (A/B/C), nález 460 (beží plánovač Celery na Railway, alebo inak), nález 462 (A/B/C) a R146 pre nález 463
(A/B/C). Nález 266 čaká na kontrolu majiteľa v AWS, mimo rozsahu K96.

## 8. Spoločný návrh pre 459, 464 a 465 po kontrole R136 (23. 12. 2026) – schválený (R148), výsledok v časti 9

Nahrádza návrh pre 459 z častí 4.2, 5 a 6. Majiteľ schválil smer 459 (R147), implementáciu ešte nie; kód sa nemenil. Kontrolu
R136 urobil čistý subagent (len čítanie) a dal 11 pripomienok; overené v kóde a v nainštalovanej knižnici `simplejwt` a
zapracované. Nález 466 (odhlásenie pri výpadku siete) je mimo K96.

### 8.1 Odhlásenie s vypršaným tokenom (464)

- `logout_view`: `authentication_classes([])` a `AllowAny`; totožnosť len z platnej refresh cookie; cookies sa zmažú vždy; CSRF
  stráži middleware; vetva `logout_failed` ostáva; počet požiadaviek sa neobmedzuje (429 by cookies v prehliadači nechalo).
- Mení sa kontrakt: anonymné odhlásenie vráti 200 namiesto 401.

### 8.2 Zmazaný a deaktivovaný účet (465)

- Pri anonymizácii zmazať odbery účtu; vo výbere na doručenie vyžadovať `user__is_active=True`; bez migrácie; pri deaktivácii
  riadky ostávajú.

### 8.3 Server pre 459

- Odhlásenie: po zneplatnení tokenu zmazať riadok podľa `push_endpoint` z tela. Telo čítať a overiť vo vlastnom `try`
  (`WebPushSubscriptionDeleteSerializer`); chyba nikdy nezabráni zmazaniu cookies.
- Registrácia: povinné `expected_user_id`, ktoré musí sedieť s `request.user`; refresh cookie musí byť platná (nie je na
  blackliste v databáze) a patriť tomu istému účtu (`str(token["user_id"])`). Inak 403 `push_session_mismatch` a nič sa
  nezapíše. Po zápise sa token overí znova; pri zlyhaní sa riadok zmaže a vráti sa 403.
- Zápisy ostávajú samostatné, bez spoločného `atomic()`, inak by súbežná registrácia zneplatnenie nevidela.
- Obnova hesla: po `blacklist_user_tokens` zmazať všetky odbery účtu, best-effort, nikdy 500.
- Predvoľba upozornení sa nikde nemení.

### 8.4 Frontend pre 459

- Odhlásenie (logika v `pushBrowser.ts`, v `AuthContext.tsx` len volanie): zapne príznak prebiehajúceho odhlásenia, prečíta
  existujúci odber (`getRegistration`, service worker sa neregistruje) a spustí lokálne `unsubscribe()`, najviac asi 2,5 s;
  `push_endpoint` ide v oboch pokusoch o POST, bez odberu sa posiela `{}`; po odpovedi ešte jedno lokálne zrušenie.
- Súhlas na účet v tomto zariadení (`localStorage` podľa id účtu): vznikne po úspešnom výslovnom zapnutí, zmaže sa pri
  výslovnom vypnutí, odhlásenie ho ponechá.
- Jedna funkcia registrácie pre prihlásenie aj Nastavenia: pred `subscribe()` aj pred POST overí `getCurrentAccountId()` a
  príznak odhlásenia a pri zmene nič neposiela ani neruší; naraz beží len jedna; na 403 `push_session_mismatch` raz
  `ensureSessionRefreshed()` a jeden opakovaný pokus; chyby cez `logClientError` (bez textu odpovede).
- Po štarte a prihlásení (malý komponent v `ClientComponents.tsx`): bez podpory, povolenia alebo súhlasu neposiela nič; so
  súhlasom načíta predvoľbu a pri „Zapnuté“ zaregistruje (aj existujúci odber, tým obnoví riadok po obnove hesla); pri udalosti
  `online` najviac 3 pokusy, bez časovačov. Pre účet so súhlasom je to pri štarte jedno čítanie a jeden zápis.
- Automatická registrácia v Nastaveniach sa viaže na ten istý súhlas.
- Súbory nad 500 riadkov sa nemenia.

### 8.5 Na rozhodnutie majiteľa

1. Odbery zapnuté pred touto zmenou nemajú súhlas v zariadení: po prvom odhlásení alebo obnove hesla sa samy neobnovia a treba
   raz ťuknúť na „Zapnuté“. Odporúčanie: prijať. Alternatíva (ak appku so zapnutým push už používajú ľudia): server pri
   odhlásení vráti, komu zmazaný odber patril, a prehliadač mu súhlas doplní – viac kódu.
2. Zapnutie push na účte bez súhlasu (napríklad druhý účet na zdieľanom zariadení): (a) bez zmeny vzhľadu – vidí vybrané
   „Zapnuté“ a hlášku, že prehliadač nie je zaregistrovaný, a registráciu spustí ťuknutie na „Zapnuté“ (odporúčanie);
   (b) viditeľné tlačidlo – nový prvok (R49) a 6 prekladov.
3. Anonymné odhlásenie 200 namiesto 401 (úprava očakávania v `test_auth_session_contract.py:57`).

Dôsledok: zariadenie, na ktorom používateľ push vypol, sa po zapnutí na inom zariadení samo neobnoví (dnes ho obnoví otvorenie
Nastavení upozornení).

### 8.6 Testy

- Backend: vypršaný prístupový a platný obnovovací token → 200, cookies preč, token na blackliste; bez CSRF 403; bez cookies
  200; neplatné telo → aj tak 200 a zmazané cookies; maže sa len vlastný riadok tohto zariadenia (cudzí účet a iné zariadenie
  ostanú); registrácia s chýbajúcou, zneplatnenou alebo cudzou cookie a s nesediacim id → 403 bez zápisu; súbeh (odhlásenie aj
  obnova hesla medzi kontrolou a zápisom) → riadok neostane; obnova hesla maže len daný účet a vráti 200 aj pri chybe mazania;
  anonymizácia maže odbery; deaktivovanému účtu (`save()` aj `queryset.update()`) sa nedoručuje.
- Jest: `push_endpoint` v oboch pokusoch a `{}` bez odberu; visiace `getRegistration` neblokuje odhlásenie; bez súhlasu alebo
  podpory žiadne požiadavky; pri „Vypnuté“ sa neregistruje; po začatom odhlásení alebo zmene účtu neodíde POST; jedno
  opakovanie po 403; najviac 3 pokusy pri `online`.
- Úpravy existujúcich testov pre nový kontrakt (nie zmäkčenie): `test_push_api.py` (refresh cookie a `expected_user_id`),
  `test_auth_session_contract.py:57`, `usePushMessagesPreference.passiveWarning.test.tsx` (súhlas v príprave),
  `NotificationsModule.test.tsx` a `NotificationSettingsModule.pushPrompt.test.tsx` (`expected_user_id` v tele).
- Vedomé pokazenie pri každej novej poistke. Ručné kroky do `dymovy_test.md`: iPhone (nainštalovaná appka), dve karty s
  prepnutím účtu, zdieľané zariadenie A → B, obnova hesla.

### 8.7 Overiť pred implementáciou

- iPhone: po prihlásení sa `subscribe()` volá bez ťuknutia. Dá sa vyskúšať už na nasadenej verzii: na iPhone „Vypnuté“, na PC
  „Zapnuté“, appku na iPhone zavrieť, otvoriť a ísť do Nastavenia → Upozornenia. Ak sa neukáže chyba registrácie a na zamknutý
  telefón príde upozornenie na novú správu, funguje to. Ak nie, pred implementáciou sa vrátime k návrhu.
- Neoverené ostáva: doručenie cez skutočnú push službu (mimo ručného testu) a súbeh na PostgreSQL.

Dopad na E2E: žiadny známy.

### 8.8 Nález 458 – novšie odporúčanie

Po doplňujúcom preverení (23. 12.) odporúčam variant C namiesto B z častí 4.1 a 5: všetky štyri cesty dnes po Späť ukážu 404 a
aplikácia sa sama zotaví; oprava (`{ mode: 'replace' }` na štyroch miestach) nemení počet riadkov, potrebuje však výnimku z
limitu 500 riadkov pre `ConversationDetail.tsx` (556) a `ConversationsList.tsx` (864); tretí súbor
`useConversationActionsController.ts` má 457 riadkov.

## 9. Implementácia 459, 464 a 465 (23. 12. 2026) – vo vetve K96, čaká na zlúčenie

Schválenie: R147 a R148. Predbežný test majiteľa na skutočnom iPhone (stará verzia) prešiel: push vypnutý na iPhone, zapnutý
na PC; po otvorení appky a Nastavení sa na iPhone ukázal ako zapnutý a správa prišla na zamknutý telefón. `subscribe()` bez
ťuknutia teda v nainštalovanej appke funguje; obnovu po prihlásení bez otvorenia Nastavení overí až ručný test (krok 43).

### 9.1 Commity

| Commit | Nález | Obsah |
| --- | --- | --- |
| `d5c38d04` | 464 | odhlásenie nevyžaduje prístupový token |
| `895ea6b1` | 465 | zmazaný a deaktivovaný účet nedostáva push |
| `bf4e7907` | 459 | doručovanie prežije odber zmazaný počas odosielania |
| `b7e058c9` | 459 | server: registrácia len s platnou reláciou, mazanie pri odhlásení a obnove hesla |
| `a63c11de` | 459 | frontend: odhlásenie zruší odber zariadenia |
| `4a70e14c` | 459 | frontend: súhlas na účet, obnova po prihlásení, tlačidlo aktivácie |
| `8e83e1c3` | 465 | anonymizácia nezamyká používateľa druhýkrát |
| `3563caf2` | 459 | test: Nastavenia bez súhlasu odber nevytvoria |
| `101eaea8` | 459 | test: karta aktivácie vo všetkých jazykoch so skutočným `LanguageProvider` |
| `c5a6f205` | 459 | text karty žiada potvrdenie upozornení, šesť jazykov (R149) |
| `cf34dedb` | 459 | recenzia PR #380: oneskorené zrušenie po odhlásení nezruší odber ďalšieho účtu |
| `be847f7d` | 459 | recenzia PR #380: automatická registrácia sa po zrušení súhlasu zastaví |
| `bb38d76c` | 459, 465 | recenzia PR #380: docstringy |
| `e149e4b0` | – | recenzia PR #380: krok 43 kontroluje kartu pred prvým potvrdením |
| `e85a1561` | 467 | obnova hesla zneplatní tokeny a zmaže odbery v jednej transakcii pod zámkom (R151, časť 9.7) |

Zmeny kontraktu API: `POST /api/auth/push/subscriptions/` vyžaduje `expected_user_id`; nový kód 403 `push_session_mismatch`;
`POST /api/auth/logout/` prijíma voliteľné `push_endpoint`, nevyžaduje prístupový token a bez cookie vracia 200.

### 9.2 Odchýlky od návrhu v časti 8

1. **Zámok riadka používateľa** namiesto „kontrola – zápis – kontrola – kompenzačné zmazanie“ (a namiesto vety „Zápisy ostávajú
   samostatné, bez spoločného `atomic()`“): kompenzačné zmazanie podľa endpointu mohlo zmazať novšiu platnú registráciu toho
   istého zariadenia, aj po prevzatí iným účtom. Registrácia teraz beží v transakcii pod `select_for_update(no_key=True)` a
   reláciu overí až pod zámkom; odhlásenie a obnova hesla najprv zneplatnia tokeny a potom mažú pod tým istým zámkom. Skoršia
   registrácia sa preto dokončí pred zmazaním a neskoršia kontrolou neprejde. SQLite zámky riadkov ignoruje, súbehy sa testujú
   na PostgreSQL.
2. **Chyba nájdená pri implementácii:** `save(update_fields=…)` na odbere zmazanom počas odosielania vyhodil `DatabaseError` a
   ďalšie zariadenia príjemcu push nedostali; opravené `QuerySet.update()` (`bf4e7907`).
3. **Dvojité zamknutie pri anonymizácii** odhalila celá sada (`test_account_deletion_share_race.py`); anonymizácia maže odbery
   priamo pod zámkom, ktorý už drží (`8e83e1c3`). Test sa nemenil.

### 9.3 Overenie

- **Server (test so zapojením ako v produkcii, finálny kód):** `manage.py check` bez problémov; pytest na SQLite 3 466 prešlo a 27
  preskočených (len pre PostgreSQL); na PostgreSQL 16 3 491 prešlo a 2 preskočené.
- **Frontend:** celá sada Jest na finálnom kóde (po zmene textu karty) 890 sád a 15 496 testov prešla;
  `tsc` čistý; ESLint na zmenených súboroch hlási len chyby, ktoré v `AuthContext.tsx` (5) a `NotificationsModule.test.tsx` (7)
  boli už predtým; kontroly prekladov a `npm run build` prešli.
- **Skúšobné pokazenia:** server (odhlásenie bez tokenu, mazanie pri zmazaní účtu, doručovanie, zámok a kontrola relácie na
  PostgreSQL) všetky zachytené; frontend 16 pokazení, 15 zachytených hneď, jedno (registrácia v Nastaveniach bez súhlasu)
  odhalilo medzeru v teste, ktorý už mal odber v prehliadači – po novom teste zachytené; chýbajúci nemecký preklad zachytil
  jazykový test.
- **Prehliadač (Chromium, lokálny produkčný build a daphne so zapnutou CSRF, `PushManager` nahradený atrapou s odberom v
  `localStorage`, povolenie udelené):** účet A zapne push → riadok na serveri; odhlásenie → riadok aj miestny odber preč; B v tom
  istom prehliadači → nič sa neregistruje, ponúka sa aktivácia bez „Nie teraz“, po kliknutí riadok B; A sa prihlási → obnoví sa
  bez Nastavení; obnova hesla → riadky zmazané, po prihlásení obnovené; odhlásenie bez cookie `access_token` → 200, cookies preč,
  po obnovení stránky 401; dve karty s prepnutím účtu → 4 × 403, nič sa nezaregistrovalo, chyba zobrazená. Vzhľad: mobil aj
  počítač, slovensky aj anglicky, svetlý aj tmavý režim; nemčina a maďarčina sa na mobile zmestia. Vývojový server `next dev` sa
  na overenie nehodil: `ServiceWorker.tsx` v ňom odregistruje service worker a obnoví stránku (bolo to tak aj pred K96, v
  produkcii nie).
- **Po zmene textu karty (R149, `c5a6f205`):** jazykový test so starými očakávaniami zlyhal vo všetkých šiestich jazykoch, po
  úprave prešiel; testy upozornení 56 sád a 574 testov, kontroly prekladov, `tsc` a ESLint bez chýb. V Chromiu na novom
  produkčnom builde: šesť jazykov na počítači aj na mobile má nový nadpis, text a jediné tlačidlo, nič nepreteká a po ťuknutí
  karta zmizne a pribudne odber; vzhľad pozretý na snímkach.
- **Text a oslovenie:** karta tyká ako slovenský text od majiteľa, v šiestich jazykoch rovnako; text nad kartou v slovenčine,
  češtine, nemčine a maďarčine vyká (poľština tyká, angličtina nerozlišuje).

### 9.4 Kontrola po sebe (R103)

1. **Cesta používateľa:** dosiahnuteľné – odhlásenie cez `AuthContext.logout`, karta v Nastaveniach → Upozornenia a
   `PushDeviceSync` v `ClientComponents.tsx` vnútri `AuthProvider` (prehliadač); obnova hesla cez skutočný endpoint (prehliadač);
   zmazanie účtu (test).
2. **Skutočný jazyk:** karta aktivácie so skutočným `LanguageProvider` a `appLocale` vo všetkých šiestich jazykoch (test); ostatné
   Jest testy používajú globálny slovenský mock.
3. **Chromium:** pozri 9.3; mobilné zobrazenie nie je skutočný iPhone.
4. **Manuál:** krok 43 prejdený proti kódu; upravený aj krok 3, lebo odhlásenie v kroku 1 už zruší odber a obnoví sa len
   aktivovanému zariadeniu.
5. **Hraničné vstupy a rovnaký vzor:** bez `expected_user_id` 400, cudzie id 403; neplatný `push_endpoint` ani prázdne telo
   odhlásenie neblokujú; bez cookies 200; visiaci prehliadač odhlásenie nezablokuje (každé čakanie najviac 2,5 s); súbežné volania registrácie zdieľajú
   jeden beh; výpadok siete pri obnove najviac 3 pokusy. `grep`: registráciu volá len `registerThisDevice`; odbery mažú len
   odhlásenie, vypnutie, obnova hesla a anonymizácia.
6. **Vlastný diff:** prečítaný server aj frontend; žiadny zmenený `.ts`/`.tsx` nemá nad 500 riadkov.
7. **Označenia** sú pri tvrdeniach vyššie.

### 9.5 Riziká a neoverené

- Starý načítaný frontend (napr. otvorená appka na iPhone) sa do obnovenia nezaregistruje (400 bez `expected_user_id`).
- Existujúci používatelia uvidia kartu „Upozornenia na tomto zariadení“ aj vtedy, keď im push chodí; jej text žiada
  potvrdenie, takže platí aj pre nich (R149). Kým neťuknú na „Potvrdiť upozornenia“, po odhlásení alebo obnove hesla sa push
  neobnoví.
- Zariadenie, na ktorom používateľ push vypol, sa po zapnutí na inom zariadení samo neobnoví (dnes ho obnoví otvorenie
  Nastavení); ukáže sa tlačidlo.
- Karta aktivácie nemá „Nie teraz“, inak by sa na spoločnom zariadení push nedal zapnúť.
- Vypršanie relácie bez odhlásenia odber neruší (nález 463, odložené).
- Obnova hesla (467): pád alebo reštart procesu medzi zneplatnením tokenov a potvrdením transakcie (milisekundy) vráti aj
  zneplatnenie; predtým bolo v tej chvíli už potvrdené.
- Ak sa odhlásenie zrušenia odberu nedočká (prehliadač odpovedá dlhšie než 2,5 s), server adresu nedostane a riadok účtu
  ostane, kým ho push služba neodmietne; odber v prehliadači sa zruší dodatočne alebo pri ďalšej registrácii. Bez záruky
  ostáva okrajový prípad: ďalší účet v inej karte, ktorého registrácia zlyhá (len čítanie kódu; neskôr reprodukovaný ako
  nález 475, časť 9.11). Prehliadač, ktorý do limitu neodpovie ani pri ďalšej registrácii, ju od 9.8 neodošle.
- Neoverené: doručenie cez skutočnú push službu, iPhone po nasadení, macOS Safari (ak tam `subscribe()` bez ťuknutia neprejde,
  Nastavenia ukážu chybu a registráciu spustí ťuknutie na „Zapnuté“ – len čítanie kódu), CI a kontroly CodeRabbitu a Codexu
  (PR ešte nie je).

Dopad na E2E: žiadny známy (prečítané `auth-session.spec.ts`, `googleLoginAudit.ts` a testy upozornení; E2E som nespúšťal).

### 9.6 Opravy z recenzie PR #380 (Codex a CodeRabbit, 23. 12. 2026)

Každá pripomienka overená proti kódu. Odpovede a uzatvorenie vlákien robí majiteľ.

| Pripomienka | Verdikt | Riešenie |
| --- | --- | --- |
| Zrušenie odberu po limite odhlásenia môže zrušiť odber ďalšieho účtu, aj z inej karty (Codex P2, CodeRabbit) | platná | začiatok registrácie sa zapíše (pamäť a `localStorage`), zrušenie ho porovná pred `unsubscribe()`; nedokončené zrušenie dokončí ďalšia registrácia pred prevzatím odberu |
| Automatická registrácia pokračuje po zrušení súhlasu (CodeRabbit) | platná | obnova po prihlásení a Nastavenia posielajú `requireConsent`; výslovné zapnutie automatický beh nezdieľa |
| Krok 43 by zlyhal aj pri správnej appke (CodeRabbit) | platná | kontrola karty pred prvým potvrdením a postup, ako ju vrátiť |
| Chýbajúce docstringy (CodeRabbit) | platná | doplnené |
| Obnova hesla zmaže aj odber, ktorý medzitým potvrdila nová relácia (CodeRabbit, mimo riadkov) | platná, opravená v K96 (R151, mení R150) | nález č. 467: zneplatnenie tokenov a mazanie odberov v jednej transakcii pod zámkom používateľa, bez migrácie (časť 9.7) |
| Názov PR „K96“ je nekonkrétny (CodeRabbit) | pre majiteľa | napríklad „K96: push odbery viazané na účet a odhlásenie bez prístupového tokenu“ |

Overenie:

- **Testy (so skutočným modulom, napodobnený len prehliadač a API):** 11 nových testov na pôvodnom kóde zlyhalo, po oprave
  prešli; 13 skúšobných pokazení opravy testy zachytili všetky; celá sada Jest 890 sád a 15 510 testov prešla; `tsc` čistý,
  ESLint na zmenených súboroch bez chýb.
- **Prehliadač (Chromium, lokálny produkčný build a daphne, `PushManager` nahradený atrapou):** zrušenie spomalené na 25 s,
  odhlásenie A skončilo po 2,9 s, B sa zaregistroval s novým odberom a oneskorené zrušenie ho nechalo; pri zlyhanej
  registrácii B odber po A v prehliadači neostal; vypnutie v druhej karte, kým prvá čaká na voľbu, nič neobnovilo; výslovné
  zapnutie potom funguje.
- **Server:** zmenili sa len docstringy; `test_push_api.py` a `test_webpush_delivery.py` 16 prešlo.
- Skutočná push služba ani iPhone overené neboli; súbehy sa ručne netestujú.

### 9.7 Nález 467 – oprava v K96 (R151, 23. 12. 2026)

**Riešenie.** Zmena hesla ostáva samostatným zápisom ako doteraz. Po nej v jednej transakcii pod zámkom používateľa:
zneplatnenie tokenov a potom zmazanie odberov (`_revoke_sessions_and_push` v `password_reset.py`, rovnaké poradie ako
v `anonymize_user`). Registrácia novej relácie počká na koniec transakcie, registrácia zrušenej relácie po nej neprejde
kontrolou. Bez migrácie a bez zmeny API.

**Prečo nie aj zmena hesla v tej istej transakcii** (pôvodný návrh v náleze 467): kým nie je potvrdená, staré heslo ešte
funguje. Pokus na PostgreSQL: prihlásenie starým heslom počas takej transakcie obnovu prežilo.

**Kontrola podľa R136** (nezávislý kontrolór): navrhnuté poradie „mazanie s `try`, potom zneplatnenie“ odmietol ako
horšie pri rozbitom spojení – chybu by prehltli pomocníci a Django by vrátil celú transakciu potichu, s odpoveďou 200 a
platnými tokenmi. Prijaté: mazanie je posledné a bez `try`, takže pokazená transakcia vždy skončí výnimkou a záložnou
cestou. Overené proti Django (`transaction.py`) aj testom.

**Čiastočné zlyhanie.** Pri chybe zámku, mazania alebo potvrdenia sa transakcia vráti a zneplatnenie aj mazanie prebehnú
samostatne ako pred opravou. Pri chybe zneplatnenia sa odbery zmažú (ako doteraz). Odpoveď po zmene hesla nikdy nie je
500. Cache sa nemení: auth cache zneplatní uloženie hesla ako doteraz, zneplatnenie tokenov sa pri obnove tokenu aj
registrácii číta z databázy.

**Overenie (test so zapojením ako v produkcii, PostgreSQL 16).**

- Test novej relácie počas obnovy na pôvodnom kóde zlyhal (odber zmazaný), po oprave prešiel.
- 5 nových testov: dva súbehy vo vláknach (nová relácia po zneplatnení, stará relácia tesne pred ním) a tri prípady
  zlyhania (zneplatnenia, skutočná chyba SQL pri mazaní, „tiché vrátenie“ transakcie); doterajší test zlyhania mazania
  navyše overuje zneplatnené tokeny.
- 7 skúšobných pokazení (bez zámku, pôvodne navrhnuté poradie, mazanie s `try`, zneplatnenie mimo transakcie, bez
  záložnej cesty, záložná cesta bez `try`, bez zneplatnenia) testy zachytili všetky.
- Celé sady pytest: PostgreSQL 16 3 496 prešlo a 2 preskočené; SQLite 3 469 prešlo a 29 preskočených (len pre
  PostgreSQL). `manage.py check` bez problémov; testy zoznamu 766 prešlo a 2 preskočené; CI na `07923361` (`checks`,
  `backend-postgres`) zelené.

**Kontrola po sebe (R103).**

1. **Cesta používateľa:** dosiahnuteľné – potvrdenie obnovy hesla z e-mailu; je to jediná zmena hesla existujúceho účtu
   (test so zapojením ako v produkcii).
2. **Skutočný jazyk a Chromium:** nepatrí – bez zmeny textov, vzhľadu aj kontraktu API.
3. **Manuál:** bez nového kroku, súbeh sa ručne nedá vyvolať; krok 43 ostáva.
4. **Hraničné vstupy a rovnaký vzor:** zlyhania vyššie. `grep`: rovnaké poradie pod jedným zámkom už má `anonymize_user`;
   odhlásenie tiež najprv zneplatní token a potom maže, ale len adresu vlastného zariadenia, ktorú frontend predtým zruší
   (len čítanie kódu), preto ostáva.
5. **Vlastný diff:** prečítaný celý.

**Nové nálezy z overovania, mimo rozsahu (neopravené).** Existovali aj pred K96 a oprava 467 ich nemení.

- **468:** ak pri uložení účtu zlyhá synchronizácia projekcie Nástenky, PostgreSQL celé uloženie potichu zahodí a
  odpoveď je úspešná; pri obnove hesla ostane platiť staré heslo. Overené pokusom s vyvolanou chybou; ako často taká
  chyba v prevádzke vzniká, nie je overené.
- **469:** prihlásenie starým heslom alebo obnova tokenu rozbehnuté presne počas obnovy hesla ju môžu prežiť.

### 9.8 Druhé kolo recenzie PR #380 (CodeRabbit, 23. 12. 2026; Codex bez pripomienok)

Každá pripomienka overená proti kódu; platné chyby najprv zreprodukované testom. Odpovede a uzatvorenie vlákien robí majiteľ.

| Pripomienka | Verdikt | Riešenie |
| --- | --- | --- |
| Oneskorené záložné zrušenie po 2,5 s môže zmazať práve zaregistrovaný odber | platná | kým predošlé zrušenie neskončí, registrácia sa neodošle a ohlási chybu (commit 6d58ae02) |
| Vypnutie v inej karte počas zapínania sa prepíše súhlasom | platná | zapnutie porovná súhlas s hodnotou spred registrácie; po vypnutí voľbu neuloží, odber zruší (commit b2558225) |
| Manuál, krok 43: na počítači musí byť push povolený | platná | doplnené (commit 0306829c) |
| Po tichom zlyhaní uloženia obnova hesla zmaže odbery, hoci heslo sa nezmenilo | platná, príčina je nález 468 | 468 opravený (commit 0bde09fc); postihoval aj úpravu a mazanie kariet |
| Záložná vetva po obnove hesla môže zmazať odber novej relácie (minor) | platná, správanie sa nemení | zmazať navyše je bezpečnejšie a zariadenie sa obnoví; doplnený docstring (commit 9435b888) |
| Odhlásenie v karte A môže odhlásiť účet, ktorý sa do 2,5 s prihlásil v karte B (minor) | platná, neopravená; nález 471 (PO NASADENÍ) | okno je veľmi úzke; následky overené neskôr v časti 9.9 |
| Ďalší účet na spoločnom zariadení môže stratiť doručovanie (prenesené z minula) | neplatí ako chyba | odpoveď na odhlásenie maže cookies celého prehliadača, takže aj účet prihlásený počas čakania je odhlásený; navrhovaná zmena by nechala push po odhlásení (test) |
| Odložené opakovania push po obnove hesla zaniknú (trivial) | zámer | po obnove hesla majú odbery zaniknúť |

**Kontrola podľa R136** (nezávislý kontrolór, pred implementáciou) zmenila dva z mojich návrhov. Po limite len znova zapísať
začiatok registrácie by nestačilo: pri zlyhanej registrácii by odber odhláseného účtu ostal a zaseknuté `unsubscribe()` by
sa tým nezastavilo. Značka na začiatku odhlásenia by nechala push po odhlásení. Obe pripomienky overené proti kódu a prijaté.

**Zmeny správania.**

- Ak sa predošlé zrušenie odberu zasekne, „Potvrdiť upozornenia“ (aj zapnutie Správ) ukáže doterajšiu chybu „Nepodarilo sa
  aktivovať push notifikácie pre tento prehliadač.“; po dokončení zrušenia ďalší pokus prejde. Automatická registrácia to
  skúsi po obnovení pripojenia alebo pri ďalšom spustení. Predtým hlásila úspech a odber mohol dodatočne zaniknúť.
- Synchronizácia projekcie Nástenky je pre karty jedného používateľa celá alebo žiadna (najviac 6 kariet).
- Starý test „zaseknuté rušenie nový účet nezdrží dlhšie než limit“ očakával úspech popri nedokončenom zrušení; nahradil ho
  test, že registrácia po limite ohlási chybu bez odoslania a po dokončení zrušenia sa podarí.

**Overenie.**

- **Testy so zapojením ako v produkcii (PostgreSQL 16):** 6 testov 468 (chyba SQL pri obnove hesla, úprave karty cez API,
  mazaní karty, uprostred synchronizácie, mimo transakcie a pri nevrátiteľnom savepointe); na pôvodnom kóde všetky zlyhali.
- **Testy so skutočným modulom, napodobnený len prehliadač a API (Jest):** nové testy zaseknutého zrušenia, vypnutia počas
  registrácie a ukladania, opätovného zapnutia a zrušenia po odhlásení.
- **Skúšobné pokazenia:** 4 pre 468 a 7 pre push; testy zachytili všetky.
- **Celé sady:** Jest 890 sád a 15 515 testov prešlo; pytest PostgreSQL 16: 3 502 prešlo a 2 preskočené, SQLite: 3 469
  prešlo a 35 preskočených (len pre PostgreSQL); `tsc` čistý, ESLint na zmenených súboroch bez chýb, `manage.py check`
  bez problémov, prekladové kontroly aj build prešli.
- **Prehliadač (Chromium, lokálny produkčný build a daphne, `PushManager` nahradený atrapou), 21 kontrol prešlo:**
  zaseknuté `unsubscribe()` (30 s) pri odhlásení A – odhlásenie skončilo po 2,9 s, po prihlásení B sa popri zaseknutí
  neodoslala žiadna registrácia ani pri opakovanom pokuse a po jeho dokončení sa B zaregistroval s vlastným odberom;
  vypnutie v druhej karte počas registrácie aj počas ukladania voľby – server vypnutý, bez odberu a bez súhlasu; potom
  výslovné zapnutie funguje. Skutočná push služba ani iPhone overené neboli.

**Kontrola po sebe (R103).**

1. **Cesta používateľa:** zaseknuté `unsubscribe()` po odhlásení a potom prihlásenie iného účtu; dve karty Nastavení; obnova
   hesla alebo úprava karty počas chyby databázy – dosiahnuteľné, prvé dve overené v prehliadači, tretia testom.
2. **Skutočný jazyk a Chromium:** texty ani vzhľad sa nemenili (použité doterajšie preklady); Chromium vyššie.
3. **Manuál:** krok 43 doplnený o povolený push na počítači; ostatné súbehy a chyby databázy sa ručne nedajú vyvolať.
4. **Hraničné vstupy a rovnaký vzor:** bez úložiska, mimo transakcie a nevrátiteľný savepoint (testy). `grep` v signáloch:
   rovnaký vzor (prehltnutá chyba dopytu bez savepointu) majú už len `_owner_id_for_*`, ktorých dopyt beží iba pri
   chýbajúcej väzbe (len čítanie kódu, neopravené).
5. **Vlastný diff:** prečítaný celý.

**Zostáva.** Po zlyhaní synchronizácie ostane projekcia staršia do ďalšieho uloženia (príkaz na prestavbu neexistuje). Úplné
obnovenie stránky počas zaseknutého `unsubscribe()` stav zruší a ďalšia registrácia prevezme existujúci odber, ako predtým
(len čítanie kódu). Ak druhá karta vypne Správy v úzkom okne medzi uložením svojej voľby a zrušením súhlasu, voľba účtu
môže ostať zapnutá; zariadenie upozornenia neprijíma a ukáže sa karta aktivácie (len čítanie kódu). Ďalší zápis po zistení
zámerne nepridávam, mohol by prebiť opätovné zapnutie v druhej karte.

**Nový nález z overovania, mimo pripomienok:** 470 – po vypnutí Správ inde tlačidlo „Potvrdiť upozornenia“ v staršej karte
voľbu na serveri nezapne, hoci zariadenie zaregistruje a súhlas zapíše. Overené v prehliadači na dvoch kartách. Tlačidlo je
nové v K96. Opravené po schválení majiteľom, časť 9.9.

### 9.9 Nález 470 – oprava a overenie nálezu 471 (23. 12. 2026)

**Zadanie majiteľa:** opraviť 470 ešte v K96, zachovať správne správanie pri súbežnom zapínaní a vypínaní, nič falošne
nepotvrdiť, pokryť testami a overiť v prehliadači; 471 ponechať evidovaný a potvrdiť jeho následky; ďalší rozsah K96 bez
schválenia nerozširovať.

**Oprava (commit 78093772).**

- `enablePushMessages` zapisuje voľbu s `force`: `updatePreference` pošle `PATCH` aj pri hodnote, ktorú karta už považuje za
  uloženú, a `true` vráti len po úspešnom zápise. Pri chybe karta aktivácie ostane, ukáže sa „Nastavenia upozornení sa
  nepodarilo uložiť.“ a súhlas sa nezapíše.
- Samotné `force` by nestačilo: vypnutie, ktoré v druhej karte ešte čakalo na odpoveď, by vynútený zápis prebil (ukázal to
  test ešte pred commitom). Vypínanie preto už pri kliknutí zapíše značku `svaplyPushDisableStampV1:<id účtu>` (náhodná
  hodnota bez osobných údajov) a rozbehnuté zapínanie ju sleduje spolu so súhlasom. Potom nič nezapíše a odber zruší. Tým
  zaniklo aj úzke okno z časti 9.8 („Zostáva“: druhá karta vypne medzi uložením voľby a zrušením súhlasu).
- R136 nepoužitá: zložitosť S a bežný vzor.

**Zmeny správania.**

- Každé výslovné zapnutie („Zapnuté“ aj „Potvrdiť upozornenia“) pošle `PATCH`, aj keď sa hodnota v karte nemení.
- Ak sa počas zapínania začne v inej karte vypínanie, zapnutie sa nepotvrdí ani vtedy, keď vypínanie nakoniec zlyhá: karta
  aktivácie ostane a dá sa potvrdiť znova.

**Overenie 470.**

- **Testy so skutočným modulom, napodobnený len prehliadač a API (Jest):** 6 nových (staršia karta po vypnutí inde; zlyhaný
  zápis; vypnutie počas potvrdzovania; vypnutie, ktoré ešte čaká na odpoveď; dva testy `force` v `useNotificationPreferences`);
  pred príslušnou časťou opravy zlyhali. Dva testy Nastavení dostali mock odpovede na `PATCH` a kontrolu, že zápis odišiel.
- **Skúšobné pokazenia:** 5 (zapnutie bez `force`, ktorákoľvek z dvoch skratiek bez `force`, vypínanie bez značky,
  sledovanie bez značky); testy zachytili všetky.
- **Prehliadač (Chromium, lokálny produkčný build a daphne, `PushManager` nahradený atrapou), 21 kontrol prešlo:** po vypnutí
  v druhej karte potvrdenie pošle jeden `PATCH`, server má zapnuté, odber a súhlas sú zapísané; pri odpovedi 500 ostane
  server vypnutý, bez súhlasu, s kartou a s chybou (snímka skontrolovaná); vypnutie, ktorého odpoveď ešte nedošla, prvá
  karta neprepíše (0 `PATCH`, na konci bez odberu a súhlasu). Scenáre A–D z časti 9.8 zopakované, 21 kontrol prešlo.
- **Celé sady:** Jest 890 sád a 15 521 testov prešlo; testy zoznamu 768 prešlo a 2 preskočené; `tsc` čistý, ESLint na
  zmenených súboroch bez chýb, prekladové kontroly a build prešli. Backend sa nemenil.

**Zrkadlový prípad (nález 472, neopravený, mimo schváleného rozsahu).** Klik na „Vypnuté“ v karte, ktorá ho už ukazuje,
nič nezapíše, hoci Správy medzitým zaplo potvrdenie inde. Toto zariadenie upozornenia prestane dostávať, voľba účtu ostane
zapnutá. Na `main` je skratka rovnaká. Overené v prehliadači.

**Overenie 471 (bez zmeny kódu).** Pôvodný text nálezu („nič neuniká“, „odber v prehliadači je už zrušený“) bol nepresný.
Jeho jediným následkom nie je neželané odhlásenie.

| Následok | Ako overené |
| --- | --- |
| Účet B je neželane odhlásený a jeho relácia zneplatnená | prehliadač so skutočným serverom |
| V prehliadači neostanú prihlasovacie cookies, takže sa z neho nedá dostať do žiadneho účtu | prehliadač so skutočným serverom |
| Relácia účtu A na serveri ostane platná (najviac 7 dní) | prehliadač: obnova tokenu uspela |
| Riadok odberu A ostane aktívny | prehliadač so skutočným serverom |
| Ak zlyhá aj zrušenie odberu, odber ostane v prehliadači a všeobecné upozornenia A naň môžu chodiť | prehliadač: stav odberu; doručenie neoverené |
| Pri úspešnom zrušení server mŕtvy riadok vypne po prvom doručení s odpoveďou 404/410 | len čítanie kódu |
| Opačné poradie (požiadavka na odhlásenie odíde pred prihlásením B): B odhlásený, A zneplatnený správne | len čítanie kódu |

**Kontrola po sebe (R103) pre 470.**

1. **Cesta používateľa:** dve karty Nastavení – dosiahnuteľné, overené v prehliadači; iné zariadenie používa ten istý kód,
   neoverené.
2. **Skutočný jazyk a Chromium:** nové texty nepribudli; chyba pri zlyhanom zápise je doterajšia, snímka skontrolovaná.
3. **Manuál:** krok 43 doplnený o potvrdenie po vypnutí inde a o poznámku k nálezu 472; postup prejdený proti kódu.
4. **Hraničné vstupy a rovnaký vzor:** zlyhaný zápis, vypnutie pred aj po odoslaní zápisu, zápis `force` čakajúci za zlyhaným.
   Rovnaká skratka pri vypínaní je nález 472.
5. **Vlastný diff:** prečítaný celý.

**Zostáva.** Railway a skutočný iPhone neoverené (krok 43). Teoretické okno: ak server spracuje vypnutie z druhej karty
skôr než zápis, ktorý odišiel tesne pred ním, voľba účtu môže ostať zapnutá; zariadenie odber zruší (len čítanie kódu).

### 9.10 Nález 472 – vypnutie zo staršej karty; nález 471 do PRED NASADENÍM (23. 12. 2026)

**Zadanie majiteľa:** opraviť 472 ešte v K96, overiť oba smery zapínania a vypínania aj pri súbežných zmenách vo viacerých
kartách a doplniť testy; 471 presunúť medzi PRED NASADENÍM a opravu ponechať na K97; ďalšie nálezy evidovať, rozsah bez
schválenia nerozširovať.

**Oprava (commit 2e45578b).** `disablePushMessages` zapisuje voľbu s `force`, ako zapnutie od 470. Pri chybe sa súhlas ani
odber nezruší a karta ukáže „Nastavenia upozornení sa nepodarilo uložiť.“ R136 nepoužitá: zložitosť S a ten istý vzor.

**Zmeny správania.**

- Klik na „Vypnuté“ pošle `PATCH`, aj keď karta voľbu už ukazuje ako vypnutú. Bez internetu preto taká karta ukáže chybu
  a nič nezruší (predtým zrušila súhlas a miestny odber, hoci voľbu na serveri nezmenila).
- Stlačenie podržané dlhšie, než trvá zápis, pošle ten istý zápis dvakrát (`OptionRow` reaguje na stlačenie aj na klik); od
  470 to platí aj pre „Zapnuté“. Opakovaný zápis nič nemení. Bežný klik a dotyk poslali jeden zápis.

**Overenie oboch smerov.**

| Situácia v dvoch kartách | Výsledok | Ako overené |
| --- | --- | --- |
| „Vypnuté“ v staršej karte po zapnutí inde | server vypnutý, bez odberu a súhlasu | Jest, prehliadač (počítač aj mobilný režim) |
| Potvrdenie v staršej karte po vypnutí inde (470) | server zapnutý, odber a súhlas | Jest, prehliadač |
| Zápis zo staršej karty zlyhá (oba smery) | nič sa nepotvrdí ani nezruší, karta ukáže chybu | Jest, prehliadač |
| Vypnutie, kým druhá karta ešte zapína | zapnutie sa zastaví, ostáva vypnuté | Jest, prehliadač |
| Striedavé klikanie bez obnovenia (6 krokov) | server vždy podľa posledného kliknutia | Jest, prehliadač |
| Zapnutie, kým odpoveď na vypnutie ešte nedošla | **chyba:** karta ukáže „Zapnuté“, odber a súhlas sa zrušia | Jest sonda, prehliadač |

- **Jest so skutočným modulom (napodobnený len prehliadač a API):** 5 nových testov (staršia karta, zlyhaný zápis, vypnutie
  počas potvrdzovania, striedanie dvoch kariet, vypnutie bez internetu); pred opravou zlyhali.
- **Prehliadač (Chromium, lokálny produkčný build a daphne, `PushManager` nahradený atrapou):** 29 kontrol nových scenárov
  a 42 kontrol starších scenárov A–H prešlo.
- **Skúšobné pokazenie:** vypnutie bez `force` – 5 nových testov zlyhalo.
- **Celé sady:** Jest 890 sád a 15 526 testov prešlo; testy zoznamu 771 prešlo a 1 preskočený; `tsc`, ESLint na zmenených
  súboroch, prekladové kontroly a build prešli. Backend sa nemenil.

**Posledný riadok tabuľky je nový nález 473 (neopravený, mimo schváleného rozsahu).** Poradie krokov vypnutia je rovnaké ako
na `main`; po oprave 472 sa dá trafiť aj zo staršej karty, lebo aj tá teraz čaká na server.

**Nález 471.** Presunutý medzi PRED NASADENÍM rozhodnutím majiteľa (R152), oprava v K97, vo fronte prvý. Kód sa nemenil.

**Kontrola po sebe (R103) pre 472.**

1. **Cesta používateľa:** dve karty Nastavení – dosiahnuteľné, overené v prehliadači; iné zariadenie používa ten istý kód,
   neoverené.
2. **Skutočný jazyk a Chromium:** nové texty nepribudli; overené so slovenčinou v prehliadači.
3. **Manuál:** krok 43 doplnený o vypnutie zo staršej karty; postup prejdený proti kódu.
4. **Hraničné vstupy a rovnaký vzor:** zlyhaný zápis, bez internetu, podržané stlačenie, mobilný dotyk. Rovnakú skratku
   majú riadky kategórií (nový nález 474, len čítanie kódu); hlavný vypínač ju nemá.
5. **Vlastný diff:** prečítaný celý.

**Zostáva.** Railway a skutočný iPhone neoverené (krok 43).

### 9.11 Posledná kontrola na `328e1649`: spoločná príčina a podklady pre K97 (23. 12. 2026)

**Zadanie majiteľa (R154):** schválená možnosť 1. Kód aplikácie sa už nemení. Opraviť manuál (krok 43) a vetu o OW-17,
zapísať potvrdené nálezy a sem podklady pre ďalšieho riešiteľa. K97 robí **kolega**.

#### Pripomienky a ich zaradenie

| Pripomienka | Verdikt a pôvod | Kde je |
| --- | --- | --- |
| Zariadenie môže ďalej dostávať upozornenia odhláseného účtu (Codex P2) | platná, reprodukovaná; vedľajší účinok poistky `cf34dedb`; na `main` odber ostáva po každom odhlásení | nález 475 (PRED, K97) |
| Po teste 472 ostanú Správy vypnuté a test odhlásenia „prejde“ aj pri chybe (CodeRabbit) | platná, moja chyba v manuáli | krok 43 opravený |
| Oneskorené „Zapnuté“ prepíše novšie „Vypnuté“ (CodeRabbit) | platná; súbeh dvoch zápisov je aj na `main` | nález 477 (PO) |
| Prerušené zapínanie zruší odber z novšieho zapnutia (CodeRabbit) | platná, sama sa opraví; nový kód K96 | nález 478 (PO) |
| Zlyhané vypnutie v druhej karte zruší zapínanie (CodeRabbit) | platná; nová regresia K96 (oprava 470) | nález 476 (PO) |
| Veta o OW-17 vo vlne 2 (CodeRabbit, mimo riadkov) | platná, dokumentácia | opravená |
| Odhlásenie ukončí reláciu účtu prihláseného v inej karte (súhrn) | platná; K96 rozšírila okno | nález 471 (PRED, K97, R152) |
| Oneskorené vypnutie zruší neskoršie zapnutie (súhrn) | platná; rovnaké poradie krokov je na `main` | nález 473 (PO, R153) |
| Staré otvorené appky sa nezaregistrujú (súhrn) | zámer: server žiada `expected_user_id`, manuál žiada obnovenie | bez zmeny |
| Obnova hesla (záložná vetva, stratené opakovania) a záverečné čistenie po odhlásení (súhrn, z minula) | posúdené v 9.8 | bez zmeny |
| Názov PR „K96“ (súhrn) | pre majiteľa | návrh v 9.6 |

#### Spoločná príčina

Odber push (service worker) aj súhlas (`localStorage`) sú spoločné pre všetky karty prehliadača, no každá karta robí svoje
viackrokové operácie sama: zapnutie (registrácia → `PATCH` → súhlas), vypnutie (`PATCH` → zrušenie súhlasu → `delete-current`
a `unsubscribe()`), automatickú registráciu (po štarte a v Nastaveniach) a odhlásenie (zrušenie odberu do 2,5 s → požiadavka →
druhé čistenie). Bránia tomu len príznaky v pamäti karty (`logoutInProgress`, `releaseSettled`, `pendingRegistration`,
`unsubscribing`) a značky v `localStorage`, ktoré hovoria, že niekto niečo začal, nie ako to dopadlo, a nič nezamknú. Preto
každá poistka priniesla ďalší okrajový prípad: limit pri odhlásení → značka registrácie → 475; porovnanie súhlasu a značka
vypínania → 476 a 478. Ďalšia jednotlivá poistka by pridala ďalší; treba jednu koordináciu (návrh B).

#### Reprodukcie

Dočasný Jest test na `328e1649` (po behu zmazaný): skutočný hook `usePushMessagesPreference` a modul
`pushDeviceRegistration`, napodobnený prehliadač (jeden odber pre všetky karty; karta je samostatný `renderHook`, druhá
inštancia modulu pre iný účet cez `jest.isolateModulesAsync`) a API (voľba na serveri je premenná). Zreprodukovalo sa všetkých
6 prípadov.

| Nález | Kroky | Výsledok |
| --- | --- | --- |
| 475 | odhlásenie A, `getRegistration()` visí dlhšie než 2,5 s; druhá inštancia (účet B) začne registráciu a `POST` zlyhá; potom sa `getRegistration()` vyrieši | serveru neodišla adresa, `unsubscribe()` sa nezavolalo, odber A ostal |
| 476 (chyba servera aj bez internetu) | karta 1 zapína (`POST` registrácie čaká); karta 2 klikne „Vypnuté“ a zápis zlyhá; potom `POST` dobehne | server nezmenený (vypnutý), bez súhlasu a odberu; karta 1 ukazuje „Vypnuté“ bez chyby, chybu má len karta 2 |
| 477 | karta 1 zapína, jej `PATCH` server spracuje až po `PATCH` `false` z karty 2 | server **zapnutý**, bez súhlasu; karta 1 „Zapnuté“, karta 2 „Vypnuté“ |
| 478 | karta 1 zapína (`PATCH` čaká); karta 2 vypne, karta 3 zapne; potom karta 1 dobehne | odber karty 3 sa zrušil; karta 1 si sama vytvorila nový, server zapnutý, súhlas platí |
| 473 | karta 1 vypína (`PATCH` čaká); karta 2 zapne; potom karta 1 dobehne | server zapnutý, bez súhlasu a odberu; karta 2 „Zapnuté“ bez chyby (overené aj v prehliadači, 9.10) |

Serverová časť 475 (riadok účtu ostane, ak adresa nepríde) je overená len čítaním kódu. 475 až 478 neoverené v skutočnom
prehliadači, na iPhone ani na Railway.

#### Návrh A – zapamätaná adresa odberu

- Pri každej registrácii (`runRegistration`, pred `POST`) uložiť adresu odberu do `localStorage` (jedna hodnota pre prehliadač,
  bez údajov o účte). `releaseDevicePushOnLogout` vráti čerstvo prečítanú adresu, a keď ju prehliadač do limitu nedá,
  uloženú.
- Backend sa nemení: `remove_push_subscription_on_logout` (`backend/accounts/views/push.py`) zmaže len riadok účtu z overeného
  refresh tokenu, takže riadok, ktorý medzitým patrí inému účtu, ostane.
- Odstráni dôsledok 475 aj pri zatvorenej karte. Rozsah asi 10 riadkov a Jest test. Existujúce zariadenia adresu uložia pri
  ďalšej registrácii.
- **Obmedzenia a riziká:** bez úložiska (napr. zakázané) správanie ako dnes. Adresa je citlivá; poslať na ňu push sa dá len s
  naším súkromným VAPID kľúčom a skript na našej stránke ju aj dnes prečíta cez service worker; do logov nepatrí. Po
  rotácii odberu je uložená hodnota stará, preto má prednosť čerstvo prečítaná. Nerieši 471 ani súbehy 473 a 476 až 478.

#### Návrh B – jeden zámok pre celý prehliadač (Web Locks)

- `navigator.locks.request` s jedným názvom (napr. `svaply-push-device`), bez knižnice. Podpora (`@mdn/browser-compat-data`):
  Chrome 69, Edge 79, Firefox 96, Safari a iOS 15.4; push na iOS je až od 16.4, takže iPhony s pushom zámok majú. Bez
  `navigator.locks` spustiť operáciu priamo.
- Pod zámkom beží vždy celá operácia: zapnutie, vypnutie, automatická registrácia (`startPushDeviceSync` aj efekt v hooku;
  súhlas overiť až vo vnútri) a odhlásenie (zrušenie odberu aj požiadavka, aby sa medzitým nikto nezaregistroval).
  Žiadosť o povolenie upozornení ostáva mimo zámku (vyžaduje ťuknutie).
- Čakanie s limitom: akcie používateľa asi 10 s, potom doterajšia chybová hláška; automatické cesty preskočiť a skúsiť
  neskôr; odhlásenie čaká na zámok a zrušenie spolu najviac 2,5 s ako dnes a potom pošle požiadavku s adresou z návrhu A.
  Nedokončené zrušenie zámok drží alebo čaká v rade (FIFO), takže neskoršie registrácie pôjdu až po ňom.
- Zámok nie je re-entrantný: zamyká len najvyššia operácia, vnútorné funkcie nikdy (inak sa zasekne).
- Odpadnú obe značky v `localStorage`, značka po zrušení súhlasu, `releaseSettled`, `unsubscribing` a druhé čistenie po
  odhlásení; kódu bude menej.
- **Rieši:** 475 (neskoré zrušenie dobehne skôr, než sa ktokoľvek zaregistruje), 473 a 476 až 478 v jednom prehliadači a
  okrajový prípad z 9.8 (vypnutie medzi uložením voľby a zrušením súhlasu). **Nerieši:** 471 (server musí overiť, ktorý účet
  sa odhlasuje), 474 (kategórie nemajú `force`) ani poradie zmien z dvoch zariadení.
- **Obmedzenia a riziká:** nový mechanizmus. jsdom `navigator.locks` nemá, testom treba jednoduchú atrapu; testy viazané na
  značky treba prepísať (oneskorené zrušenie v `pushDeviceRegistration.test.ts`, dve karty v
  `usePushMessagesPreference.consent.test.tsx`). Zaseknutá karta drží zámok a ostatné dovtedy ukážu chybu (uvoľní sa jej
  zatvorením). Pri pomalej sieti drží zapnutie zámok dlho (časový limit API je 30 s). Na iPhone a macOS Safari neoverené, či
  `subscribe()` po čakaní na zámok ešte prejde (platnosť ťuknutia môže vypršať).

#### Pre riešiteľa K97

1. Rozsah (R154): 471 a 475 (PRED), návrhy A a B. B pokrýva aj 473 a 476 až 478: pred zatvorením každý over scenárom z
   tabuľky (sonda sa neuložila, urob z nich regresné testy).
2. Pred implementáciou kontrola návrhu podľa R136 (nový mechanizmus a zásah do odhlásenia).
3. 471: frontend pošle očakávaný účet; pri nezhode server neodhlási prihláseného ani mu nezmaže cookies; reláciu a odber
   pôvodného účtu treba ošetriť zvlášť. Návrh A by dovolil poslať odhlásenie hneď a okno 471 zmenšiť, no majiteľ pri 459
   požadoval zrušenie odberu pred odhlásením: také poradie meň len s jeho súhlasom.
4. Po implementácii skutočný iPhone a Chrome (zapnutie, vypnutie, odhlásenie, obnova po prihlásení, dve karty) a doplniť manuál.

#### Kontrola po sebe (R103) pre 9.11

Menila sa len dokumentácia. **Manuál:** krok 43 po teste 472 znova zapne Správy na iPhone a overí doručenie; postup prejdený
proti kódu (zapnutie na iPhone odber zaregistruje aj po vypnutí z počítača). **Vlastný diff:** prečítaný celý. Tvrdenia o
reprodukciách sú zo sondy, serverové z čítania kódu; skutočný iPhone a Railway neoverené.
