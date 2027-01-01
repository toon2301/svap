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
