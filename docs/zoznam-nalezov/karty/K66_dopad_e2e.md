# K66: dopad zmien textov na E2E (nálezy 176, 175, 382 a 383)

Zistené 29. 11. 2026 (agent, vetva K66) len čítaním `frontend/e2e/**` (patrí Codexovi; nič sa tam nemenilo). Vo vetve K66 sa slovenské kópie v češtine, poľštine, angličtine, nemčine a maďarčine nahradili prekladmi a pevné slovenské texty sa presunuli do `messages/*.json`; špecifikácia, ktorá hľadá starý slovenský text v inom jazyku, tam zlyhá. V slovenčine sa texty nezmenili okrem pár miest (hviezdičky, odznaky, štítky filtrov, záložný „Loading...“) a žiadny z nich sa v `frontend/e2e` nenachádza.

## 1. Treba upraviť (špecifikácia beží v inom jazyku než sk)

| špecifikácia (riadky) | čo hľadá | nový text podľa jazyka |
| --- | --- | --- |
| `offer-card-translations.spec.ts` (63; jazyky pl, cs) | tlačidlo „Otočiť“ (`profile.flipCard`) | cs „Otočit“, pl „Obróć“ |
| `offer-card-review-translations.spec.ts` (82, 85, 109; jazyky sk, cs, en, de, pl, hu) | tlačidlo „Pridať recenziu“ (`reviews.addReview`) a „Otočiť“ (`profile.flipCard`) | Pridať recenziu: cs „Přidat recenzi“, pl „Dodaj opinię“, en „Add review“, de „Bewertung hinzufügen“, hu „Értékelés hozzáadása“; Otočiť: cs „Otočit“, pl „Obróć“, en „Flip“, de „Umdrehen“, hu „Megfordítás“ |

Odporúčanie: hľadať názov podľa jazyka z tabuľky (alebo z `messages/<jazyk>.json`, kľúče `profile.flipCard` a `reviews.addReview`), nie pevný slovenský text. `mobile-language-header.spec.ts` číta texty priamo z `messages/*.json`, preto sa prispôsobí samo.

## 2. Môže zlyhať podľa zistenia jazyka

`reset-password-colors.spec.ts` (riadok 28: nadpis „Zmena hesla“) otvára stránku `/reset-password/...` s prázdnym uloženým stavom. Stránka zmeny hesla bola dosiaľ vždy po slovensky, teraz ukáže jazyk rozhrania (kľúč `auth.resetTitle`). Bez uloženého výberu jazyka ho určí poloha podľa IP adresy (`ipapi.co`) alebo jazyk prehliadača; Playwright má predvolene `en-US`, takže pri zlyhaní zistenia polohy by stránka bola po anglicky („Change password“). Odporúčanie: pred otvorením stránky uložiť `appLocale = sk` (init skript, ako to robia iné špecifikácie).

## 3. Dotknuté len ak by špecifikácia bežala v inom jazyku než sk

Ostatné špecifikácie ukladajú `appLocale = sk` alebo sa spoliehajú na slovenčinu zo zistenia polohy (väčšina ich ďalších textov je slovenská, takže by v inom jazyku zlyhali aj skôr). Text, ktorý obsahujú, sa v slovenčine nezmenil; v ostatných jazykoch sa zobrazuje preklad namiesto dovtedajšieho slovenského textu (pevného v kóde alebo kópie v jazykovom súbore). Jazyky sú cs, pl, en, de a hu, ak nie je uvedené inak.

