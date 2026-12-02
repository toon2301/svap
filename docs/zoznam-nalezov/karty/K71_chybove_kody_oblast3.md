# K71: nález 385, 3. oblasť (nahrávanie fotiek ponúk a portfólia) a nálezy 396 až 398

**Stav: hotové vo vetve K71 (commity `f023d040` backend, `18b4ed09` preklady a kontrola kódov, `fc3be9e9` parametre v preklade, `588df2ad` frontend ponúk, `ceecbd5d` frontend portfólia, `4e1e9102` výnimka vo veľkom súbore, `70c46bd2` nález 396, `9224961c` testy katalógov, `666b3607` kód `image_decode_failed`, `fe1f8cbb` doplnené testy a `2b356a41` upravený test neaktívneho vlastníka); čaká na ručný test (krok 20 manuálu `sablony/dymovy_test.md`).** Karta vznikla 2. 12. 2026 vo vetve K71 z `main` `24dec566`. Dávku tvorí voľná položka fronty s označením K32 (nález 385). Majiteľ návrh schválil 2. 12. 2026 správou „Schvaľujem návrh K71 a možnosť A. Výnimku z pravidla 500 riadkov povoľujem výhradne pre túto minimálnu úpravu. Nový nález týkajúci sa Google prihlásenia zapíš do zoznamu. Pokračuj podľa POSTUP.md.“

## Rozsah oblasti

- Backend: nahrávanie fotiek ponúk cez úložisko (`accounts/views/skills_upload.py`: `upload-init`, `upload-complete`), zvyšok ponúk v `accounts/views/skills.py` (zručnosť a fotka nenájdená, limit fotiek, vývojová záloha cez multipart), spoločný validátor fotiek (`validate_image_file` v `swaply/validators.py`, kontrola moderácie v `swaply/image_moderation.py`, nečitateľná fotka v `swaply/staged_image_moderation.py`), príprava fotky ponuky a avatara (`accounts/offer_image_upload.py`, `accounts/avatar_images.py`: len kód), nahrávanie fotiek portfólia (`portfolio/image_views.py`, `portfolio/local_upload_views.py`).
- **22 vlastných kódov: 22 kľúčov `apiErrors.<kód>` v šiestich jazykoch** (132 textov). Texty, ktoré sa opakujú medzi ponukami a portfóliom, majú jeden kód (napríklad „Neplatný typ súboru.“ je na piatich miestach).
- Frontend: `lib/apiErrorTranslation.ts` (dosadenie parametrov), `hooks/skillActionError.ts` a `hooks/useSkillsModals.ts` (tri miesta čítali `data.error` priamo), `lib/offerImageUpload.ts` s novým `lib/offerImageUploadError.ts`, `modules/skills/offerSaveErrors.ts`, `modules/profile/portfolioApiErrors.ts`, `modules/profile/usePortfolioImageUploadQueue.ts` a jedno miesto v `modules/profile/ProfileOffersMobileSection.tsx`.
- **Mimo oblasti:** vytváranie a úprava ponúk (starší mechanizmus `code` v `skill_errors.py` s prekladom `skills.*`, ostáva), polia serializéra ponúk (používateľ ich nikdy nevidí, ukáže sa všeobecná hláška `offer_validation_failed`), fotky v Nástenke (`feed_uploads.py`, `feedImageUpload.ts`) a obrázky v správach (`messaging`), zobrazenie chýb avatara v profile (len kód `image_invalid_content` a texty validátora; oblasť profilu), položky portfólia a ich poradie (`portfolio/views.py` má 507 riadkov, `portfolio/serializers.py`: texty bez diakritiky ostávajú), dôvody zamietnutia fotiek v databáze (`rejected_reason`: text sa nemení, prekladá sa pri zobrazení, nález 396).

## Podoba odpovede (rovnaká ako v 1. a 2. oblasti, R96)

Text `error` ostáva po slovensky, popri ňom pribudne kód `error_code`. Nové v `accounts/api_errors.py`:

- `error_response(…, params={…})` pridá `error_params` (hodnoty, ktoré preklad dosadí do textu): `{"error": "Obrázok je príliš veľký. Maximálna veľkosť je 5MB.", "error_code": "image_too_large", "error_params": {"max_mb": 5}}`. Preklad v katalógu má na mieste čísla `{max_mb}`; `translateApiErrorCode(kód, parametre)` ho dosadí a pri chýbajúcej hodnote preklad nepoužije (ukáže sa text zo servera), takže používateľ zástupný znak nikdy nevidí.
- `moderation_rejected_response` (odmietnutie fotky moderáciou aj nečitateľná fotka): `error`, `error_code` a staršie `code`, ktoré číta okno ponúk a testy.
- `django_error_response` (vývojová záloha cez multipart): prvý text a kód z Django `ValidationError`; predtým `str(výnimka)` dávalo zoznam v hranatých zátvorkách (`['text']`).

