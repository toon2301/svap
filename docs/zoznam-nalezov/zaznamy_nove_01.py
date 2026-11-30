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
    dict(n=386, bucket=P, imp=S_, eff=EM, pkg='Vyhľadávanie a Sledovania',
         kratko='hľadanie nenájde ponuku podľa preloženého názvu kategórie alebo podkategórie (v angličtine `loy` nenájde „Loyalty '
                'programs“, kým `ver` ju nájde)',
         what='Ručný test majiteľa po K66 (30. 11. 2026, počítač, jazyk rozhrania angličtina, krajina CZ, odpoveď servera 200): '
              'hľadanie `loy` nenájde ponuku „Loyalty programs“, kým hľadanie `ver` ju nájde a ukáže po anglicky. DÔKAZ čítaním kódu: '
              'frontend posiela zadaný text serveru bez zmeny '
              '(`frontend/src/components/dashboard/modules/search/hooks/useSearchApi.tsx:156-161`, parameter `q`); server z neho '
              'urobí slová a synonymá hľadá podľa celého slova, nie podľa jeho začiatku '
              '(`backend/accounts/views/dashboard_views/search.py:211-228`) a slová porovná s poľami ponuky vrátane `category` a '
              '`subcategory` (`backend/accounts/views/search_query_builders.py:87-116`), v ktorých je uložený slovenský názov '
              '(„Vernostné programy“). Názov v jazyku rozhrania vzniká až pri zobrazení z prekladov vo frontende (`messages/*.json`, '
              'oprava 384 v K66), takže server o ňom nevie. Dotýka sa jazykov, v ktorých sa preložený názov líši od slovenského.',
         note='NEJASNÉ: spôsob opravy a zaradenie rozhoduje majiteľ (R90). Odporúčanie: PRED NASADENÍM (jazyky štartu, viditeľné v '
              'jazyku rozhrania), dopad stredný, zložitosť M, spôsob A z R90 (frontend doplní k výrazu slovenské názvy katalógu, '
              'ktorých preklad v jazyku rozhrania výraz obsahuje; server sa nemení). Krok 12 manuálu žiadal len zobrazenie názvu '
              'ponuky v jazyku rozhrania, nie hľadanie podľa neho, takže ide o novú požiadavku, nie o zlyhanie kroku (verdikt testu '
              'dáva majiteľ). NEOVERENÉ: či to rovnako platí pre kategórie (server porovnáva aj pole `category`; zobrazenie '
              'preloženej kategórie vo výsledkoch som nekontroloval), ako sa správa výraz s diakritikou a viac slovami a čo si uložia '
              '„Posledné vyhľadávania“. Odhad M.',
         dec='ROZHODNUTIE R90', src='ručný test majiteľa po K66 (30. 11. 2026)'),
    dict(n=387, bucket=P, imp=S_, eff=ES, pkg='Preklady a hlášky',
         kratko='označenie „Ty:“ pred náhľadom vlastnej správy v zozname konverzácií je v každom jazyku slovenské (v angličtine má byť '
                '„You:“, v nemčine „Du:“)',
         what='Ručný test majiteľa po K66 (30. 11. 2026, počítač): v zozname konverzácií v Správach zostáva pred náhľadom vlastnej '
              'odoslanej správy označenie „Ty:“ bez ohľadu na jazyk rozhrania (v angličtine má byť „You:“, v nemčine „Du:“). DÔKAZ: '
              '`frontend/src/components/dashboard/modules/messages/ConversationsListRow.tsx:59`: ``? `Ty: ${rawPreview}` `` je '
              'napísané napevno po slovensky, kým ostatné texty toho istého riadku idú cez `t(...)` (riadky 35 až 55, napr. '
              '`messages.deletedPreviewSelf` a `messages.imageOnlyPreview`); kľúč pre „Ty:“ v `frontend/messages/*.json` nie je a iné '
              'miesto s týmto textom v súboroch `.ts` a `.tsx` pod `frontend/src` nie je.',
         note='JASNÉ. Oprava: nový kľúč (napr. `messages.ownMessagePrefix`) v šiestich katalógoch (návrh: sk „Ty:“, cs „Ty:“, pl '
              '„Ty:“, en „You:“, de „Du:“, hu „Te:“; znenie potvrdí rodený hovorca spolu s kontrolou prekladov v 176) a použitie cez '
              '`t(...)` v `ConversationsListRow.tsx` (202 riadkov); test v novom súbore pre všetkých šesť jazykov so zásahom do kódu. '
              'Súvisí s 176 (pevné slovenské texty v kóde), no 176 čaká na rozhodnutia R88 a R89, preto je to samostatný nález. Krok '
              '12 manuálu uvádza v zozname konverzácií texty v jazyku rozhrania, takže ide o zabudnutý text z 176, nie o novú '
              'požiadavku (verdikt testu dáva majiteľ). Dopad stredný (viditeľný text v jazyku štartu), zložitosť S. NEOVERENÉ: či '
              'iné zobrazenia zoznamu (mobil, panel) skladajú „Ty:“ inak; hľadanie v `.ts` a `.tsx` iné miesto nenašlo. Odhad S.',
         dec=None, src='ručný test majiteľa po K66 (30. 11. 2026)'),
]
