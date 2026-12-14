# -*- coding: utf-8 -*-
"""Rozhodnutia zapísané skriptom `zapis.py rozhodnutie` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `rozhodnutia_k46.py`. Číslo `R<n>` pridelí skript ako ďalšie voľné.
"""

DECISIONS_ZAZNAMY = [
    dict(id='R119', tema='Zoznam lajkujúcich, krok A4 (profil): mobilný profil a cudzí profil (262)',
         otazka='Pôvodné body (i) a (ii) rozhodnutia R86 (mapovanie K63, `karty/K63_vysledok.md`, skupina A; čísla riadkov sú z tohto '
                'mapovania a pri práci sa overia znova). (i) Mobilný profil: `ProfileMobileView.tsx` má 768 riadkov a riadok s čiarami '
                '(r. 403 až 428) sa má pri nule lajkov skryť celý; bublinka v mobilnom profile preto potrebuje výnimku z pravidla 500 '
                'riadkov (asi 26 riadkov, blok nahradí nový komponent), alebo najprv rozdelenie súboru, alebo krok A4 bez mobilného '
                'profilu. (ii) Cudzí profil: R51 hovorí o bubline len pri vlastnom profile (tlačidlo lajku na cudzom profile ostáva '
                'bezo zmeny), hoci backend dovolí prihlásenému pozrieť zoznam lajkov aj cudzieho profilu; má to tak ostať?',
         odporucanie='(i) Výnimka na asi 26 riadkov (menší zásah než delenie, zmenu chráni test); ak ju majiteľ nechce, krok A4 najprv bez '
                    'mobilného profilu. (ii) Ponechať bez bubliny na cudzom profile, ako hovorí R51.',
         kedy='Pred krokom A4 nálezu 262 (profil na počítači a na mobile). Majiteľ 14. 12. 2026 (R118): „R86 (i) a (ii): rozhodneme '
              'až pri A4“, preto do K84 nepatrí; je to pôvodná časť rozhodnutia R86 so zachovaným textom.'),
    dict(id='R120', tema='K84: dokončenie review a nálezov 424 až 427, cielená výnimka 500 riadkov',
         otazka='Dokončiť v existujúcej K84 review pripomienky aj nové nálezy 424 až 427 podľa bezpečného plánu. Pre 424 a 425 povoliť '
                'minimálne prepojenie nových pomocníkov v DraftConversationDetail.tsx (540 riadkov) a messagingApi.ts (539 riadkov), '
                'bez zmeny backendových oprávnení, CSRF kontroly alebo opakovania požiadaviek.',
         odporucanie='Malé samostatné opravy a commity. Pri 424 zjednotiť oznámenie a trvalú vetu iba pri skutočnej nedostupnosti pri '
                    'otvorení; pri 425 rozpoznať konkrétnu odpoveď CSRF a zachovať ostatné 403, stabilné kódy a hlášky. Novú logiku vložiť '
                    'do malých pomocníkov. Pred mazaním pri 426 overiť všetky referencie; pri 427 overiť jazyk a E2E.',
         kedy='Pred opravami 424 a 425 v pokračovaní K84, po mapovaní endpointov a pred zásahom do dlhých súborov.',
         odpoved='Majiteľ v tomto chate nariadil bezpečne vykonať celý predložený plán podľa pravidiel Svaply a po kontrolách všetko '
                'nahrať na vetvu. Následne výslovne povolil cielenú výnimku pre minimálne prepojenie v DraftConversationDetail.tsx a '
                'messagingApi.ts: Áno, povoľujem túto cielenú výnimku. Schválené sú aj odstránenie overeného nepoužívaného kódu pri 426 '
                'a formát počtu podľa jazyka pri 427. Vlastníkom pokračovania existujúcej K84 je na pokyn majiteľa Codex.',
         datum='14. 12. 2026'),
]
