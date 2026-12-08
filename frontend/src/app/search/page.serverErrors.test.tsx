import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import SearchResultsPage from './page';
import { endpoints, get, resetPage } from './searchPage.test-utils';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

/** Hodnota z katalógu podľa bodkovej cesty (`apiErrors.search_query_too_long`); `undefined`, ak v ňom nie je. */
const mockLookup = (catalog: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      catalog,
    );

const mockTranslate = (key: string, fallback?: string): string => {
  const value = mockLookup(mockCatalogs[mockLocale], key);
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
  setApiErrorTranslator(null);
});

/**
 * Chyby servera na stránke výsledkov hľadania (nález 385, časť 5E): stránka čítala `data.error` sama a ukazovala vždy slovenský text zo
 * servera. Teraz ukáže preklad podľa `error_code` v jazyku rozhrania (zástupný znak `{max}` sa dosadí z `error_params`); neznámy kód alebo
 * chýbajúci parameter nechá text zo servera a odpoveď bez použiteľného textu ukáže všeobecnú hlášku, nikdy `detail` ani správu výnimky.
 * Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu (výnimka z pravidla 500 riadkov pre `page.tsx` schválená
 * v R110 (A): len dve miesta čítajúce `data.error`).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

/** Texty, ktoré server posiela vždy po slovensky. */
const SERVER = {
  tooLong: 'Hľadaný výraz môže mať najviac 100 znakov.',
  invalidParameter: 'Neplatný parameter vyhľadávania.',
  serverError: 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.',
};

