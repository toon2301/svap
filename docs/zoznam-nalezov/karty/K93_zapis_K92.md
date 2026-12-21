# K93 — zápis zlúčenia K92, výsledky kroku 40, mapovanie kandidátov a návrh rozsahu K93

## 1. Zápis zlúčenia K92 (PR #376)

PR #376 (vetva `K92`) zlúčil majiteľ 21. 12. 2026 o 08:12:40 UTC, merge `07fa1b7ce98da622abd3b7d11a4f6701851b2fd2` (overené cez `gh api repos/toon2301/svap/pulls/376`: `state` closed, `merged_at`, `merge_commit_sha`, 18 commitov, 47 zmenených súborov). `main` je po zlúčení `07fa1b7c` a jediný otvorený PR je diagnostický #191 (nezlučovať).

`zapis.py zlucene --vetva K92 --pr '#376' --merge 07fa1b7c --cas '21. 12. 2026 o 08:12 UTC'` označil ako zlúčené nálezy **272, 447, 449, 445, 446 a 448**. Hlavička zoznamu (`zapis.py zmena`) je prepísaná na `main` `07fa1b7c` (nový segment pred reťazec „predtým `main` `72feacd4` …“, ktorý sa nemenil).

## 2. Ručný test kroku 40 (správa majiteľa, 21. 12. 2026)

Krok 40 (`sablony/dymovy_test.md`) vyžaduje povinne 272, 447, 449 a 448 (počítač aj iPhone) a má jednu nepovinnú kontrolu (druhá dokončená výmena, v ktorej bol žiadateľom osobný účet bez vyplneného mena). Nálezy 445 a 446 sa cez `rucny-test` nezapisujú.

| Čo majiteľ nahlásil | Mapovanie na krok 40 | Zápis |
| --- | --- | --- |
| „272 – PREŠLO: správne zobrazenie aktuálneho názvu firmy namiesto e-mailu pri pridávaní recenzie na PC aj iPhone“ | bod „Meno recenzenta (nález 272)“, povinná časť | `rucny-test` 272 prešiel |
| „447 – PREŠLO: vyhľadávanie aktuálneho názvu firmy v zozname konverzácií a pri výbere členov skupiny; pôvodný názov sa už nevyhľadáva“ | bod „Vyhľadávanie v správach po premenovaní (nález 447)“ | `rucny-test` 447 prešiel |
| „449 – PREŠLO: obe časti testu na PC aj iPhone; zhoda mena má prednosť pred zhodou lokality; lokality s diakritikou a bez nej majú rovnakú relevanciu a poradie zohľadňuje čas úpravy“ | bod „Relevancia bez diakritiky (nález 449)“, obe časti | `rucny-test` 449 prešiel |
| „448 – PREŠLO: správne oslovenie v e-maile pri obnove hesla pre firemný aj osobný účet“ | bod „E-mail o obnove hesla (nález 448)“ | `rucny-test` 448 prešiel |
| „Nálezy 445 a 446 nevyžadovali manuálne testovanie“ | zhoduje sa s manuálom („Čo sa ručne netestuje“) | len poznámka |
| „Voliteľný scenár recenzie osobného účtu bez vyplneného mena nebol samostatne potvrdený“ | nepovinná druhá výmena v bode „Meno recenzenta“ | poznámka pri nálezu 272, nezapočítava sa |

Majiteľov súhrn „4/4 povinných testov prešlo, 0 nových nálezov“ sedí s tabuľkou. Každý test je zapísaný zvlášť (štyri volania `rucny-test --vetva K92 --nalezy <n> --vysledok prešiel --datum '21. 12. 2026'` s poznámkou), lebo každý má vlastný opis výsledku. Nezapísal som nič, čo majiteľ nepotvrdil: nepovinný scenár osobného účtu je v poznámke nálezu 272 ako nepotvrdený.

Súvis s K93: podobný scenár (osobný účet bez vyplneného mena v okne „Pridať recenziu“, tentoraz otvorenom z recenzií ponuky) pokrýva nález 450 (časť 6.4). Nepotvrdený nepovinný scenár z kroku 40 (cesta cez Žiadosti) tým nie je nahradený a ostáva samostatne nepotvrdený.

