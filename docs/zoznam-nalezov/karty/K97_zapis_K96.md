# K97 – zápis K96, mapovanie a návrh ďalšieho kola

Vetva `K97` z `main` `71da48ce`. Časti 1 až 12 sú zápis K96, mapovanie a návrh; po schválení majiteľom (24. 12. 2026) je
implementácia a jej overenie v častiach 13 až 16.

## 1. Zápis zlúčenia K96 (PR #380)

`main` je na `71da48ce` (zlúčené 23. 12. 2026 o 22:08 UTC; podľa správy majiteľa z 24. 12. 2026 nasadené na Railway). Nálezy 459,
464, 465, 467, 468, 470 a 472 sú označené ako zlúčené (`zapis.py zlucene --vetva K96 --pr '#380' --merge 71da48ce`).

## 2. Ručný test kroku 43 (správa majiteľa, 24. 12. 2026)

| Test | Výsledok |
| --- | --- |
| 1. Potvrdenie upozornení (459) | prešiel |
| 2. Potvrdenie po vypnutí na inom zariadení (470) | **neprešiel** |
| 3. Vypnutie zo staršej karty (472) | prešiel |
| 4. Zrušenie upozornení po odhlásení (459) | prešiel |
| 5. Automatická obnova po prihlásení (459) | prešiel |
| 6. Striedanie účtov na spoločnom zariadení (459) | prešiel |
| 7. Obnova hesla a upozornenia (459) | prešiel |
| 8. Odhlásenie s vypršaným prístupovým tokenom (464) | prešiel |
| 9. Prepínanie účtov medzi dvoma kartami (459) | prešiel |

Spolu 8/9 pri prvom pokuse. Zapísané cez `rucny-test` (459, 464 a 472 prešli; 470 neprešiel), takže dávka K96 sa najprv
neuzatvorila (`POSTUP.md` § 8). Zopakovaný test 2 v ten istý deň prešiel (koniec časti 3): spolu **9/9, dávka K96 uzavretá**.

**Test 2 podľa majiteľa (dvakrát rovnako):** na iPhone vypnuté Správy → na počítači po obnovení „Vypnuté“ → na počítači znova
zapnuté → appka na iPhone úplne zatvorená a otvorená → v Nastaveniach „Zapnuté“, ale karta s tlačidlom „Potvrdiť upozornenia“
sa neukázala → poslaná správa upozornila iPhone aj počítač. Pri opačnom smere počas testu 472 (vypnutie na počítači, zapnutie
na iPhone) sa karta na počítači ukázala správne.

## 3. Prečo test 2 neprešiel – mapovanie

Karta sa neukáže práve vtedy, keď má zariadenie pre účet súhlas (`usePushPermissionPrompt`, `deviceActivated`, teda
`hasPushDeviceConsent`), a so súhlasom sa zariadenie po otvorení samo zaregistruje. Súhlas udeľuje len zapnutie Správ
(`usePushMessagesPreference.ts`, `enablePushMessages`) a ruší len vypnutie až po úspešnej odpovedi servera
(`disablePushMessages`). Majiteľom opísaný stav teda znamená, že súhlas na iPhone buď ostal, alebo sa udelil znova.

Overené v Chromiu (produkčný build `71da48ce`, lokálny daphne a SQLite, dotykové okno 390×844 ako „iPhone“, push služba
nahradená simuláciou, povolenie udelené):

| Pokus | Výsledok |
| --- | --- |
| Postup z manuálu s obyčajným ťukaním | karta sa po otvorení **ukáže**, server má len odber počítača – predpoklad manuálu je správny |
| Po otvorení potiahnutie prstom začaté na nadpise | nič sa nezmení |
| Potiahnutie začaté na riadku „Zapnuté“ | `POST` registrácie 201 a `PATCH` 200, súhlas udelený, karta zmizne, odber iPhonu vznikne – **presne pozorovaný stav** |
| Potiahnutie začaté na riadku „Vypnuté“ | Správy sa vypnú celému účtu |
| Vypnutie, ktorého odpoveď appka už nespracuje (simulované zahodenie odpovede) | voľba na serveri vypnutá, súhlas aj odber ostanú; po zapnutí inde sa iPhone obnoví bez karty |

Príčina potiahnutia je nález 479 (riadok potvrdzuje už pri dotyku). Na snímke obrazovky je karta pod „Zapnuté“ vidieť bez
posúvania, takže samotné posúvanie k nej nie je potrebné.

**Ďalšie možnosti, neoverené na zariadení:**
- appka bola po ťuknutí na „Vypnuté“ zastavená skôr, než spracovala odpoveď (úzke okno, riadok vyššie);
- vypnutie prebehlo v Safari, nie v appke z plochy: nainštalovaná appka má vlastné úložisko, takže jej súhlas by ostal.

**Skôr nie:** stará verzia appky (test 1 na tom istom iPhone ukázal kartu „Potvrdiť upozornenia“, ktorá existuje len v novom
kóde, a testy 4 až 7 tiež prešli); zlyhaný zápis na server (počítač po obnovení ukázal „Vypnuté“).

**Záver po mapovaní:** príčina na iPhone majiteľa nebola potvrdená; rozlíšiť ju malo zopakovanie testu 2 bez dotyku na riadky
volieb.

**Zopakovanie (správa majiteľa, 24. 12. 2026): test 2 prešiel.** Appka z plochy iPhonu, bez dotyku riadkov „Zapnuté“
a „Vypnuté“ pri posúvaní: karta s potvrdením sa ukázala, po vypnutí Správ na počítači a potvrdení na iPhone zmizla bez chyby,
po obnovení stránky bolo na počítači „Zapnuté“ a upozornenie prišlo na zamknutý iPhone. Zapísané cez `rucny-test` (470
prešiel), takže krok 43 má **9/9 a dávka K96 je uzavretá**. Súvislosť prvého neúspešného pokusu s nálezom 479 je
pravdepodobná, ale **nepotvrdená**; 479 ostáva na opravu.

## 4. Nové nálezy

- **479** – potiahnutie prstom cez riadok voľby v Upozorneniach zmení nastavenie (`OptionRow.tsx`, `onPointerDown`).
- **480** – po prihlásení iného účtu v druhej karte prvá karta ukazuje pôvodný účet, ale zapisuje do nového. Reprodukované:
  karta 1 na Upozorneniach účtu A, v druhej odhlásenie A a prihlásenie B; „Vypnuté“ v karte 1 zmenilo voľbu účtu B.

Pri overovaní implementácie pribudli tri nálezy PO NASADENÍ mimo rozsahu K97 (neopravené):

- **481** – odhlásenie bez pripojenia skončí na chybovej stránke prehliadača namiesto úvodnej obrazovky (kód
  presmerovania je rovnaký ako na `main`).
- **482** – na mobile lišta o stave pripojenia prekryje tlačidlo „Menu“, takže počas výpadku sa nedá otvoriť.
- **483** – zoznam `CORS_ALLOWED_HEADERS` má meno, ktoré knižnica nečíta.

