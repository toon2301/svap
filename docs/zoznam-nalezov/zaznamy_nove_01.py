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
              'WebSocket). Odhad: stredný · L.',
         dec='ROZHODNUTIE R85', src='rozhodnutie majiteľa R85 (iv), 29. 11. 2026; sonda K63 a sken backendu K66'),
    dict(n=388, bucket=P, imp=S_, eff=EM, pkg='Vyhľadávanie a Sledovania',
         kratko='stránka výsledkov `/search` („Zobraziť všetko“) hľadá len podľa uloženého názvu, takže po oprave 386 výsledky z panela '
                'tam v angličtine zmiznú',
         what='Po oprave 386 (K67) nájde panel hľadania pri jazyku rozhrania inom než slovenčina ponuky podľa preloženého názvu '
              'kategórie a podkategórie. Tlačidlo „Zobraziť všetko“ však otvorí `/search?q=…` '
              '(`frontend/src/components/dashboard/modules/search/components/SearchResults.tsx:82`) a stránka výsledkov posiela '
              'serveru len text bez názvov katalógu (`frontend/src/app/search/page.tsx:182-193`, endpoint `/auth/search/`; globálna '
              'časť `search_global.py:218-222`). Server porovnáva pole `category`, `subcategory`, `description`, '
              '`detailed_description` a `tags` (`backend/accounts/views/search.py:117-124`), teda uložený názov, takže `loy` v '
              'angličtine na tejto stránke „Loyalty programs“ nenájde. DÔKAZ: čítanie kódu; rovnaká príčina ako pri 386. Súbor '
              '`page.tsx` má 649 riadkov (pravidlo 500 riadkov).',
         note='JASNÉ technicky, rozhoduje majiteľ (R92: výnimka z pravidla 500 riadkov alebo najprv delenie súboru). Návrh: rovnaký '
              'pomocník `findCatalogSearchNames` a rovnaký voliteľný parameter `catalog_names` (presné porovnanie len s poľami '
              '`category` a `subcategory`, kontrola parametra, relevancia ako pri textovej zhode) v `search.py` a `search_global.py`; '
              'vo frontende asi 3 až 4 riadky v `page.tsx`. PRED, dopad stredný (viditeľný rozdiel medzi panelom a stránkou '
              'výsledkov), zložitosť M. NEOVERENÉ: ako sa správa globálna časť (používatelia a ponuky) a stránkovanie pri doplnených '
              'názvoch.',
         dec='ROZHODNUTIE R92', src='overenie nálezu 386 vo vetve K67 (30. 11. 2026)'),
]