## 3. Kontrola po sebe (R103, primerane rozsahu zápisu)

Zápis mení len dáta zoznamu (`zaznamy_hotove_05.py`, `stav.py`, `polozky_*.py`, `zaznamy_nove_02.py`, `ZOZNAM.md`) a túto kartu, kód ani testy aplikácie nie. Plný rozsah R103 (body 1 až 7) sa preto týka až implementácie; tu platí bod 7 (ako je čo overené) a kontrola samotného zápisu.

- **Zdroj údajov o zlúčení:** `gh api repos/toon2301/svap/pulls/376` (nie odhad).
- **Zápis vs. správa majiteľa:** každý riadok tabuľky v časti 2 je citát alebo doslovné zhrnutie správy; mapovanie na krok 40 som overil čítaním `sablony/dymovy_test.md` (riadky 326 až 332), nie z pamäti.
- **Nasucho:** `zlucene` a `zmena` som pred ostrým behom spustil s `--na-sucho`; `rucny-test` som spustil priamo (zápis sa overil výpisom `stav` a `build.py --check`).
- **Reťazec `kod`:** zapísaný cez `zapis.py zmena` (dĺžka 8 002 → 8 931 znakov). Starý text je zachovaný za novým segmentom a začína slovami „predtým `main` `72feacd4`“ (overené výpisom `stav.STAV['kod']`).
- **Opravy mojich starších tvrdení.** V karte K91 (r. 797, časť „Nahlásené, nezmenené“, bod a) aj v správe majiteľovi som napísal, že `UserInfo.tsx` používa len `ProfileCard.tsx` a jeho test. To bolo nesprávne: `UserInfo` importujú a vykresľujú `ProfileMobileView.tsx` (import r. 8, použitie r. 692) a `ProfileDesktopView.tsx` (import r. 12, použitie r. 184). Správne je, že nepoužívaný je len `ProfileCard.tsx` (importuje ho len jeho test `ProfileCard.test.tsx`). Overené čítaním importov (`grep` v `frontend/src`). Zapísané ako nález **451** s touto opravou.
- **Aplikačný kód, testy, E2E:** nezmenené. Jest, `tsc`, ESLint, backendové testy a CI nebežali, lebo sa nič z toho nezmenilo (PR neexistuje).

## 4. Build a testy zoznamu

- `python docs/zoznam-nalezov/build.py --check`: prešiel (kód 0, `ZOZNAM.md` zodpovedá dátam).
- `PYTHONDONTWRITEBYTECODE=1 python3 -B -m pytest testy -q -p no:cacheprovider -rs` (z adresára `docs/zoznam-nalezov`, po zmazaní `__pycache__`): **762 prešlo, 2 preskočené** za 266 s. Obe preskočenia sú podmienené dĺžkou fronty (`testy/test_prikazy_fronta.py:36`: „fronta je kratšia než test vyžaduje“); fronta má 5 položiek a nemenila sa.
- `build.py --check` som po poslednej úprave dát (zosúladenie dvoch odkazov na riadky v poznámkach 252 a 348) spustil znova: kód 0, „ZOZNAM.md zodpovedá dátam“. Obsah tejto karty žiadny test nečíta (podľa vyhľadávania „karty“ v `testy/` čítajú karty len `test_k75_sken_oblast5.py`, ktorý berie kartu K75, a `test_prikazy.py`, ktorý z názvov kariet počíta ďalšiu dávku), preto sa po doplnení tohto bodu testy nespúšťali znova.

## 5. Stav zoznamu a fronty

Podľa `zapis.py stav` (po zápisoch): **451 nálezov**, otvorené HNEĎ 0, PRED NASADENÍM 41, PO NASADENÍ 132, hotové 244, z toho 3 čakajú na ručný test (424, 425 a 427 z K84). Ďalšie voľné: nález 452, rozhodnutie R139, dávka K94.