## 5. Mapovanie ostatných nálezov proti kódu `71da48ce`

- **471** – `AuthContext.logout` čaká na zrušenie odberu push (najviac 2,5 s) a až potom posiela `POST`; `logout_view`
  berie totožnosť z refresh cookie v čase požiadavky (`backend/accounts/views/auth.py`). Znova reprodukované na zlúčenom
  `main` (Chromium): B sa prihlásil počas odhlasovania A, potom bol B odhlásený (401) a starý refresh token A obnovu
  dostal (200). Príbuzný prípad: keď relácia A iba vyprší a prihlási sa B, odber A na tomto zariadení ostáva
  (doručovanie nekontroluje relácie) – automatické zrušenie pri vypršaní majiteľ v R147 odložil k 463 (len čítanie kódu).
- **475** – server dostane adresu odberu len od prehliadača (`remove_push_subscription_on_logout`); keď ten do 2,5 s
  neodpovie, riadok ostane. Keď sa karta zatvorí skôr, neodíde ani samotné odhlásenie. Reprodukované na zlúčenom `main`
  so skutočným serverom: bez zdržania sa riadok zariadenia pri odhlásení zmaže, so zdržaním čítania odberu o 5 s ostane aktívny.
  Keď prehliadač odber neskôr zruší, push služba odpovie 410 a server riadok deaktivuje (`webpush_delivery.py`, riadok 342),
  takže upozornenia chodia len vtedy, keď sa zrušenie v prehliadači neuskutoční (len čítanie kódu).
- **466** – `logout` v `finally` vymaže stav bez ohľadu na výsledok; HttpOnly cookies vie zmazať len server. Znova
  reprodukované na zlúčenom `main`: po kliknutí bez pripojenia je rozhranie na úvodnej stránke, po obnovení pripojenia
  vráti server účet A a `/dashboard` sa otvorí. Sama aplikácia reláciu po novom otvorení obnoví len, kým platí prístupový
  token (najviac 15 minút), lebo bez príznaku obnovy sa o obnovu nepokúsi (`lib/api.ts`, riadky 455 a 752; len čítanie
  kódu). Refresh token však ostáva v cookie a na serveri platí 7 dní.
- **469** – `login_view` overí heslo a token vytvorí bez zámku, obnova tokenu rovnako; obnova hesla mení heslo a potom pod
  zámkom používateľa zneplatní živé tokeny. `TokenRefreshSerializer` v simplejwt 5.5.1 (prečítaný nainštalovaný balík)
  `CHECK_REVOKE_TOKEN` pri obnove vôbec nekontroluje, takže samotné zapnutie tejto voľby by obnovu nepokrylo. Súbeh
  overený na PostgreSQL 16 v K96.
- **463** – nezmenený (tri miesta hrubého triedenia, R146 bez odpovede, `lib/api.ts` má 912 riadkov). Iná oblasť než
  ostatné: falošné odhlásenie pri dočasnej chybe.
- **473, 474, 476 až 478** – po nasadení; spoločné je, že viackrokové úkony s upozorneniami bežia v každej karte samostatne.
- **458, 460, 462** (odložené) – Späť po zmazaní konverzácie (štyri miesta, dva súbory nad 500 riadkov), tabuľky tokenov sa
  nečistia, rozpísaná registrácia ostáva v `localStorage`.

## 6. Stav zoznamu a fronty (24. 12. 2026)

Nálezy spolu 480. Otvorené: **HNEĎ 0, PRED NASADENÍM 43, PO NASADENÍ 139**. Hotových 263, z toho 3 čakajú na ručný test
(424, 425 a 427 z K84; 470 po zopakovaní prešiel). Fronta: 479, 471, 475, 480 (K97); potom čakajú na majiteľa 358, 379, 176, 262
a 391.
466 a 469 sú PRED NASADENÍM, do fronty K97 sa pridajú po schválení rozsahu.

**Odložené mimo K97 (návrh ďalších kôl):**

| Nález | Prečo nie teraz | Kedy |
| --- | --- | --- |
| 463 (stredný·L, PRED) | falošné odhlásenie pri dočasnej chybe; čaká na R146 a `lib/api.ts` (912 riadkov) potrebuje výnimku | K98, po odpovedi na R146 |
| 458 (stredný·M, PRED) | Späť po zmazaní vedie na zmazanú adresu; iná oblasť, dva súbory nad 500 riadkov | samostatne alebo s 463 |
| 473, 474, 476 až 478 (nízky·S, PO) | súbehy medzi kartami bez úniku údajov medzi účtami | po nasadení; riešiť až pri skutočných hláseniach |
| 460 (stredný·S, PO) | tabuľky tokenov sa nečistia; prevádzková úloha | spolu s hostingom (R1) |
| 462 (nízky·S, PO) | rozpísaná registrácia bez limitu | po nasadení |

## 7. Posúdenie návrhov A a B (karta K96, časť 9.11)

### 7.1 Návrh A – zapamätaná adresa odberu
- **Rieši** hlavný dôsledok 475: server dostane adresu aj vtedy, keď prehliadač neodpovie. Koncový bod ju už prijíma a maže len
  odber účtu z overeného tokenu.
- **Nerieši:** kartu zatvorenú skôr, než odíde samotné odhlásenie (to pokryje až zapísaný zámer odhlásiť sa, časť 8.6), ani 471,
  473 a 476 až 478.
- **Bezpečnosť:** adresa je citlivá, push sa na ňu dá poslať len s naším VAPID kľúčom a skript na našej stránke ju už dnes
  prečíta cez service worker. Ukladať spolu s ID účtu, nelogovať.
- **iPhone a Safari, výpadky:** iba `localStorage`, žiadne nové API, offline bez vplyvu.
- **Verdikt: urobiť** (S).

### 7.2 Návrh B – jeden zámok pre prehliadač (Web Locks)
- **Rieši** v jednom prehliadači 473, 476 až 478 a tú časť 475, kde iná karta začne registráciu skôr, než prehliadač odpovie.
- **Nerieši:** 471 (server), 474 a poradie zmien z dvoch zariadení.
- **Riziká:** zámky sú v Safari od iOS 15.4 a push od 16.4, takže podpora je. Neoverené je, či na iPhone `subscribe()` po
  čakaní na zámok ešte prejde (platnosť ťuknutia) a či karta pozastavená na pozadí zámok nedrží. Zámok sa drží počas
  sieťových volaní (limit API 30 s). jsdom ho nemá, testy z K96 by sa prepisovali a iPhone by potreboval celý ručný test znova.
- **Verdikt: teraz nie.** Zvyšné problémy, ktoré rieši (všetky PO NASADENÍ), neprenášajú údaje medzi účtami. Ak ho majiteľ
  chce, ako samostatné kolo.

## 8. Navrhovaný rozsah K97

