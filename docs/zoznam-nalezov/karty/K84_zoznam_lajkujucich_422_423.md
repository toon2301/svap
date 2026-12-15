# K84: zoznam lajkujúcich pri ponuke, dopyte a portfóliu (nález 262, etapa A, kroky A1 až A3), zmazanie nepoužívaného hooku (nález 422) a stav 403 pri otvorení konverzácie (nález 423)

**Vetva:** `K84` z `main` `4febe293` (po PR #367, K83). **Agent:** pôvodná dávka Claude; pokračovanie review Codex podľa R120. **Zadanie:** majiteľ 14. 12. 2026 schválil rozsah (rozhodnutie R118): nález 262, etapa A, kroky A1 až A3; R86 (iii) otvorenie profilu vo výsledkoch vyhľadávania; R86 (iv) navrhovaná heuristika počtu; R86 (i) a (ii) sa rozhodnú až pri kroku A4 (otvorené rozhodnutie R119); nález 422 zmazať nepoužívaný kód; nález 423 možnosť A, oprava s výnimkou z limitu 500 riadkov, pričom sa počet riadkov nesmie zvýšiť. Ďalej: nevytvárať nové vizuálne návrhy (platí schválený vzhľad R51 a R56), pracovať bezpečne, efektívne, čisto a dôkladne testovať podľa R103. Mimo rozsahu K84 sú krok A4 (profil), A5 (fotka na celú obrazovku, treba iPhone), etapy B a C a nálezy 416 až 419.

**Stav k 14. 12. 2026:** kroky A1 až A3 aj nálezy 422 a 423 sú v PR #368. Majiteľ následne poveril Codex dokončením review aj nálezov 424 až 427 v tej istej K84 a povolil cielenú výnimku pre dva dlhé súbory (R120). Toto pokračovanie opisuje časť 12; dve ďalšie pripomienky CodeRabbitu a ich opravy sú v časti 13. Oprava požiadavky ručného testu 422/423 podľa schválenia R121 je v časti 14. Aktuálny samostatný stav kroku 33 a opravy štvrtého review sú v časti 15. Nález 262 ostáva otvorený (A4, A5, etapy B a C); zlúčenie a požadované ručné testy dávky robí majiteľ. **Doplnok 15. 12. 2026:** PR #368 zlúčený (`zapis.py zlucene`) a krok 33 prešiel (časť 15, tabuľka aktualizovaná); nálezy 424, 425 a 427 zatiaľ čakajú na ručný test majiteľa (chýba testovacie prostredie pre 424/425, ponuka s aspoň 1 000 lajkami pre 427).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časti 2 až 6 sú jednotlivé nálezy a kroky; časť 7 sú nové nálezy 424 až 427; časť 8 je kontrola po sebe (R103); časť 9 dopad na E2E; časť 10 pripomienky botov; časť 11 čo zostáva a čo od majiteľa potrebujem.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Plán a testy sú v | Stav |
| --- | --- | --- | --- | --- |
| 0 | zápis štartu a schválenia | zlúčenie K83 a ručný test, nález 423 (`5d91c62e`); rozhodnutie R118, odpoveď na R86, otvorené rozhodnutie R119 (`f638444e`) | – | hotovo |
| 1 | nález 422 | zmazané `hooks/useErrorHandler.ts` a jeho test; upravené `hooks/index.ts` a `jest.config.js` (`68a01b7e`) | časť 2 | hotovo |
| 2 | nález 423 | `DraftConversationDetail.tsx` (541 → 540 r.) a nový test `DraftConversationDetail.chyba403.test.tsx` (`0e666cb6`) | časť 3 | hotovo |
| 3 | krok A1 | nový `likers/likersApi.ts`, zovšeobecnený `FeedLikersDialog.tsx`, kľúč `feed.likersUnavailable` v 6 jazykoch (`c00b7669`) | časť 4 | hotovo |
| 4 | krok A2 | nové `likers/LikersBubble.tsx`, `LikersDialog.tsx`, `LikersProfileOpenerContext.tsx`; upravené `OfferCardBack.tsx`, `ProfileOfferDetailMobileContent.tsx`, `SearchLayout.tsx` (`d6ccb067`) | časť 5 | hotovo |
| 5 | krok A3 | nové `likers/LikersHeartButton.tsx` a `likersBubbleShared.ts`; upravené `PortfolioCard.tsx` a `LikersBubble.tsx` (`c859c0bd`) | časť 6 | hotovo |
| – | záverečný zápis | `zapis.py hotove` pre 422 a 423, `zapis.py novy` pre 424 až 427, poznámka a fronta nálezu 262, manuál (nový krok 33 a oprava kroku 32), táto karta, `ZOZNAM.md` | časti 7 a 8 | hotovo |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit; prvý riadok najviac 72 znakov po slovensky (`K84: …` pre kód, `Zoznam: …` pre zápisy); agent len `git push -u origin K84` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho`, potom ostro, nakoniec `build.py --check`.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) **Spoločný kód bublinky.** Srdiečko, farby bublinky a pravidlá pre počet a ID sú v jednom súbore `likers/likersBubbleShared.ts`; používa ho bublinka pri ponuke (A2) aj pri portfóliu (A3) a karta portfólia podľa nich rozhoduje, či bublinku ukáže. Vzhľad sa tak nemôže rozísť medzi dvoma miestami (R51).
(b) **Nový obal `likers/LikersDialog.tsx`.** Dialóg sa vykresľuje do `document.body`, no udalosti React idú ďalej cez strom komponentov aj do klikateľnej karty alebo mobilného detailu. Obal preto zastaví len `click` (klik na pozadie dialógu by inak otočil kartu alebo otvoril detail); `keydown` sa zámerne nezastavuje, lebo dialógy počúvajú Escape a Tab na `window`.
(c) **Bublinka pri portfóliu je viazaná na zapnutý lajk (`onToggleLike`).** V režime „Usporiadať“ ani tam, kde karta lajk nemá, sa teda neukáže. Schválené návrhy túto otázku neriešia; zvolil som správanie, ktoré nič navyše nepridáva (podrobnosti v časti 6 a v poznámke nálezu 262).
(d) **Názov tlačidla bublinky je „Páči sa im to: N“**, nikdy „Páči sa mi to“ (tak sa volá tlačidlo lajku), a pri ponuke nemá `title`. Dôvod je E2E: pomocník `expectWatchLikeSummary` hľadá tlačidlo s názvom „Páči sa mi to“ a prvok s `title="Páči sa mi to"` (časť 9).
(e) **Počet lajkov na zadnej strane karty ponuky na počítači ostáva formátovaný po slovensky (`sk-SK`)**, ako bol; mobilný detail formátuje podľa jazyka rozhrania. Rozdiel je starší a len ho hlásim (nález 427).
(f) **Nálezy 422 a 423 sa riešili v samostatných commitoch pred krokmi A1 až A3**, aby sa dali preskúmať a vrátiť nezávisle.

## 2. Nález 422: zmazaný nepoužívaný `useErrorHandler.ts`

Majiteľ 14. 12. 2026 schválil zmazanie (R118). Po zmazaní `useApi.ts` (nález 420, K83) nepoužíva `hooks/useErrorHandler.ts` žiadny produkčný súbor. Zmazané: `frontend/src/hooks/useErrorHandler.ts` (94 r.), `frontend/src/hooks/__tests__/useErrorHandler.test.ts` (168 r.), riadok exportu v `hooks/index.ts` a riadok vylúčenia z pokrytia `'!src/hooks/useErrorHandler.ts'` v `jest.config.js`.

**Overenie.** Vyhľadanie názvu cez `frontend/src` aj `frontend/e2e` našlo pred zmazaním len definíciu, vlastný test a barel; po zmazaní nič. `tsc`, ESLint, celý Jest a produkčný build prešli (časť 8). Správanie aplikácie sa nemení.

**Zvyšok z K83.** Zastaraný riadok `'!src/hooks/useApi.ts'` bol pôvodne zapísaný v náleze 426; pokračovanie podľa R120 ho odstraňuje (časť 12).

## 3. Nález 423: stav 403 pri otvorení konverzácie nie je zákaz písania

**Príčina** (zistená po zlúčení K83, overená čítaním kódu aj backendom). `POST /auth/messaging/conversations/open/` vráti pri každom nedostupnom cieli (blokovanie v ktoromkoľvek smere, staff alebo superuser účet, neverejný účet bez už začatej konverzácie, neexistujúci alebo neaktívny účet) jednotné 404 (zámerne, aby sa cez tento koncový bod nedala zistiť existencia účtu; `OpenConversationView` v `backend/messaging/api/conversation_views.py` a `_can_open_direct_target` v `view_helpers_conversations.py`). Stav 403 odtiaľ prísť nemôže; jediným zdrojom je ochrana CSRF. `DraftConversationDetail.tsx` ho aj tak považoval za zákaz, takže po dočasnom zlyhaní CSRF ostala na stránke trvalá veta „Používateľovi momentálne nie je možné napísať.“ a rovnaký text v oznámení.

**Pôvodná oprava (možnosť A, R118).** Za nedostupnosť pri otvorení sa berie stav 404 alebo kód `recipient_unavailable`; veta o zákaze sa do `unavailableFallback` posiela len vtedy. Pri inom zlyhaní (vrátane 403) ukáže trvalá veta „Nepodarilo sa otvoriť konverzáciu. Skúste to znova.“. Oznámenie môže ukázať preložený kód alebo použiteľný text servera; záložnú vetu ukáže iba bez takého textu. Po tomto pôvodnom zásahu mal súbor 540 riadkov (predtým 541), s výnimkou R118; ďalšie malé prepojenie pre nález 424 schvaľuje R120 (časť 12).

**Aktuálne pravidlo po opravách 424/425 (R120):** kód `recipient_unavailable` má prednosť aj pri 403 a spolu s neutrálnou 404 znamená vetu o nedostupnosti na stránke aj v oznámení. Pri rozpoznanom CSRF 403 je v oboch miestach veta o zlyhaní otvorenia. Pri iných chybách môže oznámenie ukázať preložený kód alebo použiteľný text servera; záložná veta je až posledná možnosť. Samotné číslo 403 preto neurčuje text oznámenia.

**Overenie (nový súbor `DraftConversationDetail.chyba403.test.tsx`, 10 testov).** Skutočný `LanguageProvider` v sk aj en, skutočné pomocníky chýb, telá chýb ako na serveri (obyčajný text ochrany CSRF a obálka z `custom_exception_handler`); mockuje sa len sieťové volanie.

| Scenár | Výsledok |
| --- | --- |
| 403 s obyčajným textom CSRF | trvalá veta aj oznámenie ukážu vetu o zlyhaní otvorenia, nie vetu o zákaze |
| 403 v obálke chyby bez kódu zákazu | trvalá veta opisuje zlyhanie otvorenia; oznámenie ukáže preložený kód alebo použiteľný text servera, inak záložnú vetu o zlyhaní |
| 403 s kódom `recipient_unavailable` | zákaz: trvalá veta aj oznámenie ukážu vetu o zákaze |
| 404 | po doplnení nálezu 424 ukážu oznámenie aj trvalá veta rovnakú neutrálnu vetu o nedostupnosti |

Na pôvodnom kóde padá **6 z 10** testov, po oprave prechádza všetkých 10; **5 zámerných zásahov do kódu** (403 je znova zákaz; oznámenie dostane vetu o zákaze vždy; 404 prestane byť zákaz; kód `recipient_unavailable` prestane byť zákaz; trvalá veta je vždy o zákaze) zachytil vždy aspoň jeden test. Súbor bol po behu vrátený na pôvodný text.

**Pôvodný rovnaký vzor inde a následné opravy.** Pri pôvodnom overovaní `getMessagingErrorMessage` (`messagingApi.ts`) bral 403 ako „nedostupné“ aj pri ostatných akciách správ (425); oznámenie pri skutočnej nedostupnosti sa tiež líšilo od trvalej vety (424). Obe chyby sú následne opravené v pokračovaní K84 podľa R120 (časť 12). Aktuálne pravidlá sú uvedené vyššie a v záznamoch 424/425.

**Ručný test nie je požadovaný (R121):** bežné ovládanie aplikácie túto chybu CSRF spoľahlivo nevyvolá. Majiteľ schválil vykonané automatické overenie tejto vetvy ako postačujúce; dôkaz je vyššie a v časti 12. Pole `rucny_test` sa vynecháva, nevykonaný test sa neoznačuje ako úspešný (časť 14).

## 4. Nález 262, krok A1: zdroj zoznamu pre ponuku, portfólio a profil (bez viditeľnej zmeny)

Backend zoznamov (K27) existuje: `GET skills/<id>/likes/`, `GET portfolio/<id>/likes/` a `GET dashboard/users/<id>/profile/likes/`. Súbory `lib/api.ts` (912 r.) a `lib/feedApi.ts` (545 r.) sú nad 500 riadkov, preto je klient v novom súbore.

- **`likers/likersApi.ts` (71 r.)**: `likersEndpoint`, `listLikers` (stránkovanie kurzorom, rovnaký tvar odpovede ako pri Nástenke), `isLikersNotFound`. Neplatné ID vyhodí chybu bez volania servera.
- **`feed/FeedLikersDialog.tsx` (209 → 258 r.)**: nové voliteľné vlastnosti `source` (ponuka, portfólio, profil), `expectedCount` (počet lajkov z karty) a `onOpenProfile` (otvorenie profilu mimo dashboardu, R86 iii). Bez nich sa dialóg správa ako doteraz a jeho pôvodných 10 testov sa nemenilo.
- **Veta R56 „Zoznam lajkujúcich nie je dostupný.“**: ukáže sa pri 404 nového zdroja (server odpovie rovnako pri skrytej ponuke, bloku aj zmazanej položke) a pri každom zdroji, keď je odpoveď prázdna a karta hlási aspoň jeden lajk (R86 iv: server posiela zoznam bez počtu, takže „všetci lajkujúci sú skrytí“ sa dá poznať len z počtu na karte).
- **Preklady kľúča `feed.likersUnavailable`** v šiestich jazykoch: sk „Zoznam lajkujúcich nie je dostupný.“, en „The list of people who liked this is not available.“, cs „Seznam lajkujících není dostupný.“, pl „Lista osób, które to polubiły, jest niedostępna.“, de „Die Liste der Likes ist nicht verfügbar.“, hu „A kedvelők listája nem érhető el.“. Cudzie jazyky sú môj návrh a **čakajú na kontrolu rodenými hovorcami** (nález 176).
- **Testy (nové súbory, slovenské popisy):** `likersApi.test.ts` (25), `FeedLikersDialog.zdroje.test.tsx` (41, skutočný `LanguageProvider` v sk a en). **13 zámerných zásahov** do kódu a prekladu zachytili všetky.

## 5. Nález 262, krok A2: bublinka pri ponuke a dopyte, preklik na profil vo výsledkoch

**Čo vidí používateľ.** Na zadnej strane karty ponuky (počítač) a v mobilnom detaile ponuky je riadok „Páči sa mi to“ teraz schválená fialová bublinka so srdiečkom a počtom lajkov (R51, R52, R56): svetlý režim svetlofialová, tmavý tmavosivá, srdiečko vždy fialové a plné. Ťuk na bublinku alebo na text pred ňou otvorí zoznam „Páči sa im to“ („Liked by“); ťuk na človeka v zozname otvorí jeho profil. Pri nule lajkov sa bublinka ukáže s „0“ a po ťuknutí sa nič neotvorí. Nový vzhľad sa nevymýšľal, platí schválený návrh (`navrhy/pc-ponuka.png`, `navrhy/mobil-ponuka.png`).

**Súbory.** Nové `likers/LikersBubble.tsx` (spoločná bublinka, variant `row` pre počítač a `sheet` pre mobil), `likers/LikersDialog.tsx` (obal zoznamu, pozri technické rozhodnutie b) a `likers/LikersProfileOpenerContext.tsx` (ako sa otvorí profil podľa okolia). `OfferCardBack.tsx` (226 → 216 r.) a `ProfileOfferDetailMobileContent.tsx` (217 → 204 r.) len vymenili starý riadok len na čítanie za `LikersBubble`.

**Preklik na profil vo výsledkoch vyhľadávania (R86 iii).** Stránka `/search` nemá dashboardové počúvadlo okennej udalosti `goToUserProfile`, takže by klik na človeka v zozname nič neurobil. `SearchLayout.tsx` preto obalí obsah poskytovateľom `LikersProfileOpenerProvider` s `openUserProfileFromSearch` (rovnaké otvorenie profilu ako pri výsledkoch vyhľadávania: označenie pôvodu a zapamätaná poloha výsledkov). Inde ostáva predvolená okenná udalosť.

**Chyba, ktorú našiel až prehliadač.** Globálne CSS (`globals.css`, „Base button sizing“) dáva každému `button` výšku aspoň 36 px; jsdom ho nenačíta. Riadok „Páči sa mi to“ by sa po zmene na tlačidlo v prehliadači natiahol na 36 px (jsdom to nevidí). Oprava je `min-h-0` (rovnako ako pri bublinke lajku komentára) a stráži ju test (zásah „tlačidlo bez min-h-0“ ho zhodí).

**Existujúce testy upravené len minimálne (5 súborov):** `OfferCardBack.likes.test.tsx`, `ProfileOfferCard.likes.test.tsx`, `offerLikesTranslations.test.tsx`, `SearchOfferCard.mobile.test.tsx` a `OfferWatchMatchGrid.likes.test.tsx`. Upravili sa len zastarané tvrdenia (riadok len na čítanie, výplň srdca) a pri kliku sa mockuje `likersApi`.

**Nové testy (nové súbory, slovenské popisy):** `LikersBubble.test.tsx` (38), `OfferCardBack.bublinka.test.tsx` (18), `ProfileOfferDetailMobile.bublinka.test.tsx` (9), `SearchLayout.lajkujuci.test.tsx` (3). **28 zámerných zásahov** do kódu: 27 zachytili nové testy, 1 (vnorený `span` v počte) existujúce upravené testy.

**Kontrola v Chromiu** proti skutočnému Django backendu a `next dev` (počítač 1280×900 a mobil 390×844 s dotykom, sk aj en, svetlý aj tmavý režim, cudzí profil a `/search`): rozmery, farby, otvorenie zoznamu, Escape, návrat fokusu a preklik na profil bez chyby.

## 6. Nález 262, krok A3: bublinka pri portfóliu

**Čo vidí používateľ.** Pri položke portfólia s aspoň jedným lajkom je v pravom dolnom rohu karty malý fialový kruh so srdiečkom bez čísla (28 px, srdiečko 13 px, dotykový cieľ 32 px). Ťuk naň otvorí zoznam „Páči sa im to“ a detail položky sa neotvorí. Pri nule lajkov bublinka nie je. Názov položky sa pri dlhom názve skráti trojbodkou pred bublinkou; pri karte bez bublinky sa názov zalamuje ako doteraz.

**Súbory.** Nové `likers/LikersHeartButton.tsx` (81 r.) a `likers/likersBubbleShared.ts` (26 r.); `PortfolioCard.tsx` (178 → 203 r.) a `LikersBubble.tsx` (preberá spoločný kód, správanie sa nemení). Bublinka je v DOM za tlačidlom karty, takže prvé tlačidlo v karte ostáva to, čo otvára detail.

**Nové testy:** `LikersHeartButton.test.tsx` (29) a `PortfolioCard.bublinka.test.tsx` (19). **36 zámerných zásahov** do kódu (16 do tlačidla a jeho dialógu, 7 do spoločného kódu, 13 do karty) zachytili všetky; súbory boli po behu vrátené na pôvodný text.

**Kontrola v Chromiu na výslednom kóde (12 behov proti skutočnému Django backendu a `next dev`, všetky skončili kódom 0; výpisy len áno/nie a čísla):** počítač 1280×900 a mobil 390×844 s dotykom; cudzí profil sk a en × svetlý a tmavý režim (4 behy na počítači a 4 na mobile) a vlastný profil (počítač sk svetlý a en tmavý, mobil sk tmavý a en svetlý, spolu 4 behy). Spolu 60 bublín (5 v každom behu): každý kruh 28 × 28 px, srdiečko 13 × 13 px, tlačidlo 32 × 32 px, pravý okraj kruhu presne pod pravým okrajom tlačidla lajku (rozdiel 0 px vo všetkých 60), stred kruhu vo výške stredu názvu (odchýlka najviac 0,4 px), medzera medzi názvom a kruhom 8 px, `min-height` tlačidla 0 px. Svetlý režim: pozadie rgb(237, 233, 254), okraj rgb(221, 214, 254) hrubý 1 px, srdiečko rgb(147, 51, 234); tmavý režim: pozadie rgb(52, 55, 64), okraj priehľadný, srdiečko rgb(216, 180, 254). Karta bez lajkov nemala bublinku a jej názov sa neskracoval; názov sa skracuje len pri kartách s bublinkou. Zoznam mal vo všetkých 60 kontrolách presne očakávaný počet ľudí (3, 11, 1, 2 a 0): pri položke s 12 lajkmi, z ktorých jeden je zo skrytého profilu, ukázal 11 ľudí; pri položke s jediným lajkom zo skrytého profilu ukázal vetu R56. Ťuk na bublinku otvoril zoznam bez zmeny adresy; Escape ho zavrel a fokus sa vrátil na bublinku; klik na pozadie ho zavrel bez zmeny adresy; ťuk na kartu otvoril detail položky (vo všetkých 12 behoch). Ťuk na človeka v zozname (v 8 behoch s cudzím profilom) otvoril cestu začínajúcu `/dashboard/users/` a zavrel dialóg. V režime „Usporiadať“ (vlastný profil na počítači, 2 behy) bolo bublín pred 5, počas 0 a po dokončení 5. Rozloženie som porovnal so schválenými návrhmi `navrhy/pc-portfolio.png` a `navrhy/mobil-portfolio.png` (bublinka vpravo dole v riadku s názvom, skrátenie dlhého názvu trojbodkou, karta bez lajkov bez bublinky); odchýlky, ktoré treba potvrdiť, sú (a) až (d) nižšie.

**Rozdiely od návrhov, ktoré potvrdzuje majiteľ (R49; nič som neprerobil, len som ich vybral pri výklade návrhov):**
(a) číslo pri bublinke **ponuky** v tmavom režime má farbu `gray-100`, návrh ju neurčuje;
(b) srdiečko pri portfóliu má **13 px**, návrhy ukazujú 10,5 až 11,8 px podľa obrázka (zvolený kompromis);
(c) návrh ukazuje trojbodku pri názve aj pri tretej malej karte **bez lajkov**; dnešná karta bez bublinky názov zalamuje a to sa nezmenilo, skracuje sa len pri karte s bublinkou;
(d) bublinka sa viaže na zapnutý lajk, takže v režime „Usporiadať“ nie je.

## 7. Pôvodný zápis nových nálezov 424 až 427

Nasleduje pôvodné mapovanie. Majiteľ ich neskôr schválil do pokračovania K84 (R120); opravy a aktuálne overenie sú v časti 12.

| Nález | Čo | Skupina, dopad, zložitosť | Poznámka |
| --- | --- | --- | --- |
| 424 | Pri skutočnom zákaze písania ukáže oznámenie pri otvorení konverzácie všeobecnú vetu servera („Došlo k chybe pri spracovaní požiadavky“), trvalá veta na stránke „Používateľovi momentálne nie je možné napísať.“ Dve rôzne vety pre ten istý stav. | PRED, nízky, S | Príčina: server posiela `error_code: request_failed` a `getMessagingErrorMessage` mu dáva prednosť pred vetou o zákaze. Potvrdené čítaním kódu, dočasnou sondou v Jeste (sk aj en; vypisovali sa len áno/nie a počty) a sondou v Djangu. Možnosti: A (odporúčam) v `DraftConversationDetail.tsx` ukázať pri zákaze priamo vetu o zákaze; B zmeniť prednosť v `messagingApi.ts` (539 r., treba výnimku, zasiahne všetkých volajúcich); C nechať. |
| 425 | Stav 403 sa v oznámeniach ostatných akcií správ (otvorenie z profilu a ponuky, zdieľanie, preposlanie, odoslanie, akcie konverzácie) berie ako zákaz aj pri zlyhaní ochrany CSRF. | PRED, stredný, M | 11 miest volá `getMessagingErrorMessage` s `unavailableFallback`; v zázname sú vypísané. Najprv treba zmapovať, ktoré koncové body vedia vrátiť skutočné 403. Súvisí s 423 a 424, riešiť spolu. |
| 426 | Nepoužívané `PortfolioFeaturedCard.tsx` (32 r.) a `PortfolioGrid.tsx` (38 r.) a zvyšný riadok `'!src/hooks/useApi.ts'` v `jest.config.js`. | PO, nízky, S | Hľadanie celého názvu cez `src` aj `e2e` nenašlo nič okrem definícií. Rovnaký postup ako 420 a 422, mazanie len so súhlasom. |
| 427 | Počet lajkov na zadnej strane karty ponuky na počítači sa vždy formátuje `sk-SK`, na mobile podľa jazyka rozhrania. | PO, nízky, S | Starší rozdiel, krok A2 ho zachoval. V angličtine je to „1 234“ proti „1,234“. E2E pomocník povoľuje v čísle len cifry a medzery. |

## 8. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

| Kontrola | Výsledok | Ako je overené |
| --- | --- | --- |
| Cesta používateľa pred kódom | Opísaná pre ponuku (zadná strana karty, mobilný detail, vyhľadávanie), portfólio aj otvorenie konverzácie; mapovanie je v `karty/K63_vysledok.md` a pred kódom sa overilo znova | čítanie kódu a schválených návrhov |
| Test so skutočným jazykom | Nové testy dialógu, bublinky, kariet a chýb konverzácie (7 z 9 nových testovacích súborov) bežia pod skutočným `LanguageProvider` v sk aj en; texty sú v testoch zapísané výslovne. Zvyšné dva súbory (`likersApi.test.ts` a `SearchLayout.lajkujuci.test.tsx`) texty nezobrazujú | test so zapojením ako v produkcii |
| Vlastná kontrola v prehliadači | Ponuka, dopyt, `/search`, portfólio, vlastný aj cudzí profil; počítač 1280×900 a mobil 390×844 s dotykom; sk aj en; svetlý aj tmavý režim (A2 a A3, časti 5 a 6); našla sa a opravila jedna chyba, ktorú jsdom nevidí | Chromium proti skutočnému backendu a `next dev`; **nie skutočný iPhone** |
| Manuál prejdi sám | Krok 33 prejdený proti kódu: otočenie karty (`FlipButton`, tlačidlo „Otočiť“ v pravom hornom rohu), dvojité ťuknutie na mobilnú kartu (`handleCardClick` v `ProfileOffersMobileSection.tsx` aj v `SearchOfferCardMobile.tsx`: prvý ťuk skryje nápis „Ponúkam“ alebo „Hľadám“, druhý otvorí detail „Popis“), zatvorenie detailu „Zavrieť“, názvy v katalógoch sk aj en. Oprava v kroku 32: zastaraná veta o stave „403/404“ pri otvorení konverzácie (samotná 403 neznamená zákaz; kód `recipient_unavailable` má prednosť, rozpoznaná CSRF znamená zlyhanie otvorenia) | čítanie kódu a katalógov |
| Hraničné vstupy | Počet lajkov chýbajúci, 0, záporný, nečíselný (NaN) a desatinný (0,4 sa berie ako 0, väčšie čísla sa zaokrúhlia nadol); ID 0 a záporné; všetci lajkujúci skrytí (404 zo servera aj prázdny zoznam pri nenulovom počte); karta bez tlačidla lajku (režim „Usporiadať“) a karta bez detailu; prekreslenie z 0 na 1 a späť; stav 403 s obyčajným textom, s obálkou a s kódom | testy (spoločné pravidlá majú vlastné zásahy S1 až S4) a Chromium |
| Rovnaký vzor inde | Starý riadok „Páči sa mi to“ s číslom len na čítanie bol len na dvoch miestach a oba sú vymenené; `skills.likes` ďalej používajú len tlačidlá lajku (`OfferCardFront.tsx`, `ProfileOfferCardMobile.tsx`); `FeedLikersDialog` ďalej používajú karta príspevku, tlačidlo lajku komentára, mobilný detail príspevku a prehliadač fotky bez zmeny (`postId` a `commentId`); `PortfolioCard` sa v aplikácii používa len cez `PortfolioReorderableLayout`; rovnaký vzor ako 423 inde je nález 425 | vyhľadanie názvov a kľúčov v `frontend/src` a `frontend/e2e` |
| Vlastný diff ako cudzí | Prečítaný celý rozdiel proti `main` (produkčné súbory); žiadne osobné údaje, tokeny ani texty odpovedí v kóde, logoch či testoch; sondy a dočasné súbory zmazané; všetky dotknuté produkčné súbory pod 500 riadkov okrem `DraftConversationDetail.tsx` (540 r., výnimka R118, počet klesol) | `git diff origin/main` |
| Celý frontend | **854 súborov, 15 065 testov prešlo** (171 s) | `jest --coverage=false` |
| `tsc`, ESLint, build | `tsc --noEmit` bez chyby; ESLint na 27 zmenených súboroch bez chyby (1 staré varovanie `_summary` v `SearchLayout.tsx` r. 114, nie moje); `next build` prešiel | `tsc --noEmit`, `eslint`, `npm run build` |
| Preklady | `check:missing-translations`, `check:translation-quality` a `check:used-translation-keys` prešli | `npm run check:…` |
| Backend a E2E | **Nezmenené** (v rozdiele proti `main` nie je žiadny súbor z `backend/` ani z `frontend/e2e/`), preto sa backendové testy nespúšťali | `git diff origin/main --name-only` |
| Zámerné (mutačné) zásahy | 422: žiadne (len zmazanie); 423: 5; A1: 13; A2: 28; A3: 36; všetky zachytené, súbory po behu vrátené | skripty a zálohy mimo repozitára |
| Manuálny krok | Po nasadení treba urobiť krok 33 (ponuka, dopyt, vyhľadávanie, portfólio; počítač aj iPhone) | `sablony/dymovy_test.md` |
| **Nie je overené** | Skutočný iPhone (dotyk, tlačidlo bublinky 32 px, otvorenie a zatvorenie zoznamu); kontrola nových prekladov vety R56 rodenými hovorcami (nález 176); skutočná produkcia (Railway); E2E sa nespúšťali; ručne sa nedá vyvolať stav 403 pri otvorení konverzácie | – |

## 9. Dopad na E2E

Pôvodný dopad zmeny aplikácie sa týkal pomocníka `frontend/e2e/support/offer-watch-card-actions.ts`. V pokračovaní podľa R120 ho Codex upravil; aktuálne výsledky a limity overenia sú v časti 12.

- **`flipWatchCardBothWays`** ťuká na štítok „Páči sa mi to“ na zadnej strane sledovanej karty. Pri karte s **aspoň jedným lajkom** sa teraz otvorí zoznam lajkujúcich a nasledujúci klik na tlačidlo „Otočiť“ (`flips.nth(1).click()`) by zachytilo pozadie okna (podľa čítania kódu, E2E som nespúšťal). Pomocník preto v pokračovaní R120 po ťuknutí overí otvorené okno a zavrie ho (Escape). Pri karte s nulou lajkov overí, že žiadne okno nevzniklo.
- **`expectWatchLikeSummary`**: komentár „non-interactive“ už neplatí (riadok je teraz tlačidlo). Skutočne kontrolovaná štruktúra ostala splnená: štítok „Páči sa mi to“ je v samostatnom `<span>` práve raz; rodič obsahuje jedno srdiečko `M20.84 4.61`; posledný `span` je číslo; žiadny potomok `button`, `a`, `[role=button]`, `[tabindex]` (tlačidlo je samotný riadok, nie potomok); žiadne tlačidlo s názvom presne „Páči sa mi to“ a žiadny `[title="Páči sa mi to"]` (názov bublinky je „Páči sa im to: N“ a bez `title`).
- **`offer-card-translations.spec.ts`** (v poľštine a češtine sa preložený štítok lajku `likeLabel` nájde na zadnej strane presne raz ako samostatný `span`; slovenský štítok „Páči sa mi to“ ani poľský „Polubienia“ sa tam nesmú objaviť; test po otočení karty nikde neťuká na štítok), **`search-mobile-cards.spec.ts`** a **`portfolio-detail-back.spec.ts`** (`card.locator('button').first()` je tlačidlo karty, bublinka je v DOM za ním): bez dopadu podľa čítania.
- Nález 427 pôvodne narážal na regulárny výraz v `expectWatchLikeSummary` (len cifry a medzery). Pokračovanie R120 namiesto neho overuje presnú lokalizovanú hodnotu; formát 1234 overujú aj regresné testy a Chromium v sk/en.

## 10. Pripomienky botov

PR #368 kontrolovali Codex aj CodeRabbit na `24094ea0`. Tri odlišné hlavné pripomienky: fokus pri prvom pripojení portálu (hlásia obaja), oneskorené dočítavanie po zmene zdroja a nepresný opis oznámenia pri 403. Navyše neoverená drobná pripomienka k výberu prvkov podľa roly v testoch vyhľadávania a pripomienka k názvu PR. Pokračovanie podľa R120 ich rieši po overení kódu. Vlákna neuzatvárame ani neposielame odpovede botom; to robí majiteľ.

## 11. Čo zostáva a čo od majiteľa potrebujem

- **Po zlúčení a nasadení:** ručný test, **krok 33** manuálu (ponuka, dopyt, vyhľadávanie, portfólio; počítač aj iPhone). Nálezy 422 a 423 nevyžadujú ručný test podľa R121 (časť 14). Krok 33 má samostatný stav/históriu v časti 15 a čakanie pri otvorenom 262 vo FRONTE; zapisuje sa cez kartu, denník `zmena` a po úspechu zrušenie dôvodu čakania. Výsledky 424/425/427 sa zapisujú oddelene cez `rucny-test --nalezy`, až po zlúčení a iba podľa skutočných testov majiteľa. Príkaz `rucny-test --nalezy 262` sa nepoužíva.
- **Potvrdenie výkladu návrhov (R49):** body (a) až (d) v časti 6.
- **Nález 262 ostáva otvorený:** krok A4 (profil; mobilný a cudzí profil čakajú na R119), A5 (fotka na celú obrazovku, treba iPhone), etapy B a C.
- **Nálezy 424 až 427:** pokračovanie a schválenie R120 opisuje časť 12. Po opravách ostáva zlúčenie a pri viditeľných zmenách ručný test majiteľa; nevykonaný test sa nezapisuje ako úspešný.
- **Staršie čakajúce položky:** 358, 379, 176 (kontrola prekladov rodenými hovorcami, teraz aj veta R56 v 6 jazykoch), 391; nález 17 (opätovný klik na „Žiadosti“ volá `markAllRead`) je v kóde zámer podľa komentára v `Sidebar.tsx`.

## 12. Dokončenie review a nálezov 424 až 427 (Codex, R120)

Majiteľ v tomto chate poveril Codex pokračovaním existujúcej K84, schválil celý bezpečný plán a následne výslovne povolil minimálne prepojenie nových pomocníkov v `DraftConversationDetail.tsx` a `messagingApi.ts`. Rozhodnutie R120 je zapísané pred týmito zásahmi. Základ pokračovania: `24094ea0`, PR #368. Nemení sa schválený vzhľad, backendové oprávnenia, ochrana CSRF, jej opakovanie s novým tokenom ani filtrovanie blokovaných účtov.

### Opravy a oddelené commity

| Časť | Oprava | Commit |
| --- | --- | --- |
| Fokus (Codex P2 a CodeRabbit) | Existujúci `useFeedDialog` dostáva `ready: mounted`. Testy bublinky a portfólia žiadajú fokus hneď po otvorení, bez dodatočného Tab. | `b27aad5e` |
| Oneskorené stránky (CodeRabbit) | Prvá stránka aj dočítavanie patria jednému otvoreniu zdroja. Zrušený výsledok nezmení ľudí, kurzor ani stav nového načítania; nový zdroj vyčistí starý kurzor. Platí aj pri návrate na rovnaký zdroj. | `7fd0f085` |
| 425 | Malý pomocník `messagingCsrfError.ts` rozpozná konkrétne technické odpovede CSRF. Bežná alebo neznáma 403 sa automaticky nepreklasifikuje. Stabilné kódy, texty oprávnení, limity, žiadosti o správu a validácie ostávajú. `messagingApi.ts` má len import a krátke prepojenie podľa R120. | `a89a7ef2` |
| 424 | `conversationOpenError.ts` pri potvrdenej nedostupnosti pri otvorení dá prednosť rovnakej neutrálnej vete ako stránka. Pri ostatných chybách zostáva pôvodné poradie prekladu/textu servera a záložnej vety. V dlhom komponente je iba prepojenie podľa R120. | `124b9cd3` |
| 426 | Po opätovnom hľadaní mien aj ciest cez `src` a `e2e` odstránené dva nepoužívané obaly portfólia a zastaraný riadok `useApi.ts` v konfigurácii pokrytia. | `a6ef29f6` |
| 427 | Počet lajkov na počítači používa skutočný jazyk rozhrania ako mobil. Existujúci mock Sledovaných dopĺňa chýbajúce `locale`; očakávania overujú konkrétny formát, nie voľnejší regulárny výraz. | `9151e97d` |
| Drobnosť v testoch (CodeRabbit, pôvodne neoverená) | Test vyhľadávania vyberá človeka podľa roly tlačidla a dialóg podľa roly a názvu. Produkčný kód sa tým nemení. | `cf1c86ce` |
| E2E | Po otvorení zoznamu ho pomocník pred otočením karty zatvorí; nula nesmie otvoriť dialóg. Namiesto všeobecného regulárneho výrazu sa kontroluje presná lokalizovaná hodnota počtu. | `5017d51a` |

### Mapovanie 425 pred opravou (iba čítanie backendu)

| Akcia a volajúci | Odpovede, ktoré treba zachovať |
| --- | --- |
| Otvorenie z profilu a ponuky: `ProfileOffersSection`, `ProfileOffersMobileSection`, `useForeignProfileActions` | `OpenConversationView`: neutrálna 404 pri nedostupnom cieli; kontrola CSRF prebehne pred view. Otvorenie už existujúcej histórie sa nemení. |
| Odoslanie a prvá správa: `useConversationComposerController`, `DraftConversationDetail` | `SendMessageView`/`StartDirectMessageView`: konkrétne `recipient_unavailable`, `message_request_pending`, neutrálny 404 pri nepovolenom prístupe alebo akcii; tieto kódy majú stále prednosť. |
| Zdieľanie: `ProfileShareModal`, `OfferShareModal` | Zoznam úspechov a čiastkových zlyhaní sa nemení; pri nedostupnom zdroji 404 a konkrétne `messaging_shared_profile_unavailable`/`messaging_shared_offer_unavailable`. |
| Preposlanie: `ForwardMessageModal` | `ForwardMessageView`: neutrálna 404 pri nedostupnom zdroji, zachované čiastkové výsledky. |
| Vymazanie/skrytie: `useConversationActionsController`, `ConversationsList` | `DeleteMessageView` má skutočnú prázdnu 403 pre neautora; 404 pri neprístupnej konverzácii/správe. `HideConversationView` má 404 pri neprístupnej konverzácii. Tieto odpovede sa nemenia na CSRF. |

Riešenie nepotrebuje meniť backendovú odpoveď ani dopĺňať globálny CSRF kód: middleware už vracia rozpoznateľný technický text alebo HTML odpovede Django. Objekt s konkrétnym `code` alebo `error_code` sa za takú odpoveď nepovažuje. Kontrola iba vyberá hlášku, neudelí oprávnenie ani neopakuje požiadavku.

### Kontrola po sebe (R103) a výsledky

- **Cesta používateľa:** ponuka/dopyt a portfólio používajú skutočný `LikersDialog`/`FeedLikersDialog`; otvorenie konverzácie používa existujúci hook požiadavky. Overené čítaním volajúcich miest a existujúcimi integračnými testami vrátane zdieľania požiadavky a zmeny jazyka.
- **Skutočný jazyk:** regresné testy komponentov používajú `LanguageProvider` v sk a en; prednosť ostatných chybových kódov kontrolujú existujúce testy katalógov všetkých šiestich jazykov.
- **Hrany:** nové testy dočítavania skúšajú zmenu druhu zdroja, ID, príspevku, komentára, návrat po zatvorení a starú odpoveď počas nového dočítavania. Testy CSRF odlišujú technický text/HTML, konkrétny zákaz, prázdnu 403, 404, 429 a validáciu fotky. Existujúce testy obnovy CSRF tokenu prešli.
- **Mutačné overenie:** päť návratov pôvodnej chyby zachytených. Bez `ready` zlyhali 2 testy; bez stráže dočítavania 6; pri pevnom slovenskom formáte 1; bez zjednotenia vety 424 zlyhali 2; bez rozpoznania CSRF zlyhalo 17. Po každom zásahu sa obnovil opravený súbor.
- **Celý frontend:** 856 súborov, 15 099 testov prešlo, exit 0. Prvý celý beh odhalil dve zastarané očakávania v jednom neúplnom jazykovom mocku; po jeho doplnení prešlo všetkých 66 testov daného súboru a potom celý Jest. Runner na konci vypísal varovanie o neukončenom workerovi; testy ani timeouty sa kvôli tomu nezmäkčovali. Cielený beh oboch nových súborov s `--detectOpenHandles` prešiel (34 testov) bez hlásenia otvorených handle.
- **Typy, ESLint, build:** `tsc --noEmit -p .`, ESLint zmenených súborov a `npm run build` prešli pod Node 22.24.0. Produkčný build úspešne vytvoril cesty. Žiadne nové závislosti ani zmeny lockfile.
- **Preklady:** všetky tri projektové kontroly prešli, chýbajúcich kľúčov 0. Nové používateľské texty nevznikli.
- **Chromium:** 24 kontrol izolovaných skutočných komponentov pod skutočným `LanguageProvider`, so syntetickými odpoveďami siete a pomocným routerom mimo repozitára: 8 otvorení zoznamu a 16 scenárov správ. Počítač 1280 × 900 a mobil 390 × 900, sk a en. Okamžitý fokus, cyklus Tab/Shift+Tab, Escape, návrat na spúšťač, formát 1234 a správne oznámenie aj trvalá veta pri CSRF, bežnej 403, neutrálnej 404 a `recipient_unavailable`. Snímky počítača aj mobilu vizuálne prezreté. Toto nie je prechod celej produkčnej aplikácie ani skutočný iPhone.
- **E2E:** typová kontrola pomocníka a objavenie všetkých 36 variantov `offer-watch-card-actions.spec.ts` prešli. Beh proti Railway sa nevykonal: pracovná kópia nemá poverenia majiteľa. Oficiálny WebKit sa stiahol, ale hostiteľ nemá potrebné knižnice GTK4, Graphene, HarfBuzz ICU, Manette, Hyphen a GLES; správca systémových balíkov pre agenta nie je dostupný. WebKit/Safari preto nie sú označené za otestované a prijatý porovnávací stav E2E sa nemení.
- **Manuál:** krok 33 dopĺňa okamžitý fokus po Enter a zachovanie klávesnice v okne; porovnané so skutočným ovládaním v Chromiu. Ručný test majiteľa po nasadení, vrátane iPhone, ešte neprebehol.
- **Vlastný diff a bezpečnosť:** prečítané všetky produkčné zmeny; žiadna databázová migrácia, zmena autorizácie, filtre blokovaných ani zásah do `lib/api.ts`. Syntetické údaje a dočasné sondy ostali mimo repozitára. Zvyšné overenie je test na nasadenej verzii a v Safari/iPhone, nie známy otvorený bezpečnostný nález.

**Ďalšia kontrola: odporúčam** – nové spracovanie súbežných odpovedí a rozlíšenie CSRF si zaslúžia ďalšie kolo review. Všetky oprávnené pripomienky aktuálneho kola sú zahrnuté; nové nálezy z prípadného ďalšieho kola sa musia znovu overiť. PR otvára/zlučuje a review vlákna uzatvára majiteľ.

## 13. Druhé kolo review: slovenské HTML CSRF a samostatné ručné výsledky

Majiteľ v tomto chate schválil opravu oboch nových pripomienok a opätovný push na K84. Základ je `1c2d8ed6`, PR #368. Obe pripomienky CodeRabbitu sú oprávnené a označené **Minor**; ide o doplnenie nálezu 425 a bezpečný zápis ručných výsledkov, bez nových čísel nálezov.

| Pripomienka | Oprava a spôsob overenia | Commit |
| --- | --- | --- |
| [Slovenské Django HTML](https://github.com/toon2301/svap/pull/368#discussion_r4920219233) | `messagingCsrfError.ts` pri HTML odpovedi 403 rozpozná aj presnú slovenskú vetu „CSRF verifikázia zlyhala“ z pripnutého Django 5.2.18. Zachovaná prednosť `code`/`error_code`, skutočných zákazov aj pravidiel žiadostí. Skutočné slovenské a anglické HTML v novej syntetickej fixture; nový testovací súbor má 9 prípadov. | `a7562378` |
| [Samostatné výsledky ručných testov](https://github.com/toon2301/svap/pull/368#discussion_r4920219220) | `rucny-test --nalezy` mení len vybrané zlúčené položky čakajúce na test. Pri viacerých čakajúcich položkách je výber povinný; celý sa overí pred zmenou dát. Manuál oddeľuje krok 33 od nálezov 424/425 a vyžaduje samostatné overenie počtu aspoň 1000 pre 427. Nový testovací súbor overuje skutočné CLI v kópiách dát. | `76112a3f` |

### Kontrola po sebe (R103) a výsledky druhého kola

- **Dosiahnuteľnosť a jazyk:** skutočný `useConversationComposerController` volá `sendMessage` a spoločný výber chyby. Chromium so skutočným `LanguageProvider` a uloženým `appLocale` overil konečnú odpoveď po zlyhaní akcie; simulovaná je sieť a pomocné vstupné pole, nie výber hlášky. Slovenská odpoveď backendu musí vybrať jazyk rozhrania sk aj en. Backend zostáva zdrojom oprávnení.
- **Reprodukcia a regresia:** slovenské aj anglické HTML sa vygenerovalo priamo cez `django.views.csrf.csrf_failure`, Django 5.2.18, `DEBUG=False`, syntetický POST a jazyk sk/en. Nezávislá kontrola ho znovu vytvorila s bajtovo rovnakým výsledkom. Pred opravou zlyhali 3 z 9 nových testov; po oprave prešlo všetkých 9. Cielených 7 súborov vrátane obnovy CSRF a otvorenia konverzácie: **212 testov prešlo**.
- **Hrany a rovnaký vzor:** testy odlišujú slovenské a anglické HTML, jazyk backendu od rozhrania, stabilné kódy, obyčajný odkaz na CSRF v zakázanom HTML a iný HTTP stav. Používa sa existujúci spoločný pomocník, bez ďalšieho rozpoznávania vo volajúcich komponentoch. Obnova tokenu, počet opakovaní a backendové oprávnenia sa nemenia.
- **Celý frontend:** **857 súborov, 15 108 testov prešlo**, exit 0. `tsc --noEmit -p frontend`, ESLint zmenených súborov a produkčný build prešli pod Node 22. Typová kontrola bola dokončená až po builde, aby sa nepretekala o generované `.next/types`. Žiadne nové používateľské texty, závislosti ani zmeny lockfile.
- **Prehliadač:** **12 scenárov prešlo**, Chromium, počítač 1280 × 900 a mobil 390 × 900, sk/en, slovenské HTML, anglické HTML a skutočný kód `recipient_unavailable` so slovenským HTML v detaile. Overená správna hláška, zachovanie rozpísanej správy, opätovne dostupný vstup a jedno sieťové volanie. Oznámenia v oboch rozmeroch a jazykoch zachytené; snímky mobilu sk a počítača en vizuálne prezreté. Toto je izolovaná kontrola produkčného hooku so syntetickou sieťou, nie produkčné E2E ani iPhone.
- **Evidencia:** celý `pytest docs/zoznam-nalezov/testy -q`: **768 prešlo, 1 preskočený**. Existujúci variant presunu fronty na miesto 16 sa preskočil, pretože aktuálna fronta je kratšia; pravidlo preskočenia sa nemenilo. Výber jedného i viacerých nálezov, opakovanie neprešlého testu, nesprávny stav/vetva/číslo, duplicity, odmietnutie bez čiastočnej zmeny dát aj kontextu, suchý beh a návrat po zlyhaní generátora sú pokryté. Ruff prešiel; dotknuté Python súbory majú docstring pri každej funkcii a triede (100 %).
- **Manuál a údaje:** krok 33 porovnaný s kódom a s rozsahom 424/425/427. Úspech lajkujúcich nepotvrdzuje správy ani oddeľovač tisícov pri malom počte. Nevhodné alebo chýbajúce testovacie dáta znamenajú „nevykonané“, nie úspech. Žiadny výsledok ručného testu majiteľa sa týmto kolom nezapísal; existujúce `caka` zostáva. Po zlúčení sa zapisujú len majiteľom overené čísla cez `--nalezy`.
- **Diff a bezpečnosť:** prečítané všetky zmeny, nezávislá read-only kontrola bez nového oprávneného nálezu. Žiadny zásah do backendu, autorizácie, filtra blokovaných účtov, obnovovania CSRF ani súboru nad 500 riadkov. Žiadna migrácia. Repozitár obsahuje iba syntetické technické fixture, bez dát účtov alebo poverení.

**Zostáva neoverené:** Railway, WebKit/Safari a skutočný iPhone; limity prostredia z časti 12 trvajú. Ručné výsledky 424, 425 a 427 sa hlásia samostatne a pri nevykonaní ostávajú `caka`.

**Ďalšia kontrola: odporúčam** – ďalšie review má skontrolovať presné slovenské znenie Django a nový výber výsledkov; overené automatické testy nenahrádzajú ručný test nasadenej verzie. PR zostáva otvorené, zlúčenie a uzatváranie review vlákien robí majiteľ.

## 14. Tretie kolo review: požiadavka ručného testu 422 a 423 (R121)

[Pripomienka CodeRabbitu](https://github.com/toon2301/svap/pull/368#discussion_r4920979557), **Minor**, bola oprávnená: oba záznamy mali `rucny_test='caka'`, hoci ich krok 33 ručne neoveruje. Po zlúčení by zostali neuzavreté. Majiteľ po vysvetlení schválil odporúčanú opravu a ďalší push na K84; súhlas je zapísaný v **R121**, pred opravou dát. Základ tohto kola je `60ac399c`.

- **422:** ručný test nie je požadovaný, pretože ide o odstránenie nepoužívaného kódu bez zmeny správania. Pôvodný dôkaz vyhľadania referencií a automatických kontrol v časti 2 zostáva.
- **423:** majiteľ prijal už vykonané automatické overenie konkrétnej CSRF vetvy ako postačujúce: testy so skutočným `LanguageProvider` v sk/en a kontrola v Chromiu so syntetickou sieťou (časti 3 a 12). Toto rozhodnutie nenahrádza skúšku na skutočnom iPhone pri ostatných zmenách K84.
- **Zápis:** pole `rucny_test` sa odstránilo iba z 422 a 423. K pôvodným textom sa pripojil dôvod, dátum a R121. Ručný test sa nevykonal a nikde sa nezapísal ako `prešiel`. Stavy 424/425/427 ostávajú `caka`; zlúčenie stále vykonáva majiteľ.
- **Postup zápisu:** existujúce CLI nevie zrušiť požiadavku už hotovej položky. Použitá výnimka podľa `POSTUP.md`, časť 4: jednorazová úprava mimo repozitára cez existujúce `Dataset`, `Zdroj.odstran_kw`, pripojenie auditnej poznámky a `zapis_transakcia.vykonaj` (generátor a rollback). Najprv prebehla v zahodenej kópii, potom na skutočných dátach. Kód CLI sa nemení.

### Kontrola po sebe (R103)

Ide iba o dáta a dokumentáciu. Cesta je `zapis.py stav` a výpočet čakajúcich položiek v modeli, bez zmeny aplikácie alebo textov rozhrania. Manuálny krok 33 a časti 3/11 tejto karty sú zosúladené s R121. Pôvodné výsledky frontendových a prehliadačových testov z častí 12/13 platia pre rovnaký kód; v tomto kole sa neopakovali. **Dopad na E2E: žiadny.** Žiadne nové produkčné súbory, testy, závislosti ani migrácie.

- **Testy a model:** 42 existujúcich testov `test_model_polia.py` prešlo. Jednorazová kontrola rozdielu proti `60ac399c` potvrdila, že pôvodné polia 422/423 zostali rovnaké okrem odstráneného `rucny_test` a pripojeného auditu; ostatné záznamy sa zhodujú presne. Skutočné CLI po simulovanom zlúčení v zahodenej kópii ponechalo čakať iba **424, 425 a 427**. Pokus zapísať ručný výsledok pre 422 alebo 423 sa odmietol kódom 2 bez zmeny súborov kópie. Suchý beh `zlucene` a `build.py --check` prešli; na živej vetve sa zlúčenie ani ručný výsledok nezapísali. Ruff oboch záznamových súborov a `git diff --check` prešli. Rozšírená kontrola `stav.py` hlási staré E402 pri nezmenenom importe `hotove`; rovnaký výsledok bol overený aj na `60ac399c`, preto sa mimo rozsahu neopravoval. Kód skriptov sa nezmenil, preto sa celý frontend ani celá sada CLI testov znovu nespúšťali.
- **Diff a bezpečnosť:** prečítaný celý rozdiel; úprava je obmedzená na dve požiadavky, schválenie R121, denník, generovaný zoznam, kartu a manuál. Nevznikol nový otvorený bezpečnostný nález. Nálezy 424/425/427 naďalej vyžadujú samostatné skutočne vykonané ručné kontroly; 262 zostáva otvorený.

**Ďalšia kontrola: netreba** pre túto úzku evidenčnú opravu po overení modelu a simulácii zlúčenia; požadované ručné testy ostatných zmien K84 zostávajú.


## 15. Štvrté kolo review a samostatný ručný výsledok kroku 33

Základ je `c10d1ab0`, PR #368. Majiteľ po vysvetlení schválil opravu všetkých troch pripomienok a opätovný push na K84. Všetky sú **Minor**. [Stav PR](https://github.com/toon2301/svap/pull/368#discussion_r4925185268): 422/423 majú `pr='#368'` a odstránený text „PR čaká na otvorenie“ (`968ca37d`); rovnaký zastaraný údaj v aktuálnej poznámke 262 je opravený tiež. [Opis 403](https://github.com/toon2301/svap/pull/368#discussion_r4925185273): záznam 423 a karta rozlišujú prednosť `recipient_unavailable`, konkrétnu chybu CSRF a možný preložený kód/text servera (`881bf3fd`). Pôvodné pozorovania už nevyzerajú ako otvorené chyby 424/425/426; ich následné opravy sú výslovne uvedené. Staré zápisy denníka ostávajú históriou.

[Samostatný výsledok kroku 33](https://github.com/toon2301/svap/pull/368#discussion_r4925185256) sa nedá zapísať cez `rucny-test --nalezy 262`, lebo celý 262 zostáva otvorený. Používa preto túto kartu a existujúce čakanie pri 262 vo FRONTE. Nevzniká nový nález ani nový systém testov. `DONE_PR_TABLE_CASTOCNE` by nestačilo: je to iba opisný riadok PR bez stavu testu.

### Aktuálny stav samostatného testu K84 / krok 33

| Údaj | Stav |
| --- | --- |
| Časť nálezu | 262, etapa A, A1 až A3: zoznam pri ponuke/dopyte, vyhľadávanie a portfólio |
| Ručný výsledok | **prešiel** (majiteľ, 15. 12. 2026) |
| Rozsah | Základný krok 33: ponuka/dopyt, klávesnica, mobilný detail, vyhľadávanie a portfólio; počítač 4/4 a mobil 3/3 (podľa správy majiteľa), sk/en, svetlý/tmavý režim; skrytí lajkujúci (nepovinný bod) tiež prešli |
| Samostatné výsledky | 424, 425 a 427 sú osobitné testy; zatiaľ nevykonané (chýba pripravené testovacie prostredie pre 424/425, ponuka s aspoň 1 000 lajkami pre 427); ich (ne)vykonanie nemení výsledok tohto kroku |
| Čakanie zrušené | `fronta.py`, nález 262: dôvod čakania na krok 33 zrušený (`zapis.py fronta volne 262`, 15. 12. 2026); nález 262 ostáva otvorený pre A4, A5 a etapy B a C |
| Stav K84 | Zlúčená (PR #368, `zapis.py zlucene`, 15. 12. 2026); krok 33 prešiel, čím je splnená podmienka `POSTUP.md` časti 8 na zlúčenie K85. Poradie je zlúčenie K85 → nasadenie → jej vlastný krok 34 → až po jeho úspechu sa smie zlúčiť ďalšia dávka (K86); K85 sama na svoj krok 34 pred zlúčením nečaká (ten sa dá vykonať až po nasadení) |

**História tohto samostatného testu:** čakanie bolo založené v treťom kole review (časť 14), bez výsledku majiteľa. Majiteľ 15. 12. 2026 oznámil výsledok oddelene od 424/425/427: počítač 4/4, mobil 3/3, skrytí lajkujúci prešli, krok 33 celkovo **prešiel**. Zapísané do denníka (`zmena`) a do tejto karty; dôvod čakania v FRONTE zrušený. Automatické testy ani simulácie v kópiách dát sa do tejto tabuľky predtým nezapisovali ako ručný úspech; tento zápis je prvý skutočný výsledok majiteľa.

### Ako sa zapíše skutočný výsledok majiteľa

1. Po skutočnom zlúčení a nasadení majiteľ oznámi výsledok **kroku 33** oddelene od 424/425/427. Do tabuľky a histórie vyššie sa zapíšu výsledok, dátum a skutočne overený rozsah podľa jeho správy (zariadenia, jazyky a režimy, prípadné nevykonané body).
2. Rovnaký výsledok sa zapíše do denníka cez `zapis.py --na-sucho zmena --json <súbor>` a potom ostro. JSON má `datum` a `text`, napríklad text „K84, krok 33 (262 A1–A3): <výsledok>; <rozsah podľa správy majiteľa>; <čo nebolo vykonané>“. Netvrdí sa úspech celého 262, ktorému zostávajú ďalšie etapy.
3. Ak test **neprešiel**, čakanie zostáva; cez `fronta caka 262 --kto majiteľ --text …` sa doplní neúspech, dôvod a odkaz na históriu. Odhalená chyba sa zapíše podľa POSTUP časti 8 a opraví v opravnej dávke. Pri **nevykonanom alebo neúplnom rozsahu** zostáva výsledok `caka`; doplní sa, čo chýba. Skúška iba na počítači nenahrádza iPhone.
4. Až po úspechu celého požadovaného rozsahu sa zapíše **prešiel** a zruší **iba dôvod čakania na krok 33**. Ak záznam stále čaká len na tento test, použije sa najprv `zapis.py --na-sucho fronta volne 262`, potom ostrý príkaz. Ak pribudli iné dôvody čakania, ponechajú sa cez `fronta caka`; neodstránia sa hromadne. Po každom zápise sa skontrolujú `stav`, `build.py --check` a zhodnosť karty s frontou.
5. 262 zostáva otvorený pre A4/A5/B/C. R49/R119 sa tým automaticky nevybavia. Požiadavka ručného testu sa nevracia k 422/423; R121 zostáva v platnosti. Výsledky 424/425/427 sa zapisujú len ich vlastným `rucny-test --nalezy`.

**Hranica počítadla a blokácie:** počítadlo ručných testov v modeli zahŕňa iba hotové nálezy, teda po ich úspechu môže byť nula a krok 33 môže ďalej čakať vo FRONTE. `stav` preto namiesto „nič nečaká“ výslovne hovorí iba o hotových položkách a odkáže na FRONTU. `fronta caka` technicky preskočí len 262 pri výbere práce; zákaz zlúčenia ďalšej dávky, kým krok 33 neprejde, zabezpečuje postup časti 8 a kontrola majiteľa pred merge. Nejde o nový technický zákaz GitHubu. K84 sa neuzavrie iba na základe nulového počítadla.

### Kontrola po sebe (R103)

Cesta používateľa evidencie je `zapis.py stav` → FRONTA/262 → táto tabuľka a história → `zmena` → po úplnom úspechu zrušenie príslušného dôvodu čakania. Manuál a POSTUP boli zosúladené s touto cestou. Texty chyby aplikácie sa overili proti skutočnému komponentu/pomocníkom a existujúcimi testami so skutočným `LanguageProvider` v sk/en: **19 testov v dvoch súboroch prešlo**. Aplikácia sa nemení; nové vizuálne kontroly, build frontendovej aplikácie ani produkčné E2E sa v tomto čisto evidenčnom kole neopakovali. **Dopad na E2E: žiadny.** Pôvodné limity Railway/Safari/iPhone z častí 12/13 ostávajú; ručný test nebol vykonaný.


- **Celá evidencia:** `pytest docs/zoznam-nalezov/testy -q -rs`: **770 prešlo, 1 preskočený**, 134,57 s. Preskočený je pôvodný variant presunu fronty na miesto 16, pretože aktuálna fronta je kratšia; pravidlo preskočenia sa nemenilo. Dva nové generické testy používajú skutočné CLI v izolovaných kópiách dát: po úspechu všetkých hotových testov zostáva otvorená časť vo fronte, nesprávny selektor sa odmietne bez zmeny dát, neúspech/neúplné overenie ponechá čakanie a až úplný výsledok majiteľa + osobitné uvoľnenie odstránia príslušné čakanie. Pôvodný otvorený nález, ostatné hotové záznamy, rozhodnutia aj história zostávajú zachované.
- **Skutočné dáta K84:** v zahodenej kópii prebehli `zlucene K84` a potvrdenie iba 424/425/427. Počítadlo hotových testov bolo nula, 262 zostal otvorený a `stav` aj FRONTA naďalej zobrazovali „K84, krok 33: caka“. Výsledok cez `rucny-test --nalezy 262` sa odmietol bez zmeny súborov. Na živej vetve sa výsledky majiteľa ani zlúčenie nezapisovali.
- **Mutačné overenie:** návrat starej vety „nič nečaká“ iba v zahodenej kópii spôsobil zlyhanie oboch nových testov. Živý opravený skript zostal nezmenený. Súbory aplikácie sú zhodné so základom tohto kola.
- **Diff a ďalšia kontrola:** nezávislá read-only kontrola celého rozdielu a významového rozdielu dát našla ešte jeden zastaraný opis 424/425 v časti 3; bol opravený na pôvodné pozorovanie s výslovným nadväzným R120. Po dokončení kontroly neostal ďalší oprávnený nález. Ruff dotknutých pracovných Python súborov prešiel, upravená funkcia pri tom prišla o starú nepoužitú premennú `m`. Docstringy: `zapis_stav.py` 2/2, nový test 6/6, `test_celok.py` 31/31. Staré E402 v dátovom `stav.py` z časti 14 sa nemenilo. `build.py --check` a `git diff --check` prešli. Žiadne nové čísla nálezov, zmeny aplikácie, migrácie ani závislosti.

**Ďalšia kontrola: odporúčam** – skontrolovať samostatnú evidenciu čiastočného testu a jej pokyny pri ďalšom review. Automatické overenie toku evidencie nenahrádza skutočný krok 33 ani ručné výsledky 424/425/427.
