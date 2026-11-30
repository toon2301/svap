# K66: dokončenie mapovania nálezu 176 (katalóg zručností a slovenské literály mimo `t()`)

Doplnok k `K63_vysledok.md` (skupina B) z dávky K66 (28. 11. 2026, agent). Pri tomto mapovaní sa kód nemenil (kód mení až oprava v ďalších commitoch vetvy K66; preklady na kontrolu rodeným hovorcom sú v `K66_preklady_katalog.md`). Skripty bežali nad `frontend/messages/*.json` a nad zdrojmi `frontend/src` (parser TypeScriptu) v kópii mimo repozitára. Značky: **[S]** zmerané skriptom, **[Ú]** úsudok agenta (rodený hovorca ho má skontrolovať). Nahrádza dve miesta, ktoré K63 označila ako neúplné: vzorku katalógu (príloha 3 v K63) a horný odhad 215 literálov mimo `t()`.

## 1. Katalóg zručností: úplné roztriedenie všetkých zhôd so slovenčinou

Katalóg má v každom zo 6 súborov rovnakú množinu 2 708 kľúčov (27 kategórií a 2 681 podkategórií) [S]. Zhodné so `sk.json` sú tieto hodnoty; každú som prezrel (nie vzorku). Pravidlá triedenia [Ú]: **nepreložený slovenský text** je hodnota so slovenským slovom alebo tvarom (spojka „a“, „pre“, „v“, „na“, predaj, tvorba, riadenie, reklama, hry, programy, projekty, tvar „dizajn“ a podobne); **legitímne rovnaké** sú technické názvy, značky a prevzaté slová, ktoré jazyk používa v tvare zo `sk.json` (Machine Learning, Pilates, Google Ads, Street food …). V češtine sa nenašla ani jedna hodnota so slovenským písmenom, so slovenskou spojkou ani s príponou -anie/-enie.

| jazyk | zhodné kľúče | legitímne rovnaké | nepreložený slovenský text | odhad z K63 (vzorka 40) | hraničné |
| --- | --- | --- | --- | --- | --- |
| cs | 312 | 312 | **0** | ≈ 8 | „Video tvorba“ a „Obklady, dlažby, kachličky“ nech posúdi rodený hovorca |
| pl | 104 | 89 | **15** | ≈ 16 | „Konflikt management“ (1) |
| en | 110 | 102 | **8** | ≈ 11 | |
| de | 305 | 88 | **217** (214 rôznych textov) | ≈ 230 | „Konflikt management“ (1; nemecky „Konfliktmanagement“) |
| hu | 67 | 62 | **5** | ≈ 2 | |
| spolu | | | **245 kľúčov** | | |

K63 uvádza pri poľštine 105 zhôd, tu je 104 (rozdiel jedného kľúča som nehľadal). Z toho plynie: **nemecký katalóg je jediná veľká práca** (asi tri štvrtiny zhôd je slovenský text, 217 názvov), v ostatných štyroch jazykoch ide spolu o 28 názvov. V češtine nie je čo prekladať.

### Nepreložené názvy po jazykoch (zoznam pre krok 7; kľúč sa odvodí z textu cez `slugifyLabel` a kategóriu)

**pl (15):** 360° video a VR video; Brand voice a tone of voice; Compliance a regulácie; Cross-selling a upselling; Door-to-door predaj; Ekoturistika; Horolezectvo; Mix a mastering; On-page a off-page SEO; PR a public relations; Real-time stratégie; Turistika; UX/UI dizajn; Webdizajn; Zero waste a minimalizmus.

**en (8):** Audio reklama a jingles; Billboardy a citylighty; Brand voice a tone of voice; Cross-selling a upselling; CSR projekty; Export a import; On-page a off-page SEO; Outdoor reklama.

**hu (5):** Horolezectvo; On-page a off-page SEO; PR a public relations; UX/UI dizajn; Webdizajn.

**de (217 kľúčov, 214 rôznych textov):**

