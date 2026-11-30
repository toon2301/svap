/* eslint-disable @typescript-eslint/no-require-imports -- továrne `jest.mock` sa vykonávajú pred importmi, preto v nich `import` nejde */
import React from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SearchResultsPage from './page';
import { endpoints, get, resetPage, setQuery } from './searchPage.test-utils';
import sk from '../../../messages/sk.json';
import cs from '../../../messages/cs.json';
import en from '../../../messages/en.json';
import de from '../../../messages/de.json';

/**
 * Nález 388 (rozhodnutie R92): stránka výsledkov `/search` hľadá podľa preloženého názvu kategórie a podkategórie rovnako ako
 * panel hľadania (nález 386). Test vykreslí skutočnú stránku so skutočnými katalógmi preložených názvov a overí parameter
 * `catalog_names`, ktorý dostane `/auth/search/` (karta Ponuky) aj `/auth/search/global/` (karty Všetko a Ľudia).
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

// Každý jazyk má vlastnú funkciu prekladu (rovnako ako v aplikácii), lebo pomocník si pamätá katalóg podľa jej identity.
const mockPreklady = { sk: vytvorPreklad(sk), cs: vytvorPreklad(cs), en: vytvorPreklad(en), de: vytvorPreklad(de) };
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

const STORED_LOYALTY = 'Věrnostné programy';
const DISPLAYED_LOYALTY = 'Vernostné programy';

beforeEach(() => {
  mockJazyk = 'sk';
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

/** Parametre posledného volania daného servera. */
function parametreVolania(koncovyBod: string): Record<string, unknown> {
  const volania = get.mock.calls.filter(([url]) => url === koncovyBod);
  expect(volania.length).toBeGreaterThan(0);
  return (volania[volania.length - 1][1] as { params: Record<string, unknown> }).params;
}

/** Uložené názvy katalógu z parametra `catalog_names` posledného volania daného servera. */
function nazvyVolania(koncovyBod: string): string[] {
  return JSON.parse(String(parametreVolania(koncovyBod).catalog_names));
}

const KARTY = [
  { nazov: 'Všetko', query: 'tab=all', koncovyBod: () => endpoints.searchGlobal },
  { nazov: 'Ponuky', query: 'tab=offers', koncovyBod: () => endpoints.search },
] as const;

describe('stránka výsledkov hľadá aj podľa preloženého názvu kategórie a podkategórie', () => {
  it.each(KARTY)('v angličtine pošle na karte $nazov uložené názvy katalógu a hľadaný text nezmení', async ({ query, koncovyBod }) => {
    mockJazyk = 'en';
    resetPage(`q=loy&${query}`);

    render(<SearchResultsPage />);

    await waitFor(() => expect(get).toHaveBeenCalled());
    const nazvy = nazvyVolania(koncovyBod());
    expect(nazvy).toContain(STORED_LOYALTY);
    expect(nazvy).not.toContain(DISPLAYED_LOYALTY);
    expect(nazvy.length).toBeLessThanOrEqual(60);
    expect(parametreVolania(koncovyBod()).q).toBe('loy');
  });

  it.each(KARTY)('v slovenčine na karte $nazov neposiela žiadne názvy katalógu', async ({ query, koncovyBod }) => {
    resetPage(`q=vernostne&${query}`);

    render(<SearchResultsPage />);

    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(parametreVolania(koncovyBod()).catalog_names).toBeUndefined();
    expect(parametreVolania(koncovyBod()).q).toBe('vernostne');
  });

  it.each([
    ['cs', 'vern'],
    ['de', 'treue'],
  ] as const)('v jazyku %s nájde uložený názov podľa výrazu %s z jeho prekladu', async (jazyk, hladany) => {
    mockJazyk = jazyk;
    resetPage(`q=${hladany}&tab=offers`);

    render(<SearchResultsPage />);

    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(nazvyVolania(endpoints.search)).toContain(STORED_LOYALTY);
  });

  it.each(KARTY)('viac slov v ľubovoľnom poradí na karte $nazov nájde ten istý názov', async ({ query, koncovyBod }) => {
    mockJazyk = 'en';
    for (const hladany of ['loyalty%20prog', 'prog%20loyalty']) {
      resetPage(`q=${hladany}&${query}`);
      const view = render(<SearchResultsPage />);
      await waitFor(() => expect(get).toHaveBeenCalled());
      expect(nazvyVolania(koncovyBod())).toContain(STORED_LOYALTY);
      view.unmount();
    }
  });

  it.each(KARTY)('príliš krátky alebo všeobecný výraz na karte $nazov nepridá žiadne názvy', async ({ query, koncovyBod }) => {
    mockJazyk = 'en';
    for (const hladany of ['lo', 'pro', 'loyalty%20xyz']) {
      resetPage(`q=${hladany}&${query}`);
      const view = render(<SearchResultsPage />);
      await waitFor(() => expect(get).toHaveBeenCalled());
      expect(parametreVolania(koncovyBod()).catalog_names).toBeUndefined();
      view.unmount();
    }
  });

  it.each(KARTY)('po zmene hľadaného výrazu na karte $nazov sa nepošlú názvy starého výrazu', async ({ query, koncovyBod }) => {
    mockJazyk = 'en';
    resetPage(`q=loy&${query}`);
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(nazvyVolania(koncovyBod())).toContain(STORED_LOYALTY));

    act(() => {
      setQuery(`q=zzzz&${query}`);
      view.rerender(<SearchResultsPage />);
    });

    await waitFor(() => expect(parametreVolania(koncovyBod()).q).toBe('zzzz'));
    expect(parametreVolania(koncovyBod()).catalog_names).toBeUndefined();
  });

  it.each(KARTY)('po prepnutí jazyka zo slovenčiny na angličtinu na karte $nazov vyhľadá aj podľa názvov', async ({ query, koncovyBod }) => {
    resetPage(`q=loy&${query}`);
    const view = render(<SearchResultsPage />);
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(parametreVolania(koncovyBod()).catalog_names).toBeUndefined();

    act(() => {
      mockJazyk = 'en';
      view.rerender(<SearchResultsPage />);
    });

    await waitFor(() => expect(nazvyVolania(koncovyBod())).toContain(STORED_LOYALTY));
  });
});
