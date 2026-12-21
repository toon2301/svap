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

Súbor má 682 riadkov (nad limitom) a oba nálezy sú v ňom: **174** (PRED, N/S): pri upozornení na recenziu zmazanej ponuky, keď sa profil nedá otvoriť (blokovanie, súkromný profil, recenzia neexistuje), ide `router.push(DASHBOARD_HOME_PATH)` (r. 191, v `goToDashboardUnavailable` vo funkcii `redirectToReviewedUserIfOfferDeleted`) namiesto `replace`, čo robí pascu na tlačidle Späť (nález uvádzal r. 189 a 692 riadkov, dnes je to r. 191 a 682). Oprava `push` → `replace`, počet riadkov sa nemení. **450** (PO, N/S): `reviewerName` (r. 383 až 391) vráti `company_name` len pri firemnom účte, inak `formatDashboardName(user) || user.email`, takže účet bez vyplneného mena dostane e-mail. Oprava: volanie pomocníka `getProfileDisplayName` z `lib/profileDisplayName.ts` (osobný účet: meno a priezvisko, firemný: `company_name`, v oboch prípadoch záloha `username`, e-mail účtu sa ako záloha nepoužije; druhý parameter je voliteľný typ účtu). Komponent má prop `accountType` (r. 97 a 132, predvolene `personal`), takže pri oprave overím, či treba volať `getProfileDisplayName(user, accountType)`, aby sa zachovalo súčasné rozhodovanie podľa typu účtu. Počet riadkov klesne. Pri 272 v K92 sa použil ten istý pomocník a test `Requests.reviewerName.test.tsx` (8 prípadov) je vzor pre nové testy. Obe zmeny potrebujú rovnakú jednorazovú výnimku bez zvýšenia počtu riadkov (rovnako ako R137 v K92 pri 272). Testy (nový súbor, slovenské popisy, skutočný jazyk): návrat na Nástenku používa `replace` (história nenarastie), osobný účet bez mena ukáže používateľské meno a firma `company_name`, nie e-mail; zámerný zásah musí test zachytiť. Dopad na E2E: `frontend/e2e/offer-reviews-back.spec.ts` pokrýva návrat do profilu (podľa názvov testov), nie vetvu s nedostupným profilom; neočakávam dopad, overím pri oprave.

### 6.5 Evidencia bez zmeny kódu: 204, 17, 451

- **204 (zvyšok je už opravený).** `ProfileModule.tsx` má dnes 481 riadkov a v r. 385 volá `t('profile.photoRemovedError', …)` (commit `49fce8f0`, nález 176 krok 4, 29. 11. 2026); doslovný text je len záložný argument. Kľúč je vo všetkých šiestich katalógoch (`frontend/messages/*.json`) a `npm run check:used-translation-keys` skončil kódom 0 (1 500 kľúčov, 0 chýbajúcich). Návrh: zapísať ako hotové (potrebujem váš súhlas).
- **17 (podľa kódu zámer).** Jediné volanie `markAllRead` pre žiadosti je v `useRequestUnreadAutoRead.ts` r. 24: efekt sa spustí po načítaní, ak je počet neprečítaných väčší než 0, aktívna je záložka „Prijaté“ a stavová „Čakajúce“; hook používajú `RequestsDesktop.tsx` r. 134 a `RequestsMobile.tsx` r. 139. Klik na položku menu `markAllRead` priamo nevolá: neprečítané sa označia automaticky pri zobrazení čakajúcich prijatých žiadostí. **OPRAVA 21. 12. 2026 (po overení v prehliadači):** toto tvrdenie neplatilo, prvé mapovanie prehliadlo `Sidebar.tsx` (`handleItemClick`, r. 231 až 235), ktorý `markAllRead` na počítači volá pri opätovnom kliku na položku Žiadosti; podrobnosti a výsledok overenia sú v časti 8.1. Podľa kódu ide pravdepodobne o zámer (otvorenie Žiadostí = prečítané). Zatvorenie bez opravy sa pýta vás; pred zatvorením by som správanie overil v prehliadači.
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

## 8. Realizácia K93 (po schválení R139, 21. 12. 2026)

Každá oprava je samostatný commit na vetve `K93` (bez force pushu). Obe schválené jednorazové výnimky z limitu 500 riadkov sa využili bez zvýšenia počtu riadkov: `MobileOnboardingContext.tsx` 661 → 660 a `OfferReviewsView.tsx` 682 → 678 (oba nálezy spolu). Nová logika nálezu 252 je v novom súbore `useMobileOnboardingReconcile.ts` (74 riadkov).