- 360° fotografia
- 360° video a VR video
- A/B testovanie
- Aktivity pre skupiny a team building
- Analytika a reporting predaja
- Arduino a microcontroller projekty
- Astrofotografia
- Audio reklama a jingles
- Balet
- Billboardy a citylighty
- Black & white fotografia
- Blockchain v logistike
- Booking interpretov
- Brand ambassador programy
- Brand voice a tone of voice
- Budovanie komunitnej identity
- Cenotvorba
- Cestovanie lodnou dopravou
- Cestovanie pre seniorov
- Cestovanie pre wellness a relax
- Cestovanie vlakom, autobusom, autom
- Chatboty a AI asistenti pre e-shop
- Chov hlodavcov
- Chov plazov
- Chov psov
- Coaching a mentoring soft skills
- Color grading vo videu
- Content marketing a blog pre e-shop
- Content marketing a tvorba obsahu
- Copy pre reklamy a landing pages
- Crisis management v doprave
- Cross-selling a upselling
- CSR projekty
- Customer experience a UX dizajn e-shopu
- Cyklistika a MTB
- DIY projekty pre deti a rodinu
- Door-to-door predaj
- E-commerce consulting a poradenstvo
- E-commerce logistika
- E-mail marketing a newsletter obsah
- E-mail marketing a newslettery
- Ekoturistika
- Email marketing a newslettery
- Event consulting a poradenstvo
- Event design a experience design
- Eventy a live predaj online
- Export a import
- Facebook reklama
- Farby, laky a airbrush techniky
- Fast food a snack food
- Fitness hry
- Follow-up a reporting
- Food blogging a vlogovanie
- Food consulting a poradenstvo
- Food fotografia
- Food marketing a branding
- Food photography a food videography
- Forecasting predaja
- Fotografia s dronmi
- Fotografovanie a dokumentovanie ciest
- Fotografovanie koncertov
- Fotografovanie krajiny
- Grilovanie a BBQ
- HDR fotografia
- Horolezectvo
- Hranie hier pre charitu
- Hry pre deti
- Hry s fyzickou aktivitou
- Hry s online rankingom a ligami
- Hry s tvorbou obsahu (sandbox a creative mode)
- Hudba pre podcasty
- Hygiena a dezinfekcia pri zdravotnej starostlivosti
- Influencer a celebrity endorsement kampane
- Influencer kampane
- Instagram reklama
- IoT a smart logistics
- Jazda na koni
- Kajakovanie
- Konflikt management
- Licencie a patenty
- Licencie a povolenia
- Live streaming a eventy online
- Logistika a doprava tovaru
- Logistika dopravy a parkovania
- Make-up pre javisko
- Makro fotografia
- Maloobchod
- Mapovanie biotopov
- Marketing v cestovnom ruchu
- Marketing v IT sektore
- Mentoring pre vedenie projektov
- Mentoring programy
- Mentoring v oblasti podnikania a startupov
- Mergers & acquisitions poradenstvo
- Modelovanie pre hry, figurky a RPG doplnky
- Modelovanie vozidiel a strojov
- Modelovanie z dreva a kovu
- Monitoring a hodnotenie projektov
- Nakladanie a vykladanie tovaru
- Newslettery
- Obchod s licencami
- Odchyt a presun zvierat
- On-page a off-page SEO
- Online mentoring a tutoring
- Online multiplayer hry
- Online predaj
- Online reklama
- Online turnaje a ligy
- Online tutoring a videolekcie
- Oprava notebookov a tabletov
- Opravy bicyklov a doplnkov
- Organizovanie foto a video workshopov
- Organizovanie zbierok a darov
- Otvorenia a launch eventy
- Outdoor adventure hry
- Outdoor aktivity
- Outdoor eventy a pikniky
- Outdoor reklama
- Outdoor reklama a billboardy
- Outsourcing dopravy a logistiky
- Party videohry
- Pestovanie vlastnej zeleniny a ovocia
- Pikniky a outdoor aktivity
- Podcast a audio marketing
- Podcasty a audio obsah
- Podpora miestnych festivalov a trhov
- Podpora pre audio a video zariadenia
- Podpora resilience a odolnosti
- Podpora zdravia a wellness programov
- Pomoc bezdomovcom
- Popisy produktov a copywriting
- Poradenstvo pre deti a adolescentov
- Poradenstvo pre LGBTQ+ komunity
- Poradenstvo v oblasti dedenia a darovania
- Posielanie paliet
- Postprodukcia videa
- Pozorovanie cicavcov
- Pozorovanie zvierat
- PPC kampane
- PPC kampane a online reklama
- PR a marketing pre umelcov
- PR a public relations
- Preklady pre e-commerce a online obchody
- Preklady titulkov a dabing textov
- Prieskum trhu
- Produkcia medu a vosku
- Program a harmonogram podujatia
- Programovanie hier
- Programy pre seniorov
- Publicity a promo akcie
- RC elektronika a servomotory
- Recepty a varenie
- Remarketing a retargeting
- Reporting a KPI dopravy
- Riadenie dopravy
- Riadenie flotily
- Road tripy
- Rozvoj adaptibility a flexibility
- Rozvoj kreativity
- Rozvoj resiliencie
- Rozvoj sebareflexie a sebahodnotenia
- RPG a D&D hry
- Sadenie stromov
- Sandbox hry
- Sebapoznanie a introspekcia
- Sebapoznanie a sebahodnota
- Self-improvement programy
- SEO pre e-commerce
- Sledovanie spotreby paliva
- Sledovanie trendov vo fotografii a videu
- Social media a online promotion
- Sprievodcovanie turistov
- Stage efekty a pyrotechnika
- Stanovanie a bivakovanie
- Stavanie a budovanie
- Storytelling a brand narratives
- Storytelling z ciest
- Street fotografia
- Street gastronomy a food trucks
- Strih a postprodukcia
- Surfovanie
- Svadby a hostiny
- Svietenie a osvetlenie vo videu
- Tankovanie a kontrola vozidiel
- Techniky starnutia a weathering modelov
- Testovanie a beta hry
- Testovanie a hodnotenie pokroku
- Testovanie a QA hier
- TikTok reklama
- Travel consulting a poradenstvo
- Turistika
- Tvorba a vedenie workshopov
- Tvorba funnelov
- Tvorba menu
- Tvorba menu pre catering a eventy
- Tvorba sloganov
- Tvorba soundtrackov
- Tvorba street food konceptov
- Tvorba travel vlogov a blogov
- Twitch a YouTube hranie
- UX/UI dizajn
- Vedenie e-shopu
- Video hry
- Video reklama a motion graphics
- Video tvorba
- Vystavovanie tovaru
- Webdizajn
- Wellness a spa pobyty
- Work and travel programy
- Work-life balance a prevencia vyhorenia
- YouTube a Twitch produkcia
- Zero waste a minimalizmus
- Zero waste varenie
- Zmluvy a dohody