**Fronta má 5 položiek a všetky čakajú na majiteľa**, takže žiadna nie je voľná pre K93: 358 (ručné overenie na produkcii), 379 (dopyt na čítanie v prostredí s dátami), 176 (kontrola prekladov rodenými hovorcami), 262 (samostatné prebratie zobrazovania Nástenky pred etapami B a C, R123) a 391 (správanie opätovného odoslania verifikácie). Rozhodnutia bez odpovede: R1, R3, R4, R5, R6, R7, R10, R11, R12.

Z 41 nálezov PRED NASADENÍM možno bez ďalšieho rozhodnutia opraviť **252, 348, 193** (len dôkazné testy) a **174** (spolu s nálezom 450 z PO); evidenčne sa dajú vybaviť **204** a **17**. Ostatné majú čakajúce rozhodnutie, patria do inej oblasti alebo potrebujú zariadenie; rozdelenie s dôvodmi je v časti 6.6 (podľa výpisu `zapis.py stav` a textov nálezov).

## 6. Mapovanie kandidátov na K93

Dôkazné značky: **A** = test so zapojením ako v produkcii, **B** = jednorazová sonda (zmazaná po behu), **C** = len čítanie kódu.

### 6.1 Nález 252 – nekonečné opakovanie uloženia v mobilnom onboardingu (POTVRDENÉ, A/B)

**Príčina.** Efekt v `MobileOnboardingContext.tsx` (r. 266 až 273, komentár r. 264 až 265) volá `reconcileOnboardingState(stored, activeModule, isProfileEditMode)` a pri rozdiele kroku zavolá `setState`, ktorý stav hneď zmení a cez `persistState` (r. 216 až 245) pošle `PATCH`. Keď `PATCH` zlyhá, `.catch` vráti stav na predošlý (`setStored` s `previous`, ak sa medzitým nezmenil) a zapíše chybu. Tým sa zmení `stored`, efekt sa spustí znova s rovnakými vstupmi, zosúladenie sa opäť líši a celé sa opakuje bez ohraničenia a bez odstupu. Ostatné efekty, ktoré volajú `setState` (r. 285, 295, 308), majú ochranu cez referencie (`hasAutoStartedRef`, `previousModuleRef`, `previousEditModeRef`), takže sa neopakujú (overené čítaním r. 283 až 322). `DesktopOnboardingContext.tsx` taký efekt nemá (C).

**Spúšťač.** Trvalé zlyhanie uloženia, kým je používateľ na profile v kroku `home`, `profile_icon` alebo `edit_form`: výpadok siete, chyba servera, `429` (limit počtu požiadaviek; slučka ho sama zhoršuje) alebo `400` „Completed onboarding cannot be reopened.“, keď je onboarding na serveri už v konečnom stave a požiadavka ho chce zmeniť, napríklad po dokončení na inom zariadení (`backend/accounts/views/onboarding.py`, `_update_onboarding_state` od r. 57, podmienka r. 83 až 90, správa r. 88, C). Správanie pri `401` závisí od obnovy prihlásenia a nepreskúmal som ho.

**Dôkaz (B).** Jednorazová sonda v Jeste (simulované `useIsMobileState`, `useAuth`, `updateMobileOnboardingState`, `logClientError`; modul `profile`, krok `home`): pri zlyhávajúcom `PATCH` 3 001 požiadaviek a 3 000 zápisov chyby za 842 ms (slučku zastavilo až počítadlo v simulácii), pri úspešnom `PATCH` presne 1 požiadavka (po 10 aj po 200 prekresleniach). Prvé meranie bolo nepoužiteľné (60 s, `PATCH` 1 a vyše milióna zápisov chyby, počty si protirečili a slučka vyhladovala test), preto som sondu prepísal tak, aby volania počítala a slučku zastavila samotná simulácia; výsledok vyššie je z druhej verzie. Súbor sondy som po behu zmazal (`git status` ukázal len súbory zoznamu). **V skutočnom prehliadači ani na zariadení som to neoveril.**

