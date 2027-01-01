# K103 – uzavretie K102 a návrh dávky (1. 1. 2027)

Vetva `K103` z `main` `00f4e76b` (po PR #386). Aplikačný kód sa nemenil: vo vetve je zoznam, táto karta a návrhové obrázky.

## 1. Uzavretie K102

PR #386 bol zlúčený 31. 12. 2026 o 09:01 UTC a nasadený na Railway (správa majiteľa). Ručný test kroku 49 prešiel vo všetkých
13 bodoch (dátum testu neuvedený). Zapísané k 287, 288, 289, 284, 283 a 36; OW-14 je v registri uzavretá (commit `8e9b50a2`).

## 2. Stav zoznamu po zápise

507 nálezov, otvorené HNEĎ 0, PRED 27, PO 151, hotové 294 (z toho 424, 425 a 427 čakajú na ručný test). Fronta má 5 položiek a
všetky čakajú na majiteľa. Nové v tejto dávke: 504 až 507 (4 z limitu 5).

## 3. Nové nálezy

### 3.1 Nález 504: nový a pôvodný text pri prezdieľaní (stredný, M)

| Prípad | Dnes | Overené |
| --- | --- | --- |
| Vlastné prezdieľanie, Nástenka a okno príspevku na počítači | dva rovnaké odseky, medzi nimi len medzera | prehliadač |
| Cudzie prezdieľanie | texty delí riadok pôvodného autora, štýl textov je rovnaký | prehliadač |
| Mobil, obrazovka príspevku, vlastné prezdieľanie | navyše chýba nápis „Znovu zdieľané“ | prehliadač a kód (`resharedOwn` je len vo `FeedPostCard.tsx`) |
| Prezdieľaný príspevok s fotkou | rovnaké bloky, vo dvojstĺpcovom okne sa obal rozpúšťa (`display: contents`) | len čítanie kódu |

Príčina: prezdieľaný príspevok je zámerne bez rámu (`SharedContentPreviewCard.tsx`) a pri vlastnom zdieľaní sa vynecháva riadok
pôvodného autora (`hideOwner={isSelfShare}`). Zdieľaná ponuka a portfólio rám majú.

**Varianty** (obrázky: [počítač](../navrhy/pc-zdielanie-texty-navrh.png), [mobil](../navrhy/mobil-zdielanie-texty-navrh.png),
[mobil tmavý](../navrhy/mobil-zdielanie-texty-tmavy-navrh.png); ide o úpravu len v prehliadači):

- **A – rámček** s riadkom pôvodného autora, ako pri zdieľanej ponuke. Odporúčam: hranica je najjasnejšia a vzhľad zostáva jednotný
  (R126).
- **B – farebná linka vľavo** s riadkom autora.
- **C – deliaca čiara a nápis „Pôvodný príspevok“** s riadkom autora; potrebuje nový text v šiestich jazykoch.

Pri každom variante sa riadok pôvodného autora ukáže aj pri vlastnom zdieľaní a na mobilnú obrazovku príspevku pribudne nápis
„Znovu zdieľané“ (rovnaký ako na karte; na obrázkoch táto obrazovka nie je). Okno zdieľania vykresľuje náhľad tým istým komponentom,
takže pri A a B sa rámček alebo linka ukážu aj v ňom.

- **Súbory:** `FeedPostSharedBlock.tsx` (188), `SharedContentPreviewCard.tsx` (476; ak by prekročil 500, nová časť pôjde do
  samostatného súboru), `FeedPostMobileDetailContent.tsx` (269). `FeedPostCard.tsx` (499) sa nemení.
- **Riziko:** dvojstĺpcové okno s fotkou (R53, R68). Pri A a B tam treba rozloženie ošetriť a overiť v prehliadači.
- **Testy:** so skutočným jazykom: vlastné a cudzie zdieľanie, s fotkou a bez nej, mobilná obrazovka; prehliadač počítač a mobil,
  svetlá aj tmavá téma.
- **Súvislosti:** 258 a 362 (pôvodný autor), 261 a 499 (redizajn zdieľania), 262 a R123 (Nástenka), 358 (text pri ponuke a portfóliu).
  Duplicita nie je. Prípadný väčší redizajn Nástenky môže vzhľad neskôr upraviť; táto malá zmena ho neblokuje.

### 3.2 Nález 505: šírka prepínača Správy/Žiadosti (nízky, S)

- **Meranie** (Chromium, 1440 px): prepínač 223 px od x=1189, vyhľadávanie 247 px od x=1177; rovnako v kostre.
- **Príčina:** `ConversationsList.tsx` (r. 603 a 684) a `ConversationsListSkeleton.tsx` dávajú prepínaču `px-3`, vyhľadávanie nie.
- **Oprava:** len pri variante `rail` (jediný počítačový zoznam) odsadenie odstrániť; mobil sa nemení. Skúška v prehliadači: 247 px a
  rovnaké okraje ([obrázok](../navrhy/pc-prepinac-spravy-navrh.png)).
- **Výnimka:** `ConversationsList.tsx` má 864 riadkov; počet riadkov sa nezmení.
- **Testy:** komponent aj kostra v paneli a na mobile; meranie šírok v prehliadači po oprave.

### 3.3 Nález 506: tlačidlo „Otváracia doba“ bez hodín (stredný, S)

| Firemný účet | Počítač (zadná strana karty) | Mobil (obrazovka ponuky) |
| --- | --- | --- |
| bez hodín | tlačidlo aktívne, po kliknutí sa nič nestane | tlačidlo vypnuté |
| s hodinami (pondelok, streda) | okno sa otvorí | okno sa otvorí |

- **Miesta zadnej strany karty:** profil, Vyhľadávanie a výsledky Sledovaní (spoločný `OfferCardBack.tsx`, podmienka len firemný
  účet). `RequestCardRow.tsx` kartu tiež používa, ale nikto ho neimportuje.
- **Stavy údajov:** `{}` (predvolené alebo vymazané na mobile), `null` (vymazané na počítači), dni s `enabled`. Vypnutý deň editor z
  údajov maže. „Má hodiny“ = aspoň jeden deň `enabled === true`.
- **Oprava:** spoločná funkcia v novom súbore, použiť ju v `OfferCardBack.tsx`, `ProfileOfferDetailMobileContent.tsx` a
  `ProfileOfferCardWithHours.tsx`. Bez hodín sa tlačidlo nezobrazí na počítači ani na mobile. Tlačidlo editora hodín ostáva.
- **Riziko:** nízke. Stránka hodnotení ponuky sa nemení.
- **Testy:** `{}`, `null`, všetky dni vypnuté, jeden zapnutý deň; karta na počítači aj obrazovka na mobile.

### 3.4 Nález 507: zhrnutie hodín spája nesúvislé dni (stredný, S)

Prevzaté z karty K102, časť 16.1; na `main` po PR #386 sú obe kópie `buildSummary` stále rovnaké.

- **Prejav:** po „Po–Pi 8:00–16:00“ a vypnutí utorka ostane „Po–Pi“. Zákaznícke zobrazenia a uložené údaje sú správne.
- **Oprava:** čistá funkcia v novom `openingHoursSummary.ts` pre oba editory; zatvorený deň skupinu ukončí. Formát sa nemení
  („Po: 08:00–16:00, St–Pi: 08:00–16:00“).
- **Testy:** zatvorený deň v strede, len pondelok a nedeľa, celý týždeň, víkend, iný čas v strede, žiadny deň, poradie kľúčov zo
  servera; oba editory so skutočným jazykom (sk, en); skúšobné pokazenie.

### 3.5 Poznámky bez čísla (`poznamky.md`)

- Žiadosti môžu pred načítaním ukázať prázdny zoznam (čítanie kódu, v prehliadači neoverené).
- Stránka hodnotení ponuky na mobile nevypíše otváracie hodiny, na počítači áno.
- `sections/OpeningHoursSection.tsx` nikto neimportuje.
- V editore hodín pri šírke 1024 až 1440 px posunie dlhší názov dňa polia času (kozmetika).
- Nové: `requests/RequestCardRow.tsx` nikto neimportuje.

## 4. Priority a závislosti celého zoznamu (PRED NASADENÍM, 27 nálezov)

| Stav | Nálezy |
| --- | --- |
| Možné teraz (návrh K103) | 500 (vysoký, S), 507 a 506 (stredný, S), 504 (stredný, M), 503 a 505 (nízky, S) |
| Treba rozhodnutie | 81 (R3), 498, 259 (vzhľad), 74 (R4), 186 (R7), 347 (R140) |
| Čaká na úkon majiteľa | 358, 245, 180, 266, 294, 207, 176 |
| E2E (Codex) | 223, 225, 295 |
| Väčšie, plánované samostatne | 261, 262 (R123), 265, 499 |
| Odložené zámerne | 285 (navigácia, súbor 490 riadkov) |

Mimo čísel: OW-05 (R6), OW-06 (patrí k nasadeniu) a N1 až N16 (nasadenie).

## 5. Navrhovaný rozsah K103

Poradie podľa závažnosti, každá oprava v samostatnom commite: **500, 507, 506, 504, 503, 505.** Dva nálezy sú staršie (500, 503).

- **500 (vysoký):** do auditného logu pôjdu len názvy zmenených polí, hodnoty ani časť overovacieho tokenu nie. Test nad zachyteným
  logom; existujúce testy logu hodnoty neoverujú. Bez migrácie. Pre vysoký dopad dám návrh pred implementáciou posúdiť nezávislej
  kontrole (R136).
- **503 (nízky):** doplniť `supports-[height:100dvh]:max-h-[90dvh]` do siedmich okien, rovnaká oprava ako pri 92 (potvrdená na iPhone).
  Ktoré okno je dosť vysoké, aby sa chyba prejavila, overené nie je.
- Ostatné podľa častí 3.1 až 3.4.

**Testy:** nové Jest testy a backendové testy pre 500, celé sady, skúšobné pokazenia, prehliadač (počítač aj mobil, sk a en, svetlá aj
tmavá téma). **Ručný test, krok 50:** 504 (počítač aj iPhone), 505 (počítač), 506 (počítač aj iPhone); nepovinne 507 (editor) a 503
(iPhone Safari); 500 sa ručne netestuje (R130).

**Dopad na E2E:** žiadny známy. `search-mobile-cards.spec.ts` otvára hodiny len na karte, ktorá ich má nastavené.

## 6. Čo do K103 nedávam

81 navrhujem ako samostatnú dávku K104: mení údaje, preto pred implementáciou kontrola R136. Lacné je to teraz, kým nie sú ostré
údaje. 498 potrebuje rozhodnutie o správaní a texte, 285 je zásah do navigácie, 259 potrebuje vzhľad, 176 čaká na vašu
kontrolu prekladov a veľké (74, 261, 262, 265, 499) idú zvlášť.

## 7. Otázky pre majiteľa

1. **R170:** variant A, B alebo C pri náleze 504? Odporúčam A.
2. **Rozsah K103** (500, 503 až 507) a jednorazová výnimka z limitu 500 riadkov pre `ConversationsList.tsx`? Odporúčam áno.
3. **R3 (81), číselné slugy:** A – zakázať ich pri tvorbe (predpona `u-`) a existujúce migrovať, alebo B – uprednostniť slug pred ID
   len vo frontende? Odporúčam A: B nerieši, že meno účtu a číslo účtu majú rovnaký tvar.

## 8. Schválenie majiteľa (1. 1. 2027)

- **R170:** variant A pri 504, vrátane „Znovu zdieľané“ v mobilnom detaile; rovnaký vzhľad na počítači, mobile a v oboch režimoch.
- **R171:** rozsah a poradie 500, 507, 506, 504, 503, 505; výnimka pre `ConversationsList.tsx` len na zarovnanie prepínača bez
  navýšenia riadkov; do ručného testu aj 507 a 503.
- **R3:** variant A pri 81, samostatná dávka K104. Pred realizáciou preveriť konflikty existujúcich adries, spätnú kompatibilitu
  odkazov a bezpečnosť migrácie údajov. V K103 sa nerobí.

## 9. Realizácia

Jeden nález = jeden commit. Vzhľad menia len 504 (R170), 505 (R171) a 506 (skryté tlačidlo); 503 upravuje iba výšku okien.

| Nález | Commit | Čo sa zmenilo | Ako overené |
| --- | --- | --- | --- |
| 500 | `6e39a46e` | Auditný log nesie len názvy zmenených polí (aj pri `DEBUG`) a pri neúspešnom overení e-mailu už ani časť tokenu. | Nový test nad skutočnými riadkami loggera, 4 skúšobné pokazenia, celý backend na SQLite. |
| 507 | `b087069a` | Oba editory hodín používajú jednu funkciu `openingHoursSummary.ts`; zatvorený deň ukončí skupinu. | Testy so skutočným jazykom, 3 pokazenia, Chromium (počítač aj mobilné zobrazenie). |
| 506 | `2349e6cf` | Bez zapnutého dňa sa tlačidlo „Otváracia doba“ neukáže (`activeOpeningHours.ts`, tri miesta). | Nové testy, 4 pokazenia, Chromium: firma bez hodín aj s hodinami, počítač aj mobil. |
| 504 | `7da56796` | Prezdieľaný obsah je v ráme s menom pôvodného autora; nápis „Znovu zdieľané“ je aj v mobilnom detaile. | Testy (nové aj upravené), 7 pokazení, Chromium: počítač aj mobil, svetlá aj tmavá téma. |
| 503 | `80851500` | Sedem spodných okien má v podporovaných prehliadačoch výšku `90dvh`; na počítači ostáva `85vh`. | Test tried, pokazenie, poradie pravidiel v skompilovanom CSS, jedno okno v Chromiu. |
| 505 | `2f8d5198` | Prepínač Správy/Žiadosti je na počítači rovnako široký ako vyhľadávanie, aj v kostre; mobil bez zmeny. | Testy, 3 pokazenia, meranie v Chromiu: 1440 px a 1024 px rovnaké okraje, mobil 366 px ako predtým. |

**Pri 504:** fotka pôvodného príspevku je vnútri rámu; majiteľ to 1. 1. 2027 definitívne schválil (R172). Rám má aj stav „pôvodný
príspevok nie je dostupný“ (tlmený). Pri tom som opravil staršie stlačenie mena autora v dvojstĺpcovom okne (pri 1280 × 660 mu
ostal 1 px). Pri veľmi nízkom okne s rozbalenými oboma textami treba okno posunúť o 33 px.

**Pri 503:** Chromium má `vh` a `dvh` rovnaké, skutočný účinok ukáže len iPhone Safari.

## 10. Nezávislá kontrola R136 k 500

Verdikt kontrolóra: „upraviť A“. Pripomienky som overil proti kódu a zapracoval:

- zoznam namiesto slovníka by v `log_profile_update` zhodil úpravu profilu (odpoveď 500 po uložení) – opravené na `list(changes)`;
- test tokenu musí ísť cez cestu, ktorá zápis naozaj volá (POST, overenie vráti `False`), inak prejde naprázdno;
- testy musia čítať skutočné riadky loggera `audit` (`assertLogs`), lebo logger má vypnuté `propagate`.

**Vedľajšie pozorovania mimo 500** (len zapísané, nič sa nemenilo; overené čítaním kódu):

- celý overovací token a tokeny obnovy hesla sa dostávajú do prístupových logov a Sentry – zapísané ako nález 508;
- `_sentry_before_send` (chybové udalosti) odstraňuje len citlivé hlavičky, `query_string` odstraňuje len variant pre transakcie
  (súvisí s 508);
- `PATCH …/dashboard/profile/` mení profil bez auditu; zmeny `username`, `contact_email`, `ico`, `district`, `company_name` a
  `is_public` sa neauditujú vôbec (súvisí s 502);
- `test_dashboard_views.py` pri teste auditu mockuje miesto, ktoré daný pohľad nevolá, takže audit neoveruje;
- pri `DEBUG=True` ostáva v auditnom zázname a v jednom logu prihlasovací e-mail (len vývoj).

## 11. Vlastná kontrola bezpečnosti a riziká

- Dávka nemení prihlasovanie, oprávnenia, koncové body ani databázu; nemá migráciu ani nové premenné.
- **Nízke:** kto číta auditný log zvonku, už v `changes` nedostane hodnoty; kód v repozitári ich nečíta.
- **Stredné, otvorené:** 508 (tokeny v prístupových logoch). Odporúčam zaradiť medzi priority ďalšej dávky po K104.
- **Neoverené:** skutočný iPhone a Safari, Railway, CI s PostgreSQL (spustí sa s PR), E2E.

**Dopad na E2E:** žiadny známy.

## 12. Kontroly celej dávky a stav po zápise

- Frontend: Jest 924 sád a 15 796 testov prešlo; `tsc` bez chýb; ESLint zmenených súborov 0 chýb a 2 staršie upozornenia;
  produkčný build prešiel.
- Backend: celá sada na SQLite 3581 prešlo, 36 preskočených. Návratový kód 1 spôsobil len prah pokrytia v `.coveragerc`
  (87,83 % oproti 94,8 %); CI beží bez merania pokrytia. PostgreSQL lokálne nebežal.
- Zoznam: `build.py --check` prešiel; testy zoznamu 761 prešlo, 1 preskočený. Je ich o 3 menej ako na `main`, lebo
  sa generujú pre každý otvorený nález a nezodpovedané rozhodnutie (zanikli 500, 503 a R3, pribudol 508).
- Po zápise: 508 nálezov, otvorené HNEĎ 0, PRED 22, PO 151; hotové 300 (z toho 6 čaká na zlúčenie). Na ručný test čakajú
  424, 425, 427 a po zlúčení 503 až 507.
- Fronta: nález 81 je na prvom mieste ako K104.

## 13. Kontrola PR #387 (CodeRabbit a Codex, 1. 1. 2027)

Codex na `243d107a` nenašiel závažné problémy. CodeRabbit mal štyri riadkové pripomienky, všetky označil ako Minor. Každú som overil
proti kódu; všetky boli platné a žiadna sa nebije s logikou Svaply.

| Pripomienka | Oprava | Commit | Overené |
| --- | --- | --- | --- |
| Chýbajúci docstring `test_audit_convenience_functions` | Doplnený; v tom istom súbore aj dvom ďalším funkciám a tri texty presunuté na začiatok funkcie (docstring má 11 z 11, predtým 5). | `0077decb` | `black`, `ruff`, 9 testov prešlo. |
| Manuál 507: zhrnutie hodín nie je hore, ale pod zoznamom dní | Krok 50 hovorí, že zhrnutie je pod zoznamom dní (až pod nedeľou) na počítači aj na telefóne. | `6d227493` | Čítanie kódu oboch editorov. |
| Manuál 503: pri dlhom obsahu nemusia byť nadpis, „✕“ a tlačidlá vidno naraz | Krok 50 hovorí, že sa posúvajú vnútri okna spolu s obsahom; okno nesmie zasahovať pod lišty Safari. | `6d227493` | Čítanie kódu troch okien. |
| Dlhé meno autora vyteká z náhľadu zdieľaného príspevku | `max-w-full` v spoločnej triede riadka, takže ho má tlačidlo aj neklikateľný riadok. | `5599f9cd` | Chromium (nižšie), 2 nové testy. |

**Dlhé meno (reprodukované pred opravou).** Neklikateľný riadok autora v ráme príspevku (dialóg zdieľania, nedostupný zdroj) nemal
obmedzenú šírku. Chybu zaviedla táto vetva pri 504: `self-start` riadok nenechá roztiahnuť na šírku rámu; na `main` tam nie je
(overené čítaním kódu `main`). Klikateľný riadok a riadky ponuky a portfólia meno skracovali správne.

- Meranie v Chromiu: počítač 1440 px a mobil 390 px, slovenčina, svetlý režim; mená s 3 a 35 znakmi, názov firmy so 100 znakmi a
  mená s približne 300 znakmi (bez medzier aj s medzerami); karta na Nástenke, dialóg zdieľania, dvojstĺpcové okno, mobilný detail.
- Pred opravou presah za rám: firma 114 px (nedostupný zdroj na počítači), 354 px (dialóg na počítači), 396 px (dialóg na mobile);
  mená s približne 300 znakmi 1552 až 1922 px.
- Po oprave 0 px vo všetkých podobách; dlhé mená končia tromi bodkami, krátke a 35-znakové sú celé; stránka sa do strán neposúva.
- Vzhľad variantu A sa nemení, fotka ostáva v ráme.
- Testy: `SharedContentPreviewCard.ownerProfile.test.tsx` (náhľad v dialógu zdieľania a nedostupný zdroj). Skúšobné pokazenie:
  s pôvodným kódom padnú 2 testy, bez `max-w-full` úplne 3.

**Kontroly po opravách:** celý Jest 924 sád a 15 798 testov prešlo; `tsc` bez chýb; ESLint oboch zmenených súborov bez chýb.
Backendový kód sa nemenil (len texty v testoch). Lokálne nebežal produkčný build (rieši ho CI).

**Neoverené:** skutočný iPhone a Safari, tmavý režim pri dlhom mene (ide len o šírku), ostatné jazyky pri tomto meraní.

Nové nálezy: žiadne. **Dopad na E2E:** žiadny známy.
