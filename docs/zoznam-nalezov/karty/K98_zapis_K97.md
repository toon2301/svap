# K98 – uzavretie K97, plugin Claude Code Setup, zlepšenia procesu a mapovanie 485 a 463

Vetva `K98` z `main` `2ce0032e` (27. 12. 2026). V tejto dávke sa **kód aplikácie nemení**: zápis, skúšky, mapovanie a návrhy na
schválenie.

## 1. Uzavretie K97

- K97 je zlúčené (PR #381, 27. 12. 2026 o 08:34 UTC, merge `2ce0032e`) a podľa správy majiteľa nasadené na Railway.
- Ručný test kroku 44: **5/5 povinných bodov prešlo** (479 na iPhone, 480 na PC, 466 na PC aj v režime lietadlo, 466 a 471 cez
  prihlásenie druhého účtu). Nepovinná hláška pri nedostupnom serveri sa neskúšala. Nové nálezy z testu nie sú. Zapísané príkazmi
  `zapis.py zlucene` a `rucny-test`.
- **CI na `main` po zlúčení skončilo červené** (job `checks`): zlyhal 1 z 15 619 testov Jest, `Providers.reducedMotion.test.tsx`.
  Na vetve PR bol ten istý strom zelený. Príčina je dokázaná: keď sa po naplánovaní 60 ms čakania zablokuje slučka udalostí na
  50 ms a viac, test neprejde. Chyba je len v teste (oprava: `waitFor` namiesto pevných 60 ms), doplnená je k nálezu 31.
- K97 sa nasadilo aj pri červenom CI, takže voľba Railway „Wait for CI“ je pravdepodobne vypnutá, alebo sa nasadzovalo ručne.
  To treba overiť v nastaveniach Railway (odtiaľto to nevidím).

## 2. Stav zoznamu (27. 12. 2026)

- 489 nálezov: hotové 269 (z toho 3 čakajú na ručný test: 424, 425, 427), zatvorené 15, informačné 20.
- Otvorené: **HNEĎ 0, PRED NASADENÍM 40, PO NASADENÍ 145** (mimo toho 15 ID z registra a 16 úloh prípravy nasadenia pred
  nasadením a 19 ID z registra po nasadení).
- Fronta: 7 položiek, prvá voľná **č. 485**; 5 čaká na majiteľa (358, 379, 176, 262, 391).
- Rozhodnutia bez odpovede: R1, R3, R4, R5, R6, R7, R10, R11, R12, R140.
- Nový nález z mapovania: **489** – upozornenia na správy chodia vždy po slovensky a bez diakritiky (PRED, stredný · M).

## 3. Plugin Claude Code Setup

### 3.1 Ako som ho overil

Plugin bol **skutočne nainštalovaný aj spustený** (nie len podľa jeho metodiky): lokálne (`--scope local`) v tomto prostredí,
spustený nad klonom repozitára v dočasnom priečinku s povolenými len čítacími nástrojmi. Potom som ho odinštaloval, odstránil
marketplace a zmazal dočasný `.claude/settings.local.json`. Zdieľaná konfigurácia repozitára sa nemenila.

- Pôvod: oficiálny repozitár `anthropics/claude-plugins-official`, marketplace spravuje Anthropic. Verzia 1.0.1, autor Anthropic,
  licencia Apache 2.0, posledná zmena priečinka pluginu 3. 12. 2026.
- Obsah: jeden skill `claude-automation-recommender` a 5 referenčných súborov. Žiadne hooks, MCP servery, agenti ani skripty.
- Oprávnenia: nič neschvaľuje vopred. Že „len číta“, je iba inštrukcia v texte, nie technické obmedzenie. Skill odporúča hľadať na
  webe, čím by mohli ísť von technické údaje projektu; pri skúške boli web, úpravy súborov aj subagenti zakázané.
- Kontext: okolo 141 tokenov v každej relácii trvalo, okolo 4,2 tisíc pri použití.
- Skúška: 10 krokov, asi 112 s a 0,43 USD. **Žiadny súbor sa nezmenil** (overené).

### 3.2 Čo odporučil a ako to hodnotím

| Odporúčanie pluginu | Posúdenie |
| --- | --- |
| subagent `kontrolor` (zápis R136) | čiastočne: užitočná môže byť len šablóna zadania kontroly; pravidlá už sú v `svaply.mdc` |
| subagent `security-self-audit` | nie: duplikuje vstavaný `/security-review` |
| hook na limit 500 riadkov | nie: stavia na `linecount.py`, ktorý je podľa nálezu 32 súbor na odstránenie; porušenia sa neukazujú |
| hooky na `constraints.txt`, `package-lock.json`, `.env` | nie: zámky závislostí kontroluje CI, `.env` v repozitári nie je |
| skill `pred-odovzdanim` | nie: kopíruje POSTUP časť 12; spúšťal by ho len človek, hoci kontrolu robí agent |
| skill `zapis-najdenie` | nie: kopíruje `zapis.py` a POSTUP |
| MCP Sentry | nie: produkčné a osobné údaje u tretej strany, potrebný token, sieť tohto prostredia ho nepustí |
| MCP context7 | nie: tretia strana; lokálna dokumentácia Next.js je už povinná (`frontend/AGENTS.md`) |

Prehľad projektu od pluginu obsahoval nepresnosti (prah pokrytia 85 %, ruff, black, mypy a bandit sú len v nastaveniach; CI
spúšťa testy s `--no-cov` a žiadny z týchto nástrojov). **Nezachytil** to, čo je dnes najdôležitejšie: medzery CI, nasadenie pri
červenom CI, nechránený `main`, verejný repozitár, nestabilný test, testovanie súbehov, vstavané `/code-review` a
`/security-review` ani striedanie dvoch riešiteľov.

**Záver:** pre tento projekt má malú pridanú hodnotu. Dobrý je na prvé zoznámenie s neznámym projektom; my máme podrobnejšie
pravidlá, než aké navrhuje. Neodporúčam ho nechávať nainštalovaný.

## 4. Merania a skúšky (27. 12. 2026)

| Čo | Výsledok |
| --- | --- |
| `tsc --noEmit` | bez chýb |
| ESLint (celý frontend) | 269 chýb (119 mimo testov), 414 upozornení v 73 súboroch; 9× `rules-of-hooks` v `ConversationMessageRow.tsx` (dnes neškodné, kým sa typ správy nemení) |
| ruff (backend) | 3 chyby (2× chýbajúci koniec riadka, 1× import nie na začiatku) |
| docstringy zmenených funkcií v K97 | pri prvej externej kontrole chýbalo 24, po zlúčení 0 |
| testy zoznamu | 786 prešlo, 1 preskočený, 234 s; `build.py --check` pod 1 s |
| GitHub | `main` nemá ochranu vetvy ani pravidlá; repozitár je verejný |

**Skúška vstavanej kontroly kódu:** stav K97 pred prvou externou kontrolou (`388aa06b`), neskoršie commity v klone odstránené.
`/code-review medium` bežal 340 s za asi 1,71 USD a našiel 1 čiastočnú poznámku (relácie spred nasadenia neoverujú značku
ukončenia; platí len pre tokeny spred K97 pri súčasnej chybe databázy, preto bez nálezu), 1 drobnosť (zapamätané adresy odberu
sa nemažú) a 1 nenález. **Zhoda s približne 13 skutočnými problémami, ktoré neskôr našli Codex a CodeRabbit a ktoré v tomto
stave už boli: 0.**

**Druhá skúška** (rovnaký stav; zadanie žiadalo pri každom viackrokovom toku päť otázok o udalostiach: iná karta alebo
požiadavka zmení stav, krok zlyhá, odpoveď sa stratí, dobehne po limite, stránka sa zavrie): 13 min, asi 2,48 USD. Našla jednu
vec – adresa push odberu sa stratí, keď sa po nedokončenom odhlásení prihlási iný účet (patrí k č. 485) – ktorú už karta K97
(časť 15) uvádzala ako zvyškové riziko. **Zhoda s ostatnými externými nálezmi: žiadna.** Obmedzenia: po jednom behu na jednej
zmene, otázky vychádzajú z K96 a K97 a skúška videla aj dokumentáciu K97, ktorú autor napísal pred externými kontrolami.

## 5. Zlepšenie vývojového procesu (návrhy, nič z nich nie je zavedené)

**Čo sa stalo v K96 a K97.** Väčšina pripomienok boli súbehy (druhá karta, neskoré dokončenie, stratená odpoveď, zatvorená
stránka) a tiché čiastočné zlyhania; niekoľko opráv prinieslo novú chybu (475, 476 a 478 v K96, dve v K97). Z približne 15
vecných bodov K97 ich asi 9 vzniklo pri implementácii (poradie a chyby) a 6 v návrhu. Skúšky v časti 4 ukazujú, že dodatočná
kontrola agentom nad hotovým diffom tieto veci takmer nenájde, ani s otázkami o udalostiach. Zachytiť ich skôr môže skôr
test tokov (J) a otázky už pri návrhu (D); ani jedno zatiaľ nie je overené.

### 5.1 Odporúčam zaviesť

| | Návrh a problém | Čo už máme | Prínos | Námaha (zaviesť / udržiavať) | Riziká |
| --- | --- | --- | --- | --- | --- |
| A | Railway „Wait for CI“ a ochrana `main` s povinnými `checks` a `backend-postgres`. K97 sa nasadilo pri červenom CI, `main` je nechránený. | CI beží na PR | pokazený `main` sa nedostane do prevádzky | ~10 min majiteľ / žiadna | nestabilný test zablokuje nasadenie, preto najprv opraviť č. 31 |
| B | CI kontrola docstringov zmenených Python funkcií (skript nad diffom). V K97 pri prvej externej kontrole chýbalo 24, K92 to isté. | pravidlo v `svaply.mdc`; CodeRabbit ich hlási až pri PR | menej kôl kontroly | malý skript a krok CI / takmer žiadna | falošné hlásenia pri vnorených funkciách; začať len novými a zmenenými |
| C | CI beží `build.py --check`, pri zmene zoznamu aj jeho testy (234 s). Dnes ich nič nevynúti. | POSTUP ich vyžaduje | zoznam sa nerozíde s dátami | krok CI / žiadna | pomalšie CI len pri zmene zoznamu |
| E | Po zlúčení skontrolovať CI na merge commite (riadok v POSTUP, uzavretie dávky). | — | červený `main` sa nezistí náhodou | 1 riadok / ~1 min | — |
| F | `zapis.py zmena --kod` nesmie prepísať históriu hlavičky (stalo sa mi v tejto dávke, opravil som ručne). | skript | hlavička sa nestratí | malá zmena a test / žiadna | — |
| G | Krátky blok „Odovzdanie“ na začiatku karty (stav, otvorené rozhodnutia, ďalší krok, čo nerobiť). | karty (K97 má 20 častí) | rýchlejší štart druhého riešiteľa | niekoľko riadkov na dávku | ďalší text na údržbu |

Všetky fungujú pre oboch striedajúcich sa riešiteľov: A až C sú na serveri, E až G v spoločných súboroch.

### 5.2 Odporúčam najprv skúšobne overiť

| | Návrh | Prečo len skúšobne |
| --- | --- | --- |
| D | „Tabuľka udalostí“ pri návrhu viackrokových tokov (päť otázok z druhej skúšky) a ako vstup do R136. Cena: minúty na návrh, pár riadkov v `POSTUP.md` a `svaply.mdc`. | ako kontrola nad hotovým diffom nepomohla; či pomôže autorovi pri návrhu, sa dá zistiť len na ďalších dávkach (počet externých nálezov, ktoré tabuľka mala zachytiť) |
| I | Lint v CI len na zmenené súbory (ESLint bez nových chýb, `ruff check`) | ESLint má dnes 269 chýb; na celom projekte by blokoval všetko |
| J | Stály testovací prístroj „dve karty a falošný server“ pre prihlásenie, push a odhlásenie | v K96 takáto sonda chyby zopakovala 6/6, potom sa zmazala; vyskúšať pri oprave 485 a 463 |

### 5.3 Neodporúčam alebo už máme vyriešené

- **Plugin Claude Code Setup:** jednorazová analýza, nič na trvalé ponechanie (časť 3).
- **Dodatočný „review agent“ (`/code-review`) ako povinný krok pred pushom:** v dvoch skúškach 0 a 1 zhoda (tá jedna už bola
  zapísaná) za 6 až 13 min a 1,7 až 2,5 USD. Na vyžiadanie sa použiť môže.
- **MCP servery** (Sentry, context7 a iné): údaje u tretích strán, sieť prostredia ich nepustí, lokálna dokumentácia stačí.
- **Hooky na formátovanie, typy a chránené súbory, git pre-commit:** to isté spoľahlivejšie urobí CI; porušenia sa neukazujú.
- **Vlastné definície subagentov** na bezpečnosť, výkon a vzhľad: duplikujú `/security-review`, `/code-review` a R136.
- **Skills kopírujúce POSTUP alebo `zapis.py`** a ďalšie kolá R136 nad tým istým návrhom.
- **Už vyriešené:** R136 (nechať), R103, R93, audit závislostí, kontroly prekladov, job s PostgreSQL.

### 5.4 Upratanie pravidiel (na rozhodnutie)

- Skúšky R136 a postupu z `POSTUP.md` (časť 10) sa nikdy nevyhodnotili; obe sa dávno používajú. Navrhujem ich potvrdiť a slovo
  „skúšobne“ odstrániť.
- `AGENTS.md` hovorí „čísla nálezov prideľuje len Claude“, čo skúška postupu prepisuje. Po potvrdení skúšky vetu opraviť.
- **Repozitár je verejný.** Zoznam a karty preto verejne opisujú otvorené bezpečnostné slabiny aj postup pri rollbacku. Pred
  spustením odporúčam repozitár zneverejniť (súkromný), alebo bezpečnostné podrobnosti presunúť mimo neho.

## 6. Mapovanie (27. 12. 2026, kód `main` `2ce0032e`)

### 6.1 Overené správanie

| Čo | Ako overené | Výsledok |
| --- | --- | --- |
| 485: odložené odhlásenie bez refresh cookie | dočasný test na serveri (po behu zmazaný) | 200, odber ostal |
| 485: odložené odhlásenie s cookie iného účtu | ten istý test | 200 `session_kept`, odber pôvodného účtu ostal |
| 463: chyba databázy pri overení prístupového tokenu | ten istý test | 401 (správne by bolo 503) |
| 463: 401 z obnovy a zlyhaná kontrola `/auth/me/` | čítanie `api.ts` (`probeSessionAfterRefresh401`) | každé zlyhanie = strata prihlásenia |
| 463: obnova tokenu pri chybe databázy | čítanie `token_refresh_cookie.py` | už vracia 503 (od K97) |
| 487, 486 | testy riešiteľa K97 (26. 12.) | platia, v prehliadači teoretické |

### 6.2 Pripomienky K97 ponechané bez opravy

| Vec | Stav a moje posúdenie |
| --- | --- |
| 485 (aj zastavené prihlásenie cez Google), 487 | PRED; rieši táto séria |
| Riadok odberu predošlého účtu po prihlásení iného bez odhlásenia (463, R147) | PRED; rieši táto séria |
| 486, 488 | PO; 486 neriešiť samostatne, 488 je lacný (ukončiť predošlú reláciu pri overení e-mailu) |
| Staré cookies po obnove tokenu počas odhlásenia (≤15 min) | zvyškové riziko; zavrel by ho `sid` v prístupovom tokene, pred spustením netreba |
| Odhlásenie vo vzduchu môže zmazať cookies nového prihlásenia; oneskorená udalosť `storage` | zriedkavé, používateľ sa prihlási znova; neriešiť |
| 484, stratená odpoveď prihlásenia | prijaté majiteľom |

### 6.3 Ostatné nálezy pred spustením

- **458 (PRED, stredný · M) sa dá opraviť bez výnimky z limitu 500 riadkov.** Jediné miesta, ktoré idú na zoznam správ
  predvoleným `push`, sú presne tie štyri po zmazaní (ostatné majú režim uvedený). Stačí v `messagesRouting.ts` pri odchode z
  konverzácie na zoznam predvolene použiť `replace` (zápis o dva veľké súbory menší, existujúci test zo zoznamu ostáva platný).
  Zostane jeden „prázdny“ krok Späť, rovnako ako inde.
- **489 (nový, PRED, stredný · M):** texty upozornení sú vždy po slovensky; pred opravou treba vybrať spôsob (A/B/C v náleze).
- **454 (PRED, stredný · M):** platí (spojenie WebSocket overí účet len pri otvorení); iná príčina, odporúčam samostatne.
- **460 (PO, stredný · S):** v `railway.json` je služba `beat`, takže denná úloha `flushexpiredtokens` sa dá pridať; treba
  potvrdiť, že `beat` na Railway beží (inak nebežia ani ostatné denné úlohy).
- **462 (PO, nízky · S):** platí (koncept registrácie sa ukladá bez časového limitu); odporúčam limit 24 hodín, pred spustením
  nie je nutný.
