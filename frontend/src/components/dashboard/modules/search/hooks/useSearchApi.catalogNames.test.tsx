import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { api } from '@/lib/api';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { useSearchApi } from './useSearchApi';
import { useSearchState } from './useSearchState';

jest.unmock('@/contexts/LanguageContext');
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn() },
  endpoints: { dashboard: { search: '/dashboard/search/' } },
}));

/**
 * Nález 386 (R90): pri jazyku rozhrania iným než slovenčina pošle hľadanie k textu aj uložené názvy kategórií a podkategórií,
 * ktorých preklad hľadaný text obsahuje. Text `q` ostáva nezmenený (server ho rozdelí na slová), názvy idú osobitným parametrom
 * `catalog_names`, ktorý server porovná len s poľami kategórie a podkategórie.
 */

const mockGet = api.get as jest.Mock;
const wrapper = ({ children }: PropsWithChildren) => <LanguageProvider>{children}</LanguageProvider>;

function harness() {
  const hook = renderHook(() => {
    const state = useSearchState();
    const search = useSearchApi({ searchState: state, user: { id: 12 } });
    return { state, search, language: useLanguage() };
  }, { wrapper });
  hook.result.current.search.invalidateCache();
  return hook;
}

type Harness = ReturnType<typeof harness>;

async function search(hook: Harness, query: string) {
  act(() => hook.result.current.state.setSearchQuery(query));
  await act(async () => hook.result.current.search.handleSearch());
}

function paramsOfCall(index: number): Record<string, string> {
  return mockGet.mock.calls[index][1].params as Record<string, string>;
}

describe('hľadanie podľa preloženého názvu kategórie a podkategórie', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    localStorage.setItem('appLastManualOfferCountryV1', 'CZ');
    localStorage.setItem('appGeoDetectionCacheV2', JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
    mockGet.mockResolvedValue({ data: { skills: [], users: [] }, status: 200 });
  });

  it('v angličtine pošle uložený názov podkategórie osobitným parametrom a hľadaný text nezmení', async () => {
    localStorage.setItem('appLocale', 'en');
    const hook = harness();

    await search(hook, 'loy');

    expect(mockGet).toHaveBeenCalledTimes(1);
    const params = paramsOfCall(0);
    expect(params.q).toBe('loy');
    const names: string[] = JSON.parse(params.catalog_names);
    expect(names).toContain('Věrnostné programy');
    expect(names).not.toContain('Vernostné programy');
    expect(names.length).toBeLessThanOrEqual(60);
  });

  it('v slovenčine parameter s názvami katalógu neposiela', async () => {
    localStorage.setItem('appLocale', 'sk');
    const hook = harness();

    await search(hook, 'vernostne');

    expect(paramsOfCall(0)).not.toHaveProperty('catalog_names');
    expect(paramsOfCall(0).q).toBe('vernostne');
  });

  it('v angličtine bez zhody v katalógu parameter neposiela', async () => {
    localStorage.setItem('appLocale', 'en');
    const hook = harness();

    await search(hook, 'zzzzqq');

    expect(paramsOfCall(0)).not.toHaveProperty('catalog_names');
  });

  it('slovenský výraz funguje aj v angličtine: hľadaný text ostáva nezmenený, názvy sa pridajú len pri zhode prekladu', async () => {
    localStorage.setItem('appLocale', 'en');
    const hook = harness();

    await search(hook, 'vernostne');

    expect(paramsOfCall(0).q).toBe('vernostne');
    expect(paramsOfCall(0)).not.toHaveProperty('catalog_names');
  });

  it('po zmene jazyka na slovenčinu ďalší dopyt s rovnakým textom už názvy neposiela', async () => {
    localStorage.setItem('appLocale', 'en');
    const hook = harness();
    await search(hook, 'loy');
    expect(paramsOfCall(0)).toHaveProperty('catalog_names');

    act(() => hook.result.current.language.setLocale('sk'));
    await search(hook, 'loy');

    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(paramsOfCall(1)).not.toHaveProperty('catalog_names');
    expect(paramsOfCall(1).q).toBe('loy');
  });
});