## 2. Slovenské literály mimo `t()` (sken zdrojov, parser TypeScriptu) [S]

Sken prešiel 769 zdrojových súborov `frontend/src` bez testov, mockov a dátových súborov (`constants/`, `shared/`, registre okresov a krajín). Reťazce a JSX text so slovenským písmenom: **2 039**. Roztriedenie podľa miesta použitia:

| miesto | počet | stav |
| --- | --- | --- |
| druhý argument `t(kľúč, záloha)` | 1 727 | v poriadku (slovenský záložný text pri chýbajúcom kľúči) |
| dvojice kľúč + záloha v poli alebo objekte (napr. `offerWatchUi.ts`, `terminationReasons.ts`, menu v `Sidebar.tsx` a `RightSidebar.tsx`, modály nahlásenia) | 57 | v poriadku |
| JSX text a atribúty (`placeholder`, `aria-label`, `title`, `alt`) | 86 | **APP-03** (K63 (c) uvádza 95 miest s diakritikou a 10 bez diakritiky, spolu 105 v 41 súboroch; môj sken našiel 86 s diakritikou, rozdiel som nerozoberal: platí číslo z K63) |
| **pevný slovenský text mimo JSX** | **100 v 29 súboroch** | **kandidáti, tabuľka nižšie** |
| porovnania a úprava textu (`includes`, `===`, `replace` …) | 27 | nezobrazuje sa |
| `console.*` | 16 | nezobrazuje sa |
| zoznam textov na porovnanie a diagnostika (`RequestCardRow.tsx`, `feedKeyboardDiagnostics.ts`) | 8 | nezobrazuje sa |
| metadáta stránok (`app/layout.tsx`, `about`, `contact`, `faq`: title, description, kľúčové slová) | 14 | zámer? slovenské SEO; rozhodnutie majiteľa |
| symbol meny „Kč“ | 4 | v poriadku |

