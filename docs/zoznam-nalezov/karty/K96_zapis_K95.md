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

## 8. Spoločný návrh pre 459, 464 a 465 po kontrole R136 (23. 12. 2026) – čaká na schválenie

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