const TEXTS: Record<Locale, { tooLong: string; invalidParameter: string; serverError: string; failed: string }> = {
  sk: { tooLong: 'Hľadaný výraz môže mať najviac 100 znakov.', invalidParameter: 'Neplatný parameter vyhľadávania.', serverError: 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.', failed: 'Nepodarilo sa načítať výsledky.' },
  cs: { tooLong: 'Hledaný výraz může mít nejvýše 100 znaků.', invalidParameter: 'Neplatný parametr vyhledávání.', serverError: 'Došlo k neočekávané chybě. Zkuste to znovu později.', failed: 'Výsledky se nepodařilo načíst.' },
  pl: { tooLong: 'Wyszukiwana fraza może mieć najwyżej 100 znaków.', invalidParameter: 'Nieprawidłowy parametr wyszukiwania.', serverError: 'Wystąpił nieoczekiwany błąd. Spróbuj ponownie później.', failed: 'Nie udało się załadować wyników.' },
  en: { tooLong: 'The search term can be at most 100 characters long.', invalidParameter: 'Invalid search parameter.', serverError: 'An unexpected error occurred. Please try again later.', failed: 'Could not load the results.' },
  de: { tooLong: 'Der Suchbegriff darf höchstens 100 Zeichen lang sein.', invalidParameter: 'Ungültiger Suchparameter.', serverError: 'Es ist ein unerwarteter Fehler aufgetreten. Bitte versuche es später erneut.', failed: 'Die Ergebnisse konnten nicht geladen werden.' },
  hu: { tooLong: 'A keresett kifejezés legfeljebb 100 karakter hosszú lehet.', invalidParameter: 'Érvénytelen keresési paraméter.', serverError: 'Váratlan hiba történt. Próbáld újra később.', failed: 'Nem sikerült betölteni az eredményeket.' },
};

/** Karta stránky a koncový bod, z ktorého berie výsledky: ponuky z `search`, všetko a ľudia zo `searchGlobal`. */
const KARTY: Array<[string, string]> = [
  ['offers', endpoints.search],
  ['all', endpoints.searchGlobal],
  ['users', endpoints.searchGlobal],
];

/** Prekladač chýb tak, ako ho registruje `LanguageProvider`: pre slovenčinu žiadny, inak `apiErrors.<kód>` z katalógu jazyka. */
function zaregistrujPrekladac(locale: Locale): void {
  setApiErrorTranslator(
    locale === 'sk'
      ? null
      : (code) => {
          const value = mockLookup(mockCatalogs[locale], `apiErrors.${code}`);
          return typeof value === 'string' ? value : undefined;
        },
  );
}

/** Zlyhá iba volanie daného koncového bodu; ostatné dostanú štandardné údaje z `resetPage`. */
function zlyhajNa(endpoint: string, chyba: unknown): void {
  const standard = get.getMockImplementation();
  get.mockImplementation(async (url: string, ...zvysok: unknown[]) => {
    if (url === endpoint) throw chyba;
    return standard?.(url, ...zvysok);
  });
}

/** Chyba axiosu s odpoveďou servera: stavový kód a telo. */
function odpoved(status: number, data: unknown) {
  return { response: { status, data } };
}

describe.each(LOCALES)('stránka výsledkov hľadania, chyby servera, jazyk %s (nález 385, časť 5E)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
    zaregistrujPrekladac(locale);
  });

  it.each(KARTY)('príliš dlhý výraz ukáže preklad s číslom zo servera (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(400, { error: SERVER.tooLong, error_code: 'search_query_too_long', error_params: { max: 100 } }));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].tooLong)).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(endpoint, expect.anything());
    expect(screen.queryByText(TEXTS[locale].failed)).not.toBeInTheDocument();
    // Slovenský text zo servera sa v inom jazyku neukáže; v slovenčine je to ten istý text, ktorý práve vidno.
    if (locale !== 'sk') expect(screen.queryByText(SERVER.tooLong)).not.toBeInTheDocument();
  });

  it.each(KARTY)('neplatný parameter vyhľadávania ukáže preklad (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(400, { error: SERVER.invalidParameter, error_code: 'search_parameter_invalid' }));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].invalidParameter)).toBeInTheDocument();
    if (locale !== 'sk') expect(screen.queryByText(SERVER.invalidParameter)).not.toBeInTheDocument();
  });

  it.each(KARTY)('neočakávaná chyba servera (500) ukáže preklad (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(500, { error: SERVER.serverError, error_code: 'server_error' }));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].serverError)).toBeInTheDocument();
    if (locale !== 'sk') expect(screen.queryByText(SERVER.serverError)).not.toBeInTheDocument();
  });

  it.each(KARTY)('bez parametra `max` ostane text zo servera, nikdy text so zástupným znakom (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(400, { error: SERVER.tooLong, error_code: 'search_query_too_long' }));
    render(<SearchResultsPage />);

    expect(await screen.findByText(SERVER.tooLong)).toBeInTheDocument();
    expect(screen.queryByText(/\{max\}/)).not.toBeInTheDocument();
  });

  it.each(KARTY)('neznámy kód chyby ukáže text zo servera bez zmeny (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(409, { error: 'Fixture server error', error_code: 'fixture_unknown_code' }));
    render(<SearchResultsPage />);

    expect(await screen.findByText('Fixture server error')).toBeInTheDocument();
    expect(screen.queryByText(TEXTS[locale].failed)).not.toBeInTheDocument();
  });

  it.each(KARTY)('chyba bez kódu ukáže text zo servera bez zmeny (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(400, { error: 'Fixture server error' }));
    render(<SearchResultsPage />);

    expect(await screen.findByText('Fixture server error')).toBeInTheDocument();
    expect(screen.queryByText(TEXTS[locale].failed)).not.toBeInTheDocument();
  });

  it.each([
    ['prázdny text', ''],
    ['text z medzier', '   '],
    ['číslo', 42],
    ['pole', ['Fixture server error']],
    ['null', null],
  ])('%s v poli `error` ukáže všeobecnú hlášku, nie `detail` (karta offers)', async (_popis, error) => {
    resetPage('q=logo&tab=offers');
    zlyhajNa(endpoints.search, odpoved(500, { error, error_code: 'server_error', detail: 'Fixture private detail' }));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].failed)).toBeInTheDocument();
    expect(screen.queryByText('Fixture private detail')).not.toBeInTheDocument();
    expect(screen.queryByText(TEXTS[locale].serverError)).not.toBeInTheDocument();
  });

  it.each(KARTY)('odpoveď brány s HTML telom ukáže všeobecnú hlášku (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, odpoved(502, '<html><body>Fixture bad gateway</body></html>'));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].failed)).toBeInTheDocument();
    expect(screen.queryByText(/Fixture bad gateway/)).not.toBeInTheDocument();
  });

  it.each(KARTY)('výpadok siete bez odpovede servera ukáže všeobecnú hlášku, nie anglickú správu výnimky (karta %s)', async (tab, endpoint) => {
    resetPage(`q=logo&tab=${tab}`);
    zlyhajNa(endpoint, Object.assign(new Error('Fixture Network Error'), { isAxiosError: true }));
    render(<SearchResultsPage />);

    expect(await screen.findByText(TEXTS[locale].failed)).toBeInTheDocument();
    expect(screen.queryByText(/Fixture Network Error/)).not.toBeInTheDocument();
  });
});
