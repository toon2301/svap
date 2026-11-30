/* eslint-disable @typescript-eslint/no-require-imports -- továrne `jest.mock` sa vykonávajú pred importmi, preto v nich `import` nejde */
import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SearchResultsPage from './page';
import { deferred, get, rawOffer, rawUser, resetPage, setQuery } from './searchPage.test-utils';
import sk from '../../../messages/sk.json';
import en from '../../../messages/en.json';

/**
 * Nález 388, tretie kolo kontroly Rabbitom na PR #351: stránka výsledkov posiela serverom aj názvy katalógu podľa jazyka
 * rozhrania. Provider jazyka štartuje so slovenčinou a až po načítaní nastaví uložený jazyk, takže pri otvorení stránky
 * v inom jazyku vzniknú dve požiadavky po sebe (bez názvov a s nimi). Staršia požiadavka sa nesmie dokončiť neskôr a prepísať
 * výsledky, chybu alebo stav načítavania novšej. Rovnako platí pri zmene hľadaného výrazu.
 */

type Slovnik = Record<string, unknown>;

/** Preklad ako v aplikácii: hodnota z katalógu podľa bodkovej cesty, inak záložný text. */
function vytvorPreklad(slovnik: Slovnik) {
  return (kluc: string, zaloha?: string): string => {
    const hodnota = kluc
      .split('.')
      .reduce<unknown>((aktualna, cast) => (aktualna && typeof aktualna === 'object' ? (aktualna as Slovnik)[cast] : undefined), slovnik);
    return typeof hodnota === 'string' ? hodnota : (zaloha ?? kluc);
  };
}

const mockPreklady = { sk: vytvorPreklad(sk), en: vytvorPreklad(en) };
let mockJazyk: keyof typeof mockPreklady = 'sk';

jest.mock('@/contexts/LanguageContext', () => {
  const mockReact = require('react');
  return {
    __esModule: true,
    LanguageProvider: ({ children }: { children: React.ReactNode }) => mockReact.createElement(mockReact.Fragment, null, children),
    useLanguage: () => ({
      locale: mockJazyk,
      setLocale: jest.fn(),
      setCountry: jest.fn(),
      searchCountry: 'SK',
      t: mockPreklady[mockJazyk],
    }),
  };
});
jest.mock('next/navigation', () => require('./searchPage.test-utils').navigationModule);
jest.mock('@/contexts/AuthContext', () => require('./searchPage.test-utils').authModule);
jest.mock('@/lib/api', () => require('./searchPage.test-utils').apiModule);
jest.mock('@/components/dashboard/modules/shared/OfferImageCarousel', () => ({
  __esModule: true, default: ({ alt }: { alt: string }) => <div role="img" aria-label={alt} />,
}));
jest.mock('@/components/dashboard/modules/shared/OfferImageGalleryLightbox', () => ({
  __esModule: true, default: () => null,
}));

type Odpoved = { data: Record<string, unknown> };

const KARTY = [
  { nazov: 'Všetko', query: 'tab=all' },
  { nazov: 'Ponuky', query: 'tab=offers' },
] as const;

