# -*- coding: utf-8 -*-
"""Hotové položky zapísané skriptom `zapis.py hotove` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `hotove_k59.py`: `dict(n=…, vetva='K64', pr='#345', zlucene=True, rucny_test='caka', text='HOTOVÉ …')`. Pole `rucny_test`
(`caka`, `prešiel`, `neprešiel`) sa vypĺňa, keď dávka vyžaduje ručný test; bez neho ručný test nie je požadovaný.
"""

DONE_SINCE_ZAZNAMY = [
    dict(n=185, vetva='K102', pr='#386', zlucene=True,
         text='HOTOVÉ (K102, čaká na zlúčenie; commit `29dae671` a `be97b14c`; R11, R167). OVERENIE: R1 až R10 z '
              '`SECURITY_AUDIT_REPORT.md` porovnané s dnešným kódom (tabuľka v karte K102, časť 13). Platné a neevidované riziká sú '
              'nálezy 500 (PRED, osobné údaje v auditnom logu), 501 a 502 (PO); ostatné sú opravené alebo bez praktického rizika. '
              'OPRAVA: správa zmazaná (ostáva v histórii gitu). Ručný test netreba. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #386, 31. 12. 2026 o 09:01 UTC, merge `00f4e76b`).'),
    dict(n=500, vetva='K103', pr='#387', zlucene=True,
         text='HOTOVÉ (K103, čaká na zlúčenie; commit `6e39a46e`; R171, kontrola R136). HLÁSENIE: pri zmene profilu šli do auditného '
              'logu staré aj nové hodnoty polí, pri neúspešnom overení e-mailu aj predpona tokenu. PRÍČINA: '
              '`accounts/views/profile.py` skladal dvojice staré/nové a `swaply/audit_logger.py` ich vyraďoval len podľa niekoľkých '
              'kľúčov. OPRAVA: `log_data_change` zapisuje len názvy polí (aj pri `DEBUG`), `profile.py` posiela len názvy a '
              '`log_email_verification_failed` token nedostáva vôbec. OVERENIE: nový test `test_audit_bez_osobnych_udajov.py` nad '
              'skutočnými riadkami loggera `audit`, 4 skúšobné pokazenia zachytené, celý backend na SQLite (3581 prešlo, 36 '
              'preskočených). NEOVERENÉ: logy na Railway. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #387, 1. 1. 2027 o 15:12 UTC, merge `cf059e21`).'),
    dict(n=507, vetva='K103', pr='#387', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K103, čaká na zlúčenie; commit `b087069a`). HLÁSENIE: zhrnutie otváracích hodín spájalo dni cez zatvorený deň '
              '(„Po–Pi“ aj so zatvoreným utorkom). PRÍČINA: dve kópie `buildSummary` v editoroch zatvorený deň len preskočili. '
              'OPRAVA: spoločná funkcia `openingHoursSummary.ts`, zatvorený deň skupinu ukončí. OVERENIE: 27 testov (aj so skutočným '
              'jazykom), 3 skúšobné pokazenia, Chromium na počítači aj v mobilnom zobrazení. Ručný test: krok 50. Dopad na E2E: '
              'žiadny.'
              ' ZLÚČENÉ (PR #387, 1. 1. 2027 o 15:12 UTC, merge `cf059e21`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 50: počítač aj iPhone (504 vlastné aj cudzie prezdieľanie a detail v svetlej aj tmavej téme; 507, 506 počítač aj iPhone; 503 nahlásenie príspevku a profilu a pridanie recenzie v iPhone Safari; 505 počítač); žiadne nové nálezy.'),
    dict(n=506, vetva='K103', pr='#387', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K103, čaká na zlúčenie; commit `2349e6cf`). HLÁSENIE: firma bez jediného zapnutého dňa mala na karte tlačidlo '
              '„Otváracia doba“. PRÍČINA: podmienkou bol len firemný účet. OPRAVA: `profile/activeOpeningHours.ts` – tlačidlo len pri '
              'aspoň jednom zapnutom dni (zadná strana karty, mobilný detail, karta vo výsledkoch). OVERENIE: nové testy so skutočným '
              'jazykom, 4 skúšobné pokazenia, Chromium: firma bez hodín aj s hodinami na počítači aj mobile. Ručný test: krok 50. '
              'Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #387, 1. 1. 2027 o 15:12 UTC, merge `cf059e21`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 50: počítač aj iPhone (504 vlastné aj cudzie prezdieľanie a detail v svetlej aj tmavej téme; 507, 506 počítač aj iPhone; 503 nahlásenie príspevku a profilu a pridanie recenzie v iPhone Safari; 505 počítač); žiadne nové nálezy.'),
    dict(n=504, vetva='K103', pr='#387', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K103, čaká na zlúčenie; commit `7da56796`; variant A, R170). HLÁSENIE: pri zdieľaní s novým textom nebolo '
              'vidno, kde sa končí a kde začína pôvodný text. PRÍČINA: pôvodný príspevok bol bez rámu, pri vlastnom zdieľaní bez mena '
              'autora a mobilný detail bez nápisu „Znovu zdieľané“. OPRAVA: rám s menom pôvodného autora '
              '(`SharedContentPreviewCard.tsx`), spoločný nápis `FeedSharedLabel.tsx` aj v mobilnom detaile. OVERENIE: nové aj '
              'upravené testy, 7 skúšobných pokazení, Chromium na počítači a mobile, svetlá aj tmavá téma. NEOVERENÉ: skutočný '
              'iPhone. Ručný test: krok 50. Dopad na E2E: žiadny známy.'
              ' ZLÚČENÉ (PR #387, 1. 1. 2027 o 15:12 UTC, merge `cf059e21`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 50: počítač aj iPhone (504 vlastné aj cudzie prezdieľanie a detail v svetlej aj tmavej téme; 507, 506 počítač aj iPhone; 503 nahlásenie príspevku a profilu a pridanie recenzie v iPhone Safari; 505 počítač); žiadne nové nálezy.'),
    dict(n=503, vetva='K103', pr='#387', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K103, čaká na zlúčenie; commit `80851500`). HLÁSENIE: spodné okná merané vo `vh` sa v Safari nemuseli zmestiť '
              'medzi lišty prehliadača. PRÍČINA: sedem okien (nahlásenia, recenzie, ukončenie výmeny) malo len `max-h-[90vh]`. '
              'OPRAVA: doplnené `supports-[height:100dvh]:max-h-[90dvh]` ako pri náleze 92; na počítači ostáva `85vh`. OVERENIE: nový '
              'test tried pre všetkých sedem okien, skúšobné pokazenie, poradie pravidiel v skompilovanom CSS, jedno okno v Chromiu. '
              'NEOVERENÉ: skutočný iPhone (Chromium má `vh` a `dvh` rovnaké). Ručný test: krok 50. Dopad na E2E: žiadny.'
              ' ZLÚČENÉ (PR #387, 1. 1. 2027 o 15:12 UTC, merge `cf059e21`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 50: počítač aj iPhone (504 vlastné aj cudzie prezdieľanie a detail v svetlej aj tmavej téme; 507, 506 počítač aj iPhone; 503 nahlásenie príspevku a profilu a pridanie recenzie v iPhone Safari; 505 počítač); žiadne nové nálezy.'),
    dict(n=505, vetva='K103', pr='#387', zlucene=True, rucny_test='prešiel',
         text='HOTOVÉ (K103, čaká na zlúčenie; commit `2f8d5198`; výnimka R171). HLÁSENIE: prepínač Správy/Žiadosti bol na počítači '
              'užší ako vyhľadávanie. PRÍČINA: `ConversationsList.tsx` a kostra ho obaľovali `px-3`. OPRAVA: v paneli vpravo bez '
              '`px-3`, mobil bez zmeny, počet riadkov súboru sa nezmenil. OVERENIE: nové testy, 3 skúšobné pokazenia, meranie v '
              'Chromiu (1440 px: obe 247 px, 1024 px: obe 207 px, mobil 366 px ako predtým). Ručný test: krok 50. Dopad na E2E: '
              'žiadny.'
              ' ZLÚČENÉ (PR #387, 1. 1. 2027 o 15:12 UTC, merge `cf059e21`).'
              ' RUČNÝ TEST MAJITEĽA (dátum testu neuvedený, správa majiteľa 1. 1. 2027): prešiel. krok 50: počítač aj iPhone (504 vlastné aj cudzie prezdieľanie a detail v svetlej aj tmavej téme; 507, 506 počítač aj iPhone; 503 nahlásenie príspevku a profilu a pridanie recenzie v iPhone Safari; 505 počítač); žiadne nové nálezy.'),
]

# Zlúčené PR, v ktorých nález nie je hotový celý (len časť otvoreného nálezu): (PR, vetva, text).
DONE_PR_TABLE_CASTOCNE_ZAZNAMY = [
    ('#388', 'K104',
     '508 (časť: fáza F1 – stránky z e-mailových odkazov čítajú token aj z fragmentu a posielajú ho v tele `POST`, '
     'Sentry ho maskuje a `Referer` zahadzuje, stránky majú `Referrer-Policy: strict-origin`, starší overovací '
     'odkaz overený účet neprihlási; ručný test kroku 51 prešiel; ostávajú F2 a F3)'),
]
