# K79: chyby správ (skupiny, pripnutie správy, konverzácia so sebou a štyri obmedzenia počtu požiadaviek) majú kód a preklad: časť 5D nálezu 385

**Vetva:** `K79` z `main` `74464618` (po PR #362). **Agent:** Claude. **Zadanie:** majiteľ 8. 12. 2026: schválil K79 v navrhovanom rozsahu (časť 5D nálezu 385 a štyri vety o obmedzení počtu požiadaviek pre správy; bez zmeny
vzhľadu; nález 385 sa nezatvára), pri otázke 1 (`messagingApi.ts`) aj pri otázke 2 (`conversation_views.py`) vybral možnosť A (rozhodnutie R111), pri nahradení surových technických chýb všeobecnou hláškou požiadal
zachovať zaznamenávanie pôvodnej výnimky do serverových logov, doplnil, že v K78 prešlo všetkých 5 manuálnych testov (aj nepovinný) na počítači aj na mobile bez nových nálezov (zápis v commite `d2ca0399`), a
požiadal o dôkladnosť a o dodržanie navrhnutého postupu. PR otvára a zlučuje majiteľ.

**Stav k 8. 12. 2026:** časť 5D (správy: skupiny, pripnutie správy, konverzácia so sebou, zdieľanie ponuky a profilu v správe a štyri obmedzenia počtu požiadaviek pre správy majú `error_code` a preklad v jazyku
rozhrania) je hotová a zapísaná v poznámke nálezu 385 (blok „STAV 5. OBLASTI“) a v denníku zmien. Nález 385 ostáva otvorený (zatvorenie je v K81 so súhlasom majiteľa). Žiadny nový nález sa nezapísal; čo K79 zistil
pre ďalšie časti a čo sa v správach zámerne nemenilo, je v časti 4. Ručný krok po nasadení je **krok 28** manuálu `sablony/dymovy_test.md` (posledný commit vetvy). Vetva čaká na zlúčenie a ručný test;
`zapis.py zlucene` a `rucny-test` pre ňu zatiaľ nefungujú (karta K77, časť 3, bod 9, a časť 7 tejto karty).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časť 2, ako sa v prostredí pracuje (dopĺňa karty K75 až K78); časť 3, čo je spoločné pre viac častí; časť 4, kam sa 385 posunul
a čo K79 zistil; časť 5 je kontrola po sebe (R103); časť 6 dopad na E2E; časť 7 čo sa robí ručne po nasadení a čo robí ďalší agent.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | zápis po K78 a schválenie | zlúčenie PR #362, ručný test K78 (všetkých 5 prešlo, aj nepovinný, bez nových nálezov), návrh K79, rozhodnutie R111 (A, A) a doplnok o logovaní výnimiek | pokyn majiteľa | zoznam | `ce7f8cf8`, `d2ca0399` | hotovo |
| 1 | 5D (server a katalógy) | nový `messaging/api/messaging_api_errors.py` (169 r.): chyby skupín, pripnutie zmazanej správy, konverzácia so sebou a zdieľanie ponuky a profilu posielajú popri texte `error_code` (pri čísle aj `error_params`); `group_views.py`, `message_views.py`, `conversation_views.py`, `offer_share_views.py` a `profile_share_views.py` ich používajú; `rate_limit` má nový voliteľný parameter `error_code` a štyri obmedzenia správ nesú kód a vety s diakritikou; 18 nových kódov; stráž kódov má 3 nové súbory (oblasť 5: 40 → 58 kódov); 40 nových testov v dvoch nových súboroch a úprava stráže; katalógy `apiErrors` 191 → 209 kľúčov vo všetkých šiestich jazykoch a ich frontendové testy (1 nový súbor `apiErrorsCatalogs.messaging.test.ts`, 3 upravené) | schválený rozsah K79, R111 | poznámka 385, blok „STAV 5. OBLASTI“ | `03845d2b` | hotovo |
| 2 | 5D (frontend a katalógy) | nový `messagingServerErrorText.ts` (22 r.); `getMessagingErrorMessage` v `messagingApi.ts` (R111 A: len čítač, 542 → 539 r.) berie text cez `getApiErrorMessage`; 4 nové súbory testov so skutočnými katalógmi (205 testov) | schválený rozsah K79, R111 | poznámka 385 | `2b186669` | hotovo |
| – | zápis a karta | `zapis.py zmena` (denník), fronta (385 na K80 až K81), blok stavu v poznámke 385, hlavička stavu, táto karta | | zoznam | commit „Zoznam: …“ | hotovo |
| 3 | manuál | `sablony/dymovy_test.md`: nový podmienený krok 28 „Len po dávke K79“ | | krok 28 | posledný commit vetvy (`git log -1 --format=%h -- docs/zoznam-nalezov/sablony/dymovy_test.md`) | musí ostať posledný |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit (server a frontend sú osobitne); prvý riadok najviac 72 znakov, po slovensky (`K79: …` pre kód, `Zoznam: …` pre zápisy,
`Manuál: …` pre manuál); manuálny krok je POSLEDNÝ commit dávky; agent len `git push -u origin K79` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho` (globálny prepínač
pred podpríkazom), potom ostro, výstup presmerovať do súboru a čítať návratový kód (0 až 3; pri rúre `| tail` sa kód stratí), nakoniec `build.py` a `build.py --check`.

**Rozhodnutia majiteľa, o ktoré sa dávka opiera:** R96 a R98 (postup pre všetky oblasti nálezu 385: `error_code` popri texte, `error_params` pri texte s číslom, preklad na frontende cez katalógy `apiErrors`, texty bez
názvov polí), R111 (možnosť A pri oboch súboroch nad 500 riadkov: v `messagingApi.ts` len čítač chyby, v `conversation_views.py` len miesto „sami so sebou“) a pokyn z 8. 12. 2026 (rozsah K79 podľa návrhu; pôvodná
výnimka sa pri nahradení všeobecnou hláškou naďalej zaznamenáva do logov). Vzhľad sa podľa R49 nemenil.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) nový súbor `messaging/api/messaging_api_errors.py` namiesto opakovania odpovedí v piatich pohľadoch: `group_error_response(exc)` (výnimky služieb skupín), `invalid_group_action_response`, `pinned_message_deleted_response`,
`self_conversation_response`, `shared_offer_unavailable_response` a `shared_profile_unavailable_response`; `_group_error_response` v `group_views.py` ostáva (blokovaný pár dostane starší kód `recipient_unavailable`) a ostatné
výnimky predáva novej funkcii; `conversation_views.py` (R111 A) mení len import a miesto „sami so sebou“ a `message_views.py` dve miesta (pripnutie a začatie konverzácie so sebou);
(b) 18 kódov (v návrhu bolo „asi 15“): `messaging_open_rate_limited`, `messaging_send_rate_limited`, `messaging_mark_read_rate_limited`, `messaging_request_action_rate_limited`, `messaging_group_name_required`,
`messaging_group_limit_exceeded` (s `{max}` = 50), `messaging_group_invite_self`, `messaging_group_invitation_not_pending`, `messaging_group_owner_required` (403), `messaging_group_access_denied` (403),
`messaging_group_not_found`, `messaging_group_invitation_not_found`, `messaging_group_action_invalid`, `messaging_action_failed`, `messaging_pin_deleted_message`, `messaging_self_conversation`,
`messaging_shared_offer_unavailable` a `messaging_shared_profile_unavailable`; každá výnimka skupín má vlastný kód, lebo má vlastný text (jeden spoločný kód by stratil rozdiel medzi „nemáte oprávnenie“ a „nemáte prístup“);
(c) **všeobecná veta a logovanie (pokyn majiteľa):** neznáma výnimka pri akcii so skupinou (predtým `str(exc)` priamo do odpovede) vráti 400 s kódom `messaging_action_failed` a vetou „Akciu sa nepodarilo dokončiť. Skúste to
prosím znova.“; pôvodná výnimka sa zaznamená `logger.error("Neočakávaná chyba pri akcii so skupinou správ", exc_info=exc, extra={"exception_type": …})` (trasovanie aj typ, text výnimky sa používateľovi neukazuje);
(d) stavy odpovedí sa nemenia (400 a 403 ako doteraz); skupina alebo pozvánka, ktorá zmizne medzi vyhľadaním v pohľade a zámkom v službe (súbeh), dostane 400 s kódom `messaging_group_not_found` alebo
`messaging_group_invitation_not_found` (služby vtedy vyhodia `ValueError` s anglickým textom; porovnáva sa s konštantami `GROUP_NOT_FOUND_TEXT` a `INVITATION_NOT_FOUND_TEXT`). Ak skupina alebo pozvánka zmizne **skôr**, než
požiadavka dorazí do pohľadu, vráti pohľad všeobecné 404 `{"detail": "Not found."}` bez kódu: to patrí do K80 (5J, obálka a `Http404`; časť 4, bod 1);
(e) `rate_limit(…, error_code=None)`: nový voliteľný parameter; ak je zadaný, odpoveď 429 nesie popri `error`, `message`, `code: "RATE_LIMITED"`, `remaining_attempts`, `reset_time` a `timestamp` aj `error_code`. Ostatné
použitia `rate_limit` sa nemenia (jeden kód pre všetky 429 rieši 5J, K80). Vety štyroch obmedzení správ boli bez diakritiky („Prilis vela odoslanych sprav…“) a sú napísané slovensky s diakritikou;
(f) text „Pozvánka už nie je čakajúca.“ (`messaging_group_invitation_not_pending`) sa používa aj vtedy, keď je pozvaný používateľ už členom skupiny (služba vtedy vyhodí tú istú výnimku `InvitationNotPending`); text
nemení správanie, len ho treba čítať takto;
(g) neutrálne texty „Ponuka už nie je dostupná.“ a „Profil už nie je dostupný.“ pri zdieľaní nespomínajú blokovanie (aby sa z nich nedalo zistiť); odpoveď vznikne len v súbehu, pretože skrytú, zmazanú alebo vopred
zablokovanú ponuku odmietne pohľad všeobecným 404;
(h) na frontende `getMessagingErrorMessage` číta text cez nový `messagingServerErrorText(err)` = `getApiErrorMessage(err, '')` (prázdny reťazec → `null`): poradie `error`, potom `detail` a `message`, preklad podľa
`error_code` v jazyku rozhrania, v slovenčine text servera. **Technickú anglickú vetu knižnice axios** („Network Error“, „Request failed with status code 404“) rozhranie už nezobrazí: ukáže záložný text akcie v
jazyku rozhrania (rovnaký vzor ako nálezy 306, 412 a K78). Staršie stabilné kódy `code` (`recipient_unavailable`, `message_request_pending`, `message_request_accept_required`, `empty_message_upload`) sa
kontrolujú ako predtým pred prekladom; poradie pri 429, 403 a 404 (text zo servera, záložný text obmedzenia alebo nedostupnosti, všeobecný záložný text) ostáva;
(i) kódy v češtine majú pri „už“ tvar „již“ („Skupina již neexistuje.“, „Pozvánka již neexistuje.“), lebo kontrola kvality prekladov odmieta text zhodný so slovenským; päť nových prekladov pri každom kľúči (cs, pl, en, de,
hu) píše agent a čakajú na rodených hovorcov (nález 176);
(j) formát a dokumentácia: nové súbory sú v tvare `black` pri 88 stĺpcoch, staré súbory nemajú nový rozdiel oproti základu vetvy; každá nová alebo zmenená funkcia, metóda a trieda má docstring (pravidlo `svaply.mdc`),
vrátane pohľadov v `group_views.py`, `offer_share_views.py` a `profile_share_views.py` a vnútorných funkcií dekorátora `rate_limit`: podiel s docstringom v zmenených produkčných backendových súboroch vzrástol z 15 z 89 definícií (16,9 %) na 48
z 95 (50,5 %); všetky nové a zmenené funkcie, metódy a triedy ho majú, zvyšok sú staré nezmenené funkcie
(`message_views.py` 8 z 21, `conversation_views.py` 2 z 34, `rate_limiting.py` 10 z 12), ktoré K79 neprepisoval;
(k) čo K79 nemení (patrí do K80 a K81): texty z formulárov v `message_views.py` (obsah správy, dôvody odmietnutia fotky), ostatné texty `conversation_views.py`, DRF `ValidationError` v zdieľaní ponuky a profilu,
`serializers.py` a všeobecné 404.

## 2. Ako sa pracuje v prostredí

Platí časť 2 kariet `K75_opravy_po_rucnom_teste_K74.md`, `K76_oprava_412_411_410_a_5A.md`, `K77_chyby_nastenky_5B.md` a `K78_obluby_lajky_vyhladavanie_5E.md` (recept na backend, Jest, `black`, zámerné zásahy v kópii a
skúšku v prehliadači vrátane pascí). Doplnky z K79:

- **Celé behy:** backend `cd backend && <venv>/bin/python -m pytest -o addopts= -p no:cacheprovider -q` (asi 154 s), frontend `npx jest --coverage=false` (asi 137 s), `npx tsc --noEmit`, `npm run check:missing-translations`,
  `npm run check:translation-quality`, `npm run check:used-translation-keys`; testy zoznamu `<venv>/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=` (asi 150 s, na pozadí).
- **Zámerné zásahy** bežia v kópii MIMO repozitára (pozri K78): K79 mal **129 zásahov na serveri** (kód každej z 18 chýb premenovaný, zmenený text, nesprávny stav, `error_params` odstránené, mapovanie výnimiek, logovanie,
  pohľady, štyri obmedzenia, slovenské a české znenie v katalógoch, stráž) a **46 vo frontende** (pomocník, čítač v `messagingApi.ts`, katalógy v šiestich jazykoch). Skripty sú v scratchpade mimo repozitára.
- **Skúška v prehliadači (doplnky z K79):** proti lokálnemu skutočnému backendu (Django na SQLite, `next dev`); **Celery musí bežať hneď v procese** (`CELERY_TASK_ALWAYS_EAGER=1`), inak každá úspešná odpoveď čaká asi
  10 s na spojenie s Redis. Kroky, ktoré cez rozhranie spraviť nejde, sa robia mimo okna: druhý účastník volá API (skúšobné kontexty prihlásené cez `ctx.request`, CSRF token z `/api/auth/csrf-token/`), zmeny
  databázy (rola člena, zmazanie skupiny, doplnenie skupiny na 50 účastníkov) robí pomocník cez ORM. **Zastarané okno** (zmena, ktorú okno ešte nepozná) sa v prehliadači nedá vyrobiť jednoducho, lebo správy a
  skupiny sa obnovujú cez WebSocket a pri návrate do okna: skript preto blokuje WebSocket (`page.routeWebSocket(/\/ws\//, () => {})`, pripojenie ostane „naoko“) a po `page.zmraz()` vracia pri obnove zoznamov a
  správ naposledy načítanú odpoveď (`route.fulfill` z uloženej odpovede); odpoveď na samotnú akciu (kliknutie) je vždy skutočná odpoveď backendu. **Obmedzenia počtu požiadaviek** sa skúšajú s
  vlastnými nastaveniami mimo repozitára (`RATE_LIMITING_ENABLED=True`, slovník `RATE_LIMIT_OVERRIDES` s jedným pokusom pre jednu akciu a veľkým limitom pre ostatné); backend sa pre každú skúšku
  reštartuje (čistá pamäť obmedzovača). Všetko, čo sa vypisuje, sú len stavy, áno/nie, počty a časy; texty sa porovnávajú vnútri skriptu.
- **Pasce skriptu kontroly (nie chyby aplikácie; opravené v skripte):** (1) `[role="status"]` nemá len oznámenie (toast), ale aj indikátor načítavania dashboardu (`DashboardContent.tsx`, s `.animate-spin`):
  počítať treba len oznámenia bez neho; (2) na počítači sa správa odošle kliknutím na „Odoslať“ (Enter neodosiela); (3) tlačidlo vytvorenia skupiny na počítači nemá viditeľný názov, jeho názov je text nápovedy
  („Vytvoriť novú skupinovú konverzáciu…“), na mobile je to tlačidlo „Vytvoriť skupinu“; (4) ponuka konverzácie je na počítači v hlavičke (`conversation-actions-trigger`), na mobile v hornej lište: skryté tlačidlo
  v riadku zoznamu má rovnaký názov, ale `data-testid`, takže treba selektor `:not([data-testid])`; (5) text „Žiadosti“ má aj položka bočného menu, záložka žiadostí v module Správy je tlačidlo
  `button:has(> span.truncate)`; (6) **stránka `/dashboard/messages?targetUserId=…` volá „otvoriť konverzáciu“ pri jednej návšteve viackrát** (účinok `DraftConversationDetail.tsx` závisí od `t`, ktorý sa po načítaní
  jazyka zmení, a v režime vývoja sa účinok spúšťa dvakrát): pri obmedzení na jeden pokus dostane 429 už prvá návšteva (4 až 5 volaní, jedno z nich 200). Skúška obmedzenia otvorenia preto neráta „prvá návšteva
  bez oznámenia“; (7) výpis výsledku skúšky nesmie obsahovať text z odpovede servera ani zo stránky: skript vypisuje len druh textu (preklad, záložný, starý, text rozhrania podľa názvu kľúča).
- **Nasadenie vývojárskeho servera:** `next dev` znova vytvoril nesledovaný `frontend/AGENTS.md`; pred commitom sa maže (K77, bod 5).

## 3. Spoločné pasce (viac častí naraz)

1. **Katalóg a pevné počty kľúčov.** Každý nový kľúč `apiErrors.*` ide do všetkých šiestich katalógov v tom istom commite a upraví sa pevný počet v `contexts/__tests__/apiErrorsCatalogs.auth.test.ts` a
   `apiErrorsCatalogs.photos.test.ts` (počet je aj v texte `it(…)`). K79: 191 → 209 (18 kódov), v `sk.json` je po K79 4 727 kľúčov. Kód s `{max}` (`messaging_group_limit_exceeded`) je aj v
   `apiErrorsCatalogs.test.ts`. Päť nových prekladov pri každom kľúči píše agent a čakajú na rodených hovorcov (nález 176): po K79 je to 290 nových prekladov v 5. oblasti (K76: 40, K77: 130, K78: 30, K79: 90).
2. **Stráž kódov chýb** (`backend/accounts/test/test_api_error_codes_catalogs.py`) číta zdroje oblastí stromom `ast`. Tri nové súbory sú v `SUBORY_OBLASTI_5` (`swaply/rate_limiting.py`,
   `messaging/api/messaging_api_errors.py`, `messaging/api/group_views.py`) a test pevne kontroluje množinu kódov oblasti 5 (po K79 58 kódov: 47, 42, 22, 32 a 58 v oblastiach 1 až 5). Stráž vie čítať aj
   `rate_limit(message=…, error_code=…)`: obmedzenia bez `error_code` (ostatné použitia v aplikácii) preskočí (jeden kód pre ne rieši 5J, K80). Skener texty z f-reťazcov pri porovnaní so slovenským katalógom
   preskakuje (hodnota sa za behu mení); text s číslom (`messaging_group_limit_exceeded`) preto kryje vlastný test v `test_api_error_codes_messaging_groups.py`, ktorý porovnáva text s dosadeným číslom so
   slovenským katalógom. Pri pridaní kódu upraviť aj množinu v teste.
3. **`translateApiErrorCode` a čas vykreslenia:** pozri K78, bod 3. Texty chýb správ vznikajú pri udalosti (kliknutie, odpoveď servera), takže ich vie preložiť zaregistrovaný prekladač; nové čítanie chyby žiadny text
   neukladá do stavu.
4. **Dve miery chýb pri obmedzení počtu požiadaviek.** Obmedzenie sa počíta len pri neprečítaných požiadavkách mimo `GET` a len pre prihláseného používateľa; prvé volanie sa počíta a pri `max_attempts = 1`
   dostane 429 až druhé. Skutočné limity: otvorenie konverzácie a vybavenie žiadosti 30 za 5 minút (blok 15), odoslanie správy 120 za 5 minút (blok 10), označenie ako prečítané 300 za 5 minút (blok 5). Označenie ako prečítané beží
   na pozadí a pri chybe rozhranie nič neukáže (len odpoveď servera má kód a preklad).
5. **Veľkosť súborov:** produkčné súbory zmenené v K79 majú pod 500 riadkov okrem dvoch zo schválenej výnimky R111 A: `messagingApi.ts` (539 r., predtým 542) a `conversation_views.py` (503 r., predtým 504); `rate_limiting.py` má
   416 r. (predtým 405), `message_views.py` 469 (465), `group_views.py` 282 (285), `offer_share_views.py` 131 (127), `profile_share_views.py` 121 (117). Nové testové súbory: backendové testy majú 710 a 511 riadkov (testové
   súbory sú podľa `svaply.mdc` z limitu vyňaté; dajú sa deliť, ak to majiteľ bude chcieť), frontendové najviac 211; stráž kódov má po úprave 507 r. (predtým 474; zmena je +41 −8 riadkov a patrí do jej účelu).
6. **Limit zápisu:** poznámka nálezu 385 má 19 171 znakov (strop 20 000, `NAJVIAC_ZNAKOV`). Nepridávať doplnok: nahradiť len vety medzi `STAV 5. OBLASTI` a `KONIEC STAVU 5. OBLASTI` a podrobnosti písať do karty
   dávky a do denníka (`zapis.py zmena`). Do K81 ostáva asi 800 znakov.
7. **Znaky Unicode pri zápise súborov cez nástroje:** pozri kartu K75, časť 3, bod 8.
8. **Medzera v `zapis.py` pre dávku s časťou nálezu** je rovnaká ako pri K77 a K78 (karta K77, časť 3, bod 9): `zapis.py zlucene --vetva K79` aj `rucny-test --vetva K79` skončia s návratovým kódom 2, lebo K79 žiadny
   nález neuzavrela (385 ostáva otvorený). Zlúčenie a ručný test sa zapíšu cez `zapis.py zmena` (denník) a úpravu bloku „STAV 5. OBLASTI“ v poznámke 385; podrobne v časti 7.

## 4. Nález 385 po K79 a čo K79 zistil pre ďalšie časti

Stav častí 5. oblasti (plné znenie v `karty/K75_podklady_oblast5.md` a v poznámke nálezu 385): **5A hotová (K76)**, **5B hotová (K77)**, **5E hotová (K78; zlúčené, ručný test prešiel)**, **5D hotová (K79; čaká na
zlúčenie a ručný test)**, 5J, 5G a 5H čakajú (K80), výnimky (5C, 5F, 5I, 5K, zvyšok 5E a 5H), 5L, 5M a zatvorenie nálezu (K81; zatvorenie len po súhlase majiteľa). Fronta: položka 385 je na K80 až K81.

Čo K79 zistil, čo sa týka ďalších častí (nezmenené, len nahlásené):

1. **Všeobecné 404 bez kódu (K80, 5J).** Skupina alebo pozvánka, ktorá zmizne skôr, než požiadavka dorazí do pohľadu (vlastník skupinu vymazal, pozvánka zrušená), dostane od pohľadu (`get_object_or_404`,
   `_conversation_for_user_or_404`) všeobecné `{"detail": "Not found."}`: rozhranie ukáže anglickú vetu „Not found.“ v každom jazyku (overené v prehliadači: skúšky `zostava_*`, 8 z 8). Kódy
   `messaging_group_not_found` a `messaging_group_invitation_not_found` vzniknú len pri súbehu dvoch požiadaviek (kryjú ich backendové testy). Oprava patrí do spoločného spracovania `Http404` v 5J.
2. **Text „Používateľovi momentálne nie je možné napísať.“ pri každej chybe otvorenia (otázka pre majiteľa, vzhľad R49).** Keď otvorenie konverzácie zlyhá (aj pri 429 alebo pri konverzácii so sebou), ukáže stránka
   `/dashboard/messages?targetUserId=…` popri oznámení s presným dôvodom aj trvalú vetu „Používateľovi momentálne nie je možné napísať.“ (`DraftConversationDetail.tsx`: stav `!draft`). Pri obmedzení počtu požiadaviek
   je to zavádzajúce (používateľ môže písať, len ho obmedzovač zdržal). Správanie sa nezmenilo a K79 ho neupravoval; rozhodnutie o zmene textu alebo vzhľadu je na majiteľovi.
3. **Opakované „otvoriť konverzáciu“ pri jednej návšteve.** Účinok v `DraftConversationDetail.tsx` závisí od `t`, takže sa po načítaní jazyka spustí znova; každé spustenie je volanie na server, ktoré sa počíta do
   obmedzenia (30 za 5 minút). Pre bežného používateľa to limit zrejme nedosiahne; správanie nie je nové a K79 ho nemenil.
4. **Ostatné 429 bez kódu (K80, 5J).** Zoznam konverzácií a správ (`messages.loadRateLimited`) a ďalšie použitia `rate_limit` a `api_rate_limit` dostávajú 429 bez `error_code`; po K80 majú mať jeden spoločný kód.
5. **Formulárové texty správ (K80, 5J).** Texty z `message_views.py` (obsah správy, dôvody odmietnutia fotky), z DRF `ValidationError` v zdieľaní ponuky a profilu a zo `serializers.py` ostávajú bez kódu; veta
   „Vyberte aspoň jedného príjemcu.“ je jediná z nich, ktorú používateľ pri bežnom použití neuvidí (rozhranie nepošle prázdny výber).
6. **Kód `messaging_action_failed` je z rozhrania nedosiahnuteľný** (kryjú ho testy a priame volanie): vznikne len pri chybe v kóde servera, ktorú zaznamená log.
7. **Preklady:** 90 nových prekladov (18 kódov × 5 jazykov) čaká na rodených hovorcov (nález 176).
8. **Čakajúce otázky pre majiteľa** (kladú sa pri probléme, R93): chyby profilovej fotky (5L, R99 (1) a (2)), R12 (2FA, 5M), text hlášky `name_invalid_characters` (nespomína apostrof a bodku), otázka 5 návrhu K76 (pravidlo
   o celom Jeste v `POSTUP.md`), bod 2 vyššie a zatvorenie nálezu 385.

## 5. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

Pri každom bode je uvedené, ako je overené: **prehliadač** (Chromium; mobil 390 × 844 s dotykom alebo počítač 1280 × 900; nie skutočný iPhone), **skutočný iPhone** (len ručný test majiteľa), **test so zapojením
ako v produkcii** (Jest alebo pytest) alebo **len čítanie kódu**. Čo nie je overené, je tak aj nazvané. Mobilné zobrazenie v Chromiu nenahrádza skutočný iPhone.

1. **Cesta používateľa pred kódom.** Text chyby servera ukazuje používateľovi `getMessagingErrorMessage` v 14 súboroch (čítanie kódu: `grep` na `getMessagingErrorMessage`): hlásenia pri odoslaní správy, otvorení
   konverzácie, žiadostiach o správu, skupinách (vytvorenie, úprava, pozvanie, odobratie, opustenie, vymazanie, odpoveď na pozvánku), pripnutí a zdieľaní. Dosiahnuteľné z rozhrania (prehliadač, lokálny skutočný
   backend): odpoveď na pozvánku, ktorá už nie je čakajúca (400), vlastník, ktorý už nie je vlastníkom (403), odobratie člena, ktorý už skupinu opustil (403), plná skupina (400, 50 účastníkov), pozvanie člena, ktorý
   už pozvánku prijal (400), pripnutie správy, ktorú medzitým zmazal autor (400), konverzácia so sebou cez adresu (400), obmedzenia počtu požiadaviek (otvorenie, odoslanie, vybavenie žiadosti; pri
   obmedzení na jeden pokus) a výpadok siete pri odosielaní. Dosiahnuteľné len zmenou požiadavky (prehliadač s podvrhnutou požiadavkou): pozvanie samého seba a neplatná akcia pozvánky (rozhranie posiela len
   platné). Z rozhrania nedosiahnuteľné (kryjú ich testy a priame volania): skupina bez názvu (rozhranie to odmietne samo), kódy `messaging_group_not_found` a `messaging_group_invitation_not_found` (len súbeh),
   zdieľanie ponuky a profilu, ktoré medzitým zmizlo (len súbeh), `messaging_action_failed` (len chyba v kóde servera) a vytvorenie skupiny s viac ako 49 pozvanými (rozhranie to nedovolí a server to
   odmietne ešte pred službou, K80).
2. **Testy so skutočným jazykom.** Nové frontendové testy, ktoré ukazujú text, berú skutočné katalógy `messages/*.json` všetkých šiestich jazykov: `messagingApi.chybaServera.test.ts` (138 testov: čítač chyby, poradie
   textu a prekladu pri 429, 403, 404 a 400, neznámy kód, chýbajúci parameter, odpoveď brány, výpadok siete, staršie kódy), `CreateGroupConversationModal.chybaServera.test.tsx` (33) a
   `GroupSettingsModal.chybaServera.test.tsx` (24: okná so skutočným `LanguageProvider`), `messagingServerErrorText.test.ts` (10) a `apiErrorsCatalogs.messaging.test.ts` (28: 18 kódov × 6 jazykov, zástupné znaky,
   prázdne a zhodné preklady). Očakávané texty sú z katalógov alebo pevné. Backend: 40 nových testov (`test_api_error_codes_messaging_groups.py` 24, `test_api_error_codes_messaging_other.py` 16) kontroluje pre každý kód stav,
   `error_code`, text so slovenským katalógom, `error_params` a že pôvodná výnimka sa pri všeobecnej vete zaznamená do logu; testy volajú skutočné pohľady cez `APIClient`. Označenie: test so zapojením ako v produkcii.
3. **Vlastná kontrola v Chromiu** (prehliadač, nie iPhone). Proti lokálnemu skutočnému backendu (Django na SQLite, `next dev`), počítač (1280 × 900) aj mobil (390 × 844 s dotykom), slovensky aj anglicky. Skript je v
   scratchpade mimo repozitára; jeho zásady sú v časti 2. Češtinu, poľštinu, nemčinu a maďarčinu som v prehliadači neskúšal (tie kryjú len testy Jest so skutočnými katalógmi).
   Výsledky na novom kóde: **76 z 76 skúšok prešlo** (jeden čistý beh celej matice a opravené skúšky obmedzení):
   - **Chyby skupín, pripnutie a konverzácia so sebou** (9 skúšok × počítač aj mobil × slovensky aj anglicky = **36 z 36**): v každej skúške server odpovedal očakávaným stavom s očakávaným `error_code`, ukázalo sa jedno
     oznámenie s presným textom z katalógu v zvolenom jazyku (v angličtine nie slovenský ani starý anglický text) a nič iné: odpoveď na pozvánku, ktorá už nie je čakajúca; neplatná akcia pozvánky (zmenená adresa);
     vlastník, ktorý už nie je vlastníkom; odobratie člena, ktorý už skupinu opustil; plná skupina (50 účastníkov, text s číslom 50 bez zástupného znaku); pozvanie samého seba (zmenená požiadavka); pozvanie člena,
     ktorý už pozvánku prijal; pripnutie zmazanej správy; konverzácia so sebou (adresa).
   - **Bežné cesty** (vytvorenie skupiny, prijatie pozvánky, odoslanie správy × počítač aj mobil × slovensky aj anglicky = **12 z 12**): úspech bez červeného oznámenia; vytvorenie skupiny ukáže „Skupina bola vytvorená.“
     (v danom jazyku), správa pribudne.
   - **Zostávajúce všeobecné 404** (skupina alebo pozvánka zmizla skôr, než požiadavka dorazila; 2 skúšky × 4 kombinácie = **8 z 8** v zmysle „správa sa tak, ako je zapísané v časti 4, bod 1“): stav 404, žiadny
     `error_code`, ukáže sa všeobecný text servera; nepatrí do K79.
   - **Obmedzenia počtu požiadaviek** (backend reštartovaný s jedným pokusom pre jednu akciu; 4 akcie × 4 kombinácie = **16 z 16**): otvorenie konverzácie (stav 429, `error_code`, oznámenie s prekladom; stránka volá
     otvorenie viackrát, časť 2, bod 6), odoslanie správy, vybavenie žiadosti o správu (odstránenie žiadosti) a označenie ako prečítané (rozhranie nič neukáže, kontroluje sa odpoveď servera: stav 429, `error_code`,
     slovenský text s diakritikou, pôvodný kód `RATE_LIMITED` ostal).
   - **Výpadok siete** (lietadlový režim: `ctx.setOffline`, odoslanie správy; 4 kombinácie = **4 z 4**): ukáže sa záložný text akcie v jazyku rozhrania („Správu sa nepodarilo odoslať. Skúste to znova.“,
     „Failed to send the message. Please try again.“), nie „Network Error“.
   - **Ten istý skript na starom kóde** (základ vetvy `d2ca0399` ako zvláštny pracovný strom mimo repozitára; počítač, angličtina): starý backend s novým frontendom: **12 z 12 skúšok neprešlo** (9 chýb skupín a
     správ: starý slovenský alebo anglický text a žiadny `error_code`; 3 obmedzenia: vety bez diakritiky bez kódu). Nový backend so starým `messagingApi.ts` (súbor dočasne vrátený z `HEAD`, po behu obnovený, kontrolný
     súčet súboru sa zhoduje): **11 z 11 neprešlo** (9 chýb: v angličtine sa ukázal slovenský text servera, hoci server kód poslal; výpadok siete: „Network Error“; obmedzenie odoslania: slovenský text v angličtine). Skript
     teda odlišuje nový backend aj nový frontend od starých.
   - **Chyby v skripte, nie v aplikácii** (opravené v skripte): časť 2, bod „Pasce skriptu kontroly“ (1 až 6); zastarané okno sa najprv aktualizovalo cez WebSocket (preto blokovanie spojenia); nesprávne
     predpoklady o cestách (odstránenie člena zo skupiny, ktorý už neexistoval, je 404 už v pohľade; preto skúška „člen medzitým odišiel“).
   - **Neoverené:** skutočný iPhone, produkčné prostredie, skutočné zastarané okno bez simulácie (dve zariadenia), jazyky cs, pl, de a hu v prehliadači, skutočné limity (30, 120, 300) bez zníženia.
4. **Manuál prejdený proti kódu** (čítanie kódu a katalógov, nie iPhone). Krok 28 som prešiel vetu po vete proti kódu a katalógom.
   (1) Texty: skriptom som porovnal všetkých 55 rôznych textov v úvodzovkách s katalógmi `messages/sk.json` a `messages/en.json`: 48 sa zhoduje (z toho texty rozhrania, ktorých kľúč sa v zdrojovom kóde naozaj
   používa, a texty chýb z `apiErrors`), 7 nie je v katalógu zámerne (vzorový názov skupiny „Test K79“, tvar „Nastaveniach skupiny“, označenia nástrojov prehliadača „Offline“ a znak „=“, starý text servera „Deleted messages
   cannot be pinned.“, technická veta „Network Error“ a všeobecné „Not found.“, ktoré krok uvádza ako „dosiaľ“); nezhoda 0.
   (2) Cesty a podmienky: tlačidlo vytvorenia skupiny a okno „Nová skupina“ (`CreateGroupConversationModal.tsx`, `GroupUserPicker.tsx`), pozvánka s „Prijať“ (`GroupInvitationMessageCard.tsx`), ponuka konverzácie
   a „Nastavenia skupiny“ (`ConversationActionsMenu.tsx`), „Odobrať“, „Opustiť skupinu“ a „Vymazať skupinu“ (`GroupSettingsModal.tsx`), „Pripnúť správu“ (menu správy) a vymazanie správy s potvrdením „Vymazať správu?“
   (`MessageActionsMenu.tsx`, `DeleteMessageConfirmModal.tsx`), „Poslať správu“ na profile (`ProfileDesktopHeader.tsx`, `ProfileMobileView.tsx`); limity v bodoch o obmedzeniach sú z `swaply/rate_limiting.py`
   (30, 120, 300 a 30 požiadaviek za 5 minút, blok 15, 10, 5 a 15 minút). Obnova okna: zoznam konverzácií sa obnovuje pri `focus`, `visibilitychange` a pravidelne (`ConversationsList.tsx`), preto sú body o zastaranom
   okne označené ako nepovinné a náročné na načasovanie; skutočné zastarané okno som neskúšal (len simulované v prehliadači).
5. **Hraničné vstupy a rovnaký vzor inde.** Hraničné vstupy (test): skupina s 49 a 50 aktívnymi účastníkmi a pozvanie 51. (kód limitu s `{max}`), prázdny a medzerový názov skupiny, názov pri úprave, pozvanie samého seba,
   pozvanie člena, ktorý je už v skupine, pozvánka už prijatá, odmietnutá a zrušená, odpoveď na cudziu pozvánku, neplatná akcia pozvánky, vlastník skupiny opúšťa skupinu, člen, ktorý odišiel, zmazaná správa pri pripnutí
   a zrušenie pripnutia, zdieľanie ponuky a profilu s blokovaním, obmedzenie bez `error_code` a s ním, výnimka bez textu, výnimka s textom `str(exc)` (nesmie ísť do odpovede), neznáma výnimka (log); frontend: chyba bez
   odpovede, odpoveď bez tela, `error` nie je text, medzerový text, neznámy kód, kód bez parametrov, chýbajúca hodnota `{max}`, `detail` bez `error`, odpoveď brány v HTML, výpadok siete, staršie kódy `code`. Rovnaký vzor
   inde (`grep` na čítače `data?.error`, `getMessagingErrorMessage` a `rate_limit(`): zostávajúce miesta sú v iných častiach (K80 a K81, časť 4).
6. **Vlastný diff ako cudzí** (čítanie kódu). Celý produkčný diff vetvy proti základu (`74464618`) som prečítal pred pushom (nový `messaging_api_errors.py`, päť pohľadov, `rate_limiting.py`, `messagingApi.ts` a nový
   `messagingServerErrorText.ts`, šesť katalógov) a nové testy som prešiel podľa názvov, veľkostí a popisov (7 nových testových súborov: 2 backendové a 5 frontendových; popisy po slovensky, žiadny test nie je zmäkčený ani
   preskočený). Skenom pridaných riadkov som hľadal osobné údaje a prihlasovacie údaje: skúšobné adresy sú `…@example.invalid` len v skripte mimo repozitára, vo vetve nie je žiadny token ani kľúč. Z čítania vyplynulo:
   docstringy `shared_offer_unavailable_response` a `shared_profile_unavailable_response` tvrdili, že rovnaký text dostane aj skrytá a zmazaná ponuka, čo nie je pravda (tú odmietne pohľad všeobecným 404); spresnené.
   Nenašiel som nič, čo by si pred pushom vyžiadalo ďalšiu zmenu aplikácie.
7. **Plné behy na finálnom kóde** (test so zapojením ako v produkcii, nie iPhone ani produkcia). Backend: 3 222 prešlo, 24 preskočených (vo vetve pribudlo 40 nových testov v dvoch súboroch, ostatné
   zmeny sú úpravy stráže katalógov); Jest: 840 sád a 14 694 testov prešlo; `tsc --noEmit` bez chýb; kontroly prekladov prešli (4 727 kľúčov v `sk.json`, v ostatných jazykoch nič nechýba ani nepribudlo, použité
   kľúče platné); ESLint na všetkých zmenených a pridaných súboroch `frontend/src` a `ruff` s nastavením projektu na zmenených backendových súboroch bez nálezu (backend, Jest a `tsc` bežali celé). **Zámerné zásahy do kódu v kópii mimo repozitára: 129 na serveri a 46 vo frontende**;
   všetky sú zachytené testom. Pri prvom behu jeden zásah serverových súborov prežil (zmena slovenského textu
   `messaging_group_limit_exceeded` v katalógu: katalógové zásahy sa vtedy spúšťali len proti stráži, ktorá texty z f-reťazcov
   preskakuje); pri opakovaní s vlastným testom `test_text_s_cislom_zodpoveda_katalogu_po_slovensky` ho test zachytil (1 neprešiel,
   23 prešlo), takže s úplnou sadou testov sú zachytené 129 zo 129. Základný beh bez zásahu prešiel (server 49 prešlo a 1
   preskočený; frontend 205 a 314 testov) a po behu sa zasiahnuté súbory vrátili do pôvodného stavu (kontrolný súčet). Testy zoznamu (`docs/zoznam-nalezov/testy`, spustené po zápise do zoznamu): 751 prešlo, 1 preskočený (163 s); `build.py --check` v poriadku („ZOZNAM.md zodpovedá dátam“).

## 6. Dopad na E2E

**Žiadny.** Overené skenom (8. 12. 2026; E2E som nespúšťal a nemenil, to robí Codex): 163 súborov v `frontend/e2e` a `playwright.config.ts` a `docs/playwright-odovzdanie.md` neobsahujú žiadny z odstránených textov
(„Prilis vela…“ pri štyroch obmedzeniach, „Nemôžete začať konverzáciu sami so sebou.“, „Názov skupiny je povinný.“, „Skupina môže mať maximálne 50 účastníkov.“, „Nemôžete pozvať samého seba.“, „Pozvánka už nie je
čakajúca.“, „Nemáte oprávnenie.“, „Nemáte prístup.“, „Neplatná akcia.“, „Deleted messages cannot be pinned.“, „Conversation not found.“, „Invitation not found.“, „Network Error“) ani sa nespolieha na nové kódy
(`messaging_*`, `error_code`, `RATE_LIMITED`). Rozhranie sa nezmenilo (žiadne nové ani zmenené `data-testid`, štítky ani rozloženie); mení sa len text chyby, ktorý E2E nekontroluje. `git diff` vetvy neobsahuje žiadny
súbor v `frontend/e2e/**`, `frontend/playwright.config.ts` ani `docs/playwright-odovzdanie.md`.

## 7. Ručne po nasadení (majiteľ) a čo robí ďalší agent

Po zlúčení a nasadení vetvy `K79` je podrobný ručný krok **28 manuálu `sablony/dymovy_test.md`** (podmienený „Len po dávke K79“; je posledným commitom vetvy). Pokrýva bežné cesty (vytvorenie skupiny, prijatie
pozvánky, správy, pripnutie, otvorenie konverzácie z profilu), výpadok siete pri odoslaní správy a nepovinne konverzáciu so sebou (len počítač) a tri chyby zo zastaraného okna (pozvánka, ktorá už nie je čakajúca; člen,
ktorý skupinu opustil; pripnutie správy, ktorú autor vymazal), na iPhone aj počítači, slovensky a anglicky. Na iPhone testuj ako účet A v nainštalovanej aplikácii Svaply otvorenej z plochy (PWA). Účet B otvor v
súkromnom okne Safari alebo na druhom zariadení. Pri teste na počítači otvor účet A v bežnom okne a účet B v súkromnom okne alebo na druhom zariadení.
Pri troch nepovinných skúškach so zastaraným oknom (prijatie pozvánky, odchod člena a pripnutie vymazanej správy) použi na iPhone druhé zariadenie s vlastným pripojením. Počas odpojenia iPhonu vykonaj druhý krok na zariadení, ktoré zostáva online.
Ručne sa nedajú vyvolať: obmedzenia počtu požiadaviek (blok na
5 až 15 minút), plná skupina, pozvanie samého seba, neplatná akcia pozvánky, skupina bez názvu, zdieľanie ponuky alebo profilu, ktoré medzitým zmizlo, a všeobecná chyba servera (kryjú ich testy a skúška v
prehliadači). Agent neoveril v skutočnom prostredí: ako sa chyby ukážu na skutočnom iPhone, a skutočné zastarané okno na dvoch zariadeniach.

**Zápis po zlúčení** (`zapis.py zlucene` a `rucny-test` pre K79 nefungujú, časť 3, bod 8). Každý zápis najprv vyskúšaj s `--na-sucho` pred názvom príkazu, výstup presmeruj do súboru a skontroluj návratový kód:

1. `zapis.py zmena --json` s dátumom a textom „K79 zlúčená do `main` (PR #…, hash …), časť 5D čaká na ručný test (krok 28)“.
2. Po kroku 28 `zapis.py zmena --json` s výsledkom „prešiel“ alebo „neprešiel: krok 28, čo sa stalo“ a úprava vety o 5D v bloku „STAV 5. OBLASTI“ poznámky 385 (`zaznamy_nove_01.py`: „zlúčené, PR #…, ručný test
   prešiel“ alebo „neprešiel“; nepridávať doplnok, dĺžka poľa pod 20 000 znakov), potom `fronta.py` (veta „vetva K79 čaká na zlúčenie a ručný test“ v položke 385) a `build.py` a `build.py --check`.
3. Ak ručný test neprejde, chyba sa zapíše ako nový nález (`zapis.py novy`) a oprava ide do ďalšej dávky pred K80.

Potom K80 = časť 5J nálezu 385 (obálka DRF, jeden kód 429, CSRF, `Http404`) spolu s 5G (kontakt) a 5H (push a úvodné obrazovky), podľa podkladov `karty/K75_podklady_oblast5.md`: pred prácou prečítať kapitoly 1 až 4
podkladov a časti 5J, 5G a 5H, potom `zapis.py stav`. Čo čaká na rozhodnutie majiteľa, je v časti 4 (bod 8). Google prihlásenie so zrušením (K74, krok 21) sa nikdy neoverilo ručne; ostáva nepovinné.