Spoločná príčina vážnejších nálezov (466, 469, 471, 475, 480): o výsledku rozhoduje stav v okamihu spracovania (cookies,
úložisko prehliadača), nie účet, pre ktorý používateľ úkon spustil. Návrh preto viaže účet (alebo stav hesla) priamo na úkon,
namiesto ďalších časových poistiek. Poradie commitov: 469, 479, 471 server, 471 klient a 475, 480, 466.

### 8.1 469 – prihlásenie alebo obnova tokenu počas obnovy hesla (vysoký · M, PRED)
- **Príčina a dopad:** časť 5. Relácia vytvorená starým heslom alebo odcudzeným refresh tokenom prežije zmenu hesla (až
  7 dní). Treba presné načasovanie.
- **Riešenie:** refresh token ponesie odtlačok stavu hesla (HMAC cez `salted_hmac`); `SwaplyRefreshToken.verify()` ho porovná,
  takže platí pre obnovu aj pre registráciu push (`views/push.py`). Pohľad obnovy (`token_refresh_cookie.py`) musí použiť
  serializer s touto triedou a Google prihlásenie (`google_oauth_simple.py`, riadok 391) musí vydávať ten istý token.
  Neskoro vydaný token nesie starý odtlačok, lebo prihlásenie pracuje s údajmi spred zmeny.
- Tokeny bez odtlačku sa prijmú (nasadenie nikoho neodhlási) a dostanú ho pri prvej obnove.
- **Riziká:** prístupový token platí ešte najviac 15 minút; povýšenie hašovania hesla v Django raz odhlási ostatné relácie
  účtu; tokeny vydané pred nasadením chráni až prvá obnova (okno 7 dní).
- **Prečo nie inak:** vstavané `CHECK_REVOKE_TOKEN` obnova v simplejwt 5.5.1 nekontroluje a `get_user` máme vlastný. Zámky by
  potrebovali ID používateľa ešte pred serializerom a nepokryli by zmenu hesla v administrácii ani náhradnú cestu z 457.
- **Rozsah:** iba backend, bez migrácie. **Testy:** obnova a registrácia push so starým odtlačkom neprejdú; token bez
  odtlačku prejde a doplní sa; Google; súbeh z K96 na PostgreSQL.

### 8.2 479 – potiahnutie cez riadok voľby mení nastavenie (stredný · S, PRED)
- **Riešenie:** riadok voľby potvrdí len klik; `onPointerDown` sa odstráni (s ním aj zdvojený zápis). Vzhľad sa nemení.
- **Riziká:** reakcia na dotyk o zlomok neskôr. Prvý test v `OptionRow.extra.test.tsx` dnes vyžaduje voľbu už pri stlačení;
  nahradí ho test, že samotné stlačenie nevyberá a klik áno (zámerná zmena správania).
- **Testy:** Jest, Chromium s potiahnutím (dnes reprodukované), ručne iPhone.

### 8.3 471 – odhlásenie zasiahne iný účet (nízky · M, PRED)
- **Server:** odhlásenie prijme nepovinné `expected_user_id`; ak refresh token patrí inému účtu, nič nezneplatní, cookies
  nezmaže a `Clear-Site-Data` nepošle. Prihlásenie heslom aj cez Google zneplatní refresh token, ktorý prehliadač práve posiela
  (predošlú reláciu), takže relácia A neostane visieť. Overenie e-mailu nie: je to odkaz (GET), cudzí by ním vedel používateľa
  odhlásiť.
- **Google:** v produkcii je refresh cookie `SameSite=Strict` (`views/auth_helpers.py`), takže pri návrate z Googlu neprejde.
  Predošlá relácia sa preto zaznamená už pri začatí prihlásenia (do existujúceho stavu OAuth) a zneplatní sa až po úspešnom
  návrate; zrušené prihlásenie nikoho neodhlási.
- **Klient:** posiela očakávaný účet; pri nezhode nespustí druhé čistenie odberu (zrušilo by odber účtu B), obnoví zdieľaný
  príznak obnovy relácie a stránku načíta znova.
- **Zvyšné riziko:** ak požiadavka A odíde skôr, než príde odpoveď na prihlásenie B, cookies B sa aj tak zmažú a B sa prihlási
  znova (relácia A je vtedy zneplatnená).
- **Testy:** backend (nezhoda, zneplatnenie pri prihlásení, Google, overenie e-mailu), Jest, Chromium scenár 471 musí dopadnúť
  opačne. Očakávanému telu odhlásenia pribudne pole v `AuthContext.test.tsx`, `AuthContext.pushLogout.test.tsx`,
  `Dashboard.test.tsx` a `DashboardContent.renderShell.test.tsx`.

### 8.4 475 – na zariadení ostane odber odhláseného účtu (nízky · S, PRED)
- **Riešenie (návrh A):** po úspešnej registrácii zapamätať účet a adresu; ak prehliadač do 2,5 s neodpovie, odhlásenie pošle
  zapamätanú adresu (len pre ten istý účet). Čerstvo prečítaná má prednosť.
- **Zvyšné riziká:** bez `localStorage` ako dnes; kartu zatvorenú pred odoslaním požiadavky pokryje až 8.6 (variant A).
- **Testy:** Jest (pomalý prehliadač, iný účet), Chromium so zdržaním 5 s: riadok odberu sa zmaže.

### 8.5 480 – karta ukazuje pôvodný účet, ale zapisuje do nového (stredný · S, PRED)
- **Riešenie:** účet sa zapíše do `localStorage` na jednom mieste (`applyResolvedUser`, len neprázdny). Karta pri udalostiach
  `storage`, `visibilitychange` a `pageshow` porovná a pri dvoch rozdielnych účtoch stránku načíta znova; nie počas vlastného
  odhlasovania. Prihlasovacie okno Google hlavnú kartu neobnoví, lebo tá vtedy účet nemá.
- **Riziká:** rozpísaný text v starej karte sa stratí (karta ukazuje iný účet). Logika ide do nového hooku.
- **Testy:** Jest, Chromium s dvoma kartami (dnes reprodukované), na iPhone dve karty v Safari.

### 8.6 466 – odhlásenie bez pripojenia (stredný · M, PRED; rozhodnutie o správaní)
- **Príčina a dopad:** časť 5. R148 ho zaradil do ďalšieho kola po K96.
- **Variant A (odporúčam):** zámer odhlásiť sa zapísať do `localStorage` už pri kliknutí (účet a adresa odberu) a zmazať po
  potvrdení servera. Kým existuje, aplikácia najprv dokončí odhlásenie (pri štarte a pri udalosti `online`) a až potom robí
  čokoľvek iné; úspešné nové prihlásenie zámer zruší a `expected_user_id` zabráni odhlásiť iný účet (napr. po prihlásení
  cez Google). Obrazovka sa správa ako dnes. Voliteľná krátka hláška, že odhlásenie sa dokončí po pripojení, je nový text
  v šiestich jazykoch. Pokryje aj zatvorenie karty pri 475.