| súbor E2E | kľúč („starý slovenský text“) |
| --- | --- |
| `dashboard-history-navigation.spec.ts` | `appError.home` („Domov“); `common.back` („Späť“); `messages.title` („Správy“); `navigation.mobileSearch` („Hľadať“); `requests.title` („Spolupráce“); `search.back` („Späť“) [cs, pl, de] |
| `dashboard-main-identity.spec.ts` | `appError.home` („Domov“); `common.back` („Späť“); `messages.title` („Správy“); `navigation.mobileSearch` („Hľadať“); `navigation.notifications` („Upozornenia“); `requests.title` („Spolupráce“); `search.back` („Späť“) [cs, pl, de] |
| `diagnostics-tests/feed-comments-control.ts` | `common.error` („Chyba“) [pl, en, de, hu] |
| `diagnostics-tests/feed-comments-page.ts` | `reviews.submit` („Pridať“) [cs] |
| `diagnostics-tests/feed-comments.scenario.ts` | `common.error` („Chyba“) [pl, en, de, hu] |
| `diagnostics-tests/notification-category-page.ts` | `navigation.notifications` („Upozornenia“) |
| `diagnostics-tests/notification-category.scenario.ts` | `search.offerTypeAll` („Všetko“) [cs]; `search.tabAll` („Všetko“) |
| `diagnostics-tests/notification-preferences.check.ts` | `common.error` („Chyba“) [pl, en, de, hu] |
| `diagnostics-tests/peer-conversation.check.ts` | `profile.sectionsAria` („Sekcie profilu“) |
| `diagnostics-tests/safe-run-report.ts` | `search.recentResult` („Výsledok“) [cs, pl] |
| `favorites-open-profile.spec.ts` | `common.back` („Späť“); `profile.fullName` („Meno“); `reviews.name` („Meno“) [cs, en]; `search.back` („Späť“) [cs, pl, de]; `skills.message` („Správa“) [cs, pl] |
| `feed-post-detail.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `messages-peer-profile.spec.ts` | `common.back` („Späť“); `messages.title` („Správy“); `navigation.mobileSearch` („Hľadať“); `profile.fullName` („Meno“); `profile.sectionsAria` („Sekcie profilu“); `requests.openProfile` („Otvoriť profil“) [cs, pl]; `requests.userFallback` („Používateľ“); `reviews.name` („Meno“) [cs, en]; `search.back` („Späť“) [cs, pl, de]; `skills.message` („Správa“) [cs, pl] |
| `mobile-language-header.spec.ts` | `rightSidebar.close` („Zatvoriť“) |
| `mobile-settings-navigation.spec.ts` | `common.back` („Späť“); `navigation.notifications` („Upozornenia“); `rightSidebar.close` („Zatvoriť“); `search.back` („Späť“) [cs, pl, de] |
| `mobile-settings-offer-watch-motion.spec.ts` | `common.back` („Späť“); `rightSidebar.close` („Zatvoriť“); `search.back` („Späť“) [cs, pl, de] |
| `notification-category.playwright.config.ts` | `common.error` („Chyba“) [pl, en, de, hu] |
| `notification-click.spec.ts` | `common.back` („Späť“); `navigation.notifications` („Upozornenia“); `search.back` („Späť“) [cs, pl, de] |
| `notifications-foreground-resync.spec.ts` | `navigation.notifications` („Upozornenia“) |
| `notifications-infinite-scroll.spec.ts` | `navigation.notifications` („Upozornenia“) |
| `notifications-panel-scroll.spec.ts` | `navigation.notifications` („Upozornenia“) |
| `offer-card-review-translations.spec.ts` | `profile.flipCard` („Otočiť“); `reviews.addReview` („Pridať recenziu“); `reviews.submit` („Pridať“) [cs] |
| `offer-card-translations.spec.ts` | `profile.flipCard` („Otočiť“) |
| `offer-reviews-back.spec.ts` | `common.back` („Späť“); `reviews.addReview` („Pridať recenziu“); `reviews.heading` („Recenzie“) [cs, en]; `reviews.reviews` („Recenzie“) [cs, en]; `reviews.submit` („Pridať“) [cs]; `reviews.title` („Recenzie“) [cs, en]; `search.back` („Späť“) [cs, pl, de]; `search.profileBadge` („PROFIL“) [en] |
| `offer-watch-card-actions.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `offer-watch-mobile-results-return.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `offer-watch-results-handoff.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de]; `skills.edit` („Upraviť“) [cs, pl] |
| `offer-watch-zero-prices.spec.ts` | `reviews.priceFrom` („Cena od“) [en]; `skills.edit` („Upraviť“) [cs, pl] |
| `portfolio-detail-back.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `profile-block-back-home.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `profile-entry-scroll.spec.ts` | `appError.home` („Domov“) |
| `profile-error-back-home.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `reset-password-colors.spec.ts` | `auth.resetTitle` („Zmena hesla“) |
| `search-cache-revalidation.spec.ts` | `rightSidebar.close` („Zatvoriť“); `search.clearSearch` („Vyčistiť vyhľadávanie“) [cs, pl, de]; `search.labelOffer` („PONÚKAM“); `search.labelSeeking` („HĽADÁM“); `search.loadingResults` („Načítavam výsledky...“) [cs]; `search.viewAll` („Zobraziť všetko“) |
| `search-country-scroll.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de] |
| `search-diagnostics.spec.ts` | `navigation.mobileSearch` („Hľadať“) |
| `search-mobile-cards.spec.ts` | `common.back` („Späť“); `navigation.mobileSearch` („Hľadať“); `profile.flipCard` („Otočiť“); `search.back` („Späť“) [cs, pl, de]; `search.viewAll` („Zobraziť všetko“) |
| `search-panel-return.spec.ts` | `common.back` („Späť“); `navigation.mobileSearch` („Hľadať“); `search.back` („Späť“) [cs, pl, de]; `search.viewAll` („Zobraziť všetko“) |
| `search-preview-tab-top.spec.ts` | `search.showMoreOffers` („Zobraziť viac ponúk“); `search.showMorePeople` („Zobraziť viac ľudí“) |
| `search-to-offer-watches.spec.ts` | `common.back` („Späť“); `search.back` („Späť“) [cs, pl, de]; `search.viewAll` („Zobraziť všetko“) |
| `sharing-from-profile.spec.ts` | `search.filter` („Filter“) [cs, pl, hu] |
| `support/dashboard.ts` | `appError.home` („Domov“); `common.back` („Späť“); `messages.title` („Správy“); `navigation.mobileSearch` („Hľadať“); `navigation.notifications` („Upozornenia“); `requests.title` („Spolupráce“); `search.back` („Späť“) [cs, pl, de] |
| `support/favorite-profile.ts` | `profile.fullName` („Meno“); `reviews.name` („Meno“) [cs, en] |
| `support/feed-comments-ui.ts` | `reviews.submit` („Pridať“) [cs] |
| `support/feed.ts` | `search.filter` („Filter“) [cs, pl, hu] |
| `support/offer-watch-card-actions.ts` | `profile.flipCard` („Otočiť“) |
| `support/page-activity.ts` | `skills.charsSuffix` („znakov“) |
| `support/refreshStorageState.ts` | `common.error` („Chyba“) [pl, en, de, hu] |
| `support/search-country-scroll.ts` | `navigation.mobileSearch` („Hľadať“) |
| `support/search-mobile-cards.ts` | `profile.flipCard` („Otočiť“); `reviews.addReview` („Pridať recenziu“); `reviews.submit` („Pridať“) [cs]; `search.offerTypeSeeking` („Hľadám“); `skills.edit` („Upraviť“) [cs, pl]; `skills.message` („Správa“) [cs, pl] |
| `support/search-panel-matching.ts` | `search.filter` („Filter“) [cs, pl, hu]; `search.labelOffer` („PONÚKAM“); `search.labelSeeking` („HĽADÁM“); `search.offerTypeAll` („Všetko“) [cs]; `search.offerTypeSeeking` („Hľadám“); `search.tabAll` („Všetko“); `search.viewAll` („Zobraziť všetko“) |
| `support/search-settled.ts` | `search.tabPeople` („Ľudia“) |

