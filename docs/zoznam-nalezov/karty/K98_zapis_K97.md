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
- Fronta: 7 položiek; po mapovaní čakajú na majiteľa všetky (485 a 463 na schválenie návrhu, ďalej 358, 379, 176, 262, 391).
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
test tokov (J) a otázky už pri návrhu (D); ani jedno zatiaľ nie je overené. Jeden údaj z tejto dávky: kontrola návrhu
podľa R136 (časť 6.4) odmietla môj pôvodný návrh a našla súbeh kariet, ktorý som prehliadol, ešte pred napísaním kódu.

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
| D | „Tabuľka udalostí“ pri návrhu viackrokových tokov (päť otázok z druhej skúšky) a ako vstup do R136, s krátkou šablónou zadania kontroly (overené fakty so súbormi, možnosti, rozhodnutia majiteľa, otázka „čo návrh nepokrýva“). Cena: minúty na návrh, pár riadkov v `POSTUP.md` a `svaply.mdc`. | ako kontrola nad hotovým diffom nepomohla; či pomôže autorovi pri návrhu, sa dá zistiť len na ďalších dávkach (počet externých nálezov, ktoré tabuľka mala zachytiť) |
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
| 486, 488 | PO; oboje sa dá pribrať k tejto sérii lacno (časť 6.4); ukončenie relácie pri overení e-mailu K97 zámerne nerobí |
| Staré cookies po obnove tokenu počas odhlásenia (≤15 min) | zvyškové riziko; zavrel by ho `sid` v prístupovom tokene, pred spustením netreba |
| Odhlásenie vo vzduchu môže zmazať cookies nového prihlásenia; oneskorená udalosť `storage` | zriedkavé, používateľ sa prihlási znova; neriešiť |
| 484, stratená odpoveď prihlásenia | prijaté majiteľom |

### 6.3 Ostatné nálezy pred spustením

- **458 (PRED, stredný · M) sa dá opraviť bez výnimky z limitu 500 riadkov.** Jediné miesta, ktoré idú na zoznam správ
  predvoleným `push`, sú presne tie štyri po zmazaní (ostatné majú režim uvedený). Stačí v `messagesRouting.ts` pri odchode z
  konverzácie na zoznam predvolene použiť `replace` (netreba zasahovať do dvoch veľkých súborov a existujúci test zo zoznamu ostáva platný).
  Zostane jeden „prázdny“ krok Späť, rovnako ako inde.
- **489 (nový, PRED, stredný · M):** texty upozornení sú vždy po slovensky; pred opravou treba vybrať spôsob (A/B/C v náleze).
- **454 (PRED, stredný · M):** platí (spojenie WebSocket overí účet len pri otvorení); iná príčina, odporúčam samostatne.
- **460 (PO, stredný · S):** v `railway.json` je služba `beat` a majiteľ 27. 12. 2026 potvrdil, že na Railway je online;
  denná úloha `flushexpiredtokens` sa teda dá pridať.
- **462 (PO, nízky · S):** platí (koncept registrácie sa ukladá bez časového limitu); odporúčam limit 24 hodín, pred spustením
  nie je nutný.

### 6.4 Návrh pre 485 a 463 a nezávislá kontrola (R136)

**Čo je v hre.** Text upozornenia je všeobecný („Nova sprava“, bez mena a obsahu správy) a nesie len číslo konverzácie.
Únik teda znamená, že na zariadení po odhlásení, vypršaní alebo prihlásení iného účtu vidno, že pôvodný účet dostal správu.
O nových správach sa neposiela e-mail, takže push je jediná cesta, ako sa o správe dozvie používateľ, ktorý appku neotvára.

**Posudzované možnosti:** S – server viaže odber na reláciu, ktorá ho zaregistrovala (plán predošlého riešiteľa); K – môj
pôvodný návrh, iba klient ruší miestny odber po dokončení odhlásenia alebo po prihlásení účtu bez súhlasu; D – server maže
odber podľa adresy aj bez cookie.

**Kontrolór** (čistý subagent bez histórie diskusie, asi 22 min, kód nemenil) odporučil S. Jeho body som overil v kóde:

- K nezastaví upozornenia, keď sa appka na zariadení už neotvorí, a do väčšiny prípadov č. 485 sa nedostane (odpoveď
  `session_kept`, prihlásenie heslom aj limit 7 dní zámer zahodia). Platí.
- K nerieši zastavené prihlásenie cez Google, ktoré R159 zaradil k č. 485, a nepomôže ani účtu so súhlasom a vypnutými
  upozorneniami. Platí.