- **Variant B:** ponechať používateľa prihláseného a ukázať chybu. Navonok poctivejšie, ale mení doterajšie otestované
  správanie (`AuthContext.session.test.tsx`, riadok 170), treba vrátiť príznak obnovy a presunúť mazanie údajov a odber push
  na zariadení je už v tej chvíli zrušený (opätovné zapnutie na iPhone bez ťuknutia neoverené).
- **Riziká A:** nový stav spoločný pre karty; treba pokryť Google prihlásenie a poradie pri štarte. Prvá kontrola R136 tento
  variant nevidela, preto pred implementáciou dostane cielenú kontrolu.

**Veľkosť súborov:** `AuthContext.tsx` má 445 riadkov, nová logika ide do nových súborov, `lib/api.ts` sa nemení. Výnimka
z pravidla 500 riadkov netreba.

## 9. Kontrola návrhu podľa R136

Nezávislý kontrolór bez histórie diskusie posúdil prvú verziu: podpísaná cookie zariadenia na serveri namiesto A, bez B,
odhlásenie s očakávaným účtom, zámky pri 469. Pripomienky a ich overenie:

| Pripomienka | Overenie v kóde a vyhodnotenie |
| --- | --- |
| Zapísaný rozsah K97 obsahuje A aj B | áno (karta K96, časť 9.11, a fronta); majiteľ ich dnes nepovažuje za schválené, preto R155 |
| Pri nezhode účtov by klient aj tak zrušil odber účtu B a server by poslal `Clear-Site-Data` | potvrdené (`AuthContext.tsx` 402 až 409, `views/auth.py`); zapracované v 8.3 |
| Prvý návrh 466 (nemazať stav pri chybe) nestačí | potvrdené (`invalidateSession` a test v `AuthContext.session.test.tsx`); nahradené v 8.6 |
| 469 radšej odtlačok hesla v tokene než zámky | potvrdené (`serializers.py` simplejwt, `views/push.py`, Google); zapracované |
| Podpísaná cookie zariadenia je zbytočná | súhlas, vypadla; ostáva návrh A |
| Obnovovanie karty po zmene účtu potrebuje presné pravidlo | zapracované v 8.5 |
| Pri overení e-mailu reláciu nezneplatňovať | potvrdené (GET); zapracované v 8.3 |
| 479 je správne | — |

Nezaradené z kontroly: pri prihlásení iného účtu zrušiť odber, ktorý patril predošlému (kryje vypršanie relácie). R147 túto
oblasť odložil k 463, preto do K97 nejde.

### 9.2 Druhá kontrola – presný návrh 466 a ochrana 480 (pred implementáciou)

| Pripomienka | Vyhodnotenie a zapracovanie |
| --- | --- |
| Vysoká, 466: obnova tokenu z inej karty počas odloženého odhlásenia vydá nový token, ktorý zneplatnenie pôvodného nezasiahne | potvrdené. Server ukončí celú reláciu (claim `sid`: všetky živé tokeny a značka v cache, ktorú overí `verify()`), ostatné karty toho istého účtu sa zrušia pri udalosti úložiska a pri štarte ešte pred prvou požiadavkou |
| Stredná, 466: oneskorené odhlásenie bez platnej cookie by zmazalo nové prihlásenie | odložená požiadavka bez platného refresh tokenu dostane 200 bez zmeny cookies; klient ju neposiela počas prihlásenia heslom ani cez Google |
| Stredná, 480: karta by ticho prevzala účet B | hlavička sa dopĺňa, len keď chýba; pri zmene ID v `applyResolvedUser` sa stránka načíta znova |
| Záznam zapísať hneď pri kliknutí | zapracované (`rememberPendingLogout` pred čakaním na push), adresa sa doplní neskôr |
| `session_kept` pri štarte musí obnoviť príznak obnovy relácie | zapracované; poradie overuje test |
| Odhlásenie zo zastaranej karty by zrušilo odber účtu B | karta sa načíta znova bez uvoľnenia push |
| `salted_hmac` s `algorithm="sha256"` a kľúčom JWT | zapracované (`secret=SIGNING_KEY`) |
| Skok hodín dopredu po kliknutí | zvyškové riziko (časť 15); záporný vek sa berie ako 0 |

## 10. Dopad na E2E

Žiadny známy (len čítanie kódu, E2E sa nespúšťali). Prihlasovacie testy štartujú s prázdnym stavom, `global-setup` sa
prihlasuje raz, pomocník `googleLoginAudit` posiela odhlásenie s prázdnym telom (správa sa ako doteraz) a identitu
účtu žiadny test nepodvrhuje.

## 11. Čo treba od majiteľa

1. Otvoriť PR z vetvy `K97` a spustiť CodeRabbit a Codex (R135).
2. Po zlúčení a nasadení ručný test kroku 44 (`sablony/dymovy_test.md`): 479, 480 a 466.
3. Po zlúčení napísať „zlúčené“; zápis sa urobí na začiatku ďalšej dávky.

## 12. Kontrola po sebe (R103)

Návrh (pred implementáciou):

- V prehliadači (Chromium, produkčný build `71da48ce`, lokálny server, push služba nahradená simuláciou): test 2 a 479, 480,
  466, 471 a 475. 469 overil predchodca v K96 na PostgreSQL 16.
- Len čítanie kódu: deaktivácia odberu po 410, okno 15 minút pri 466, dopad na E2E a podmienky riešení v časti 8.
- Neoverené pri návrhu: skutočný iPhone a Safari, Railway, doručenie cez skutočnú push službu.

Implementácia (pred odovzdaním): vlastný diff produkčných súborov prejdený znova; hraničné vstupy v testoch (neplatný a
vypršaný záznam, nedostupné úložisko, token spred nasadenia, chybné telo odhlásenia); hláška v šiestich katalógoch pod
skutočným jazykom; manuál kroku 44 prejdený proti kódu; ochrana 480 overená pre všetky prihlásené zápisy (jediná trieda
`SwaplyJWTAuthentication`, `authentication_classes([])` majú len verejné koncové body, WebSocket správy neprijíma).

## 13. Schválenie a implementácia (24. 12. 2026)

Majiteľ schválil R155 A (479, 471, 475, 480, 469 a 466 bez spoločného zámku pre karty; 469 PRED) a R156 A.

| Commit | Nález | Obsah |
| --- | --- | --- |
| `887649bc` | 479 | voľbu upozornenia potvrdí len klik (`OptionRow.tsx`), test potvrdenia pri stlačení nahradený |
| `e540e4f3` | 469 | refresh token nesie HMAC odtlačok hesla; obnova aj registrácia push ho porovnajú |
| `162df9ca` | 475 | po registrácii sa zapamätá účet a adresa odberu; odhlásenie ju pošle, keď prehliadač neodpovie |
| `3eb7565c` | 471 | server: `expected_user_id` a `intent_age_ms`, ukončenie celej relácie (`sid`), nové prihlásenie ukončí doterajšiu |
| `9b8d0426` | 471 | klient posiela odhlasovaný účet a pri `session_kept` sa načíta znova |
| `61220854` | 480 | server odmietne zápis s hlavičkou iného účtu (409 `account_mismatch`), preklady a CORS |
| `1cdcf1e9` | 480 | karta si pamätá účet stránky, zápisy ho nesú; zmena účtu stránku načíta znova |
| `2fd553a1` | 466 | zámer odhlásiť sa sa zapíše a dokončí pri štarte, po obnovení pripojenia, pri návrate a pred prihlásením |

