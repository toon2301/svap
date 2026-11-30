import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import sk from '../../../../../messages/sk.json';
import cs from '../../../../../messages/cs.json';
import pl from '../../../../../messages/pl.json';
import en from '../../../../../messages/en.json';
import de from '../../../../../messages/de.json';
import hu from '../../../../../messages/hu.json';
import SkillsModuleRouter from './SkillsModuleRouter';

/**
 * Nález 176 (R88): nadpis obrazovky „Hľadám“ („Vyber, čo hľadáš, aby ostatní hneď vedeli, s čím ti môžu pomôcť.“) bol napísaný
 * napevno po slovensky v `SkillsModuleRouter.tsx`, hoci kľúč `skills.searchTitle` je v katalógu všetkých šiestich jazykov.
 *
 * Test vykreslí skutočnú obrazovku so skutočnými katalógmi a overí nadpis vo vybranom jazyku.
 */

const mockCatalogs: Record<string, unknown> = { sk, cs, pl, en, de, hu };
let mockLocale = 'sk';

/** Preklad podľa bodkovej cesty v katalógu aktuálneho jazyka; ak kľúč chýba, vráti záložný text z kódu. */
const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
  endpoints: { skills: { imageDetail: () => '/x/' } },
}));

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));

const LOCALES = ['sk', 'cs', 'pl', 'en', 'de', 'hu'] as const;

/** Text kľúča `skills.searchTitle` v katalógu daného jazyka. */
function searchTitle(locale: string): string {
  const skills = (mockCatalogs[locale] as { skills: { searchTitle: unknown } }).skills;
  expect(typeof skills.searchTitle).toBe('string');
  return skills.searchTitle as string;
}

function renderSearchScreen() {
  return render(
    <SkillsModuleRouter
      activeModule="skills-search"
      accountType="personal"
      standardCategories={[]}
      customCategories={[]}
      selectedSkillsCategory={null}
      setActiveModule={jest.fn()}
      setIsSkillsCategoryModalOpen={jest.fn()}
      setSelectedSkillsCategory={jest.fn()}
      setIsSkillDescriptionModalOpen={jest.fn()}
      setIsAddCustomCategoryModalOpen={jest.fn()}
      setEditingCustomCategoryIndex={jest.fn()}
      setEditingStandardCategoryIndex={jest.fn()}
      removeStandardCategory={jest.fn().mockResolvedValue(undefined)}
      removeCustomCategory={jest.fn().mockResolvedValue(undefined)}
    />,
  );
}

beforeEach(() => {
  mockLocale = 'sk';
  localStorage.clear();
});

describe('nadpis obrazovky Hľadám', () => {
  it.each(LOCALES)('v jazyku %s je nadpis z katalógu', (locale) => {
    mockLocale = locale;

    renderSearchScreen();

    expect(screen.getByText(searchTitle(locale))).toBeInTheDocument();
  });

  it('v slovenčine ostáva pôvodný nadpis bez zmeny', () => {
    renderSearchScreen();

    expect(screen.getByText('Vyber, čo hľadáš, aby ostatní hneď vedeli, s čím ti môžu pomôcť.')).toBeInTheDocument();
  });

  it.each(['cs', 'pl', 'en', 'de', 'hu'] as const)('v jazyku %s sa slovenský nadpis nezobrazí', (locale) => {
    mockLocale = locale;

    renderSearchScreen();

    expect(screen.queryByText('Vyber, čo hľadáš, aby ostatní hneď vedeli, s čím ti môžu pomôcť.')).not.toBeInTheDocument();
  });
});
