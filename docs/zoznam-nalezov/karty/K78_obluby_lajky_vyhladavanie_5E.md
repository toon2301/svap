# K78: chyby obľúbených, lajku profilu, načítania cudzieho profilu a vyhľadávania majú kód a preklad: časť 5E nálezu 385

**Vetva:** `K78` z `main` `c3a92f95` (po PR #361). **Agent:** Claude. **Zadanie:** majiteľ 8. 12. 2026: schválil K78 v navrhovanom rozsahu (len časť 5E nálezu 385; bez zmeny vzhľadu; nález 385 sa nezatvára),
pri otázke 1 vybral možnosť A (rozhodnutie R110: minimálna úprava súboru `app/search/page.tsx`, ktorý má nad 500 riadkov, a to len dvoch miest čítania chyby), potvrdil, že všetky 4 povinné manuálne testy K77
prešli na počítači aj na mobile bez nových nálezov (zápis v commite `e9132228`), a požiadal o dôkladnosť a o dodržanie navrhnutého postupu. Posledná veta jeho správy bola useknutá (zostal len fragment „ času.“):
agent ju nevedel zaradiť a nepovažoval ju za pokyn, rozsah držal podľa návrhu. PR otvára a zlučuje majiteľ.

**Stav k 8. 12. 2026:** časť 5E (obľúbené, lajk profilu, načítanie cudzieho profilu a vyhľadávanie majú `error_code` a preklad v jazyku rozhrania) je hotová a zapísaná v poznámke nálezu 385 (blok „STAV 5. OBLASTI“) a v
denníku zmien. Nález 385 ostáva otvorený (zatvorenie je v K81 so súhlasom majiteľa). Žiadny nový nález sa nezapísal; čo K78 zistil pre ďalšie časti, je v časti 4. Ručný krok po nasadení je **krok 27** manuálu
`sablony/dymovy_test.md` (posledný commit vetvy). Vetva čaká na zlúčenie a ručný test; `zapis.py zlucene` a `rucny-test` pre ňu zatiaľ nefungujú (karta K77, časť 3, bod 9, a časť 7 tejto karty).

**Ako čítať túto kartu bez konverzácie:** časť 1 hovorí, čo sa robilo a v akom poradí; časť 2, ako sa v prostredí pracuje (dopĺňa karty K75, K76 a K77); časť 3, čo je spoločné pre viac častí; časť 4, kam sa 385
posunul a čo K78 zistil; časť 5 je kontrola po sebe (R103); časť 6 dopad na E2E; časť 7 čo sa robí ručne po nasadení a čo robí ďalší agent.

## 1. Obsah dávky a poradie commitov

| Poradie | Časť | Čo sa mení | Schválenie | Plán a testy sú v | Commit | Stav |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | zápis po K77 | zlúčenie PR #361, ručný test K77 (všetky 4 povinné prešli na počítači aj mobile, bez nových nálezov), rozhodnutie R110 (A), štart K78 | pokyn majiteľa | zoznam | `e9132228` | hotovo |
| 1 | 5E (server) | nový `accounts/views/search_api_errors.py` (41 r.) a pohľady obľúbených, lajku profilu, detailu profilu, verejného a globálneho hľadania a hľadania na nástenke posielajú popri texte `error_code` (pri čísle aj `error_params`); 6 nových kódov; katalógy `apiErrors` 185 → 191 kľúčov vo všetkých šiestich jazykoch; stráž kódov má 7 nových súborov (oblasť 5: 34 → 40 kódov); 20 nových testov a úprava šiestich starších testových súborov | schválený rozsah K78 | poznámka 385, blok „STAV 5. OBLASTI“ | `56ca8ab4` | hotovo |
| 2 | 5E (frontend: pomocníci, profil, nástenka) | nový `getServerErrorText` (`lib/apiError.ts`) a `translateApiErrorCodeWith` (`lib/apiErrorTranslation.ts`); `foreignProfileHelpers.ts` (obľúbené, lajk a načítanie cudzieho profilu) a `hooks/useSearchApi.tsx` (hľadanie na nástenke) ukážu preklad kódu v jazyku rozhrania; testy so skutočnými katalógmi | schválený rozsah K78 | poznámka 385 | `dbd4fb33` | hotovo |
| 3 | 5E (frontend: stránka `/search`) | `app/search/page.tsx`: dve miesta čítania chyby cez `getServerErrorText` (výnimka R110 A; 663 → 658 riadkov) a nový test `page.serverErrors.test.tsx` (174 testov) | R110 A | poznámka 385 | `c414d225` | hotovo |
| 3a | formát | testy 5E v tvare `black` (nové testy a upravené riadky starých) | | časť 2, bod o `black` | `37851847` | hotovo |
| 3b | test | prenos `error_params` v pomocných funkciách profilu (zásahy P2, P4 a P8 v kópii predtým nepadli na žiadnom teste) | | časť 5, bod 7 | `7c48f2dc` | hotovo |
| – | zápis a karta | `zapis.py zmena` (denník), fronta (385 na K79 až K81), blok stavu v poznámke 385, hlavička stavu, táto karta | | zoznam | commit „Zoznam: …“ | hotovo |
| 4 | manuál | `sablony/dymovy_test.md`: nový podmienený krok 27 „Len po dávke K78“ | | krok 27 | posledný commit vetvy (`git log -1 --format=%h -- docs/zoznam-nalezov/sablony/dymovy_test.md`) | musí ostať posledný |

Pravidlá commitov (z `AGENTS.md`, `POSTUP.md` a `.cursor/rules/svaply.mdc`): jedna časť = jeden commit (server a frontend sú osobitne); prvý riadok najviac 72 znakov, po slovensky (`K78: …` pre kód, `Zoznam: …` pre zápisy,
`Manuál: …` pre manuál); manuálny krok je POSLEDNÝ commit dávky; agent len `git push -u origin K78` (nikdy `--force`), PR otvára a zlučuje majiteľ. Zápisy do zoznamu: najprv `zapis.py --na-sucho` (globálny prepínač
pred podpríkazom), potom ostro, výstup presmerovať do súboru a čítať návratový kód (0 až 3; pri rúre `| tail` sa kód stratí), nakoniec `build.py` a `build.py --check`.

**Rozhodnutia majiteľa, o ktoré sa dávka opiera:** R96 a R98 (postup pre všetky oblasti nálezu 385: `error_code` popri texte, `error_params` pri texte s číslom, preklad na frontende cez katalógy `apiErrors`, texty bez
názvov polí), R110 (možnosť A: v `app/search/page.tsx` len dve miesta čítania chyby) a pokyn z 8. 12. 2026 (rozsah K78 podľa návrhu). Vzhľad sa podľa R49 nemenil.

**Technické rozhodnutia agenta (R93, bez zmeny schváleného správania):**
(a) nový súbor `accounts/views/search_api_errors.py` namiesto opakovania odpovedí v troch súboroch hľadania: konštanta `SEARCH_MAX_QUERY_LENGTH = 100` a dve funkcie (`search_query_too_long_response`,
`invalid_search_parameter_response`); `search.py` a `search_global.py` používajú obe (`MAX_Q_LEN` v `search_global.py` ostáva ako názov, ale berie hodnotu z konštanty), `dashboard_views/search.py` len druhú (šesť miest; dlhý výraz tam server mlčky skráti na 100 znakov); limit 100 má teraz jedno
miesto (predtým číslo napevno v `search.py` a `MAX_Q_LEN` v `search_global.py`);
(b) jeden kód `user_not_found` pre všetky cesty „používateľ sa nenašiel alebo sa nesmie zobraziť“ (obľúbené, detail profilu, zručnosti, zoznam lajkujúcich, lajk): ide o tú istú situáciu a ten istý text; pri
súkromnom a blokovanom profile je odpoveď zámerne rovnaká ako pri neexistujúcom (zisťovať sa to nedá);
(c) `favorite_type_unsupported` pre vetvu s nepodporovaným typom obľúbených: z rozhrania je nedosiahnuteľná (rozhranie posiela len `user`) a ostáva ako ochrana; jej text mal gramatickú chybu („Podporované sú iba
obľúbení používatelia.“), je opravený;
(d) texty: tykanie ako inde v aplikácii („Nemôžete si pridať…“ → „Nemôžeš si pridať…“); texty bez diakritiky („Pouzivatel nebol najdeny“, „Nemozes dat like vlastnemu profilu.“) a anglická veta „Invalid query parameter.“
nahradené slovenskými vetami s diakritikou; text príliš dlhého výrazu je „Hľadaný výraz môže mať najviac {max} znakov.“ (R98: bez názvu poľa `q`), číslo ide v `error_params.max`;
(e) `search_parameter_invalid` je jeden kód pre všetky odmietnuté parametre hľadania (`catalog_names`, krajina a okres na nástenke, neplatné čísla): hláška nepomenúva parameter (R98);
(f) na frontende nový `getServerErrorText(error)` namiesto `getApiErrorMessage`: berie len `error` a `error_code` (nie `detail`, `message` ani správu výnimky), takže výpadok siete alebo odpoveď brány neukáže technickú
anglickú vetu; bez textu servera vráti `undefined` a rozhranie ukáže preložený všeobecný text miesta („Nepodarilo sa načítať výsledky.“). Má rovnakú sémantiku ako `feedServerErrorMessage` z K77 (časť 4);
(g) chyba načítania profilu sa v stave drží ako druh zlyhania (`ProfileLoadFailure`) a text sa preloží až pri vykresľovaní cez `t` aktuálneho jazyka (`translateApiErrorCodeWith`): efekt s načítaním si pamätá `t` zo
spustenia a `LanguageProvider` registruje prekladač chýb až po vykreslení, takže hotový text by ostal v pôvodnom jazyku; hlášky akcií (kliknutie) používajú zaregistrovaný prekladač ako inde;
(h) výnimka R110 A: v `app/search/page.tsx` sa zmenili len dve miesta (`setError(getServerErrorText(err) ?? '')` a `setGlobalError(...)`), súbor je o päť riadkov kratší; nová logika je v pomocníkoch;
(i) čo sa v 5E nemení: `{"error": "user_not_found"}` v `user_blocks.py` a portfólio s kódom `user_not_found` v inom tvare patria do K81 (zjednotenie; časť 4);
(j) formát a dokumentácia: nové súbory sú v tvare `black` pri 88 stĺpcoch (`pyproject.toml`), staré súbory nemajú nový rozdiel oproti základu vetvy; každá nová alebo zmenená funkcia, metóda a trieda má docstring
(pravidlo `svaply.mdc`): podiel s docstringom v zmenených backendových súboroch vzrástol z 38,6 % (17 z 44) na 77,3 % (34 z 44; zvyšok sú staré pomocné funkcie cache a vnútorné triedy `Meta`, ktoré sa nemenili).

## 2. Ako sa pracuje v prostredí

Platí časť 2 kariet `K75_opravy_po_rucnom_teste_K74.md`, `K76_oprava_412_411_410_a_5A.md` a `K77_chyby_nastenky_5B.md` (recept na backend, Jest a skúšku v prehliadači vrátane pascí 1 až 10 z K77). Doplnky z K78:

- **Celé behy:** backend `cd backend && <venv>/bin/python -m pytest -o addopts= -p no:cacheprovider -q` (asi 134 s), frontend `npx jest --coverage=false` (asi 157 s), `npx tsc --noEmit`, `npm run check:missing-translations`,
  `npm run check:translation-quality`, `npm run check:used-translation-keys`; testy zoznamu `<venv>/bin/python -m pytest docs/zoznam-nalezov/testy -q -p no:cacheprovider -o addopts=` (asi 150 s, na pozadí).
- **`black` pre nové súbory:** nový Python súbor musí prejsť `black` (`pyproject.toml`, 88 stĺpcov), inak pribudne nový rozdiel; v K78 sa to zistilo až pri kontrole po sebe (nový testový súbor a štyri upravené riadky) a oprava je
  osobitný commit `37851847`. Pri starých súboroch sa porovnáva počet riadkov v `black --diff` so základom vetvy (`git show c3a92f95:<cesta>` cez `--stdin-filename`).
- **Zámerné zásahy** (skúšobné pokazenia) bežia v kópii MIMO repozitára (`<scratchpad>/k78/mut/backend` s priečinkom `frontend/messages` vedľa, lebo stráž katalógov číta `BACKEND_DIR.parent / "frontend" / "messages"`,
  a `<scratchpad>/k78/mutfe` s odkazom na `node_modules`): zoznam `(názov, súbor, pôvodný text, nový text)` s kontrolou, že sa text nachádza presne raz, cielené testy a obnova súboru po každom zásahu. K78 mal 53
  zásahov na serveri a 33 vo frontende (časť 5, bod 7). Skripty sú v scratchpade mimo repozitára.
- **Pokrytie docstringami** sa meria vlastným skriptom (`ast`: funkcie, metódy a triedy so `ast.get_docstring`); pravidlo `svaply.mdc` ukladá cieľ aspoň 80 %.
- **`zapis.py stav`** ukazuje „Ďalšie voľné: dávka K<n>“ ako najvyššie číslo z kariet `karty/K<n>_*.md`, z vetiev hotových položiek a z prvých čísel dávok vo fronte plus jedna (`_dalsia_davka` v
  `zapis_stav.py`). Položka 385 má vo fronte „K79 až K81“, preto `stav` po K78 ukáže K80, hoci prácu na 385 (K79 = 5D) treba robiť podľa fronty, nie podľa tohto výpisu. Poznámka v štartovom zázname
  denníka K78 („po vzniku karty K78 sa to vyrovná“) neplatila: karta hodnotu nemení, rozhoduje prvé číslo dávky vo fronte.
- **Skúška v prehliadači (doplnky z K78):** profil cudzieho používateľa je na `/dashboard/users/<slug>`; na počítači je lajk tlačidlo s názvom „Palec hore“ („Thumbs up“), na mobile „Páči sa mi profil“ („Like profile“), obľúbené
  je „+ Pridať k obľúbeným“ („+ Add to favorites“); profil, ktorý medzitým zmizne, sa vyrobí cez ORM po načítaní stránky (účet sa nastaví ako súkromný alebo cieľ zablokuje diváka: `create_user_block`); chyba servera je v
  oznámení (žije asi 5 s, preto skript zbiera všetky ukázané texty počas čakania); stránka `/search?q=…&tab=offers|all|users` ukazuje chybu v prvku `.error-alert-modern`. **Adresy profilu v API** sú
  `…/dashboard/users/<id>/profile/`, `…/skills/`, `…/profile/like/`, `…/profile/likes/` a `…/users/slug/<slug>/profile/`; adresa bez `/profile/` neexistuje a vráti všeobecné 404 bez `error_code` (prvý beh skriptu to
  ukázal ako „chybu aplikácie“, bola to chyba v skripte).
- **Nasadenie vývojárskeho servera:** `next dev` znova vytvoril nesledovaný `frontend/AGENTS.md`; pred commitom sa maže (K77, bod 5).

## 3. Spoločné pasce (viac častí naraz)

1. **Katalóg a pevné počty kľúčov.** Každý nový kľúč `apiErrors.*` ide do všetkých šiestich katalógov v tom istom commite a upraví sa pevný počet v `contexts/__tests__/apiErrorsCatalogs.auth.test.ts` a
   `apiErrorsCatalogs.photos.test.ts` (počet je aj v texte `it(…)`). K78: 185 → 191 (6 kódov), v `sk.json` je po K78 4 709 kľúčov. Kód s `{max}` (`search_query_too_long`) je aj v `apiErrorsCatalogs.test.ts`.
   Päť nových prekladov pri každom kľúči (cs, pl, en, de, hu) píše agent a čakajú na rodených hovorcov (nález 176): po K78 je to 200 nových prekladov v 5. oblasti (K76: 40, K77: 130, K78: 30).
2. **Stráž kódov chýb** (`backend/accounts/test/test_api_error_codes_catalogs.py`) číta zdroje oblastí stromom `ast`. Sedem nových súborov je v `SUBORY_OBLASTI_5` (`favorites.py`, `profile_likes.py`,
   `public_profiles.py`, `search_api_errors.py`, `search.py`, `search_global.py`, `dashboard_views/search.py`) a test pevne kontroluje množinu kódov oblasti 5 (po K78 40 kódov: 47, 42, 22, 32 a 40 v oblastiach 1 až 5).
   Skener texty z f-reťazcov pri porovnaní so slovenským katalógom preskakuje (hodnota sa za behu mení); text s číslom (`search_query_too_long`) preto kryje vlastný test v `test_api_error_codes_search_likes.py`, ktorý
   porovnáva text s dosadeným číslom so slovenským katalógom. Pri pridaní kódu upraviť aj množinu v teste.
3. **`translateApiErrorCode` a čas vykreslenia.** `LanguageProvider` registruje prekladač chýb v `useEffect` (pre slovenčinu `null`), takže pri samotnej zmene jazyka je zaregistrovaný prekladač ešte starý. Texty, ktoré
   vznikajú pri udalosti (kliknutie, odpoveď servera), ho môžu použiť; texty, ktoré sa vykresľujú zo stavu, sa majú prekladať pri vykreslení cez `t` (`translateApiErrorCodeWith(prekladač, kód, parametre)`).
4. **Hotový text chyby v stave** (stránka `/search`: `error` a `globalError` v `app/search/page.tsx`; hľadanie na nástenke: `error` v `useSearchApi.tsx`): ak sa jazyk zmení, kým je chyba ukázaná,
   text ostane v pôvodnom jazyku do ďalšieho hľadania. Platilo to už pred K78 aj pre záložné texty `t(...)` a K78 to nezhoršil. Zmena jazyka je v Nastaveniach (iná stránka), takže sa to z rozhrania
   prakticky nedá vyvolať (len z čítania kódu, v prehliadači neskúšané). Nemení sa: R110 A povoľuje len dve miesta čítania chyby v `app/search/page.tsx` a preklad pri vykreslení by znamenal väčší zásah
   do súboru nad 500 riadkov. Chyba načítania profilu sa týmto neriadi (profil prekladá pri vykreslení).
5. **Dve miery dĺžky výrazu.** Server počíta kódové body (`len(q)`), prehliadač jednotky UTF-16: 100 znakov sa prejde, 101 nie; rozhranie dĺžku hľadaného výrazu nijako neobmedzuje (žiadne `maxLength`). **Hľadanie na
   nástenke dlhý výraz mlčky skráti na 100 znakov** (nevyhodí chybu; hodnota sa skracuje na serveri v `dashboard_views/search.py`), kým verejné hľadanie `/search` ho odmietne s 400. Preto sa chyba dá z rozhrania
   vyvolať cez „Zobraziť všetko“ z nástenky po dlhom výraze alebo priamo adresou `/search?q=…` (krok 27). Nie je to chyba; nemenilo sa.
6. **Veľkosť súborov:** všetky produkčné súbory zmenené v K78 majú pod 500 riadkov okrem `app/search/page.tsx` (658 r., výnimka R110 A; pred K78 mal 663); nové testové súbory majú najviac 468 riadkov
   (`test_api_error_codes_search_likes.py`), staré testové súbory sa menili len minimálne (stráž kódov: `test_api_error_codes_catalogs.py` má 474 r.).
7. **Limit zápisu:** poznámka nálezu 385 má 19 234 znakov (strop 20 000, `NAJVIAC_ZNAKOV`). Nepridávať doplnok: nahradiť len vety medzi `STAV 5. OBLASTI` a `KONIEC STAVU 5. OBLASTI` a podrobnosti písať
   do karty dávky a do denníka (`zapis.py zmena`). Do K81 ostáva asi 760 znakov.
8. **Znaky Unicode pri zápise súborov cez nástroje:** pozri kartu K75, časť 3, bod 8.
9. **Medzera v `zapis.py` pre dávku s časťou nálezu** je rovnaká ako pri K77 (karta K77, časť 3, bod 9): `zapis.py zlucene --vetva K78` aj `rucny-test --vetva K78` skončia s návratovým kódom 2, lebo K78 žiadny nález
   neuzavrela (385 ostáva otvorený). Zlúčenie a ručný test sa zapíšu cez `zapis.py zmena` (denník) a úpravu bloku „STAV 5. OBLASTI“ v poznámke 385; podrobne v časti 7.

## 4. Nález 385 po K78 a čo K78 zistil pre ďalšie časti

Stav častí 5. oblasti (plné znenie v `karty/K75_podklady_oblast5.md` a v poznámke nálezu 385): **5A hotová (K76)**, **5B hotová (K77; zlúčené, ručný test prešiel)**, **5E hotová (K78; čaká na zlúčenie a ručný test)**, 5D čaká
(K79; najprv otázka o výnimke z pravidla 500 riadkov), 5J, 5G a 5H čakajú (K80), výnimky (5C, 5F, 5I, 5K), 5L, 5M a zatvorenie nálezu (K81; zatvorenie len po súhlase majiteľa). Fronta: položka 385 je na K79 až K81.

Čo K78 zistil, čo sa týka ďalších častí (nezmenené, len nahlásené):

- **Kód `user_not_found` mimo 5E:** `{"error": "user_not_found"}` v `user_blocks.py` (kód namiesto textu v poli `error`) a portfólio s `code="user_not_found"` s iným textom a poľom sa nemenili; v K81 ich treba zjednotiť s
  kódom z 5E (jeden text, jeden tvar odpovede).
- **`feedServerErrorMessage` (K77) a `getServerErrorText` (K78) majú rovnakú sémantiku** (len `error` a `error_code`); `feedServerErrorMessage(error, fallback)` je `getServerErrorText(error) ?? fallback`. Kandidát na
  zlúčenie do jednej funkcie; nezlúčené, aby K78 nemenil Nástenku (K81).
- **Mŕtvy hook `components/dashboard/hooks/useDashboardSearch.ts`:** nikto ho neimportuje (importy `useDashboardSearchPanel` sú iná vec); má starý čítač `err?.response?.data?.error || … || err?.message` a text
  „Vyhladavanie zlyhalo. Skuste to znova.“ bez diakritiky. Nemenil som ho; v K81 sa zapíše ako výnimka (mŕtvy kód) alebo sa zmaže.
- **Nepoužitý kľúč `dashboard.userNotFound`** (sk „Používateľ nebol nájdený.“, en „User not found.“) je vo všetkých katalógoch, ale žiadny zdrojový súbor v `frontend/src` ho nepoužíva (`grep`); jeho text je rovnaký
  ako nový `apiErrors.user_not_found`. Nemenil som ho (zmena by sa týkala šiestich katalógov a pevných počtov kľúčov v testoch); v K81 sa dá zmazať alebo nechať.
- **Nepodporovaný typ obľúbených** (`favorite_type_unsupported`) je z rozhrania nedosiahnuteľný (kryje ho test a priame volanie).
- **`public_profiles.py`** má osem starých pomocných funkcií cache bez docstringov a vnútorné triedy `Meta` bez docstringov (`favorites.py`, `search_global.py`); nemenili sa (mimo zadania).
- **Hľadanie na nástenke skracuje, `/search` odmieta** (časť 3, bod 5): správanie nie je nové; ak by majiteľ chcel, aby aj `/search` dlhý výraz skrátilo, je to zmena správania (R93: otázka pri probléme).
- **Preklady:** 30 nových prekladov (6 kódov × 5 jazykov) čaká na rodených hovorcov (nález 176).
- **Čakajúce otázky pre majiteľa** (kladú sa pri probléme, R93): výnimka z pravidla 500 riadkov pre správy (5D; `messagingApi.ts` 542 r., `conversation_views.py` 504 r.), chyby profilovej fotky (5L, R99 (1) a (2)),
  R12 (2FA, 5M), text hlášky `name_invalid_characters` (nespomína apostrof a bodku), otázka 5 návrhu K76 (pravidlo o celom Jeste v `POSTUP.md`) a zatvorenie nálezu 385.
- **Ostatné moduly s čítačom `error` zo servera** (správy 5D, kontakt, prihlásenie, portfólio, úprava profilu, nahrávanie fotiek ponúk) sú v svojich častiach a v podkladoch 5. oblasti; K78 ich nemenil.

## 5. Kontrola po sebe (R103; `POSTUP.md`, časť 12)

Pri každom bode je uvedené, ako je overené: **prehliadač** (Chromium; mobil 390 × 844 s dotykom alebo počítač 1280 × 900; nie skutočný iPhone), **skutočný iPhone** (len ručný test majiteľa), **test so zapojením
ako v produkcii** (Jest alebo pytest) alebo **len čítanie kódu**. Čo nie je overené, je tak aj nazvané. Mobilné zobrazenie v Chromiu nenahrádza skutočný iPhone.

1. **Cesta používateľa pred kódom.** Text chyby servera ukazuje používateľovi päť miest kódu (hláška akcie na profile, chyba načítania profilu, hláška v paneli hľadania na nástenke a dve miesta v
   `app/search/page.tsx`; čítanie kódu: `grep` na `data?.error`, `.detail` a `getApiErrorMessage` v module hľadania, v profile cudzieho používateľa a v `app/search/page.tsx`). V rozhraní sú to: oznámenie pri
   „+ Pridať k obľúbeným“ a „Odobrať z obľúbených“, oznámenie pri lajku profilu („Palec hore“ na počítači, „Páči sa mi profil“ na mobile), chyba pri načítaní profilu cudzieho používateľa, hláška v paneli
   hľadania na nástenke a chyba na stránke `/search` (karty ponúk, všetko a ľudia). Dosiahnuteľné z rozhrania (prehliadač, lokálny skutočný backend): obľúbené a lajk na profile, ktorý medzitým
   zmizol (účet sa nastavil ako súkromný) alebo ktorý diváka medzitým zablokoval (404 `user_not_found`), a dlhý výraz (nad 100 znakov) na `/search` (400 `search_query_too_long`). Z rozhrania nedosiahnuteľné (kryjú ich testy a
   priame volania skutočného servera): obľúbené a lajk vlastného profilu (na vlastnom profile tlačidlá nie sú: overené v prehliadači), nepodporovaný typ obľúbených, neplatný `catalog_names`, krajina a okres, chyba 500
   pri hľadaní (v prehliadači podvrhnutá odpoveď).
2. **Testy so skutočným jazykom.** Nové frontendové testy, ktoré ukazujú text, berú skutočné katalógy `messages/*.json` všetkých šiestich jazykov: `lib/__tests__/apiError.serverText.test.ts` (52 testov: poradie textu a
   prekladu, neznámy kód, chýbajúci parameter, prázdny a nereťazcový `error`), `foreignProfileHelpers.serverError.test.ts` (54: hláška akcie a chyba načítania profilu v každom jazyku, preklad pri vykreslení, prenos
   parametrov), `SearchUserProfileModule.serverErrorLocales.test.tsx` (32: modul profilu so skutočným `LanguageProvider`), `hooks/useSearchApi.serverError.test.tsx` (32: hľadanie na nástenke) a
   `app/search/page.serverErrors.test.tsx` (174 testov: stránka `/search` na kartách ponúk, všetko a ľudia × 6 jazykov, príliš dlhý výraz s číslom, neplatný parameter, 500, chýbajúce `max`, neznámy kód, chyba bez kódu,
   prázdny a nereťazcový `error`, HTML odpoveď brány, výpadok siete). Očakávané texty sú z katalógov alebo pevné. Test stránky na starom kóde (súbor `page.tsx` z `main`): 51 zo 174 testov padlo (overené dočasným vrátením súboru v pracovnom strome,
   obnovené, `git diff HEAD` po obnove prázdny). Backend: 20 nových testov (`test_api_error_codes_search_likes.py`) kontroluje pre každý kód stav, `error_code`, text so slovenským katalógom a `error_params`, vrátane odpovedí v hľadaní na
   nástenke. Označenie: test so zapojením ako v produkcii.
3. **Vlastná kontrola v Chromiu** (prehliadač, nie iPhone). Proti lokálnemu skutočnému backendu (Django na SQLite, `next dev`), počítač (1280 × 900) aj mobil (390 × 844 s dotykom), slovensky aj anglicky. Skript je v
   scratchpade mimo repozitára; jeho zásady sú v časti 2.
   Výsledky na novom kóde: **59 z 59 skúšok prešlo** (počítač aj mobil, slovensky aj anglicky; češtinu, poľštinu, nemčinu a maďarčinu som v prehliadači neskúšal, tie kryjú len testy Jest so skutočnými katalógmi).
   - **Profil, ktorý medzitým zmizol:** obľúbené aj lajk × súkromný účet aj zablokovaný divák × počítač aj mobil × slovensky aj anglicky = **16 z 16**. V každej skúške server odpovedal 404, ukázalo sa jedno
     oznámenie s textom z katalógu v zvolenom jazyku („Používateľ nebol nájdený.“ alebo „User not found.“), tlačidlo ostalo také ako pred ťuknutím a v databáze nepribudol žiadny obľúbený ani lajk.
   - **Stránka `/search`:** príliš dlhý výraz (125 znakov) na kartách ponúk, všetko a ľudia × počítač aj mobil × slovensky aj anglicky = **12 z 12** (stav 400, text s dosadeným číslom 100 bez zástupného znaku
     `{max}`; v angličtine sa neukázal slovenský text servera) a podvrhnutá chyba servera 500 na tých istých troch kartách a v tých istých štyroch kombináciách = **12 z 12**; spolu **24 z 24**.
   - **Cesta z rozhrania:** výraz so 125 znakmi v paneli hľadania na nástenke → tlačidlo „Zobraziť všetko“ („Show all“) sa ukázalo → adresa `/search` s celým výrazom (125 znakov) → chybové hlásenie v jazyku
     rozhrania: **4 z 4**.
   - **Priame volania skutočného servera** (13 volaní): vlastný profil medzi obľúbené a lajk vlastného profilu (400); neexistujúci používateľ medzi obľúbené, neexistujúci profil podľa ID aj podľa slugu, jeho
     zručnosti, zoznam lajkujúcich a lajk (404); neplatný `catalog_names` na verejnom aj globálnom hľadaní, neplatná krajina na nástenke a 101 znakov na globálnom hľadaní (400): **12 z 12** s očakávaným stavom,
     `error_code` a slovenským textom zhodným s katalógom; 101 znakov na nástenke dá podľa očakávania 200 (výraz sa skráti): **1 z 1**. Na vlastnom profile nie je tlačidlo obľúbených ani lajku (počítač aj
     mobil): **2 z 2**. Súčet tejto skupiny je 15 skúšok.
   - **Rovnaký skript na starom kóde** (súbory aplikácie z `main` dočasne vrátené v pracovnom strome a potom obnovené, `git diff HEAD` po obnove prázdny): profil **6 z 8 neprešlo** (počítač; pri obľúbených sa v
     angličtine ukázal slovenský text a lajk mal v každom jazyku „Pouzivatel nebol najdeny“ bez diakritiky), hľadanie **9 z 12 neprešlo** (pri všetkých šiestich skúškach s dlhým výrazom starý text „Parameter q
     môže mať maximálne 100 znakov.“ namiesto textu z katalógu a pri chybe 500 v angličtine slovenský text), priame volania **12 z 12 chýb bez `error_code`**. Skript teda skutočne odlišuje nový kód od starého.
   - **Chyby v skripte, nie v aplikácii** (opravené v skripte): adresa detailu bez `/profile/` neexistuje a vráti všeobecné 404 bez kódu (prvý beh to ukázal ako „chybu aplikácie“); na mobile vybral
     `getByPlaceholder(...).first()` skryté duplicitné pole hľadania (riešenie: selektor `:visible`).
   - **Neoverené:** skutočný iPhone, produkčné prostredie a cesta, pri ktorej používateľ mení jazyk počas ukázanej chyby.
4. **Manuál prejdený proti kódu** (čítanie kódu a katalógov, nie iPhone). Krok 27 som prešiel vetu po vete proti kódu a katalógom.
   (1) Texty: skriptom som porovnal všetkých 45 rôznych textov v úvodzovkách s katalógmi `messages/sk.json` a `messages/en.json`: 43 sa zhoduje (z toho 38 popiskov rozhrania, ktorých kľúč sa v zdrojovom kóde
   naozaj používa, 4 texty chýb z `apiErrors` a „User not found.“ z `apiErrors.user_not_found`), 2 sú staré texty servera, ktoré krok uvádza ako „dosiaľ“ („Pouzivatel nebol najdeny“ v `public_profiles.py` a
   „Parameter q môže mať maximálne 100 znakov.“ v `search.py` a `search_global.py` na základe `c3a92f95`; vo vetve už nie sú); nezhoda 0.
   (2) Cesty a podmienky: „Zobraziť všetko“ (`search.viewAll`) sa v paneli ukáže len pri výsledkoch, bez chyby a s neprázdnym výrazom (`shouldShowViewAllButton` v `SearchResults.tsx`) a `handleViewAllClick` pošle
   celý výraz na `/search?q=…`; panel nástenky hľadá len prvých 100 znakov (`raw_query[:100]` v `dashboard_views/search.py`), preto ukáže výsledky a chybu dá až stránka výsledkov; prepínač súkromného účtu je v
   `PrivacySettingsModule.tsx` (kľúče `privacy.privateAccountTitle`, `privacy.publicAccountTitle` a potvrdenie `accountType.change` „Zmeniť“) a adresa `/dashboard/privacy` je v `dashboardRoutes.ts`.
   (3) Oprava z kontroly: v bode o zablokovaní bolo poradie „angličtina, slovenčina“ opačné ako v predošlých bodoch; zjednotené (označenie jazyka pri oboch textoch).
5. **Hraničné vstupy a rovnaký vzor inde.** Hraničné vstupy (test): výraz s 99, 100 a 101 znakmi (server aj stránka), 101 znakov na verejnom, globálnom aj nástenkovom hľadaní, neplatný `catalog_names`, krajina a okres,
   profil súkromný, zablokovaný a neexistujúci (detail, zručnosti, zoznam lajkujúcich, lajk, obľúbené), obľúbené a lajk vlastného profilu, nepodporovaný typ; frontend: chyba bez odpovede, odpoveď bez tela, `error` nie je
   text, medzerový text, neznámy kód, kód bez parametrov, chýbajúca hodnota `{max}`, `detail` bez `error`, kód v nepovolenom tvare, odpoveď brány v HTML. Rovnaký vzor inde (`grep` na čítače `data?.error`): zostávajúce
   miesta sú v iných častiach (správy 5D, kontakt, prihlásenie, portfólio, úprava profilu, nahrávanie fotiek ponúk, `skillActionError.ts`, `reportErrors.ts`) a v mŕtvom hooku `useDashboardSearch.ts` (časť 4); ostatné
   miesta v module hľadania a profile cudzieho používateľa už čítajú cez `getServerErrorText`.
6. **Vlastný diff ako cudzí** (čítanie kódu). Celý produkčný diff vetvy proti základu (`c3a92f95`) som prečítal pred pushom (nový `search_api_errors.py`, šesť pohľadov, tri frontendové súbory, dva súbory knižnice a šesť
   katalógov) a nové testy som prešiel podľa názvov, veľkostí a popisov (6 nových testových súborov: 1 backendový a 5 frontendových, najväčší 468 riadkov; popisy po slovensky, žiadny test nie je zmäkčený ani
   preskočený). Skenom pridaných riadkov (vetva, zápisy do zoznamu a manuál) som hľadal osobné údaje a prihlasovacie údaje: skúšobné adresy sú `…@example.invalid` len v skripte mimo repozitára, vo vetve nie je žiadny
   token ani kľúč. Z čítania vyplynulo: nový testový súbor a štyri upravené riadky nemali tvar `black` (opravené, osobitný commit); tri zásahy v kópii (P2, P4, P8: `error_params` sa stratí v pomocných funkciách profilu)
   nepadli na žiadnom teste, lebo žiadny kód akcií na profile dnes parametre nemá (doplnený test `7c48f2dc`); skript kontroly v prehliadači mal chybnú adresu detailu profilu (opravené v skripte, nie v aplikácii).
   Nenašiel som nič, čo by si pred pushom vyžiadalo ďalšiu zmenu aplikácie.
7. **Plné behy na finálnom kóde** (test so zapojením ako v produkcii, nie iPhone ani produkcia). Backend: 3 182 prešlo, 24 preskočených (vo vetve pribudlo 20 nových testov v jednom súbore, ostatné zmeny sú úpravy
   starších); Jest: 835 sád a 14 443 testov prešlo (proti K77 +5 sád a +350 testov: 344 v piatich nových súboroch a 6 v starom `apiErrorsCatalogs.test.ts`, ktorý mal na základe `c3a92f95` 200 testov a po šiestich nových kľúčoch katalógu má 206); `tsc --noEmit` bez chýb; kontroly prekladov prešli (4 709 kľúčov v `sk.json`, v ostatných jazykoch nič nechýba ani nepribudlo,
   1 502 použitých kľúčov platných); ESLint a `ruff` na všetkých súboroch zmenených proti základu bez nálezu (backend, Jest a `tsc` bežali celé). **Zámerné zásahy do kódu v kópii mimo repozitára: 53 na serveri** (kód každej z chýb premenovaný,
   nesprávny stav odpovede, zmenený alebo starý text, `error_params` odstránené alebo pod iným kľúčom, limit 99 a 101, pokazené katalógy v šiestich jazykoch) **a 33 vo frontende** (pomocníci: bez prekladu, bez
   parametrov, prázdny preklad, zlyhanie prekladača, tvar kódu; profil: bez prekladu pri vykreslení, bez parametrov, kód aj pri texte z `detail`, strata kódu; nástenka; obe miesta stránky `/search`; päť pokazených
   katalógov). Všetkých 86 zásahov bolo zachytených testom; 3 zásahy (P2, P4, P8) ho pôvodne nezachytili a po doplnení testu `7c48f2dc` ho zachytili. Testy zoznamu (`docs/zoznam-nalezov/testy`, spustené po zápise do
   zoznamu): 751 prešlo, 1 preskočený (beh 149 s; preskočený je test presunu vo fronte na 16. miesto, lebo fronta je kratšia, než test vyžaduje, rovnako ako v K76 a K77); `build.py --check` v poriadku („ZOZNAM.md zodpovedá dátam“).

## 6. Dopad na E2E

**Žiadny.** Overené skenom (8. 12. 2026; E2E som nespúšťal a nemenil, to robí Codex): 163 súborov v `frontend/e2e` a `playwright.config.ts` neobsahuje žiadny z odstránených textov („Pouzivatel nebol najdeny“,
„Nemozes dat like vlastnemu profilu.“, „Nemôžete si pridať vlastný profil do obľúbených.“, „Podporované sú iba obľúbení používatelia.“, „Invalid query parameter.“, „Parameter q môže mať maximálne“) ani sa
nespolieha na nové kódy (`user_not_found`, `favorite_own_profile`, `favorite_type_unsupported`, `profile_like_own`, `search_query_too_long`, `search_parameter_invalid`, `error_code`). Rozhranie sa nezmenilo (žiadne nové
ani zmenené `data-testid`, štítky ani rozloženie); mení sa len text chyby, ktorý E2E nekontroluje. `git diff` vetvy neobsahuje žiadny súbor v `frontend/e2e/**`, `frontend/playwright.config.ts` ani
`docs/playwright-odovzdanie.md`.

## 7. Ručne po nasadení (majiteľ) a čo robí ďalší agent

Po zlúčení a nasadení vetvy `K78` je podrobný ručný krok **27 manuálu `sablony/dymovy_test.md`** (podmienený „Len po dávke K78“; je posledným commitom vetvy). Pokrýva úspešné cesty (obľúbené a lajk bežného profilu,
hľadanie), obľúbené a lajk na profile, ktorý medzitým zmizol alebo ma zablokoval, a príliš dlhý hľadaný výraz na `/search` (cez „Zobraziť všetko“ z nástenky), na iPhone aj počítači, slovensky a anglicky. Na iPhone testuj ako účet A v nainštalovanej aplikácii Svaply otvorenej z plochy (PWA). Účet B otvor v súkromnom okne Safari alebo na druhom zariadení. Pri teste na počítači otvor účet A v bežnom okne a účet B v súkromnom okne alebo na druhom zariadení. Ručne sa nedajú vyvolať: obľúbené a lajk vlastného profilu (tlačidlá tam nie sú), nepodporovaný typ, neplatné parametre
hľadania a chyba 500 (kryjú ich testy a skúška v prehliadači). Agent neoveril v skutočnom prostredí: ako sa chyby ukážu na skutočnom iPhone.

**Zápis po zlúčení** (`zapis.py zlucene` a `rucny-test` pre K78 nefungujú, časť 3, bod 9). Každý zápis najprv vyskúšaj s `--na-sucho` pred názvom príkazu, výstup presmeruj do súboru a skontroluj návratový kód:

1. `zapis.py zmena --json` s dátumom a textom „K78 zlúčená do `main` (PR #…, hash …), časť 5E čaká na ručný test (krok 27)“.
2. Po kroku 27 `zapis.py zmena --json` s výsledkom „prešiel“ alebo „neprešiel: krok 27, čo sa stalo“ a úprava vety o 5E v bloku „STAV 5. OBLASTI“ poznámky 385 (`zaznamy_nove_01.py`: „zlúčené, PR #…, ručný test
   prešiel“ alebo „neprešiel“; nepridávať doplnok, dĺžka poľa pod 20 000 znakov), potom `fronta.py` (veta „vetva K78 čaká na zlúčenie a ručný test“ v položke 385) a `build.py` a `build.py --check`.
3. Ak ručný test neprejde, chyba sa zapíše ako nový nález (`zapis.py novy`) a oprava ide do ďalšej dávky pred K79.

Potom K79 = časť 5D nálezu 385 (správy a vety 429 správ): pred prácou prečítať kapitoly 1 až 4 podkladov a časť 5D, potom `zapis.py stav`. **Najprv sa treba majiteľa opýtať na výnimku z pravidla 500 riadkov** pre
`messagingApi.ts` (542 r.) a `conversation_views.py` (504 r.) a kód sa meniť až po odpovedi (R93). Čo ďalšie čaká na rozhodnutie majiteľa, je v časti 4. Google prihlásenie so zrušením (K74, krok 21) sa nikdy neoverilo
ručne; ostáva nepovinné.