Odchýlky od návrhu v časti 8: server ukončuje celú reláciu, nie len predložený token (druhá kontrola R136); logika 480
je v module `lib/accountSwitch.ts`; voliteľná hláška z R156 je doplnená („Odhlásenie sa na serveri dokončí po obnovení
pripojenia.“, šesť jazykov, štandardný toast). Všetky produkčné súbory ostali pod 500 riadkov (`AuthContext.tsx` 489).

Zmenený existujúci test: `test_push_session_race` simuloval prihlásenie po obnove hesla objektom používateľa z pamäte
so starým heslom (token s odtlačkom starého hesla); teraz účet číta z databázy ako skutočné prihlásenie. Tvrdenia sú
rovnaké. Test beží len na PostgreSQL.

## 14. Overenie

- **Backend:** pytest na SQLite s pokrytím 3 507 prešlo, 35 preskočených (pokrytie 87 %); PostgreSQL 16 (UTF-8,
  premenné ako v CI) 3 540 prešlo, 2 preskočené. 38 nových testov (8 pre 469, 24 pre 466 a 471, 6 pre 480).
- **Frontend:** celý Jest 903 sád, 15 608 testov prešlo; 13 nových testových súborov s 81 testami; `tsc` čistý; produkčný build
  prešiel. ESLint hlási len chyby, ktoré sú aj na `main` (`LoginForm.tsx`, `AuthContext.tsx`); `ruff` čistý, `black` by
  menil len súbory a riadky neupravené aj na `main`.
- **Pokazenia:** 99 zámerných pokazení (469 7, 475 5, 479 1, 471 21, 480 24, 466 41), testy zachytili všetky.
- **Súbeh 469 na PostgreSQL 16** (prihlásenie starým heslom zastavené pred vydaním tokenu, medzitým obnova hesla): na
  `main` obnova takého tokenu vrátila 200, s opravou 401.
- **Chromium** (produkčný build, `daphne`, SQLite, push služba nahradená simuláciou):
  - 466: odhlásenie bez pripojenia na počítači aj v mobilnom zobrazení – po obnovení pripojenia a novom načítaní sa
    odošle len odhlásenie, účet je odhlásený a starý refresh token dostane 401; pri nedostupnom serveri sa ukáže hláška
    a dokončenie prebehne pri udalosti `online`; štart so záznamom neprihlási; oneskorené odhlásenie nezasiahne účet B
    prihlásený mimo aplikácie ani cez formulár; druhá karta toho istého účtu sa zruší hneď.
  - 471: B prihlásený počas odhlasovania A ostal prihlásený, starý refresh token A dostal 401.
  - 475: s oneskorením prehliadača 0 aj 5 s sa riadok odberu pri odhlásení zmaže.
  - 479: potiahnutie cez riadok voľby (dotykové udalosti) nezapíše nič, ťuknutie zapíše.
  - 480: prihlásenie B v druhej karte načíta prvú znova; zápis zo starej karty dostal 409 a nič sa nezapísalo; priamy
    zápis s cudzím ID 409, so svojím 200; predbežná kontrola CORS hlavičku povoľuje.
  - 469: obnova pred zmenou hesla 200, po nej 401; prihlásenie starým heslom 400.
  - Krok 44 ako ho robí majiteľ: dve karty na prihlásení, A v prvej a potom B v druhej cez formulár (prvá sa sama
    načíta znova s B); zablokovaná požiadavka na odhlásenie (hláška, ktorá po chvíli zmizne, po F5 odhlásený a cookie
    preč, potom prihlásenie B).

## 15. Zvyškové riziká

| Riziko | Závažnosť |
| --- | --- |
| Obnova tokenu rozbehnutá počas odhlásenia alebo prihlásenia môže do prehliadača vrátiť staré cookies; prístupový token platí najviac 15 minút, obnovu značka relácie odmietne. Okno je dĺžka jednej požiadavky. | stredná |
| Keď odložené odhlásenie nezmaže push odber, cookies ostanú do opakovania, aby ho vedelo zmazať: obnovovací token je už zneplatnený, prístupový platí najviac 15 minút. | nízka |
| Riadok odberu predošlého účtu môže ostať, keď sa nový účet prihlási po neúspešnom odhlásení alebo bez odhlásenia (patrí k 463, R147). | stredná |
| Odhlásenie, ktoré práve letí, keď sa v tom istom prehliadači prihlasuje nový účet (v inej karte), môže zmazať jeho nové cookies; používateľ sa prihlási znova. | nízka |
| Overenie e-mailu s automatickým prihlásením posiela token bez čakania na dokončenie odhlásenia. Ak sa stretne s práve letiacim odloženým odhlásením, to môže zmazať nové cookies alebo aplikácia ostane do obnovenia stránky odhlásená. | nízka |
| Keď pri výpadku cache zlyhá aj zápis do databázy pri okamžitom odhlásení, starý refresh token ostane platný (správanie ako na `main`); prehliadač ho už nemá. | nízka |
| Oneskorená udalosť `storage` (zmrazená karta) po novom prihlásení toho istého účtu môže kartu odhlásiť; po obnovení stránky je prihlásená. | nízka |
| Ak sa po kliknutí posunú hodiny zariadenia dopredu o viac, než mala relácia, pôvodná relácia sa nechá. | nízka |
| Po nasadení sa tokeny bez `sst` považujú za staršie než kliknutie; odtlačok hesla dostanú až pri prvej obnove. | nízka |
| Keď prihlásenie prepočíta uložené heslo silnejším algoritmom (po aktualizácii Django), ostatné zariadenia účtu sa pri najbližšej obnove tokenu jednorazovo odhlásia. | nízka |
| Rozpísaný text v starej karte sa pri jej načítaní znova stratí (480). | nízka |
| Bez `localStorage` (niektoré súkromné režimy) sa odhlásenie neodloží a adresa odberu sa nezapamätá, správanie ako doteraz. | nízka |
| Keď server neodpovedá, no prehliadač hlási pripojenie, odhlásenie sa zopakuje až pri ďalšom návrate, obnovení pripojenia alebo prihlásení. | nízka |
| Bez pripojenia skončí odhlásenie na chybovej stránke prehliadača (481) a relácia na serveri sa ukončí až pri ďalšom otvorení aplikácie. | nízka |

Možné zlepšenia (mimo K97, neschválené): prístupový token by mohol niesť `sid` a server by ho overil proti značke
ukončenej relácie (jedno čítanie z cache na požiadavku), čo zatvorí prvé riziko; druhé rieši plánovanie nálezu 463.

