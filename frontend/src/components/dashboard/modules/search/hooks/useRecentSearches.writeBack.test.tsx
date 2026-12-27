import { act, renderHook } from '@testing-library/react';
import { api } from '@/lib/api';
import type { User } from '@/types';
import { invalidateUserProfileCache, setUserProfileToCache } from '../../profile/profileUserCache';
import { clearAllRecentSearches } from '../recentSearchStorage';
import type { SearchResults, SearchSkill, SearchUserResult } from '../types';
import { clearSearchResultsCache } from './searchResultsCache';
import { useRecentSearches } from './useRecentSearches';
import { useSearchApi } from './useSearchApi';
import { useSearchState } from './useSearchState';

/**
 * Karta drží históriu hľadaní v pamäti (stav hooku), úložisko `localStorage` je však spoločné pre všetky karty.
 * Ak iná karta históriu zmaže (strata prihlásenia, nález 461), zastaraný zoznam z pamäte tejto karty ju nesmie
 * zapísať späť (R144). Zmazanie v druhej karte tu nahrádza `clearAllRecentSearches`, rovnaké volanie, aké robí
 * aplikácia pri strate prihlásenia. Testy bežia nad skutočnými hookmi (stav, história, hľadanie); mockuje sa len
 * prenos a jazyk.
 */

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ searchCountry: 'SK', t: (_key: string, fallback?: string) => fallback ?? _key }),
}));
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn() },
  endpoints: {
    dashboard: {
      search: '/dashboard/search/',
      userSkills: (id: number) => `/skills/${id}/`,
      userProfile: (id: number) => `/profile/${id}/`,
    },
  },
}));

const mockGet = api.get as jest.Mock;

type Call = { url: string; resolve: (value: unknown) => void };
let calls: Call[] = [];

/** Každé volanie API ostane nevybavené, kým test sám nerozhodne. */
function installTransport() {
  calls = [];
  mockGet.mockReset().mockImplementation((url: string) =>
    new Promise((resolve) => {
      calls.push({ url, resolve });
    }));
}

/** Nájde nevybavené volanie API podľa adresy. */
function call(url: string): Call {
  const found = calls.find((item) => item.url === url);
  if (!found) throw new Error(`Chýba volanie API: ${url}`);
  return found;
}

const USER_ID = 12;
const HISTORY_KEY = `searchRecentResults_${USER_ID}`;
type Viewer = { id: number; username: string; slug: string };
const ME: Viewer = { id: USER_ID, username: 'ja', slug: 'ja' };

/** Používateľ vo výsledkoch hľadania so zadaným menom. */
const person = (id: number, name: string): SearchUserResult => ({
  id, display_name: name, slug: `slug-${id}`, is_verified: false,
});
/** Ponuka s daným id a vlastníkom; ostatné polia sú pre test nepodstatné. */
const skill = (id: number, ownerId: number) => ({
  id, user_id: ownerId, category: 'Kategória', subcategory: 'Podkategória', description: `Ponuka ${id}`,
}) as unknown as SearchSkill;

const entryWithUser: SearchResults = { skills: [], users: [person(5, 'Staré Meno')] };
/** Profil cudzieho používateľa po zmene mena: `getProfileDisplayName` z neho zloží „Nové Meno“. */
const FRESH_PROFILE = { id: 5, username: 'zmenene', first_name: 'Nové', last_name: 'Meno', slug: 'nove-meno' };

/** Skutočný stav hľadania, história aj hľadanie nad jedným zdieľaným stavom, tak ako ich skladá SearchModule. */
function harness() {
  return renderHook(({ viewer }: { viewer: Viewer }) => {
    const state = useSearchState();
    const recent = useRecentSearches({ user: viewer as never, searchState: state });
    const search = useSearchApi({
      searchState: state,
      user: { id: viewer.id, location: '', district: '' } as never,
      isActive: true,
    });
    return { state, recent, search };
  }, { initialProps: { viewer: ME } });
}
type Harness = ReturnType<typeof harness>;

/** Uloží do úložiska históriu s jednou položkou, v ktorej je používateľ so starým menom. */
const seedHistory = () => localStorage.setItem(HISTORY_KEY, JSON.stringify([entryWithUser]));
/** Meno prvého používateľa v prvej položke histórie v úložisku (`undefined`, ak história chýba). */
const storedName = () => JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')[0]?.users[0]?.display_name;
/** Meno prvého používateľa v prvej položke histórie v pamäti tejto karty. */
const memoryName = (hook: Harness) => hook.result.current.recent.recentSearches[0]?.users[0]?.display_name;
/** Iná karta stratí prihlásenie a zmaže históriu v úložisku; pamäť tejto karty (stav hooku) ostane. */
const otherTabLosesLogin = () => clearAllRecentSearches();
/** Vybaví volanie API odpoveďou a nechá dobehnúť pokračovanie. */
const respond = (target: Call, data: unknown) => act(async () => {
  target.resolve({ data, status: 200 });
});