**Dopad.** Opakované požiadavky na server a zápisy do protokolu chýb bez konca. Rýchlosť určuje len čas, za ktorý požiadavka zlyhá (úvaha, v prehliadači neoverené). V skutočnom prehliadači každé kolo čaká na odpoveď servera, takže sa rozhranie pravdepodobne nezasekne (neoverené). Bez trvalého zlyhania ukladania sa slučka nespustí, preto to nie je problém každého nového používateľa, ako by mohol naznačovať pôvodný názov nálezu („nekonečná slučka v mobilnom onboardingu nových používateľov“).

**Možnosti opravy** (R122: najjednoduchšia rovnako bezpečná):

| | Popis | Zmena | Posúdenie |
| --- | --- | --- | --- |
| **A** | Pamäť posledného pokusu (kľúč: krok pred a po zosúladení, modul, režim úprav) v **novom** súbore `onboarding/useMobileOnboardingReconcile.ts`; v Contexte sa efekt nahradí jedným volaním | nový hook, Context sa o niekoľko riadkov skráti (661 → menej) | odporúčam; vyžaduje jednorazovú výnimku z 500 riadkov bez zvýšenia počtu riadkov |
| B | Tá istá pamäť priamo v Contexte | +6 až 8 riadkov v 661-riadkovom súbore | výnimka so zvýšením počtu riadkov, horšie než A |
| C | Pri zosúladení neukladať na server alebo nevracať stav pri zlyhaní | mení význam `persistState`/`setState` pre všetky prechody | väčší zásah do schválenej logiky, nie |

**Riziko A.** Po zlyhaní sa zosúladenie skúsi znova až po zmene modulu alebo režimu úprav (alebo po obnovení stránky), nie sama od seba po návrate siete. Pôvodná slučka sa po návrate siete „uzdravila“ náhodou, lebo opakovala pokus (úvaha z kódu, nie meranie). Dáta sa tým nestrácajú, len tutoriál môže pri trvalom zlyhaní ukladania ostať na pôvodnom kroku. Je to jasne lepšie než nekonečné opakovanie a nevyžaduje časovače (R122). Rozhodol by som sám (technické rozhodnutie, R93 „Samostatnosť“), uvádzam ho pre úplnosť.

**Testy (plán).** Nový súbor so slovenskými popismi: zlyhanie uloženia = najviac jeden pokus pre rovnaké vstupy; úspešné uloženie = jedna požiadavka a zosúladený stav; nový pokus po zmene modulu a po zmene režimu úprav; zosúladenie, ktoré už nič nemení, pamäť zahodí; zámerný zásah (odstránenie ochrany) musí zachytiť aspoň dva testy. Existujúce sady onboardingu (`DashboardContent.onboardingHandlers`, `DashboardContent.moduleSwitching`, `useOnboardingHandlers` a ďalšie) musia prejsť bez zmeny. Kontrola v Chromiu proti skutočnému backendu s vypnutou sieťou (počet `PATCH` za pár sekúnd pred a po oprave).

### 6.2 Nálezy 348 a 347 – viditeľnosť pri priamom prístupe (C)

**348 (jasné).** Vetva `offer=None` v `review_hidden_from_user` (`accounts/services/offer_visibility.py` r. 40 až 72) po výnimke pre hodnoteného používateľa kontroluje len `is_public` a blok, `is_active` nie. Osirotená recenzia (ponuka zmazaná) neaktívneho hodnoteného používateľa je preto cez priame id dostupná a dá sa lajkovať. Pomocníka volá detail recenzie (`accounts/views/reviews.py` r. 244) a lajk (POST a DELETE, r. 305 a znova pod zámkom r. 338), takže oprava na jednom mieste pokryje všetky tri cesty. Oprava: v tej istej vetve (r. 62 až 64, kde sa dnes kontroluje len `is_public`) pridať podmienku `not getattr(reviewed_user, "is_active", True)`. Výnimka pre hodnoteného používateľa (r. 57 až 60) ostáva pred ňou, rovnako ako výnimka pre vlastníka v `offer_hidden_from_user` (r. 30 až 31), ktorý už neaktívneho vlastníka skrýva od 339. K tomu nový súbor testov: cudzí divák dostane 404 pri detaile aj pri lajku, aktívny používateľ a hodnotený používateľ ostávajú nezmenení, blok a súkromný profil ostávajú. Riziko nízke: zužuje sa viditeľnosť len pre neaktívne účty, ktoré vyhľadávanie už vynecháva (`searchable_user_q`) a ktorých ponuky `offer_hidden_from_user` skrýva od 339. Cudzí divák dostane pri skrytej recenzii už dnes odpoveď 404 s kódom `review_not_found` (detail r. 244 až 247, lajk r. 305 až 308), takže sa nemení tvar odpovede.

