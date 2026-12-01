# -*- coding: utf-8 -*-
"""Nové otvorené nálezy zapísané skriptom `zapis.py novy` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `polozky_nove_k60.py`. Po oprave sa nález odstráni odtiaľto (`zapis.py hotove`) a zapíše do `zaznamy_hotove_NN.py`.
"""

from konstanty import A, EL, EM, ES, H, N, P, S_, V  # noqa: F401

NEW_ITEMS_ZAZNAMY = [
    dict(n=385, bucket=P, imp=S_, eff=EL, pkg='Preklady a hlášky',
         kratko='chybové hlášky zo servera sú vždy po slovensky bez ohľadu na jazyk rozhrania: zaviesť chybové kódy a preložiť ich vo '
                'frontende',
         what='Backend posiela texty chýb napevno po slovensky a jazyk rozhrania nepozná: `LANGUAGE_CODE = "sk"` '
              '(`backend/swaply/settings_split/i18n.py:1`), v celom `backend` nie je `LocaleMiddleware` ani spracovanie '
              '`Accept-Language` (hľadanie mimo testov). Frontend text zo servera zobrazí priamo (`getApiErrorMessage`: `data.error` '
              '→ `detail` → `message`, `frontend/src/lib/apiError.ts:49-60`; `getFieldErrorMessage` číta aj polia `rating`, `pros`, '
              '`cons`, `text`), takže používateľ s angličtinou, češtinou, poľštinou, nemčinou alebo maďarčinou vidí pri chybe '
              'slovenský text. DÔKAZ: (1) sonda K63 (6 scenárov krát `Accept-Language` sk, en, cs, 18 odpovedí pri recenziách): '
              'všetky texty slovenské; (2) sken backendu parserom Pythonu (K66, bez testov a migrácií, 314 súborov): 301 pevných '
              'slovenských textov v chybových odpovediach, z toho 141 v `ValidationError(...)`, 134 v `Response({"error": ...})` a 26 '
              'v `Response({"message": ...})`, v 47 súboroch (najviac `swaply/validators.py` 33, `accounts/views/reviews.py` 26, '
              '`accounts/views/skill_requests_detail.py` 18, `accounts/auth_serializers.py` 17, `accounts/review_serializers.py` 15, '
              '`accounts/views/auth_registration_views.py` 15, `accounts/views/skills_upload.py` 15, `accounts/offer_serializers.py` '
              '14, `accounts/models/reviews.py` 13).',
         note='JASNÉ vo veci (dôkaz je), rozsah treba spresniť. Rozhodnutie majiteľa R85 (iv), 29. 11. 2026: nález s prioritou PRED '
              'spustením; riešením budú chybové kódy prekladané vo frontende. NÁVRH: backend pridá do každej chybovej odpovede '
              'stabilný kód (napr. `code`: `review_rating_required`) popri existujúcom texte `error` (spätná kompatibilita: staré '
              'klienty čítajú `error`); frontend mapuje kód na kľúč `errors.<kód>` v šiestich jazykoch cez `t()` a bez kódu alebo bez '
              'prekladu použije text zo servera. Postup po oblastiach (recenzie a žiadosti, ponuky a nahrávanie fotiek, prihlásenie a '
              'registrácia, profil a zmazanie účtu, validátory), každá oblasť s backendovými testami (kód v odpovedi, text sa nemení) '
              'a frontendovými testami (preklad vo všetkých šiestich jazykoch); kontrola kvality prekladov z nálezu 176 pokryje aj '
              'nové kľúče. Súvisí: 175 (zlyhanie recenzie v Spoluprácach číta `error` a polia), 176. Neoverené: chybové cesty mimo '
              '`ValidationError` a `Response({"error"…})` (vlastné výnimky, `error_messages` v poliach serializérov, chyby cez '
              'WebSocket). Odhad: stredný · L.'
              ' Doplnok 1. 12. 2026 (K69, agent; schválil majiteľ R96): ČIASTOČNE OPRAVENÉ, 1. OBLASŤ (recenzie a žiadosti) je '
              'hotová, nález ostáva otvorený pre ďalšie oblasti. UROBENÉ vo vetve K69 (commity `64bfc86c`, `bcb85e30` a `e0b25535`): '
              'backend posiela popri nezmenenom texte `error` kód `error_code` (pri chybách polí `error_codes`: pole → zoznam kódov v '
              'rovnakom poradí ako texty; pole `code` sa nepoužilo, lebo ho spracovateľ výnimiek `swaply/middleware.py` používa pre '
              'triedu HTTP chyby) v šiestich súboroch (`accounts/views/reviews.py`, `skill_requests.py`, `skill_requests_detail.py`, '
              '`skill_request_terminations.py`, `accounts/review_serializers.py`, `skill_request_serializers.py`): 47 kódov na 72 '
              'miestach, pomocníci v novom `accounts/api_errors.py`; štyri hlášky s internými názvami (`reason`, `owner_response`, '
              '`accepted`, `completion_requested`) sú aj v slovenčine zrozumiteľné. Frontend prekladá centrálne v `lib/apiError.ts` '
              '(21 súborov, ktoré ho používajú, sa nemení) a v `translateReportError` (nahlásenie recenzie); prekladač kódov '
              'registruje `LanguageProvider` (`lib/apiErrorTranslation.ts`), kľúče `apiErrors.<kód>` sú v šiestich katalógoch (47 × '
              '6; preklady do cs, pl, en, de a hu napísal agent a čakajú na kontrolu rodenými hovorcami spolu s nálezom 176), '
              'slovenčina ostáva pri texte zo servera a pri chýbajúcom kóde alebo preklade platí text zo servera. Poradové číslo v '
              'textoch „Plus #N“ a „Mínus #N“ preklad vynecháva (schválený postup R96). TESTY: backend '
              '`test_api_error_codes_reviews_requests.py` (43 testov) a `test_api_error_codes_catalogs.py` (6: každý kód z backendu '
              'má preklad v šiestich jazykoch, slovenský text sedí so serverom a v súboroch oblasti nezostala chyba bez kódu), '
              'frontend `apiErrorTranslation.test.ts`, `LanguageContext.apiErrors.test.tsx` a `apiErrorsCatalogs.test.ts` (95 '
              'testov); zámerné pokazenia kódu: 58 a 7 na backende a 17 vo frontende, všetky zachytené; celý backend (2 755 testov) a '
              'celý Jest prešli, tsc, ESLint a kontroly prekladov prešli. ZVYŠOK (ďalšie kolá, každá oblasť s vlastnými kódmi, '
              'testami a prekladmi; postup z R96 platí aj pre ne, podľa R93): ponuky a nahrávanie fotiek, prihlásenie a registrácia, '
              'profil a zmazanie účtu a validátory; ďalej rovnaký text „Pole reason je povinné…“ v '
              '`accounts/views/user_reports.py:60` (iná oblasť, upraviť aj tam), priame čítanie `data.error` mimo `apiError.ts` '
              '(`getSkillActionErrorMessage` v `hooks/skillActionError.ts`, `useSkillsModals.ts`, `ProfileOffersMobileSection.tsx`), '
              'predvolené hlášky DRF (`max_length`, `required`, `invalid`: majú kód DRF, frontend ich neprekladá, takže ostávajú v '
              'jazyku servera, napr. text recenzie nad 300 znakov) a staršie kódy v poli `code` (`description_required` v nahlasovaní '
              'a `translatePortfolioApiError`), ktoré sa s `error_code` zatiaľ nezjednocujú. Nález 390: okno odpovede vlastníka '
              'ukazuje technickú hlášku knižnice, preto sa kódy `review_reply_*` v ňom nezobrazia.',
         dec='ROZHODNUTIE R85', src='rozhodnutie majiteľa R85 (iv), 29. 11. 2026; sonda K63 a sken backendu K66'),
    dict(n=390, bucket=P, imp=N, eff=ES, pkg='Preklady a hlášky',
         kratko='odpoveď vlastníka na recenziu: pri chybe servera ukáže okno technickú anglickú hlášku („Request failed with status '
                'code 403“) namiesto textu chyby',
         what='`frontend/src/components/dashboard/modules/reviews/OwnerResponseModal.tsx:94`: `catch (err)` zobrazí `err.message`, ak '
              'je `err` inštancia `Error`; každá chyba axiosu ňou je, takže pri odmietnutí servera používateľ vidí technickú hlášku '
              'knižnice („Request failed with status code 403“ alebo 400), nie text servera ani jeho preklad. Texty '
              '`review_reply_forbidden`, `review_reply_required` a `review_reply_too_long` (nález 385, K69) sa v tomto okne preto '
              'nikdy nezobrazia. Prázdnu odpoveď a odpoveď nad 700 znakov okno zachytí samo pred odoslaním, takže server chybu vráti '
              'len pri neaktuálnej obrazovke (druhé zariadenie, zmazaná alebo zablokovaná recenzia) alebo pri výpadku. Overené '
              'čítaním kódu, bez reprodukcie v prehliadači.',
         note='JASNÉ. Zaradenie PRED (viditeľná chyba v texte hlášky, ide spolu s nálezom 385; na hrane s PO, ak majiteľ rozhodne '
              'inak). Dopad nízky: chyba nastane zriedka, no technická anglická hláška v slovenskom aj preloženom rozhraní pôsobí ako '
              'porucha aplikácie. Oprava: v `catch` použiť `getApiErrorMessage(err, t(\'reviews.ownerResponseSaveFailed\', \'Chyba pri '
              'ukladaní.\'))` (po nálezi 385 ukáže preklad podľa kódu), nový test so slovenskými popismi; súbor má 221 riadkov. '
              'Súvisí: 385. Odhad: nízky · S.',
         dec=None, src='agent, čítanie kódu pri práci na nálezoch 385 a 389 (K69, 1. 12. 2026)'),
    dict(n=391, bucket=A, imp=N, eff=ES, pkg='Profil a identita',
         kratko='opätovné odoslanie verifikačného emailu prezrádza, či je email zaregistrovaný a overený (odpoveď 400 alebo 200); '
                'vetva, ktorá to mala skryť, sa nikdy nevykoná',
         what='`backend/accounts/auth_serializers.py:286-295` (`ResendVerificationSerializer.validate_email`) odmietne email, ktorý v '
              'databáze nie je, textom „Používateľ s týmto emailom neexistuje.“ Pohľad `resend_verification_view` '
              '(`backend/accounts/views/auth_registration_views.py:354-412`) potom vráti 400 s poľom `details.email`, kým pre '
              'existujúci neoverený účet vráti 200 s `email_sent: true` a pre overený 200 s `already_verified: true` (riadok 367). '
              'Odpoveď teda rozlišuje tri stavy: email nie je zaregistrovaný, je neoverený, je overený. Vetva `except '
              'User.DoesNotExist` (riadky 393 až 400) s odpoveďou „Ak tento email existuje v systéme, verifikačný email bol '
              'odoslaný.“ mala existenciu účtu skrývať, no po úspešnej validácii serializérom sa dá dosiahnuť len súbehom so zmazaním '
              'účtu. Test `accounts/test/test_auth_edges.py:43-47` (`test_resend_user_not_found`) správanie výslovne očakáva (400 pri '
              'neexistujúcom emaile). Rovnaké zisťovanie existencie účtu umožňuje už dnes registrácia („Používateľ s týmto emailom už '
              'existuje.“, `auth_serializers.py:101`) aj kontrola dostupnosti emailu (`accounts/views/email_check.py:43`: „Email už '
              'je obsadený“); koncový bod má obmedzenie počtu požiadaviek (`resend_verification_rate_limit`, '
              '`swaply/rate_limiting.py:312`). Frontend posiela opätovné odoslanie len pre email zadaný pri prihlásení '
              '(`LoginForm.tsx:115`) a pre email prihláseného používateľa (`VerifyEmailSection.tsx:92`), takže zisťovať sa dá len '
              'priamo cez API, nie cez obrazovku. Overené čítaním kódu a testu, bez reprodukcie na serveri.',
         note='NEJASNÉ. Zaradenie PO: dopad nízky, lebo rovnaký únik je už pri registrácii a pri kontrole dostupnosti emailu, takže '
              'ide skôr o dôslednosť než o novú medzeru, a koncový bod má obmedzenie počtu požiadaviek. Rozhodnutie majiteľa (R93: '
              'majiteľ sa opýta, keď príde rad na tento nález; kód sa dovtedy nemení). Možnosti: (A) ponechať správanie a zmazať '
              'nedosiahnuteľnú vetvu `except User.DoesNotExist`, ktorá klame o zámere; (B) vracať vždy tú istú odpoveď 200 „Ak tento '
              'email existuje…“ bez rozlíšenia stavov (používateľ s preklepom v emaile sa to nedozvie; `test_resend_user_not_found` '
              'sa mení); (C) nechať to na širšie rozhodnutie o ochrane pred zisťovaním existencie účtov, ktoré sa týka aj registrácie '
              'a kontroly dostupnosti emailu. Odporúčanie: A teraz (najmenší zásah, bez zmeny správania) a C pri príprave na štart. '
              'Súvisí: 385 (K70: oblasť prihlásenia a registrácie; kódy chýb tohto koncového bodu sa pridajú tam bez zmeny '
              'správania). Odhad: nízky · S.',
         dec=None, src='agent, čítanie kódu pri práci na nálezoch 385 a 390 (K70, 1. 12. 2026)'),
    dict(n=392, bucket=P, imp=S_, eff=ES, pkg='Preklady a hlášky',
         kratko='registrácia: chyby bez poľa (CAPTCHA, nezhoda hesiel, chýbajúci názov firmy) a chyby polí bez vstupu vo formulári '
                '(web) sa neukážu, takže používateľ nevidí, prečo registrácia nevyšla',
         what='`frontend/src/components/register/useRegisterForm.ts:400-403` (stav pred K70): po odmietnutí servera sa '
              '`validation_errors` uložia do stavu `errors` ako celok. Formulár ukazuje len `errors.general` '
              '(`RegisterForm.tsx:91-99`) a pod vstupmi `username`, `email`, `password`, `password_confirm` a `company_name`; '
              '`non_field_errors`, `captcha_token` ani `website` sa v `RegisterForm.tsx` a `components/register/*.tsx` nezobrazujú '
              'nikde (hľadanie). Server pritom posiela chyby bez poľa pod `non_field_errors`: zlyhanie CAPTCHA '
              '(`swaply/validators.py`, `CAPTCHAValidator`, volá ho `UserRegistrationSerializer.validate`), nezhodu hesiel a '
              'chýbajúci názov firmy (`accounts/auth_serializers.py`), a chyby webovej adresy pod `website`. Používateľovi, ktorého '
              'CAPTCHA zamietne (reCAPTCHA v3 s nízkym skóre), sa po odoslaní nezobrazí nič. Overené čítaním kódu a testom '
              '`RegisterForm.apiErrors.test.tsx`, ktorý na pôvodnom kóde padá.',
         note='JASNÉ. Zaradenie PRED: viditeľná chyba v základnom toku registrácie, stredný dopad (nepostihuje všetkých, len '
              'zamietnutých). Oprava (K70, v tej istej vetve ako nález 385, lebo preložená hláška by inak nemala kde zaznieť): chyby '
              'polí bez vstupu a chyby bez poľa sa ukážu vo všeobecnej chybe nad formulárom (`registerErrors.ts`), chyby polí so '
              'vstupom ostávajú pod vstupmi. Súvisí: 385. Odhad: nízky · S.',
         dec=None, src='agent, čítanie kódu pri mapovaní oblasti prihlásenia a registrácie (nález 385, K70, 1. 12. 2026)'),
    dict(n=393, bucket=P, imp=S_, eff=ES, pkg='Preklady a hlášky',
         kratko='obnova hesla: stránka číta `data.errors`, ktoré server neposiela, takže pri zamietnutí nového hesla (príliš bežné) aj '
                'pri vypršanom odkaze ukáže vždy len „Chyba pri zmene hesla. Skúste to znovu.“',
         what='`frontend/src/app/reset-password/[uidb64]/[token]/ResetPasswordClient.tsx:161` (stav pred K70): chyba sa číta z '
              '`error.response.data.errors`, no `password_reset_confirm_view` (`backend/accounts/views/password_reset.py:107-166`) '
              'posiela `error` a pri nespĺňajúcom hesle aj `details` (zoznam dôvodov z Djanga). Vetva `errors` sa preto nikdy '
              'nevykoná a stránka vždy ukáže všeobecnú chybu. Heslo „Password123“ prejde kontrolou formulára (8 znakov, malé aj veľké '
              'písmeno a číslo), no Django ho zamietne ako príliš bežné (kód `password_too_common`, overené testom '
              '`test_api_error_codes_auth.py`), takže používateľ opakuje nastavenie bez toho, aby vedel prečo. Overené čítaním kódu a '
              'testom `ResetPasswordClient.apiErrors.test.tsx`, ktorý na pôvodnom kóde padá.',
         note='JASNÉ. Zaradenie PRED: stredný dopad (heslo sa nedá nastaviť bez poznania príčiny, pri bežných heslách). Oprava (K70, '
              'spolu s nálezom 385): stránka číta `error`, `error_code` a pri zamietnutí hesla aj `details` s kódmi a ukáže dôvod v '
              'jazyku rozhrania (`resetPasswordErrors.ts`); vetva `errors` ostáva pre prípad iného servera. Súvisí: 385. Odhad: nízky '
              '· S.',
         dec=None, src='agent, čítanie kódu pri mapovaní oblasti prihlásenia a registrácie (nález 385, K70, 1. 12. 2026)'),
    dict(n=394, bucket=P, imp=N, eff=ES, pkg='Preklady a hlášky',
         kratko='prihlásenie: keď zlyhá opätovné odoslanie verifikačného emailu bez odpovede servera (výpadok), ukáže sa text o úspechu '
                '„✓ Verifikačný email bol odoslaný!“',
         what='`frontend/src/components/LoginForm.tsx:121-127` (stav pred K70): v `catch` opätovného odoslania sa pri chybe bez textu '
              '`error` zobrazí `t(\'auth.verificationSent\')`, teda text o úspešnom odoslaní, hoci sa nič neodoslalo (výpadok siete, '
              'časový limit). Používateľ čaká na email, ktorý nepríde. Overené čítaním kódu a testom `LoginForm.apiErrors.test.tsx`, '
              'ktorý na pôvodnom kóde padá.',
         note='JASNÉ. Zaradenie PRED: zavádzajúce hlásenie, nízky dopad (nastane len pri výpadku). Oprava (K70): pri zlyhaní bez '
              'textu servera sa ukáže existujúca hláška `profile.verifyEmailError` („Verifikačný email sa nepodarilo odoslať. Skúste '
              'to znova.“, je v šiestich jazykoch). Odhad: nízky · S.',
         dec=None, src='agent, čítanie kódu pri mapovaní oblasti prihlásenia a registrácie (nález 385, K70, 1. 12. 2026)'),
]
