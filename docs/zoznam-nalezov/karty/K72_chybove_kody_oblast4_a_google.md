# K72: nález 385, 4. oblasť (profil, zmazanie účtu, nahlásenie používateľa) a nález 395 (Google prihlásenie)

**Stav: hotové vo vetve K72 (commity kódu `e19801f8`, `0a2287b7`, `562fc1f9`, `71e36a31`, `be5b446e`, `7eeb3c2f` a `39fca86b`; zápis do zoznamu, karta a krok 21 manuálu sú v ďalších commitoch vetvy); čaká na otvorenie PR, zlúčenie a ručný test (krok 21 manuálu `sablony/dymovy_test.md`).** Karta vznikla 3. 12. 2026 vo vetve K72 z `main` `ff0da502`. Dávku tvorí voľná položka fronty s označením K32 (nálezy 385 a 395). Majiteľ návrh schválil 2. 12. 2026 správou „Súhlasím s návrhom K72. 1. Nález 395 – možnosť B. Oprav aj backendovú časť Google prihlásenia, pokiaľ mapovanie neodhalí väčšie riziko. Ak áno, najprv sa ma opýtaj. 2. Slovenské hlášky – možnosť A. Uprav ich na zrozumiteľné znenie bez interných a technických názvov. Nové znenia uveď v záverečnej správe.“ (rozhodnutia R97 a R98). Mapovanie neodhalilo väčšie riziko (cieľ presmerovania overuje rovnaká funkcia ako pri štarte), takže sa otázka nekládla.

## Rozsah oblasti

- Backend, profil: validátory mena, telefónu a bio v `swaply/validators.py` (`NameValidator`, `PhoneValidator`, `BioValidator`), validácie profilu v `accounts/profile_validation_mixin.py` (typ účtu, názov firmy, dĺžka celého mena, počet webov, lokalita, okres, profesia, IČO) a obálka `invalid_data` pri uložení profilu (`accounts/views/profile.py`). Mixin sa kvôli limitu 500 riadkov presunul z `profile_serializer_mixins.py` (519 riadkov) do nového súboru `profile_validation_mixin.py`; presun je mechanický a pôvodný modul ho naďalej exportuje.
- Backend, zmazanie účtu (`accounts/views/account_deletion.py`) a nahlásenie používateľa (`accounts/views/user_reports.py`): každá chyba má `error_code`.
- Backend, Google prihlásenie (`accounts/views/google_oauth_simple.py`, `google_oauth_helpers.py`): tri chyby štartu a zrušené prihlásenie (`no_code`) idú ako presmerovanie okna na `<callback>?error=<kód>`.
- **28 vlastných kódov chýb profilu, zmazania účtu a nahlásenia a 8 kódov chýb Google prihlásenia: 36 kľúčov `apiErrors.<kód>` v šiestich jazykoch** (216 textov). Tri kódy (`invalid_data`, `url_scheme_required`, `url_too_long`) sa zdieľajú s 2. oblasťou.
- Frontend: nový `lib/apiFieldErrors.ts::firstTranslatedFieldMessage` a `fieldErrorParams` (chyba poľa v jazyku rozhrania, dosadenie `{max_mb}` a `{allowed}`), šesť okien profilu (`NameModal`, `BioModal`, `ContactModal`, `LocationModal`, `IcoModal`, `ContactEmailModal`) a prepínače viditeľnosti v `ProfileEditFields.tsx`; nový `lib/googleOAuthErrors.ts` a stránka `/auth/callback`.
- **Mimo oblasti:** drafty profilu (`profile_drafts`: používateľ ich neuvidí, v kontrole kódov výslovne vynechané); chyby avatara a súhrnné hlásenie uloženia profilu v `ProfileModule.tsx` (563 riadkov, nemení sa bez výnimky; otázka R99); okná Web, Instagram, LinkedIn, Facebook, YouTube, Profesia a WhatsApp (pri chybe nič neukážu, nález 400); Nástenka a fotky v nej, správy a obrázky, upozornenia, kontakt, položky portfólia, `photo_reports.py` (text „reason“ bez diakritiky), 2FA po R12, texty 429 a predvolené hlášky DRF (`max_length`, `invalid`, `invalid_choice`, `invalid_image`).

## Podoba odpovede (rovnaká ako v 1. až 3. oblasti, R96)

