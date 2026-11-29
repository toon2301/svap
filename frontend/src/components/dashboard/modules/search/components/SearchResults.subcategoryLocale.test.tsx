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
 * Názov ponuky vo výsledkoch hľadania a v posledných vyhľadávaniach je v jazyku rozhrania (nález 384). Komponent dostáva
 * funkciu prekladu ako vlastnosť `t`, preto sa tu odovzdáva skutočný preklad zo súborov jazykov. Ak preklad chýba alebo
 * ponuka nemá podkategóriu, zobrazí sa uložený text, resp. preložená kategória.
 */
const CATALOGS: Record<string, unknown> = { sk, cs, en, pl, de, hu };
const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;

/** Štítok „Ponúkam“ pred názvom ponuky v posledných vyhľadávaniach je v jazyku rozhrania (nález 176), nie pevne po slovensky. */
const OFFER_LABEL: Record<(typeof LOCALES)[number], RegExp> = {
  sk: /PONÚKAM/,
  cs: /NABÍZÍM/,
  en: /OFFER/,
  pl: /OFERUJĘ/,
  de: /ANGEBOTEN/,
  hu: /KÍNÁLOK/,
};

type Catalog = { categories: Record<string, string>; subcategories: Record<string, Record<string, string>> };
const catalogOf = (locale: string): Catalog => (CATALOGS[locale] as { skillsCatalog: Catalog }).skillsCatalog;

/** Preklad podľa bodkovej cesty v súbore jazyka; ak kľúč chýba, vráti záložný text, ako skutočný `t`. */
function translatorFor(locale: string) {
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

const KATEGORIA = 'IT a technológie';
const PODKATEGORIA = 'Desktopové aplikácie';
const KLUC_KATEGORIE = 'it-a-technologie';
const KLUC_PODKATEGORIE = 'desktopove-aplikacie';

const account = { id: 41 } as User;
const skillWith = (overrides: Partial<SearchSkill>): SearchSkill => ({
  id: 78,
  category: KATEGORIA,
  subcategory: PODKATEGORIA,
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

function renderResults(locale: string, options: { skills?: SearchSkill[]; recent?: ResultData[]; searchState?: Partial<SearchStateProps> }) {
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

describe.each(LOCALES)('SearchResults: názov ponuky v jazyku %s (nález 384)', (locale) => {
  const translatedSubcategory = catalogOf(locale).subcategories[KLUC_KATEGORIE][KLUC_PODKATEGORIE];
  const translatedCategory = catalogOf(locale).categories[KLUC_KATEGORIE];

  it('karta výsledku zobrazí preloženú podkategóriu', () => {
    renderResults(locale, { skills: [skillWith({})] });

    expect(screen.getByText(translatedSubcategory)).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(translatedSubcategory).not.toBe(PODKATEGORIA);
      expect(screen.queryByText(PODKATEGORIA)).not.toBeInTheDocument();
    }
  });

  it('karta výsledku bez podkategórie zobrazí preloženú kategóriu', () => {
    renderResults(locale, { skills: [skillWith({ subcategory: '' })] });

    expect(screen.getByText(translatedCategory)).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(screen.queryByText(KATEGORIA)).not.toBeInTheDocument();
    }
  });

  it('uložený český tvar „Věrnostné programy“ zobrazí ako preložený názov z katalógu', () => {
    renderResults(locale, { skills: [skillWith({ category: 'Marketing a obchod', subcategory: 'Věrnostné programy' })] });

    const expected = catalogOf(locale).subcategories['marketing-a-obchod']['vernostne-programy'];
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText('Věrnostné programy')).not.toBeInTheDocument();
  });

  it('podkategória mimo katalógu ostane v uloženom tvare', () => {
    renderResults(locale, { skills: [skillWith({ subcategory: 'Vlastný názov mimo katalógu' })] });

    expect(screen.getByText('Vlastný názov mimo katalógu')).toBeInTheDocument();
  });

  it('posledné vyhľadávanie zobrazí preloženú podkategóriu prvej ponuky', () => {
    renderResults(locale, {
      recent: [{ skills: [skillWith({})], users: [] }],
      searchState: { searchQuery: '', hasSearched: false },
    });

    const card = screen.getByRole('button', { name: OFFER_LABEL[locale] });
    expect(card).toHaveTextContent(translatedSubcategory);
    if (locale !== 'sk') {
      expect(card).not.toHaveTextContent(PODKATEGORIA);
    }
  });

  it('posledné vyhľadávanie bez podkategórie zobrazí preloženú kategóriu', () => {
    renderResults(locale, {
      recent: [{ skills: [skillWith({ subcategory: '' })], users: [] }],
      searchState: { searchQuery: '', hasSearched: false },
    });

    expect(screen.getByRole('button', { name: OFFER_LABEL[locale] })).toHaveTextContent(translatedCategory);
  });
});
