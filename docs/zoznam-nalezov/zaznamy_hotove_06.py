# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=464, vetva='K96', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K96; commit d5c38d04). `logout_view` nevyžaduje prístupový token (`authentication_classes([])`, `AllowAny`): '
              'totožnosť sa berie len z platnej refresh cookie, cookies sa zmažú vždy, CSRF stráži `EnforceCSRFMiddleware`, počet '
              'požiadaviek sa neobmedzuje; bez cookie vráti 200 (predtým 401, upravené očakávanie v `test_auth_session_contract.py`). '
              'OVERENIE: 5 nových testov v `test_logout_expired_access.py` (vypršaný prístupový token, bez CSRF 403, bez cookies 200, '
              'neplatné telo) so zapojením ako v produkcii, skúšobné pokazenia zachytené, celé sady pytest prešli; Chromium na '
              'lokálnom produkčnom builde: bez cookie `access_token` odhlásenie 200, cookies zmazané a po obnovení stránky '
              '`/api/auth/me/` 401. NEOVERENÉ: Railway a skutočný iPhone. Dopad na E2E: žiadny známy (`googleLoginAudit.ts` očakáva '
              'pri odhlásení s platnou reláciou 200 ako doteraz).'),
    dict(n=465, vetva='K96', pr=None, zlucene=False,
         text='HOTOVÉ (K96; commity 895ea6b1 a 8e83e1c3). `anonymize_user` zmaže odbery push účtu v existujúcej transakcii, pod '
              'zámkom, ktorý už drží, a výber na doručenie vyžaduje `user__is_active=True`; pri deaktivácii sa riadky nemažú, takže '
              'po opätovnej aktivácii sa doručovanie obnoví. Bez migrácie. OVERENIE: 4 nové testy v `test_push_account_state.py` '
              '(anonymizácia, deaktivácia cez `save()` aj `update()`, odber iného účtu ostane), skúšobné pokazenie zachytené, celé '
              'sady pytest na SQLite aj PostgreSQL 16 prešli. Druhý commit: priame mazanie namiesto pomocníka, lebo celá sada '
              'odhalila dvojité zamknutie používateľa (`test_account_deletion_share_race.py`). NEOVERENÉ: doručenie cez skutočnú push '
              'službu. Mimo nálezu ostáva: správu zmazanému účtu možno stále poslať (201). Ručný test sa nevyžaduje (pri bežnom '
              'používaní nie je viditeľný rozdiel).'),
    dict(n=459, vetva='K96', pr=None, zlucene=False, rucny_test='caka',
         text='HOTOVÉ (K96; commity bf4e7907, b7e058c9, a63c11de, 4a70e14c, 3563caf2, 101eaea8 a c5a6f205). Koreňová príčina: odber push patril '
              'prehliadaču, nie účtu, a odhlásenie ani obnova hesla ho nemazali. OPRAVA (návrh po dvoch kontrolách R136, rozhodnutia '
              'R147 a R148): (1) server registruje len s platnou reláciou (nové povinné `expected_user_id`, platná refresh cookie '
              'toho istého účtu; kontrola aj zápis pod zámkom riadka používateľa, inak 403 `push_session_mismatch`); (2) odhlásenie '
              'zmaže odber tohto zariadenia podľa `push_endpoint`, obnova hesla všetky odbery účtu, pod tým istým zámkom; (3) '
              'frontend pred odhlásením zruší odber prehliadača (každé čakanie najviac 2,5 s), súhlas si pamätá pre účet '
              'v zariadení, po prihlásení aktivované zariadenie obnoví aj bez Nastavení (najviac 3 pokusy, pri `online`) a '
              'neaktivovanému účtu v Nastaveniach ponúkne kartu s tlačidlom „Potvrdiť upozornenia“ (6 jazykov, text podľa R149); (4) doručovanie prežije odber '
              'zmazaný počas odosielania (`QuerySet.update()`; predtým `DatabaseError` zastavil push ďalším zariadeniam). ZMENA '
              'OPROTI NÁVRHU: namiesto dvojitej kontroly s kompenzačným zmazaním zámok riadka, lebo kompenzácia by mohla zmazať '
              'novšiu platnú registráciu (test). OVERENIE a NEOVERENÉ: karta K96, časť 9. Dôsledky: existujúci používatelia musia raz '
              'ťuknúť na „Potvrdiť upozornenia“ (karta sa ukáže aj tým, komu push doteraz chodí); starý načítaný frontend sa '
              'do obnovenia stránky nezaregistruje (400); vypršanie relácie bez odhlásenia odber neruší (nález 463). Po recenzii PR '
              '#380 (commity cf34dedb a be847f7d, karta K96, časť 9.6): zrušenie, ktoré presiahne limit odhlásenia, odber ďalšieho '
              'účtu nezruší a ďalšia registrácia ho najprv dokončí; automatická registrácia sa po zrušení súhlasu zastaví. Dopad '
              'na E2E: žiadny známy.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
]