### Pevný slovenský text mimo JSX po súboroch (100 miest v 29 súboroch)

Posúdenie, či sa text používateľovi naozaj zobrazí, som pri každom mieste nerobil; časť sú `aria-label`, hlášky vyhodené cez `throw new Error` a východiskové hodnoty, ktoré volajúci prepíše [Ú]. Súbory nad 500 riadkov sú označené **TECH**.

| súbor (od `frontend/src/`) | riadkov | miest | druh |
| --- | --- | --- | --- |
| `components/dashboard/modules/LanguageModule.tsx` | 166 | 12 | volanie 6, pole-hodnôt 6 |
| `app/reset-password/[uidb64]/[token]/ResetPasswordClient.tsx` | 351 | 9 | iné 5, volanie 3, pole:general |
| `app/verify-email/page.tsx` | 255 | 7 | pole:message 4, pole:error 2, premenná |
| `components/dashboard/MobileTopNav.tsx` | 99 | 7 | iné 4, pole:label 3 |
| `components/dashboard/modules/reviews/OfferReviewsMobile.tsx` | 545 **TECH** | 7 | pole-hodnôt 7 |
| `hooks/useFormValidation.ts` | 204 | 6 | pole:message 6 |
| `app/search/page.tsx` | 648 **TECH** | 4 | pole:label 2, setError, volanie |
| `components/dashboard/modules/requests/requestsApi.ts` | 97 | 4 | Error 4 |
| `components/dashboard/modules/reviews/AddReviewModalDesktop.tsx` | 339 | 4 | setError 2, iné 2 |
| `components/dashboard/modules/reviews/AddReviewModalMobile.tsx` | 355 | 4 | setError 2, iné 2 |
| `components/dashboard/modules/notifications/Section.tsx` | 54 | 3 | iné 3 |
| `components/dashboard/modules/requests/RequestsDesktop.tsx` | 646 **TECH** | 3 | Error 2, premenná |
| `components/dashboard/modules/requests/RequestsMobile.tsx` | 706 **TECH** | 3 | Error 2, premenná |
| `contexts/LoadingContext.tsx` | 81 | 3 | iné 2, volanie |
| `hooks/useErrorHandler.ts` | 94 | 3 | iné 2, premenná |
| `components/dashboard/modules/ProfileEditForm.tsx` | 432 | 2 | volanie 2 |
| `components/dashboard/modules/ProfileModule.tsx` | 563 **TECH** | 2 | toast, premenná |
| `components/dashboard/modules/profile/PhotoUpload.tsx` | 70 | 2 | setError 2 |
| `components/dashboard/modules/reviews/OfferReviewsView.tsx` | 683 **TECH** | 2 | Error 2 |
| `components/dashboard/modules/skills/skillDescriptionModal/DetailedDescriptionModal.tsx` | 252 | 2 | setError 2 |
| `contexts/AuthContext.tsx` | 438 | 2 | Error 2 |
| `hooks/useApi.ts` | 154 | 2 | volanie, premenná |
| `components/dashboard/hooks/useSkillSaveHandler.ts` | 350 | 1 | pole:label |
| `components/dashboard/modules/profile/profileOffersTypes.ts` | 79 | 1 | pole:shortLabel |
| `components/dashboard/modules/requests/ui/RequestsEmptyState.tsx` | 39 | 1 | iné |
| `components/dashboard/modules/reviews/OwnerResponseModal.tsx` | 221 | 1 | setError |
| `components/search/FilterChips.tsx` | 85 | 1 | iné |
| `components/search/SearchUsersResults.tsx` | 243 | 1 | premenná |
| `lib/materializeUploadFiles.ts` | 93 | 1 | Error |