- D nepokryje vypršanie relácie a pridáva zápis bez prihlásenia. Súhlasím.
- Dve karty: server obnovu potvrdí a až potom zahrieva cache, takže 250 ms čakanie druhej karty nemusí stačiť a tá sa mylne
  odhlási. Platí podľa čítania kódu, nezreprodukované.
- Mazanie odberu nesmie byť v jednej transakcii so zneplatnením relácie, inak by chyba push tabuľky vrátila späť odhlásenie.
  Prijaté.

**Preverenie po otázkach majiteľa (27. 12. 2026).** Dve veci v pôvodnom návrhu neobstáli.

- **Poistka pri zlyhanom mazaní nefunguje.** Značka zrušenej relácie (`refresh_sessions.py`) žije v cache 7 dní
  (`REFRESH_TOKEN_LIFETIME`) a `IGNORE_EXCEPTIONS` je predvolene zapnuté. Dočasný test (po behu zmazaný): po 7 dňoch, po
  vyčistení cache aj pri nedostupnom Redise vracia `session_is_revoked` „nezrušená“, pri nedostupnom Redise bez záznamu
  v logu. Riadok, ktorého mazanie zlyhalo, by teda po 7 dňoch (pri výpadku hneď) doručoval až do limitu 30 dní. Či má Redis
  na Railway trvalý disk, z repozitára nevidno. **Poistka je z návrhu vypustená.**
- **Zmena 400 na 200 nie je bezpečná.** Po 200 by klient zahodil zámer aj s adresou odberu, teda jediné opakovanie.
  Odložené odhlásenie ostáva 400, kým sa odber nezmaže, a test K97 sa nemení. Zastavené prihlásenie cez Google (R159) tým
  ostáva ako dnes: okrem nedostupného servera ho spôsobí len to, že server nevie odber zmazať (prakticky chyba databázy);
  heslom sa prihlásiť dá. Google sa zámerne neotvorí, kým staré odhlásenie neprejde (nález 466), preto túto zábranu
  neobchádzam.

Výslovný koniec relácie musí byť zapísaný v databáze, a to zmazaním riadka. Jedna transakcia so zneplatnením relácie sa
nehodí (chyba mazania by vrátila aj zneplatnenie). Tabuľka ukončených relácií by zavrela aj zvyšok, ale pridáva model,
čistenie a čítanie vo workeri pre prípad, ktorý potrebuje chybu databázy presne v tom okamihu (R122: neoplatí sa).
Samotné odhlásenie ostáva platné aj bez cache (tokeny sú v databázovom blackliste); na značke stojí len token, ktorý
vydala rotácia bežiaca presne počas odhlásenia (starší zvyšok K97, táto séria ho nemení).

**Návrh S (upravený, odporúčam):**

1. Nový nepovinný stĺpec `session_id` pri odbere (aditívna migrácia). Registrácia doň zapíše `sid` z overenej refresh cookie.
2. Druhá migrácia jednorazovo vypne (`is_active=False`) všetky doterajšie odbery, lebo žiadny `sid` nemá. Potvrdené
   zariadenie sa pri ďalšom spustení appky zaregistruje samo.
3. Keď relácia skončí (odhlásenie vrátane odloženého, prihlásenie heslom alebo cez Google namiesto nej), server ju najprv
   zneplatní ako dnes a potom vo vlastnej transakcii pod zámkom používateľa zmaže jej odbery. Overenie e-mailu zmaže odbery
   relácie z doterajšej cookie bez jej ukončenia (488).
4. Odložené odhlásenie vracia 400, kým sa mazanie nepodarí. Okamžité odhlásenie sa nemení (200; prehliadač od K96 ruší
   odber sám).
5. Mazanie podľa adresy pri odhlásení sa obmedzí na tú istú reláciu a riadky bez `sid` (486). Mazanie podľa `sid` rieši
   aj 487.
6. Neaktivita: obnova tokenu posunie `last_seen_at` odberom svojej relácie (po rotácii; chyba pri tom obnovu nezhodí) a
   doručovanie vynechá odbery staršie než limit.

Klient sa kvôli push nemení.

**Čo ostáva** (vždy len ak prehliadač odber nezrušil, a najviac do limitu):

- odhlásenie, ktoré sa na server nedostane, kým platí cookie (bez spojenia a appka sa medzitým neotvorí);
- chyba databázy presne pri mazaní, pri okamžitom odhlásení alebo pri prihlásení iného účtu;
- spoločné zariadenie: relácia A vypršala a B sa prihlásil bez zapnutia upozornení (do limitu, alebo kým ich B zapne či sa
  odhlási). Zavrel by to doplnok v klientovi (zrušiť odber, ak prihlásený účet na zariadení upozornenia nepotvrdil);
  nenavrhujem ho, po vymazaní úložiska prehliadačom by vyžiadal nové potvrdenie.