Text `error` ostáva po slovensky, popri ňom ide kód `error_code`. Pri chybách polí formulára ide popri `validation_errors` a `details` aj `error_codes` (`{pole: [kódy]}`). Nové v `accounts/api_errors.py`:

- `error_field_params` (`{pole: [parametre alebo null, …]}`, zarovnané s `error_codes`; v odpovedi len vtedy, keď aspoň jedna chyba má parametre). Používa ho fotka avatara pri uložení profilu: `{"avatar": [{"max_mb": 5}]}` pre `image_too_large` a `{"avatar": [{"allowed": ".jpg, .png"}]}` pre `image_type_not_allowed`. DRF pri chybe poľa vlastné parametre zahodí, preto ich `field_error_params_of` dopočíta z rovnakých nastavení, aké číta validátor obrázka (`portfolio.upload_constraints`).
- `validation_envelope_response(text, kód, chyby, status)` zloží celú obálku (`error`, `error_code`, `details`, `validation_errors`, `error_codes` a prípadne `error_field_params`) na jednom mieste; profil ju používa pri každej neplatnej požiadavke (`invalid_data`).

## Technické rozhodnutia (R93, samostatnosť)

1. **Nový kľúč `error_field_params`, nie `error_params`.** `error_params` je jeden slovník pre celú odpoveď (K71); chyba poľa môže byť viac a každá má vlastné hodnoty, preto sú parametre po poliach a po miestach v zozname kódov.
2. **Texty mena sú všeobecné.** Server skladá tie isté texty aj pre priezvisko („Meno musí mať aspoň 2 znaky“), takže preklady hovoria „The name“, nie „The first name“.
3. **Kódy aj pre texty, ktoré frontend neukáže.** Zmazanie účtu používa vlastné preložené texty (`deleteAccount.*`, `deleteConfirm.*`) a okno nahlásenia používateľa číta kód už od K69 (`translateReportError`); kódy ostávajú, aby kontrola kódov nemala výnimky (rovnaký postup ako v K71, bod 6).
4. **Texty, ktoré sa menia (R98).** „Typ účtu môže byť iba 'individual' alebo 'company'.“ je „Typ účtu môže byť iba osobný alebo firemný.“ a „Pole reason je povinné a nesmie byť prázdne.“ je „Dôvod je povinný a nesmie byť prázdny.“. Žiadny existujúci test slovenské znenie nepripínal.
5. **Staršie polia ostávajú.** `response.data["code"] = "password_not_set"` (zmazanie účtu bez hesla) a `description_required` (nahlásenie) sú vedľa nového `error_code`, lebo ich čítajú staršie testy a miesta vo frontende.
6. **Google štart: JSON chyba sa mení na presmerovanie.** Okno prihlásenia je popup, JSON s chybou by v ňom bol surový text. Tri chyby štartu (nenastavené Client ID, zlyhanie podpísanej cookie so stavom, neočakávaná výnimka) idú na `<callback>?error=<kód>`; cieľ overuje nová `_login_error_callback` rovnakou funkciou ako štart (rovnaká schéma a hostiteľ ako `FRONTEND_CALLBACK_URL`), takže cudzia adresa z parametra `callback` sa nepoužije.
7. **Zrušené prihlásenie (`no_code`) viedlo na pevnú adresu `localhost`** (`google_oauth_simple.py:184` pred touto dávkou). Teraz ide na callback zo štartu (zo `state` v cache, inak predvolený) a cookie so stavom sa zmaže. Je to nález 399, opravený v tej istej vetve.
8. **Frontend neukáže hodnotu z adresy.** `googleOAuthErrorMessage` vyberie z ôsmich kódov zo zoznamu text `apiErrors.<kód>` v jazyku rozhrania; neznáma alebo chýbajúca hodnota (napríklad ručne upravený odkaz) ukáže všeobecný `auth.oauthLoginFailed`, takže cez odkaz sa do okna nedostane cudzí text. Zoznam kódov vo frontende a v backende drží test (bod Overenie).
9. **Texty nových kľúčov Google bez interných názvov a bez slova „OAuth“.** Všeobecný text `auth.oauthLoginFailed` („OAuth prihlásenie zlyhalo“) ostáva; ukáže sa len pri neznámej hodnote. Ak ho majiteľ chce zmeniť, stačí použiť text zo `apiErrors.oauth_failed`.
10. **Pripnuté počty kľúčov v dvoch starších testoch.** `apiErrorsCatalogs.auth.test.ts` a `apiErrorsCatalogs.photos.test.ts` pripínajú presný počet kľúčov `apiErrors` (114). Pravidlo sa nezmäkčilo: počet sa zmenil na 150 (114 + 28 + 8).