## 16. Neoverené

Skutočný iPhone a Safari (vrátane appky z plochy), Railway, doručenie cez skutočnú push službu, E2E (WebKit), CodeRabbit
a Codex.

## 17. Revízia PR #381 – CodeRabbit, 1. kolo (26. 12. 2026)

CodeRabbit skontroloval `388aa06b`: päť riadkových pripomienok, v tele recenzie štyri architektonické body, chýbajúce
docstringy a dva neoverené scenáre. Codex na tom istom commite nenašiel nič. Každú som overil proti kódu.

| # | Pripomienka | Verdikt | Riešenie |
| --- | --- | --- | --- |
| 1 | Vek zámeru sa počíta pred čakaním na CSRF token a pri opakovaní sa neobnoví | platná | `5772a45d`: vek dopĺňa každé odoslanie |
| 2 | Obnova vydá nástupcu, aj keď starý token nejde zneplatniť (závažná) | platná, regresia K97 | `fcfeecf7`: obnova chybu prepustí (401), odhlásenie sa nemení |
| 3 | Krok 44: potiahnutie aj ťuknutie musí byť na nevybranom riadku | platná | manuál upravený (vybraný riadok nezapisuje) |
| 4 | `refreshUser` mimo štartu (overenie e-mailu) obnoví identitu pri nedokončenom odhlásení | platná | `9c89cea4` a `bc3b29cd`: čakanie je v `refreshUser` |
| 5 | Zdieľaný kľúč: zápis alebo mazanie jednej karty zmaže zámer inej | platná, úzke okno | `1af244e9`: kľúč pre každý zámer, bez spoločného zámku |
| A1 | Okamžité odhlásenie vráti 200 aj po chybe databázy; značka relácie sa pri výpadku Redis nezapíše | správne, len pri dvoch výpadkoch | nezmenené (riziko v časti 15) |
| A2 | Prihlásenie heslom chybu ukončenia doterajšej relácie len zaloguje; Google ukončí len reláciu zo začiatku | správne, nie regresia (`main` neukončoval nič) | nezmenené |
| A3 | Odložené odhlásenie vráti 200, aj keď sa nezmaže push odber | platná | `ce8ec49c`: `logout_failed`, klient pokus zopakuje; do logu len typ chyby; test s riadkom odberu `256ba487` |
| A4 | Starý server počas nasadenia nové polia ignoruje | len počas nasadenia a len odhlási | nezmenené |
| D | Docstringy v dvoch testových súboroch | platná (pravidlo projektu) | `5b0a6108` |
| N1 | Letiace odhlásenie v inej karte môže zmazať cookies nového prihlásenia | známe (časť 15) | nezmenené, vyžaduje spoločný zámok, ktorý majiteľ vylúčil |
| N2 | Oneskorená udalosť `storage` po novom prihlásení odhlási kartu | úzke | nezmenené (riziko v časti 15) |

- **Bez nezávislej kontroly R136:** všetky opravy sú malé a držia sa schváleného návrhu, žiadne nové správanie pre
  používateľa okrem opakovania pokusu pri A3.
- **Vlastná kontrola diffu:** prvá verzia opravy 4 dala čakanie pred kontrolu prebiehajúceho odhlásenia, takže potomok
  mohol počas odhlasovania spustiť druhé odhlásenie bez adresy odberu. Opravené pred nahraním (`bc3b29cd`, 2 testy).
- **Bod 2** vznikol v K97 prepnutím obnovy na vlastný token, ktorého `blacklist()` chybu databázy pohlcuje.
- **Bod 5:** zámery sa dokončujú od najnovšieho; starší sa dokončí pri ďalšom podnete (server novšiu reláciu neukončí).

**Overenie po opravách** (nahrádza čísla z časti 14):

- Backend SQLite 3 511 prešlo, 35 preskočených, pokrytie 87 %; PostgreSQL 16 3 544 prešlo, 2 preskočené.
- Jest 904 sád, 15 619 testov; `tsc` aj produkčný build prešli; ESLint hlási len to isté čo `main`.
- Skúšobné pokazenia opráv 1, 2, 4, 5 a A3: testy zachytili všetkých 10.
- Chromium s lokálnym serverom (počítač aj telefón): odhlásenie bez siete uloží zámer pod vlastným kľúčom; po obnovení
  siete stránka overenia e-mailu nepošle `auth/me`, kým sa odhlásenie nedokončí; vek zámeru 22 s zodpovedá času od
  kliknutia; server potom vracia 401. Bez zámeru stránka `auth/me` po overení pošle. Odpoveď overenia e-mailu bola
  nahradená.
- Neoverené: iPhone a Safari, opravy 2 a A3 v prehliadači (len testy, zlyhanie databázy sa tam nevyvoláva).


## 18. Revízia PR #381 – Codex a CodeRabbit, 2. kolo (26. 12. 2026)

Obe kontroly prebehli na `dedc151b`: jedna riadková pripomienka Codexu, dve riadkové CodeRabbitu a štyri architektonické
body v jeho súhrnnej recenzii. Všetkých sedem som overil proti kódu a reprodukoval dočasnými testami (potom zmazané).

| # | Pripomienka | Verdikt | Riešenie |
| --- | --- | --- | --- |
| 1 | Odložené odhlásenie po pomalom prenose ukončí novšie prihlásenie toho istého účtu (Codex) | platná, nová v K97 | nezmenené, majiteľ prijal (R157); č. 484 |
| 2 | Chyba databázy pri obnove tokenu vráti 401 a klient odhlási | platná, rovnako sa správa `main` | `f5f04ebb` |
| 3 | `refreshUser` povolí obnovu tokenu skôr, než zistí, že medzitým začalo odhlásenie | platná, regresia opravy z 1. kola | `14952964` |
| 4 | Po odloženom odhlásení môže na serveri ostať push odber | platná, medzera novej funkcie | č. 485, PRED (R157) |
| 5 | Oneskorená požiadavka so zneplatneným tokenom zmaže nanovo zaregistrovaný odber | platná, teoretická | č. 486 |
| 6 | Z dvoch zámerov odhlásenia sa posiela len najnovší | platná, teoretická | č. 487, PRED (R157) |
| 7 | Nepodarené prihlásenie ukončí doterajšiu reláciu | platná, regresia K97 | `d3258395` |

- **Nezávislá kontrola R136** (verdikt „upraviť“): identitu relácie pre bod 1 nezavádzať (po opätovnom prihlásení toho
  istého účtu by mohla nechať používateľa prihláseného aj po odhlásení). Spoločný zámok nezavádzať, hoci by zavrel aj
  súbeh pri bode 1 a okno s oneskorenou odpoveďou odhlásenia (R155). K bodu 2 doplnila, že zachytiť chybu nestačí:
  endpoint musí prestať overovať prístupovú cookie, chytať aj `InterfaceError` a rotovať v jednej transakcii. Mimo
  siedmich bodov našla č. 488 (overenie e-mailu).