| Nález | Commit | Čo sa zmenilo | Testy a skúšobné pokazenia | Skutočný prehliadač (Chromium, skutočný backend) |
| --- | --- | --- | --- | --- |
| 348 | `cd2746b6` | `review_hidden_from_user` (vetva `offer=None`) skryje recenziu neaktívneho alebo neverejného hodnoteného používateľa; detail aj lajk dávajú 404 | `test_orphaned_review_inactive_user.py` 13 testov (pred opravou 7 zlyhalo), 103 súvisiacich starých prešlo, 3 pokazenia zachytené | nepotrebné (serverová logika) |
| 193 | `f6306242` | iba testy BMP a TIFF pre portfólio a Nástenku; pravidlá formátov sa nemenili (server BMP ani TIFF neprijal, takže sa nezastavilo) | 2 × 15 testov, pokazenia A až D zachytené | nepotrebné |
| 252 | `e08b03e1` | hook `useMobileOnboardingReconcile.ts` si pamätá posledný neúspešný pokus a nezopakuje ho, kým sa nezmení vstup alebo nepríde `online` | 12 testov hooku a 5 testov s pravým providerom, pokazenia M1 až M11 zachytené | pôvodný kód 124 neúspešných pokusov za 3 s, nový práve 1; výpadok a obnova siete = práve 1 nový PATCH a sprievodca pokračuje |
| 174 | `b0c70615` | `router.replace` namiesto `push` pri nedostupnom obsahu recenzií | 6 nových testov a upravený starý; `push` namiesto `replace` zhodí 7 z 18, bez stráže zastaranej odpovede 1 | pôvodný kód: história 4, Späť dvakrát ostalo na domovskej stránke; nový: história 3, prvé Späť na predošlú stránku |
| 450 | `eb5c90d0` | meno recenzenta cez `getProfileDisplayName` (záloha používateľské meno, e-mail účtu sa ako záloha nepoužije) | 19 testov; pôvodný kód zhodí 10 z 19, bez `accountType` 3, záloha e-mailom 1, `useMemo` bez `accountType` 1 | pôvodný kód ukázal e-mail, nový používateľské meno (skúšané konto má meno bez `@`, odlišné od e-mailu) |
| 17 | `cd4cd44b` | iba test pravidla automatického označenia (kód bez zmeny) | 8 testov, 4 pokazenia zachytené (1, 1, 1 a 4 zlyhané testy) | časť 8.1 |
| 204 | – | kód bez zmeny, hotové po overení (časť 8.2) | 2 súbory, 30 testov, kontrola kľúčov kód 0 | nepotrebné |
| 347 | – | ZASTAVENÉ (časť 11) | – | – |

### 8.1 Nález 17 – overenie v prehliadači a oprava prvého mapovania

Prostredie: lokálny backend a frontend, syntetické účty, skutočný Chromium (počítač 1 280 × 800, mobil 390 × 844 s dotykom). Žiadosti vznikli cez skutočný koncový bod `skill-requests/`. Neprečítané sa overovalo odznakom pri položke menu, počtom volaní `notifications/mark-all-read/` v sieti a stavom v databáze (len počty). Počet z koncového bodu `unread-count/` sa v lokálnom prostredí oneskoruje za databázou (vyrovnávacia pamäť procesu servera), preto sa naň nespoliehalo.

| Situácia | Počítač | Mobil |
| --- | --- | --- |
| Otvorenie Žiadostí z domova (odznak 1) | označí, odznak zmizne | označí, odznak zmizne |
| Adresy `?tab=sent`, `?status=active`, `?status=completed`, `?status=cancelled` s neprečítanou žiadosťou | 0 volaní, neprečítané ostáva | 0 volaní, neprečítané ostáva |
| Prepnutie na záložku Čakajúce (počítač), predvolená adresa (mobil) | označí | označí |
| Opätovný klik na položku Žiadosti pri 0 neprečítaných | 1 volanie na každý klik | 0 volaní |
| Klik na položku Žiadosti pri záložke Aktívne a 1 neprečítanej | 1 volanie, zoznam sa prepne na Prijaté a Čakajúce, odznak zmizne | 1 až 2 volania, zoznam sa prepne rovnako, odznak zmizne |

**Oprava prvého mapovania.** Pôvodný záver („klik na položku menu `markAllRead` priamo nevolá“) bol nesprávny: `Sidebar.tsx` (`handleItemClick`, r. 231 až 235) ho volá pri opätovnom kliku na Žiadosti (komentár „badge zmizne“), bez kontroly, či je niečo neprečítané. Na počítači je to teda priame volanie, na mobile ho nahrádza prepnutie zoznamu na Prijaté a Čakajúce a automatika. Konečný stav je v oboch prípadoch rovnaký a zodpovedá schválenému pravidlu (R139, bod 5): žiadosti sa označia ako prečítané, keď sa zobrazí zoznam prijatých čakajúcich žiadostí. Preto je nález zatvorený bez zmeny kódu a zmena správania sa nerobila. Zbytočné priame volanie na počítači pri 0 neprečítaných je malá nezrovnalosť bez viditeľného dopadu, ktorú opisuje komentár v kóde ako zámer; nezapisujem ju ako nález. Na vývojovom serveri sa volanie pri prvom zobrazení niekedy zopakovalo (dve rovnaké volania za sebou, idempotentné); v produkčnom builde som to nemeral.

K nálezu pribudol len test `useRequestUnreadAutoRead.test.tsx` (8 testov), ktorý stráži schválené pravidlo (označenie len pri načítanom zozname, aspoň jednej neprečítanej, záložke Prijaté a stavovej záložke Čakajúce). Odstránenie ktorejkoľvek zo štyroch podmienok v hooku zhodí aspoň jeden test.

### 8.2 Nález 204 – overenie pred označením za hotový

Kľúč `profile.photoRemovedError` je vo všetkých šiestich katalógoch (sk, cs, de, en, hu, pl; neprázdne, šesť rôznych hodnôt). Jediné použitie v produkčnom kóde je `ProfileModule.tsx` r. 385 (doslovný text je len záložný argument) a iné doslovné znenie už nie je (pôvodný `ProfileEditForm.tsx` zmazal nález 239). `npm run check:used-translation-keys`: kód 0 (827 súborov, 1 500 použitých kľúčov, 0 chýbajúcich). Jest `ProfileModule.translations.test.tsx` a `ProfileModule.fotkaChybyKody.test.tsx`: 2 súbory, 30 testov prešlo (`describe.each` cez šesť jazykov kontroluje aj hlášku pri zlyhaní odstránenia fotky).

