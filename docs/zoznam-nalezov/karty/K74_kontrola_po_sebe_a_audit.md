# K74: kontrola po sebe, meno s jedným písmenom (403), okná Web a LinkedIn (400) a audit K72 a K73 (404; nové 405 až 407)

**Stav: zlúčené (PR #358, merge `931e5b74`, 4. 12. 2026 o 08:18 UTC); ručný test K74 prešiel 4. 12. 2026 s jedným novým nálezom (408; schválené riešenie R105, oprava je v K75). Vo vetve K74 boli hotové (commity `b1962baf` (štart), `f04e98d0` (`POSTUP.md`, časť 12), `4f96015d` (nález 403), `766aaca0` (oprava testov, ktoré `4f96015d` rozbil), `a872b3b8` (nález 400) a `ffb86314` (nález 404); zápis do zoznamu, karta, krok 23 manuálu a poznámky sú v ďalších commitoch vetvy) a majiteľ k nim pridal päť commitov (kontrola dĺžky názvu firmy na serveri pri registrácii a úprave profilu `5e48d9aa`, priradenie chyby webovej adresy ku konkrétnemu poľu `2f7046a4`, spresnenie ručného testu `4bfca565`, krátky názov firmy v testoch katalógu chýb `50270157` a zachovanie adries pri limite a počas ukladania `6aa08e7f`); ručný test: krok 23 manuálu `sablony/dymovy_test.md`.** Karta vznikla 3. 12. 2026 vo vetve K74 z `main` `83b1489d` (po PR #357: K73). Ide o malú opravnú dávku podľa rozhodnutí R100 až R103, nie o položku fronty.

## Východisko

Ručný test K73 (majiteľ, 3. 12. 2026): všetkých 11 vykonaných testov prešlo, bez nových nálezov. Nepovinné skutočné zrušenie prihlásenia cez Google sa nevykonalo (majiteľ nemá vhodný účet Google), takže nálezy 395 a 399 sú overené testami a stránkou návratu, nie skutočným zrušením na obrazovke súhlasu Google.

Majiteľ 3. 12. 2026 schválil: „R100 – možnosť A. Meno s jedným písmenom odmietnuť okamžite a zobraziť chybovú hlášku na mobile aj PC. Nález 400: Schvaľujem opravu Webu a LinkedInu podľa návrhu. K74 – variant 1. Schvaľujem menšiu opravnú dávku vrátane auditu K72 a K73. Ak objavíš viac ako päť chýb, eviduj všetky, ale bez môjho schválenia ich neopravuj. POSTUP.md: Schvaľujem doplnenie všetkých siedmich bodov kontroly po sebe. Chcem, aby tento postup dodržiavali obaja agenti. Rozlišuj však mobilné zobrazenie v Chromiu od testovania na skutočnom iPhone.“ Zvyšná 5. oblasť nálezu 385 (Nástenka a fotky v nej, správy, upozornenia, kontakt) ide až v K75.

## Výsledok ručného testu (majiteľ, 4. 12. 2026)

Ostatné testy prešli bez problémov. Majiteľ nahlásil jeden nový nález (408, rozdielna validácia mena): meno s priezviskom z jedného písmena sa podľa neho na počítači povolí a na mobile odmietne. Schválené riešenie (R105): upraviť mobil podľa počítača, aby povoľoval aj jednoznakové priezvisko; samotné jednoznakové meno „A“ musí zostať nepovolené. Samostatná validácia názvu firmy sa netestovala. Zápis: `rucny-test` K74 `prešiel` (rozdiel nie je chyba opráv 403, 400 a 404, ale nové pravidlo priezviska).

Zmapovanie nálezu 408 (agent, 4. 12. 2026, na `main` `931e5b74`; test so zapojením ako v produkcii a serverový skúšobný test, v prehliadači neskúšané): počítač a mobil používajú tú istú kontrolu `isFullNameTooShort`; počítač ju neuplatní len na už uložené meno (samotné prejdenie poľa nič neposudzuje), novo napísané „Jana B“ sa na počítači odmietne rovnako ako na mobile. Server pri záverečnom uložení odmietne `last_name` pod 2 znaky (`name_too_short`), takže priezvisko z jedného písmena sa zatiaľ nedá uložiť nikde. Oprava preto zahŕňa server aj frontend (K75, čaká na schválenie obsahu). Pri tom sa našiel nález 409 (server odmietne uloženie profilu pri mene s písmenami ä, ř, ł, ő a podobnými, rozhodnutie R106).

Otvorené po ručnom teste: 408 a 409 (K75), 405 (čaká na R104), 406 a 407 (návrh do K75), zvyšná 5. oblasť nálezu 385. Názov firmy sa ručne neoveril: pridá sa do kroku manuálu po K75.

## Kontrola po sebe (R103; `POSTUP.md`, časť 12)

Dávka vznikla aj preto, že K72 som overoval testami a nie tým, čo vidí používateľ (K73 bola z veľkej časti oprava po nej). Preto som v K74 postupoval podľa siedmich bodov. Pri každom je uvedené, **ako je overené**; mobilné zobrazenie v Chromiu nenahrádza test na skutočnom iPhone, ten urobí majiteľ krokom 23 manuálu.

| Bod | Čo som urobil | Spôsob overenia |
| --- | --- | --- |
| 1. Cesta používateľa pred kódom | Pred každou opravou som zistil, odkiaľ sa okno volá a s akými props (`ProfileEditModals.tsx`): okno Meno a okná Instagram, Facebook, YouTube, Profesia, Kontakt, Lokalita, Bio a IČO ukladajú len koncept; Web, LinkedIn a Kontaktný email volajú server priamo; `WhatsAppModal` sa nikde nevykresľuje. Preto sa nález 400 týka len dvoch okien (R101) a vznikol nález 407. | test so zapojením ako v produkcii a čítanie kódu |
| 2. Test so skutočným jazykom | Všetky nové testy okien používajú skutočný `LanguageProvider` a uložený jazyk (`jest.unmock('@/contexts/LanguageContext')`, `appLocale`), šesť jazykov; globálny mock jazyka z `jest.setup.js` sa nepoužil. Texty a kódy chýb v testoch sú tie, ktoré posiela skutočný backend. | test so zapojením ako v produkcii |
| 3. Vlastná kontrola v prehliadači | Chromium proti lokálnemu skutočnému backendu (SQLite, testovacie účty): mobilné zobrazenie 390 × 844 s dotykom aj zobrazenie pre počítač 1280 × 900, slovensky aj anglicky; stav pred aj po oprave pri 403, 400 a 404 a celý audit. Výpisy len kľúče katalógu a stavové kódy. | prehliadač (Chromium; nie skutočný iPhone) |
| 4. Manuál prejdený proti kódu | Krok 23 som napísal podľa nameraných výsledkov z Chromia. Citované anglické texty a „Meno musí mať aspoň 2 znaky“ som porovnal skriptom s katalógmi `en.json` a `sk.json`, slovenské texty zo servera s backendovými testami. Kroky 21 a 22 dostali poznámku, že od K74 platí krok 23. | čítanie kódu a porovnanie s katalógmi; na skutočnom iPhone neprejdené |
| 5. Hraničné vstupy a rovnaký vzor inde | Meno: prázdne, samé medzery, jedno písmeno (aj s diakritikou a znakom mimo základnej roviny), priezvisko z jedného písmena, dve mená, firemný názov, Enter a opustenie poľa po sebe, nezmenené staré meno. Adresy: „abc“, „a b c“, `javascript:`, 190 a 201 znakov. Rovnaký vzor (`catch` len s `console.error` a prepínač bez odozvy) som hľadal v `frontend/src`: výsledok je nález 407 a poznámka o `WhatsAppModal`. | test a hľadanie v kóde |
| 6. Vlastný diff ako cudzí | Diff kódu (14 súborov frontendu, 1 297 pridaných a 29 odstránených riadkov) som prečítal pred odovzdaním: bez nového nálezu okrem 405. Diff dokumentov som prečítal pred odoslaním vetvy. | čítanie diffu |
| 7. Označenie spôsobu overenia | Pri každom nálezu v zozname je uvedené, či je tvrdenie z prehliadača, z testu so zapojením, alebo len z čítania kódu (napríklad nález 407 je len čítanie kódu). | táto tabuľka a záznamy nálezov |

### Doplnenie po kontrole PR #358

Majiteľ potvrdil minimum dvoch znakov aj pre názov firmy. Pri registrácii, zmene typu na firmu a zápise názvu ho overuje server. Starý uložený názov sa hromadne nemení. Pri úprave ďalších webových adries rozhranie označí príliš dlhú položku. Pri chybe zo servera použije text a kód z rovnakého indexu odoslaného zoznamu. Bez kódu použije text chyby danej položky.

Overenie doplnenia: 87 cielených testov backendu na SQLite, 350 cielených testov Jest a kontrola TypeScriptu prešli. Test registračného API aj profilu overil odmietnutie jednoznakového názvu. Profilové API uložilo „AB“ a pri dlhom druhom odkaze vrátilo chybu aj kód pod indexom 1. V samostatne vykreslených komponentoch so skutočným poskytovateľom jazyka prešli kontroly firmy a ďalšieho webu v Chromiu pri šírkach 390 a 1280 px, po slovensky aj anglicky.

## Nález 403: meno s jedným písmenom (R100, možnosť A)

**Príčina.** Okno Meno na mobile (`NameModal.tsx`, vetva `onEditableUserUpdate`) zapísalo meno len do konceptu a zavrelo okno bez overenia; server meno odmietne (kód `name_too_short`) až pri záverečnom uložení. Na počítači pole mena (`FullNameField.tsx`) tiež nič neoverilo. Pôvodný opis nálezu („na počítači sa meno posiela na server pri opustení poľa“) nebol presný: v Chromiu som zmeral 0 požiadaviek PATCH pri opustení poľa (`handleFullNameBlur` v `useProfileEditFormDesktop.ts` sa volá, ale na server nič nepošle; príčinu som ladením nepotvrdil, podľa čítania kódu porovnáva hodnoty z vykreslenia pred zmenou). Zápis nálezu 403 je opravený.

**Oprava.**

1. Nový `profile-edit/shared/fullNameCheck.ts` (34 riadkov) s funkciou `isFullNameTooShort`: meno aj priezvisko (posledné slovo) musia mať po orezaní aspoň 2 znaky ako na serveri (`NameValidator.validate_name`); pri firme sa kontroluje celý názov; dĺžka sa počíta v znakoch (kódových bodoch) ako Python `len`, nie v jednotkách UTF-16; prázdna hodnota nie je „krátka“.
2. `NameModal.tsx` (+7 riadkov): pred zápisom do konceptu ukáže toast `apiErrors.name_too_short` v jazyku rozhrania; okno ostane otvorené a nič sa nezapíše.
3. `FullNameField.tsx` (PC): pri opustení poľa alebo Enteri sa meno kratšie ako 2 znaky vráti na posledné prijaté meno a ukáže sa ten istý toast. Nezmenené meno sa neposudzuje, aby samotné prejdenie poľom nevyvolalo hlášku pri starom uloženom mene.
4. Vzhľad sa nemení (existujúci toast, R49 sa nedotýka).

**Overenie.**

- Nové súbory testov: `fullNameCheck.test.ts` (22), `NameModal.nameTooShort.test.tsx` (14) a `FullNameField.nameTooShort.test.tsx` (14); skutočný `LanguageProvider`, šesť jazykov, osobný aj firemný účet.
- Dva staršie testy (`ProfileEditModals.test.tsx` a `ProfileEditModals.apiErrors.test.tsx`) používali jedno písmeno ako platné meno; vstupy som zmenil na meno z dvoch písmen a pri teste prekladu chýb servera na iný skutočný kód servera (`name_invalid_characters`, nie `name_too_short`). Počet testov v súboroch sa nezmenil, nič sa nezmäkčilo: tvrdenia ostali rovnako prísne.
- Skúšobné zásahy do nového kódu (v kópii mimo repozitára): **9 zásahov, zachytených 9 z 9**.
- Prehliadač (Chromium, lokálny backend): pred zmenou okno Meno „A“ zavrelo bez hlášky (mobil) a pole ostalo s „A“ bez požiadavky (počítač); po zmene je hláška v oboch a PATCH neodíde, slovensky aj anglicky.

## Nález 400: okná Web a LinkedIn pri chybe uloženia (R101)

**Príčina.** `WebsiteModal.tsx` a `LinkedinModal.tsx` volajú server priamo a pri chybe len zapísali do konzoly: neplatná adresa alebo príliš dlhý text neukázali nič a okno ostalo otvorené bez odozvy (Chromium: PATCH 400 a žiadne oznámenie).

**Oprava.** V `catch` oboch okien toast s prvou chybou poľa (`website` a `additional_websites`, resp. `linkedin`) preloženou podľa kódu (`firstTranslatedFieldMessage`), inak `profile.saveFailed` („Nepodarilo sa uložiť.“), rovnako ako okno Kontaktný email. Okno ostáva otvorené. Ostatné okná (Instagram, Facebook, YouTube, Profesia, WhatsApp) sa nemenia: ukladajú len koncept alebo sa nevykresľujú (R101), chybu týchto polí ukáže záverečné uloženie profilu.

**Overenie.**

- Nový súbor testov `ProfileEditModals.websiteLinkedinErrors.test.tsx` (36 testov, skutočný `LanguageProvider`, okná zapojené cez `ProfileEditModals`). Pred opravou padlo 34 z 36 testov.
- Skúšobné zásahy do nového kódu: **13 zásahov, zachytených 13 z 13**.
- Prehliadač (Chromium, mobilné zobrazenie, slovensky aj anglicky): Web aj LinkedIn ukážu toast, okno ostane otvorené.

## Nález 404: všeobecné kódy DRF pri adresách a e-maile (audit)

**Príčina.** Server posiela pri neplatnej adrese sociálnej siete a kontaktnom e-maile všeobecný kód DRF `invalid` a pri adrese dlhšej ako 200 znakov `max_length`. Katalóg `apiErrors` pre ne nemá preklad, takže prekladač nenašiel nič a v angličtine ostal slovenský text zo servera. Chyba bola vo všetkých miestach, kde profil ukazuje chybu poľa: okno Kontaktný email, Web a LinkedIn (priamo) a záverečné uloženie profilu (Instagram, Facebook, YouTube, aj počítač).

**Oprava.** V `lib/apiFieldErrors.ts` nová funkcia `specificFieldCode`: všeobecný kód sa podľa poľa zmení na kód, ktorý preklad má: `invalid` na `url_invalid` pri `website`, `additional_websites`, `linkedin`, `facebook`, `instagram` a `youtube` a na `email_invalid` pri `contact_email`; `max_length` na `url_too_long` pri šiestich poliach s adresou. Iné polia a iné kódy ostávajú bez zmeny; slovenčina ostáva pri texte zo servera.

**Overenie.**

- Nové súbory testov: `apiFieldErrors.vseobecneKodyDrf.test.ts` (87: šesť jazykov, slovenčina bez prekladača, nemapované polia, viac chýb v poradí) a `ProfileEditModals.vseobecneKodyDrf.test.tsx` (22: skutočný `LanguageProvider`, okná LinkedIn, Kontaktný email a Web zapojené cez `ProfileEditModals`). Starý test e-mailu v `ProfileEditModals.apiErrors.test.tsx` pripínal opačné správanie („text zo servera ostane aj v anglickom rozhraní“); očakávanie som zmenil na preklad, lebo to je zámer nálezu, nie zmäkčenie.
- Skúšobné zásahy do nového kódu: **12 zásahov, zachytených 12 z 12**.
- Prehliadač (Chromium, mobil aj počítač, angličtina): Web 201 znakov, LinkedIn 201 znakov, Instagram „abc“ a 201 znakov, Facebook „abc“, YouTube „abc“ a Kontaktný email „abc“ ukážu kľúče `apiErrors.url_too_long`, `url_invalid` a `email_invalid` (pred opravou text zo servera); slovenčina ostáva textom zo servera.

## Audit K72 a K73

Audit som robil v Chromiu proti lokálnemu skutočnému backendu (mobilné zobrazenie 390 × 844 s dotykom a zobrazenie pre počítač 1280 × 900, slovensky aj anglicky). Výpisy kontroly boli len kľúče katalógu a stavové kódy. Prepínače viditeľnosti sa v prehliadači nevyskúšali (len čítanie kódu), skutočné zrušenie na obrazovke súhlasu Google sa nevykonalo.

| Akcia | Miesto v kóde | Čo používateľ uvidí | Ako overené |
| --- | --- | --- | --- |
| Meno „Jana <b>“, Kontakt „abc“ a „12345“ (mobil, okno a potom záverečné uloženie) | `NameModal.tsx` a `ContactModal.tsx` (koncept), `profile/profileSaveError.ts` | okno sa zavrie, chybu ukáže záverečné uloženie: `apiErrors.name_invalid_characters` a `phone_invalid` v jazyku rozhrania | prehliadač (mobilné zobrazenie, sk aj en) |
| Meno, telefón, Web („a b c“, `javascript:`, 201 znakov), IČO „123“, Kontaktný email „abc“ (počítač, záverečné uloženie) | `useProfileEditFormDesktop.ts`, `profileSaveError.ts` | PATCH pri opustení poľa 0×, záverečné PATCH 400 a toast s kľúčom `name_invalid_characters`, `phone_invalid`, `url_invalid`, `url_scheme_unsupported`, `url_too_long`, `ico_invalid_length`, `email_invalid` (en); v slovenčine text zo servera | prehliadač (počítač, sk aj en) |
| Web a LinkedIn 201 znakov (mobil, priamo na server) | `WebsiteModal.tsx`, `LinkedinModal.tsx` | pred K74 nič (400), po K74 `apiErrors.url_too_long`; okno ostane otvorené | prehliadač (mobilné zobrazenie) a test |
| Instagram, Facebook, YouTube „abc“ a Instagram 201 znakov (mobil) | `InstagramModal.tsx`, `FacebookModal.tsx`, `YouTubeModal.tsx` (koncept), záverečné uloženie | pred K74 text zo servera po slovensky aj v angličtine, po K74 `apiErrors.url_invalid` a `url_too_long` (nález 404) | prehliadač (mobilné zobrazenie) |
| Kontaktný email „abc“ (mobil, priamo na server) | `ContactEmailModal.tsx` | pred K74 text zo servera, po K74 `apiErrors.email_invalid` | prehliadač a test |
| IČO „123“ a „abcdefgh“ (mobil) | `IcoModal.tsx` (riadok 33: vlastná kontrola dĺžky `profile.icoInvalidLength`; riadok 69: vstup prijme len číslice) | „123“: okno nič nepošle na server (PATCH 0×) a ostane otvorené, hlášku okna som v prehliadači nezachytil, len podľa čítania kódu; „abcdefgh“: písmená sa do poľa nezapíšu, uloží sa prázdne IČO (PATCH 200) | prehliadač (PATCH, okno) a čítanie kódu (text hlášky) |
| Zmazanie účtu: zlé heslo, chyba servera (počítač aj mobil) a výpadok siete (len počítač) | `settings/DeleteAccountSection.tsx` (riadok 84) | zlé heslo (403): `deleteAccount.wrongPassword` v okne; 500 a výpadok siete: `deleteAccount.errorToast`; každé iné 403 sa ukáže ako „Nesprávne heslo“ (nález 406) | prehliadač (zlé heslo, 500, výpadok siete); 403 z iného dôvodu len čítanie kódu |
| Nahlásenie používateľa: popis nad 2 000 znakov, duplicita, úspech (počítač aj mobil) | `profile/ReportUserModal.tsx` | `apiErrors.review_report_description_too_long` a `user_report_duplicate` v okne (okno ostane otvorené, nahlásení v databáze 0, resp. 1), úspech: toast `reports.submitSuccess`, okno sa zavrie, menu ukáže „nahlásené“ | prehliadač (sk aj en) |
| Prihlásenie cez Google bez konfigurácie Google (počítač aj mobil) | `components/login/useGoogleLogin.ts`, `app/auth/callback/page.tsx` | okno sa otvorí na `/auth/callback?error=google_credentials_not_configured`, ukáže `apiErrors.google_credentials_not_configured`, po 3 s sa zavrie a rovnaká chyba je v hlavnom okne (po asi 1,7 s; pri prvom behu na počítači v slovenčine sa neukázala, opakovanie ju potvrdilo, prvý beh ovplyvnila prvá kompilácia stránky) | prehliadač |
| Priame adresy `/auth/callback?error=<kód>` (sk aj en) | `app/auth/callback/page.tsx` | `no_code`, `invalid_state`, `google_credentials_not_configured` a `token_exchange_failed`/`oauth_failed` ukážu svoj kľúč `apiErrors.*`, neznáma alebo chýbajúca hodnota `auth.oauthLoginFailed` | prehliadač |
| Prepínače „Skryť kontakt“ a „Skryť profesiu“ (mobil) pri chybe uloženia | `ProfileEditFields.tsx` (riadky 191 a 287) | nič: chyba sa len zapíše do konzoly a prepínač sa nepohne (nález 407); prepínače IČO a kontaktného emailu ukážu oznámenie | len čítanie kódu |
| Skutočné zrušenie na obrazovke súhlasu Google | `useGoogleLogin.ts`, `app/auth/callback/page.tsx` | neoverené (chýba účet Google); nálezy 395 a 399 sú overené testami a stránkou návratu | neoverené |
| Oznámenie (toast) na mobile pri chybe v celoobrazovkovom okne | `components/providers.tsx` (riadky 71 až 84) | oznámenie prekrýva hlavičku okna s tlačidlami ← a ✓ asi 4 sekundy (nález 405, rozhodnutie R104) | prehliadač (Chromium; nie skutočný iPhone) |

**Počítanie chýb podľa R102.** Majiteľ povolil opraviť najviac päť chýb; ak ich je viac, evidujú sa všetky a neopravujú sa bez schválenia. Počítal som **príčiny**: (1) všeobecný kód `invalid` pri adresách a e-maile, (2) všeobecný kód `max_length` pri adresách (oba opravené v nálezu 404 jednou funkciou), (3) toast prekrýva hlavičku okien (405), (4) zmazanie účtu ukáže každé 403 ako „Nesprávne heslo“ (406) a (5) prepínače kontaktu a profesie nič neukážu (407). To je päť; opravené sú dve (404), tri sú len evidované. Majiteľ 3. 12. 2026 schválil ponechanie opravy 404 a potvrdil počítanie podľa samostatných príčin. Rovnaká chyba na viacerých miestach sa počíta raz.

## Nové nálezy z auditu a rozhodnutie R104

- **405** (vzhľad): oznámenie na mobile prekrýva hlavičku celoobrazovkových okien. Podľa R49 sa vzhľad nemení bez rozhodnutia majiteľa: **R104** (možnosti A nechať, B oznámenie nezachytáva ťuknutia (`pointer-events: none`), C oznámenie pod hlavičkou okna; odporúčanie B). Kód sa nemení, kým majiteľ neodpovie.
- **406:** zmazanie účtu, každé 403 sa ukáže ako „Nesprávne heslo“ (jasné, malé, po K74).
- **407:** prepínače „Skryť kontakt“ a „Skryť profesiu“ pri chybe uloženia nič neukážu (jasné, malé, po K74).
- **Poznámky bez čísla** (`poznamky.md`, šesť): `handleFullNameBlur` pri opustení poľa nič neposiela (zavádzajúci kód), `WhatsAppModal` je mŕtvy kód, pôvodné chyby ESLint v `NameModal.tsx`, kódy `location_too_long` a `district_too_long` server nikdy nepošle, `description_required_response()` posiela kód v poli `code` a `photo_reports.py` vracia text bez diakritiky a bez kódu (patrí do zvyšnej oblasti nálezu 385).

## Technické rozhodnutia (R93, samostatnosť)

1. **Dĺžka mena sa počíta v znakoch (kódových bodoch), nie v jednotkách UTF-16**, ako Python `len` na serveri; inak by znak mimo základnej roviny (napríklad matematické „𝐀“) prešiel kontrolou, ktorú server odmietne.
2. **Osobný účet: kontroluje sa meno aj priezvisko** (posledné slovo) ako na serveri; firemný účet celý názov; prázdna hodnota nie je „krátka“ a jej spracovanie sa nemení.
3. **Okno Meno ostane po odmietnutí otvorené** a nič nezapíše, aby ho používateľ opravil na mieste (R100 žiada okamžité odmietnutie s hláškou na mobile aj na počítači).
4. **Na počítači sa nezmenené meno neposudzuje**, aby samotné prejdenie poľom nevyvolalo hlášku pri starom uloženom mene s jedným písmenom; pole sa vracia na posledné prijaté meno, nie na pôvodné z profilu.
5. **Web a LinkedIn:** ak server nepošle text pre pole, ukáže sa všeobecné `profile.saveFailed` ako pri iných oknách profilu (špecifický kľúč pre web v katalógu nie je).
6. **`specificFieldCode` mení kód len pri poliach s adresou a pri `contact_email`.** Iné polia a kódy ostávajú, slovenčina ostáva pri texte zo servera (K69 až K72).
7. **406 a 407 sa v K74 neopravujú** (K74 má ostať malá, R102); zapísané ako jasné nálezy po K74.
8. **História vetvy bola pred odoslaním prepísaná.** Prvý riadok pôvodného commitu s `POSTUP.md` mal 73 znakov (limit 72, `POSTUP.md` r. 63); vetva ešte nebola na GitHube, strom súborov po prepísaní je rovnaký ako pred ním (porovnané stromy).

## Čo ostáva otvorené

- **405 a R104:** čaká na majiteľa (vzhľad).
- **406 a 407:** len evidované; návrh opraviť ich v K75 spolu so zvyšnou oblasťou nálezu 385 (rozhodne majiteľ).
- **Skutočné zrušenie prihlásenia cez Google:** neoverené (chýba vhodný účet); nálezy 395 a 399 sú overené testami a stránkou návratu.
- **Skutočný iPhone:** mobilné zobrazenie v Chromiu nenahrádza test na iPhone; krok 23 manuálu to overí.
- **Návrh doplniť do `POSTUP.md`:** pred každým commitom, ktorý mení správanie, spustiť celý Jest (nie len priečinok zmeny; viď nižšie). Bez súhlasu majiteľa sa `POSTUP.md` nemení.
- **Zvyšná 5. oblasť nálezu 385:** K75.
- **Len poznámky (bez čísla, `poznamky.md`):** šesť, pozri vyššie. Panel „Query Devtools“ (plávajúce tlačidlo v dolnom rohu) je len vo vývojovom režime Next, nie chyba aplikácie.
- **Varovanie Jestu „A worker process has failed to exit gracefully“** sa objavuje pri celom behu; pri kontrole nových súborov testov s `--detectOpenHandles` som v nich otvorené handly nenašiel, takže pochádza zo starších súborov.

## Overenie (celok)

- `tsc` prešiel; kontroly prekladov (`check:translation-quality`, `check:missing-translations`, `check:used-translation-keys`) prešli; celý Jest: **811 sád a 13 603 testov prešlo** (z toho 195 nových testov v 6 nových súboroch).
- ESLint na 14 zmenených súboroch: 3 chyby a 10 varovaní, **rovnaké ako pri verzii z `main` `83b1489d`** (`ProfileEditModals.test.tsx` 2 chyby, `NameModal.tsx` 1 chyba a 5 varovaní, `LinkedinModal.tsx` 2 a `WebsiteModal.tsx` 3 varovania; porovnané spustením ESLintu nad verziou z `main`); nový nález nie je. Nové súbory majú 0 problémov.
- Skúšobné zásahy do nového kódu spolu: **34 z 34 zachytených** (403: 9, 400: 13, 404: 12).
- Kópia, v ktorej bežali kontroly, sa zhoduje s `frontend/src` a `frontend/messages` vo vetve (porovnané súbor po súbore).
- Pri pôvodnej oprave sa backend nemenil. Po doplnení serverovej kontroly názvu firmy prešlo 87 cielených backendových testov na SQLite.

## Priznanie: čo som pokazil a ako som to opravil

- Commit `4f96015d` (nález 403) som pred odovzdaním overil len spustením testov v jednom priečinku (`profile-edit`), nie celého Jestu, a **rozbil som dva staršie súbory testov** (`ProfileEditModals.test.tsx` a `ProfileEditModals.apiErrors.test.tsx` používali jedno písmeno ako platné meno; zlyhali 2 sady a 33 testov). Opravil to `766aaca0` a celý Jest potom prešiel. Presne takej chybe má kontrola po sebe predchádzať; návrh pravidla do `POSTUP.md` je vyššie.
- Pôvodný opis nálezu 403 pre počítač bol nepresný (pozri nález 403); je opravený.
- Pri kontrole v Chromiu som v prvých krokoch (pred auditom) vypisoval texty oznámení lokálneho testovacieho účtu. Pravidlo z `AGENTS.md` (nič z odpovedí servera ani z textov stránky) som od auditu dodržal: výpisy sú len kľúče katalógu a stavové kódy.

## Dopad na E2E

Žiadny. V `frontend/e2e` som hľadal `name_too_short`, `Meno musí`, `at least 2 characters`, `NameModal`, `FullNameField`, `LinkedinModal`, `WebsiteModal`, `url_invalid`, `url_too_long`, `email_invalid`, `Zadajte platnú`, `Vložte správnu`, `nemá viac ako`, `contact_email`, `linkedin`, `first_name` a `Chyba pri ukladaní`: 17 výrazov, ani jeden výskyt. Špecifikácie netreba meniť.

## Ručne po nasadení (majiteľ; podrobne krok 23 manuálu `sablony/dymovy_test.md`)

1. Meno s jedným písmenom na iPhone: v okne Meno zadaj „A“ a ťukni na ✓: toast „The name must be at least 2 characters long“ (slovensky „Meno musí mať aspoň 2 znaky“), okno ostane otvorené a meno sa nezapíše. Na počítači to isté po kliknutí mimo poľa.
2. Neplatná adresa v okne LinkedIn, Web a e-mail v okne Kontaktný email (angličtina): toast s anglickým textom, okno ostane otvorené; v slovenčine text zo servera ako doteraz.
3. Príliš dlhá adresa v okne Web (nad 200 znakov): toast „The address is too long (max. 200 characters)“.
4. Platná adresa a bežné meno z dvoch písmen sa uložia bez chyby; na konci vráť pôvodné hodnoty a slovenčinu.