beforeEach(() => {
  localStorage.clear();
  clearSearchResultsCache();
  invalidateUserProfileCache(5);
  installTransport();
});

afterEach(() => {
  invalidateUserProfileCache(5);
});

describe('useRecentSearches – obnova mien v histórii z vyrovnávacej pamäte profilov', () => {
  it('keď história v úložisku je, nové meno sa do nej zapíše (kontrolný prípad)', () => {
    seedHistory();
    const hook = harness();
    expect(memoryName(hook)).toBe('Staré Meno');

    setUserProfileToCache(5, FRESH_PROFILE as unknown as User);
    hook.rerender({ viewer: { ...ME } });

    expect(memoryName(hook)).toBe('Nové Meno');
    expect(storedName()).toBe('Nové Meno');
  });

  it('história zmazaná v inej karte sa nevytvorí znova, no meno v pamäti karty sa obnoví', () => {
    seedHistory();
    const hook = harness();
    expect(memoryName(hook)).toBe('Staré Meno');

    otherTabLosesLogin();
    expect(localStorage.getItem(HISTORY_KEY)).toBeNull();
    setUserProfileToCache(5, FRESH_PROFILE as unknown as User);
    hook.rerender({ viewer: { ...ME } });

    expect(localStorage.getItem(HISTORY_KEY)).toBeNull();
    // Ostane len počítadlo zmazaní (nález 463), žiadna história.
    expect(Object.keys(localStorage)).toEqual(['searchHistoryDeletions']);
    expect(memoryName(hook)).toBe('Nové Meno');
  });
});

describe('useRecentSearches – obnova mien na pozadí po kliku na históriu', () => {
  it('história zmazaná v inej karte pred odpoveďou servera sa nevytvorí znova, výsledky v pamäti sa obnovia', async () => {
    seedHistory();
    const hook = harness();
    act(() => {
      hook.result.current.recent.handleRecentResultClick(entryWithUser);
    });
    await act(async () => {});
    expect(hook.result.current.state.results?.users[0]?.display_name).toBe('Staré Meno');

    otherTabLosesLogin();
    await respond(call('/profile/5/'), FRESH_PROFILE);

    expect(localStorage.getItem(HISTORY_KEY)).toBeNull();
    // Ostane len počítadlo zmazaní (nález 463), žiadna história.
    expect(Object.keys(localStorage)).toEqual(['searchHistoryDeletions']);
    expect(hook.result.current.state.results?.users[0]?.display_name).toBe('Nové Meno');
    expect(memoryName(hook)).toBe('Nové Meno');
  });
});

describe('useSearchApi × useRecentSearches – nové hľadanie po zmazaní histórie v inej karte', () => {
  it('kľúč vytvorí znova, ale len s novým výsledkom: zastaraný zoznam z pamäte sa do úložiska nevráti', async () => {
    seedHistory();
    const hook = harness();
    expect(memoryName(hook)).toBe('Staré Meno');

    otherTabLosesLogin();
    act(() => hook.result.current.state.setSearchQuery('Monitoring'));
    let work!: Promise<void>;
    act(() => { work = hook.result.current.search.handleSearch(); });
    await act(async () => {
      call('/dashboard/search/').resolve({ data: { skills: [skill(33, 3)], users: [] }, status: 200 });
      await work;
    });

    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? 'null') as SearchResults[] | null;
    expect(stored).toHaveLength(1);
    expect(stored?.[0].skills.map((item) => item.id)).toEqual([33]);
    expect(stored?.[0].users).toEqual([]);
  });

  it('po zmazaní v inej karte sa starý zoznam z pamäte nezapíše ani cez novú históriu (nález 463)', () => {
    seedHistory();
    const hook = harness();
    otherTabLosesLogin();
    const noveHladanie = JSON.stringify([{ users: [], skills: [{ id: 1, user_id: 8 }] }]);
    localStorage.setItem(HISTORY_KEY, noveHladanie);

    setUserProfileToCache(5, FRESH_PROFILE as unknown as User);
    hook.rerender({ viewer: { ...ME } });

    expect(localStorage.getItem(HISTORY_KEY)).toBe(noveHladanie);
    expect(memoryName(hook)).toBe('Nové Meno');
  });
});