**347 (rozhodnutie).** `offer_hidden_from_user` (r. 18 až 39) nemá pravidlo pre `is_staff` a `is_superuser`, kým vyhľadávanie (`searchable_user_q`) ich ponuky vynecháva a vytvorenie žiadosti ich odmieta. Ponuky takých účtov sú cez priame id dostupné a dajú sa lajkovať. Možnosti: **A** skrývať ako vyhľadávanie (jedna podmienka, testy; skryje aj recenzie a lajky, lebo `review_hidden_from_user` pri existujúcej ponuke deleguje na `offer_hidden_from_user`, r. 50 až 51; odporúčam), **B** nechať ako zámer a zdokumentovať, **C** odložiť. Riziká pri A: (1) ak má účet, na ktorom máte vlastné ponuky, príznak staff alebo superuser, jeho ponuky by už iní používatelia cez priamy odkaz nevideli (vo vyhľadávaní ich dnes nevidia); (2) **dopad na E2E**, ak testovacie účty E2E majú `is_staff` alebo `is_superuser` (to z repozitára neviem zistiť); (3) neoverené: zoznamy ponúk na profile také ponuky môžu ukazovať, kým ich detail vráti 404; pred opravou by som zmapoval, kto ešte pomocníka volá.

**Súvisiace pozorovanie (nemení sa).** Komentár v `accounts/views/offer_likers.py` r. 35 až 36 tvrdí, že `offer_hidden_from_user` nekontroluje, či je vlastník aktívny, čo po 339 neplatí. Výslovná kontrola v tom koncovom bode sa však od pomocníka líši pri neaktívnom vlastníkovi (pomocník ho pustí, koncový bod nie), takže ju netreba odstraňovať bez testu.

### 6.3 Nález 193 – serverové dôkazy pre BMP a TIFF pri nahrávaní do portfólia a Nástenky (C)

Podľa textu nálezu je kód hotový v K10. Spoločná kontrola formátov je `open_allowed_image` (`backend/swaply/image_signature.py`, r. 129) a testy ju pokrývajú pre validátor (`swaply/test/test_image_formats.py`), miesta dekódovania (`swaply/test/test_image_decode_sites.py`) a správy (`backend/tests/test_message_image_formats.py`). Pre staged nahrávanie ponúk je test len s TIFF (`accounts/test/test_staged_upload_formats.py`, so SafeSearch aj bez neho). **Testy nahrávania do portfólia (`portfolio/test/test_portfolio_image_upload_api.py`) a príspevkov Nástenky (`accounts/test/test_feed_post_image_upload_api.py`) BMP ani TIFF nespomínajú**, takže serverový dôkaz práve pre dve miesta, kde majiteľ 7. 11. 2026 po K10 nahral súbor BMP (`….png.bmp`) a fotka sa po obnovení zobrazovala, chýba. Adresy: `portfolio/<id>/images/upload-init/` a `upload-complete/` (`portfolio/urls.py` r. 28 a 33), `feed/posts/<id>/images/upload-init/` a `.../<image_id>/upload-complete/` (`accounts/urls.py` r. 249 a 254). Návrh: nový súbor testov (len testy, kód sa nemení) pre `upload-init` a `upload-complete` oboch miest: prípona `.bmp` pri `upload-init`, obsah BMP pod príponou `.png` a `.jpg` pri `upload-complete`, so SafeSearch aj bez neho, s dôkazom, čo sa stane so záznamom a staging objektom. **Ak testy ukážu, že server BMP prijme, ide o skutočnú dieru a pred zmenou kódu sa pýtam (R93).** Ak ho odmietne, ostane nevysvetlené len pozorovanie zo 7. 11. 2026 a majiteľ ho po nasadení zopakuje so sieťovým panelom (voliteľný bod kroku 41).

