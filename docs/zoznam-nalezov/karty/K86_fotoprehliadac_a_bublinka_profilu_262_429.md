# K86: krok A5 nálezu 262 (bublinka vo fotoprehliadači na mobile) a nález 429 (veľkosť bublinky na cudzom profile na počítači)

**Vetva:** `K86` z `main` `08181e27` (po PR #369, K85). **Agent:** Claude. **Zadanie:** majiteľ 15. 12. 2026 po zápise výsledkov K85 schválil návrh K86 (rozhodnutia R124 a R125): A5 podľa schváleného návrhu R51 a nález 429 v jednej dávke, s vlastným vzhľadom bublinky na cudzom profile.

**Ako čítať túto kartu bez konverzácie:** časť 1 je schválenie a rozsah, časť 2 pracovné pravidlá, ktoré platia pre túto dávku. Ďalšie časti pribúdajú podľa práce (implementácia, kontrola v prehliadači, kontrola po sebe, dopad na E2E, manuálne testy).

## 1. Schválenie majiteľa a rozsah (R124, R125)

Majiteľ 15. 12. 2026 schválil:

1. **Rozsah:** A5 (fotka na celú obrazovku, len mobil) podľa schváleného návrhu R51 (`navrhy/mobil-fotka.png`) a nález 429 v jednej dávke.
2. **Vzhľad 429 (bublinka zoznamu lajkujúcich na cudzom profile na počítači):** rozmery **44 × 40 px**, **rovnaké zaoblenie** ako hamburgerové menu vedľa nej, ikona palca zväčšená z 13 na **16 px**, **schválené farby** (R51) ostávajú, správne zarovnanie so susednými tlačidlami. Overiť čitateľnosť pri väčšom počte lajkov a zobrazenie tlačidiel vo všetkých šiestich jazykoch.
3. **Starší výklad návrhov (R49, body a) až d) z karty K84, časť 6):** všetky štyri schválené v aktuálnej podobe (R125), takže nevybavená položka pri 262 zaniká.
4. **R123 naďalej platí:** etapy B a C nálezu 262 sa nerealizujú, zobrazovanie Nástenky chce majiteľ ešte samostatne prebrať.
5. **Realizácia:** všetky pravidlá vrátane R122, dôkladné automatické testy, kontrola v prehliadači, príprava manuálnych testov vrátane skutočného iPhonu; zmeny nahrať na vetvu K86, PR neotvárať.

Zápis do zoznamu: rozhodnutia R124 a R125 (`zapis.py rozhodnutie`), vo fronte je 429 bez čakania a záznamy 262 a 429 majú nový text (`fronta odstran` a `fronta pridaj`).

## 2. Pracovné pravidlá tejto dávky

- Pred novým súborom sa hľadá existujúce riešenie a využije sa (R122). Bublinka pri portfóliu a profile je `likers/LikersHeartButton.tsx`, farby sú v `likers/likersBubbleShared.ts`, zoznam lajkujúcich pri príspevku otvára existujúci `FeedLikersDialog`.
- Produkčné súbory nad 500 riadkov sa nemenia; zasahované súbory sú pod limitom (`FeedPhotoViewerChrome.tsx` 323 r., `FeedPhotoViewer.tsx` 285 r., `ProfileDesktopHeader.tsx` 363 r., `LikersHeartButton.tsx` 89 r.).
- Nové testy majú slovenské popisy, bežia v nových súboroch a so skutočným `LanguageProvider` a skutočnou skúšanou lokalizáciou (POSTUP, časť 12).
- Čo je mimo zadanej úlohy, len sa nahlási.
