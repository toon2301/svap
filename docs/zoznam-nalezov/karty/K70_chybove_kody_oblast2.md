# K70: nález 385, 2. oblasť (prihlásenie, registrácia, overenie emailu a obnova hesla), nález 390 a nálezy 392 až 394

**Stav: hotové vo vetve K70 (commity `336a23aa` backend, `f61e39f1` preklady a kontrola kódov, `a97d6833` frontend a `65dd4424` nález 390); čaká na ručný test (krok 19 manuálu `sablony/dymovy_test.md`).** Karta vznikla 1. 12. 2026 vo vetve K70 z `main` `e30f2f2a`. Dávku tvoria voľné položky fronty s označením K32 (385 a 390); majiteľ návrh dávky schválil 1. 12. 2026 správou „Áno súhlasím, pusť sa do práce“.

## Rozsah oblasti

- Backend: `accounts/auth_serializers.py`, `accounts/views/auth_registration_views.py`, `accounts/views/auth.py`, `accounts/views/password_reset.py`, `accounts/views/email_check.py` a validátory emailu, CAPTCHA a webovej adresy v `swaply/validators.py` (`EmailValidator`, `CAPTCHAValidator`, `URLValidator.normalize_url`).
- **41 vlastných kódov a 4 kódy validátorov hesla z Djanga (`AUTH_PASSWORD_VALIDATORS`): 45 kľúčov `apiErrors.<kód>` v šiestich jazykoch** (270 textov). Texty, ktoré sa opakujú, majú jeden kód (napríklad „Neplatné údaje“ je na troch miestach).
- Frontend: päť obrazoviek, ktoré čítali text zo servera priamo bez spoločného prekladu: prihlásenie (`LoginForm.tsx`), registrácia (`useRegisterForm.ts`), zabudnuté heslo (`forgot-password/page.tsx`), overenie emailu (`verify-email/page.tsx`) a obnova hesla (`ResetPasswordClient.tsx`). Google prihlásenie sa nemenilo: chyby idú presmerovaním s kódom v adrese (`/auth/callback?error=…`) a tri JSON hlášky `google_oauth_simple.py` vidí len vývojár.
- **Mimo oblasti (zámerne bez kódu, test to hlási a zdôvodňuje):** štyri hlášky dvojfázového overenia (`verify_login_totp`, `UserLoginSerializer`: čaká na rozhodnutie majiteľa R12, nález 235), štyri hlášky `ping_view` (text používateľ nevidí), validátory profilu, fotiek a vstupov v `swaply/validators.py` (`NameValidator`, `PhoneValidator`, `URLValidator.validate_url`, `BioValidator`, `SecurityValidator`, `validate_image_file`: patria do ďalších oblastí nálezu 385) a `PasswordValidator` (nevolá ho nikto, heslá kontroluje Django). Obmedzenie počtu požiadaviek (429) ostáva samostatnou spoločnou vecou: odpoveď už nesie kód `RATE_LIMITED` a texty sa líšia podľa dekorátora, preto obrazovky prihlásenia pri 429 ukážu existujúci text rozhrania `auth.tooManyRequests`.

## Podoba odpovede (rovnaká ako v 1. oblasti, R96)

Text `error` ostáva po slovensky, popri ňom pribudne kód. Pridané pomocníky v `accounts/api_errors.py`: `json_error_response` (pohľady s `JsonResponse`, reset hesla), `validation_envelope_response` (obálka pri neplatných údajoch: `error`, `details` a `validation_errors` ako doteraz plus `error_code` a `error_codes`) a `**extra` v `error_response` (polia, ktoré klient už čítal: `verified`, `valid`, `available`). Dôvody zamietnutého nového hesla pri obnove hesla (`details`) majú kódy Djanga v `error_codes.password` v poradí textov.

## Technické rozhodnutia (R93, samostatnosť)