- **Rozhodnutie majiteľa (R157):** opraviť 2, 3 a 7; body 1, 4, 5, 6 a overenie e-mailu zapísať (č. 484 až 488). Na jeho
  pokyn tým dávka prekračuje limit piatich nových nálezov.

**Opravy**

- **Bod 2** (`token_refresh_cookie.py`): endpoint neoveruje prístupovú cookie, rotácia je v `transaction.atomic()`,
  `DatabaseError` a `InterfaceError` vrátia 503 bez zmeny cookies a bez započítania zlyhaného pokusu, do logu ide len
  typ chyby. CSRF vynucuje middleware ďalej. Klient 503 už dnes berie ako prechodné zlyhanie, frontend sa nemenil. Test
  zlyhaného zápisu do blacklistu teraz čaká 503 namiesto 401 (zmena správania podľa R157), ostatné tvrdenia ostali.
- **Bod 3:** `settlePendingLogoutBeforeRestore` obnovu nezapína, len vráti, či server ponechal novšiu reláciu; zapne ju
  `refreshUser` až po kontrole, že medzitým nezačalo odhlásenie.
- **Bod 7:** prihlásenie heslom aj cez Google končí doterajšiu reláciu až po nastavení nových cookies.

**Testy a skúšobné pokazenia:** výpadok pri dopyte, pri spojení aj po zneplatnení starého tokenu (503, po zotavení sa
obnoví tým istým tokenom), šesť pokusov počas výpadku sa nezapočíta, CSRF platí, odhlásenie začaté počas čakania obnovu
nepovolí, zlyhanie vydania tokenov alebo cookies reláciu neukončí (heslo aj Google). Testy zachytili všetkých 14
pokazení (bod 2: 5, bod 3: 3, bod 7: 6).

**Prehliadač** (Chromium, lokálny server so simulovanou poruchou databázy, syntetické účty)

- Bod 2, počítač aj telefón: otvorená karta počas poruchy ostala na stránke (obnova 503), relácia sa neoznačila za
  neplatnú a obnovovacia cookie ostala. Po novom načítaní počas poruchy aplikácia po troch pokusoch ukáže úvodnú stránku,
  lebo identitu nevie overiť (pri chybe 5xx pri štarte sa tak správa aj `main`). Po obnovení databázy sa pri načítaní
  prihlási sama.
- Bod 7: prihlásenie v staršej karte zlyhalo (500); nová karta bez prístupového tokenu potom obnovila reláciu pôvodného
  účtu.
- Bod 3: štart s čakajúcim odhlásením staršej relácie – server reláciu ponechal, obnova prebehla, zámer zmizol.

**Overenie po opravách** (nahrádza čísla z časti 17):

- Backend SQLite 3 520 prešlo, 35 preskočených, pokrytie 87 %; PostgreSQL 16 3 553 prešlo, 2 preskočené.
- Jest 904 sád, 15 619 testov; `tsc` aj produkčný build prešli; ESLint na zmenených súboroch frontendu hlási to isté čo
  `main`; `ruff` čistý.
- Zoznam: `build.py --check` prešiel, testy zoznamu 786 prešlo, 2 preskočené.
- Neoverené: iPhone a Safari, Railway, skutočný výpadok databázy (len simulovaný), nepodarené prihlásenie cez Google v
  prehliadači (len testy), E2E, Codex a CodeRabbit na nových commitoch.

## 19. Revízia PR #381 – CodeRabbit, 3. kolo (27. 12. 2026)

Kontrola na `69047f8f`: súhrnná recenzia s dvoma architektonickými pripomienkami a jednou doplnkovou. Codex nenašiel nič.
Majiteľ rozhodol (R158): obe architektonické pripomienky zapísať, aplikačný kód nemeniť, k prvej doplniť postup.

| # | Pripomienka | Verdikt | Riešenie |
| --- | --- | --- | --- |
| 1 | Po návrate na staršiu verziu backendu môže znova platiť token z ukončenej relácie (závažná) | platná; stratí sa nová ochrana, pod úroveň `main` neklesne | bez zmeny kódu; postup v `README.md` |
| 2 | Pri výpadku spojenia počas prihlásenia klient nemá starú ani novú reláciu (menšia) | platná; oprava by bola neprimeraná | prijaté, bez zmeny |
| 3 | Pomocná funkcia `fail` v teste nemá popis (docstring) | platná | `1fc3e0b0` |

### 19.1 Návrat verzie

- Dočasná simulácia (tokeny z kódu K97, potom kód `main` nad tou istou databázou). K97 odmietol a `main` po návrate
  odmietol bežné odhlásenie, ale **prijal** nástupcu z obnovy súbežnej s ukončením relácie, token spred zmeny hesla, ktorý
  unikol zápisu do blacklistu, a token relácie, ktorej ukončenie zlyhalo na zápise do databázy. Posledné dva prípady sú
  širšie než pripomienka.
- Porovnanie s `main`: keď obnova dobehne tesne pred odhlásením, na `main` nástupca po odhlásení funguje aj bez návratu.
  K97 ho zapíše do databázového blacklistu, takže ostane neplatný aj po návrate.
- Pravdepodobnosť zneužitia je podľa odhadu veľmi nízka (súbeh alebo chyba databázy, návrat do 7 dní, token u niekoho
  iného a jeho použitie). Dopad: prístup k tomu účtu.

### 19.2 Poradie krokov – overenie (PostgreSQL 16, kód `main`, príkazy vybrané priamo z README)

- Príkaz až po spustení starej verzie: starý token sa pred ním obnovil (200), nová obnova po príkaze 401, ale získaný
  prístupový token na `/api/auth/me/` ostal 200. Okno teda ostáva.
- Príkaz súčasne s obnovou: nástupca po príkaze 200. Príkaz preto nesmie bežať popri požiadavkách.
- Zastaviť → zneplatniť → spustiť: zneplatnené 3, kontrola 0, staré obnovovacie tokeny 401, prístupové ešte 200 (platia do
  vypršania), nové prihlásenie 200. SQL variant: `INSERT 0 3`, počet 0, obnova 401.
- Neevidovaný token (zmazaný záznam): príkaz ho nezachytil (obnova 200); s novým `JWT_SIGNING_KEY` 401 aj prístupový.
- Evidencia: knižnica zapíše token pri prihlásení (`for_user`) aj pri obnove (`outstand`) skôr, než ho odpoveď odovzdá;
  obnova v K97 je jedna transakcia (`token_refresh_cookie.py`).

### 19.3 Nezávislá kontrola postupu (R136)

Kontrolór bez histórie diskusie posúdil postup v `README.md`. Podľa jeho správy poradie zastaviť → zneplatniť → spustiť,
oba príkazy aj SQL potvrdila aj jeho vlastná simulácia. Kontrola trvala asi 10 minút (približne 260 tisíc tokenov).
Osem pripomienok, všetky zapracované:

