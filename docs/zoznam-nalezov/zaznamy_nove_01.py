# -*- coding: utf-8 -*-
"""Nové otvorené nálezy zapísané skriptom `zapis.py novy` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `polozky_nove_k60.py`. Po oprave sa nález odstráni odtiaľto (`zapis.py hotove`) a zapíše do `zaznamy_hotove_NN.py`.
"""

from konstanty import A, EL, EM, ES, H, N, P, S_, V  # noqa: F401

NEW_ITEMS_ZAZNAMY = [
    dict(n=382, bucket=P, imp=S_, eff=ES, pkg='Preklady a hlášky',
         kratko='kľúče `skills.experience.oneYear` a `skills.experience.years` `t()` nikdy nenájde (bodka v názve kľúča): dĺžka praxe '
                'na obrazovke recenzií je vo všetkých jazykoch slovenská',
         what='Kľúče `skills.experience.oneYear` a `skills.experience.years` sú vo všetkých šiestich `messages/*.json` uložené s '
              'bodkou v názve (`"experience.oneYear"` a `"experience.years"`, `sk.json:623-624`) vedľa reťazca `skills.experience` '
              '(„Prax:“, `sk.json:802`), takže cesta `skills` → `experience` → `years` v `t()` (`LanguageContext.tsx`, `getByPath`) '
              'vedie do reťazca a `t()` vráti vždy náhradný text z kódu. Volanie `OfferReviewsView.tsx:412-414` (683 riadkov) ho má '
              'slovenský (`1 rok`, `N roky`, `N rokov`) a zobrazí ho `OfferReviewsDesktop.tsx:197`, takže sa dĺžka praxe ponuky na '
              'obrazovke recenzií na počítači ukáže po slovensky v každom jazyku. DÔKAZ (mapovanie K63, sonda v kópii mimo '
              'repozitára): Jest sonda so skutočným `LanguageProvider` (6 jazykov, 6 testov) vráti pri oboch kľúčoch vždy náhradný '
              'text a skript nad JSON nájde práve tieto 2 z 4 433 kľúčov ako nedosiahnuteľné v každom zo 6 súborov. CI to nezachytí: '
              '`flattenTranslationKeys` (`validate-used-translation-keys.ts:18-39`) aj `collectNestedKeys` '
              '(`check-missing-translations.ts:14-34`) spájajú cestu bodkou. Ďalšia chyba na tom istom mieste: aj keby sa kľúč '
              'našiel, kód nedosadí počet (`{{count}}` by ostal v texte, na rozdiel od iných miest, ktoré volajú `replace` na '
              '`{{count}}`).',
         note='NEJASNÉ len pre výnimku z pravidla 500 riadkov (R85 (ii)); inak je oprava jasná. Dôležitosť: viditeľné v každom jazyku '
              'okrem slovenčiny; preklady z `karty/K63_preklady.md` pre tieto kľúče (en 2, cs 1) sa neprejavia, kým sa kľúče '
              'neopravia. Oprava: nové kľúče bez bodky v názve s tvarmi podľa pravidiel množného čísla jazyka (`Intl.PluralRules`: sk a cs 1, 2 až 4 a ostatné '
              'vrátane 0 a 22; pl 1, počet končiaci na 2 až 4 okrem 12 až 14 (napr. 22) a ostatné (napr. 5, 12 a 25); en a de 1 a '
              'ostatné; hu jeden tvar) a dosadením počtu: sk rok, roky, rokov; cs rok, roky, let; pl rok, lata, lat; en year, years; '
              'de Jahr, Jahre; hu év; volanie v '
              '`OfferReviewsView.tsx:412-414` (683 r., nad limitom: výnimka na 3 až 5 riadkov alebo najprv delenie), nový súbor '
              'testov (pred opravou padá: `t()` vráti náhradný text) a poistka v kontrole kvality prekladov (kľúč nedosiahnuteľný cez '
              '`t()`, krok 2 plánu pri 176). Dopad na E2E: žiadny (`grep` v `frontend/e2e` nenašiel text o dĺžke praxe; E2E patrí '
              'Codexovi). Odhad: stredný · S (po výnimke). '
              'Doplnok 29. 11. 2026 (K66, agent): majiteľ 29. 11. 2026 v R85 (ii) schválil výnimku pre `OfferReviewsView.tsx` '
              'výhradne v rámci nálezu 176; oprava 382 je krok 3 plánu 176 a ide v jeho rámci (v commite sa uvedie počet riadkov pred '
              'a po).',
         dec='ROZHODNUTIE R85', src='mapovanie K63 (kolega, PR #344; agent ho neoveroval)'),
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
]
