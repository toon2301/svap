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
         kedy='Pred opravou nálezu 405; kód sa nemení, kým majiteľ neodpovie.'),
]
