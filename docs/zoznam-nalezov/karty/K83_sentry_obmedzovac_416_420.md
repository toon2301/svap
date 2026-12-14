# K83: únik osobných údajov do Sentry (nález 418), koniec blokovania obmedzovača (nález 419), trvalá veta po zlyhaní otvorenia konverzácie (nález 416) a zmazanie nepoužívaného kódu (nález 420)

**Vetva:** `K83` z `main` `3bbc2afb` (po PR #366, K82). **Agent:** Claude. **Zadanie:** majiteľ schválil všetky štyri nálezy do K83 jedným rozhodnutím (zapísané ako R116): 418 – možnosť A (zabrániť úniku osobných údajov do Sentry priamo v kóde); 419 – možnosť 1
(počítať koniec blokovania od prvého pokusu v okne, bez zmeny ostatných funkčných limitov); 416 – možnosť B (rozlišovať skutočný zákaz písania od dočasného zlyhania otvorenia konverzácie); 420 – áno, zmazať uvedený nepoužívaný kód, ale až po dôkladnom overení všetkých
závislostí a volajúcich miest. Ďalej: pracovať bezpečne, efektívne a udržiavať čistotu kódu; vykonať dôkladné testy podľa R103; prípadné nové nálezy len zaznamenať, neopravovať bez súhlasu; pracovať výhradne v schválenom rozsahu K83 (teda nie aj nález 239, hoci ho môj
pôvodný návrh pri 420 spomínal – pozri časť 6).

**Stav k 14. 12. 2026:** všetky štyri nálezy sú opravené (418, 419, 416) alebo zmazané (420) a zapísané ako hotové (čakajú na zlúčenie). Pri overovaní nálezu 420 vznikol nový nález **422** (zapísaný, nie opravovaný): zmazanie `useApi.ts` osirí `useErrorHandler.ts`.
Pred touto dávkou nebolo v tomto kontajneri pripravené žiadne backendové ani iné prostredie na spúšťanie testov (časť 2). Po prvom pushi majiteľ otvoril PR #367 a nahlásil 4 oprávnené pripomienky CodeRabbitu a Codexu (časť 9) – overené voči kódu a opravené v tej istej
vetve, vrátane opravy jedného chybného tvrdenia o náleze 422 (`useLoading` nie je osirený).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časť 2 je príprava prostredia (prvý raz v tomto kontajneri); časti 3 až 6 sú jednotlivé nálezy (418, 419, 416, 420 a nový 422); časť 7 je kontrola po sebe (R103); časť 8 dopad na
E2E; časť 9 pripomienky CodeRabbit a Codex na PR #367; časť 10 čo zostáva.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Plán a testy sú v | Stav |
| --- | --- | --- | --- | --- |
| 0 | zápis schválenia | rozhodnutie R116 (schválenie rozsahu K83, vyššie) | poznámka vyššie | hotovo (`80b14f20`) |
| 1 | nález 418 | `swaply/settings.py` (`include_local_variables=False`, `max_request_body_size="never"`); `accounts/views/contact.py` (log len typu výnimky) | časť 3 | hotovo |
| 2 | nález 419 | `swaply/rate_limiting.py`: `blocked_until` od prvého pokusu v okne | časť 4 | hotovo |
| 3 | nález 416 | `DraftConversationDetail.tsx` (výnimka R117, 531 → 541 r.): `openErrorKind` podľa skutočného zákazu | časť 5 | hotovo |
| 4 | nález 420 | zmazané `useDashboardSearch.ts`, `useApi.ts` a jeho test, upravený `hooks/index.ts` | časť 6 | hotovo |
| – | zápis nového nálezu | nález 422 (`useErrorHandler.ts` osirie po 420) | časť 6 | hotovo |
| – | zápis a karta | `zapis.py hotove` pre 418, 419, 416 a 420 (bez `pr`, dopĺňa sa pri `zlucene`), manuál (kroky 28, 29, 30 a nový krok 32), táto karta, `ZOZNAM.md` zostavený znova | – | hotovo |
| 5 | pripomienka Codex P2 + CodeRabbit | `swaply/rate_limiting.py`: `get_remaining_attempts()` kontroluje `blocked_until` pred oknom | časť 9 | hotovo |
| 6 | pripomienka Codex P1 | 3 nové testy v `DraftConversationDetail.test.tsx` preložené do slovenčiny (R62) | časť 9 | hotovo |
| 7 | pripomienky CodeRabbit (testy) | `test_api_error_codes_contact.py` (`ensure_ascii=False`), `test_settings_runtime.py` (docstring) | časť 9 | hotovo |
| 8 | pripomienky CodeRabbit (text zoznamu) | oprava chybného tvrdenia o `useLoading` (422, 420) a smeru dopadu 419 na E2E v tejto karte | časť 9 | hotovo |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit; prvý riadok najviac 72 znakov po slovensky (`K83: …` pre kód, `Zoznam: …` pre zápisy); agent len `git push -u origin K83` (nikdy `--force`), PR otvára a zlučuje
majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho`, potom ostro, nakoniec `build.py --check`.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) **419 nepredlžuje blokovanie pri odmietnutých pokusoch:** kontrola `blocked_until` je úplne prvá vec vo funkcii a pri zásahu sa cache vôbec nezapisuje (žiadne `cache.set`) – malé, bezpečné vylepšenie oproti pôvodnému kódu (ktorý pri každom odmietnutí znova zapisoval
rovnaké dáta), nemení žiadny schválený limit ani správanie smerom k používateľovi;
(b) **416 sa rieši priamo v `DraftConversationDetail.tsx` (nie rozdelením súboru):** majiteľ pri otázke agenta (mimo tejto karty, pred opravou) vybral možnosť „Malý zásah priamo v súbore“ – zapísané ako rozhodnutie R117 pred opravou;
(c) **420 nemaže súbory nálezu 239:** môj pôvodný návrh pri náleze 420 (zapísaný skôr, pred K83) spomínal zmazanie `useDashboardSearch.ts` „spolu so súbormi nálezu 239“, ale nález 239 je samostatný, dosiaľ neschválený nález v inom súbore (`polozky_nove_dalsie.py`) a
pokyn k tejto dávke znie „pracuj výhradne v schválenom rozsahu K83“; zmazal som preto len to, čo je skutočne v náleze 420 (`useDashboardSearch.ts` a trojica hookov `useApi`), nič z 239;
(d) **422 sa len zapisuje:** nájdené počas overovania 420, mimo zadania tejto dávky („prípadné nové nálezy iba zaznamenaj“).

## 2. Príprava prostredia (prvý raz v tomto kontajneri)

Tento cloudový kontajner nemal pri štarte dávky pripravené žiadne prostredie na spúšťanie backendových testov (žiadny virtuálny prostriedok, Django nedostupný globálne). Vytvorené raz na začiatku dávky, nemení žiadny súbor v repozitári:

- `uv venv .venv --python 3.11` (3.13 zlyhá: `psycopg2-binary==2.9.7` nemá kolečko pre cp313 a zostavenie zo zdroja chýba `libpq-fe.h`; 3.11 je rovnaká verzia ako v `Dockerfile` a CI).
- `uv pip install --python .venv/bin/python -c constraints.txt -r requirements.txt -r requirements-test.txt -r requirements-dev.txt` – nainštaluje presne pripnuté verzie (`pytest==8.3.2`, `black==25.1.0`, `ruff==0.9.6`, `freezegun==1.2.2`).
- Backend sa odvtedy spúšťa výhradne cez `.venv/bin/python -m pytest … --no-cov -p no:cacheprovider` (holé `pytest` na `PATH` hlási `ModuleNotFoundError: No module named 'django'`).
- Frontend (`npx jest`, `npx tsc --noEmit -p .`, `npx eslint`, `npm run build`) fungoval bez prípravy.
- **`freeze_time`/`move_to` naozaj posúva aj Djangovu `LocMemCache`** (overené samostatným skriptom mimo repozitára pred písaním testov 419, nie len predpoklad): kľúč s `timeout=60` o 59. sekunde ešte je v cache, o 61. sekunde už nie je.

## 3. Nález 418: osobné údaje mohli odísť do Sentry

**Hlásenie a príčina** sú v zázname nálezu (`zaznamy_nove_02.py`, zistené a overené v K80): `send_default_pii=False` nebráni odoslaniu tela požiadavky (`request.data.email`, `request.data.message`) ani lokálnych premenných rámcov zásobníka (`user_email`, `safe_email`,
`text_message`) do Sentry; `EventScrubber` pozná len heslá a tokeny, nie e-mail či správu. Samostatne, `logger.exception(...)` v `contact_form_view` posielal do logu aj text výnimky (mohol by niesť adresu, napríklad pri chybe knižnice na odosielanie).

**Oprava (možnosť A).** `swaply/settings.py`, `sentry_sdk.init`: pridané `include_local_variables=False` a `max_request_body_size="never"`. `accounts/views/contact.py`: `except Exception as exc:` loguje `logger.error("… (%s)", type(exc).__name__, …)` namiesto
`logger.exception(...)` – do logu ide len typ výnimky, nikdy jej text ani traceback.

**Overenie (2 nové testy, `test_api_error_codes_contact.py`):**

| Test | Čo robí | Výsledok |
| --- | --- | --- |
| `test_zlyhanie_zaznamena_len_typ_vynimky_bez_textu_a_tracebacku` | Vyvolá `RuntimeError("citlivy-test@example.invalid")`, zachytí skutočný log záznam | `exc_info` je `None`, naformátovaný riadok obsahuje `RuntimeError`, neobsahuje adresu ani slovo „Traceback“ |
| `test_zlyhanie_neposle_do_sentry_email_ani_text_spravy` | **Skutočný** `sentry_sdk.Client` s rovnakými nastaveniami ako produkcia, vlastný `transport` (uloží udalosť namiesto siete), izolovaný `scope` | 1 udalosť vznikla; jej celý JSON neobsahuje ani adresu, ani text správy zo vstupu |

Druhý test nie je mock – posiela skutočnú udalosť cez skutočný Sentry SDK, len s transportom presmerovaným do zoznamu namiesto siete, takže overuje presne to, čo by SDK poslal produkčnej Sentry. Aj doplnený test `test_settings_runtime.py` (overuje `kwargs` pri
`sentry_sdk.init`) prešiel.

## 4. Nález 419: obmedzovač ignoroval dlhšie blokovanie

**Hlásenie a príčina** (zistené pri K80, rozhodnutie o zaradení R113): `RateLimiter.is_allowed` pri prekročení nastavoval `cache.set(key, data, timeout=self.block_minutes * 60)` od **okamihu prekročenia**, nie od prvého pokusu v okne. Pri 7 zo 17 obmedzení je
`block_minutes` väčšie než `window_minutes` (napríklad prihlásenie: okno 1 minúta, blokovanie 5 minút), takže klient, ktorý prekročil limit tesne pred koncom okna, dostal oveľa kratšie blokovanie, než bolo zamýšľané.

**Oprava (možnosť 1, rozhodnutie R116 otázka 2).** Pri prekročení sa teraz počíta `blocked_until = first_attempt + max(window_minutes, block_minutes)` – od prvého pokusu v okne, raz. Nová kontrola na začiatku funkcie: kým `now < blocked_until`, vráti `False` bez
zápisu do cache (ďalšie odmietnuté pokusy blokovanie nepredlžujú, čo je oproti pôvodnému kódu bezpečnejšie). `get_reset_time()` vracia `blocked_until`, ak existuje.

**Overenie (3 nové testy, `test_rate_limiting.py`, skutočná `LocMemCache` a `freeze_time`/`move_to`):**

| Scenár | Nastavenie | Výsledok |
| --- | --- | --- |
| Blokovanie trvá do `block_minutes`, nielen do konca okna | `max_attempts=2`, okno 1 min, blokovanie 5 min | `get_reset_time()` = presne `prvý_pokus + 5 min`; o 00:04:59 ešte blokovaný, o 00:05:01 už pustený |
| Presne `max_attempts` bez prekročenia pustí po okne | rovnaké nastavenie, bez prekročenia | pauza dlhšia než okno pustí ako doteraz; `blocked_until` sa vôbec nenastaví |
| Blokovanie sa počíta od prvého pokusu, nie od prekročenia neskoro v okne | `max_attempts=5`, okno aj blokovanie 60 min (vzor skutočného `contact_form_rate_limit`), prekročenie v minúte 20 | koniec = minúta 60 od prvého pokusu (možnosť 1), nie minúta 80 od prekročenia (čo by dala možnosť 2) |

Mutačná kontrola (dve kolá, súbor vrátený na pôvodný text po oboch): úplný návrat na pôvodný kód zabil všetky 3 testy (test 1 na nesedení `get_reset_time`); zásah len na vzorec možnosti 2 (`blocked_until = now + timedelta(block_minutes)` namiesto `first_attempt +
max(...)`) zabil testy 1 a 3, test 2 ostal zelený ako má – presne rozlišuje možnosť 1 od 2.

**Manuál.** Vety o trvaní blokovania v `sablony/dymovy_test.md` (krok 28: správy – 15 min pri otvorení konverzácie a vybavení žiadosti, 10 min pri správe, 5 min pri prečítaní; krok 29: prihlásenie asi 5 min, nahlásenie chyby do hodiny bez zmeny, lebo tam je okno rovnaké
ako blokovanie) opravené z pôvodného „do konca okna“ na skutočné hodnoty podľa opravy. Žiadna iná veta s konkrétnym trvaním pre ostatných 5 dotknutých limitov v manuáli nie je (overené `grep`om); samostatná veta o 15-minútovom „Zablokovanom účte“ (riadok 139) je iný
mechanizmus (`ACCOUNT_LOCKOUT_MINUTES`, nie `RateLimiter`) a správne ostala nedotknutá.

## 5. Nález 416: trvalá veta o zákaze sa ukazovala pri každom zlyhaní

**Hlásenie a príčina.** Vetva `!draft` v `DraftConversationDetail.tsx` ukazovala natvrdo vetu „Používateľovi momentálne nie je možné napísať.“ pri **akomkoľvek** zlyhaní otvorenia konverzácie – skutočnom zákaze (403/404, `recipient_unavailable`), ale rovnako aj pri
výpadku siete alebo chybe 500. Hláška v toaste tesne nad tým (`getMessagingErrorMessage`) už vtedy správne rozlišovala; len táto druhá, trvalá veta nie.

**Oprava (možnosť B, rozhodnutie R116 otázka 3).** Nový stav `openErrorKind: 'unavailable' | 'failed'`, nastavený v `catch` bloku tej istej podmienkou, akú už používal toast: `getMessagingErrorCode(error) === 'recipient_unavailable' || [403, 404].includes
(getMessagingErrorStatus(error) ?? -1)`. Vykreslenie potom vyberá medzi `messages.openUnavailable` (skutočný zákaz) a `messages.openFailed` (dočasné zlyhanie) – oba kľúče už existovali vo všetkých 6 jazykoch, žiadny nový preklad.

**Výnimka z pravidla 500 riadkov (rozhodnutie R117).** Súbor mal pred opravou 531 riadkov; keďže chyba je natvrdo v tomto presnom súbore, nedalo sa opraviť bez neho. Opýtané pred opravou (R93): majiteľ vybral „Malý zásah priamo v súbore“ (aj odporúčanie agenta). Po
oprave 541 riadkov (+10).

**Overenie (6 testov: 4 nové, 2 opravené pôvodné):**

| Test / súbor | Scenár | Výsledok |
| --- | --- | --- |
| `DraftConversationDetail.test.tsx` (nový) | odpoveď `{response: {status: 404}}` | trvalá veta „Používateľovi momentálne nie je možné napísať.“ |
| `DraftConversationDetail.test.tsx` (nový) | odpoveď `{response: {status: 500}}` | všeobecná veta „Nepodarilo sa otvoriť konverzáciu. Skúste to znova.“, trvalá veta nie je v dokumente |
| `DraftConversationDetail.test.tsx` (nový) | `{response: {status: 400, data: {code: 'recipient_unavailable'}}}` | trvalá veta aj bez zodpovedajúceho stavu – kód sám osebe stačí (hraničný prípad OR podmienky) |
| `DraftConversationDetail.languageEffect.test.tsx`, skutočný `LanguageProvider` (nový) | odpoveď so stavom 404 (skutočný zákaz) | trvalá veta po slovensky aj po prepnutí na angličtinu |
| `DraftConversationDetail.languageEffect.test.tsx`, skutočný `LanguageProvider` (opravené 2) | sieťová chyba (`new Error(...)`, bez `response`) – predtým test očakával (chybne) trvalú vetu | teraz správne všeobecná veta, po slovensky aj po prepnutí na angličtinu |

Mutačná kontrola v oboch smeroch (súbor vrátený na pôvodný text po oboch): natvrdo vždy `'failed'` zabilo presne 2 testy (obe skutočné zákazy – 404 status aj `recipient_unavailable` kód); natvrdo vždy `'unavailable'` zabilo presne 3 testy (obe opravené sieťové chyby a
nový test 500) – obe mutácie zabité presne tými testami, ktoré majú.

**Rovnaký vzor inde (R103, bod 5).** `grep` na `openUnavailable`/`recipient_unavailable` v celom `frontend/src` našiel ešte `ProfileOffersSection.tsx`, `ProfileOffersMobileSection.tsx` a `useForeignProfileActions.ts` – všetky tri majú len toast cez
`getMessagingErrorMessage` (klasifikácia vnútri tej istej funkcie), žiadna z nich nemá druhú, natvrdo napísanú trvalú vetu mimo toastu. **Nenájdené** rovnaké chyby inde.

**Manuál.** Dve zastarané vety v `sablony/dymovy_test.md` (krok 29 „Len po dávke K80“ a krok 30 „Len po dávke K81“), ktoré hovorili „trvalá veta… ostáva“ ako o known-issue mimo vtedajšej dávky, opravené na skutočné správanie po K83. Pridaný nový krok 32 („Len po
dávke K83“) s jedným skutočne ručne vyvolateľným scenárom (vypnutá sieť pri otvorení konceptu) a poznámkou, že skutočný zákaz sa ručne nedá vyvolať bez osobitne pripraveného zablokovaného účtu (kryjú ho len automatické testy vyššie).

## 6. Nález 420: nepoužívaný kód po overení, a nový nález 422

**Zmazané (po dôkladnom overení, ako žiadal majiteľ):**

| Súbor | Riadky | Overenie pred zmazaním |
| --- | --- | --- |
| `frontend/src/components/dashboard/hooks/useDashboardSearch.ts` | 125 | `grep` na celé meno (hranica slova) cez `src` aj `e2e`: jediná zhoda je jeho vlastná definícia |
| `frontend/src/hooks/useApi.ts` (`useApi`, `useAuthApi`, `useProfileApi`) | 154 | rovnaký `grep`: žiadny produkčný súbor ich neimportuje, len vlastný test a barel |
| `frontend/src/hooks/__tests__/useApi.test.ts` | 268 | testoval výhradne tri práve zmazané hooky |

Prvý `grep` bez hranice slova omylom našiel aj `StatisticsModule.tsx` a `DashboardSearchPanelContext.tsx` – overené a vylúčené ako falošná zhoda (iný hook, `useDashboardSearchPanel`); opravný `grep` s hranicou slova potvrdil nulový výsledok mimo vlastnej definície.
Upravený `hooks/index.ts`: odstránený riadok `export { useApi, useAuthApi, useProfileApi } from './useApi';`.

**Mimo rozsahu tejto dávky.** Môj skorší návrh pri zápise nálezu 420 (pred K83) spomínal zmazanie `useDashboardSearch.ts` „spolu so súbormi nálezu 239“ (`ProfileEditForm.tsx`, `ProfileAvatar.tsx`, `AvatarActionsModal.tsx`). Nález 239 je samostatný, v K83 neschválený
nález v inom zázname (`polozky_nove_dalsie.py`) – podľa pokynu „pracuj výhradne v schválenom rozsahu K83“ som sa ho v tejto dávke nedotkol.

**Nový nález 422 (zapísaný, nie opravovaný).** Pri overovaní závislostí `useApi.ts` (importoval `useErrorHandler` a `useLoading`) som zistil: `frontend/src/hooks/useErrorHandler.ts` nemá po zmazaní `useApi.ts` žiadne produkčné volajúce miesto – celý súbor osirie.
Podľa pokynu „prípadné nové nálezy iba zaznamenaj“ som toto zapísal cez `zapis.py novy` (skupina PO, dopad nízky, zložitosť malá – rovnaká kategória ako 420) a nič z toho nezmazal.

**Oprava (pripomienka CodeRabbit, PR #367, 14. 12. 2026).** Pôvodný text nálezu 422 tu aj v zápise 420 tvrdil, že po zmazaní `useApi.ts` osirie aj `useLoading` z `frontend/src/contexts/LoadingContext.tsx`. To bolo nesprávne – `useLoading` (r. 53) má aktívne volajúce
miesto priamo v tom istom súbore: funkciu `GlobalLoadingOverlay` (r. 61-62) volá vždy, keď je vykreslená, nepodmienene vo vnútri `LoadingProvider` (r. 46-50), ktorý je pripojený v `app/layout.tsx`. Môj pôvodný grep zachytil len externé importy `useLoading` a toto
interné volanie v rámci súboru prehliadol. Opravené texty v `zaznamy_nove_02.py` (422) a `zaznamy_hotove_03.py` (420), `ZOZNAM.md` zostavený znova; produkčný kód sa nemenil (nebol dôvod).

**Overenie po zmazaní:** celý frontend (846 súborov, 14 883 testov), `tsc --noEmit` aj `eslint` bez nálezu, `npm run build` prešiel čisto (všetky cesty vygenerované, žiadna chyba) – zámerne spustené navyše oproti bežnej kontrole, lebo len typová kontrola by nemusela
odhaliť všetko pri mazaní súborov.

## 7. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

| Kontrola | Výsledok | Ako je overené |
| --- | --- | --- |
| Cesta používateľa pred kódom | 418: `contact_form_view` je verejný koncový bod kontaktného formulára (bez prihlásenia); 419: `RateLimiter.is_allowed`/`get_reset_time` sú volané zo všetkých 17 existujúcich obmedzení (nezmenené volajúce miesta); 416: `DraftConversationDetail` je vykreslený pri otvorení konceptu konverzácie (rovnaká, už skôr overená cesta ako pri náleze 417, K82); 420: zmazané súbory nemali žiadne volajúce miesto (tabuľka časť 6) | čítanie kódu; pri 416 aj test s produkčnou kombináciou `DraftConversationRequests` + `DraftConversationDetail` |
| Test so skutočným jazykom | 416: 2 nové aj 2 opravené testy v `DraftConversationDetail.languageEffect.test.tsx` bežia pod skutočným `LanguageProvider` s uloženým `appLocale`, nie len s globálnym mockom (ktorý má nemennú identitu `t`) | 7 testov v súbore, skutočný `LanguageProvider` |
| Vlastná kontrola v Chromiu | **Nevykonaná ako samostatná skúška v tejto dávke** – ide o výber medzi dvoma už prekladanými, už v Chromiu overenými vetami (nález 417, K82) bez akejkoľvek zmeny CSS či rozloženia; riziko, na ktoré bod 3 cieli (jazykový stav, nedosiahnuteľný kód), kryje skutočný `LanguageProvider` test vyššie. Reálny zákaz (403/404/`recipient_unavailable`) navyše vyžaduje osobitne pripravený zablokovaný účet, ktorý v tomto kontajneri nemám (žiadny prístup k produkčným/testovacím povereniam, `frontend/.env.e2e` ostáva len u majiteľa) | – (vysvetlené namiesto predstierania) |
| Manuál prejdi sám | Nový krok 32 prejdený proti kódu: tlačidlo „Napísať správu“ je z kroku 31 (už overené); bez retry tlačidla v chybovej vetve si vyžiadalo presnejší popis opätovného otvorenia (návrat na profil, nie len zapnutie siete) – opravené pred odovzdaním; opravené aj 2 zastarané vety v krokoch 29 a 30 | čítanie kódu (`DraftConversationDetail.tsx` r. 341–349) |
| Hraničné vstupy a rovnaký vzor inde | 416: stav 404, 500, kód `recipient_unavailable` bez zodpovedajúceho stavu, sieťová chyba bez `response` (časť 5); 419: presne na hranici `block_minutes`, presne `max_attempts` bez prekročenia, neskoré prekročenie v okne (časť 4); rovnaký vzor 416 vyhľadaný v celom `frontend/src` – nenájdený inde (časť 5) | tabuľky v časti 4 a 5; `grep` |
| Vlastný diff ako cudzí | `DraftConversationDetail.tsx`: len pridaný stav a podmienka, žiadne iné zmeny vykreslenia; `rate_limiting.py`: pôvodná logika nedotknutá mimo novej kontroly; `contact.py`/`settings.py`: zmena len v `except` bloku a v `sentry_sdk.init`; žiadne osobné údaje, tokeny ani texty odpovedí v kóde, testoch či tejto karte | `git diff 3bbc2afb` |
| Celý backend | **3314 testov prešlo, 24 preskočených** (120 s) | `.venv/bin/python -m pytest -q --no-cov -p no:cacheprovider` |
| Celý frontend | **846 súborov, 14 883 testov prešlo** (130 s) | `jest --no-coverage` |
| `tsc`, `eslint`, `build` | bez nálezu; produkčný build prešiel so všetkými cestami | `tsc --noEmit -p .`, `eslint` na zmenených súboroch, `npm run build` |
| `black`, `ruff` | bez nálezu na zmenených súboroch (pretrvávajúci, nesúvisiaci nález v `contact.py` pri importoch – mimo rozsahu, nahlásené už skôr, nedotknuté) | `black --check --diff`, `ruff check` |
| Zámerné (mutačné) zásahy | 419: 2 kolá (úplný návrat, vzorec možnosti 2) – oba zabité presne podľa príčiny; 416: 2 smery (vždy „failed“, vždy „unavailable“) – oba zabité presne podľa príčiny; súbory po behu vrátené na pôvodný text (`git diff` zhodný so zámerom) | skripty a zálohy mimo repozitára |
| Manuálny krok | Po nasadení treba overiť kontaktný formulár (bez zmeny správania navonok) a scenár s vypnutou sieťou pri otvorení konceptu | krok 32 v `sablony/dymovy_test.md` |
| Nie je overené | Skutočný iPhone; skutočný zákaz písania (403/404/`recipient_unavailable`) v živom prehliadači (chýba pripravený zablokovaný testovací účet a prístup k povereniam); skutočné udalosti v produkčnej Sentry (nemám prístup, len vlastný klient s rovnakými nastaveniami) | – |

## 8. Dopad na E2E

Žiadne nové E2E špecifikácie sa nedotýkajú zmien priamo (v `frontend/e2e` som hľadal `conversations/open`, `recipient_unavailable`, `useDashboardSearch`, `useApi` a `rate_limit` – bez zásahu). **Jediné možné časovanie (opravené podľa pripomienky CodeRabbit, PR #367,
14. 12. 2026 – pôvodný text tu mal smer obrátene, tvrdil „skracuje“):** nález 419 reálne trvanie blokovania **predlžuje**, nikdy nie skracuje. Pôvodný kód totiž kontroloval koniec `window_minutes` skôr než blokovanie (base `backend/swaply/rate_limiting.py:78-96`) –
akonáhle od prvého pokusu uplynulo `window_minutes`, ĎALŠÍ prichádzajúci pokus vždy prešiel cez vetvu „okno vypršalo, resetuj“ skôr, než sa vôbec dostal k vetve blokovania, bez ohľadu na nastavené `block_minutes`. Reálne blokovanie teda trvalo najviac `window_minutes`
(často menej, podľa toho, kedy v okne k prekročeniu došlo), nikdy nie nastavených `block_minutes`. Skontroloval som všetkých 17 existujúcich obmedzení (časť 7): žiadne nemá `block_minutes` kratšie než `window_minutes` (7 má `block_minutes` väčšie – napr. prihlásenie
1/5 minút, registrácia 15/30 – zvyšných 10 má oba rovnaké), takže oprava NIKDY reálne trvanie neskracuje, len ho pri tých siedmich predlžuje na skutočných `block_minutes` (pri prihlásení teda zo skutočných ≤60 s na spoľahlivých 300 s) alebo ho necháva rovnaké.
Špecifikácie s opakovaným prihlásením alebo odosielaním z jednej adresy tak po dosiahnutí limitu môžu čakať dlhšie než doteraz, nikdy nie kratšie. Codex posúdi, či niektorá špecifikácia na pôvodné (krátke) trvanie spolieha.

## 9. Pripomienky CodeRabbit a Codex na PR #367 (overené voči kódu, opravené v K83)

Majiteľ otvoril PR #367 pre `K83`; Codex aj CodeRabbit naň napísali automatické recenzie. Podľa `POSTUP.md` časti 3 („Pripomienky botov rieši vlastník vetvy: overí ich voči kódu a opraví oprávnené“) som každú overil priamo v kóde (nie len podľa textu pripomienky) a
všetky štyri boli oprávnené:

| Bot | Čo tvrdil | Overenie | Oprava |
| --- | --- | --- | --- |
| Codex (P1) | 3 nové testy v `DraftConversationDetail.test.tsx` (r. 165, 177, 192) majú anglický popis, R62 vyžaduje slovenský | čítanie súboru: potvrdené, všetky tri pridané v tejto dávke | preložené do slovenčiny, celý súbor testov znova spustený (18/18) |
| Codex (P2) | `get_remaining_attempts()` nekontroluje `blocked_until`, počas blokovania po konci okna vracia plný `max_attempts` namiesto 0 | čítanie `rate_limiting.py`: potvrdené, funkcia kontrolovala len vek `first_attempt` | pridaná rovnaká kontrola `blocked_until` ako v `is_allowed`/`get_reset_time`; nový test, mutačne overený (návrat na pôvodný kód padá presne na `assert … == 0`) |
| CodeRabbit | to isté ako Codex P2 (duplicitný nález) | – | opravené spolu s Codex P2 |
| CodeRabbit | `test_sentry_uses_env_configuration_when_dsn_is_set` nemá docstring, hoci som do nej v tejto dávke pridával asercie (pravidlo `svaply.mdc` r. 40) | čítanie `svaply.mdc`: pravidlo potvrdené doslovne | doplnený stručný docstring |
| CodeRabbit | `json.dumps(events[0])` v teste nálezu 418 bez `ensure_ascii=False` nezachytí únik textu s diakritikou (`ensure_ascii=True` ho escapuje na `\uXXXX`) | izolovaný skript mimo repozitára: `citliva_sprava in json.dumps({'message': citliva_sprava})` → `False` s predvoleným `ensure_ascii`, `True` s `ensure_ascii=False` – test by únik správy nezachytil | pridané `ensure_ascii=False`; celý súbor znova spustený |
| CodeRabbit | nález 422 (a text nálezu 420) nesprávne tvrdí, že po 420 osirie aj `useLoading` z `LoadingContext.tsx` | čítanie `LoadingContext.tsx`: `GlobalLoadingOverlay` (r. 61-62) volá `useLoading()` vždy, nepodmienene, vo vnútri `LoadingProvider` (pripojený v `app/layout.tsx`) – pôvodný grep zachytil len externé importy | opravený text v `zaznamy_nove_02.py` (422), `zaznamy_hotove_03.py` (420) a tejto karte (časti 6 a 8); `ZOZNAM.md` zostavený znova; produkčný kód nezmenený |

Žiadna z pripomienok nebola o väčšej (architektonickej) zmene ani o vzhľade – všetky som opravil priamo, bez ďalšej otázky majiteľovi (R93, bežné technické rozhodnutie). Odpovede na vlákna na GitHube a ich uzatvorenie robí majiteľ (`AGENTS.md`).

## 10. Čo zostáva

Nálezy 416, 418, 419 a 420 sú hotové (vrátane opráv z časti 9), čakajú na zlúčenie PR #367 a na ručný test (krok 32, pri 420 aj celkový smoke test). Nález **422** (nové, zapísané, text opravený v časti 9) čaká na zaradenie majiteľom ako každý iný nový nález – nie je
vo fronte, nič nezávisí od jeho poradia. Nález **385** je už
od K82 uzavretý (hotové, ručný test prešiel), v K83 sa nemenil. Vo fronte zostávajú nezmenené položky spred K83 (358, 379, 176, 262 a ďalšie staršie) – K83 do poradia fronty nezasahuje.
