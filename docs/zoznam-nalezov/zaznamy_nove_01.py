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
              'Codexovi). Odhad: stredný · S (po výnimke).',
         dec='ROZHODNUTIE R85', src='mapovanie K63 (kolega, PR #344; agent ho neoveroval)'),
]
