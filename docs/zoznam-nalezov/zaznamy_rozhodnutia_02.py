# -*- coding: utf-8 -*-
"""Rozhodnutia zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R104', tema='Mobil: oznámenie prekrýva hlavičku celoobrazovkových okien (nález 405)',
         otazka='Na mobile sa oznámenie (toast) zobrazí cez celú šírku hore a štyri sekundy prekrýva hlavičku celoobrazovkových okien '
                'vrátane tlačidiel ← a ✓ (zmerané v Chromiu 390 px, nie na iPhone). Po chybe, napríklad pri mene s jedným písmenom, sa '
                'preto na ✓ nedá hneď ťuknúť znova. Platí pre každé oznámenie v aplikácii. Možnosti: A) nechať ako je (oznámenie zmizne '
                'samo po štyroch sekundách); B) oznámenie nezachytáva ťuknutia (`pointer-events: none`), takže ťuknutie prejde na '
                'tlačidlo pod ním; vzhľad sa nemení, ✓ ostane počas oznámenia zakryté, ale funkčné; v kóde nie sú oznámenia s '
                'tlačidlami ani vlastným obsahom (overené vyhľadaním `toast.custom` a oznámení s JSX), takže nič interaktívne sa '
                'nezruší; C) v celoobrazovkových oknách sa oznámenie zobrazí nižšie, pod hlavičkou okna (mení vzhľad a pozíciu, preto '
                'podľa R49 najprv návrh s obrázkami).',
         odporucanie='B: najmenšia zmena (jeden riadok štýlu), vzhľad ostáva a tlačidlá fungujú; C len ak majiteľ chce, aby ✓ ostalo '
                    'viditeľné (potom pripravím návrh s obrázkami); A je prijateľné, ak štyri sekundy nepovažuje za problém. Súvisí: 405, '
                    '403, 400.',
         kedy='Pred opravou nálezu 405; kód sa nemení, kým majiteľ neodpovie.',
         odpoved='Majiteľ 5. 12. 2026 (správa „Suhlasim s tvojimi odporúčaniami“ na moju správu, v ktorej bola pri R104 odporúčaná '
                'možnosť B): schválená možnosť B, oznámenie na mobile nezachytáva ťuknutia (`pointer-events: none`), takže ťuknutie '
                'prejde na tlačidlo pod ním; vzhľad sa nemení. Nález 405 ide do K75. Možnosť C (oznámenie nižšie, pod hlavičkou okna) '
                'sa nevolila; ak ju majiteľ neskôr bude chcieť, ide podľa R49 najprv návrh s obrázkami.',
         datum='5. 12. 2026'),
    dict(id='R105', tema='Priezvisko z jedného písmena: jednotná kontrola na mobile, počítači a serveri (nález 408)',
         otazka='Ručný test K74 (majiteľ, 4. 12. 2026): meno s priezviskom z jedného písmena (napríklad „Jana B“) sa podľa majiteľa na '
                'počítači povolilo a na mobile odmietlo. Zmapovanie (agent, 4. 12. 2026, nález 408; test so zapojením ako v produkcii, '
                'serverový skúšobný test a čítanie kódu, v prehliadači neskúšané): okno Meno na mobile aj pole mena na počítači '
                'používajú tú istú kontrolu `isFullNameTooShort` (K74: meno aj priezvisko aspoň 2 znaky). Pole na počítači ju neuplatní '
                'len na meno, ktoré sa nezmenilo oproti prijatému (samotné prejdenie poľa nič neposudzuje), takže už uložené „Jana B“ '
                'prejde a novo napísané „Jana B“ sa odmietne rovnako ako na mobile; mobilné okno posudzuje aj nezmenené uložené meno. '
                'Server pri záverečnom uložení odmietne `last_name` pod 2 znaky kódom `name_too_short` (`NameValidator.validate_name`), '
                'kým registrácia dĺžku mena nekontroluje. Možnosti: (A) priezvisko od 1 znaku na mobile, počítači aj serveri, meno '
                'ostáva od 2 znakov (názov firmy tiež od 2); (B) zmena len vo frontende: mobil a počítač priezvisko z jedného písmena '
                'pustia, no server ho pri záverečnom uložení odmietne (`name_too_short`), teda presne tá chyba, ktorú K74 odstránil; '
                '(C) zjednotiť opačne: priezvisko od 2 znakov aj pri už uloženom mene na počítači.',
         odporucanie='A: schválené správanie sa dá dosiahnuť len ak ho pripustí aj server (B by priezvisko ukázalo ako prijaté a zamietlo až '
                    'pri uložení celého profilu). Zmena servera je malá (voliteľná najmenšia dĺžka v `NameValidator.validate_name`: '
                    'priezvisko 1, meno 2) a existujúci test s priezviskom „B“ v `test_api_error_codes_profile.py` sa upraví podľa tohto '
                    'rozhodnutia, nie preto, aby prešiel. Súvisí: 403, 404, 409.',
         kedy='Pred opravou nálezu 408 (K75).',
         odpoved='Majiteľ 4. 12. 2026 (po ručnom teste K74): schválené riešenie: upraviť mobil podľa počítača, aby povoľoval aj '
                'jednoznakové priezvisko. Samotné jednoznakové meno „A“ musí zostať nepovolené.',
         datum='4. 12. 2026'),
    dict(id='R106', tema='Meno a priezvisko: ktoré znaky povoliť na serveri a kedy to opraviť (nález 409)',
         otazka='Nález 409 (agent, 4. 12. 2026, mapovanie 408): server pri záverečnom uložení profilu povolí v mene a priezvisku len '
                'písmená a–z a `áčďéěíĺľňóôŕšťúýž` (aj veľké), číslice, medzery a pomlčky; všetko ostatné odmietne kódom '
                '`name_invalid_characters` (`swaply/validators.py`, `NameValidator.validate_name`). Odmietnuté sú napríklad Mäsiar, '
                'Müller, Dvořák, Łukasz, Szűcs, Zoë a O\'Brien, ale aj „Jana N.“ s bodkou. Registrácia znaky nekontroluje (celé meno ide '
                'do `first_name`), takže sa účet s takým menom zaregistruje, no každé záverečné uloženie profilu (posiela `first_name` '
                'vždy) vráti HTTP 400 a používateľ s ním nevie uložiť žiadnu zmenu. Hláška „Meno môže obsahovať len písmená, čísla, '
                'medzery a pomlčky“ je pri písmene ä zavádzajúca. Dôkaz: serverový skúšobný test v kópii (registrácia prešla, `PATCH '
                '/auth/profile/` vrátil 400), v prehliadači neskúšané. Čo má server povoliť? (A) všetky písmená Unicode (každý znak, '
                'pre ktorý platí `isalpha()`) plus medzeru, pomlčku, apostrof a bodku; číslice ostanú povolené ako doteraz a dĺžka '
                '(meno 2 až 50 znakov, priezvisko 1 až 50 podľa R105) sa nemení; (B) len písmená šiestich jazykov aplikácie (ä ö ü ß ř '
                'ů ł ą ę ć ń ś ź ż ő ű a podobne) a apostrof s bodkou; azbuka a iné písma by sa odmietali; (C) zrušiť zoznam povolených '
                'znakov a odmietať len riadiace znaky a `< > &`. A kedy: (1) hneď v K75 spolu s 408 (rovnaká funkcia), alebo (2) neskôr '
                'v samostatnej dávke.',
         odporucanie='A v K75: bežné mená v češtine, poľštine, nemčine, maďarčine aj slovenčine (ä, ř, ů, ł, ő, ű) sa dajú uložiť bez '
                    'zoznamu písmen, ktorý by sa musel udržiavať, a bezpečnosť ostáva (písmeno, medzera, pomlčka, apostrof ani bodka '
                    'nevytvoria HTML). Zmena je malá a ide do tej istej funkcie ako 408, takže ju urobím spolu (rovnaký súbor testov, menej '
                    'opráv). Pri oprave overím aj slug a hľadanie pri diakritike a počítanie dĺžky v znakoch. Nález je na hrane HNEĎ '
                    '(úprava profilu pre mená so znakmi mimo zoznamu nefunguje), preto odporúčam K75, nie neskôr. Súvisí: 408, 403.',
         kedy='Pred opravou nálezu 409; kód sa nemení, kým majiteľ neodpovie.',
         odpoved='Majiteľ 5. 12. 2026 (správa „Suhlasim s tvojimi odporúčaniami“ na moju správu, v ktorej bola pri R106 odporúčaná '
                'možnosť A v K75): schválená možnosť A (server v mene a priezvisku povolí všetky písmená Unicode, medzeru, pomlčku, '
                'apostrof a bodku; číslice ostanú povolené ako doteraz; dĺžka mena a priezviska sa nemení) a oprava hneď v K75 spolu s '
                'nálezom 408 (rovnaká funkcia `NameValidator`). Technické podrobnosti, ktoré schválené správanie nemenia (napríklad '
                'ktorý znak sa berie ako apostrof), rozhoduje agent podľa R93 a uvádza ich v nálezoch 408 a 409.',
         datum='5. 12. 2026'),
    dict(id='R107', tema='K75: obsah dávky (variant 1) a odklad kódu 5. oblasti nálezu 385 po menších častiach od K76',
         otazka='Variant 1 (odporúčaný): 408 a 409 spolu (rovnaká funkcia `NameValidator`), 405 podľa R104 (možnosť B), 406 a 407 z '
                'auditu K74 (malé a jasné) a karta mapovania 5. oblasti nálezu 385 bez zmeny kódu; samotný kód 5. oblasti 385 po '
                'menších častiach od K76. Variant 2: 408 a 409 a prvá časť 5. oblasti 385 s kódom (napríklad Nástenka a fotky v nej). '
                'Variant 3: 408 a 409 a celá 5. oblasť 385 naraz (R102 ju zaradil do K75; veľká práca L, riziko opravného kola ako po '
                'K72). Pri 5. oblasti 385 ide o odklad oproti R102.',
         odporucanie='Variant 1: veľký balík nových textov dával opravné kolá (dôvod R102 aj R103); K75 má opraviť pravidlá mena, ktoré '
                    'majiteľ videl pri ručnom teste a ktoré blokujú úpravu profilu, a pripraviť 5. oblasť tak, aby sa dala robiť po menších '
                    'častiach a každá s ručným testom.',
         kedy='Pred začiatkom kódu K75.',
         odpoved='Majiteľ 5. 12. 2026: „Suhlasim s tvojimi odporúčaniami.“ (na moju správu s variantmi 1 až 3 a s otázkami R106 a R104): '
                'K75 podľa variantu 1 (408, 409, 406, 407, 405 a karta mapovania 5. oblasti nálezu 385 bez zmeny kódu); kód 5. oblasti '
                '385 po menších častiach od K76. Súčasne odpovede na R106 (možnosť A, v K75) a R104 (možnosť B). Majiteľ dodal '
                'požiadavku: po mapovaní má byť zápis do zoznamu taký dôkladný, aby agent pri ďalšom kroku opravy všetkému úplne '
                'porozumel (bez konverzácie, v ktorej sa mapovalo).',
         datum='5. 12. 2026'),
    dict(id='R108', tema='413: prepínače viditeľnosti v zozname polí na mobile: ukladať hneď, alebo až cez „Uložiť“',
         otazka='Majú sa štyri prepínače v zozname polí úpravy profilu na mobile („Skryť kontakt“, „Skryť profesiu“, „Skryť IČO“ a '
                '„Skryť kontaktný email“) ukladať HNEĎ po ťuknutí (možnosť A, ako dnes), alebo až cez „Uložiť“ ako všetky ostatné '
                'polia, okná a počítačový formulár (možnosť B)? Dnes sa prepínač po úspešnom uložení vizuálne nepohne a ťuknutie na '
                '„Uložiť“ potom na serveri prepíše hodnotu pôvodnou (súkromie: skrytý kontakt sa znova ukáže verejne).',
         odporucanie='Možnosť B: prepínač v zozname mení len koncept, na server nepíše; „Uložiť“ uloží všetko jedným uložením a „Zrušiť“ '
                    'zmenu zahodí. Dôvody: jeden model pre celý formulár, okná aj počítač; odpadá súbeh dvoch uložení; menej kódu (zaniknú '
                    'chybové vetvy z nálezu 407).',
         kedy='Pred opravou nálezu 413.',
         odpoved='Majiteľ 6. 12. 2026: potvrdil možnosť B (v karte K75 je schválenie zapísané; zápis do zoznamu sa dorovnal až v K76 na '
                'jeho pokyn): prepínače menia len koncept a uložia sa pri „Uložiť“, „Zrušiť“ zmenu zahodí. Oprava je v kóde od PR #359 '
                '(commit `1dbdb964`).',
         datum='6. 12. 2026'),
    dict(id='R109', tema='K76: obsah dávky, nález 410 (meno pri registrácii) a nález 412 (text pri 502, 504 a CSRF)',
         otazka='Otázky z návrhu K76 (agent, 6. 12. 2026). (1) Rozsah: nález 410 (e-mail na reset hesla bez `html.escape`) hneď v K76 '
                '(A), alebo až v K77 (B). (2) Nález 410, meno pri registrácii: (A) len `html.escape` pri vkladaní mena do HTML tela '
                'e-mailu, čo problém rieši úplne; (B) navyše obmedziť znaky `first_name` pri registrácii (zmena schváleného správania '
                'registrácie, môže odmietnuť bežné mená; R106 do mena naopak pustil viac znakov). (3) Nález 412, text pri odpovedi '
                'servera 502, 504 alebo 403 z ochrany CSRF bez použiteľného textu: (A) záložný text miesta, kde chyba nastala (už '
                'preložený v katalógu); (B) jeden nový všeobecný text typu „Server je dočasne nedostupný“ vo všetkých miestach (nové '
                'kľúče a zmena všetkých volajúcich miest).',
         odporucanie='A pri všetkých troch. 410 je malá bezpečnostná oprava nezávislá od ostatných; escapovanie rieši nález úplne a nemení '
                    'správanie registrácie; záložný text miesta už existuje v šiestich jazykoch a nemení volajúce miesta.',
         kedy='Pred opravou nálezov 410 a 412 (K76); kód sa dovtedy nemenil.',
         odpoved='Majiteľ 6. 12. 2026: „Schvaľujem plán K76. Pri otázkach 1–3 vyberám A, R108 potvrdzujem možnosť B.“ Teda: nález 410 je '
                'v K76; jeho oprava je len `html.escape` mena v HTML tele e-mailu a znaky `first_name` pri registrácii sa neobmedzujú; '
                'pri 502, 504 a 403 z CSRF sa ukáže záložný text miesta (nový všeobecný text sa nezavádza). K skúškam majiteľ určil: '
                'pred každým commitom cielené testy, pred pushom kompletné testy; nové nálezy sa len zapisujú (neopravujú). Otázka 5 '
                'návrhu (pravidlo „pred commitom meniacim správanie celý Jest“ v `POSTUP.md`) ostáva bez odpovede a `POSTUP.md` sa '
                'nemení. Zápis R108 (413) je už v zozname od štartu K76.',
         datum='6. 12. 2026'),
    dict(id='R110', tema='K78: výnimka z pravidla 500 riadkov pre `app/search/page.tsx` (časť 5E nálezu 385)',
         otazka='Otázka z návrhu K78 (agent, 8. 12. 2026). Verejná stránka vyhľadávania `app/search/page.tsx` (663 riadkov) volá '
                '`/auth/search/` a `/auth/search/global/` a text chyby zo servera ukáže tak, ako prišiel (čítanie na r. 225 a 324, '
                'zobrazenie na r. 451 a 495), takže dlhé hľadanie (vstupné pole nemá `maxLength`) a chyba servera 500 sa ukážu po '
                'slovensky aj v anglickom rozhraní. Možnosti: (A) minimálna úprava stránky: dva výrazy sa nahradia volaním nového '
                'pomocníka, súbor sa skráti o asi 5 riadkov (rovnaký precedens ako R99 pri `ProfileModule.tsx`); (B) stránku nemeniť, '
                'texty tam ostanú po slovensky a zapíšu sa ako výnimka s dôvodom do K81; (C) server by dlhé hľadanie na `/search` '
                'potichu skrátil na 100 znakov ako dashboardové vyhľadávanie (mení schválené správanie a nerieši chybu 500).',
         odporucanie='Možnosť A. Rieši obe chyby tam, kde ich používateľ vidí; zásah sú len dva výrazy a súbor sa nezväčší. Možnosť B nechá '
                    'v anglickom rozhraní slovenskú vetu, možnosť C mení správanie servera a chybu 500 nerieši.',
         kedy='Pred opravou časti 5E nálezu 385 (K78), konkrétne pred úpravou `app/search/page.tsx`.',
         odpoved='Majiteľ 8. 12. 2026: „Schvaľujem K78. Otázka 1 – A, povoľujem minimálnu úpravu súboru nad 500 riadkov.“ Teda: v '
                '`app/search/page.tsx` sa smú zmeniť len dve miesta, ktoré čítajú text chyby servera (nahradia sa volaním nového '
                'pomocníka v novom súbore), nič iné; K78 je schválená v navrhovanom rozsahu (časť 5E nálezu 385, bez zmeny vzhľadu, '
                'nález 385 sa nezatvára).',
         datum='8. 12. 2026'),
    dict(id='R111', tema='K79: výnimka z pravidla 500 riadkov pre `messagingApi.ts` a `conversation_views.py` (časť 5D nálezu 385)',
         otazka='Otázka z návrhu K79 (agent, 8. 12. 2026). Centrálny čítač chýb správ `getMessagingErrorMessage` je v '
                '`frontend/src/components/dashboard/modules/messages/messagingApi.ts` (542 riadkov) a používa ho 14 súborov; backendový '
                '`messaging/api/conversation_views.py` (504 riadkov) má jediné miesto, ktoré môže používateľ vidieť („Nemôžete začať '
                'konverzáciu sami so sebou.“, len cez ručne upravenú adresu). Otázka 1 (`messagingApi.ts`): (A) minimálna úprava '
                'čítača, preklad podľa `error_code` (asi 4 až 6 riadkov, logika v novom súbore; rovnaký precedens ako R99 a R110); (B) '
                'čítač s pomocnými funkciami presunúť do nového súboru a z `messagingApi.ts` ich preexportovať (súbor klesne na asi 470 '
                'riadkov); (C) správy bez prekladu. Otázka 2 (`conversation_views.py`): (A) povoliť úpravu asi 3 riadkov; (B) najprv '
                'presunúť triedu `ConversationListPagination` (asi 40 riadkov) do nového súboru, aby súbor klesol pod 500; (C) miesto '
                'nechať bez kódu a zapísať ako výnimku.',
         odporucanie='Možnosť A pri oboch otázkach. Rieši chybu tam, kde ju používateľ vidí; zásah sú len pár riadkov a nová logika je v '
                    'novom súbore. Možnosť B je väčší mechanický zásah, možnosť C nechá chyby správ bez prekladu (po slovensky alebo po '
                    'anglicky).',
         kedy='Pred opravou časti 5D nálezu 385 (K79), konkrétne pred úpravou `messagingApi.ts` a `conversation_views.py`.',
         odpoved='Majiteľ 8. 12. 2026: „Schvaľujem K79 v navrhovanom rozsahu. Otázka 1 – A. Otázka 2 – A. Pri nahradení surových '
                'technických chýb všeobecnou hláškou zachovaj zaznamenávanie pôvodnej výnimky do serverových logov.“ Teda: v '
                '`messagingApi.ts` sa smie zmeniť len čítač `getMessagingErrorMessage` (preklad podľa `error_code`, nová logika v novom '
                'súbore) a v `conversation_views.py` len miesto „sami so sebou“ (asi 3 riadky), nič iné; K79 je schválená v navrhovanom '
                'rozsahu (časť 5D nálezu 385, bez zmeny vzhľadu, nález 385 sa nezatvára); pôvodná výnimka sa pri nahradení všeobecnou '
                'hláškou naďalej zaznamenáva do serverových logov.',
         datum='8. 12. 2026'),
    dict(id='R112', tema='K80: rozsah dávky, všeobecné chyby 404, 403 a 405 a postrehy z K79 (nález 385, časti 5J, 5G, 5H a zvyšok 5D)',
         otazka='Otázky z návrhu K80 (agent, 8. 12. 2026). Otázka 1 (rozsah): (A) všetky štyri časti v K80 (5J spoločné chyby servera, '
                '5G kontaktný formulár, 5H upozornenia, zvyšok 5D dôvody odmietnutia fotky v správach); (B) K80 len 5J a 5H, 5G a fotky '
                'do ďalšej dávky (zatvorenie nálezu 385 by sa posunulo na K82). Otázka 2 (všeobecné chyby 404, 403 a 405): (A) ostane '
                'slovenská všeobecná veta „Došlo k chybe pri spracovaní požiadavky“, len preložená do ostatných jazykov, bez zmeny '
                'slovenčiny; (B) konkrétnejšie vety, napríklad „Položka už neexistuje.“ pre 404 a „Nemáte oprávnenie.“ pre 403 (dva '
                'nové kódy a zmena viditeľného textu, R49). Otázka 3 (dva postrehy z K79, ktoré nie sú v zozname): zavádzajúca trvalá '
                'veta „Používateľovi momentálne nie je možné napísať.“ pri každom zlyhaní otvorenia konverzácie (vzhľad R49) a '
                'opakované volanie „otvoriť konverzáciu“ pri jednej návšteve: (A) zapísať ako nálezy pri zápise schválenia, oprava mimo '
                'K80; (B) nezapisovať.',
         odporucanie='Možnosť A pri všetkých troch otázkach. 1: časti 5J, 5G, 5H a 5D opravujú ten istý druh chyby (text chyby servera bez '
                    'kódu ostáva v iných jazykoch po slovensky), spoločné pomocníky a testy sa použijú raz a rozdelenie by posunulo '
                    'zatvorenie nálezu 385. 2: Nová slovenčina by menila viditeľný text bez schváleného vzhľadu (R49) a všeobecná veta je '
                    'záloha pre chyby, ktoré používateľ pri bežnom použití nevidí. 3: Oba postrehy sú v kóde dokázané (súbor a riadok), no '
                    'menia vzhľad alebo správanie mimo nálezu 385, preto patria do vlastných nálezov.',
         kedy='Pred začiatkom práce na K80 (rozsah dávky a oprava spoločnej obálky chýb servera, časť 5J nálezu 385).',
         odpoved='Majiteľ 8. 12. 2026: „Schvaľujem plán K80, pri všetkých troch otázkach vyberám A. Možný únik e-mailovej adresy do '
                'logov zapíš ako samostatný nález. Nové nálezy zatiaľ neopravuj. Pracuj dôkladne, bezpečne a efektívne. Po úspešných '
                'testoch a kontrolách odošli zmeny na vetvu K80.“ Teda: (1) K80 sú všetky štyri časti (5J spoločné chyby servera, 5G '
                'kontaktný formulár, 5H upozornenia, zvyšok 5D dôvody odmietnutia fotky v správach), vzhľad sa nemení a nález 385 sa '
                'nezatvára; (2) všeobecné chyby 404, 403 a 405 si ponechajú slovenskú všeobecnú vetu, doplní sa len jej preklad do '
                'ostatných jazykov, bez nových viet; (3) dva postrehy z K79 sú nálezy 416 (trvalá veta po zlyhaní otvorenia '
                'konverzácie, vzhľad R49) a 417 (opakované otvorenie konverzácie), oprava mimo K80; (4) možný únik e-mailovej adresy do '
                'logov je samostatný nález 418; (5) nové nálezy sa len zapisujú a nikde sa neopravujú, kým majiteľ nerozhodne; (6) po '
                'úspešných testoch a kontrolách sa zmeny odošlú na vetvu K80 (PR otvára majiteľ).',
         datum='8. 12. 2026'),
    dict(id='R113', tema='Nález 419: oprava obmedzovača počtu požiadaviek (blokovanie dlhšie než okno) a jej poradie po nálezu 417',
         otazka='Otázka z kontroly PR #364 (agent, K80, 9. 12. 2026), nález 419: `RateLimiter` ignoruje `block_minutes`, ak je väčšie '
                'než `window_minutes` (7 zo 17 obmedzení); pri prihlásení sa adresa po prekročení pustí po 61 sekundách namiesto po 5 '
                'minútach. Možnosti: (A) opraviť `RateLimiter`: po prekročení uložiť čas konca blokovania a do jeho uplynutia odmietať '
                'každý pokus; blokovania sa skutočne predĺžia (prihlásenie 1 → 5 minút, registrácia 15 → 30, overenie e-mailu 15 → 60, '
                'kontrola e-mailu 10 → 30, správy 5 → 10 až 15), čo pocítia aj poctiví používatelia za spoločnou adresou; (B) nastaviť '
                '`block_minutes` rovné `window_minutes` v 7 obmedzeniach (správanie sa nezmení, ochrana prihlásenia ostane na asi 590 '
                'pokusoch za hodinu na adresu); (C) nechať a len opraviť manuál (v K80 už urobené).',
         odporucanie='Možnosť A, s testom s posúvaným časom (11. pokus zablokovaný, pokus po konci okna stále zablokovaný, '
                    'pokus po konci zablokovania pustený; podrobnosti nižšie) a až po oprave nálezu 417, ktorý zbytočne míňa '
                    'limit otvárania konverzácií (po oprave A by zablokovanie trvalo 15 minút namiesto 5). Zmena mení '
                    'správanie pre všetkých používateľov a E2E (Codex skontroluje špecifikácie s mnohými prihláseniami z '
                    'jednej adresy); vety o trvaní zablokovania v manuáli (kroky 28 a 29) treba po oprave upraviť. OTVORENÁ '
                    'PODROBNOSŤ (agent, 9. 12. 2026; 5., 6. a 7. pripomienka CodeRabbitu k PR #364): správa, ktorú majiteľ '
                    'čítal, hovorila „po prekročení uložil čas konca blokovania a do neho odmietal každý pokus“, „Blokovania '
                    'sa skutočne predĺžia (prihlásenie 1 → 5 min a podobne)“ a „Oprava obmedzovača mení správanie 7 '
                    'obmedzení“. Vzorec konca blokovania ani kritérium „obmedzenie s `block_minutes` rovným oknu sa správa ako '
                    'doteraz“ v nej neboli: doplnil som ich pri zápise do zoznamu a navzájom si protirečia. Majiteľ teda '
                    'výslovne neurčil, odkedy sa koniec zablokovania počíta. Možnosti: (1) od prvého pokusu v okne: '
                    '`blocked_until` = `first_attempt` + väčšie z `window_minutes` a `block_minutes`, uložený pri prvom '
                    'odmietnutom pokuse; mení sa 7 obmedzení (ako stálo v správe), 10 s rovnakým oknom a blokovaním ostáva ako '
                    'dnes (kontakt, 5 pokusov za 60 minút: prekročenie v minúte 20 sa skončí v minúte 60); zablokovanie po '
                    'prekročení je o 0 až `window_minutes` kratšie než `block_minutes` (prihlásenie 4 až 5 minút); (2) od '
                    'prekročenia: `blocked_until` = čas prvého odmietnutého pokusu + `block_minutes`; zablokovanie po '
                    'prekročení trvá vždy `block_minutes` (prihlásenie presne 5 minút), ale mení sa všetkých 17 obmedzení: 10 '
                    's rovnakým oknom a blokovaním sa predĺži o 0 až `window_minutes` (kontakt: prekročenie v minúte 20 sa '
                    'skončí v minúte 80; ďalej všeobecné obmedzenie API 1000 za hodinu, vyhľadávanie 300 za hodinu, obnovenie '
                    'hesla a zmazanie účtu) a veta o kontaktnom formulári v manuáli „najviac hodinu od prvého odoslania“ '
                    'prestane platiť. Odporúčanie agenta: (1), lebo zodpovedá správe („mení správanie 7 obmedzení“) a nemení '
                    'všeobecné obmedzenia, ktoré dopadnú na všetkých používateľov; rozhodne majiteľ a až potom sa mení kód '
                    'nálezu 419 (R93: opýtať sa, keď príde rad). Testy opravy majú posúvať obe hodiny (obmedzovača aj cache) a '
                    'hranicu skúšať s odstupom 1 s, nie v presnom okamihu konca (podrobnosti v poznámke nálezu 419).',
         kedy='Pred opravou nálezu 419 (obmedzovač počtu požiadaviek); otázka položená v správe po kontrole PR #364 vo vetve K80 (9. '
              '12. 2026), odpoveď prišla v ten istý deň.',
         odpoved='Majiteľ 9. 12. 2026: „Vyberám A. Opravu naplánuj až po náleze 417. Zatiaľ nič neopravuj a pokračuj podľa pôvodného '
                'plánu.“ Teda: (1) nález 419 sa opraví možnosťou A (`RateLimiter` si zapamätá čas konca blokovania); dĺžky blokovania '
                'ostávajú podľa nastavení v kóde a ak by niektorá vzbudila pochybnosť (napríklad 5 minút pri prihlásení pre spoločné '
                'adresy), agent sa opýta pri oprave (R93); (2) oprava 419 je naplánovaná až po oprave nálezu 417: vo fronte je 417 skôr '
                'a 419 má závislosť `po` 417; (3) zatiaľ sa nič neopravuje: nálezy 416 až 419 ostávajú neopravené (R112 platí) a K80 sa '
                'nemení; (4) pôvodný plán pokračuje: majiteľ zlúči PR #364 a urobí ručný test kroku 29, potom K81; (5) odpoveď '
                'neurčuje, odkedy sa koniec zablokovania počíta (od prvého pokusu v okne alebo od prekročenia), ani či sa majú '
                'zmeniť obmedzenia s rovnakým oknom a blokovaním; to ostáva otvorené (OTVORENÁ PODROBNOSŤ v odporúčaní) a '
                'agent sa naň opýta pri oprave nálezu 419 (R93).',
         datum='9. 12. 2026'),
    dict(id='R114', tema='K81: rozsah poslednej dávky nálezu 385, `ProfileModule.tsx` bez výnimky, výnimka pre 2FA a nález o nepoužívaných '
              'súboroch',
         otazka='Otázky z návrhu K81 (agent, 9. 12. 2026). Otázka 1 (rozsah): (A) všetko v jednej dávke: fotky (fotka profilu a fotka v '
                'správe pri zlom súbore: predvolené kódy `invalid_image`, `invalid_extension` a `empty` sa zmenia na existujúce '
                '`image_invalid_content` a `image_type_not_allowed`), posúdenie 16 miest (11 vo vetách správ a 5 na starých koncových '
                'bodoch), nový test úplnosti s výnimkami a dôvodmi, krok 30 manuálu a príprava zatvorenia nálezu 385; (B) K81 len fotky '
                'a posúdenie, test úplnosti a zatvorenie v K82; (C) K81 len test úplnosti a zatvorenie, fotky ako samostatný nový '
                'nález. Otázka 2 (`ProfileModule.tsx`): súbor má od 6. 12. 2026 presne 500 riadkov (predtým 561); môže sa upraviť bez '
                'výnimky, ak nevzrastie nad 500 riadkov a nová logika bude v novom súbore? Otázka 3 (2FA, časť 5M): nechať 4 texty v '
                '`auth_serializers.py` ako výnimku s odkazom na nález 235 a R12 teraz neriešiť, alebo najprv rozhodnúť R12? Otázka 4: '
                'zapísať nepoužívané súbory frontendu s nepreloženými textami chýb ako samostatný nález (PO, dopad nízky), alebo ich '
                'nechať len v karte K81?',
         odporucanie='Otázka 1: možnosť A (oprava fotiek je malá a nepotrebuje nové preklady, test úplnosti a výnimky patria k nej). Otázka '
                    '2: áno (súbor sa zmenší, výnimka podľa R99 sa netýka súboru pod limitom). Otázka 3: ponechať výnimku s odkazom na '
                    'nález 235 (2FA sa cez aplikáciu zapnúť nedá, takže tieto texty bežný používateľ nevidí). Otázka 4: zapísať ako '
                    'samostatný nález, aby mala výnimka v teste úplnosti stabilný odkaz.',
         kedy='Pred začiatkom práce na K81 (rozsah, úprava `ProfileModule.tsx`, 2FA a nález o nepoužívaných súboroch).',
         odpoved='Majiteľ 9. 12. 2026: „Schvaľujem návrh K81. 1. Rozsah K81 – A: všetko v jednej dávke. 2. ProfileModule.tsx – áno: '
                'dodržať limit 500 riadkov bez výnimky. 3. 2FA – ponechať výnimku s odkazom na nález 235. R12 teraz neriešiť. 4. '
                'Nepoužívané súbory zapísať ako samostatný nález PO s nízkym dopadom, zatiaľ ich neopravovať. Všetky výnimky dôkladne '
                'odôvodni. Nevytváraj ich len kvôli uzavretiu nálezu 385. Nálezy 416 až 419 teraz nerieš. Pokračuj podľa súčasného '
                'pracovného postupu, ale zbytočne neopakuj už vykonané mapovanie a kontroly. Nález 385 uzavrieme až po úspešných '
                'kontrolách, manuálnych testoch a mojom výslovnom súhlase.“ Teda: (1) K81 je schválená v rozsahu A (fotky, posúdenie 16 '
                'miest, test úplnosti, krok 30 manuálu); (2) `ProfileModule.tsx` sa upraví bez výnimky: nesmie vzrásť nad 500 riadkov a '
                'nová logika ide do nového súboru; (3) 4 texty 2FA v `auth_serializers.py` ostávajú výnimkou s odkazom na nález 235 a '
                'R12 sa teraz nerieši; (4) nepoužívané súbory sú zapísané ako samostatný nález 420 (PO, dopad nízky), neopravuje sa; '
                '(5) každá výnimka musí mať dôkladný dôvod s dôkazom a nevytvára sa len preto, aby sa nález 385 mohol zatvoriť; miesto, '
                'ktoré používateľ môže uvidieť, dostane kód; (6) nálezy 416 až 419 sa v K81 neriešia (R112 a R113 platia); (7) už '
                'vykonané mapovanie a kontroly sa neopakujú; (8) nález 385 sa nezatvára, kým nie sú úspešné kontroly, manuálne testy '
                '(krok 30) a výslovný súhlas majiteľa.',
         datum='9. 12. 2026'),
    dict(id='R115', tema='K82: rozsah dávky (zvyšok 5N nálezu 385 a nález 417), výnimka z limitu 500 riadkov pre DraftConversationDetail.tsx a '
              'oprava nálezu 421 (dlhý názov súboru fotky)',
         otazka='Otázky z návrhu K82 (agent, 12. 12. 2026). Otázka 1 (rozsah): (A) len zvyšok 5N nálezu 385 (a nález 421 podľa otázky '
                '3), nález 417 až v ďalšej dávke; (B) A aj nález 417 (malá zmena bez vplyvu na vzhľad, odblokuje nález 419, je ďalší vo '
                'fronte po náleze 417, R113). Otázka 2 (výnimka z limitu 500 riadkov, platí len pri možnosti B v otázke 1): '
                '`DraftConversationDetail.tsx` má 527 riadkov; (A) minimálna úprava účinku (riadky 74 až 115: `t` sa odstráni zo '
                'závislostí, text chyby sa v `catch` vezme cez `useRef`), súbor sa nezväčší; (B) bez výnimky, nález 417 ostane '
                'neopravený a nález 419 sa odkladá; (C) najprv rozdeliť súbor v samostatnej dávke, nález 417 až potom. Otázka 3 (nález '
                '421: fotka profilu s názvom súboru dlhším ako 100 znakov sa odmietne vetou DRF bez prekladu, rovnaká fotka v správe '
                'prejde): (A) názov súboru v serializéri neobmedzovať (server pôvodný názov aj tak nepoužíva, ukladá '
                '`avatars/<uuid>.<prípona>`), nový text ani preklad nepribudne; (B) odmietnutie ponechať a pridať nový preložený text '
                '(šesť jazykov, čaká na preklad rodenými hovorcami, nález 176); (C) nič nemeniť.',
         odporucanie='Otázka 1: možnosť B (malá, vzhľad nemeniaca zmena, ktorá odblokuje dôležitejší nález 419). Otázka 2: možnosť A, podľa '
                    'vzoru rozhodnutia R111 pri správach (časť 5D). Otázka 3: možnosť A (platné fotky sa dnes zbytočne odmietajú pre '
                    'technický limit, ktorý server reálne nepoužíva).',
         kedy='Pred začiatkom práce na K82 (zvyšok 5N, nález 417 a nález 421).',
         odpoved='Majiteľ 12. 12. 2026: „Schvaľujem plán K82 s rozhodnutiami: 1. B – zvyšok 5N nálezu 385 + nález 417. 2. A – povoľujem '
                'úzko obmedzenú výnimku z limitu 500 riadkov pre DraftConversationDetail.tsx. Súbor ďalej nerozširuj a nerob zbytočný '
                'refaktoring. 3. A – pri náleze 421 odstrániť zbytočné odmietanie platných profilových fotiek s dlhým názvom. Zachovať '
                'všetky bezpečnostné kontroly súboru. Doplňujúce požiadavky: Pri 5N dôsledne rozlíš reálne dostupné chyby od tých, '
                'ktorým formulár zabraňuje. Neopakuj už vykonané mapovanie bez dôvodu. Pri 417 over počet volaní v produkčnom builde, '
                'zmenu príjemcu a zmenu jazyka počas načítavania aj po chybe. Pri 421 otestuj dlhý názov platného aj neplatného '
                'obrázka. Ak oprava vyžaduje nové preklady alebo zásadnejšiu zmenu, zastav sa a predlož rozhodnutie. Nálezy 416, 418 a '
                '419 teraz neopravuj. Nález 385 zatiaľ neuzatváraj. Po vykonaní zmien požadujem dôkladné testy podľa R103 a stručný '
                'výsledok. Pracuj iba v schválenom rozsahu K82.“ Teda: (1) rozsah K82 je zvyšok 5N, nález 417 a nález 421; (2) '
                '`DraftConversationDetail.tsx` dostáva úzku výnimku z limitu 500 riadkov len pre minimálnu úpravu účinku, súbor sa '
                'ďalej nerozširuje a nerobí sa v ňom iný refaktoring; (3) pri náleze 421 sa odstráni len zbytočné odmietanie platných '
                'fotiek, bezpečnostné kontroly (obsah, typ, prípona) ostávajú; (4) pri 5N treba v tabuľke rozlíšiť dosiahnuteľné a '
                'nedosiahnuteľné miesta a nemapovať znova to, čo je už hotové; (5) pri 417 sa odmeria počet volaní v produkčnom builde '
                'a správanie pri zmene príjemcu aj jazyka (počas načítavania a po chybe); (6) pri 421 sa testuje dlhý názov platného aj '
                'neplatného obrázka; (7) nový text, preklad alebo zásadnejšia zmena nad rámec tohto rozsahu sa pred vykonaním najprv '
                'predloží majiteľovi; (8) nálezy 416, 418 a 419 sa v K82 nemenia (R112 a R113 platia ďalej); (9) nález 385 sa '
                'nezatvára; (10) na konci K82 nasleduje dôkladná kontrola podľa R103 a stručný výsledok.',
         datum='12. 12. 2026'),
    dict(id='R116', tema='K83: rozsah dávky (nálezy 416, 418, 419, 420) a voľba opravy pri každom z nich',
         otazka='Návrh K83 (agent, 14. 12. 2026) po zatvorení nálezu 385. Nález 418 (e-maily a text správy z kontaktného formulára '
                'unikajú do Sentry: telo požiadavky aj lokálne premenné sa posielajú predvolene): (A) v `sentry_sdk.init` vypnúť '
                '`include_local_variables` a `max_request_body_size`, pridať test, že udalosť z kontaktu neobsahuje adresu ani správu, '
                'a posúdiť aj `logger.exception` v `contact.py`; (B) len rozšíriť zoznam čističa (`EventScrubber`) o názvy '
                '`email`/`message`; (C) riešiť len nastaveniami v samotnom Sentry; (D) nechať tak. Nález 419 (obmedzovač počtu '
                'požiadaviek: majiteľ už skôr rozhodol R113, možnosť A — ukladať skutočný koniec blokovania; ostáva len otvorená '
                'podrobnosť, odkedy sa koniec počíta): (1) od prvého pokusu v okne — mení len 7 obmedzení, ktoré sú dnes pokazené; (2) '
                'od prvého odmietnutého pokusu — blokovanie je vždy presne `block_minutes`, ale predĺži aj 10 obmedzení, ktoré dnes '
                'fungujú správne, vrátane všeobecného limitu API a vyhľadávania. Nález 416 (trvalá veta „nemožno napísať“ aj po '
                'zlyhaní, ktoré nie je zákaz písania): (A) vlastný stav s textom podľa dôvodu a tlačidlom „Skúsiť znova“; (B) trvalú '
                'vetu nechať len pri skutočnom zákaze, inak ukázať existujúcu preloženú vetu „Nepodarilo sa otvoriť konverzáciu. Skúste '
                'to znova.“; (C) nechať tak. Nález 420 (dva súbory a tri hooky frontendu, ktoré nepoužíva produkčný kód, čítajú chybu '
                'zo servera bez prekladu): zmazať `useDashboardSearch.ts` spolu so súbormi nálezu 239 a po písomnom overení, že '
                '`useApi`/`useAuthApi`/`useProfileApi` nemajú volajúceho, zmazať aj tie; potrebuje súhlas majiteľa so zmazaním (R114).',
         odporucanie='418: možnosť A (najmenej dierave, zastaví únik pre všetky udalosti, nielen kontakt). 419: možnosť (1) (zmení presne '
                    'tých 7 obmedzení, ktoré sú dnes pokazené, bez dopadu na limity, ktoré fungujú správne). 416: možnosť B (najmenšia '
                    'zmena, text už existuje preložený v šiestich jazykoch). 420: zmazanie po písomnom overení závislostí, nie naslepo.',
         kedy='Pred začiatkom práce na K83 (nálezy 416, 418, 419, 420).',
         odpoved='Majiteľ 14. 12. 2026: „Schvaľujem všetky štyri nálezy do K83: 418 – A: zabrániť úniku osobných údajov do Sentry priamo '
                'v kóde. 419 – 1: počítať koniec blokovania od prvého pokusu v okne, bez zmeny ostatných funkčných limitov. 416 – B: '
                'rozlišovať skutočný zákaz písania od dočasného zlyhania otvorenia konverzácie. 420 – Áno: schvaľujem odstránenie '
                'uvedeného nepoužívaného kódu, ale až po dôkladnom overení všetkých závislostí a volajúcich miest. Pracuj bezpečne, '
                'efektívne a udržuj čistotu kódu. Vykonaj dôkladné testy podľa R103. Prípadné nové nálezy iba zaznamenaj, neopravuj ich '
                'bez môjho súhlasu. Pracuj výhradne v schválenom rozsahu K83.“ Teda: (1) rozsah K83 je presne tieto štyri nálezy, '
                'žiadny iný; (2) 418 sa opravuje v kóde (možnosť A), s testom a posúdením `logger.exception`; (3) 419 sa opravuje '
                'možnosťou (1): `blocked_until` od prvého pokusu v okne, mení len 7 dotknutých obmedzení; (4) 416 sa opravuje možnosťou '
                'B: trvalá veta len pri skutočnom zákaze písania; (5) 420 sa zmaže až po dôkladnom overení, že `useDashboardSearch.ts` '
                'a hooky `useApi`/`useAuthApi`/`useProfileApi` naozaj nemajú volajúceho; (6) nové nálezy zistené počas práce sa len '
                'zapíšu, neopravujú sa bez samostatného súhlasu; (7) na konci K83 nasleduje dôkladná kontrola podľa R103.',
         datum='14. 12. 2026'),
    dict(id='R117', tema='Nález 416 (oprava možnosti B): výnimka z pravidla 500 riadkov pre DraftConversationDetail.tsx',
         otazka='DraftConversationDetail.tsx má 531 riadkov (nad limitom 500 pre produkčné .tsx). Oprava nálezu 416 (schválená možnosť '
                'B, R116) potrebuje zasiahnuť presne tento súbor: v catch bloku efektu na otvorenie konceptu (r. 92 až 108) rozlíšiť '
                'skutočný zákaz písania (`recipient_unavailable` alebo 403/404, rovnaká podmienka, akú už dnes používa hláška v '
                'oznámení cez `getMessagingErrorMessage`) od ostatných chýb (429, chyba servera, výpadok siete, konverzácia so sebou), '
                'a podľa toho vo vetve `!draft` (r. 331 až 341) zobraziť buď trvalú vetu `messages.openUnavailable`, alebo všeobecnú '
                '`messages.openFailed`. Bez zásahu do tohto súboru sa nález opraviť nedá, lebo chyba je priamo v jeho pevne zapísanej '
                'vetve. Možnosti: (1) malý zásah priamo v súbore (cca 8 až 10 riadkov: nový stav s dôvodom zlyhania, znovu použité už '
                'exportované `getMessagingErrorCode`/`getMessagingErrorStatus`, podmienka vo vetve `!draft`); (2) rozdeliť komponent na '
                'dva súbory (vytiahnuť stav draft/loading, efekt a obe neúspešné vetvy do nového obalu), čím by pôvodný súbor klesol '
                'pod 500 riadkov bez výnimky, no je to väčší štrukturálny zásah, než má zadanie nálezu (odhad „S“); (3) teraz '
                'neopravovať, zapísať do zoznamu, že oprava čaká na riešenie pravidla 500 riadkov, a nález 416 v tejto dávke preskočiť.',
         odporucanie='Možnosť (1): malý priamy zásah, zodpovedá odhadu „S“ v zázname nálezu a najmenšej zmene, akú žiada aj schválená '
                    'možnosť B.',
         kedy='14. 12. 2026, pri oprave nálezu 416 v K83',
         odpoved='Malý zásah priamo v súbore (možnosť 1).',
         datum='14. 12. 2026'),
    dict(id='R118', tema='K84: rozsah dávky (nález 262 etapa A, kroky A1 až A3; nálezy 422 a 423) a odpoveď na R86 (iii) a (iv)',
         otazka='Návrh K84 (agent, 14. 12. 2026) po zlúčení K83. Otázka 1 (rozsah): (A) nález 262, etapa A, kroky A1 až A3 (frontend; '
                'backend je hotový od K27, vzhľad je schválený v R51 a R56): A1 spoločný kód zoznamu (`likers/likersApi.ts`, '
                'zovšeobecnený `FeedLikersDialog.tsx`, text R56 v 6 jazykoch), A2 spoločná bublinka a miesta ponuka a dopyt s preklikom '
                'na profil, A3 portfólio; (B) malá dávka bez nového vzhľadu: PO-A (22, 23 a po mapovaní 24 a 26) plus 422 a 423. Otázka '
                '2 (R86, len pri možnosti A): (iii) preklik na profil na stránke výsledkov `/search`: otvoriť profil vo výsledkoch '
                '(`openUserProfileFromSearch`), alebo bublinku mimo dashboardu nepridať; (iv) text R56 pri skrytých lajkujúcich: stačí '
                'heuristika podľa počtu lajkov na karte; (i) a (ii) sa týkajú profilu (krok A4), nie K84. Otázka 3 (dohrávky po K83): '
                'nález 422: zmazať nepoužívaný `useErrorHandler.ts` s testom a riadkom v `hooks/index.ts`; nález 423 (pri otvorení '
                'konverzácie sa stav 403 berie ako zákaz písania, hoci ide o chybu CSRF): (A) v `DraftConversationDetail.tsx` (541 '
                'riadkov) zmeniť len podmienku tak, aby 403 nebol zákaz, počet riadkov ostane, test v novom súbore; vyžaduje výnimku z '
                'limitu 500 riadkov; (B) nechať a presunúť do PO.',
         odporucanie='Otázka 1: možnosť A (nález 262 je podľa R20 určený pred nasadením, backend je hotový a vzhľad schválený). Otázka 2: '
                    '(iii) otvoriť profil vo výsledkoch, ako pri `SearchUsersResults.tsx`; (iv) heuristika stačí. Otázka 3: 422 áno '
                    '(rovnaký postup ako pri 420); 423 možnosť A.',
         kedy='Pred začiatkom práce na K84 (nález 262 etapa A, nálezy 422 a 423).',
         odpoved='Majiteľ 14. 12. 2026: „Súhlasím s návrhom K84: Rozsah A: nález 262, etapa A, kroky A1–A3. R86 (iii): súhlasím s '
                'otvorením profilu vo výsledkoch vyhľadávania. R86 (iv): súhlasím s navrhovanou heuristikou. R86 (i) a (ii): rozhodneme '
                'až pri A4. 422: schvaľujem odstránenie nepoužívaného kódu. 423: možnosť A, schvaľujem opravu aj výnimku z limitu 500 '
                'riadkov, pričom počet riadkov sa nesmie zvýšiť. Nové vizuálne návrhy nevytváraj. Následne pracuj bezpečne, efektívne, '
                'dodržuj čistotu kódu a dôkladné testovanie podľa R103.“ Teda: (1) rozsah K84 je nález 262 etapa A, kroky A1 až A3, '
                'nález 422 a nález 423, nič iné; (2) R86 (iii) a (iv) sú odpovedané (pozri R86), (i) a (ii) sa rozhodnú až pri kroku A4 '
                '(otvorené rozhodnutie R119); (3) nález 423: oprava v `DraftConversationDetail.tsx` s úzkou výnimkou z limitu 500 '
                'riadkov, počet riadkov sa nesmie zvýšiť (541 alebo menej) a nerobí sa tam iný refaktoring; (4) žiadne nové vizuálne '
                'návrhy, len schválený vzhľad R51 a R56 (obrázky v `navrhy/`); (5) A4, A5 a etapy B a C sa v K84 nerobia; (6) nález 422 '
                'sa zmaže po overení závislostí (rovnaký postup ako pri 420); (7) kontrola po sebe podľa R103, nové nálezy sa len '
                'zapíšu.',
         datum='14. 12. 2026'),
]