## Technické rozhodnutia (R93, samostatnosť)

1. **Parametre v texte (`error_params`).** Texty s číslom a so zoznamom prípon by sa inak museli prekladať bez hodnoty. Mechanizmus je len pre koncové body, ktoré vracajú `error` s `error_code`: `upload-init` ponúk a portfólia posielajú `max_mb`. Pri chybách polí formulára (validátor fotiek pri avatare a správach) DRF parametre neprenáša, takže `image_too_large` a `image_type_not_allowed` sa tam preložia, až keď tá oblasť (profil, správy) dostane `error_params` aj pri poliach; dovtedy ostáva text zo servera.
2. **Vývojová záloha podľa kódu.** `isStorageNotConfiguredError` v `offerImageUpload.ts` poznal nenastavené úložisko podľa slovenskej vety („storage“ a „nakonfigurovan“), ktorá by po zmene textu prestala fungovať. Teraz sa pozná podľa kódu `storage_not_configured`; veta ostáva ako záloha pre odpoveď bez kódu.
3. **Texty, ktoré sa menia (najmenší možný zásah).** (a) Portfólio posielalo texty bez diakritiky („Neplatny subor.“, „Neplatny typ suboru.“, „Obrazok je prilis velky…“, „Storage nie je nakonfigurovane.“, „Nepodarilo sa pripravit upload.“, „Chyba key.“, „Neplatny key.“, „Upload nebol najdeny.“, „Titulna fotka musi byt schvalena.“ a tri texty lokálneho nahrávania); teraz majú diakritiku a rovnaké znenie ako pri ponukách, „Chyba key.“ je „Chýba key.“. (b) Validátor odmietol fotku textom „Obrázok bol zamietnutý kvôli nevhodnému obsahu.“, nahrávanie cez úložisko „Fotka nebola prijatá kvôli nevhodnému obsahu.“; ten istý kód má teraz jeden text (druhý). Žiadny test slovenské znenie týchto textov nekontroloval, upravil sa len jeden existujúci test (bod 5).
4. **Staršie kódy ostávajú.** Ponuky (`duplicate_offer`, `offer_limit_reached`, `offer_description_too_long`, `offer_country_required`, `offer_validation_failed` v poli `code`) a portfólio (`portfolio_item_not_found`, `portfolio_image_not_found`, `portfolio_images_limit_reached`, `user_not_found` v poli `code`) sa prekladajú ako doteraz; nový `error_code` pribudol len pri chybách, ktoré kód v poli `code` nemali. `translatePortfolioApiError` skúša staršie `code` ako prvé, potom `error_code`.
5. **Nečitateľná fotka nie je nevhodný obsah.** `ModerationRejectedError` sa vyhadzoval aj pre fotku, ktorú nemožno prečítať (poškodený súbor, TIFF, BMP), s rovnakým kódom `image_moderation_rejected` ako pri nevhodnom obsahu. Po preklade podľa kódu by anglický či nemecký používateľ čítal, že jeho fotka má nevhodný obsah, hoci ide o formát; okno ponúk to takto ukazovalo už dnes v slovenčine. Preto má nečitateľná fotka vlastný kód `image_decode_failed` (text „Obrázok sa nepodarilo spracovať. Skúste iný formát.“ ostáva). Zmena správania: okno ponúk ukáže pri takej fotke „Chyba pri nahrávaní obrázka N: <dôvod>“ namiesto hlášky o nevhodnom obsahu. Kvôli tomu sa upravila jedna aserácia v existujúcom teste `test_staged_upload_formats.py` (TIFF odmietnutý pri dokončení nahrávania: kód `image_decode_failed` namiesto `image_moderation_rejected`); odmietnutie, vymazanie súboru a nezaradenie úlohy sa overujú ako predtým.
6. **Texty pre vývojára majú kód aj preklad.** `skill_images_use_storage`, `skill_image_field_required` (vývojová záloha cez multipart) a `upload_invalid` a `upload_save_failed` (lokálne nahrávanie portfólia) používateľ v produkcii neuvidí; kódy a preklady ostávajú, aby test kódov nemal výnimky a aby sa v oblasti nezostala chyba bez kódu.
7. **Existujúce testy katalógov.** Dva testy z K69 a K70 (`apiErrorsCatalogs.test.ts` a `apiErrorsCatalogs.auth.test.ts`) zakazovali v prekladoch `{`, `}` a názvy s podčiarkovníkom. Pravidlo sa nezmäkčilo, ale spresnilo: každý preklad musí mať presne tie zástupné znaky, ktoré sú určené pre jeho kód (`image_too_large`: `{max_mb}`, `image_type_not_allowed`: `{allowed}`), zátvorky mimo zástupného znaku ostávajú zakázané. Počet kľúčov v katalógu sa zmenil z 92 na 114.
8. **Výnimka z pravidla 500 riadkov** (schválil majiteľ 2. 12. 2026, možnosť A): v `ProfileOffersMobileSection.tsx` (945 riadkov) sa zmenilo jedno miesto, pri zlyhaní načítania ponúk; päť riadkov sa nahradilo jedným a súbor sa skrátil na 941 riadkov. Ostatné súbory s kódom oblasti majú pod 500 riadkov (`validators.py` 487 a `skills.py` 467); `portfolio/views.py` (507 riadkov) sa nemenil.