beforeEach(() => {
  mockJazyk = 'sk';
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

/** Odpoveď servera s jednou ponukou „Result card <id>“ v tvare, ktorý čaká daná karta. */
function odpoved(query: string, id: number): Odpoved {
  return query === 'tab=offers'
    ? { data: { results: [rawOffer(id)], total: 1, page: 1, total_pages: 1 } }
    : { data: { users: [rawUser()], offers: [rawOffer(id)], users_count: 1, offers_count: 1, users_total_pages: 1 } };
}

/** Prvé dve volania servera vrátia ručne riadené sľuby (staršie a novšie), ďalšie by už znamenali chybu testu. */
function riadenePozadavky() {
  const starsia = deferred<Odpoved>();
  const novsia = deferred<Odpoved>();
  get.mockReset();
  get.mockReturnValueOnce(starsia.promise).mockReturnValueOnce(novsia.promise);
  return { starsia, novsia };
}

/** Prepne jazyk rozhrania na angličtinu, ako keď provider po načítaní nastaví uložený jazyk. */
function prepniNaAnglictinu(view: ReturnType<typeof render>) {
  act(() => {
    mockJazyk = 'en';
    view.rerender(<SearchResultsPage />);
  });
}

describe('stránka výsledkov: staršia požiadavka neprepíše novšiu', () => {
  it.each(KARTY)('na karte $nazov staršia odpoveď po prepnutí jazyka neprepíše výsledky novšej požiadavky', async ({ query }) => {
    resetPage(`q=loy&${query}`);
    const { starsia, novsia } = riadenePozadavky();
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    prepniNaAnglictinu(view);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));

    await act(async () => novsia.resolve(odpoved(query, 2)));
    expect(await screen.findByText('Result card 2')).toBeInTheDocument();
    await act(async () => starsia.resolve(odpoved(query, 1)));
    await act(async () => {});

    expect(screen.queryByText('Result card 1')).not.toBeInTheDocument();
    expect(screen.getByText('Result card 2')).toBeInTheDocument();
  });

  it.each(KARTY)('na karte $nazov staršia chyba nevymaže výsledky novšej požiadavky', async ({ query }) => {
    resetPage(`q=loy&${query}`);
    const { starsia, novsia } = riadenePozadavky();
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    prepniNaAnglictinu(view);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));

    await act(async () => novsia.resolve(odpoved(query, 2)));
    expect(await screen.findByText('Result card 2')).toBeInTheDocument();
    await act(async () => starsia.reject({ response: { data: { error: 'Fixture stará chyba' } } }));
    await act(async () => {});

    expect(screen.queryByText('Fixture stará chyba')).not.toBeInTheDocument();
    expect(screen.getByText('Result card 2')).toBeInTheDocument();
  });

  it.each(KARTY)('na karte $nazov staršia odpoveď nevypne načítavanie, kým beží novšia požiadavka', async ({ query }) => {
    resetPage(`q=loy&${query}`);
    const { starsia, novsia } = riadenePozadavky();
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    prepniNaAnglictinu(view);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    const nacitavam = en.search.loading;
    expect(screen.getAllByText(nacitavam).length).toBeGreaterThan(0);

    await act(async () => starsia.resolve(odpoved(query, 1)));
    await act(async () => {});

    expect(screen.queryByText('Result card 1')).not.toBeInTheDocument();
    expect(screen.getAllByText(nacitavam).length).toBeGreaterThan(0);

    await act(async () => novsia.resolve(odpoved(query, 2)));
    expect(await screen.findByText('Result card 2')).toBeInTheDocument();
    expect(screen.queryByText(nacitavam)).not.toBeInTheDocument();
  });

  it.each(KARTY)('na karte $nazov odpoveď starého výrazu neprepíše výsledky nového výrazu', async ({ query }) => {
    resetPage(`q=prvy&${query}`);
    const { starsia, novsia } = riadenePozadavky();
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    act(() => {
      setQuery(`q=druhy&${query}`);
      view.rerender(<SearchResultsPage />);
    });
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));

    await act(async () => novsia.resolve(odpoved(query, 2)));
    expect(await screen.findByText('Result card 2')).toBeInTheDocument();
    await act(async () => starsia.resolve(odpoved(query, 1)));
    await act(async () => {});

    expect(screen.queryByText('Result card 1')).not.toBeInTheDocument();
    expect(screen.getByText('Result card 2')).toBeInTheDocument();
  });

  it.each(KARTY)('na karte $nazov po vymazaní výrazu neostane načítavanie zaseknuté a neskorá odpoveď nič nezobrazí', async ({ query }) => {
    resetPage(`q=loy&${query}`);
    const pozadavka = deferred<Odpoved>();
    get.mockReset();
    get.mockReturnValueOnce(pozadavka.promise);
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    expect(view.container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

    act(() => {
      setQuery(`q=&${query}`);
      view.rerender(<SearchResultsPage />);
    });
    await act(async () => pozadavka.resolve(odpoved(query, 1)));
    await act(async () => {});

    expect(screen.queryByText('Result card 1')).not.toBeInTheDocument();
    expect(view.container.querySelectorAll('.animate-pulse').length).toBe(0);
    expect(screen.getAllByText(sk.search.emptyEnterQuery).length).toBeGreaterThan(0);
  });

  it.each(KARTY)('na karte $nazov jediná požiadavka naďalej zapíše výsledky a vypne načítavanie', async ({ query }) => {
    resetPage(`q=loy&${query}`);
    const pozadavka = deferred<Odpoved>();
    get.mockReset();
    get.mockReturnValueOnce(pozadavka.promise);
    render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    expect(screen.getAllByText(sk.search.loading).length).toBeGreaterThan(0);

    await act(async () => pozadavka.resolve(odpoved(query, 3)));

    expect(await screen.findByText('Result card 3')).toBeInTheDocument();
    expect(screen.queryByText(sk.search.loading)).not.toBeInTheDocument();
  });
});