## Čo sa našlo (nálezy 399 a 400, ďalšie pozorovania)

- **399 (opravený v tejto vetve):** zrušené prihlásenie cez Google posielalo okno na pevnú adresu `http://localhost:3000/auth/callback/` (bod 7); mimo vývojárskeho počítača by okno skončilo na nedostupnej adrese `localhost` používateľovho zariadenia, stránka `/auth/callback` by sa nezobrazila a otvárajúce okno by od nej nedostalo správu `OAUTH_ERROR` (používateľ by okno zavrel sám). Odvodené z kódu, v prehliadači s účtom Google neskúšané.
- **400 (zapísaný, kód sa nemení):** okná Web, Instagram, LinkedIn, Facebook, YouTube, Profesia a WhatsApp pri chybe uloženia len zapíšu do konzoly (`console.error`), okno ostane otvorené a používateľ nevidí nič; pri YouTube a WhatsApp sa navyše hodnota v poli vráti na pôvodnú. Riadky `catch` v `frontend/src/components/dashboard/modules/profile-edit/modals/`: `WebsiteModal.tsx:51`, `InstagramModal.tsx:34`, `LinkedinModal.tsx:34`, `FacebookModal.tsx:34`, `YouTubeModal.tsx:37`, `ProfessionModal.tsx:41` a `WhatsAppModal.tsx:29`. Šesť okien profilu (Meno, Bio, Kontakt, Lokalita, IČO a Kontaktný email) chybu ukáže toastom. Oprava nemení vzhľad (rovnaký toast, R49 sa nedotýka), no je to ďalšia dávka; vo fronte je hneď za nálezom 385.
- **R99 (otázka majiteľovi):** `ProfileModule.tsx` (563 riadkov) číta chyby avatara a súhrnné hlásenie uloženia profilu priamo z odpovede (riadky 323 až 326, 402 až 412 a 462 až 469), takže v iných jazykoch ako slovenčina ostanú slovenské; oprava vyžaduje výnimku z pravidla 500 riadkov.
- **Len poznámky (bez čísla):** `ProfileEditForm.tsx` je mŕtvy kód (importujú ho len testy); `ProfileEditFormMobile.handlePhotoUpload` má vetvu bez `onPhotoUpload`, ktorá pri chybe len zapíše do konzoly (aplikácia ju nepoužíva, `ProfileModule` posiela `onPhotoUpload`); `SecurityValidator.validate_input_safety` (`swaply/validators.py:250`) nikto nevolá a má text s gramatickou chybou („v vstupných údajoch“); v `google_oauth_simple.py` ostali dva nepoužité importy (`os`, `signing`), ktoré tu boli už pred touto dávkou; všeobecný text `auth.oauthLoginFailed` obsahuje názov OAuth a ukáže sa už len pri neznámej hodnote (bod 9).

## Overenie

