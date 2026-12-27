/**
 * Odpoveď vyhľadávania, ktorá príde až po zmazaní histórie (strata prihlásenia alebo odhlásenie, aj v inej karte), ju
 * nesmie znova vytvoriť (nález 463). Skutočné hooky stavu a hľadania; nahradený je len prenos a jazyk.
 */
import { act, renderHook } from '@testing-library/react';
import { api } from '@/lib/api';
import { clearAllRecentSearches, removeRecentSearches } from '../recentSearchStorage';
import type { SearchResults } from '../types';
import { clearSearchResultsCache } from './searchResultsCache';
import { useSearchApi } from './useSearchApi';
import { useSearchState } from './useSearchState';

const mockTranslate = (_key: string, fallback?: string) => fallback ?? _key;
jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ searchCountry: 'SK', t: mockTranslate }),
}));
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn() }, endpoints: { dashboard: { search: '/dashboard/search/' } },
}));

const mockGet = api.get as jest.Mock;
const HISTORY_KEY = 'searchRecentResults_12';
const response: SearchResults = {
  skills: [{ id: 72, user_id: 34, category: 'Events', subcategory: 'Monitoring', description: 'Nové' }],
  users: [],
};

function harness() {
  return renderHook(() => {
    const state = useSearchState();
    const search = useSearchApi({ searchState: state, user: { id: 12, location: '', district: '' }, isActive: true });
    return { state, search };
  });
}

/** Spustí hľadanie, ktorého odpoveď test pošle až neskôr. */
function startSearch(hook: ReturnType<typeof harness>, query = 'Monitoring') {
  let finish!: () => void;
  mockGet.mockReturnValueOnce(new Promise((resolve) => {
    finish = () => resolve({ data: response, status: 200 });
  }));
  act(() => hook.result.current.state.setSearchQuery(query));
  let work!: Promise<void>;
  act(() => { work = hook.result.current.search.handleSearch(); });
  return () => act(async () => { finish(); await work; });
}

beforeEach(() => {
  jest.clearAllMocks();
  clearSearchResultsCache();
  localStorage.clear();
});

it.each([
  ['strata prihlásenia', () => clearAllRecentSearches()],
  ['odhlásenie', () => removeRecentSearches(12)],
])('odpoveď po zmazaní histórie (%s) ju neobnoví, výsledky sa ukážu', async (_nazov, zmaz) => {
  const hook = harness();
  const respond = startSearch(hook);
  zmaz();

  await respond();

  expect(localStorage.getItem(HISTORY_KEY)).toBeNull();
  expect(hook.result.current.state.results).toEqual(response);
});

it('hľadanie spustené po zmazaní históriu opäť ukladá', async () => {
  clearAllRecentSearches();
  const hook = harness();

  await startSearch(hook)();

  expect(localStorage.getItem(HISTORY_KEY)).toContain('Nové');
});