### 6.4 Nálezy 174 a 450 – `OfferReviewsView.tsx` (C)

Súbor má 682 riadkov (nad limitom) a oba nálezy sú v ňom: **174** (PRED, N/S): pri upozornení na recenziu zmazanej ponuky, keď sa profil nedá otvoriť (blokovanie, súkromný profil, recenzia neexistuje), ide `router.push(DASHBOARD_HOME_PATH)` (r. 191, v `goToDashboardUnavailable` vo funkcii `redirectToReviewedUserIfOfferDeleted`) namiesto `replace`, čo robí pascu na tlačidle Späť (nález uvádzal r. 189 a 692 riadkov, dnes je to r. 191 a 682). Oprava `push` → `replace`, počet riadkov sa nemení. **450** (PO, N/S): `reviewerName` (r. 383 až 391) vráti `company_name` len pri firemnom účte, inak `formatDashboardName(user) || user.email`, takže účet bez vyplneného mena dostane e-mail. Oprava: volanie pomocníka `getProfileDisplayName` z `lib/profileDisplayName.ts` (osobný účet: meno a priezvisko, firemný: `company_name`, v oboch prípadoch záloha `username`, nikdy e-mail; druhý parameter je voliteľný typ účtu). Komponent má prop `accountType` (r. 97 a 132, predvolene `personal`), takže pri oprave overím, či treba volať `getProfileDisplayName(user, accountType)`, aby sa zachovalo súčasné rozhodovanie podľa typu účtu. Počet riadkov klesne. Pri 272 v K92 sa použil ten istý pomocník a test `Requests.reviewerName.test.tsx` (8 prípadov) je vzor pre nové testy. Obe zmeny potrebujú rovnakú jednorazovú výnimku bez zvýšenia počtu riadkov (rovnako ako R137 v K92 pri 272). Testy (nový súbor, slovenské popisy, skutočný jazyk): návrat na Nástenku používa `replace` (história nenarastie), osobný účet bez mena ukáže používateľské meno a firma `company_name`, nie e-mail; zámerný zásah musí test zachytiť. Dopad na E2E: `frontend/e2e/offer-reviews-back.spec.ts` pokrýva návrat do profilu (podľa názvov testov), nie vetvu s nedostupným profilom; neočakávam dopad, overím pri oprave.

### 6.5 Evidencia bez zmeny kódu: 204, 17, 451

- **204 (zvyšok je už opravený).** `ProfileModule.tsx` má dnes 481 riadkov a v r. 385 volá `t('profile.photoRemovedError', …)` (commit `49fce8f0`, nález 176 krok 4, 29. 11. 2026); doslovný text je len záložný argument. Kľúč je vo všetkých šiestich katalógoch (`frontend/messages/*.json`) a `npm run check:used-translation-keys` skončil kódom 0 (1 500 kľúčov, 0 chýbajúcich). Návrh: zapísať ako hotové (potrebujem váš súhlas).
- **17 (podľa kódu zámer).** Jediné volanie `markAllRead` pre žiadosti je v `useRequestUnreadAutoRead.ts` r. 24: efekt sa spustí po načítaní, ak je počet neprečítaných väčší než 0, aktívna je záložka „Prijaté“ a stavová „Čakajúce“; hook používajú `RequestsDesktop.tsx` r. 134 a `RequestsMobile.tsx` r. 139. Klik na položku menu `markAllRead` priamo nevolá: neprečítané sa označia automaticky pri zobrazení čakajúcich prijatých žiadostí. Podľa kódu ide pravdepodobne o zámer (otvorenie Žiadostí = prečítané). Zatvorenie bez opravy sa pýta vás; pred zatvorením by som správanie overil v prehliadači.
- **451 (nový, PO, N/S).** `ProfileCard.tsx` je nepoužívaný (importuje ho len jeho test). Len zapísané, nemení sa.