### 8.3 Nález 193 – nevysvetlené pozorovanie z 7. 11. 2026

Serverové testy ukazujú, že server BMP ani TIFF neprijme (portfólio aj Nástenka). Pozorovanie majiteľa zo 7. 11. 2026 (súbor `….png.bmp` sa po obnovení zobrazoval) nevysvetľujú. Pri zápise hotového nálezu som najprv uviedol hypotézu „pravdepodobne prekódovanie vo frontende“; overil som ju čítaním kódu a **neplatí**, preto som záznam opravil:

- `materializeUploadFiles.ts` ponecháva názov aj typ súboru a v zdrojoch frontendu nie je `toBlob` ani canvas (mimo testov).
- Klient Nástenky odmieta `.bmp` už pri výbere (`isAllowedFeedImageName` kontroluje poslednú príponu proti zoznamu `FEED_IMAGE_EXTENSIONS`, v ktorom `.bmp` nie je). Pri portfóliu kontrolu robí server pri `upload-init` (HTTP 400).
- Priamy nahrávací endpoint pre portfólio ani Nástenku neexistuje: `portfolio/images/local-upload/` je vývojový cieľ s rovnakým zoznamom prípon a obsah kontroluje až `upload-complete`; príspevky Nástenky majú len `upload-init` a `upload-complete`.
- Mimo rozsahu 193 ostáva priama cesta `skills/<id>/images/` (fotky ponúk): ide cez `validate_image_file`, jej testy BMP som v K93 nepridával.

Ostáva nevysvetlené, čo sa 7. 11. skutočne nahralo (iné miesto, napríklad fotka ponuky, alebo iný súbor). Overenie je v kroku 41 ako nepovinný bod so sieťovým panelom. Nový nález som nezakladal, lebo bez opakovateľného postupu nie je čo opraviť.

## 9. Kontrola po sebe (R103)

### 9.1 Automatické kontroly (konečný stav vetvy, 21. 12. 2026)

| Kontrola | Výsledok |
| --- | --- |
| Backend, celý beh (SQLite) | 3 394 prešlo, 24 preskočených, kód 0 |
| Jest, celý beh | 877 súborov, 15 369 testov prešlo |
| `tsc` | kód 0 |
| ESLint na 9 zmenených frontendových súboroch | len 3 staré chyby `no-explicit-any` v `OfferReviewsDeletedOffer.test.tsx` (tie isté sú na `origin/main`, posunuté o riadok) |
| `ruff` a `black` na 4 zmenených backendových súboroch | čisté |
| `npm run build` | kód 0, kompilácia 42 s, štatické stránky sa vygenerovali |
| `npm run check:used-translation-keys` | kód 0, 827 súborov, 1 500 kľúčov, 0 chýbajúcich |
| Zoznam: `build.py --check` | kód 0 |
| Zoznam: testy | 749 prešlo, 2 preskočené (fronta je kratšia, než test vyžaduje). Zber: 762 testov na `main`, 751 na vetve: 14 zmizlo (7 nálezov odišlo zo zoznamu otvorených, každý mal dva parametrizované testy) a 3 pribudli (R140 a nález 451) |

Skúšobné pokazenia kódu (každé zachytené testom): 348 (3 pokazenia), 193 (4), 252 (M1 až M11 v hooku), 174 (2), 450 (4), 17 (4 podmienky v hooku). Podrobnosti sú v časti 8.

### 9.2 Body kontroly po sebe

| Bod | Čo sa urobilo a ako je to overené |
| --- | --- |
| Cesta používateľa pred kódom | 252, 174, 450 a 17 som prešiel v skutočnom Chromiu proti skutočnému backendu ešte pred záverom o oprave (časti 8 a 8.1). 348 a 193 sú len serverové: dôkaz sú HTTP volania v testoch (detail a lajk dávajú 404, `upload-init` dáva 400). |
| Test so skutočným jazykom | K93 nepridal žiadny nový text pre používateľa. Hláška „Tento obsah už nie je dostupný.“ používa existujúci kľúč `reviews.contentUnavailable` (kontrola kľúčov kód 0). Meno recenzenta je údaj z profilu, nie preložený text. |
| Vlastná kontrola v prehliadači | Chromium na počítači aj v emulácii mobilu: 252 (124 neúspešných pokusov za 3 s v pôvodnom kóde, po oprave 1; výpadok a obnova siete dajú práve 1 nový pokus), 174 (história), 450 (používateľské meno namiesto e-mailu), 17 (časť 8.1). |
| Bežná história recenzií (podmienka schválenia 174) | V Chromiu na počítači som z profilu účtu s ponukou otvoril recenzie (história 4 záznamy). Späť v prehliadači viedlo na ten istý profil a druhé Späť na stránku pred profilom, nie znova do recenzií. Šípka Späť na stránke recenzií viedla na ten istý profil a Späť v prehliadači potom na stránku pred profilom. Slučka nevznikla. Správanie zodpovedá popisu v `offerReviewsOrigin.ts`. |
| Manuál proti kódu | Krok 41 som prešiel proti kódu: adresa stránky (`app/dashboard/offers/[offerId]/reviews`), podmienka presmerovania (404 ponuky a `review_id` v adrese), cieľ `DASHBOARD_HOME_PATH`, texty hlášky v slovenčine a angličtine z katalógov, tvar mena (`getProfileDisplayName`), ovládacie prvky (hviezdička na prednej a „Všetky recenzie“ na zadnej strane karty, krížik „Zavrieť“ a „Zrušiť“ v okne, tlačidlo „Pridať recenziu“ len pri `can_review` a bez vlastnej recenzie) a výber súborov na Nástenke (`FEED_IMAGE_EXTENSIONS` bez `.bmp`). Pri zápise som opravil dve veci: v karte som uviedol konkrétnu cestu cieľa presmerovania, ktorú som nemal overenú (teraz len `DASHBOARD_HOME_PATH`), a neoverenú hypotézu o prekódovaní vo frontende pri nálezu 193 (časť 8.3). |
| Hraničné vstupy | 252: opakované zlyhanie, výpadok a obnova siete, odchod zo scény, nový vstup po zlyhaní (testy hooku). 174: stará odpoveď po prepnutí ponuky, 403 a 404 pri detaile recenzie, recenzia bez `reviewed_user_id`. 450: osobný účet bez mena, mená len z medzier, firma bez názvu, chýbajúci typ účtu (19 testov). 17: všetky kombinácie záložky a stavu (8 testov). 348: neaktívny, súkromný a blokovaný hodnotený používateľ pri vymazanej ponuke (13 testov). |
| Vlastný diff | Prečítal som diff produkčného kódu (4 súbory, spolu 97 pridaných a 25 odstránených riadkov) a nový hook. Stráž `stored.status !== 'in_progress'` pri presune do hooku z volajúceho kódu zmizla, no `reconcileOnboardingState` pri inom stave vráti stav bez zmeny, takže správanie je rovnaké (overené čítaním funkcie). Limit 500 riadkov: `MobileOnboardingContext.tsx` 661 → 660, `OfferReviewsView.tsx` 682 → 678, nový hook 74 riadkov. |
| Tvrdenia a spôsob overenia | Každé tvrdenie v správe a v tejto karte má v časti 8 až 9 uvedený dôkaz (test, meranie v prehliadači alebo čítanie kódu). Čo som neoveril, je v časti 12. |

