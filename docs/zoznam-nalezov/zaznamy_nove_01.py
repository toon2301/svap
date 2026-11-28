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
    dict(n=383, bucket=P, imp=N, eff=ES, pkg='Preklady a hlášky',
         kratko='tri české tvary v slovenskom zdroji názvov podkategórií („Daně a daňové poradenstvo“, „Věrnostné programy“, „… skříně '
                '…“); jedna hodnota je skopírovaná aj do `pl.json`',
         what='V slovenských názvoch podkategórií zručností sú tri hodnoty s českými písmenami ě, ř a ů: „Daně a daňové poradenstvo“ '
              '(`constants/skillsCategories/finance-law.ts:11`, `sk.json:3138`, kľúč '
              '`skillsCatalog.subcategories.financne-a-pravne-poradenstvo.dane-a-danove-poradenstvo`), „Věrnostné programy“ '
              '(`marketing.ts:131`, `sk.json:2285`) a „Výroba kovových nábytkových prvkov (skříně, regály)“ (`crafts.ts:81`, '
              '`sk.json:1763`). Slovensky: „Dane a daňové poradenstvo“, „Vernostné programy“, „Výroba kovových nábytkových prvkov '
              '(skrine, regály)“. Prvá hodnota je skopírovaná aj do `pl.json:3138` (slovenská kópia v poľštine, patrí do 176). DÔKAZ '
              '(mapovanie K63, skript nad `messages/sk.json`): hľadanie písmen ě, ř a ů vo všetkých hodnotách nájde práve tieto 3; v '
              'konštantách sú rovnaké tvary. Dopad: slovenský používateľ vidí české písmená v troch názvoch podkategórií.',
         note='NEJASNÉ (najprv overiť, ako sa názov podkategórie ukladá a porovnáva): `OfferedSkill.subcategory` '
              '(`accounts/models/skills.py:17`) aj Sledovania ponúk (`accounts/models/offer_watches.py:42`) ukladajú názov ako text a '
              'preklad sa hľadá cez `slugifyLabel` uloženého názvu (`SkillsDesktopSection.tsx:100`, `SkillDescriptionModal.tsx:68`), '
              'takže pri oprave treba overiť, či sa nikde (hľadanie, zhoda so Sledovaním) nepoužije rovnosť textu so starým tvarom; '
              'ak áno, ponechať starý tvar ako alias alebo upraviť dáta. Zdroj `sk.json` ostáva v zhode s konštantami, ktoré ho '
              'napĺňajú (neoverené, či sa `scripts/generateSkillsI18n.js` dnes spúšťa). Rýchla kontrola slovenských tvarov majiteľom. '
              'Dopad na E2E: žiadny (`grep` v `frontend/e2e` tieto názvy nenašiel; E2E patrí Codexovi). Odhad: nízky · S. '
              'Doplnok 28. 11. 2026 (K66, kolo 2 skúšky, agent; čítanie kódu a pomocné overenia v kópii mimo repozitára, nič sa '
              'nemenilo): ZMAPOVANÉ. NÁZOV JE IDENTIFIKÁTOR, NIE LEN ŠTÍTOK: ukladá sa ako text v `OfferedSkill.subcategory` '
              '(`accounts/models/skills.py:17`, unikátne obmedzenie `unique_user_skill_category_type`), '
              '`DashboardSkillSearchProjection.subcategory` (`skills.py:174`), `OfferWatch.subcategory` (`offer_watches.py:42`, '
              'obmedzenie `acc_watch_unique_filters`) a ako snímka názvu pri zdieľaní (`feed_posts/sharing.py:228`); backend nemá '
              'zoznam názvov ani ich kontrolu (hľadanie v `backend`), názvy prichádzajú len z konštánt vo frontende. PRESNÁ ZHODA '
              'TEXTU: Sledovania párujú karty rovnosťou (`offer_watch_matching.py:44,110`), odporúčania tiež '
              '(`recommendations.py:174-191`) a frontend overuje výber Sledovania voči konštantám (`offerWatchDraft.ts:32-35,76,124`, '
              'chyba `invalid_selection`). PREKLAD: kľúč v `skillsCatalog` je `slugifyLabel` názvu (bez diakritiky), takže starý aj '
              'opravený pravopis dávajú ten istý kľúč (overené v Node pre všetky tri názvy); oprava hodnoty v `sk.json` teda zmení '
              'zobrazenie všade, kde sa názov prekladá cez `t()` (desať súborov, napr. `ProfileOfferCard.tsx:128-137`, '
              '`SkillsDesktopSection.tsx:100`); osem súborov ukazuje uložený text priamo (nález 384). `scripts/generateSkillsI18n.js` '
              'dopĺňa len chýbajúce kľúče (pôvodným slovenským názvom) a existujúce neprepisuje, takže úprava `sk.json` je stabilná; '
              'v `package.json` nie je. Názvy nie sú v testoch ani v E2E (hľadanie v celom repozitári mimo `docs/`). MOŽNOSTI: A len '
              'zobrazenie (tri hodnoty v `sk.json`, S, bez rizika pre dáta); B premenovanie identifikátorov (konštanty, `sk.json`, '
              'dátová migrácia v troch tabuľkách; M až L; stredné riziko: presná zhoda, unikátne obmedzenia, staré klienty, snímky v '
              'starých príspevkoch ostanú); C ponechať. ODPORÚČANIE: A, s komentárom v konštantách, že názov je uložený '
              'identifikátor; B len ak má mať aj uložený názov slovenský pravopis. POČET ZASIAHNUTÝCH RIADKOV v produkcii nepoznám '
              '(nemám prístup k dátam): dopyt len na čítanie z Django shellu: `OfferedSkill`, `OfferWatch` (`accounts.models`) a '
              '`DashboardSkillSearchProjection` (`accounts.models.skills`) s filtrom `subcategory__in` na tri názvy a `.count()`. '
              'ČAKÁ NA MAJITEĽA: R87 (i); vedľajší nález 384.',
         dec=None, src='mapovanie K63 (kolega, PR #344; agent ho neoveroval)'),
    dict(n=384, bucket=P, imp=S_, eff=EM, pkg='Preklady a hlášky',
         kratko='názov podkategórie sa v Žiadostiach, vo výsledkoch vyhľadávania a na mobilnej obrazovke opisu ukazuje surový uložený '
                'text (slovensky) namiesto prekladu z `skillsCatalog`',
         what='Karta ponuky a zoznamy zručností prekladajú názov podkategórie cez '
              '`t("skillsCatalog.subcategories.<kategória>.<podkategória>", uložený názov)` (kľúč z `slugifyLabel`: '
              '`ProfileOfferCard.tsx:128-137`, `ProfileOfferCardMobile.tsx:84-88`, `ChatOfferPreviewCard.tsx:26-30`, '
              '`offerSharePreview.ts:12-18`, `SkillsDesktopSection.tsx:100`, `SkillDescriptionModal.tsx:68`), no osem súborov ukazuje '
              'uložený text priamo: žiadosti `requests/RequestSummaryCard.tsx:162,498`, `RequestDetailModal.tsx:139,424`, '
              '`RequestMobileCard.tsx:85,201` a `RequestProposalPreview.tsx:27`, výsledky vyhľadávania (ľudia) '
              '`search/components/SearchResults.tsx:95,310`, mobilná obrazovka opisu `skills/SkillsDescriptionMobileLayout.tsx:68-72` '
              '(kategória aj podkategória), `profile/HelpRequestModal.tsx:187,211,280` a `profile/PortfolioRelatedOfferCard.tsx:16`. '
              'Uložený text je slovenský (`OfferedSkill.subcategory`, backend ho neprekladá), takže pri rozhraní v inom jazyku sa na '
              'týchto miestach ukáže slovenský názov (a pri troch názvoch s českými tvarmi, nález 383, aj české písmená). DÔKAZ '
              '(mapovanie 383, K66, čítanie kódu): v ôsmich súboroch nie je výskyt `skillsCatalog` ani `slugifyLabel` (hľadanie v '
              'súboroch), na rozdiel od desiatich súborov, ktoré názov prekladajú; nespúšťané.',
         note='JASNÉ pre šesť súborov pod limitom (`SearchResults.tsx` 391 r., `SkillsDescriptionMobileLayout.tsx` 445, '
              '`RequestMobileCard.tsx` 210, `RequestProposalPreview.tsx` 83, `HelpRequestModal.tsx` 392, '
              '`PortfolioRelatedOfferCard.tsx` 33); `RequestSummaryCard.tsx` (683 r.) a `RequestDetailModal.tsx` (587 r.) sú nad '
              'limitom a čakajú na výnimku (R87 (ii)). Návrh: jeden pomocník v novom súbore (napr. `skills/subcategoryLabel.ts`: `(t, '
              'category, subcategory)` vráti preložený názov s uloženým textom ako náhradou, rovnaká logika ako v '
              '`ProfileOfferCard.tsx:128-137`, ktorá sa dnes opakuje inline aspoň v šiestich súboroch), jeho použitie na uvedených '
              'miestach a nový súbor testov (pred opravou padá: v anglickom rozhraní sa ukáže slovenský názov). Súvisí s 176: kým má '
              'katalóg v nemčine slovenské hodnoty (asi 230 zo 305), nemeckí používatelia po oprave neuvidia zmenu; v cs, pl, en a hu '
              'sa názvy preložia hneď. Súvisí s 383 (po oprave `sk.json` sa v slovenčine ukážu opravené názvy aj na týchto miestach). '
              'Dopad na E2E: neoverené; `support/search-panel-matching.ts:48` a `support/search-mobile-cards.ts:53` porovnávajú názvy '
              'z API s textom na stránke, špecy v slovenčine by nemali byť dotknuté, v inom jazyku áno (E2E patrí Codexovi). Odhad: '
              'stredný · M.',
         dec='ROZHODNUTIE R87', src='mapovanie 383 (kolo 2 skúšky, vetva K66)'),
]