Šesť z týchto súborov má nad 500 riadkov: `OfferReviewsMobile.tsx` (7 miest: pevné názvy mesiacov v dátume), `app/search/page.tsx` (4), `RequestsDesktop.tsx` (3), `RequestsMobile.tsx` (3), `ProfileModule.tsx` (2), `OfferReviewsView.tsx` (2). Spolu s piatimi súbormi z K63 (JSX literály: `app/search/page.tsx`, `ProfileOffersSection.tsx`, `ProfileOffersMobileSection.tsx`, `ProfileMobileView.tsx`, `SkillsModuleRouter.tsx`; `app/search/page.tsx` je v oboch zoznamoch) je to 10 súborov nad 500 riadkov, v ktorých zmena potrebuje výnimku majiteľa alebo delenie.

## 3. Upresnený plán nálezu 176 (zmeny proti K63 sú tučne)

1. **Rozhodnutia majiteľa (R85)** bez kódu: (i) maďarský pojem; (ii) výnimky pre súbory nad 500 riadkov; (iii) nemecký katalóg: **217 názvov, nie len odhad**; (iv) text zo servera pri 175.
2. **Kontrola kvality prekladov** (skript `check-translation-quality.ts` a krok v `deploy.yml`): S až M; **výnimky pre katalóg vznikajú z tohto roztriedenia (cs 312, pl 89, en 102, hu 62, de 88 legitímnych názvov) a pre zvyšok zo 271 legitímnych hodnôt z K63, príloha 1**; zachytí aj nové podkategórie, ktoré `scripts/generateSkillsI18n.js` doplní slovenským textom.
3. Kľúče s bodkou (382): S, po výnimke pre `OfferReviewsView.tsx`.
4. APP-03 vyhľadávanie a ďalšie JSX literály (105 miest v 41 súboroch) **a 100 miest mimo JSX v 29 súboroch**: M až L; rozdeliť po oblastiach (vyhľadávanie, prihlásenie a overenie e-mailu, formuláre, hlášky), každá s vlastnými kľúčmi vo všetkých 6 jazykoch.
5. Hlášky recenzií a 175: S až M (`getFieldErrorMessage`, nový kľúč pre „vyber hodnotenie“); `RequestsDesktop.tsx` a `RequestsMobile.tsx` potrebujú výnimku.
6. Preklady po jazykoch z `K63_preklady.md` mimo katalógu (cs 112 a 1 nejasná, pl 110 = 57 + 53 bez diakritiky, en 23, de 3, hu 8): S až M na jazyk.
7. **Katalóg: 245 názvov** (de 217, pl 15, en 8, hu 5; cs nič) po jazykoch, pri nemčine po skupinách kategórií: M; najprv po kroku 2, aby kontrola kvality držala výsledok.

## 4. Neoverené a obmedzenia

- Rozdelenie na „legitímne“ a „nepreložené“ v katalógu je úsudok agenta (slovenská spojka alebo tvar = nepreložené); nemecké názvy ani české hraničné hodnoty nekontroloval rodený hovorca.
- Sken literálov nerozlišuje, čo sa používateľovi naozaj zobrazí (aria-label, `throw new Error`, východiskové argumenty); 100 miest je horný odhad pevných slovenských textov mimo JSX.
- Jazyk, v ktorom beží E2E bez `appLocale`, som nezisťoval (patrí Codexovi); riziko pre špecy so slovenským textom ostáva ako v K63.