1. **Validátory podľa použitia:** `swaply/validators.py` slúži viacerým oblastiam, preto sa kódy pridali len funkciám, ktoré používa prihlásenie a registrácia; zvyšok dostane kódy v oblastiach, ktoré ich používajú. Test kódov to hlási výnimkami po funkciách aj s dôvodom.
2. **Neoverený účet sa pozná podľa kódu.** `LoginForm` ho poznal podľa slovenskej vety („nie je overený“), ktorá by po preklade textu prestala fungovať; porovnanie vety ostáva ako záloha pre starší server.
3. **Dva slovenské texty sa menia (najmenší možný zásah):** (a) pri obsadenom emaile predvolený validátor DRF zachytil duplicitu skôr („Používateľ s týmto E-mail už existuje.“, kód `unique`) a vlastný text v kóde („Používateľ s týmto emailom už existuje.“) sa nikdy neukázal; teraz sa ukáže on; (b) nesprávny tvar tokenu overenia dával anglickú hlášku DRF „Must be a valid UUID.“, teraz „Neplatný token.“ ako pri neznámom tokene. Kvôli (b) sa musela upraviť jedna aserácia v `test_email_verification.py`.
4. **Kódy hesla z Djanga:** `password_too_common`, `password_too_short`, `password_entirely_numeric`, `password_too_similar` neposiela náš kód, ale Django; katalóg ich má a test overuje, že ich Django naozaj vyrába a že slovenský text sedí s jeho znením.
5. **Texty s názvom poľa** (webová adresa: „Webová stránka musí začínať s http:// alebo https://“, na profile aj „Web 2“ či „LinkedIn“) majú jeden kód bez názvu a preklad je všeobecný („Adresa musí …“); chyba sa zobrazuje pri poli, takže názov netreba.
6. **CAPTCHA:** dve hlášky (`captcha_failed`, `captcha_score_low`) sú dnes nedosiahnuteľné, lebo ich zachytí všeobecný `except Exception` v `validate_captcha` a prepíše na „Neplatná CAPTCHA“. Správanie sa nemení; kódy a preklady ostávajú pripravené pre prípad opravy.
7. **Pri obmedzení počtu pokusov (429)** ukážu obrazovky text rozhrania `auth.tooManyRequests` namiesto slovenskej vety servera (bez nových kľúčov).

## Čo sa pri mapovaní našlo a opravilo v tej istej vetve (nálezy 392 až 394)

Bez opráv by preložená hláška nemala kde zaznieť, preto idú v tejto dávke; každá má vlastný záznam v zozname, test a jednu vetu v správe majiteľovi:

- **392:** registrácia nezobrazila chyby bez poľa (CAPTCHA, nezhoda hesiel, chýbajúci názov firmy) ani chyby poľa bez vstupu (web). Teraz sa ukážu vo všeobecnej chybe nad formulárom.
- **393:** obnova hesla čítala `data.errors`, ktoré server neposiela; zamietnuté heslo (napríklad „Password123“) ani vypršaný odkaz neukázali dôvod. Teraz stránka ukáže celkovú hlášku a dôvody pri poli hesla.
- **394:** zlyhanie opätovného odoslania verifikácie pri výpadku ukázalo text o úspechu; teraz ukáže existujúcu hlášku `profile.verifyEmailError`.
- **391** (zapísaný na štarte, kód sa nemení): opätovné odoslanie verifikácie prezrádza, či je email zaregistrovaný a overený; čaká vo fronte na rozhodnutie majiteľa (R93).

## Nález 390

`OwnerResponseModal.tsx` ukazoval pri chybe servera `err.message`, teda technickú hlášku knižnice. Teraz používa `getApiErrorMessage` s hláškou rozhrania ako zálohou, takže ukáže text zo servera preložený podľa kódu `review_reply_*` z 1. oblasti.

## Overenie

- Backend: nový súbor `test_api_error_codes_auth.py` (52 testov), rozšírená kontrola kódov proti katalógom (`test_api_error_codes_catalogs.py`: počty po oblastiach 47 a 41, externé kódy, výnimky s dôvodom). Upravená jedna aserácia (`test_email_verification.py`, bod 3b).
- Frontend: nové testy v nových súboroch (popisy po slovensky) pre pomocníkov, päť obrazoviek, okno odpovede vlastníka a katalógy; na pôvodnom kóde z `main` padá 21 z 34 testov obrazoviek a 3 zo 4 testov okna odpovede (ostatné strážia správanie, ktoré sa nemení).
- Skúšobné zásahy do kódu (mutácie) a celé kontroly sú v popise vetvy (správa majiteľovi).

## Zoznam textov a kódov

| Kód | Slovenský text (nemení sa, ak nie je uvedené v bode 3) | Kde (súbor:riadok, stav) |
| --- | --- | --- |
| `register_passwords_mismatch` | Heslá sa nezhodujú. | auth_serializers.py:79 |
| `register_company_name_required` | Názov firmy je povinný. | auth_serializers.py:93 |
| `register_email_taken` | Používateľ s týmto emailom už existuje. | auth_serializers.py:116 |
| `register_username_required` | Používateľské meno je povinné. | auth_serializers.py:131 |
| `register_username_too_long` | Používateľské meno môže mať maximálne 35 znakov vrátane medzier. | auth_serializers.py:137 |
| `register_username_taken` | Používateľské meno je už obsadené. | auth_serializers.py:144 |
| `login_invalid_credentials` | Neplatné prihlasovacie údaje. | auth_serializers.py:237 |
| `login_failed` | Neplatné prihlasovacie údaje | auth.py:188 400 |
| `login_account_disabled` | Účet je deaktivovaný. | auth_serializers.py:241 |
| `login_account_not_verified` | Účet nie je overený. Skontrolujte si email a kliknite na verifikačný odkaz. | auth_serializers.py:256 |
| `login_credentials_required` | Musí byť zadaný email a heslo. | auth_serializers.py:269 |
| `login_account_locked` | Účet je dočasne zablokovaný kvôli viacerým neúspešným pokusom. Skúste to neskôr. | auth.py:182 423 |
| `logout_failed` | Chyba pri odhlasovaní | auth.py:227 400 |
| `verify_token_used` | Token už bol použitý. | auth_serializers.py:304 |
| `verify_token_expired` | Token expiroval. | auth_serializers.py:308 |
| `verify_token_invalid` | Neplatný token. | auth_serializers.py:286; auth_serializers.py:313 |
| `verify_token_invalid_or_expired` | Token je neplatný alebo expiroval | auth_registration_views.py:333 400 |
| `verify_failed` | Chyba pri overovaní emailu | auth_registration_views.py:344 400 |
| `resend_email_unknown` | Používateľ s týmto emailom neexistuje. | auth_serializers.py:344 |
| `resend_failed` | Chyba pri odosielaní verifikačného emailu | auth_registration_views.py:409 400 |
| `invalid_data` | Neplatné údaje | auth_registration_views.py:199 400; auth_registration_views.py:350 400; auth_registration_views.py:415 400 |
| `register_failed` | Chyba pri vytváraní účtu | auth_registration_views.py:191 400 |
| `reset_link_invalid` | Neplatný odkaz na reset hesla | password_reset.py:123 400; password_reset.py:189 400 |
| `reset_link_expired` | Odkaz na reset hesla vypršal alebo je neplatný | password_reset.py:131 400; password_reset.py:198 400 |
| `reset_password_rejected` | Heslo nespĺňa bezpečnostné požiadavky | password_reset.py:140 400 |
| `reset_password_failed` | Chyba pri zmene hesla. Skúste to neskôr. | password_reset.py:171 500 |
| `password_required` | Heslo je povinné | password_reset.py:114 400 |
| `email_required` | Email je povinný | password_reset.py:75 400; validators.py:26 |
| `email_invalid` | Zadajte platnú emailovú adresu | password_reset.py:83 400; validators.py:29 |
| `email_too_long` | Email je príliš dlhý | validators.py:35 |
| `email_check_invalid_format` | Neplatný formát emailu. | email_check.py:57 400 |
| `email_check_failed` | Chyba pri kontrole dostupnosti emailu | email_check.py:71 500 |
| `captcha_required` | CAPTCHA je povinná | validators.py:323 |
| `captcha_failed` | CAPTCHA validácia zlyhala | validators.py:363 |
| `captcha_score_low` | CAPTCHA skóre je príliš nízke | validators.py:376 |
| `captcha_unavailable` | Chyba pri validácii CAPTCHA | validators.py:387 |
| `captcha_invalid` | Neplatná CAPTCHA | validators.py:393 |
| `url_scheme_unsupported` | Adresa obsahuje nepodporovanú schému | validators.py:156 |
| `url_scheme_required` | Adresa musí začínať s http:// alebo https:// | validators.py:166 |
| `url_too_long` | Adresa je príliš dlhá (max. 200 znakov) | validators.py:172 |
| `url_invalid` | Adresa nie je platná | validators.py:179 |
| `password_too_common` | Toto heslo je používané príliš často. | Django (`AUTH_PASSWORD_VALIDATORS`) |
| `password_too_short` | Toto heslo je príliš krátke. Musí obsahovať aspoň 8 znakov. | Django (`AUTH_PASSWORD_VALIDATORS`) |
| `password_entirely_numeric` | Toto heslo pozostáva iba z číslic. | Django (`AUTH_PASSWORD_VALIDATORS`) |
| `password_too_similar` | Heslo sa príliš podobá na iný údaj vo vašom účte. | Django (`AUTH_PASSWORD_VALIDATORS`) |

## Dopad na E2E

Žiadny. V `frontend/e2e` som hľadal všetkých 45 slovenských textov kódov, ako aj `error_code`, `validation_errors` a `non_field_errors`: bez výskytu, špecy tieto texty ani polia odpovedí nepoužívajú.

## Ručne po nasadení (majiteľ; podrobne krok 19 manuálu `sablony/dymovy_test.md`)

1. Prihlásenie v angličtine: nesprávne heslo ukáže „Invalid login credentials.“; neoverený účet (čerstvá registrácia pred potvrdením emailu) ukáže výzvu na overenie emailu aj v angličtine.
2. Registrácia: heslo `Password123` ukáže pod poľom hesla „This password is too common.“ (angličtina), „Toto heslo je používané príliš často.“ (slovenčina).
3. Obnova hesla cez odkaz z emailu: heslo `Password123` ukáže dôvod (nález 393).
4. Overenie emailu s pokazeným odkazom ukáže „Invalid token.“ (angličtina), „Neplatný token.“ (slovenčina).