Okamžité odhlásenie pri chybe mazania zámerne neoznačujem za neúspešné: cookies by ostali v prehliadači a bez úložiska by
sa po obnovení stránky prihlásil znova.

**Limit neaktivity (rozhodnutie).** Výslovné konce rieši mazanie; limit ohraničuje neaktivitu a zvyškové prípady.

| Limit | Čo znamená |
| --- | --- |
| 30 dní (odporúčam) | kto appku neotvorí, dostáva upozornenia ešte 30 dní; **nie je to zrušenie pri vypršaní z R147** (chodia až 23 dní po vypršaní prihlásenia) a zvyškové prípady trvajú až 30 dní |
| 7 dní (životnosť relácie) | upozornenia len počas platného prihlásenia, ako zamýšľa R147; zvyškové prípady najviac 7 dní; kto appku týždeň neotvorí, o správach sa nedozvie (e-mail sa neposiela) |
| bez limitu | neodporúčam: zvyškové prípady by trvali natrvalo |

**Existujúce odbery po migrácii.** Bez jednorazového vypnutia by doručovali až do limitu od poslednej registrácie a mazanie
podľa relácie by sa ich netýkalo. S vypnutím:

| Situácia | Správanie |
| --- | --- |
| Odhlásenie | vypnutý riadok nedoručuje; po novej registrácii má `sid` a odhlásenie ho zmaže |
| Prihlásenie iného účtu | starý riadok nedoručuje; ak nový účet upozornenia zapne, adresa sa prepíše naňho |
| Obnova hesla | zmaže všetky riadky účtu ako dnes |
| Dlho neotvorená appka | nedoručuje; po otvorení sa potvrdené zariadenie prihlási samo, zariadenie spred K96 bez potvrdenia až po potvrdení v Nastaveniach |
| Návrat na staršiu verziu | stĺpec ostane a starý kód ho ignoruje; vypnuté riadky zapne len nová registrácia; mazanie sa správa ako pred zmenou; riadky registrované v tomto období po opätovnom nasadení do prvého otvorenia appky `sid` nemajú alebo nesú starý |

Cena vypnutia: kým sa appka na zariadení neotvorí, upozornenia neprídu. Koľko takých zariadení je, z repozitára nevidno.

**Poradie nasadenia na Railway.** Migrácie spúšťa len webová služba pri štarte (`start-common.sh`); `worker`, `beat` ani
samostatná WebSocket služba ich nespúšťajú. Worker aj v novom kóde číta len doterajšie stĺpce (limit stojí na
`last_seen_at`), takže nezáleží, ktorá služba sa nasadí skôr, a netreba ručné kroky. Nastavenie backendových služieb v
Railway z repozitára nevidno (`railway.json` webovú službu neobsahuje).

Kontrola R136 sa po úprave neopakovala: úprava ubrala poistku aj zmenu odpovede a vychádza z overenia v kóde. Nové sú
jednorazové vypnutie a poradie nasadenia.

**Nález 463 – vyhodnocovanie straty prihlásenia:**

1. Stratu potvrdí len 401 z `/auth/me/`, overený dvakrát (po 250 ms a ešte po 1 až 2 s); iná chyba je prechodná. Mení
   `api.ts` (912 riadkov), preto treba výnimku.
2. `get_user`: `DatabaseError` a `InterfaceError` vrátia 503, do logu len typ chyby.
3. História hľadaní: počítadlo mazaní v `recentSearchStorage.ts`, kontrolované pri oneskorenom zápise aj pri
   `writeRecentSearchesIfPresent`; zvyšuje ho aj odhlásenie. Do `AuthContext.tsx` (496 riadkov) nepribudne riadok.

## 7. Odporúčaný rozsah implementácie (po schválení)

| Oprava | Príčina | Dopad dnes | Rozsah zmien | Riziká |
| --- | --- | --- | --- | --- |
| Návrh S: 485, 487, 486, 488 (časť o push) a neaktivita z 463 | odber patrí účtu, nie relácii, a klient je na zrušenie nespoľahlivý | upozornenia pôvodného účtu po odhlásení, vypršaní alebo prihlásení iného (zastavené prihlásenie cez Google, R159, ostáva) | server: model a migrácie, registrácia, obnova tokenu, odhlásenie, prihlásenie, Google, overenie e-mailu, doručovanie (súbory do 500 riadkov) | pozri 6.4 |
| 463: strata prihlásenia | každé zlyhanie je odhlásenie, chyba databázy je 401, oneskorený zápis histórie | zbytočné odhlásenie a zmazaná história hľadaní | `api.ts`, `authentication.py`, `recentSearchStorage.ts`, `useSearchApi.tsx` | skutočná strata prihlásenia sa ukáže o 1 až 2 s neskôr |
| č. 31: nestabilný test | pevné čakanie 60 ms | červené CI; s „Wait for CI“ by stálo aj nasadenie | len test (`waitFor`) | žiadne |