### 6.6 Nálezy PRED, ktoré do K93 nepatria

| Nález | Dôvod |
| --- | --- |
| 349 | potrebuje rozhodnutie (A zdokumentovať a presunúť do PO, B administračný príkaz, C kontrola pri zásahu cache); v kóde aplikácie je jediné miesto deaktivácie `account_deletion.py` r. 287 s `save()`, hromadnú zmenu `is_active` mimo testov som nenašiel; možnosť C by spadala pod R136 |
| 260 (PO) | rozhodnutie A (len frontend), B (aj backend, R136), C (nechať); súbor má 476 riadkov (údaj 327 bol zastaraný); mení viditeľný obsah, R49 |
| OW-17, 31, 304 | rozhodnutie alebo vstup od majiteľa (31: súhlas bez zvyšovania časových limitov, 304: skutočná politika S3 bucketu) |
| 81, 74, 176, 185, 186, 261, 262, 287, APP-03, OW-05, OW-14 | v zozname označené „ROZH“ (čaká rozhodnutie); 176 a 262 sú aj vo fronte (262: R123) |
| 14 | väčšie (M), potrebuje vlastné mapovanie a skúšku na iPhone |
| 259, 283 až 285, 288, 289, 353, 358 | vzhľad, plynulosť a Nástenka (R49, R123); 358 je vo fronte |
| 36, 92, 207, 294, 319, RET-01 až 03 | zariadenie, meranie alebo ručný test na iPhone (319: oprava je v kóde od K20, čaká na ručný test) |
| 245, 266, 180, OW-06, OW-07, N1 až N16 | prevádzka alebo akcia majiteľa (logy Railway a servera, overenie na produkcii, príprava ostrého nasadenia) |
| 189, 209, 223, 225, 295 | E2E (oblasť Codexu) |
| TEST-03, 04, 09, 12 až 16, 18 | jednorazové zlyhania testov bez diagnostiky, spolu s 31; bez diagnostiky sa neoznačujú za opravené |
| 265 | veľká funkcia (verejné SEO stránky, zložitosť L) |

## 7. Návrh rozsahu K93 (len návrh – kód sa nemení, kým nepríde schválenie)

### 7.1 Jadro a poradie commitov

Šesť logicky oddelených zmien v nezávislých miestach (backend viditeľnosť, serverové testy, onboarding, recenzie), každá s vlastnými testami:

1. **348** – `K93: 348 – neaktívny hodnotený používateľ skrýva osirotenú recenziu` (backend, 1 podmienka + nový súbor testov).
2. **347** (len ak odpoviete A) – ponuky staff a superuser skryté pri priamom prístupe.
3. **193** – `K93: 193 – serverové dôkazy BMP a TIFF pri nahrávaní do portfólia a Nástenky` (len testy).
4. **252** – nový hook `useMobileOnboardingReconcile.ts`, Context sa skráti (výnimka, bez zvýšenia počtu riadkov).
5. **174** – `push` → `replace` v `OfferReviewsView.tsx` (výnimka bez zvýšenia riadkov).
6. **450** – meno recenzenta cez `getProfileDisplayName` (ten istý súbor, ta istá výnimka).
7. Záver: hotové nálezy, karta, krok 41 manuálu, denník, build a testy zoznamu.

Evidencia (204 hotové, 17 po kontrole v prehliadači) ide cez `zapis.py` bez zmeny kódu.

### 7.2 R122, R126, R136