| Pripomienka | Overenie a zapracovanie |
| --- | --- |
| Vysoká: rozbehnuté alebo na CI čakajúce nasadenie nabehne aj po zastavení | `deploy.yml` predpokladá „Wait for CI“; doplnené do kroku 1 |
| Stredná: `0` nedokazuje, že služby stoja, chýbal postup pri inom čísle | doplnené do krokov 2 a 4 (príkaz sa smie opakovať, `0` druhé spustenie) |
| Stredná: Rollback vráti aj starý kľúč alebo pripojenie na databázu | `jwt.py` (záloha na `SECRET_KEY`); doplnené do kroku 5 |
| Stredná: cesta cez revert bola neúplná | doplnené: PR vopred, kontrola nasadenia služieb, strata návodu |
| Stredná: prístup sa dal zistiť až v núdzi | doplnené „Pripravte si vopred“ a upozornenie na verejné TCP proxy databázy |
| Nízka: nový kľúč rovnaký vo všetkých službách, účinný až po nasadení | doplnené do hraníc |
| Nízka: prístupové tokeny a WebSocket | `consumers.py` overuje len pri pripojení (nález 454); doplnené 15 minút do hraníc |
| Nízka: „podľa dokumentácie“ tvrdilo viac, než bolo overené | údaje o Railway sú označené ako výsledky vyhľadávania |

### 19.4 Prihlásenie pri výpadku spojenia

Nastane len vtedy, keď prehliadač už má reláciu a spojenie vypadne medzi spracovaním prihlásenia a doručením odpovede.
Treba sa prihlásiť znova; údaje sa nestratia a nikto nezíska prístup navyše. Oprava (odložené ukončenie alebo potvrdenie od
prehliadača) by pridala nový stav. Ukončenie doterajšej relácie pri prihlásení je zámer (nález 471). Overené čítaním kódu,
nie v prehliadači.

### 19.5 Neoverené a dopad na E2E

- Na Railway nič neskúšané. Ovládanie (Rollback vracia aj premenné, Abort, čas dobehnutia, `railway ssh`,
  `railway connect`) je len z výsledkov vyhľadávania, stránky dokumentácie sa z relácie nedali otvoriť. Skutočné názvy
  služieb a prístup do nich si majiteľ overí vopred.
- Dopad na E2E: žiadny, mení sa len dokumentácia.

## 20. Revízia PR #381 – CodeRabbit, 4. kolo (27. 12. 2026)

Kontrola na `0bf8d073`: súhrnná recenzia s dvoma architektonickými pripomienkami a jedna riadková k README. Codex nenašiel
nič. Majiteľ: dokumentáciu opraviť, ostatné zatiaľ iba analyzovať a predložiť odporúčanie.

| # | Pripomienka | Verdikt | Riešenie |
| --- | --- | --- | --- |
| 1 | Prihlásenie cez Google sa zastaví, keď pri odloženom odhlásení zlyhá len zmazanie push odberu | platná; nová v K97, úzke podmienky | bez zmeny kódu, dopísaná k č. 485 (R159) |
| 2 | Prihlásenie heslom po neúspešnom pokuse zahodí zámer aj s adresou odberu | platná; nie je regresia, je to č. 485 | bez zmeny kódu, rieši sa v kole 485 + 463 (R159) |
| 3 | Po reverte neplatí kontrola „nasadený commit je spred K97“ | platná | opravený krok 6 v `README.md` |

### 20.1 Spoločná príčina

Jeden zámer a jedna odpoveď servera nesú dve úlohy. Ukončenie relácie musí prebehnúť pred ďalším prihlásením a prihlásenie
ho vie prevziať (č. 471). Zmazanie push odberu potrebuje obnovovaciu cookie odhláseného účtu a adresu zariadenia a
prihlásenie ho neprevezme. Google prihlásenie preto čaká na obe úlohy, prihlásenie heslom po úspechu obe zahodí (zámer v
kóde, drží ho test „počká na pokus o odhlásenie a po úspešnom prihlásení záznam zahodí“).

### 20.2 Podmienky a dopad

- **Pripomienka 1:** odhlásenie sa odložilo, pri opakovaní sa relácia ukončí, ale mazanie odberu zlyhá na databáze (inak
  nezlyhá: neplatná adresa sa preskočí a hash nepotrebuje kľúč). Google ukáže chybu prihlásenia; ďalší klik aj návrat na
  kartu to skúsia znova. Po prvom úspechu sa odblokuje, najneskôr po 7 dňoch. Údaje sa nestratia a nikto nezíska prístup
  navyše.
- **Pripomienka 2:** odhlásenie sa odložilo, posledný pokus o dokončenie zlyhal (databáza, časový limit), prehliadač odber
  pri kliknutí nezrušil a heslom sa úspešne prihlásil iný účet, ktorý na zariadení nemá zapnuté vlastné upozornenia.
  Upozornenia odhláseného účtu potom chodia ďalej. Na `main` sa neúspešné odhlásenie neopakovalo vôbec, K97 teda okno
  zmenšil.

### 20.3 Prečo nie jednoduchá spoločná oprava v klientovi

- Pustiť Google prihlásenie pri chybe odberu nestačí: server vtedy cookies nezmaže a prístupová cookie ešte overí
  odhlásený účet (dočasný test 27. 12. 2026: po odpovedi 400 obnova 401, `/api/auth/me/` 200; test zmazaný). Po zavretí
  okna Googlu by ho `recover()` v `useGoogleLogin.ts` prihlásil znova (čítanie kódu).
- Ponechanie zámeru po prihlásení heslom nepomôže: s novou cookie server reláciu nechá (`session_kept`) a odber nezmaže.
- Zrušenie opakovania pri chybe odberu (stav pred `ce8ec49c`) odstráni pripomienku 1, ale vráti pripomienku z 1. kola:
  odhlásenie hlási úspech a odber ostal.
- Spoločné riešenie je na serveri: odber viazať na reláciu, ktorá ho zaregistrovala, a s jej koncom ho zmazať alebo naň
  nedoručovať (plán č. 485 a 463). Mení model údajov, preto samostatné kolo, R136 a schválenie majiteľa.

### 20.4 Odporúčanie a dopad na E2E

Odporúčam K97 kvôli týmto dvom pripomienkam nemeniť, prvú dopísať k č. 485 a obe vyriešiť v kole 485 + 463.
Dopad na E2E: žiadny, mení sa len dokumentácia.

### 20.5 Rozhodnutie majiteľa (27. 12. 2026, R159)

Schválený variant A: kód K97 bez zmeny, prvá pripomienka je dopísaná k č. 485. Spoločné riešenie č. 485 a 463 ide na
samostatné kolo s kontrolou R136 a kvôli ochrane súkromia patrí medzi priority pred verejným spustením (obe sú v skupine
PRED NASADENÍM, na začiatku fronty prác a vo vlne 3; odpoveď zapísaná aj k R146). Rozsah K97 sa už nerozširuje.