## 10. R136 – prehodnotenie použitia (skúšobné pravidlo)

R136 sa v K93 nepoužilo, lebo žiaden z nálezov nespĺňa podmienky: 252 má zložitosť M a nízky dopad (sprievodca, žiadne dáta ani bezpečnosť) a opiera sa o jednoduchý vzor pamäte posledného pokusu; 174 a 450 majú zložitosť S a nízky dopad; 348 a 193 sú serverové zmeny s existujúcim vzorom; 17 je len test a 204 evidencia; 347 sa neimplementovalo, lebo sa zastavilo na chýbajúcom dôkaze (príznaky na produkcii), nie na technickej dileme. V priebehu práce sa zložitosť ani riziko nezvýšili a návrh A sa nemenil, takže na prehodnotenie nebol dôvod.

## 11. Nález 347 – ZASTAVENÉ podľa podmienky R139 (bod 3), otázka R140

Kód ani údaje sa nezmenili. Výsledky prešetrenia (čítanie kódu a jednorazová sonda v SQLite, súbor zmazaný):

- Cudzí divák dostane pri vlastníkovi bežnom, `is_staff` aj `is_superuser` rovnako: detail ponuky 200, lajk 201 (riadok sa uloží), profil podľa id aj slugu 200 a zoznam ponúk profilu 200 s ponukou.
- Pravidlo „administrátorské účty nie sú swap partneri“ platí vo vyhľadávaní, obľúbených, blokovaní, žiadosti o ponuku, sledovaní ponúk a v správach. Neplatí v detaile ponuky, lajkoch, zozname lajkujúcich, recenziách ponuky, detaile profilu (`public_profiles.py` filtruje len `is_active`, blok a `is_public`) ani zozname ponúk profilu.
- Jedna podmienka v `offer_hidden_from_user` by nestačila: karta by ostala v zozname ponúk na profile a jej detail, lajk a recenzie by dali 404. Konzistentná oprava musí pokryť aj profilové koncové body, čo je širší zásah, než schválil R139.
- Z pieskoviska sa nedá overiť, či účty s reálnymi ponukami (váš vlastný, demo a E2E účty) majú príznaky `is_staff` alebo `is_superuser`.
- E2E: posledný test `offer-reviews-back.spec.ts` otvára profil druhého testovacieho účtu a recenzie jeho ponuky; ak by bol tento účet staff alebo superuser, test by padol (404). Súbory `.env.e2e` som nečítal.

**Otázka pre majiteľa (R140):** A) skryť ponuky účtov staff a superuser pri priamom prístupe aj v zozname ponúk profilu (len po potvrdení dotazom nižšie), B) nechať ako zámer a zdokumentovať, C) odložiť. **Odporúčanie:** najprv spustiť read-only dotaz (Django shell na Railway, vypisuje len počty). Ak vyjde 0 účtov s ponukami a oba E2E účty sú bežné (v administrácii filtre „is_staff“ a „is_superuser“, stačí áno alebo nie), A ako samostatná dávka; inak B.

```python
from django.db.models import Q
from accounts.models import OfferedSkill, User

admin_q = Q(is_staff=True) | Q(is_superuser=True)
print("účty staff/superuser (spolu):", User.objects.filter(admin_q).count())
ponuky = OfferedSkill.objects.filter(Q(user__is_staff=True) | Q(user__is_superuser=True))
print("ponuky účtov staff/superuser (spolu):", ponuky.count())
print("z toho viditeľné cudzincom (nie skryté, aktívny a verejný vlastník):",
      ponuky.filter(is_hidden=False, user__is_active=True, user__is_public=True).count())
print("účty staff/superuser s aspoň jednou ponukou:", ponuky.values("user_id").distinct().count())
```

## 12. Neoverené, dopad na E2E a čo je na majiteľovi

