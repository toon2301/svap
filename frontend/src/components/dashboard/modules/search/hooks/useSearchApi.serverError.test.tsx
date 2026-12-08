/**
 * Vyhľadávanie na nástenke: chyba servera sa ukáže v jazyku aplikácie (nález 385, časť 5E). Server posiela text po
 * slovensky a popri ňom `error_code`; v češtine, poľštine, nemčine, maďarčine a angličtine sa dovtedy ukázal slovenský
 * text. Test beží so skutočným `LanguageProvider` a katalógmi všetkých šiestich jazykov.
 */

import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { api } from '@/lib/api';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { useSearchApi } from './useSearchApi';
import { useSearchState } from './useSearchState';
import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';

jest.unmock('@/contexts/LanguageContext');
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn() },
  endpoints: { dashboard: { search: '/dashboard/search/' } },
}));

const mockGet = api.get as jest.Mock;
const wrapper = ({ children }: PropsWithChildren) => <LanguageProvider>{children}</LanguageProvider>;

type Dictionary = Record<string, unknown>;
const DICTIONARIES: Record<string, Dictionary> = { sk, en, cs, de, pl, hu };
const LOCALES = Object.keys(DICTIONARIES);

/** Text z katalógu daného jazyka podľa kľúča `a.b.c`; chýbajúci text zhodí test. */
function text(locale: string, key: string): string {
  const value = key
    .split('.')
    .reduce<unknown>(
      (current, segment) =>
        current && typeof current === 'object' ? (current as Dictionary)[segment] : undefined,
      DICTIONARIES[locale],
    );
  if (typeof value !== 'string') throw new Error(`${locale}: chýba text ${key}`);
  return value;
}

/** Hľadá v danom jazyku a vráti chybu, ktorú hook zobrazil. */
async function searchError(locale: string, failure: unknown): Promise<string | null> {
  localStorage.setItem('appLocale', locale);
  mockGet.mockRejectedValueOnce(failure);
  const hook = renderHook(
    () => {
      const state = useSearchState();
      const search = useSearchApi({ searchState: state, user: { id: 12 } });
      return { state, search };
    },
    { wrapper },
  );
  hook.result.current.search.invalidateCache();
  act(() => hook.result.current.state.setSearchQuery('Monitoring'));
  await act(async () => hook.result.current.search.handleSearch());
  return hook.result.current.state.error;
}

const failure = (status: number, data: unknown) => ({ response: { status, data } });

beforeEach(() => {
  jest.resetAllMocks();
  localStorage.clear();
  localStorage.setItem('appLastManualOfferCountryV1', 'CZ');
  localStorage.setItem(
    'appGeoDetectionCacheV2',
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
});

describe.each(LOCALES)('jazyk %s: chyba vyhľadávania zo servera', (locale) => {
  it('neočakávaná chyba servera (500 `server_error`) sa ukáže v jazyku aplikácie', async () => {
    const error = await searchError(
      locale,
      failure(500, { error: 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.', error_code: 'server_error' }),
    );

    expect(error).toBe(text(locale, 'apiErrors.server_error'));
  });

  it('neplatný parameter (400 `search_parameter_invalid`) sa ukáže v jazyku aplikácie', async () => {
    const error = await searchError(
      locale,
      failure(400, { error: 'Neplatný parameter vyhľadávania.', error_code: 'search_parameter_invalid' }),
    );

    expect(error).toBe(text(locale, 'apiErrors.search_parameter_invalid'));
  });

  it('príliš dlhý výraz (400 `search_query_too_long`) sa ukáže s číslom z `error_params`', async () => {
    const error = await searchError(
      locale,
      failure(400, {
        error: 'Hľadaný výraz môže mať najviac 100 znakov.',
        error_code: 'search_query_too_long',
        error_params: { max: 100 },
      }),
    );

    expect(error).toBe(text(locale, 'apiErrors.search_query_too_long').replace('{max}', '100'));
  });

  it('odpoveď 429 ostáva pri pevnom texte, aj keď server poslal kód', async () => {
    const error = await searchError(
      locale,
      failure(429, { error: 'Príliš veľa požiadaviek', error_code: 'taky_kod_neexistuje' }),
    );

    expect(error).toBe(text(locale, 'search.tooManyRequests'));
  });

  it('chyba bez textu servera (`detail`, prázdne telo, správa knižnice) dá všeobecný text vyhľadávania', async () => {
    for (const data of [{ detail: 'Authentication credentials were not provided.' }, '', undefined, { error: 17 }]) {
      expect(await searchError(locale, failure(401, data))).toBe(text(locale, 'search.error'));
    }
    expect(await searchError(locale, { code: 'ERR_NETWORK', message: 'Network Error' })).toBe(
      text(locale, 'search.error'),
    );
  });
});

describe('chyba vyhľadávania bez prekladu', () => {
  it('neznámy kód a chyba bez kódu ukážu text zo servera tak, ako prišiel', async () => {
    expect(await searchError('en', failure(400, { error: 'Text zo servera', error_code: 'taky_kod_neexistuje' }))).toBe(
      'Text zo servera',
    );
    expect(await searchError('en', failure(403, { error: 'Existing server message' }))).toBe('Existing server message');
  });

  it('preklad s číslom bez `error_params` sa nepoužije: ostane text zo servera, nie text so zástupným znakom', async () => {
    const error = await searchError(
      'en',
      failure(400, { error: 'Hľadaný výraz môže mať najviac 100 znakov.', error_code: 'search_query_too_long' }),
    );

    expect(error).toBe('Hľadaný výraz môže mať najviac 100 znakov.');
  });
});
