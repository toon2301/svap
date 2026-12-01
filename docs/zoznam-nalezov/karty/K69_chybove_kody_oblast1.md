# K69: nález 385, chybové kódy zo servera, 1. oblasť (recenzie a žiadosti)

**Stav: postup schválil majiteľ 1. 12. 2026 (R96) a 1. oblasť je hotová vo vetve K69** (commity `64bfc86c` backend, `bcb85e30` frontend a `e0b25535` kontrola kódov proti katalógom). Karta vznikla 1. 12. 2026 vo vetve K69 z `main` `40cbc5e5`.

## Rozsah oblasti

- Šesť súborov backendu: `accounts/views/reviews.py`, `accounts/review_serializers.py`, `accounts/views/skill_requests_detail.py`, `accounts/skill_request_serializers.py`, `accounts/views/skill_requests.py` a `accounts/views/skill_request_terminations.py`.
- **72 výskytov, 47 rôznych textov, teda 47 kódov** (texty, ktoré sa opakujú, majú jeden kód: napr. „Recenzia nebola nájdená“ je na 9 miestach).
- **Mimo oblasti:** `accounts/models/reviews.py` (13 textov v `Review.clean()`): z API sa nevolá, ani cez `full_clean()`, takže sa k používateľovi nedostane. „Recenzia bola nahlásená.“ je úspešná správa, nie chyba.
- Ostatné oblasti nálezu 385 (ponuky a nahrávanie fotiek, prihlásenie a registrácia, profil a zmazanie účtu, validátory) ostávajú na ďalšie kolá.

## Podoba odpovede (technické rozhodnutie podľa R93, samostatnosť)

Text `error` ostáva rovnaký ako dnes (slovenčina, staré klienty, existujúce testy). Pribudne kód:

1. Odpoveď s textom: `{"error": "Recenzia nebola nájdená"}` dostane aj `"error_code": "review_not_found"`.
2. Chyby polí z formulára: `{"rating": ["Hodnotenie musí byť medzi 0.0 a 5.0."]}` dostane aj `"error_codes": {"rating": ["review_rating_range"]}`. Rovnako odpovede v tvare `{"offer_id": ["Karta neexistuje."]}`.
3. Pole `code` sa nepoužije, lebo spracovateľ výnimiek (`swaply/middleware.py`) pod ním už posiela triedu HTTP chyby (`VALIDATION_ERROR`, `NOT_FOUND`).
4. Texty s číslom („Plus #3 môže mať maximálne 120 znakov.“) majú kód bez čísla; preklad poradové číslo položky vynechá.

## Frontend

- Preklad sa robí na jednom mieste, v `frontend/src/lib/apiError.ts` (`getApiErrorMessage` a `getFieldErrorMessage`): 21 súborov, ktoré ich používajú, sa nemení.
- Kľúče `apiErrors.<kód>` v šiestich katalógoch (`messages/*.json`). Vyberie sa preklad podľa jazyka rozhrania; slovenčina ukazuje text zo servera bez zmeny.
- Ak chýba kód alebo preklad, ukáže sa text zo servera ako dnes (nič sa nezhorší).
- Preklady píšem sám pre päť jazykov (cs, pl, en, de, hu) v tóne existujúcich textov a dávam ich na kontrolu rodenými hovorcami spolu s nálezom 176.

## Testy

- Server: každý kód v odpovedi (text nezmenený), tvar `error_code` aj `error_codes`; test, že každý kód z servera má kľúč vo všetkých šiestich katalógoch.
- Frontend: preklad podľa jazyka, slovenčina bez zmeny, chýbajúci kód a chýbajúci preklad, chyby polí; test, že všetkých 47 kľúčov je v šiestich jazykoch.
- Zámerné zásahy do kódu dokazujú, že testy chybu zachytia.

## Zoznam textov a kódov

| Kód | Slovenský text (nemení sa) | Kde (súbor:riadok) |
| --- | --- | --- |
| `review_offer_not_found` | Ponuka nebola nájdená | reviews.py:58 404; reviews.py:79 404; reviews.py:86 404 |
| `review_own_offer` | Nemôžeš recenzovať vlastnú ponuku. | reviews.py:130 403 |
| `review_not_allowed_yet` | Recenziu môžeš pridať až po dokončení alebo predčasnom ukončení výmeny. | reviews.py:143 403 |
| `review_already_exists` | Už si recenzoval túto ponuku. | reviews.py:158 400; reviews.py:181 400 |
| `review_not_found` | Recenzia nebola nájdená | reviews.py:228 404; reviews.py:238 404; reviews.py:291 404; reviews.py:296 404; reviews.py:325 404; reviews.py:334 404; reviews.py:371 404; reviews.py:442 404; reviews.py:477 404 |
| `review_edit_forbidden` | Nemáš oprávnenie upravovať túto recenziu. | reviews.py:247 403 |
| `review_report_own` | Nemôžeš nahlásiť vlastnú recenziu. | reviews.py:377 403 |
| `review_report_duplicate` | Túto recenziu si už nahlásil. | reviews.py:384 400 |
| `review_report_reason_required` | Dôvod je povinný a nesmie byť prázdny. (pôvodne „Pole reason je povinné a nesmie byť prázdne.“) | reviews.py:392 400 |
| `review_report_reason_too_long` | Dôvod môže mať maximálne 100 znakov. | reviews.py:398 400 |
| `review_report_description_too_long` | Popis môže mať maximálne 2000 znakov. | reviews.py:408 400 |
| `review_reply_forbidden` | Nemáš oprávnenie odpovedať na túto recenziu. | reviews.py:449 403 |
| `review_reply_required` | Odpoveď je povinná a nesmie byť prázdna. (pôvodne „Pole owner_response je povinné a nesmie byť prázdne.“) | reviews.py:456 400 |
| `review_reply_too_long` | Odpoveď môže mať maximálne 700 znakov. | reviews.py:463 400 |
| `review_rating_range` | Hodnotenie musí byť medzi 0.0 a 5.0. | review_serializers.py:118 |
| `review_rating_step` | Hodnotenie musí byť v krokoch 0.5 (napr. 3.5, 4.0). | review_serializers.py:121 |
| `review_pros_not_list` | Plusy musia byť zoznam. | review_serializers.py:129; review_serializers.py:171 |
| `review_pros_too_many` | Môžeš pridať maximálne 10 plusov. | review_serializers.py:131 |
| `review_pro_not_text` | Plus #N musí byť text. | review_serializers.py:134 |
| `review_pro_too_long` | Plus #N môže mať maximálne 120 znakov. | review_serializers.py:136 |
| `review_cons_not_list` | Minusy musia byť zoznam. | review_serializers.py:144; review_serializers.py:173 |
| `review_cons_too_many` | Môžeš pridať maximálne 10 minusov. | review_serializers.py:146 |
| `review_con_not_text` | Mínus #N musí byť text. | review_serializers.py:149 |
| `review_con_too_long` | Mínus #N môže mať maximálne 120 znakov. | review_serializers.py:151 |
| `review_text_too_long` | Text recenzie môže mať maximálne 300 znakov. | review_serializers.py:159 |
| `request_invalid_action` | Neplatná akcia. | skill_requests_detail.py:63 400 |
| `request_not_found` | Žiadosť neexistuje. | skill_request_terminations.py:45 404; skill_requests_detail.py:74 404; skill_requests_detail.py:249 404; skill_requests_detail.py:328 404 |
| `request_no_access` | Nemáš prístup. | skill_request_terminations.py:51 403; skill_requests_detail.py:80 403 |
| `request_forbidden` | Nemáš oprávnenie. | skill_requests_detail.py:86 403; skill_requests_detail.py:90 403; skill_requests_detail.py:255 403; skill_requests_detail.py:334 403 |
| `request_hide_not_allowed` | Žiadosť môžeš skryť len ak je zrušená alebo zamietnutá. | skill_requests_detail.py:114 400 |
| `request_cancelled_by_user` | Žiadosť bola zrušená používateľom. | skill_requests_detail.py:138 400 |
| `request_already_rejected` | Žiadosť už bola zamietnutá. | skill_requests_detail.py:143 400 |
| `request_already_accepted` | Žiadosť už bola prijatá. | skill_requests_detail.py:148 400 |
| `request_not_pending` | Žiadosť už nie je čakajúca. | skill_requests_detail.py:152 400 |
| `request_already_cancelled` | Žiadosť už bola zrušená. | skill_requests_detail.py:160 400 |
| `request_cancel_only_pending` | Zrušiť môžeš len čakajúcu žiadosť. | skill_requests_detail.py:164 400 |
| `request_must_be_accepted` | Ako dokončenú môžeš označiť len prijatú žiadosť. (pôvodne „Žiadosť musí byť prijatá (accepted).“) | skill_requests_detail.py:270 400 |
| `request_must_be_completion_requested` | Dokončenie môžeš potvrdiť, až keď druhá strana označí výmenu ako dokončenú. (pôvodne „Žiadosť musí mať stav completion_requested.“) | skill_requests_detail.py:340 400 |
| `request_terminate_only_active` | Ukončiť môžeš iba aktívnu výmenu. | skill_request_terminations.py:57 400 |
| `request_offer_not_found` | Karta neexistuje. | skill_request_serializers.py:56; skill_request_serializers.py:74; skill_requests.py:125 400; skill_requests.py:152 400; skill_requests.py:163 400 |
| `request_own_offer` | Nemôžeš požiadať o vlastnú kartu. | skill_request_serializers.py:65 |
| `request_description_required` | Opis pomoci je povinný. | skill_request_serializers.py:85 |
| `request_description_too_long` | Opis môže mať maximálne 200 znakov. | skill_request_serializers.py:89 |
| `request_proposed_offer_not_found` | Vybraná karta neexistuje. | skill_request_serializers.py:111; skill_requests.py:176 400 |
| `request_proposed_offer_type` | Vyber kartu typu Ponúkam. | skill_request_serializers.py:116 |
| `request_price_negative` | Cena musí byť nezáporná. | skill_request_serializers.py:134 |
| `request_experience_unit_required` | Jednotka praxe je povinná. | skill_request_serializers.py:144 |

## Rozhodnutie majiteľa a zmena štyroch hlášok (R96, 1. 12. 2026)

Majiteľ schválil postup (`error_code` a `error_codes` popri nezmenenom texte, preklad v `apiError.ts`, kľúče `apiErrors.*` v šiestich jazykoch) a pokyn, aby sa štyri hlášky s internými názvami (`reason`, `owner_response`, `accepted`, `completion_requested`) upravili aj v slovenčine. Nové znenia sú v tabuľke vyššie (pôvodné znenie je v zátvorke). Preklady do cs, pl, en, de a hu napísal agent a čakajú na kontrolu rodenými hovorcami spolu s nálezom 176. V cs sa tri texty, ktoré sa po slovensky a po česky píšu rovnako („Karta neexistuje.“, „Vybraná karta neexistuje.“ a „Jednotka praxe je povinná.“), napísali prirodzene inak („Tato karta neexistuje.“, „Zvolená karta neexistuje.“ a „Jednotku praxe je nutné zadat.“), takže do `allowlist.json` nepribudla žiadna výnimka.
