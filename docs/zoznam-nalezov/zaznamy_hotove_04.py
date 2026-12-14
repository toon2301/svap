# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=422, vetva='K84', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K84, PR čaká na otvorenie; commit `68a01b7e`). Zmazané (súhlas majiteľa 14. 12. 2026, R118): '
              '`frontend/src/hooks/useErrorHandler.ts` (94 r., hook `useErrorHandler`) aj jeho test '
              '`frontend/src/hooks/__tests__/useErrorHandler.test.ts` (168 r.); odstránený aj preexport v `hooks/index.ts` a riadok '
              'vylúčenia z pokrytia `\'!src/hooks/useErrorHandler.ts\'` v `jest.config.js`. OVERENIE: v `frontend/src` ani '
              '`frontend/e2e` nie je okrem vlastnej definície, testu a barelu žiadny výskyt názvu `useErrorHandler`; `tsc`, `eslint`, '
              'celý frontend (854 súborov, 15 065 testov) a produkčný build (`next build`) prešli čisto. Správanie aplikácie sa '
              'nemení. Pri overovaní sa našiel zvyšok z K83: riadok `\'!src/hooks/useApi.ts\'` v `jest.config.js` (súbor zmazal nález '
              '420) ostal; nemenené, zapísané v náleze 426. Podrobnosti sú v karte K84, časť 2. Dopad na E2E: žiadny.'),
    dict(n=423, vetva='K84', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K84, PR čaká na otvorenie; commit `0e666cb6`). `DraftConversationDetail.tsx`: za skutočný zákaz písania sa pri '
              'otvorení konverzácie berie už len stav 404 alebo kód `recipient_unavailable`; stav 403 (jediný zdroj je ochrana CSRF) '
              'je dočasné zlyhanie, takže trvalá veta aj oznámenie ukážu vetu „Nepodarilo sa otvoriť konverzáciu. Skúste to znova.“ '
              'namiesto vety o zákaze (možnosť A, schválil majiteľ 14. 12. 2026, R118). Súbor má 540 riadkov (bol 541, počet sa '
              'nezvýšil; výnimka z pravidla 500 riadkov schválená v R118). OVERENIE: nový súbor testov '
              '`DraftConversationDetail.chyba403.test.tsx` (10 testov, skutočný `LanguageProvider` v sk aj en, skutočné pomocníky '
              'chýb, telá chýb ako zo servera: obyčajný text ochrany CSRF a obálka z `custom_exception_handler`); na pôvodnom kóde '
              'padá 6 z 10 testov, po oprave prechádza všetkých 10; 5 zámerných zásahov do kódu zachytil vždy. Celý frontend (854 '
              'súborov, 15 065 testov), `tsc`, `eslint` a produkčný build prešli. Rovnaký vzor inde: `getMessagingErrorMessage` '
              '(`messagingApi.ts`) berie 403 ako nedostupnosť aj pre ostatné akcie správ; nemenené, zapísané ako nález 425. Pri '
              'overovaní sa našiel aj nález 424 (oznámenie pri skutočnom zákaze ukáže všeobecnú vetu servera). RUČNE SA NEDÁ OVERIŤ: '
              '403 pri otvorení konverzácie prichádza len z ochrany CSRF, ktorú ručne nevyvoláš; kryjú ho automatické testy (krok 33 '
              'manuálu to uvádza). Podrobnosti sú v karte K84, časť 3. Dopad na E2E: žiadny.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