## 4. Nové znenie kľúčov z tabuľky 3

| kľúč | cs | pl | en | de | hu |
| --- | --- | --- | --- | --- | --- |
| `appError.home` | Domů | Strona główna | Home | Startseite | Főoldal |
| `auth.resetTitle` | Změna hesla | Zmiana hasła | Change password | Passwort ändern | Jelszó módosítása |
| `common.back` | Zpět | Wstecz | Back | Zurück | Vissza |
| `common.error` | Chyba | Błąd | Error | Fehler | Hiba |
| `messages.title` | Zprávy | Wiadomości | Messages | Nachrichten | Üzenetek |
| `navigation.mobileSearch` | Hledat | Szukaj | Search | Suchen | Keresés |
| `navigation.notifications` | Upozornění | Powiadomienia | Notifications | Benachrichtigungen | Értesítések |
| `profile.flipCard` | Otočit | Obróć | Flip | Umdrehen | Megfordítás |
| `profile.fullName` | Jméno | Imię i nazwisko | Name | Name | Név |
| `profile.sectionsAria` | Sekce profilu | Sekcje profilu | Profile sections | Profilbereiche | Profil szakaszai |
| `requests.openProfile` | Otevřít profil | Otwórz profil | Open profile | Profil öffnen | Profil megnyitása |
| `requests.title` | Žádosti | Prośby | Requests | Anfragen | Kérések |
| `requests.userFallback` | Uživatel | Użytkownik | User | Nutzer | Felhasználó |
| `reviews.addReview` | Přidat recenzi | Dodaj opinię | Add review | Bewertung hinzufügen | Értékelés hozzáadása |
| `reviews.heading` | Recenze | Opinie | Reviews | Bewertungen | Értékelések |
| `reviews.name` | Jméno | Imię | Name | Name | Név |
| `reviews.priceFrom` | Cena od | Cena od | Price from | Preis ab | Ár ettől |
| `reviews.reviews` | Recenze | Opinie | Reviews | Bewertungen | Értékelések |
| `reviews.submit` | Přidat | Dodaj | Add | Hinzufügen | Küldés |
| `reviews.title` | Recenze | Opinie | Reviews | Bewertungen | Értékelések |
| `rightSidebar.close` | Zavřít | Zamknij | Close | Schließen | Bezárás |
| `search.back` | Zpět | Wstecz | Back | Zurück | Vissza |
| `search.clearSearch` | Vymazat vyhledávání | Wyczyść wyszukiwanie | Clear search | Suche löschen | Keresés törlése |
| `search.filter` | Filtr | Filtr | Filter | Filter | Szűrő |
| `search.labelOffer` | NABÍZÍM | OFERUJĘ | OFFER | ANGEBOTEN | KÍNÁLOK |
| `search.labelSeeking` | HLEDÁM | SZUKAM | SEEKING | GESUCHT | KERESEK |
| `search.loadingResults` | Načítám výsledky... | Ładowanie wyników... | Loading results... | Ergebnisse werden geladen... | Eredmények betöltése... |
| `search.offerTypeAll` | Vše | Wszystkie | All | Alle | Összes |
| `search.offerTypeSeeking` | Hledám | Szukam | I am seeking | Ich suche | Keresek |
| `search.profileBadge` | PROFIL | PROFIL | PROFILE | PROFIL | PROFIL |
| `search.recentResult` | Výsledek | Wynik | Result | Ergebnis | Eredmény |
| `search.showMoreOffers` | Zobrazit více nabídek | Pokaż więcej ofert | Show more offers | Mehr Angebote anzeigen | További ajánlatok megjelenítése |
| `search.showMorePeople` | Zobrazit více lidí | Pokaż więcej osób | Show more people | Mehr Personen anzeigen | Több ember megjelenítése |
| `search.tabAll` | Vše | Wszystko | All | Alle | Mind |
| `search.tabPeople` | Lidé | Ludzie | People | Personen | Emberek |
| `search.viewAll` | Zobrazit vše | Pokaż wszystko | Show all | Alle anzeigen | Összes megjelenítése |
| `skills.charsSuffix` | znaků | znaków | chars | Zeichen | karakter |
| `skills.edit` | Upravit | Edytuj | Edit | Bearbeiten | Szerkesztés |
| `skills.message` | Zpráva | Wiadomość | Message | Nachricht | Üzenet |

Zdroj: skript (v kópii mimo repozitára) porovnal `messages/*.json` v základnom commite (`main` `fc66a41f`) a teraz a pridané volania `t(kľúč, slovenský text)` v kóde (pevný slovenský text, ktorý sa dosiaľ ukazoval v každom jazyku), a hľadal presnú zhodu starého textu v súboroch E2E (texty kratšie než 4 znaky sa nehľadali). Je to horný odhad: špecifikácia je dotknutá, len ak beží v jazyku, v ktorom sa text zmenil.