**Neoverené (nemám dôkaz):**

- **Skutočný iPhone a Safari.** Chromium v emulácii mobilu to nenahrádza. Týka sa sprievodcu (252, aj reakcie na výpadok siete), tlačidla Späť po nedostupnom obsahu (174) a mena v okne recenzie (450).
- **Produkčný build pri nálezu 17.** Počet volaní automatického označenia som meral len na vývojovom serveri (pri prvom zobrazení občas dve rovnaké volania za sebou, idempotentné).
- **PostgreSQL pre nové backendové testy.** Lokálne bežali na SQLite. V CI beží celý balík na PostgreSQL, výsledok bude známy po otvorení PR.
- **CodeRabbit a Codex.** Prvé kolo na `b5e44ac6` je v časti 13. Ďalšie kolá spúšťa majiteľ (R135).
- **Fotky ponúk a BMP.** Priama cesta `skills/<id>/images/` je mimo rozsahu 193 (časť 8.3).
- **Nález 193.** Pozorovanie zo 7. 11. 2026 ostáva nevysvetlené (časť 8.3).
- **Nález 347.** Bezpečnosť zjednotenia viditeľnosti sa z pieskoviska overiť nedá, preto sa nezmenil kód ani údaje (časť 11).

**Dopad na E2E:** žiadny. Prehľadal som `frontend/e2e`: žiadna špecifikácia nepoužíva zmenený tok nedostupného obsahu (žiadny výskyt `review_id` ani textu hlášky), meno recenzenta v okne nič netvrdí a špecifikácie o sprievodcovi používajú len selektory `data-onboarding`, ktoré sa nezmenili. `offer-reviews-back.spec.ts` kontroluje bežné Späť z recenzií, kód tejto cesty sa nemenil (zmenil sa len náhradný postup pri nedostupnom obsahu). Súbory E2E som nemenil.

**Na majiteľovi:**

1. PR #377 je otvorený a prvé kolo kontrol prebehlo (časť 13). Ďalšie kolá kontrol spúšťa majiteľ (R135).
2. Po zlúčení a nasadení krok 41 manuálu (povinné body 174 a 450, nepovinný 193).
3. Odpovedať na R140 (nález 347): najprv read-only dotaz na Railway (časť 11), potom A, B alebo C.
4. Posúdiť zatvorenie nálezu 17 bez zmeny kódu: moje pôvodné mapovanie bolo nesprávne (časť 8.1), no konečný stav zodpovedá schválenému správaniu. Ak s tým nesúhlasíte, nález sa otvorí znova.
5. Nález 451 (nepoužívaný `ProfileCard.tsx`) je len zapísaný, mazanie sledovaných súborov vyžaduje váš súhlas.
6. Staršie otvorené body (nezmenené): ručné testy 424, 425 a 427, nálezy 358, 379, 176 a 391 čakajúce na vás, nálezy 31, 260, 349, 433, 434 a 443, prebratie Nástenky pred etapami B a C nálezu 262 (R123) a rozhodnutia R1, R3 až R7 a R10 až R12.

## 13. Kontrola PR #377 (CodeRabbit a Codex), 1. kolo na `b5e44ac6` (21. 12. 2026)

Majiteľ otvoril PR #377 a spustil kontroly o 17:02 UTC. **Codex** (17:03 UTC) nenašiel nič. **CodeRabbit** (17:10 UTC) dal 5 pripomienok, všetky Minor: 3 riadkové a 2 v tele recenzie. Každú som overil proti kódu a pravidlám Svaply. Všetky sú platné a žiadna sa nebije s logikou Svaply.

