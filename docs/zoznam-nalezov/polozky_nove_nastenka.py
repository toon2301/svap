# -*- coding: utf-8 -*-
"""Nové nálezy od čísla 251: položky zo zoznamu majiteľa „Svaply — otvorené nálezy a rozpracovaná práca“ (Nástenka; 251 až 269) a nálezy,
ktoré pribudli po ňom (270 až 304: kolega pri K6 až K12, manuálne testy majiteľa zo 7. a 8. 11. 2026 a analýza Codexu; hotové
nálezy (270, 271, 273, 274, 276, 277, 279, 281, 282, 286, 291, 292, 293, 296, 297 a 301) sú v `hotove_dalsie.py` a 275 je zatvorený rozhodnutím R25 v
`zatvorene_dalsie.py`).

PDF poslal majiteľ 6. 11. 2026; zostavené je z konverzácie k 29. 9. 2026, preto sa každá položka porovnala s týmto zoznamom a s
kódom na `main` `ea9fb101` (celé mapovanie je v prílohe D). Sem prišli len položky, ktoré v zozname ešte neboli a nie sú zastarané.
Samostatný súbor kvôli limitu 500 riadkov; `polozky_nove.py` ich pripája do `NEW_ITEMS`. Pravidlá sú rovnaké ako inde: otvorený nález sa
po oprave odstráni odtiaľto a zapíše do `hotove_k40.DONE_SINCE_K40`; čísla sa nikdy nepoužívajú znova.
Nález 352 (zostatok po oprave 345, z kontroly CodeRabbitu k PR #293) je tu, lebo `polozky_nove_k14.py` je plný (499 riadkov).
"""

from konstanty import A, EL, EM, ES, H, N, P, S_, V  # noqa: F401

ZDROJ = 'zoznam majiteľa (príloha D; PDF z 6. 11. 2026, stav k 29. 9. 2026)'