## Čo sa pri mapovaní našlo a opravilo v tej istej vetve (nálezy 396 až 398)

Bez opráv by preložená hláška nemala kde zaznieť alebo by ju prekryl anglický text, preto idú v tejto dávke; každá má vlastný záznam v zozname, test a jednu vetu v správe majiteľovi:

- **396:** zamietnutá fotka ponuky ukázala v okne úpravy anglický dôvod zo servera („Image rejected by content moderation.“); teraz ho prekladá `translateImageRejection` ako v Nástenke.
- **397:** chyby nahrávania fotky ponuky mimo servera (neplatná príprava, odmietnutie úložiskom, výpadok siete) ukázali anglické „S3 upload failed (403)“ alebo „Failed to fetch“; teraz toast ukáže `skills.imageUploadFailed`.
- **398:** riadok rady nahrávania fotky portfólia ukázal ako chybu každé telo odpovede, ktoré je text, aj odpoveď úložiska S3 v XML; teraz ide `portfolio.photoUploadFailed`.
- **395** (zapísaný na štarte na žiadosť majiteľa, kód sa nemení): Google prihlásenie ukáže pri chybe surový reťazec z adresy (`token_exchange_failed`); čaká vo fronte s nálezom 385.

## Overenie

- Backend: nový súbor `test_api_error_codes_photos.py` (80 testov), rozšírená kontrola kódov proti katalógom (`test_api_error_codes_catalogs.py`: počty kódov po oblastiach 47, 41 a 22, čítanie `ModerationRejectedError(text, code=…)`, zhoda prekladov s parametrami). Upravené dve aserácie v existujúcich testoch: `test_staged_upload_formats.py` (bod 5) a `test_offer_inactive_owner_visibility.py` (odpoveď „Zručnosť nebola nájdená“ nesie navyše `error_code`; text sa nemení).
- Frontend: 157 nových testov v 11 nových súboroch (popisy po slovensky); upravené dva existujúce testy katalógov (bod 7). Nové testy overujú nové správanie; že chybu naozaj zachytia, dokazujú skúšobné zásahy do kódu nižšie (každý zásah, ktorý mení správanie, musel niektorý z nich pokaziť).
- Skúšobné zásahy do kódu (mutácie): 46 vo frontende (42 hneď zachytených, tri po doplnení testov a jeden rovnocenný, ktorý správanie nemení) a 176 na backende (173 hneď zachytených, dva po doplnení testov a jeden viedol k odstráneniu nepoužitej konštanty); podrobne v popise vetvy (správa majiteľovi).
- Celé kontroly: backend (2 890 testov), celý Jest (794 sád, 12 988 testov), `tsc`, ESLint (žiadny nový nález), kontroly prekladov.

## Zoznam textov a kódov

