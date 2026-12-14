# -*- coding: utf-8 -*-
"""Nové otvorené nálezy zapísané skriptom `zapis.py novy` (formát drží skript; ručne ich neupravuj bez dôvodu).

Rovnaký tvar ako `polozky_nove_k60.py`. Po oprave sa nález odstráni odtiaľto (`zapis.py hotove`) a zapíše do `zaznamy_hotove_NN.py`.
"""

from konstanty import A, EL, EM, ES, H, N, P, S_, V  # noqa: F401

NEW_ITEMS_ZAZNAMY = [
    dict(n=391, bucket=A, imp=N, eff=ES, pkg='Profil a identita',
         kratko='opätovné odoslanie verifikačného emailu prezrádza, či je email zaregistrovaný a overený (odpoveď 400 alebo 200); '
                'vetva, ktorá to mala skryť, sa nikdy nevykoná',
         what='`backend/accounts/auth_serializers.py:286-295` (`ResendVerificationSerializer.validate_email`) odmietne email, ktorý v '
              'databáze nie je, textom „Používateľ s týmto emailom neexistuje.“ Pohľad `resend_verification_view` '
              '(`backend/accounts/views/auth_registration_views.py:354-412`) potom vráti 400 s poľom `details.email`, kým pre '
              'existujúci neoverený účet vráti 200 s `email_sent: true` a pre overený 200 s `already_verified: true` (riadok 367). '
              'Odpoveď teda rozlišuje tri stavy: email nie je zaregistrovaný, je neoverený, je overený. Vetva `except '
              'User.DoesNotExist` (riadky 393 až 400) s odpoveďou „Ak tento email existuje v systéme, verifikačný email bol '
              'odoslaný.“ mala existenciu účtu skrývať, no po úspešnej validácii serializérom sa dá dosiahnuť len súbehom so zmazaním '
              'účtu. Test `accounts/test/test_auth_edges.py:43-47` (`test_resend_user_not_found`) správanie výslovne očakáva (400 pri '
              'neexistujúcom emaile). Rovnaké zisťovanie existencie účtu umožňuje už dnes registrácia („Používateľ s týmto emailom už '
              'existuje.“, `auth_serializers.py:101`) aj kontrola dostupnosti emailu (`accounts/views/email_check.py:43`: „Email už '
              'je obsadený“); koncový bod má obmedzenie počtu požiadaviek (`resend_verification_rate_limit`, '
              '`swaply/rate_limiting.py:312`). Frontend posiela opätovné odoslanie len pre email zadaný pri prihlásení '
              '(`LoginForm.tsx:115`) a pre email prihláseného používateľa (`VerifyEmailSection.tsx:92`), takže zisťovať sa dá len '
              'priamo cez API, nie cez obrazovku. Overené čítaním kódu a testu, bez reprodukcie na serveri.',
         note='NEJASNÉ. Zaradenie PO: dopad nízky, lebo rovnaký únik je už pri registrácii a pri kontrole dostupnosti emailu, takže '
              'ide skôr o dôslednosť než o novú medzeru, a koncový bod má obmedzenie počtu požiadaviek. Rozhodnutie majiteľa (R93: '
              'majiteľ sa opýta, keď príde rad na tento nález; kód sa dovtedy nemení). Možnosti: (A) ponechať správanie a zmazať '
              'nedosiahnuteľnú vetvu `except User.DoesNotExist`, ktorá klame o zámere; (B) vracať vždy tú istú odpoveď 200 „Ak tento '
              'email existuje…“ bez rozlíšenia stavov (používateľ s preklepom v emaile sa to nedozvie; `test_resend_user_not_found` '
              'sa mení); (C) nechať to na širšie rozhodnutie o ochrane pred zisťovaním existencie účtov, ktoré sa týka aj registrácie '
              'a kontroly dostupnosti emailu. Odporúčanie: A teraz (najmenší zásah, bez zmeny správania) a C pri príprave na štart. '
              'Súvisí: 385 (K70: oblasť prihlásenia a registrácie; kódy chýb tohto koncového bodu sa pridajú tam bez zmeny '
              'správania). Odhad: nízky · S.',
         dec=None, src='agent, čítanie kódu pri práci na nálezoch 385 a 390 (K70, 1. 12. 2026)'),
]