NEW_ITEMS_NASTENKA = [
    dict(n=251, bucket=A, imp=S_, eff=ES, pkg='iPhone overenia',
         kratko='úplná prázdna obrazovka pri opakovanom vstupe na vlastný profil (piaty pokus, mobil), príčina neobjasnená',
         what='V pôvodnom hlásení o nenačítaní appky pri opakovanom vstupe na profil ostal jeden krok nevysvetlený s istotou: opakovaný vstup '
              'na vlastný profil, piaty pokus, skončil úplne prázdnou obrazovkou. Mohol zmiznúť ako vedľajší efekt iných opráv: nový '
              '`<main>` pri zmene modulu (commit `3356bc1b` z 29. 9. 2026) a podľa zoznamu majiteľa aj štyri opravy načítania profilu '
              '(nesprávny modul pri opakovanom kliku, večný spinner, preteky požiadaviek, chybová hláška); agent v kóde overil tlačidlo '
              '„Skúsiť znova“ (`retryViewedUserLoad`) a `AbortController` v `hooks/useDashboardUserProfile.tsx`. Cielene sa to však '
              'neoverilo.',
         note='Návrh: overiť na iPhone päť opakovaných vstupov na vlastný profil z Nástenky (Safari aj nainštalovaná PWA); ak sa prázdna '
              'obrazovka nezopakuje, zatvoriť rozhodnutím. Ak sa zopakuje, povýšiť na PRED NASADENÍM a zachytiť adresu, čas a prípadnú '
              'chybu z konzoly (bez osobných údajov). Zdroj má stav k 29. 9. 2026, odvtedy sa kód zmenil.',
         dec=None, src=ZDROJ),
    dict(n=252, bucket=P, imp=S_, eff=EM, pkg='Produkčná odolnosť aplikácie',
         kratko='nekonečné opakovanie uloženia stavu mobilného onboardingu pri trvalom zlyhaní uloženia: POTVRDENÉ sondou 21. 12. 2026, '
                'oprava navrhnutá v K93 (výnimka pre 661-riadkový súbor)',
         what='Samostatný nález v inej časti aplikácie, zmapovaný v pôvodnej práci a nezačatý: riziko zamrznutia mobilného onboardingu '
              'nových používateľov (nekonečná slučka). Majiteľa sa netýka priamo (jeho účet má onboarding preskočený), no ide o prvý dojem '
              'každého nového používateľa. Podrobnosti mapovania (súbor, riadok, spúšťač) v zozname nie sú. Agent slučku v tomto kole '
              'nehľadal ani nepotvrdil: vyhľadávanie v správach commitov našlo onboarding len pri refaktoroch `DashboardContent`. Mobilný '
              'onboarding je v `dashboard/onboarding/MobileOnboardingContext.tsx` (661 riadkov) a `MobileOnboardingOverlay.tsx` (763 '
              'riadkov), oba nad limitom 500 riadkov. AKTUALIZÁCIA 21. 12. 2026 (mapovanie K93): slučka sa potvrdila, ale len pri trvalom '
              'zlyhaní ukladania stavu, nie pri bežnom prihlásení nového používateľa; podrobnosti sú v poznámke.',
         note='POTVRDENÉ 21. 12. 2026 (mapovanie K93, agent: čítanie kódu a jednorazová sonda v Jeste, ktorú agent po behu zmazal; v '
              'skutočnom prehliadači ani na zariadení som to neoveril). PRÍČINA: efekt v `MobileOnboardingContext.tsx` (r. 266 až 273, '
              'komentár r. 264 až 265) '
              'zosúlaďuje uložený krok s aktuálnym modulom (`reconcileOnboardingState`: na profile sa `home` a `profile_icon` zmení na '
              '`edit_form` v režime úprav a na `profile_edit` mimo neho) a pri rozdiele zavolá `setState`, ktorý stav hneď zmení a pošle '
              '`PATCH` na server. Keď `PATCH` zlyhá, `persistState` (r. 234 až 244) vráti stav na predošlý a zapíše chybu; efekt sa '
              'spustí znova s rovnakými vstupmi, výsledok sa opäť líši a celé sa opakuje bez ohraničenia a bez odstupu (rýchlosť určuje '
              'len čas, za ktorý požiadavka zlyhá). Ostatné efekty v súbore sú chránené referenciami (`hasAutoStartedRef`, '
              '`previousModuleRef`, `previousEditModeRef`) a neopakujú sa; `DesktopOnboardingContext.tsx` taký efekt nemá. SPÚŠŤAČ: '
              'akékoľvek trvalé zlyhanie uloženia, kým je používateľ na profile v kroku `home`, `profile_icon` alebo `edit_form`: '
              'výpadok siete, chyba servera, `429` (limit počtu požiadaviek, takže sa slučka sama zhoršuje) alebo `400` „Completed '
              'onboarding cannot be reopened“, keď sa onboarding medzitým dokončil na inom zariadení (`backend/accounts/views/'
              'onboarding.py`, `_update_onboarding_state`); správanie pri `401` závisí od obnovy prihlásenia a nepreskúmalo sa. DÔKAZ: '
              'sonda (Jest, simulované `useIsMobileState`, `useAuth`, `updateMobileOnboardingState` a `logClientError`, modul `profile`, '
              'krok `home`) spravila pri zlyhávajúcom `PATCH` 3 001 požiadaviek a 3 000 zápisov chyby za 842 ms (slučku zastavilo až '
              'počítadlo v simulácii); pri úspešnom `PATCH` presne 1 požiadavku. DOPAD: opakované požiadavky na server a zápisy do '
              'protokolu chýb bez konca; v skutočnom prehliadači každé kolo čaká na odpoveď servera, takže sa rozhranie pravdepodobne '
              'nezasekne (neoverené), a bez trvalého zlyhania ukladania sa slučka nespustí. NÁVRH OPRAVY (najmenšia, R122): efekt vyniesť '
              'do nového súboru `onboarding/useMobileOnboardingReconcile.ts`, ktorý si pamätá posledný pokus (kľúč zložený z kroku pred '
              'a po zosúladení, modulu a režimu úprav): rovnaký pokus sa bez zmeny vstupov nezopakuje a pamäť sa zahodí, keď zosúladenie '
              'už nič nemení (po návrate na profil sa skúsi znova). V `MobileOnboardingContext.tsx` (661 riadkov, nad limitom) sa efekt '
              'nahradí jedným volaním, takže počet riadkov klesne; vyžaduje jednorazovú výnimku od majiteľa bez zvýšenia počtu riadkov. '
              'TESTY: nový súbor so slovenskými popismi (zlyhanie uloženia = najviac jeden pokus, úspech = jedna požiadavka, nový pokus '
              'po zmene modulu alebo režimu úprav) a zámerný zásah (odstránenie ochrany) musí test zachytiť. PÔVODNÝ STAV (6. 11. 2026): '
              'majiteľ pôvodné mapovanie nemá, v zozname nie sú podrobnosti.',
         dec=None, src=ZDROJ),
    dict(n=253, bucket=A, imp=N, eff=EM, pkg='Výkon a plynulosť',
         kratko='pomalé otvorenie a návrat z cudzieho portfólia na desktope (príčina nezmapovaná)',
         what='Na desktope je citeľne pomalšie otvorenie aj návrat z cudzieho portfólia. Príčina nie je zmapovaná, iba zaznamenaná.',
         note='Neoverené. Prvý krok je zmerať (záložka Network v prehliadači: ktorá požiadavka trvá a či sa niečo načítava dvakrát), nie '
              'hádať. Detail portfólia je `profile/PortfolioDetailModule.tsx`. Zdroj má stav k 29. 9. 2026, preto najprv overiť, že to '
              'ešte platí.',
         dec=None, src=ZDROJ),
    dict(n=254, bucket=A, imp=N, eff=EM, pkg='Nástenka a zdieľanie',
         kratko='po zdieľaní príspevku appka občas nepristane na Nástenke (pozorované asi 2×, nereprodukovateľné)',
         what='Po zdieľaní príspevku appka občas (pozorované približne dvakrát) vôbec nepristane na Nástenke. Nedá sa vyvolať na požiadanie; '
              'čaká sa na presnejší popis pri ďalšom výskyte. Pristátie rieši `feed/useFeedShareLanding.ts` (77 riadkov): Nástenka sa pri '
              'zobrazení zaregistruje ako cieľ, prevezme prípadné čakajúce zdieľanie (keď sa naň navigovalo z profilu) a počúva na živý '
              'signál; doscrollovanie beží, až keď karta príspevku existuje v DOM, a len raz pre dané ID (`scrolledRef`).',
         note='Neoverené, bez dôkazu o príčine. E2E špecy `sharing-from-profile.spec.ts` a `sharing-from-feed.spec.ts` pokrývajú bežné cesty '
              '(podľa zoznamu majiteľa prechádzajú proti produkcii). Návrh: pri ďalšom výskyte zapísať, odkiaľ sa zdieľalo (profil, karta, '
              'detail), na akom zariadení a či sa zmenila adresa; dovtedy nič nemeniť.',
         dec=None, src=ZDROJ),
    dict(n=255, bucket=A, imp=N, eff=ES, pkg='Navigácia – drobnosti',
         kratko='nová položka portfólia po vytvorení nemá zaznamenaný pôvod pre Späť (`ProfilePortfolioSection.tsx:112`)',
         what='Po vytvorení položky portfólia sa v `profile/ProfilePortfolioSection.tsx` (426 riadkov, riadok 112) volá '
              '`router.push(buildPortfolioDetailPath(...))` bez zaznamenania navigačného pôvodu, kým existujúce položky sa otvárajú cez '
              '`openPortfolioDetail(...)` (riadok 93): ten si cestu zapamätá a detail ju po zobrazení označí pôvodom '
              '(`adoptPortfolioDetailOrigin`, značka `__svaplyPortfolioDetailOrigin` v `history.state` v `profile/portfolioRouting.ts`), '
              'takže Späť je skutočný krok histórie. Späť z detailu novej položky sa preto správa ako pri vstupe bez pôvodu (odkaz, F5), '
              'nie ako pri ostatných. Podľa zoznamu majiteľa vedome odložené, nie zabudnuté.',
         note='Overil agent (6. 11. 2026). Návrh: pri vytvorení použiť `openPortfolioDetail` alebo overiť, prečo sa pri vytvorení nepoužíva '
              '(napr. kvôli zatvoreniu formulára), a doplniť test Späť po vytvorení.',
         dec=None, src=ZDROJ),
    dict(n=257, bucket=A, imp=N, eff=EL, pkg='Nástroje a testy',
         kratko='E2E: rozšíriť pokrytie zdieľania a ďalších tokov Nástenky (priebežný cieľ, rieši Codex); scenár komentárov (PR #281) '
                'prešiel živým behom 3 z 3 (18. 11. 2026, odovzdanie v PR #287), opravy po ňom sú v PR #284; šesť variantov regresií '
                'po K29 čaká na dáta a nové okno',
         what='E2E infraštruktúra je hotová a dva testy zdieľania (zdieľanie vlastnej ponuky z profilu a zdieľanie priamo z karty na Nástenke; '
              '`e2e/sharing-from-profile.spec.ts` a `e2e/sharing-from-feed.spec.ts`) existujú. Zvyšok pokrytia je priebežný cieľ bez pevného '
              'konca, nie uzavretá úloha. Chýba viac scenárov zdieľania (z otvoreného detailu, z mobilných vrstiev, cudzie príspevky, Späť po '
              'zdieľaní z detailu) a širšie pokrytie ďalších tokov (história portfólia, nový vstup na profil, Nastavenia, zvýraznenie, '
              'záložky). Komentáre: pridanie a zmazanie vlastného komentára pokrýva od PR #281 samostatný scenár `feed-comments.ui.ts` '
              '(živý beh 18. 11. 2026 3 z 3); chýba odpoveď a úprava vlastného komentára: `e2e/feed-post-detail.spec.ts` pokrýva '
              'len otvorenie a zatvorenie vrstvy komentárov. Úprava vlastného komentára (tlačidlo „Upraviť“ vo `FeedPostComments.tsx`) '
              'má testy na backende (`accounts/test/test_feed_edit_api.py`) aj na frontende (`FeedPostComments.edit.test.tsx`, 12 '
              'testov, ktoré kontrolujú aj argumenty volania `updateFeedPostComment`; pôvodné tvrdenie, že ho testy iba nahrádzajú '
              'prázdnou funkciou, opravil agent 16. 11. 2026 podľa K26); chýba len E2E. Podobné medzery už vedú 110, 113, 157 a 233.',
         note='E2E súbory vlastní Codex (`AGENTS.md`); agent len eviduje. Pravidlá ostávajú: testy bežia proti Railway, WebKit (desktop aj '
              'mobil) je povinný a test, ktorý niečo vytvára, musí použiť existujúci testovací obsah alebo po sebe upratať. Výber '
              'scenárov a poradie určí majiteľ s Codexom. Majiteľ 17. 11. 2026 (podľa odporúčania agenta): po živom behu 337 '
              'pripraví Codex ako prvý E2E scenár komentárov (pridať a zmazať vlastný komentár v okne detailu na desktope a v '
              'mobilnom detaile, upratať po sebe) ako sieť pre delenie `FeedPostComments.tsx` (333). SCENÁR KOMENTÁROV (Codex, PR #281, zlúčené '
              '17. 11. 2026 o 11:53 UTC, merge `eac245bf`; commit `7225cc82`; 14 nových súborov E2E a `docs/playwright-odovzdanie.md`): '
              'samostatný scenár `feed-comments.ui.ts` s vlastnou konfiguráciou (WebKit desktop, WebKit mobil a Chromium desktop, '
              'workers 1, retries 0, maxFailures 1; mimo bežného celého behu a dymu) vytvorí vlastný textový príspevok s jedinečnou '
              'značkou, v jeho detaile cez rozhranie pridá jeden vlastný komentár, overí ho cez GET, zmaže ho cez potvrdzovací dialóg '
              'a podklad upratá (pri neistom zápise sa príspevok nemaže naslepo a upratanie hlasno zlyhá); transport a kontextový '
              'strážca povolia len jeden POST podkladu, jeden POST komentára, jeden DELETE komentára a jeden upratovací DELETE podkladu. '
              'STAV PO ZLÚČENÍ PR #281 (17. 11. 2026, historický; aktuálny stav je nižšie): lokálne (bez Railway a účtov, nie živý beh) 20 z 20 '
              'kontrol logiky, 11 z 11 prehliadačových kontrol dvakrát, 24 z 24 '
              'zámerných chýb odhalených, TypeScript a ESLint bez chýb. Živý beh vtedy ešte nebol (čakal na potvrdené okno majiteľa a súhlas s '
              'dočasným obsahom; prebehol 18. 11. 2026, pozri nižšie). PO ZLÚČENÍ PR #281 OSTALI TRI NEUZAVRETÉ PRIPOMIENKY (agent ich '
              '17. 11. 2026 overil v kóde a všetky platili; opravil ich Codex v PR #284, pozri nižšie): (1) Codex review, P2, '
              '`frontend/e2e/support/feed-comments-ui.ts`: scenár čaká na `feed-list` ešte pred prípravou podkladu, no `FeedList.tsx` '
              'pri prázdnom zozname vykreslí len `feed-empty-state` (riadok 276), takže by na účte bez viditeľných príspevkov zlyhal '
              'pred vytvorením vlastného podkladu; treba počkať na zoznam alebo prázdny stav; (2) CodeRabbit, Minor, '
              '`docs/playwright-odovzdanie.md` (riadky 77 až 79): opis kontextového strážcu nespomína povolené POST na '
              '`/api/token/refresh/` a `/api/auth/token/refresh/` (`feed-comments-writes.ts`, riadok 82, ich prepúšťa a nezapočítava); '
              '(3) CodeRabbit, Minor, `diagnostics-tests/feed-comments-browser.check.ts` (riadky 80 až 85): kontrola zámerných chýb '
              'nedokazuje, že chyba bola dosiahnutá (pri `ui-delete-status` by prešla aj vtedy, keby test skončil pred vytvorením '
              'komentára); treba overiť počty vytvorených a zmazaných komentárov a fázu zlyhania. STAV PO PR #284 A #287 (18. 11. 2026). OPRAVY PO PR #281 HOTOVÉ (Codex, '
              'PR #284, vetva `e2e/komentare-257-opravy`, tri commity `90ee57b8`, `1e9110ae` a `e58274c4`, 7 súborov, zlúčené '
              '18. 11. 2026 o 12:29 UTC, merge `83b26a23`; agent overil v kóde, CI (`checks`, `backend-postgres`) zelené): (1) '
              'čakanie na `feed-list` alebo `feed-empty-state` a kontrola prázdnej Nástenky; (2) výnimky obnovy tokenu sú v '
              'odovzdaní; (3) chybové režimy vyžadujú presné počty operácií a fázu zlyhania, nový test `ui-delete-before-create` a '
              'presný stav DELETE 500 (503 aj chýbajúca odpoveď sa odmietnu). Podľa textu PR lokálne 30 z 30 čistých kontrol, '
              'prehliadačová sada 13 z 13 dvakrát, TypeScript a ESLint bez chýb. Dve nové pripomienky CodeRabbitu k PR #284 sú v '
              'kóde opravené neskoršími commitmi; vlákna ostávajú neuzavreté (zatvára majiteľ). ŽIVÝ BEH A ODOVZDANIE (Codex, '
              'PR #287, vetva `e2e/komentare-257-overenie`, commit `7fdd5718`, jediný súbor `docs/playwright-odovzdanie.md`, '
              'zlúčené 18. 11. 2026 o 14:35 UTC, merge `60c28963`; agent overil čísla v odovzdaní na `main`): beh 18. 11. 2026 na '
              '`main` `83b26a23` (obsahuje K29 aj K30) vo všetkých troch projektoch (WebKit desktop, WebKit mobil a Chromium '
              'desktop), oba živé behy bez pádu, okno uvoľnené o 13:45 Europe/Bratislava; spolu 10 prešlo, 0 zlyhalo a 20 '
              'preskočených: scenár komentárov `feed-comments.ui.ts` 3 / 0 / 0, `feed-post-detail.spec.ts` 4 / 0 / 5 a '
              '`notification-click.spec.ts` 3 / 0 / 15. Komentáre 257: v každom projekte vznikol len vlastný textový podklad a '
              'jeden vlastný komentár, UI pridanie aj zmazanie sa overili aj cez GET, podklad sa zmazal a upratanie je overené (3 '
              'dočasné príspevky a 3 komentáre zmazané, žiadny neistý ani odmietnutý zápis). Regresie po K29: 7 prešlo, 0 zlyhalo '
              'a 20 preskočených; 14 preskočených je pôvodné rozdelenie scenárov medzi projektmi a 6 je dátová medzera (v prvej '
              'dávke 15 upozornení chýbali prečítané upozornenia na lajk a odpoveď, dva scenáre v každom projekte), ktorá nie je '
              'PASS ani chyba aplikácie; kvôli behu sa žiadne upozornenie nevytváralo ani neoznačovalo za prečítané. Nálezy 345 a '
              '346 ostávajú otvorené: scenáre neotvárajú profil autora komentára a nekontrolujú celý komentár vo viewporte; beh '
              'nebol cielený test K30 (339). Ďalšie overenie šiestich variantov potrebuje dohodnutú prípravu dát a nové potvrdené '
              'okno majiteľa. Odovzdanie zaznamenáva aj trvalý pokyn majiteľa z 18. 11. 2026: Codex po dokončení práce a '
              'úspešných kontrolách sám commitne a pushne na pracovnú vetvu (PR, zlúčenie a nasadenie ostávajú majiteľovi). Beh z PR #287 platí pre `main` '
              '`83b26a23` (po K29 a K30, pred K37); po K37 (hľadanie cieľa) a ďalších dávkach delenia treba cielený beh zopakovať v '
              'novom okne. S Codexom ešte prebieha dlhšia práca (majiteľ 18. 11. 2026); nová práca pre neho zatiaľ nie je.',
         dec=None, src=ZDROJ),
    dict(n=258, bucket=A, imp=N, eff=EM, pkg='Nástenka a zdieľanie',
         kratko='pôvodný autor zdieľaného príspevku (avatar a meno) nie je klikateľný na profil',
         what='Zvyšok 22-testového QA zdieľania, priorita 6: pôvodný autor repostu alebo zdieľaného príspevku (avatar a meno) má byť '
              'klikateľný všade (feed, detail, desktop, mobil); dnes nikde nie je. Agent v kóde našiel len preklik na samotný zdieľaný zdroj '
              '(`feed/feedSharedContentNavigation.ts`: ponuka na profil vlastníka, portfólio a príspevok na ich stránku); na mobile vedie '
              'náhľad zdieľaného príspevku do detailu zdieľajúceho príspevku, na desktope je nekliknuteľný (`FeedPostCard.tsx`). '
              'Samostatný preklik na profil pôvodného autora v náhľade sa nenašiel.',
         note='Návrh: v náhľade zdieľaného príspevku spraviť avatar a meno autora samostatným ovládacím prvkom cez spoločné '
              '`openUserProfile()`, s ohľadom na prípad, keď je zdieľajúci aj pôvodný autor (`isSelfShare` v `FeedPostCard.tsx`). '
              '`FeedPostCard.tsx` má 1 033 riadkov a `FeedPostMobileDetail.tsx` 594 (nad limitom), takže nová logika ide do nového súboru '
              'a zásah do týchto súborov si vyžaduje výnimku od majiteľa alebo ich rozdelenie (TECH-01…11).',
         dec=None, src=ZDROJ),
    dict(n=259, bucket=P, imp=S_, eff=ES, pkg='Vzhľad Nástenky',
         kratko='portfólio bez fotky má vyzerať rovnako ako ponuka alebo dopyt bez fotky (spoločný záložný vzhľad)',
         what='Zvyšok QA zdieľania, priorita 8: portfólio bez fotky má vyzerať presne ako ponuka alebo dopyt bez fotky, teda zjednotiť '
              'záložný obrázok; ruší to staršie rozhodnutie dať portfóliu vlastný vzhľad „bez fotky“. V kóde je v náhľadoch označenie '
              '„Bez fotografie“ (`skills.noPhoto`) v `feed/SharedContentPreviewCard.tsx` (327 riadkov); či sa vzhľad ponuky a portfólia '
              'líši, agent vizuálne neoveroval.',
         note='Majiteľ 6. 11. 2026: všetky vzhľadové veci sú pred nasadením. Neoverené (vizuálna vec). Návrh: spoločný komponent '
              'záložného obrázka pre ponuku, dopyt a portfólio; pred prácou ukázať majiteľovi dnešný aj cieľový vzhľad.',
         dec=None, src=ZDROJ),
    dict(n=260, bucket=A, imp=S_, eff=ES, pkg='Nástenka a zdieľanie',
         kratko='nedostupný pôvodný príspevok v reposte ukazuje popri neutrálnej správe aj starý text',
         what='Zvyšok QA zdieľania, priorita 9: nedostupný pôvodný príspevok vnútri obyčajného repostu má zobrazovať len neutrálnu správu '
              '„Tento príspevok už nie je dostupný“. Overil agent: `feed/SharedContentPreviewCard.tsx` pri `unavailable` pridá neutrálny '
              'riadok (kľúč `feed.sharedPostUnavailable`), no názov, popis a ďalšie údaje náhľadu ostávajú vykreslené (len stlmené, '
              '`opacity-60 saturate-50`; komentár v kóde hovorí, že stlmenie je jediný rozdiel nedostupného zdroja), takže starý text sa '
              'stále zobrazuje. Backend pre nedostupný zdroj (zmazaný, skrytý alebo súkromný vlastník) zámerne posiela len snapshot: '
              '`get_shared_content` v `accounts/feed_serializers.py`.',
         note='Súkromie: starý text zmazaného alebo skrytého príspevku zostáva čitateľný každému, kto vidí repost. Návrh: pri `unavailable` '
              'vykresliť len neutrálnu správu a rozhodnúť, či sa snapshot (text) z odpovede backendu vôbec má posielať; test na oboch '
              'stranách. Frontend súbor má 327 riadkov, takže sa smie meniť. DOPLNOK 21. 12. 2026 (mapovanie K93, len čítanie kódu): '
              '`SharedContentPreviewCard.tsx` má teraz 476 riadkov (údaj 327 je zastaraný), stále pod limitom 500, takže sa smie meniť. '
              'Stav sa nezmenil: pri `unavailable` (r. 180) sa vykreslí neutrálny text (r. 206 až 210, r. 334 až 336), no telo s '
              'názvom, popisom a cenou ostáva (r. 384: `unavailable || title || meta || priceBadge ? body : null`) a je len stlmené '
              '(`mutedClass`, r. 366). Backend naďalej posiela snapshot zámerne (`get_shared_content`, `accounts/feed_serializers.py` '
              'r. 294). MOŽNOSTI (opýtať sa majiteľa pri oprave, R93; mení sa viditeľný obsah, takže aj podľa R49): A) len frontend: pri '
              '`unavailable` ukázať iba neutrálnu správu, snapshot ostáva v odpovedi API (malá oprava, test so skutočným jazykom); B) aj '
              'backend: snapshot pre nedostupný zdroj neposielať (zmena súkromia a tvaru odpovede; najprv overiť, kde sa snapshot ešte '
              'používa; vhodné posúdenie podľa R136); C) nechať stlmené zobrazenie ako zámer. Odporúčanie: A.',
         dec=None, src=ZDROJ),
    dict(n=261, bucket=P, imp=S_, eff=EL, pkg='Vzhľad Nástenky',
         kratko='Nástenka: tri nezačaté skupiny úprav z pôvodného backlogu zdieľania (mobilné doladenia, komentáre, '
                'tagy); vzhľad komentárov (R52) a pole na komentár a odpoveď na mobile (R75) sú schválené, redizajn komentárov (K44) píše agent (R76) v dvoch kolách (R79): plochý vzhľad je hotový (PR #329), '
                'pole na mobile je zlúčené (PR #330) a kolo 3c (PR #333) opravilo tri chyby v paneli nad fotkou (375 až 377); redizajn komentárov (K44) je hotový okrem automatického posunu na prvú odpoveď po rozbalení (pôvodné prianie skupiny 7); skupina 8 (tagy) je hotová vo vetve K68 (nálezy 359 a 372, R94) a ostáva skupina 6',
         what='Z pôvodného backlogu zdieľania o ôsmich skupinách ostávajú tri nezačaté. Skupina 6, mobilné '
              'doladenia: komentárová textarea vyššia a väčšia (neprilepená na spodok); „Viac“ vo fotoprehliadači '
              'inline len keď je text orezaný (rieši K58, R71); veľmi dlhé popisky zmenšiť fontom namiesto orezania a zrušiť „Menej“ '
              '(PREKONANÉ rozhodnutiami R71 a R73: „Menej“ je vždy a písmo je vždy rovnaké; rieši K58); '
              '(drag handle vo fotoprehliadači: prianie zjednodušiť ho na šípku je PREKONANÉ rozhodnutím R55, '
              'majiteľ 17. 11. 2026 zvolil tenkú úchytku 40×6 px a ide ako nález 343); väčší odstup spodného riadku '
              'akcií od okraja; menu „…“ presunúť do riadku akcií; „Zobraziť odpovede (N)“ bližšie k riadku akcií; s '
              'nízkou prioritou predpripraviť ďalšiu fotku v karuseli. Skupina 7, redizajn komentárov (mobil aj '
              'desktop, detail aj karta): plochý layout v štýle Facebooku bez bublín na pozadí; odpovede vnorené a '
              'vizuálne prepojené bez vlastnej bubliny; jemný oddeľovač medzi komentármi najvyššej úrovne; '
              'rozbalenie „Zobraziť odpovede“ má automaticky doscrollovať na prvú odpoveď s kúskom kontextu rodiča. '
              'Skupina 8, redizajn tagov (všade, kde sa zobrazujú): zrušiť farebné čipy a nahradiť ich obyčajným '
              'textom `@Meno`, ktorý rešpektuje svetlý a tmavý režim; tagy na vlastný riadok pod textom, ktoré sa '
              'balia a rozbaľujú spolu s „Viac“.',
         note='Majiteľ 6. 11. 2026: všetky vzhľadové veci sú pred nasadením. Dizajnové priania, nie chyby; stav v '
              'kóde sa neoveroval okrem komentárov: komentár aj odpoveď majú dnes sivú bublinu (`rounded-2xl '
              'bg-gray-100`, v tmavom režime `bg-gray-800/60`) v `FeedPostComments.tsx`, takže redizajn skupiny 7 je '
              'stále otvorený. Dotýka sa súborov nad 500 riadkov (`FeedPostComments.tsx` 1 487, `FeedPostCard.tsx` 1 '
              '033, `FeedPostMobileDetail.tsx` 594), takže pred štartom práce najprv rozdeliť súbory: R23 je '
              'rozhodnuté 13. 11. 2026 (nález 333, bez výnimky z pravidla 500 riadkov). Majiteľ plánoval upraviť '
              'vizuálnu stránku Nástenky aj sám (príloha D); po jeho úpravách nasleduje technická a bezpečnostná '
              'kontrola jeho zmien a jeden súhrnný audit celej Nástenky (obe strany spolu), tiež pred nasadením. '
              'Poradie dohodnúť, aby sa nerobilo dvakrát. Majiteľ 13. 11. 2026: vzhľad Nástenky zatiaľ sám '
              'neupravuje, takže po rozdelení súborov (333) môže redizajn ísť hneď. VZHĽAD KOMENTÁROV SCHVÁLENÝ '
              'MAJITEĽOM (R52, 17. 11. 2026; mobil aj počítač; obrázky `navrhy/mobil-komentare.png` a '
              '`navrhy/pc-komentare.png`): plochý vzhľad bez sivých bublín, bublinka s lajkom aj pri odpovedi, '
              '„Zobraziť / Skryť odpovede“ bližšie pod riadkom akcií, odpovede so zvislou čiarou bez bubliny a jemný '
              'oddeľovač; kôš, „Upraviť“ a pole na komentár zatiaľ ostávajú ako dnes. Implementácia v jednej dávke '
              'až po delení `FeedPostComments.tsx` (R47, nález 333). Úchytka panela nad fotkou je samostatný nález '
              '343 a okno detailu na počítači nález 344. ROZHODNUTIE MAJITEĽA (R59, 19. 11. 2026): redizajn '
              'komentárov (skupina 7) začne až po piatich najbližších krokoch (K40, K41, K42, K43 a K31); nič sa '
              'nesilí. STAV 20. 11. 2026: K40 až K43 a K45 sú hotové a delenie `FeedPostComments.tsx` je hotové; K31 '
              'je zlúčená (PR #304, 21. 11. 2026); majiteľ 20. 11. 2026: pred redizajnom ešte jeden krok kolegu (K31) a 21. 11. 2026 schválil R65 (a): poriadne delenie `FeedPostCard.tsx` (K46; mapuje kolega aj agent), potom rekapitulácia a '
              'vizuál s odporúčaním; po 100 % dohode napíše agent presné karty a kód píše kolega (R67 z 23. 11. 2026, zmena R64; pre redizajn komentárov (K44) ju zmenilo R76). STAV 23. 11. 2026: delenie aj opravy 355 a 356 '
              '(K56) sú hotové, začína sa dohadovanie vzhľadu. STAV 24. 11. 2026: vzhľad komentárov (R52) ostáva a pole na komentár a odpoveď '
              'na mobile je schválené (R75; obrázky `navrhy/mobil-pole-komentar-odpoved-detail-schvalene.png` a `navrhy/mobil-pole-komentar-'
              'odpoved-foto-schvalene.png`): len mobil; jedno pole dole (v detaile aj v paneli nad fotkou) slúži na komentár aj na odpoveď, '
              'po ťuknutí na „Odpovedať“ sa prepne na „Napíš odpoveď...“ s riadkom „Odpovedáš: Meno“ a krížikom vpravo vedľa poľa, pole '
              'pri komentári sa na mobile ruší, koncept komentára sa zachová, po odoslaní odpovede sa zoznam posunie na novú odpoveď, pri '
              'prepnutí na iný komentár text odpovede ostane a pole stojí vždy dole, pri klávesnici tesne nad ňou (otázka R59 o poli pri '
              'odpovedi je tým zodpovedaná). Staršie prianie skupiny 6 (komentárová textarea vyššia a väčšia, neprilepená na spodok) R75 '
              'nerieši (pole ostáva jednoriadkové ako dnes); ostáva v skupine 6. Kód redizajnu komentárov (K44: plochý vzhľad, pole na '
              'mobile a nálezy 369 a 370) píše podľa R76 sám agent. R79 (25. 11. 2026): redizajn komentárov ide v dvoch kolách. STAV 25. 11. 2026: kolo 3a je HOTOVÉ (PR #329, zlúčené 25. 11. 2026; ručný test majiteľa prešiel na 100 %): plochý vzhľad komentárov podľa R52 na počítači, na mobile aj v paneli nad fotkou (`FeedCommentItem.tsx`, `FeedCommentLikeButton.tsx`, `FeedPostComments.tsx` a obe kostry načítania), spolu s nálezmi 343 a 369. Kolo 3b je zlúčené (vetva 206, PR #330, 25. 11. 2026 o 14:28 UTC): jedno pole na komentár aj odpoveď na mobile podľa R75 (mobilný detail a panel nad fotkou) a oprava nálezu 370 (pripnutie vrstvy na viditeľnú plochu pri klávesnici a poistka proti gumovému efektu). Ručný test majiteľa na iPhone (25. 11. 2026) neprešiel na 100 %: v detaile príspevku je všetko v poriadku, v paneli komentárov nad fotkou boli tri chyby (nálezy 375, 376 a 377). KOLO 3c je HOTOVÉ (vetva 208, píše agent; PR #333, zlúčené 25. 11. 2026 o 18:56 UTC, merge `029e65c1`): ručný test majiteľa na iPhone po nasadení prešiel bez nových nálezov, takže redizajn komentárov (K44) je hotový okrem automatického posunu na prvú odpoveď. Nerobilo sa a ostáva otvorené: automatický posun na prvú odpoveď po rozbalení (pôvodné prianie skupiny 7; nie je v R52). Skupiny 6 a 8 sa nemenili. Majiteľ v komentároch objavil aj vzhľadové chyby, ktoré zámerne '
              'nenahlásil, lebo ich redizajn zmení; agent ich nezapisuje a po redizajne navrhuje, aby majiteľ overil, ktoré ostali, a tie '
              'nahlásil. STAV 30. 11. 2026 (K68): skupina 8 (redizajn tagov) je HOTOVÁ vo vetve K68 (nálezy 359 a 372, 368 vyplynul z '
              'presunu označených; čaká na zlúčenie a ručný test): obyčajný text `@Meno` bez bubliny na vlastnom riadku pod textom a nad '
              'fotkou (karta, okno, mobilný detail aj prehliadač fotky), vzhľad schválil majiteľ v R94 s jednou zmenou oproti pôvodnému '
              'textu skupiny: tagy sa neskrývajú spolu s textom pod „Viac“, ale ukáže sa najviac tri mená a od štvrtého vlastné „Viac“ '
              '(po ňom všetci). Ostáva skupina 6 (mobilné doladenia) a automatický posun na prvú odpoveď zo skupiny 7.',
         dec='ROZHODNUTIE R23', src='zoznam majiteľa (príloha D; PDF z 6. 11. 2026, stav k 29. 9. 2026)'),
    dict(n=262, bucket=P, imp=N, eff=EL, pkg='Funkcie – väčšie balíky',
         kratko='zoznam „kto lajkol“ rozšíriť na ponuky, portfólio a profil pred štartom; viditeľnosť ako na Nástenke (R20, variant A); backend hotový (K27), vzhľad schválený (R51 a R56), frontend po etapách (K34, zmapované v K63)',
         what='Zoznam lajkujúcich dnes existuje len pre Nástenku: príspevky a komentáre (`feed/FeedLikersDialog.tsx`; backend '
               '`feed_post_likers_view` a `feed_post_comment_likers_view` v `accounts/views/feed_likes.py`, verejné aj pre '
               'neprihláseného). ROZHODNUTÉ 13. 11. 2026 (R20, variant A): urobiť pred nasadením a rozšíriť na ponuky, portfólio a '
               'profil s rovnakými pravidlami viditeľnosti ako na Nástenke: zoznam vidí každý, kto vidí daný obsah (aj neprihlásený); '
               'súkromné účty (`is_public = false`) a neaktívne účty sa v ňom nezobrazia, blokovaní sa filtrujú v oboch smeroch pred '
               'stránkovaním a prihlásený vždy vidí seba (`_likers_response`, testy `test_feed_likers_api.py`); stránkovanie kurzorom '
               'po 20 (najviac 50). Agent odporúčal variant C (lajky profilu nech vidí len vlastník); majiteľ zvolil A.',
         note='MAPOVANIE AGENTA (16. 11. 2026, z čítania kódu na `main` `910700ea`; nie dôkaz, kolega ho overí v kroku 0 karty '
              '`karty/K27.md`). BACKEND: lajky majú tri modely rovnakého tvaru (cieľ, `user`, `created_at`, poradie od najnovšieho, '
              'index na cieľ a čas): `OfferedSkillLike` (`accounts/models/reviews.py`), `ProfileLike` '
              '(`accounts/models/profile_likes.py`) a `PortfolioItemLike` (`portfolio/models.py`; model portfólia existuje), takže '
              '`_likers_response` (`accounts/views/feed_likes.py`) pôjde použiť bezo zmeny a migrácia netreba. Koncový bod na čítanie '
              'zoznamu neexistuje ani pre jeden z nich; zápis lajku majú `offer_like_view`, `profile_like_view` a '
              '`portfolio_item_like_view`. Kto vidí obsah: ponuky vidí aj neprihlásený (`search_view` je `AllowAny` a vracia počet '
              'lajkov), profil a portfólio len prihlásený (`IsAuthenticated`), preto zoznam ponuky bude `AllowAny` a zoznamy profilu '
              'a portfólia `IsAuthenticated`; viditeľnosť obsahu rieši `offer_hidden_from_user` (aktívneho vlastníka nekontroluje, '
              'doplní sa), `_get_likeable_portfolio_item` a pravidlá `profile_like_view`. Číslo lajkov zahŕňa aj skrytých lajkujúcich '
              '(súkromní, neaktívni, blokovaní), takže zoznam môže byť kratší než číslo, rovnako ako na Nástenke. FRONTEND '
              '(predbežne): `FeedLikersDialog.tsx` (209 riadkov, test 225 riadkov) je viazaný na príspevok a komentár a otvára profil '
              'vlastnou udalosťou (256); `lib/api.ts` (912 riadkov) a `lib/feedApi.ts` (545 riadkov) sú nad 500 riadkov, takže adresy '
              'a funkcie pôjdu do nového súboru; vstupy pri karte ponuky (`OfferCardBack.tsx` a '
              '`ProfileOfferDetailMobileContent.tsx`), profile (`ProfileLikeButton.tsx`; volajúci `ProfileMobileView.tsx` 768 a '
              '`ProfileModule.tsx` 563 riadkov sú nad 500) a portfóliu (`PortfolioLikeButton.tsx`). PLÁN: dve dávky. BACKEND HOTOVÝ '
              '(K27, PR #275, zlúčené 16. 11. 2026 o 19:34 UTC, merge `bf754de0`; commity `7eed510a`, `c26f314e` a `a894dc23`): '
              'koncové body `GET skills/<id>/likes/` (aj neprihlásený), `GET portfolio/<id>/likes/` a `GET '
              'dashboard/users/<id>/profile/likes/` (len prihlásený, inak 401) v nových súboroch `accounts/views/offer_likers.py`, '
              '`portfolio/likers_views.py` a `accounts/views/profile_likers.py`, 69 nových testov, bez migrácie a bez zmeny Nástenky; '
              'kolega potvrdil kroky 0 (a) až (e), pri (b) s upresnením: neprihlásený vidí aj súhrn verejných používateľov vo '
              'vyhľadávaní a náhľad zdieľaného obsahu na Nástenke, no nie profil, portfólio ani počty lajkov. Kandidát kolegu o '
              'neaktívnom vlastníkovi ponuky je nález 339. FRONTEND: VZHĽAD SCHVÁLENÝ MAJITEĽOM (R51 a R56, 17. 11. 2026; mobil aj '
              'počítač; obrázky v `docs/zoznam-nalezov/navrhy/`): malá bublinka (srdiečko, pri profile palec) otvorí existujúci '
              'zoznam, len pri aspoň jednom lajku (ponuka a dopyt vždy, aj pri nule, a pri nule sa nič neotvorí; profil pri nule bez '
              'riadku aj čiar); číslo pri srdiečku ostáva a nie je klikateľné; miesta: príspevok a detail príspevku, okno príspevku '
              'na počítači, fotka na celú obrazovku, portfólio (karta), profil, ponuka a dopyt (zadná strana karty a obrazovka '
              '„Popis“ na mobile; tú istú kartu používa aj vyhľadávanie, Sledovania a Žiadosti) a komentáre a odpovede (s redizajnom '
              '261, R52); pri skrytých lajkujúcich text „Zoznam lajkujúcich nie je dostupný.“ (R56). PLÁN ETÁP (návrh agenta, kolega '
              'najprv mapuje): etapa A zoznam a miesta bez súborov nad 500 riadkov: `FeedLikersDialog.tsx` (209), zadná strana karty '
              'ponuky (`OfferCardBack.tsx` 226 a `ProfileOfferDetailMobileContent.tsx` 217), portfólio (`PortfolioCard.tsx` 178, '
              '`PortfolioFeaturedCard.tsx` 32 a `PortfolioLikeButton.tsx` 71), profil (`ProfileLikeButton.tsx` 137 a '
              '`ProfileDesktopHeader.tsx` 357; volajúci `ProfileMobileView.tsx` má 768 riadkov), fotka na celú obrazovku '
              '(`FeedPhotoViewerChrome.tsx` 308); etapa B príspevok a detail príspevku až po delení `FeedPostCard.tsx` (1 033) a '
              '`FeedPostMobileDetail.tsx` (594); etapa C komentáre s redizajnom 261 po delení `FeedPostComments.tsx` (R47). Adresy a '
              'funkcie nesmú ísť do `lib/api.ts` ani `lib/feedApi.ts` (nad 500 riadkov). Dopad na súkromie: zoznam je verejný aj pri '
              'profile (rozhodnutie majiteľa), preto testy súkromných účtov, blokovania a neaktívnych účtov sú povinné. Odhad: nízky '
              '· L. Doplnok 28. 11. 2026 (K63, PR #344, kolega; agent ho neoveroval): ZMAPOVANÉ (`karty/K63_vysledok.md`, skupina A, '
              'body (a) až (g); čítanie kódu na `main` `38971af9` a schválených obrázkov, nič sa nespúšťalo). STAV: bublinku podľa '
              'R51 má len lajk komentára a odpovede (R52); príspevok (karta, okno), detail príspevku na mobile a fotka na celú '
              'obrazovku majú klikateľné číslo (detail a fotka aj pri nule, vtedy otvoria prázdny zoznam); ponuka a dopyt (zadná '
              'strana karty, obrazovka „Popis“) a vlastný profil majú len zobrazenie s číslom aj pri nule; portfólio len tlačidlo '
              'lajku. Všetky miesta etapy A idú bez zmeny súboru nad 500 riadkov okrem mobilného profilu (`ProfileMobileView.tsx`, '
              '768 r., TECH); `FeedPhotoViewerChrome.tsx` má 302 r. (nie 308). KARTA NEVIDELA: text R56 nemá kľúč prekladu v žiadnom '
              'jazyku; odpoveď zoznamu nenesie počet, takže „všetci skrytí“ sa pozná len z počtu na karte (`expectedCount`); na '
              '`/search` by klik na človeka v zozname nič neurobil (`goToUserProfile` počúva len dashboard; súvis s 256); v E2E musí '
              'text „Páči sa mi to“ ostať v samostatnom `<span>` a názov tlačidla bubliny sa nesmie rovnať štítku (4 špecy). KROKY '
              '(každý samostatný commit a PR): A1 `likers/likersApi.ts` a zovšeobecnený `FeedLikersDialog` (voliteľné `source`, '
              '`expectedCount`, `onOpenProfile`; jeho 10 testov bezo zmeny) a kľúč R56 v 6 jazykoch, bez viditeľnej zmeny (M); A2 '
              'spoločná bublinka a ponuka a dopyt s preklikom na `/search` (M); A3 portfólio (S); A4 profil na počítači (S až M, '
              'mobil až po rozhodnutí); A5 fotka na celú obrazovku (M, treba iPhone); etapy B a C nič neblokuje (komentáre sú hotové '
              'v R52). ČAKÁ NA MAJITEĽA: R86 (iii) preklik na profil mimo dashboardu a (iv) heuristika počtu pre text R56 sú '
              'odpovedané 14. 12. 2026 (R118); R86 (i) mobilný profil (výnimka na asi 26 riadkov, najprv rozdelenie súboru alebo bez '
              'neho) a (ii) bublinka pri cudzom profile čakajú ako R119 pred krokom A4. Doplnok 14. 12. 2026 (K84, agent): KROKY A1 '
              'AŽ A3 HOTOVÉ vo vetve K84 (PR #368), commity `c00b7669` (A1), `d6ccb067` (A2) a `c859c0bd` (A3); nález ostáva '
              'otvorený. A1: `likers/likersApi.ts`, zovšeobecnený `FeedLikersDialog` (voliteľné `source`, `expectedCount`, '
              '`onOpenProfile`; jeho pôvodných 10 testov bezo zmeny), kľúč `feed.likersUnavailable` v 6 jazykoch (preklady čakajú na '
              'kontrolu rodenými hovorcami, nález 176). A2: bublinka `likers/LikersBubble.tsx` na zadnej strane karty ponuky a dopytu '
              'na počítači (`OfferCardBack.tsx`) a v mobilnom detaile (`ProfileOfferDetailMobileContent.tsx`), spoločný '
              '`likers/LikersDialog.tsx`; preklik na profil vo výsledkoch vyhľadávania (R86 iii: `SearchLayout.tsx` s '
              '`LikersProfileOpenerProvider`); pri nule lajkov sa bublinka ukáže s „0“ a nič sa neotvorí. A3: bublinka bez čísla '
              '`likers/LikersHeartButton.tsx` pri položke portfólia (`PortfolioCard.tsx`, nie v režime „Usporiadať“), spoločný kód '
              '`likers/likersBubbleShared.ts`. Heuristika počtu (R86 iv): prázdny zoznam pri nenulovom počte na karte alebo 404 zo '
              'servera ukáže vetu R56. OVERENIE: nové súbory testov so slovenskými popismi (`likersApi` 25, `FeedLikersDialog.zdroje` '
              '41, `LikersBubble` 38, `OfferCardBack.bublinka` 18, `LikersHeartButton` 29, `PortfolioCard.bublinka` 19, '
              '`SearchLayout.lajkujuci` 3 a `ProfileOfferDetailMobile.bublinka`); zámerné zásahy do kódu: 13 (A1), 28 (A2; 27 '
              'zachytili nové testy, 1 upravené existujúce) a 36 (A3), všetky zachytené; vlastná kontrola v Chromiu proti skutočnému '
              'backendu (počítač 1280×900 a mobil 390×844, sk aj en, svetlý aj tmavý režim; ponuka, dopyt, `/search`, portfólio, '
              'vlastný aj cudzí profil): rozmery, farby, otvorenie zoznamu, Escape, fokus, preklik na profil, režim „Usporiadať“. Pri '
              'A2 sa v Chromiu našla chyba, ktorú jsdom nevidí (globálne `button { min-height: 36px }` v `globals.css` natiahlo '
              'riadok z 20 na 36 px) a opravila sa (`min-h-0`). NEOVERENÉ: skutočný iPhone, kontrola nových prekladov rodenými '
              'hovorcami. OSTÁVA: A4 (profil na počítači; mobilný profil a cudzí profil po rozhodnutí R119), A5 (fotka na celú '
              'obrazovku, treba iPhone), etapy B a C. ČAKÁ NA POTVRDENIE MAJITEĽA (výklad schválených návrhov, R49): (a) číslo pri '
              'bublinke ponuky v tmavom režime má farbu `gray-100` (návrh ju neurčuje); (b) srdiečko pri portfóliu má 13 px (návrhy '
              'ukazujú 10,5 až 11,8 px podľa obrázka, zvolený kompromis); (c) názov karty portfólia sa trojbodkou skracuje len pri '
              'karte s bublinkou, kým návrh ju ukazuje aj pri tretej malej karte bez lajkov (dnešná karta bez bublinky názov '
              'zalamuje, to sa nezmenilo); (d) bublinka pri portfóliu sa viaže na zapnutý lajk (`onToggleLike`), takže v režime '
              '„Usporiadať“ nie je. DOPAD NA E2E (Codex): `flipWatchCardBothWays` '
              '(`frontend/e2e/support/offer-watch-card-actions.ts`) ťuká na štítok „Páči sa mi to“; pri karte s aspoň jedným lajkom '
              'sa teraz otvorí zoznam lajkujúcich a nasledujúci klik na tlačidlo „Otočiť“ by zachytilo pozadie okna (podľa čítania '
              'kódu, E2E sa nespúšťalo), takže test musí okno po tom ťuknutí zavrieť (Escape); komentár „non-interactive“ v '
              '`expectWatchLikeSummary` už neplatí (riadok je teraz tlačidlo); štruktúra, ktorú `expectWatchLikeSummary` kontroluje '
              '(jedno srdiečko, číslo v poslednom `span`, žiadny potomok tlačidlo ani odkaz, žiadne tlačidlo s názvom „Páči sa mi '
              'to“), ostala splnená. Doplnok 15. 12. 2026 (po zlúčení K84, PR #368): krok 33 (A1 až A3) prešiel ručným testom '
              'majiteľa (počítač 4/4, mobil 3/3, skrytí lajkujúci; čakanie v FRONTE zrušené). Rozhodnutie R119 zodpovedané: (i) '
              'mobilný profil dostane jednorazovú výnimku z pravidla 500 riadkov (asi 26 riadkov v `ProfileMobileView.tsx`, '
              'chránenú testami; výnimka platí len pre tento zásah a nie je precedens pre ďalšie rozširovanie súboru); (ii) cudzí '
              'profil DOSTANE bublinku so zoznamom lajkujúcich na počítači aj mobile (zmena oproti pôvodnému R51, ktoré bublinku '
              'pri cudzom profile vylučovalo; R51 doplnené). Krok A4 (počítač, mobil, cudzí profil) a nález 428 (nezalomenie '
              'dlhého názvu v detaile portfólia, zistené ručným testom po K84) idú do dávky K85. Krok A5 (fotka na celú '
              'obrazovku, treba iPhone) presunutý do K86. Etapy B a C (príspevok, komentáre) do K85 nejdú: majiteľ chce pred '
              'nimi samostatne prebrať celkovú zmenu zobrazovania na Nástenke, nielen zoznamy lajkujúcich; doterajšie schválené '
              'návrhy vzhľadu Nástenky sa preto zatiaľ nepovažujú za definitívne pre ďalšiu implementáciu etáp B a C. Doplnok '
              '15. 12. 2026 (K85, agent): KROK A4 HOTOVÝ vo vetve K85 (zatiaľ nezlúčenej) — vlastný aj cudzí profil, počítač aj '
              'mobil; podrobnosti (súbory, commity, testy, vlastná kontrola v prehliadači) sú v `karty/K85_profil_a_nazov_'
              'portfolia_428.md`, časti 7 až 9. Nález ostáva OTVORENÝ: čaká ručný test na skutočnom zariadení a zlúčenie vetvy; '
              'A5 (fotka na celú obrazovku) a etapy B a C sú stále mimo rozsahu. Doplnok 15. 12. 2026 (K86, agent; po zlúčení '
              'K85, PR #369, `08181e27`): KROK 34 (A4) PREŠIEL ručným testom majiteľa (mobil aj počítač, vlastný aj cudzí profil, '
              'skrytí lajkujúci, slovensky aj anglicky, svetlý aj tmavý režim; spolu 8/8 funkčných testov), na cudzom profile na '
              'počítači s novým vizuálnym nálezom 429 (bublinka zoznamu lajkujúcich je menšia ako vedľajšie tlačidlo '
              'hamburgerového menu; vzhľad čaká na schválenie, R49). Nález 428 prešiel. Čakanie vo FRONTE pre krok 34 je zrušené; '
              'nález ostáva OTVORENÝ pre A5 a etapy B a C. R49 (potvrdenie výkladu návrhov a) až d) z karty K84) ostáva '
              'nevybavené. ETAPY B A C: majiteľ 15. 12. 2026 znova pripomenul, že zmenu zobrazovania Nástenky chce pred ich '
              'implementáciou samostatne prebrať (R123); dovtedy sa v nich kód nemení. A5 (fotka na celú obrazovku, len mobil), '
              'MAPOVANIE K86 z čítania aktuálneho kódu (nič sa nemenilo): `feed/FeedPhotoViewerChrome.tsx` má teraz 323 r. a '
              '`feed/FeedPhotoViewer.tsx` 285 r. (mapovanie K63 uvádzalo 302 a 257 r.), oba sú pod limitom 500 riadkov, výnimka '
              'netreba. Dnes je počet lajkov vedľa srdiečka klikateľné tlačidlo (`feed-photo-viewer-like-count`, ukazuje sa vždy '
              'aj pri nule), „…“ je dole vpravo (menu sa otvára nahor, `bottom-12`) a „X“ hore vpravo. Podľa R51 a '
              '`navrhy/mobil-fotka.png` má byť: číslo ostáva, ale nie je klikateľné; bublinka (len pri aspoň jednom lajku) dole '
              'vpravo na mieste „…“; „…“ hore naľavo od „X“, takže sa menu musí otvárať nadol. Zoznam otvára už zapojený '
              '`FeedLikersDialog` s `postId` (vo `FeedPhotoViewer.tsx`); bublinka pre príspevok ešte neexistuje (je pri komentári '
              'v `feed/FeedCommentLikeButton.tsx` a v `likers/` pre ponuku, dopyt, portfólio a profil; `LikersHeartButton` pozná '
              'len `offer`, `portfolio` a `profile`), farby sú v `likers/likersBubbleShared.ts`. Dotknuté Jest testy: 8 súborov '
              'v `feed/__tests__/` používa `feed-photo-viewer-like-count` alebo `feed-photo-viewer-menu*`; špecifikácie v '
              '`frontend/e2e` fotoprehliadač Nástenky nepoužívajú (hľadané `feed-photo-viewer` aj názvy „Možnosti príspevku“ a '
              '„Fotky príspevku“; dopad na E2E z čítania: žiadny). RIZIKO: fotoprehliadač nepoužíva `env(safe-area-inset-*)` '
              '(výrez ani spodný pás iPhonu) a „…“ sa presúva k hornému okraju, preto treba skutočný iPhone (poloha pri výreze, '
              'ťuk na bublinku a na „…“, menu nadol); mobilné zobrazenie v Chromiu ho nenahrádza. Odhad A5: stredný dopad · M. '
              'Návrh K86: A5 spolu s 429 po schválení vzhľadu; schválenie majiteľa zatiaľ nie je. Doplnok 15. 12. 2026 (K86, agent): '
              'KROK A5 HOTOVÝ vo vetve K86 (zatiaľ nezlúčenej) podľa schváleného vzhľadu R51 (`navrhy/mobil-fotka.png`; rozsah K86 '
              'schválil majiteľ, R124): počet lajkov vo fotoprehliadači je len číslo (nie tlačidlo) a je o 12 px bližšie k srdiečku; '
              'zoznam lajkujúcich otvára tmavá okrúhla bublinka vpravo dole (len pri aspoň jednom lajku; dotykový cieľ 44 × 44 px, '
              'kruh 34 px, srdiečko 18 px) na mieste bývalého „…“; „…“ je hore vľavo od „X“ a menu sa otvára nadol; '
              '`FeedLikersDialog` vo fotoprehliadači dostal `expectedCount`, takže pri skrytých lajkujúcich ukáže vetu R56 ako '
              'A1 až A4. Zmenené súbory: `FeedPhotoViewerChrome.tsx` (323 → 360 r.) a `FeedPhotoViewer.tsx` (285 → 286 r.), výnimka '
              'z limitu 500 riadkov nebola potrebná. Podrobnosti (commity, testy, meranie v Chromiu, výklad návrhu na potvrdenie '
              'majiteľom) sú v `karty/K86_fotoprehliadac_a_bublinka_profilu_262_429.md`. Nález ostáva OTVORENÝ: čaká ručný test '
              'kroku 35 na skutočnom iPhone (bezpečné okraje výrezu a spodnej lišty, dotyky; mobilné zobrazenie v Chromiu ho '
              'nenahrádza) a zlúčenie vetvy; etapy B a C sú mimo rozsahu (R123: zmenu zobrazovania Nástenky chce majiteľ najprv '
              'samostatne prebrať). Výklad návrhov a) až d) z karty K84 je vybavený (R125). Dopad na E2E: žiadny.',
         dec='ROZHODNUTIE R20', src=ZDROJ),
    dict(n=264, bucket=A, imp=N, eff=EM, pkg='Navigácia – drobnosti',
         kratko='audit nedostupného obsahu: žiadosti pri zmazaní ponuky a štyri tiché miesta (správy, portfólio, upozornenia)',
         what='Staršie odložené položky spred práce na Nástenke: (1) SkillRequest audit: presmerovania z upozornení pri zmazaní ponuky '
              'počas výmeny alebo po nej. (2) UX audit nedostupného obsahu: zastaraný filter v upozorneniach žiadostí, tichý `null` peer '
              'alebo skupina v správach, všeobecné opakovanie na detaile portfólia a chýbajúci `target_url` pri zrušenej žiadosti. Rozsah '
              'nie je zmapovaný.',
         note='Neoverené, stav k 29. 9. 2026. Čiastočne súvisí s 74 (kontrola existencie cieľa pri všetkých typoch upozornení, R4) a 18 '
              '(hlavička konverzácie mimo prvej stránky, overiť a zatvoriť). Prvý krok: samostatné mapovanie (len čítanie), potom rozdeliť '
              'na malé nálezy.',
         dec=None, src=ZDROJ),
    dict(n=265, bucket=P, imp=N, eff=EL, pkg='Funkcie – väčšie balíky',
         kratko='verejné SEO stránky: anonymné prehliadanie ponúk a profilov',
         what='Anonymné prehliadanie ponúk a profilov (verejné stránky pre vyhľadávače); podľa zoznamu majiteľa zdieľa technický základ '
              's Nástenkou (feed).',
         note='Majiteľ 17. 11. 2026: presunuté z PO NASADENÍ do PRED NASADENÍM (pôvodne funkcia po štarte). Zatiaľ sa nemapuje a do '
              'žiadnej vlny poradia nie je zaradené (zaradí sa pri mapovaní); dôležitosť (nízka) a odhad (veľký) sa pri presune nemenili. '
              'Súvisí s N2 (doména) a so súkromím (len verejné profily, `is_public`; blokovanie). Agent nič neoveroval.',
         dec=None, src=ZDROJ),
    dict(n=266, bucket=P, imp=S_, eff=ES, pkg='Súkromie a krajina',
         kratko='overiť na produkcii, že obrázky správ idú cez proxy aplikácie a v S3 nie sú verejné',
         what='Manuálny test zo zoznamu majiteľa: obrázky v správach majú ísť cez proxy aplikácie, nie cez priamy odkaz na S3. Podľa kódu je '
              'to tak navrhnuté: `messaging/storage.py` vedie fotky správ v súkromnom úložisku (`default_acl = private`, podpísané adresy) '
              'a `messaging/api/serializers.py` vracia adresu proxy `MessageImageView` (`accounts:messaging_message_image`), ktorá '
              'overuje členstvo v konverzácii. Na živom nasadení (S3) to agent neoveril.',
         note='Návrh manuálneho testu (Railway alebo nový server): otvoriť fotku v správach a v nástrojoch prehliadača skontrolovať, že '
              'adresa je z domény aplikácie; potom tú istú adresu skúsiť v súkromnom okne bez prihlásenia (musí sa odmietnuť). Test '
              'adresy proxy sám neoverí, či je objekt dostupný priamo zo S3, preto skúsiť aj priamu nepodpísanú adresu toho istého '
              'objektu v S3 bez prihlásenia: prístup sa musí odmietnuť (kontrola ACL a politiky bucketu). Zaradené PRED NASADENÍM, lebo '
              'ide o súkromie správ; pri novom serveri zopakovať (N9, N14).',
         dec=None, src=ZDROJ),
    dict(n=267, bucket=A, imp=N, eff=EM, pkg='Údaje a cache',
         kratko='dôvody nahlásení: v databáze môže byť zmes starých textov a stabilných kódov',
         what='Produkčná databáza má podľa zoznamu majiteľa zmiešaný formát dôvodov nahlásenia (starý preložený text oproti novým stabilným '
              'kódom). V kóde: frontend (`shared/ReportPhotoModal.tsx`) posiela stabilné kódy `inappropriate`, `spam`, `fake` a `other`; '
              'modely nahlásení (`accounts/models/reports.py`) majú `reason` ako voľný `CharField(max_length=100)` bez `choices`, takže sa '
              'starý text a nové kódy v dátach môžu miešať. Stav produkčnej databázy sa z kódu overiť nedá.',
         note='Neoverené. Návrh: najprv zistiť rozdelenie hodnôt `reason` v produkcii (dotaz s počtami, bez textov popisov), potom dátová '
              'migrácia starých textov na kódy (alebo mapovanie pri čítaní) a `choices` na poli.',
         dec=None, src=ZDROJ),
    dict(n=268, bucket=A, imp=N, eff=EM, pkg='Upratovanie a architektúra',
         kratko='dôvod odmietnutia fotky na Nástenke sa mapuje podľa presného textu z backendu (treba stabilný kód)',
         what='Overil agent: `feed/feedImageRejection.ts` prekladá dôvod odmietnutia fotky podľa presných textov z backendu '
              '(`rejected_reason` je voľný text v slovenčine bez diakritiky, napr. „Obrazok bol zamietnuty kvoli nevhodnemu obsahu.“); mapa '
              'je primárne kľúčovaná stabilnými kódmi (`image_rejected_content`, `image_rejected_format`, `image_rejected_processing`) a '
              'súčasné texty sú len aliasy. Zmena textu na backende tak potichu padne na všeobecnú hlášku „Túto fotku sa nepodarilo '
              'nahrať.“.',
         note='Návrh: nové pole `rejected_code` na backende (model obrázka príspevku, serializér, migrácia) so stabilnými kódmi; po prechode '
              'zmazať aliasy. Dovtedy je dobré mať test súladu textov backendu s aliasmi.',
         dec=None, src=ZDROJ),
    dict(n=278, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='`handleUserUpdate` má prázdny (no-op) updater `setActiveRightItem`',
         what='Kolega pri K7: `handleUserUpdate` v `hooks/useDashboardState.ts` volá `setActiveRightItem((prev) => …)`, ktorého updater vo '
              'všetkých vetvách vráti `prev`, takže nič nemení (komentáre v ňom opisujú „zachovať“ aj „inak nastaviť edit-profile“, no aj '
              'posledná vetva vráti `prev`). Agent potvrdil čítaním kódu.',
         note='Len nahlásené: súbor má 922 riadkov (nad limitom 500; jedinú výnimku z pravidla má nález 271, R24), takže sa nemení. '
              'Odstrániť pri delení súboru (TECH-01…11), spolu so zvyškom starej vetvy „prepnúť na profil s edit módom“ vo '
              '`handleUserUpdate`, ktorá po oprave 271 platí už len pre moduly, ktoré nie sú sekciou Nastavení.',
         dec=None, src='K7 (kolega)'),
    dict(n=280, bucket=A, imp=N, eff=ES, pkg='Navigácia – drobnosti',
         kratko='mobil: priamy vstup na adresu sekcie Nastavení nastaví `isRightSidebarOpen = true`, vstup zo zoznamu nie',
         what='Kolega pri K7: na mobile priamy vstup na adresu sekcie Nastavení nastaví `isRightSidebarOpen = true`, kým vstup zo zoznamu '
              'Nastavení otvorí sekciu ako samostatnú obrazovku bez otvoreného pravého panela. Dopad je neoverený; agent to nepotvrdzoval.',
         note='Súvisí s 271: v stave „profil + otvorený pravý panel“ sa skrýva spodný panel. Treba overiť na mobile priamy vstup na adresy '
              'sekcií Nastavení (nová karta, odkaz): či sa spodný panel a Späť správajú rovnako ako po vstupe zo zoznamu.',
         dec=None, src='K7 (kolega)'),
    dict(n=283, bucket=P, imp=N, eff=EM, pkg='Plynulosť prechodov (mobil)',
         kratko='prázdny stav ponúk v profile bliká jednu snímku pri každom pripojení',
         what='Kolega pri K8 a K9: prázdny stav ponúk v profile bliká jednu snímku pri každom pripojení komponentu. Príčina: počiatočné '
              '`isLoading=false` v `profile/ProfileOffersMobileSection.tsx` (945 riadkov) a `profile/ProfileOffersSection.tsx` (1 108 '
              'riadkov).',
         note='Zvyšok po 276. Oba súbory sú nad 500 riadkov (TECH-06, TECH-07), takže zmena vyžaduje jednorazovú výnimku od majiteľa '
              'alebo delenie súborov. Odhad kolegu: nízky · M. Vzhľadová vec, preto PRED NASADENÍM (rozhodnutie majiteľa 6. 11. 2026).',
         dec=None, src='K8 a K9 (kolega)'),
    dict(n=284, bucket=P, imp=N, eff=EM, pkg='Plynulosť prechodov (mobil)',
         kratko='kostra Správ nemá záložky ani vyhľadávanie, rozloženie po načítaní skočí',
         what='Kolega pri K8: kostra obrazovky Správ nemá záložky ani vyhľadávanie, takže rozloženie po načítaní zoznamu skočí. Týka sa '
              '`messages/ConversationsList.tsx` (864 riadkov).',
         note='Zvyšok po 276. Súbor je nad 500 riadkov (nový súbor alebo výnimka od majiteľa). Návrh: kostra s rovnakými záložkami a '
              'poľom vyhľadávania ako hotový zoznam. Odhad kolegu: nízky · M.',
         dec=None, src='K8 (kolega)'),
    dict(n=285, bucket=P, imp=N, eff=EM, pkg='Plynulosť prechodov (mobil)',
         kratko='po „Zatvoriť“ zoznamu Nastavení sa profil vykreslí dvakrát',
         what='Kolega pri K9: po „Zatvoriť“ zoznamu Nastavení sa profil vykreslí dvakrát. Krok späť najprv nastaví modul `user-profile` a '
              'efekt v `hooks/useDashboardUserProfile.tsx` (490 riadkov, okolo riadka 158) ho prepne na `profile`.',
         note='Zvyšok po 276. Súbor má 490 riadkov, takže už niekoľko pridaných riadkov ho dostane nad limit 500. Odhad kolegu: nízky · M.',
         dec=None, src='K9 (kolega)'),
    dict(n=287, bucket=P, imp=N, eff=ES, pkg='Plynulosť prechodov (mobil)',
         kratko='vstupný fade z 0 pri každom otvorení modulu (Obľúbené zmerané ~270 ms)',
         what='Kolega pri K8: moduly sa pri každom otvorení vyfadujú z priehľadnosti 0. Pri Obľúbených je to zmerané (~270 ms), pri '
              'Štatistikách (`StatisticsModule.tsx`, 296 riadkov) a detaile príspevku len z kódu. Zoznam príspevkov Nástenky to po K8 nemá '
              '(`initial={false}`).',
         note='ROZHODNUTÉ R28 (13. 11. 2026): zjednotiť po overení na iPhone: najprv pokus na jednom module (Obľúbené) a ručné overenie '
              'majiteľom, potom jeden pomocník pre vstup modulu. Pri zapnutom „Znížiť pohyb“ (134) sa posun a mierka vykonajú '
              'okamžite a ďalej sa animuje len priehľadnosť, takže práve vstupný fade z 0 môže byť to, čo majiteľ na iPhone vidí ako preblik '
              '(hypotéza, neoverené). Odhad kolegu: nízky · S.',
         dec='ROZHODNUTIE R28', src='K8 (kolega)'),
    dict(n=288, bucket=P, imp=N, eff=ES, pkg='Plynulosť prechodov (mobil)',
         kratko='`FeedPostCard.tsx` má vlastnú vstupnú animáciu navyše k obalu zoznamu',
         what='Kolega pri K8: `feed/FeedPostCard.tsx` (1 033 riadkov) má vlastnú vstupnú animáciu navyše k obalu zoznamu. K8 ju neutralizuje '
              'zvonka (nad kartami); čisté riešenie je jeden riadok priamo v karte.',
         note='Čisté riešenie vyžaduje jednorazovú výnimku z pravidla 500 riadkov (TECH-01…11) alebo delenie súboru. Odhad kolegu: nízky · '
              'S. Súvisí s 287 a s redizajnom Nástenky (261, R23); podľa R28 a R23 nasleduje až po delení súboru (nález 333), ktoré '
              'nesmie meniť správanie ani vzhľad: oprava animácie ide samostatne (vlastný commit a ručný test) po dokončení a overení '
              'delenia, už nad menším súborom, nie ako výnimka z pravidla.',
         dec=None, src='K8 (kolega)'),
    dict(n=289, bucket=P, imp=N, eff=ES, pkg='Plynulosť prechodov (mobil)',
         kratko='„Znížiť pohyb“ a zoznam Nastavení: tmavé pozadie sa ďalej vyfaduje a nová obrazovka sa rozjasňuje',
         what='Kolega pri K9 (nahrávka majiteľa z iPhonu): pri zapnutom „Znížiť pohyb“ (nález 134) sa panel zoznamu Nastavení prestrihne, no '
              'tmavé pozadie za ním (`Sidebar.tsx`, 472 riadkov) sa ďalej vyfaduje cez novú obrazovku: nová obrazovka sa asi 0,2 s ukáže na '
              '65 až 80 % jasu a rozjasní. Navyše 0,2 až 0,3 s po zatvorení príde jednosnímkový záblesk (celá stránka na asi 50 % jasu; v '
              'nahrávke dvakrát). Príčina záblesku je hypotéza (koniec výstupnej animácie pozadia), v Chromiu sa nereprodukovala; majiteľ '
              'povedal zatiaľ nechať.',
         note='Doplnok k 134 (K5). Návrh kolegu: bez animácie pozadia pri `useReducedMotion()`; záblesk riešiť až po overení príčiny. '
              'Odhad kolegu: nízky · S. Súvisí s 287 (priehľadnosť sa pri „Znížiť pohyb“ animuje ďalej).',
         dec=None, src='K9 (kolega a nahrávka majiteľa)'),
    dict(n=290, bucket=A, imp=N, eff=ES, pkg='Profil a identita',
         kratko='text „Profil používateľa sa nepodarilo načítať.“ pri súkromnom profile pôsobí ako chyba',
         what='Kolega pri K8: pri súkromnom profile (zámerne sa neprezrádza, že je profil súkromný; nález 275, R25) sa zobrazí text „Profil '
              'používateľa sa nepodarilo načítať.“, ktorý pôsobí ako chyba aplikácie. Text je kľúč `search.userProfileNotFound` (pri odpovedi '
              '404; `search/ViewedUserProfileGate.tsx:50` a `search/foreignProfileHelpers.ts:72`).',
         note='Voliteľné. Nezverejňovať, že je profil súkromný, je zámer; text však môže byť neutrálnejší (napr. „Profil nie je dostupný.“; '
              'nový preklad vo všetkých šiestich jazykoch). Skutočná chyba načítania má vlastný kľúč `search.userProfileLoadError` '
              '(„Nepodarilo sa načítať profil používateľa.“ s tlačidlom „Skúsiť znova“), takže zmena textu pre 404 sa s ňou nezrazí. '
              'Odhad kolegu: nízky · S.',
         dec=None, src='K8 (kolega)'),
    dict(n=294, bucket=P, imp=N, eff=ES, pkg='iPhone overenia',
         kratko='ručný test pruhu pripojenia s VoiceOverom na iPhone (277)',
         what='K10 (nález 277): pruh pripojenia má `role="alert"` (výpadok) a `role="status"` s `aria-atomic="true"` (obnovenie) v stále '
              'prítomných obaloch; v Chromiu ich strom prístupnosti vystavuje ako assertive a polite. Ručný test s čítačom obrazovky '
              'chýba.',
         note='Návrh manuálneho testu: iPhone s VoiceOverom, zapnúť a vypnúť letecký režim; čítač musí oznámiť výpadok aj obnovenie '
              'pripojenia. Ak neoznámi, vrátiť sa k 277.',
         dec=None, src='K10 (kolega)'),
    dict(n=295, bucket=P, imp=N, eff=EM, pkg='Spoľahlivosť CI a testov',
         kratko='E2E nepokrýva fotky: nahrávanie, odmietnutie BMP a TIFF, fotky súkromného autora a zlyhanú fotku',
         what='Z K8 a K10 a z analýzy Codexu (7. 11. 2026): E2E nepokrýva fotky na Nástenke, v portfóliu ani v ponukách. Žiadny spec '
              'nenahráva obrázky (K10), fotky Nástenky E2E nepokrývajú (K8) a sieťová diagnostika obrázkové požiadavky nezachytáva (Codex), '
              'takže pád načítania fotiek z nálezu 274 sa v E2E nedal preukázať a bez pokrytia ostáva aj ručný test majiteľa k 193 a 279.',
         note='Návrh pre Codexa (E2E vlastní Codex; agent len eviduje): (1) nahranie bežnej fotky do príspevku, portfólia a ponuky s '
              'upratovaním po sebe; (2) odmietnutie BMP a TIFF (aj s príponou `.jpg`) na týchto miestach a v správach; (3) fotka príspevku '
              'sa úspešne načíta aj v účte súkromného autora (274); (4) zablokovaná alebo zmazaná fotka ukáže viditeľnú náhradu a '
              'počítadlo ostane (279). Kým E2E používa jeden prihlásený účet, opačný smer medzi dvomi účtami nie je pokrytý (209). Platí '
              'pravidlo z `AGENTS.md`: test, ktorý niečo vytvára, musí použiť existujúci testovací obsah alebo po sebe upratať. Plán Codexa '
              '(8. 11. 2026): po celom behu najprv odmietnutie skutočných BMP a TIFF vrátane prezlečenia za `.jpg`, potom úspešné '
              'nahrávanie s uprataním a načítanie fotiek súkromného autora a náhrady pri chybe; správy bez nepovoleného odosielania do '
              'produkcie. '
              'Dodatok 9. 11. 2026 (Codex, návrh dymovej sady): ôsmy špec `feed-photo-smoke.spec.ts` (syntetická fotka bez EXIF, '
              'nahranie cez UI, publikovanie vlastného príspevku, vykreslený obrázok má `naturalWidth` väčšie ako 0, odstránenie iba '
              'vlastného príspevku) vznikne až v dohodnutej implementácii 295; portfólio, ponuky, odmietnutie BMP a TIFF a fotky v '
              'správach patria do širšej 295, nie do päťminútového dymu. Agent overil v kóde: zmazanie príspevku maže súbory fotiek '
              'cez signál `post_delete` modelu `FeedPostImage` (`accounts/signals.py`), no ako best-effort po commite (chyby sa '
              'ignorujú), takže z UI sa fyzické zmazanie objektu v S3 nedokáže; test smie tvrdiť len zmiznutie príspevku.',
         dec=None, src='K8, K10 (kolega) a Codex, 7. 11. a 9. 11. 2026'),
    dict(n=300, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='telo chyby starého endpointu ponúk je Python zoznam',
         what='Kolega pri K12: starý multipart endpoint ponúk vracia pri chybe validácie `str(ValidationError)`, takže telo odpovede je text '
              'Python zoznamu (hranaté zátvorky a apostrofy okolo hlášky) namiesto samotnej hlášky.',
         note='Kozmetika vývojovej zálohy: po rozhodnutí R30 (a) a K13 endpoint v produkcii vracia 400 a ostáva len bez bucketu '
              '(lokálny vývoj, testy), takže ide len o pohodlie pri vývoji. Odhad kolegu: nízky · S.',
         dec=None, src='K12 (kolega)'),
    dict(n=303, bucket=A, imp=N, eff=EM, pkg='Upratovanie a architektúra',
         kratko='32 zo 43 súborov s `<img>` nemá `onError` (netriedené)',
         what='Po K11 (nález 291) má `onError` len časť miest s fotkami. Hrubé počítanie agenta (8. 11. 2026, bez testov): 32 zo 43 súborov '
              'v `frontend/src` s `<img>` nemá `onError`: avatary a ikony (napr. `MobileTopBar.tsx`, `GroupConversationAvatar.tsx`), fotky v '
              'správach (`ConversationMessageRow.tsx`, `MessageImageLightbox.tsx`, `MessageComposerImagePreview.tsx`), karty a výsledky '
              '(`SearchResults.tsx`, `ReviewCard.tsx`, `OfferShareMessageCard.tsx`, `ProfileShareMessageCard.tsx`) a formuláre fotiek '
              '(`ImagesSection.tsx`, `PortfolioImageUploadItem.tsx`, `ImageWithStatusOverlay.tsx`).',
         note='Roztriediť: avatary a ikony zlyhanie zvyčajne nepotrebujú (stačí iniciálka alebo ikona), miesta s fotkami používateľov (správy, '
              'vyhľadávanie, recenzie) áno, a tie by sa potom zaradili PRED NASADENÍM. `MessageImageLightbox.tsx` má vlastnú triedu '
              '`max-h-[calc(100vh-2rem)]` a je v rovnakej rodine ako 291 (K11 ho nezahrnul). Odhad: nízky · M. Pozor na súbory nad 500 '
              'riadkov.',
         dec=None, src='K11 (kolega) a agent, 8. 11. 2026'),
    dict(n=304, bucket=P, imp=S_, eff=ES, pkg='Bezpečnosť a produkčná odolnosť',
         kratko='README radí sprístupniť na čítanie celý S3 bucket, kým kód počíta s tým, že priame adresy fotiek sú zablokované',
         what='Agent pri mapovaní nálezu 301 (8. 11. 2026): `README.md` (časť „S3 bucket – verejné čítanie“) radí pridať do politiky '
              'bucketu `s3:GetObject` pre `Principal: "*"` na `arn:aws:s3:::TvojBucket/*`, teda na celý bucket (text hovorí o bucketi alebo '
              'prefixe pre avatary, no vzor prefix neukazuje). Kód pritom na viacerých miestach predpokladá opak: `accounts/views/'
              'feed_image_files.py`, `accounts/feed_serializers.py` a `portfolio/image_file_views.py` uvádzajú, že priama adresa S3 je '
              'zablokovaná politikou bucketu a fotky idú cez Django. Kto by README dodržal doslovne (napríklad pri príprave nového servera, '
              'úlohy N), sprístupní verejne aj súkromné fotky.',
         note='Skutočná politika produkčného bucketu v repozitári nie je. Nález 301 (`offers/…` je neprístupné) naznačuje, že produkcia '
              'README nenasleduje a verejné je len niečo (zrejme `media/` a avatary), ale to je z kódu len odhad. Návrh: majiteľ pošle '
              'skutočnú politiku (JSON bez názvu bucketu a čísla účtu); README sa prepíše na politiku po prefixoch s tabuľkou, ktorý prefix je '
              'verejný a ktorý nie, a odkáže sa naň z prípravy nasadenia (úlohy N) a z overenia súkromia obrázkov (266). Odhad: stredný · S.',
         dec=None, src='agent pri mapovaní nálezu 301'),
    dict(n=352, bucket=A, imp=N, eff=ES, pkg='Upratovanie a architektúra',
         kratko='okno detailu príspevku: po zatvorení krížikom, Escape alebo klikom mimo ostáva v kontexte okna '
                'zastaraný cieľ, takže klik na autora komentára mimo okna volá zbytočné zatvorenie, ktoré môže v '
                'milisekundách po zatvorení predčasne zhasnúť príznak `closing` v histórii (zostatok po oprave 345, '
                'možnosť a z R57)',
         what='Kolega pri oprave 345 (K39, PR #292, 19. 11. 2026) poznamenal, že kontext okna '
              '(`FeedPostOverlayContext.tsx`) naďalej drží zastaraný cieľ po zatvorení krížikom, Escape alebo klikom '
              'mimo (tieto cesty čistia len hook `useFeedOverlayTarget.ts`, možnosť b z R57 sa nerobila) a že to na '
              'správanie nemá dosah. CodeRabbit pri kontrole PR #293 (19. 11. 2026) upozornil, že to neplatí presne, '
              'a agent to overil čítaním kódu: strážca `postOverlay?.target` v `openCommentAuthorProfile` '
              '(`FeedPostComments.tsx`) číta kópiu v kontexte, takže po zatvorení okna klik na avatar alebo meno '
              'autora komentára mimo okna (napríklad v komentároch rozbalených v karte) zavolá `postOverlay.close({ '
              'keepHistory: true })`; to cez `onTargetChange` skončí v `handleFeedOverlayTargetChange(null, { '
              'keepHistory: true })` a vo `forgetFeedOverlayHistory()`, ktoré zhasne príznaky `pushed`, `closing` a '
              '`adopted`, a obsluha zatvorenia v hooku `targetRef` neskúma. Kým nebeží krok späť po predchádzajúcom '
              'zatvorení, je to bezvýznamné. Ak by klik prišiel v milisekundách medzi zatvorením '
              '(`popFeedOverlayHistory()` nastaví `closing`) a `popstate`, ochrana v `feedOverlayHistory.ts` '
              '(`isFeedOverlayHistoryBusy()`) by predčasne zanikla a appka by pod zavretým oknom mohla otvoriť '
              'celoobrazovkovú stránku príspevku. Pravidlo prekliku na profil z K39 (listener v hooku s `targetRef`) '
              'tento prípad nekryje, lebo zatvorenie ide cez kontext skôr, než sa pošle udalosť `goToUserProfile`. '
              'Dopad: veľmi nízka pravdepodobnosť (okno milisekúnd), sondou sa neoverilo.',
         note='Návrh opravy (neoverený, kolega ho overí): (a) najmenšia: v `handleFeedOverlayTargetChange` pri '
              'zatvorení (`target` je null) nerobiť nič, ak je okno už zavreté (`targetRef.current` je null; '
              'kontrola pred zápisom refu), rovnako ako to od K39 robí listener prekliku na profil: zatvorenie '
              'zavretého okna nemá meniť účtovníctvo histórie; zmena v `useFeedOverlayTarget.ts` (115 riadkov) a '
              'test sekvencie v novom súbore (R27): zatvorenie krížikom, kým beží krok späť, a hneď `close({ '
              'keepHistory: true })` cez kontext; očakáva sa, že `isFeedOverlayHistoryBusy()` ostane true až do '
              '`popstate`; (b) dôkladnejšia: možnosť b z R57, riadený cieľ v kontexte (jeden zdroj pravdy; '
              '`FeedPostOverlayContext.tsx` 104 riadkov, `DashboardContentView.tsx` 414 riadkov a jeden existujúci '
              'test v `DashboardContentView.test.tsx` s 895 riadkami). Skupina a dôležitosť sú predbežný návrh '
              'agenta (po nasadení, nízka, lebo ide o okno milisekúnd bez preukázaného dopadu); ak by sa zaradil do '
              'dávky, môže ísť s opravou 342 alebo samostatne. Odhad: nízky · S.',
         dec=None, src='CodeRabbit (kontrola PR #293, 19. 11. 2026), poznámka kolegu v PR #292 a kontrola agenta čítaním kódu'),
]