**Riziká nasadenia návrhu S:** časť 6.4 (existujúce odbery, návrat na staršiu verziu, Railway).

**Poradie commitov:** stĺpec a vypnutie doterajších odberov; registrácia a obnova tokenu; konce relácie; doručovanie;
463 server; 463 klient; test 31.

**Mimo rozsahu:** 458 (malá samostatná oprava), 489 (po výbere spôsobu), 454, 460, 462.

**Automatické testy:**

- Server: registrácia uloží a prepíše `sid`; migrácia vypne doterajšie odbery a nová registrácia ich zapne; odhlásenie (aj
  odložené bez adresy) zmaže odbery len svojej relácie; po zlyhanom mazaní ostane relácia zneplatnená, odložené odhlásenie
  vráti 400 a opakovanie odber zmaže (test K97 sa nemení); prihlásenie heslom, Google a overenie e-mailu zmažú odbery
  predošlej relácie a iné zariadenia nechajú; doručovanie vynechá odber starší než limit; obnova posunie len svoju reláciu a
  chyba pri tom ju nezhodí; neskoré staré odhlásenie nezmaže nový odber; súbeh registrácie s odhlásením na PostgreSQL;
  `get_user` pri chybe databázy vráti 503, neaktívny účet ostáva 401.
- Klient: 401 z obnovy a 503 alebo chyba siete z `/auth/me/` prihlásenie ani históriu nezmažú; prvé overenie 401 a druhé 200
  neodhlási; dve 401 odhlásia; oneskorená odpoveď hľadania ani obnova mien zmazanú históriu nevrátia.
- Skúšobné pokazenia ako doteraz a v Chromiu dve karty s falošným serverom (skúška návrhu J).

**Ručný test po nasadení (krok 45):** najprv appku na PC aj iPhone otvor, aby sa odber po vypnutí obnovil (zariadenie
spred K96 potvrď v Nastaveniach); po odhlásení A sa správa pre A na PC neukáže, na iPhone áno; po prihlásení B namiesto A
(postup z kroku 44) upozornenia A na PC neprídu; dve karty po zmazaní prístupovej cookie ostanú prihlásené; so zablokovanou
`/api/auth/me/` v nástrojoch vývojára ostane história hľadaní. Vypršanie relácie sa ručne overiť nedá, pokryjú ho testy.

**Dopad na E2E:** nový test netreba. `auth-session.spec.ts` (zmazané cookies a nové načítanie) uvidí prihlasovaciu stránku
o 1 až 2 s neskôr; Codex ho má po nasadení spustiť, časové limity sa nemenia.

## 8. Rozhodnutia pred implementáciou

1. Schváliť upravený návrh S a opravy 463 (odporúčam). Patrí k tomu nový stĺpec, jednorazové vypnutie doterajších odberov
   a to, že zastavené prihlásenie cez Google (R159) ostáva, keď server nevie odber zmazať.
2. Limit neaktivity: 30 dní (odporúčam), alebo 7 dní (R147).
3. Výnimka z 500 riadkov pre `frontend/src/lib/api.ts` (odporúčam). Bez nej falošné odhlásenie po prechodnej chybe ostane.

Neblokujúce: ktoré návrhy z časti 5 zaviesť (A potrebuje kroky majiteľa v Railway a GitHube), či repozitár zneverejniť,
potvrdenie skúšok R136 a `POSTUP.md`, spôsob pre 489. Celery Beat je na Railway online (potvrdil majiteľ 27. 12. 2026).

## 9. Kontrola po sebe (R103)

- **Testom:** obe cesty č. 485 (bez cookie a s cudzou) a 401 pri chybe databázy; značka zrušenej relácie po 7 dňoch, po
  vyčistení cache a pri nedostupnom Redise (dočasné testy, po behu zmazané); testy zoznamu a `build.py --check`.
- **Len čítaním kódu:** ostatné mapovanie, body kontrolóra, súbeh dvoch kariet, obsah upozornenia, to, že e-mail o správach
  nie je, správanie klienta pri odhlásení a registrácii, ktorá služba spúšťa migrácie.
- **Neoverené:** nastavenie Railway (Wait for CI, disk Redisu, poradie nasadenia v praxi), že push služba odber zrušený
  prehliadačom naozaj odmietne (tak to určuje štandard), Apple push, iPhone a Safari. Beat potvrdil majiteľ.
- Kód aplikácie sa nemenil a nič z návrhov procesu nie je zavedené.