| # | Pripomienka (súbor) | Čo som overil | Oprava |
| --- | --- | --- | --- |
| 1 | Pri odchode z profilu vymazať aj pamäť prebiehajúceho pokusu (`useMobileOnboardingReconcile.ts`, r. 65) | Pamäť pokusu sa pri stave, ktorý je výsledkom pokusu (`last.to === stored`), nemazala ani po odchode z profilu. Ak uloženie zlyhalo až po odchode a návrate na profil, stav sa vrátil na pôvodný objekt (`home`), ochrana proti opakovaniu (`last.from === stored`) zablokovala nový pokus a sprievodca ostal na profile skrytý (krok `home` sa zobrazuje len na domovskej stránke) do ďalšieho odchodu a návratu alebo udalosti `online`. Reprodukované testom aj v skutočnom Chromiu (nižšie). | Commit `58de7fb9`: pamäť sa zahodí vždy, keď aktívny modul nie je profil. Mimo profilu sa nič nezosúlaďuje, takže tam slučka nehrozí. Na profile výnimka ostáva. Návrat po zlyhaní spraví jeden nový pokus, potom opäť platí ochrana. |
| 2 | Texty vĺn v `stav.py` stále uvádzajú 174, 17, 252, 204 a 348 ako zostávajúcu prácu | Platí: vykresľuje sa pole `co` (`vystup.py`, `_poradie`) a `README.md` (časť „Po každom novom nálezi alebo oprave“, bod 2) žiada upraviť vlnu, ktorá nález spomína. Čísla som z `polozky` odstránil, ale text nie. | Vlna 1: `204 (časť v K12, zvyšok v K93)`. Vlna 2: 174, 17 a 252 sú označené ako hotové alebo zatvorené v K93. Vlna 3: 204 a 348 sú hotové v K93 a pri 347 stojí `R140`. |
| 3 | Samotný znak `@` nie je chyba (krok 41, nález 450) | Platí: `validate_username` v `auth_serializers.py` zámerne nemá znakový allowlist (komentár priamo v kóde), takže používateľské meno môže obsahovať `@`. Osobný účet bez mena sa zobrazí používateľským menom, a tým by správny výsledok manuál označil za chybu. | Krok 41: chyba je len zobrazená e-mailová adresa účtu, ktorá sa líši od používateľského mena. Pri náhradnom mene sa zobrazený text porovná s používateľským menom zadaným pri registrácii. Prepísal som aj „to to isté okno“ (kontrola pravopisu hlásila opakovanie, vetva je v slovenčine správna, ale ide to povedať jasnejšie). **Doplnené v 2. kole (časť 14, pripomienka 1):** registrácia nezakazuje ani používateľské meno rovné e-mailu účtu, takže zobrazený text rovný e-mailu môže byť správne meno; krok to hovorí výslovne a na skúšku náhradného mena žiada účet, ktorého meno sa od e-mailu líši. |
| 4 | BMP a TIFF: dialóg výberu súboru ich môže skryť (krok 41, nález 193) | Platí: `FEED_IMAGE_ACCEPT` v `lib/feedImageUpload.ts` (zámerne bez `image/*`, vysvetľuje to komentár) a `PORTFOLIO_IMAGE_ACCEPT` v `portfolioFormUtils.ts` povoľujú len `.jpg, .jpeg, .png, .gif, .webp, .heic, .heif`. | Krok 41: pri skrytých súboroch prepnúť typ súborov na všetky súbory, ak to prehliadač umožňuje. Ak sa súbor vybrať nedá, výsledok je „nevykonané“. Správanie dialógov v jednotlivých prehliadačoch som nezisťoval, preto sa to tvrdí len podmienečne. |
| 5 | Bežná história recenzií: pred druhým návratom recenzie otvoriť znova (krok 41, nález 174) | Platí: šípka Späť na stránke recenzií volá `returnToOfferReviewsOrigin()` (`useDashboardBackHandlers.ts`), čo je skutočný krok späť v histórii. Po ňom si na profile a ďalšie Späť v prehliadači vedie z profilu ďalej, nie späť na ten istý profil. Súhlasí to s mojou kontrolou v Chromiu (časť 9.2: po šípke vedie ďalšie Späť na stránku pred profilom). | Krok 41: dve samostatné cesty. Najprv šípka na stránke recenzií, potom recenzie otvoriť znova a vyskúšať tlačidlo Späť v prehliadači. |

### 13.1 Oprava č. 1: dôkazy (R103)

- **Reprodukcia pred opravou.** Pridal som 4 testy (3 testy hooku, 1 test so skutočným `MobileOnboardingProvider` s odloženým zamietnutím PATCH) a pred opravou zlyhali 3 zo 4 (očakávané 2 volania, namerané 1). Existujúci test „po odchode z profilu a návrate“ to nezachytil, lebo čaká na zlyhanie ešte pred navigáciou, takže pri ňom pamäť zmizla.
- **Po oprave.** Priečinok sprievodcu: 8 súborov, 91 testov prešlo. Celý Jest: 877 súborov, 15 373 testov prešlo. `tsc` kód 0, ESLint na 3 zmenených súboroch kód 0. `MobileOnboardingContext.tsx` ostal na 660 riadkoch.
- **Skúšobné pokazenia podmienky** v hooku (každé zachytili testy, súbor sa po nich obnovil a porovnal): pôvodná podmienka 3 zlyhané testy, `&&` namiesto `||` 3, mazanie vždy 11, zlý modul (`home`) 12, obrátená podmienka modulu 12.
- **Skutočný Chromium** (mobil 390 × 844, skutočný lokálny backend, jeden `PATCH` zadržaný a potom prerušený, odchod na domovskú stránku a návrat cez históriu). Pôvodný kód: 1 pokus, krok `home`, sprievodca na profile skrytý. Oprava: 2 pokusy (1 zlyhaný, 1 úspešný), krok `profile_edit`, sprievodca viditeľný, po ďalších 3 s žiadny ďalší pokus. Regresia: bežné uloženie dá 1 úspešný pokus a `profile_edit`. Trvalo zlyhávajúce uloženie dá 1 pokus a žiadny ďalší za 3 s. Po návrate siete (udalosť `online`) vznikne 1 nový pokus a krok sa zosúladí.
- **Zlyhanie typu „jedna veta nesedí“ nehrozí.** Nová podmienka sa týka len kroku, ktorý sa pri nezmenenom kroku vráti skôr (`reconciled.step === stored.step`). Mimo profilu `reconcileOnboardingState` stav vždy vráti nezmenený, takže mazanie pamäte tam nemôže spustiť nové ukladanie.

### 13.2 Ďalšie dôkazy tohto kola

- **Diff:** produkčný kód sa zmenil len v `useMobileOnboardingReconcile.ts` (jedna podmienka a komentár). Zvyšok sú testy, manuál a zápisy v zozname.
- **Zoznam:** `build.py --check` kód 0 (po poslednej úprave).
- **Dopad na E2E:** žiadny. Hook používa len mobilný sprievodca a zmena sa týka zlyhaného uloženia pri odchode z profilu. Selektory `data-onboarding` ani bežný tok sa nemenia.
- **Neoverené:** správanie dialógu výberu súboru v jednotlivých prehliadačoch (pripomienka 4), skutočný iPhone (sprievodca na mobile sa podľa R130 ručne netestuje) a nový beh CodeRabbitu a Codexu na commitoch po `b5e44ac6`.

### 13.3 Ďalšia kontrola