- **R122.** Použité existujúce pomocníky a vzory: `getProfileDisplayName` (450), tvar podmienky z 339 (348, 347), `reconcileOnboardingState` sa nemení (252). Žiadna nová knižnica ani abstrakcia. Pri 252 som zvážil tri možnosti a vybral najmenšiu (časť 6.1); žiadna evidentne jednoduchšia a rovnako bezpečná nie je.
- **R126.** Netýka sa: žiadna zmena vzhľadu. 450 mení len text mena v zálohe (používateľské meno namiesto e-mailu), nie štýl alebo rozmery.
- **R136 (skúšobne).** Žiadna z navrhnutých opráv nespĺňa podmienky: všetky sú zložitosť S až M, nízky až stredný dopad a opakujú už overený vzor (guard proti opakovaniu, podmienka viditeľnosti z 339, existujúci pomocník mena). Rozhodujem sám a uvádzam to v popise vetvy. **Podmienky by spĺňali** možnosť C pri 349 (kontrola `is_active` na horúcej ceste každej požiadavky) a možnosť B pri 260 (zmena toho, čo backend posiela, súkromie); ak sa niektorá raz zvolí, bola by vhodná prvá skúška R136.
- **Výnimky z 500 riadkov** (žiadne ďalšie): `MobileOnboardingContext.tsx` (661 riadkov, 252) a `OfferReviewsView.tsx` (682 riadkov, 174 a 450), obe jednorazové bez zvýšenia počtu riadkov.

### 7.3 Plán testov

- **Automatické (každá oprava):** nový súbor testov so slovenskými popismi, skutočný jazyk tam, kde sa čítajú texty; zámerný zásah do opravy (odstránenie podmienky, ochrany alebo volania) musí zachytiť test; celý Jest, `tsc`, ESLint na zmenených súboroch; celý backend (`pytest`), `ruff`, `black`; `build.py --check` a testy zoznamu.
- **Kontrola v prehliadači (R103 bod 3):** 252 v Chromiu s mobilným rozlíšením proti skutočnému backendu s vypnutou sieťou (počet `PATCH`); 450 okno „Pridať recenziu“ pre osobný účet bez mena a pre firmu; 174 návrat z recenzie s nedostupným profilom (história). Skutočný iPhone nenahrádza.
- **Ručný test (krok 41, len po nasadení):** (a) **450** (a tým aj nepotvrdený scenár z 272): osobný účet bez vyplneného mena v okne „Pridať recenziu“ ukáže používateľské meno, nie e-mail; (b) voliteľne **193**: opakovať nahratie BMP do portfólia a na Nástenku so sieťovým panelom. **Bez ručného testu** (precedens R130): 252, 348, 347, 174. Ak chcete na 252 aj ručnú skúšku, dá sa urobiť na iPhone s režimom lietadlo pri kroku „ikona profilu“, no výsledok sa dá ťažko opakovať.
- **Dopad na E2E:** žiadny pre 252 (zmena je vo výbere efektu, DOM a selektory `[data-onboarding=…]` sa nemenia), 348, 193 a 450; 174 pravdepodobne žiadny (časť 6.4); **347 možný**, ak testovacie účty E2E majú `is_staff` alebo `is_superuser`.

### 7.4 Otázky pre majiteľa (R93)

1. **Nález 252 a limit 500 riadkov.** Povoliť jednorazovú výnimku pre `MobileOnboardingContext.tsx` bez zvýšenia počtu riadkov (A, odporúčam), alebo B (ochrana priamo v Contexte, +6 až 8 riadkov), alebo odložiť?
2. **Nález 347.** Skrývať ponuky účtov `is_staff` a `is_superuser` aj pri priamom prístupe ako vo vyhľadávaní (A, odporúčam), nechať ako zámer (B), alebo odložiť (C)? Dôležité: má účet, na ktorom máte vlastné ponuky, alebo testovací účet E2E príznak staff alebo superuser?
3. **Nálezy 174 a 450 a limit 500 riadkov.** Povoliť jednorazovú výnimku pre `OfferReviewsView.tsx` bez zvýšenia počtu riadkov pre obe zmeny (A, odporúčam), len pre 174 (B), alebo odložiť?
4. **Nález 204.** Zapísať ako hotový (oprava je v `main` od 29. 11. 2026)?
5. **Nález 17.** Po overení v prehliadači ho zatvoriť bez opravy, ak sa potvrdí, že označenie za prečítané je zámer pri zobrazení čakajúcich žiadostí?
6. **Ručné testy.** Stačí krok 41 s bodom 450 (a voliteľne 193) a ostatné bez ručného testu?

Kým nepríde odpoveď, K93 sa neimplementuje (pokyn majiteľa z 21. 12. 2026).
