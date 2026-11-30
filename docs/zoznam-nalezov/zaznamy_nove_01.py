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
    dict(n=389, bucket=P, imp=S_, eff=EM, pkg='Vyhľadávanie a Sledovania',
         kratko='hľadanie viacerých slov v dashboarde: každé slovo sa hľadá samostatne (ALEBO), takže k ponuke „Loyalty programs“ '
                'pribudne pri `loyalty prog` aj nesúvisiaca „Embedded systems programming“',
         what='Ručný test majiteľa po K67 (30. 11. 2026, počítač aj mobil, anglické rozhranie): pri hľadaní `loyalty prog` a `prog '
              'loyalty` sa v dashboarde okrem ponuky „Loyalty programs“ ukáže aj nesúvisiaca ponuka „Embedded systems programming“; '
              'poradie slov nehrá rolu a `loyalty xyz` nevráti nič. PRÍČINA (agent, 30. 11. 2026, čítanie kódu a reprodukcia dočasným '
              'testom v kópii mimo repozitára, vymyslené ponuky): dashboardové hľadanie `/auth/dashboard/search/` rozdelí výraz na '
              'slová a každé slovo hľadá ako samostatnú alternatívu ALEBO (`dashboard_views/search.py:228-245`: množina '
              '`skill_terms`; `search_query_builders.py:176-202`: `skill_query |= …` pre každé slovo v kategórii, podkategórii, '
              'popisoch, štítkoch a mieste). Slovo „prog“ preto samo vyhovie ako podreťazec dvom uloženým názvom podkategórie: '
              '„Embedded systems programming“ (v katalógu je uložený po anglicky, `frontend/src/constants/skillsCategories/it.ts:6`) '
              'aj „Věrnostné programy“. Názov katalógu (`catalog_names`, K67: `catalogSearchNames.ts:80-88`, každé zadané slovo musí '
              'byť začiatkom slova toho istého názvu) nájde len „Loyalty programs“; nesúvisiacu ponuku pridáva slovo „prog“ samo. '
              'Slovo „loyalty“ samo nevyhovie žiadnej ponuke (uložený názov je slovenský) a „xyz“ tiež nie, preto `loyalty xyz` nič '
              'nevráti. REPRODUKCIA (dashboard, dve ponuky: podkategórie „Věrnostné programy“ a „Embedded systems programming“): '
              '`loyalty prog` s `catalog_names` vráti obe ponuky, `prog loyalty` obe, `loyalty prog` aj bez `catalog_names` obe, '
              '`prog` obe, `loyalty` žiadnu, `loyalty xyz` žiadnu, `loyalty programs` s `catalog_names` len „Věrnostné programy“. '
              'Verejné hľadanie (`/auth/search/`: `search.py:129-136`; ponuky v `/auth/search/global/`: `search_global.py:221-229`) '
              'berie celý výraz ako jednu frázu, takže tam `loyalty prog` s `catalog_names` vráti len „Věrnostné programy“, bez '
              '`catalog_names` nič a `prog` obe: obe hľadania sa správajú rozdielne. Správanie „každé slovo osobitne“ v dashboarde tu '
              'bolo vždy a nie je to chyba K67 (zdokumentované v `test_search_catalog_names.py`: slová pripojené k `q` server hľadá '
              'ako alternatívy; aj pred K67 by `loyalty prog` našlo obe ponuky, lebo „prog“ je v oboch uložených názvoch); K67 '
              'doplnil len názvy katalógu pre iné než slovenské rozhranie.',
         note='NEJASNÉ (rozhodnutie majiteľa: podľa R93 sa na ňom majiteľ opýta, keď príde rad na tento nález; kód sa dovtedy '
              'nemení). Možnosti pre viacslovný výraz v dashboarde: (a) všetky slová musia vyhovieť (A medzi slovami, ALEBO medzi '
              'poľami a synonymami jedného slova zo `SMART_KEYWORD_GROUPS`), takže spresnenie výrazu výsledky zúži; zodpovedá '
              'očakávaniu majiteľa a K67 už pre názvy katalógu pracuje takto; zmení výsledky každého viacslovného dopytu (aj hľadanie '
              'používateľov `user_terms`, `dashboard_views/search.py:247-251` a `361-372`), preto ručný test; (b) ponechať ALEBO a '
              'nesúvisiace ponuky len zoradiť nižšie podľa relevancie (relevancia je v `search_query_builders.py:297-308`: '
              'zhoda celého výrazu v kategórii alebo podkategórii a zhoda názvu z katalógu majú 3, zhoda v štítkoch má 2, '
              'v mieste alebo okrese 1, ostatné 0), no ukážu sa ďalej; (c) nechať a zosúladiť len opis. Odporúčanie agenta: (a) v '
              'dashboarde pre ponuky a po rozhodnutí aj pre používateľov; verejné hľadanie ostáva (už berie celý výraz). Rozsah: '
              '`search_query_builders.py` (370 riadkov), `dashboard_views/search.py` (474 riadkov) a nový súbor backendových testov, '
              'bez zmeny frontendu; súbory sú pod 500 riadkov. Odhad: stredný · M.',
         dec=None, src='ručný test majiteľa po K67 (30. 11. 2026); agent: čítanie kódu a reprodukcia dočasným testom v kópii mimo repozitára'),
]
