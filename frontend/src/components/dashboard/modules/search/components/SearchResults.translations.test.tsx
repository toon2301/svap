import { createRef, type ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import type { User } from '@/types';
import type { SearchResults as ResultData, SearchSkill } from '../types';
import type { SearchStateProps } from '../hooks/useSearchState';
import { SearchResults } from './SearchResults';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

/**
 * Panel výsledkov hľadania v šiestich jazykoch (nález 176): tlačidlo „Zobraziť všetko“ a štítky „Hľadám“ a „Ponúkam“ pred názvom ponuky v posledných
 * vyhľadávaniach boli pevne po slovensky. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const CATALOGS: Record<Locale, unknown> = { sk, cs, pl, en, de, hu };
const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const TEXTS: Record<Locale, { viewAll: string; seeking: string; offer: string }> = {
  sk: { viewAll: 'Zobraziť všetko', seeking: 'HĽADÁM', offer: 'PONÚKAM' },
  cs: { viewAll: 'Zobrazit vše', seeking: 'HLEDÁM', offer: 'NABÍZÍM' },
  pl: { viewAll: 'Pokaż wszystko', seeking: 'SZUKAM', offer: 'OFERUJĘ' },
  en: { viewAll: 'Show all', seeking: 'SEEKING', offer: 'OFFER' },
  de: { viewAll: 'Alle anzeigen', seeking: 'GESUCHT', offer: 'ANGEBOTEN' },
  hu: { viewAll: 'Összes megjelenítése', seeking: 'KERESEK', offer: 'KÍNÁLOK' },
};

/** Preklad podľa bodkovej cesty v súbore jazyka ako `t()` v `LanguageContext`; kľúč, ktorý neexistuje, vráti záložný text. */
function translatorFor(locale: Locale) {
  return (key: string, fallback: string): string => {
    const value = key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
        CATALOGS[locale],
      );
    return typeof value === 'string' ? value : fallback;
  };
}

const account = { id: 41 } as User;
const skillWith = (overrides: Partial<SearchSkill>): SearchSkill => ({
  id: 78,
  category: 'IT a technológie',
  subcategory: 'Desktopové aplikácie',
  description: '',
  user_id: 42,
  user_display_name: 'Autor ponuky',
  ...overrides,
});

function state(overrides: Partial<SearchStateProps> = {}): SearchStateProps {
  return {
    searchQuery: 'aplikacie', setSearchQuery: jest.fn(),
    results: { skills: [], users: [] }, setResults: jest.fn(),
    isSearching: false, setIsSearching: jest.fn(), error: null, setError: jest.fn(),
    hasSearched: true, setHasSearched: jest.fn(),
    isFromRecentSearch: false, setIsFromRecentSearch: jest.fn(),
    isFilterOpen: false, setIsFilterOpen: jest.fn(),
    showSkills: true, setShowSkills: jest.fn(), showUsers: true, setShowUsers: jest.fn(),
    offerType: 'all', setOfferType: jest.fn(), onlyMyLocation: false, setOnlyMyLocation: jest.fn(),
    priceMin: '', setPriceMin: jest.fn(), priceMax: '', setPriceMax: jest.fn(),
    searchInputRef: createRef<HTMLInputElement>(), searchDebounceRef: { current: null },
    searchAbortControllerRef: { current: null }, resetFilters: jest.fn(), clearSearch: jest.fn(),
    ...overrides,
  };
}

function renderResults(locale: Locale, options: { skills?: SearchSkill[]; recent?: ResultData[]; searchState?: Partial<SearchStateProps> }) {
  const skills = options.skills ?? [];
  const searchState = state({ results: { skills, users: [] }, ...options.searchState });
  const searchApi: ComponentProps<typeof SearchResults>['searchApi'] = {
    handleSearch: jest.fn(), filteredSkills: skills, hasResults: skills.length > 0,
    hasPanelResults: skills.length > 0, invalidateCache: jest.fn(),
    diagnostics: { enabled: false, snapshot: null, setEnabled: jest.fn() },
  };
  return render(
    <SearchResults
      user={account}
      searchState={searchState}
      searchApi={searchApi}
      recentSearches={{ recentSearches: options.recent ?? [], handleRecentResultClick: jest.fn() }}
      suggestions={{ suggestedSkills: [], handleSuggestionClick: jest.fn() }}
      t={translatorFor(locale)}
    />,
  );
}

describe.each(LOCALES)('SearchResults: texty panelu, jazyk %s (nález 176)', (locale) => {
  it('tlačidlo „Zobraziť všetko“ je v jazyku rozhrania', () => {
    renderResults(locale, { skills: [skillWith({})] });

    expect(screen.getByRole('button', { name: TEXTS[locale].viewAll })).toBeInTheDocument();
  });

  it('posledné vyhľadávanie s ponukou má štítok „Ponúkam“ v jazyku rozhrania', () => {
    renderResults(locale, {
      recent: [{ skills: [skillWith({ is_seeking: false })], users: [] }],
      searchState: { searchQuery: '', hasSearched: false },
    });

    expect(screen.getByRole('button', { name: new RegExp(TEXTS[locale].offer) })).toBeInTheDocument();
  });

  it('posledné vyhľadávanie s dopytom má štítok „Hľadám“ v jazyku rozhrania', () => {
    renderResults(locale, {
      recent: [{ skills: [skillWith({ is_seeking: true })], users: [] }],
      searchState: { searchQuery: '', hasSearched: false },
    });

    expect(screen.getByRole('button', { name: new RegExp(TEXTS[locale].seeking) })).toBeInTheDocument();
  });
});