| Kód | Slovenský text (nemení sa, ak nie je uvedené v bode 3) | Kde (súbor:riadok) |
| --- | --- | --- |
| `skill_not_found` | Zručnosť nebola nájdená | skills_upload.py:50, skills_upload.py:143, skills.py:246, skills.py:253, skills.py:259, skills.py:334, skills.py:458 |
| `skill_image_not_found` | Obrázok nebol nájdený | skills.py:463 |
| `skill_images_limit_reached` | Maximálny počet obrázkov je 6 | skills_upload.py:54, skills_upload.py:147, skills.py:386 |
| `skill_image_field_required` | Pole "image" je povinné | skills.py:381 |
| `skill_images_use_storage` | Fotky ponúk sa nahrávajú cez úložisko (upload-init a upload-complete). Tento endpoint je len vývojová záloha bez úložiska. | skills.py:350 |
| `image_invalid_file` | Neplatný súbor. | skills_upload.py:65, image_views.py:85, image_views.py:239, local_upload_views.py:48, local_upload_views.py:52 |
| `image_too_large` | Obrázok je príliš veľký. Maximálna veľkosť je {max_mb}MB. | skills_upload.py:75, validators.py:410, image_views.py:97 |
| `image_invalid_type` | Neplatný typ súboru. | skills_upload.py:90, skills_upload.py:168, image_views.py:109, image_views.py:215, local_upload_views.py:56 |
| `image_type_not_allowed` | Neplatný typ súboru. Povolené sú: {allowed}. | validators.py:429 |
| `file_too_large` | Súbor je príliš veľký. | skills_upload.py:188, local_upload_views.py:50 |
| `upload_key_missing` | Chýba key. | skills_upload.py:152, image_views.py:207 |
| `upload_key_invalid` | Neplatný key. | skills_upload.py:156, image_views.py:211 |
| `upload_not_found` | Upload nebol nájdený. | skills_upload.py:181, image_views.py:222, image_views.py:229 |
| `storage_not_configured` | Storage nie je nakonfigurované. | skills_upload.py:95, skills_upload.py:173, image_views.py:163, image_views.py:234 |
| `upload_prepare_failed` | Nepodarilo sa pripraviť upload. | skills_upload.py:114, image_views.py:177 |
| `image_moderation_rejected` | Fotka nebola prijatá kvôli nevhodnému obsahu. | image_moderation.py:234, staged_image_moderation.py:34 |
| `image_moderation_failed` | Kontrola bezpečnosti obrázka zlyhala, skúste neskôr. | validators.py:484, image_moderation.py:253 |
| `image_invalid_content` | Súbor nie je platný obrázok (neznámy alebo poškodený formát). | skills.py:399, skills.py:408, skills.py:417, validators.py:443, offer_image_upload.py:53, avatar_images.py:50 |
| `portfolio_cover_not_approved` | Titulná fotka musí byť schválená. | image_views.py:384 |
| `upload_invalid` | Neplatný upload. | local_upload_views.py:45 |
| `upload_save_failed` | Nepodarilo sa uložiť upload. | local_upload_views.py:60 |
| `image_decode_failed` | Obrázok sa nepodarilo spracovať. Skúste iný formát. | staged_image_moderation.py:127 |

## Dopad na E2E

Žiadny. V `frontend/e2e` som hľadal všetkých 22 slovenských textov kódov, ich pôvodné znenia bez diakritiky, anglické dôvody zamietnutia („Image rejected by content moderation.“, „Invalid or unsupported image format.“), „Upload init failed“, „S3 upload failed“, `error_code`, `error_params` a `rejected_reason`: bez výskytu. Jediný súvisiaci výskyt je `OAUTH_ERROR` v `e2e/helpers/googleLoginAudit.ts` (Google prihlásenie, nález 395; K71 ho nemení).

## Ručne po nasadení (majiteľ; podrobne krok 20 manuálu `sablony/dymovy_test.md`)

1. Ponuka s nečitateľnou fotkou: súbor s príponou `.jpg`, ktorý nie je obrázok (napríklad premenovaný textový súbor), pridaj k ponuke a ulož. Pri nastavenom úložisku sa ukáže buď (A) toast „Chyba pri nahrávaní obrázka 1: Obrázok sa nepodarilo spracovať. Skúste iný formát.“, alebo (B) (ak server fotku prijme a spracuje na pozadí) na fotke „Fotka zamietnutá“ s dôvodom „Tento formát fotky sa nepodarilo spracovať.“; v angličtine rovnaké hlášky v angličtine. (C) Bez nastaveného úložiska server odmietne súbor pri priamom nahrávaní (multipart). Dôvod po slovensky je „Súbor nie je platný obrázok (neznámy alebo poškodený formát).“ a po anglicky „The file is not a valid image (unknown or corrupted format).“. Dosiaľ toast „Fotka nebola prijatá kvôli nevhodnému obsahu.“, resp. na fotke anglické „Invalid or unsupported image format.“.
2. Portfólio s nečitateľnou fotkou: rovnaký súbor pri fotke portfólia ukáže v riadku rady „Obrázok sa nepodarilo spracovať. Skúste iný formát.“ (angličtina „The image could not be processed. Please try a different format.“).
3. Bežná fotka ponuky aj portfólia sa nahrá ako doteraz.