**Odporúčam jedno kolo, nie je nutné.** Všetkých 5 pripomienok je Minor a štyri sú texty (manuál a zoznam). Zmenil sa však produkčný kód hooku s ochranou proti opakovaniu, ktorá už raz spôsobila nekonečnú slučku (nález 252), takže dôvod na kontrolu je kód, nie závažnosť pripomienok. Kód je malý (jedna podmienka), pokrytý testami aj kontrolou v Chromiu.

## 14. Kontrola PR #377 (CodeRabbit a Codex), 2. kolo na `de1bd725` (21. 12. 2026)

Majiteľ spustil kontroly o 18:22 UTC. **Codex** (18:23 UTC) nenašiel nič (commit `de1bd7252d`). **CodeRabbit** (18:30 UTC) dal 5 pripomienok: 4 Minor (3 riadkové a 1 v tele recenzie) a 1 architektonickú s označením „trivial“. Každú som overil proti kódu a pravidlám Svaply. Všetky sú platné a žiadna sa nebije s logikou Svaply. V tomto kole sa nezmenil žiadny kód aplikácie ani test, len manuál, záznamy, vlny, karta a denník.

| # | Pripomienka (súbor) | Čo som overil | Oprava |
| --- | --- | --- | --- |
| 1 | Rozlíš e-mail od rovnakého používateľského mena (`dymovy_test.md`, krok 41, nález 450) | Platí: `UserRegistrationSerializer.validate()` (`auth_serializers.py`, r. 79) kontroluje len heslá, CAPTCHA, názov firmy a úpravu mena a `validate_username` (r. 125) orezanie, neprázdnosť, najviac 35 znakov a jedinečnosť. Používateľské meno sa s e-mailom neporovnáva, takže sa mu môže rovnať. `getProfileDisplayName` e-mail vo vstupe vôbec nemá. Účet s menom rovným e-mailu preto zobrazí meno, ktoré vyzerá ako e-mail, a manuál („nikdy e-mailová adresa účtu“) by správny výsledok označil za chybu. | Krok 41: chybou je len e-mailová adresa, ktorá sa líši od používateľského mena; pri náhradnom mene sa zobrazený text porovná s menom zadaným pri registrácii a skúška náhradného mena sa robí na účte, ktorého meno sa od e-mailu líši. To isté nadsadené „nikdy e-mail“ som opravil v karte (časť 3 a výsledková tabuľka) a v zázname 450. Commity `b59473af`, `3c876319` a tento zápis. |
| 2 | Odlíš lokálny náhľad od uloženej fotky (`dymovy_test.md`, krok 41, nález 193) | Platí: `uploadFiles` v `usePortfolioImageUploadQueue.ts` vytvorí náhľad (r. 263) skôr, než skontroluje typ (r. 266) a veľkosť, a zamietnutý súbor vloží do rady ako položku `failed` s hláškou aj náhľadom. `PortfolioImageUploadItem.tsx` ukáže miniatúru, červenú hlášku a tlačidlo „Skúsiť znova“. Rada sa používa v galérii existujúcej položky portfólia a v mobilnom editore fotiek; vo formulári novej položky a v príspevku Nástenky sa zamietnutý súbor do zoznamu nepridá. Tester by miniatúru mohol považovať za uloženú fotku. | Krok 41 opisuje, kde sa môže zamietnutý súbor ukázať ako miniatúra s červenou hláškou a že je to správne. Rozhoduje obnovenie stránky: fotka nesmie byť uložená a nesmie sa ukázať hláška o úspechu. Commit `b59473af`. Pri overovaní som našiel súvisiaci problém (tlačidlo „Skúsiť znova“ pošle na server aj súbor, ktorý klient sám zamietol; server ho odmietne, nič sa neuloží), zapísaný ako **nález 452** (`39854ada`), neopravoval som ho. |
| 3 | Aktualizuj stav nálezu 272 aj vo vlne 2 (`stav.py`, r. 15) | Platí: text `co` vlny 2 uvádzal „Profil a identita (81, 272; 320 je hotová v K15)“, hoci nález 272 je hotový a zlúčený v K92 (ručný test prešiel). Text sa vykresľuje do `ZOZNAM.md`, kým pole `polozky` vlny 272 už neobsahuje. | Text je „(81; 272 je hotová v K92; 320 je hotová v K15)“. Commit `3c876319`. Rovnakú zastaranú zmienku som našiel pri nálezoch 175, 381 a 194/204 (časť 204 v K12, zvyšok v K93) a opravil som ju v samostatnom commite `1d01e444`. Nie je to pripomienka CodeRabbitu, ide o rovnaký druh chyby v tých istých odsekoch a README (časť „Po každom novom nálezi alebo oprave“) žiada vlnu upraviť. |
| 4 | Podmieň tvrdenie o zotavení úspešným uložením (`ZOZNAM.md` r. 889, záznam 252; v tele recenzie) | Platí: po udalosti `online` hook (`useMobileOnboardingReconcile.ts`) skúsi uloženie práve raz (zahodí pamäť pokusu a zvýši počítadlo obnovenia). Ak zlyhá znova, Context vráti pôvodný stav, krok ostane `home` a sprievodca na profile ostane skrytý; test `useMobileOnboardingReconcile.test.tsx` (r. 179 až 193) to výslovne očakáva (2 pokusy a krok `home`). Záznam však tvrdil, že používateľ nezostane zaseknutý. | Záznam 252 teraz hovorí: po obnovení pripojenia sa uloženie skúsi práve raz; ak uspeje, sprievodca sa na profile ukáže, ak zlyhá znova, ostane skrytý, kým nepríde nový podnet (ďalšia udalosť `online`, odchod z profilu a návrat, iný stav alebo režim úprav). Commit `3c876319`. |
| 5 | Architektonická (trivial): hook po prechodnej chybe servera bez straty siete opakovanie zablokuje | Platí ako opis, nie ako chyba kódu: ak `PATCH` zlyhá pre dočasnú chybu servera a prehliadač ostane online, udalosť `online` nepríde, Context vráti krok `home` a hook (r. 74) ten istý prechod nezopakuje. Sprievodca ostane na profile skrytý, kým používateľ z profilu neodíde a nevráti sa (alebo sa nezmení stav či režim úprav). Pôvodný kód by uloženie opakoval bez konca (nález 252), preto hook opakovanie zámerne zastavuje. | Bez zmeny kódu. Je to kompromis, ktorý návrh opísal ako riziko variantu A (časť 6.1) a ktorý majiteľ schválil v R139; záznam 252 ho teraz uvádza výslovne (commit `3c876319`). Samočinný nový pokus (napríklad pri návrate na kartu prehliadača) by bol zásah do správania; majiteľ 21. 12. 2026 rozhodol ponechať súčasné správanie (R141, možnosť A). |