- Backend: tri nové súbory testov `test_api_error_codes_profile.py` (20 testov), `test_api_error_codes_account_reports.py` (14) a `test_google_oauth_error_redirects.py` (15), rozšírená kontrola kódov proti katalógom (`test_api_error_codes_catalogs.py`: zoznam súborov 4. oblasti, čítanie `?error=<kód>` z `google_oauth_simple.py` a zhoda so zoznamom vo frontende). Celý backend: 2 942 testov prešlo, 24 preskočených (pred dávkou 2 890 prešlo a 24 preskočených).
- Frontend: nové súbory testov `apiFieldErrors.profile.test.ts`, `ProfileEditModals.apiErrors.test.tsx`, `ProfileEditFields.apiErrors.test.tsx`, `apiErrorsCatalogs.profile.test.ts`, `googleOAuthErrors.test.ts` a `page.googleErrors.test.tsx` (popisy po slovensky); upravené dva existujúce testy katalógov (bod 10) a dve očakávania v `page.test.tsx` (pri neznámej hodnote sa ukáže všeobecný text). Celý Jest: 800 sád a 13 221 testov prešlo (pred dávkou 794 sád a 12 988 testov; šesť nových súborov má spolu 197 testov); `tsc` prešiel, ESLint bez nového nálezu oproti `main`, kontroly prekladov prešli.
- Skúšobné zásahy do kódu (zámerné pokazenie kódu, ktoré musí spadnúť aspoň na jednom teste; robené v kópiách mimo repozitára): **backend 60 zásahov** (26 v pomocníkoch, obálke profilu, schválených textoch a Google štarte a callbacku a 34 v jednotlivých kódoch a skeneri katalógov); 59 sa zachytilo hneď a jeden (zlyhanie cookie so stavom pri výpadku cache ide na predvolený callback) až po doplnení testu `test_chyba_cookie_pri_vypadku_cache_ide_na_predvolenu_adresu`. **Frontend 39 zásahov** (pomocníci chýb polí 10, šesť okien a dva prepínače 15, zoznam a preklad Google kódov 10, stránka callbacku 4). V prvom behu skript hlásil „nezachytené“ pri 11 zo 37 zásahov: šesť bolo skutočných medzier v testoch (parametre z iného poľa, poradie polí v oknách s dvoma poľami, prepínače IČO a kontaktného emailu), doplnil som testy a po doplnení sa zachytili; päť (G1, G6, G8, C2 a C4) skript označil ako nezachytené s nulou spadnutých testov, hoci pri ručnom spustení aj pri opakovaní v čistej kópii všetky padali; príčinu som nezistil (podozrenie: zaťaženie stroja pri súbežných behoch), nič som nezmäkčoval a celý beh som zopakoval v čistej kópii bez súbežnej záťaže: **zachytených 39 z 39**.
- Dopad na jednu vec, ktorú test sám nedokáže: v prehliadači som Google prihlásenie neskúšal (potrebuje skutočný účet a nastavené Client ID); presmerovanie, preklad a ochranu pred cudzou adresou overujú testy, ručný test je v kroku 21.

## Zoznam textov a kódov (profil, zmazanie účtu, nahlásenie)

| Kód | Slovenský text (nemení sa, ak nie je uvedené v bode 4) | Kde (súbor:riadok) |
| --- | --- | --- |
| `name_required` | Meno je povinné | `swaply/validators.py:92` |
| `name_too_short` | Meno musí mať aspoň 2 znaky | `swaply/validators.py:95` |
| `name_too_long` | Meno môže mať maximálne 50 znakov | `swaply/validators.py:99` |
| `name_invalid_characters` | Meno môže obsahovať len písmená, čísla, medzery a pomlčky | `swaply/validators.py:108` |
| `phone_invalid` | Zadajte platné telefónne číslo | `swaply/validators.py:130` |
| `phone_invalid_length` | Telefónne číslo má neplatnú dĺžku | `swaply/validators.py:136` |
| `bio_too_long` | Bio môže mať maximálne 150 znakov | `swaply/validators.py:221` |
| `profile_user_type_invalid` | Typ účtu môže byť iba osobný alebo firemný. (nový text) | `accounts/profile_validation_mixin.py:53` |
| `company_name_required` | Názov firmy je povinný. | `accounts/profile_validation_mixin.py:122` |
| `full_name_too_long` | Celé meno (meno a priezvisko) môže mať maximálne 35 znakov vrátane medzier. | `accounts/profile_validation_mixin.py:146` |
| `websites_limit_reached` | Maximálny počet webových odkazov je 5 (hlavný web + dodatočné). | `accounts/profile_validation_mixin.py:164` |
| `location_too_long` | Lokácia môže mať maximálne 25 znakov | `accounts/profile_validation_mixin.py:254` |
| `district_too_long` | Okres môže mať maximálne 100 znakov | `accounts/profile_validation_mixin.py:267` |
| `job_title_too_long` | Profesia môže mať maximálne 25 znakov | `accounts/profile_validation_mixin.py:278` |
| `ico_not_numeric` | IČO môže obsahovať iba číslice | `accounts/profile_validation_mixin.py:291` |
| `ico_invalid_length` | IČO musí mať 8 až 14 číslic | `accounts/profile_validation_mixin.py:295` |
| `account_password_not_set` | Účet nemá heslo. Použite potvrdenie cez email. | `accounts/views/account_deletion.py:51` |
| `account_password_wrong` | Nesprávne heslo. | `accounts/views/account_deletion.py:61` |
| `account_deletion_token_missing` | Chýba token. | `accounts/views/account_deletion.py:106` |
| `account_deletion_link_invalid` | Neplatný alebo expirovaný odkaz. | `accounts/views/account_deletion.py:123` |
| `account_deletion_link_used` | Odkaz expiroval alebo už bol použitý. | `accounts/views/account_deletion.py:130` |
| `account_deletion_failed` | Zmazanie účtu zlyhalo. Skúste to znova neskôr. | `accounts/views/account_deletion.py:144` |
| `user_report_user_not_found` | Používateľ nebol nájdený | `accounts/views/user_reports.py:39` |
| `user_report_self` | Nemôžeš nahlásiť sám seba. | `accounts/views/user_reports.py:47` |
| `user_report_duplicate` | Tohoto používateľa si už nahlásil. | `accounts/views/user_reports.py:57` |
| `user_report_reason_required` | Dôvod je povinný a nesmie byť prázdny. (nový text) | `accounts/views/user_reports.py:66` |
| `user_report_reason_too_long` | Dôvod môže mať maximálne 100 znakov. | `accounts/views/user_reports.py:73` |
| `user_report_description_too_long` | Popis môže mať maximálne 2000 znakov. | `accounts/views/user_reports.py:84` |

