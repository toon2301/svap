import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import SearchResultsPage from './page';
import { endpoints, get, pageState, rawOffer, rawUser, resetPage } from './searchPage.test-utils';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', country: null, t: mockTranslate, setLocale: jest.fn(), setCountry: jest.fn() }),
}));
jest.mock('next/navigation', () => jest.requireActual('./searchPage.test-utils').navigationModule);
jest.mock('@/contexts/AuthContext', () => jest.requireActual('./searchPage.test-utils').authModule);
jest.mock('@/lib/api', () => jest.requireActual('./searchPage.test-utils').apiModule);
jest.mock('@/components/dashboard/modules/shared/OfferImageCarousel', () => ({
  __esModule: true,
  default: ({ alt }: { alt: string }) => <div role="img" aria-label={alt} />,
}));
jest.mock('@/components/dashboard/modules/shared/OfferImageGalleryLightbox', () => ({ __esModule: true, default: () => null }));

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  mockLocale = 'sk';
});

/**
 * Stránka výsledkov hľadania v šiestich jazykoch (nález 176): karty „Všetko“, „Ľudia“ a „Ponuky“, tlačidlá „Zobraziť viac ľudí“ a „Zobraziť viac
 * ponúk“, prázdny zoznam ponúk, náhradné meno autora a všeobecná hláška pri zlyhaní načítania boli pevne po slovensky. Očakávané texty sú zapísané
 * výslovne pre každý jazyk, nie odvodené z kódu (výnimka z pravidla 500 riadkov schválená v R85 (ii) výhradne v rámci nálezu 176).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const TEXTS: Record<Locale, { all: string; people: string; offers: string; morePeople: string; moreOffers: string; noOffers: string; failed: string; user: string }> = {
  sk: { all: 'Všetko', people: 'Ľudia', offers: 'Ponuky', morePeople: 'Zobraziť viac ľudí', moreOffers: 'Zobraziť viac ponúk', noOffers: 'Žiadne ponuky.', failed: 'Nepodarilo sa načítať výsledky.', user: 'Používateľ' },
  cs: { all: 'Vše', people: 'Lidé', offers: 'Nabídky', morePeople: 'Zobrazit více lidí', moreOffers: 'Zobrazit více nabídek', noOffers: 'Žádné nabídky.', failed: 'Výsledky se nepodařilo načíst.', user: 'Uživatel' },
  pl: { all: 'Wszystko', people: 'Ludzie', offers: 'Oferty', morePeople: 'Pokaż więcej osób', moreOffers: 'Pokaż więcej ofert', noOffers: 'Brak ofert.', failed: 'Nie udało się załadować wyników.', user: 'Użytkownik' },
  en: { all: 'All', people: 'People', offers: 'Offers', morePeople: 'Show more people', moreOffers: 'Show more offers', noOffers: 'No offers.', failed: 'Could not load the results.', user: 'User' },
  de: { all: 'Alle', people: 'Personen', offers: 'Angebote', morePeople: 'Mehr Personen anzeigen', moreOffers: 'Mehr Angebote anzeigen', noOffers: 'Keine Angebote.', failed: 'Die Ergebnisse konnten nicht geladen werden.', user: 'Nutzer' },
  hu: { all: 'Mind', people: 'Emberek', offers: 'Ajánlatok', morePeople: 'Több ember megjelenítése', moreOffers: 'További ajánlatok megjelenítése', noOffers: 'Nincsenek ajánlatok.', failed: 'Nem sikerült betölteni az eredményeket.', user: 'Felhasználó' },
};

describe.each(LOCALES)('stránka výsledkov hľadania, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  it('karty Všetko, Ľudia a Ponuky majú názov v jazyku rozhrania', async () => {
    resetPage('q=logo&tab=all');
    render(<SearchResultsPage />);

    for (const name of [TEXTS[locale].all, TEXTS[locale].people, TEXTS[locale].offers]) {
      expect(await screen.findByRole('button', { name, exact: true })).toBeInTheDocument();
    }
  });

  it('nadpis sekcie ponúk v karte Všetko je v jazyku rozhrania', async () => {
    resetPage('q=logo&tab=all');
    render(<SearchResultsPage />);

    expect(await screen.findByRole('heading', { level: 2, name: TEXTS[locale].offers })).toBeInTheDocument();
  });

  it('pri veľa výsledkoch ukáže tlačidlá „Zobraziť viac ľudí“ a „Zobraziť viac ponúk“ v jazyku rozhrania', async () => {
    resetPage('q=logo&tab=all');
    pageState.global = {
      users: Array.from({ length: 6 }, (_, i) => rawUser(300 + i)),
      offers: Array.from({ length: 10 }, (_, i) => rawOffer(400 + i)),
      users_count: 6,
      offers_count: 10,
      users_total_pages: 1,
    };
    render(<SearchResultsPage />);

    expect(await screen.findByRole('button', { name: TEXTS[locale].morePeople })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: TEXTS[locale].moreOffers })).toBeInTheDocument();
  });

  it('bez ponúk ukáže text „Žiadne ponuky.“ v jazyku rozhrania', async () => {
    resetPage('q=logo&tab=all');
    pageState.global = { users: [rawUser()], offers: [], users_count: 1, offers_count: 0, users_total_pages: 1 };
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].noOffers)).toBeInTheDocument();
  });

  it('autor ponuky bez mena sa zobrazí ako náhradné meno v jazyku rozhrania', async () => {
    resetPage('q=logo&tab=all');
    pageState.global = { users: [rawUser()], offers: [rawOffer(7, { user_display_name: '' })], users_count: 1, offers_count: 1, users_total_pages: 1 };
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].user)).toBeInTheDocument();
  });

  it.each(['all', 'offers'])('zlyhanie načítania bez textu zo servera ukáže všeobecnú hlášku v jazyku rozhrania (karta %s)', async (tab) => {
    resetPage(`q=logo&tab=${tab}`);
    get.mockRejectedValueOnce(new Error('Fixture private detail'));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].failed)).toBeInTheDocument();
    expect(screen.queryByText('Fixture private detail')).not.toBeInTheDocument();
  });

  it('text chyby zo servera sa ukáže bez zmeny a všeobecná hláška sa nepridá', async () => {
    resetPage('q=logo&tab=offers');
    get.mockRejectedValueOnce({ response: { data: { error: 'Fixture server error' } } });
    render(<SearchResultsPage />);

    expect(await screen.findByText('Fixture server error')).toBeInTheDocument();
    await waitFor(() => expect(get).toHaveBeenCalledWith(endpoints.search, expect.anything()));
    expect(screen.queryByText(TEXTS[locale].failed)).not.toBeInTheDocument();
  });
});
