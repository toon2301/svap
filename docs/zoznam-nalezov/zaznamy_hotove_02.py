# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=396, vetva='K71', pr='#355', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K71, PR čaká na otvorenie; commit `70c46bd2`; čaká na zlúčenie a ručný test). HLÁSENIE: agent pri mapovaní 3. '
              'oblasti nálezu 385 (K71, 2. 12. 2026). PRÍČINA: spracovanie fotiek ponúk ukladá `rejected_reason` po anglicky a '
              '`ImageWithStatusOverlay.tsx` ho ukázal bez prekladu. OPRAVA: overlay prekladá dôvod cez `translateImageRejection` '
              '(rovnaký spôsob ako fotky v Nástenke), obe anglické vety sú medzi jeho aliasmi (`feedImageRejection.ts`); neznámy text '
              'ukáže všeobecnú hlášku, nikdy surový text. OVERENIE: nové súbory `feedImageRejection.test.ts` (17 testov) a '
              '`ImageWithStatusOverlay.rejection.test.tsx` (6 testov, na pôvodnom kóde padajú 4); zásahy do kódu (surový dôvod, '
              'chýbajúci alias, zámena aliasov) všetky zachytené; tsc prešiel, ESLint nenašiel v upravených súboroch žiadny nový '
              'nález a celý Jest (794 sád a 12 988 testov) prešiel. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #355, 2. 12. 2026 o 19:04 UTC, merge `ff0da502`).'
              ' RUČNÝ TEST MAJITEĽA (2. 12. 2026): prešiel. Podľa správy majiteľa z 2. 12. 2026 (ručné testy K71: 100 % úspešné).'),
    dict(n=397, vetva='K71', pr='#355', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K71, PR čaká na otvorenie; commit `588df2ad`; čaká na zlúčenie a ručný test). HLÁSENIE: agent pri mapovaní 3. '
              'oblasti nálezu 385 (K71, 2. 12. 2026). PRÍČINA: `offerImageUpload.ts` hádzal anglické `Error` a výpadok siete pri '
              '`fetch` nezachytával, `getOfferImageUploadErrorMessage` ukázala ich `message`. OPRAVA: nový '
              '`lib/offerImageUploadError.ts` (označenie `offerImageTransportError`), tri miesta v `offerImageUpload.ts` hádžu '
              'označenú chybu a `fetch` je v `try`; toast ukáže `skills.imageUploadFailed`. OVERENIE: nové súbory '
              '`offerImageUpload.apiErrors.test.ts` (15 testov) a `offerSaveErrors.apiErrors.test.ts` (15 testov, z toho 5 o chybách '
              'mimo servera); zásahy do kódu (označenie, výpadok siete, stav úložiska, návrat k pôvodnej hláške) všetky zachytené; '
              'tsc prešiel, ESLint nenašiel v upravených súboroch žiadny nový nález a celý Jest (794 sád a 12 988 testov) prešiel. '
              'Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #355, 2. 12. 2026 o 19:04 UTC, merge `ff0da502`).'
              ' RUČNÝ TEST MAJITEĽA (2. 12. 2026): prešiel. Podľa správy majiteľa z 2. 12. 2026 (ručné testy K71: 100 % úspešné).'),
    dict(n=398, vetva='K71', pr='#355', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K71, PR čaká na otvorenie; commit `ceecbd5d`; čaká na zlúčenie a ručný test). HLÁSENIE: agent pri mapovaní 3. '
              'oblasti nálezu 385 (K71, 2. 12. 2026). PRÍČINA: `extractApiErrorMessage` v `usePortfolioImageUploadQueue.ts` vrátila '
              'každé telo odpovede, ktoré je text (XML úložiska, HTML brány). OPRAVA: telo, ktoré nie je JSON, sa neukáže; ide '
              '`portfolio.photoUploadFailed`. OVERENIE: nový súbor `usePortfolioImageUploadQueue.uploadErrors.test.tsx` (7 testov, na '
              'pôvodnom kóde padajú 2); zásah do kódu (návrat riadku s textom) zachytený; tsc prešiel, ESLint nenašiel v upravených '
              'súboroch žiadny nový nález a celý Jest (794 sád a 12 988 testov) prešiel. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #355, 2. 12. 2026 o 19:04 UTC, merge `ff0da502`).'
              ' RUČNÝ TEST MAJITEĽA (2. 12. 2026): prešiel. Podľa správy majiteľa z 2. 12. 2026 (ručné testy K71: 100 % úspešné).'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