Kódy Google prihlásenia (`?error=<kód>`, texty sú v `apiErrors.<kód>`): `no_code`, `invalid_state`, `google_credentials_not_configured`, `token_exchange_failed`, `no_access_token`, `user_info_failed`, `no_email` a `oauth_failed`. Nové slovenské znenia:

| Kód | Slovenský text |
| --- | --- |
| `no_code` | Prihlásenie cez Google bolo zrušené alebo sa nedokončilo. Skúste to prosím znova. |
| `invalid_state` | Prihlásenie cez Google vypršalo alebo sa ho nepodarilo overiť. Skúste to prosím znova. |
| `google_credentials_not_configured` | Prihlásenie cez Google momentálne nie je dostupné. Skúste to prosím neskôr. |
| `token_exchange_failed`, `no_access_token`, `oauth_failed` | Google prihlásenie sa nepodarilo dokončiť. Skúste to prosím znova. |
| `user_info_failed` | Z vášho Google účtu sa nepodarilo načítať údaje. Skúste to prosím znova. |
| `no_email` | Z vášho Google účtu sa nepodarilo získať emailovú adresu, preto sa prihlásenie nedá dokončiť. Skúste iný účet Google. |

## Dopad na E2E

Žiadny. V `frontend/e2e` som hľadal slovenské texty všetkých 28 kódov, dva zmenené texty („individual“ a „Pole reason“), `error_field_params`, `error_codes`, `auth.oauthLoginFailed` a „OAuth prihlásenie zlyhalo“: bez výskytu. `e2e/helpers/googleLoginAudit.ts` Google štart aj callback mockuje (kontextovými routami) a `OAUTH_ERROR` posiela vlastný, takže zmeny štartu a stránky callbacku ho nezasiahnu; špecifikácie Google prihlásenia (`google-login-completion.spec.ts`) netreba meniť.

## Ručne po nasadení (majiteľ; podrobne krok 21 manuálu `sablony/dymovy_test.md`)

1. Profil v angličtine: v okne Meno zadaj jedno písmeno (napríklad „A“) a ulož; toast ukáže „The name must be at least 2 characters long“, nie slovenskú vetu. V slovenčine ukáže pôvodný text „Meno musí mať aspoň 2 znaky“.
2. Telefón v angličtine: v okne Kontakt zadaj „12345“ a ulož; toast ukáže „Enter a valid phone number“, nie slovenskú vetu.
3. Stránka návratu z Google bez Google: do adresy aplikácie dopíš `/auth/callback?error=no_code` (potom aj `?error=invalid_state` a `?error=nieco_ine`): stránka ukáže preložený text v jazyku rozhrania, pri neznámej hodnote všeobecný „OAuth prihlásenie zlyhalo“ (angličtina „OAuth login failed“) a nikdy samotnú hodnotu z adresy.
4. Skutočné zrušenie Google prihlásenia (nepovinné; potrebuješ účet, pri ktorom Google ukáže obrazovku súhlasu): v okne Google ťukni na „Zrušiť“. Okno sa vráti do aplikácie a ukáže „Prihlásenie cez Google bolo zrušené alebo sa nedokončilo. Skúste to prosím znova.“ (v angličtine anglicky), nie stránku „localhost nie je dostupný“. Zatvorenie okna krížikom to nevyvolá: Google vtedy server nevolá.