**Poznámka k R139.** Majiteľ v R139 požadoval, aby používateľ nezostal zaseknutý v sprievodcovi po jednom neúspešnom uložení. Pri výpadku siete s obnovením (`online`) a pri odchode z profilu a návrate to platí a testy to overujú. Pri jednej prechodnej chybe servera bez straty siete ostane sprievodca na profile skrytý do odchodu z profilu a návratu (alebo obnovenia stránky). Nejde o stratu údajov ani o slučku. Ak to majiteľ pokladá za zaseknutie, možnosti sú A) ponechať a opísať (súčasný stav, odporúčam) alebo B) jeden samočinný nový pokus pri návrate na kartu prehliadača (`visibilitychange`). Možnosť B mení správanie schválené v R139, preto ju bez pokynu nerobím. **Rozhodnutie majiteľa (21. 12. 2026, R141): A, ponechať.** Samočinný nový pokus sa nepridáva a kód hooku ostáva bez zmeny.

**Rovnaká trieda chyby.** Hľadanie „nikdy e-mail“ a príbuzných fráz v zdrojoch zoznamu a v `ZOZNAM.md` nenašlo ďalší výskyt (jediná zhoda je nesúvisiaci text v `karty/K15.md`). Kontrola všetkých šiestich vĺn voči zoznamu hotových a zatvorených nálezov nenašla ďalšiu zastaranú zmienku okrem historickej vety „zvyšok E2E je nález 337“ vo vlne 2. Nález 337 je hotový (Codex, PR #276), vetu som nemenil, lebo je to oblasť E2E a nesúvisí s pripomienkami.

### 14.1 Dôkazy (R103)

- **Diff:** od `de1bd725` sa zmenili len súbory v `docs/zoznam-nalezov/` (manuál, `stav.py`, `zaznamy_hotove_05.py`, `zaznamy_nove_02.py`, karta, `ZOZNAM.md`). Kód aplikácie a testy sú rovnaké ako na `de1bd725`, ktorý Codex skontroloval bez nálezu.
- **Manuál a záznamy prejdené proti kódu:** čítal som `auth_serializers.py` (r. 79 a 125), `profileDisplayName.ts`, `usePortfolioImageUploadQueue.ts` (r. 263 až 276), `PortfolioImageUploadItem.tsx`, `PortfolioCreatePhotoPicker.tsx`, `pickFeedImages.ts`, texty katalógov sk a en (`portfolio.invalidPhotoType`, `portfolio.retryUpload`), celý hook `useMobileOnboardingReconcile.ts` a testy `useMobileOnboardingReconcile.test.tsx` a `MobileOnboardingContext.persistFailure.test.tsx`. Nové tvrdenia v kroku 41 a v zázname 252 sedia s kódom.
- **Zoznam:** `build.py --check` kód 0 (po poslednej úprave) a testy zoznamu 751 prešlo, 2 preskočené (fronta je kratšia, než testy presunu vyžadujú), kód 0.
- **Dopad na E2E:** žiadny. Menia sa len súbory v `docs/zoznam-nalezov/`, kód aplikácie ani E2E testy nie.
- **Neoverené:** nový beh Codexu a CodeRabbitu na novom commite. Krok 41 som nevykonal ručne ani na skutočnom iPhone. Správanie miniatúry zamietnutej fotky som overil čítaním kódu (rada a komponent), nie v prehliadači; existujúci test hooku kontroluje riadok `vektor.svg | failed | portfolio.invalidPhotoType`, nie náhľad.

### 14.2 Ďalšia kontrola

**Netreba.** Všetky pripomienky boli Minor alebo trivial a týkali sa textu manuálu, zoznamu a opisu kompromisu. Produkčný kód (hook `58de7fb9` s testami) videli obe kontroly v konečnej podobe na `de1bd725`: Codex bez nálezu a CodeRabbit len s trivial opisom známeho kompromisu. Zmeny tohto kola sú dokumentácia a správanie aplikácie nemenia. Ak majiteľ chce čistý výsledok aj na poslednom commite, jedno kolo je možné: CodeRabbit dáva jednu zahrnutú kontrolu za hodinu a posledná skončila o 18:30 UTC, takže ďalšia prejde najskôr okolo 19:30 UTC. Odporúčam ho nespúšťať: pri dokumentácii nachádza CodeRabbit v každom kole nové okrajové upresnenia (skúsenosť z PR #375 aj z tohto PR), ale nič k správaniu aplikácie.
