import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { RequestSummaryCard } from './RequestSummaryCard';
import type { SkillRequest } from './types';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

/** Preklad podľa bodkovej cesty v súbore aktuálneho jazyka; ak kľúč chýba, vráti záložný text z kódu. */
const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1 } }),
}));

jest.mock('@/lib/api', () => ({
  api: { defaults: { baseURL: '' } },
}));

/**
 * Názov podkategórie na karte žiadosti na počítači je v jazyku rozhrania (nález 384; výnimka z pravidla 500 riadkov
 * pre `RequestSummaryCard.tsx` schválená v R87 (ii)). Uložený text (slovenský identifikátor) sa nezobrazuje surový:
 * preloží sa cez katalóg `skillsCatalog`, a ak preklad chýba, ostane uložený text.
 */
const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;

const KATEGORIA = 'IT a technológie';
const PODKATEGORIA = 'Desktopové aplikácie';
const KLUC_KATEGORIE = 'it-a-technologie';
const KLUC_PODKATEGORIE = 'desktopove-aplikacie';

type Catalog = { categories: Record<string, string>; subcategories: Record<string, Record<string, string>> };
const catalogOf = (locale: string): Catalog => (mockCatalogs[locale] as { skillsCatalog: Catalog }).skillsCatalog;
const subcategoryText = (locale: string, categoryKey: string, subcategoryKey: string): string =>
  catalogOf(locale).subcategories[categoryKey][subcategoryKey];
const uiText = (locale: string, section: string, key: string): string =>
  (mockCatalogs[locale] as Record<string, Record<string, string>>)[section][key];

const requestWith = (fields: Record<string, unknown>) =>
  ({
    id: 5,
    status: 'accepted',
    created_at: '2026-05-01T10:00:00Z',
    updated_at: '2026-05-01T10:00:00Z',
    recipient: 77,
    recipient_display_name: 'Tester',
    recipient_summary: { id: 77, display_name: 'Tester', slug: 'tester', avatar_url: null },
    requester: 1,
    requester_display_name: 'Me',
    ...fields,
  }) as unknown as SkillRequest;

const renderCard = (fields: Record<string, unknown>) =>
  render(<RequestSummaryCard item={requestWith(fields)} variant="sent" />);

afterEach(() => {
  mockLocale = 'sk';
});

describe.each(LOCALES)('RequestSummaryCard: názov podkategórie v jazyku %s (nález 384)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  it('zobrazí podkategóriu žiadosti z plochých údajov v jazyku rozhrania', () => {
    renderCard({ offer_category: KATEGORIA, offer_subcategory: PODKATEGORIA });

    const expected = subcategoryText(locale, KLUC_KATEGORIE, KLUC_PODKATEGORIE);
    expect(screen.getByText(expected)).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(expected).not.toBe(PODKATEGORIA);
      expect(screen.queryByText(PODKATEGORIA)).not.toBeInTheDocument();
    }
  });

  it('preloží aj podkategóriu zo súhrnu ponuky, ak kategóriu nesie len plochý údaj žiadosti (tvar z backendu)', () => {
    renderCard({
      offer_category: KATEGORIA,
      offer_subcategory: PODKATEGORIA,
      offer_summary: { id: 77, subcategory: PODKATEGORIA, is_seeking: false, price_from: null, price_currency: '€' },
    });

    expect(screen.getByText(subcategoryText(locale, KLUC_KATEGORIE, KLUC_PODKATEGORIE))).toBeInTheDocument();
  });

  it('uložený český tvar „Věrnostné programy“ zobrazí ako preložený názov z katalógu', () => {
    renderCard({ offer_category: 'Marketing a obchod', offer_subcategory: 'Věrnostné programy' });

    const expected = subcategoryText(locale, 'marketing-a-obchod', 'vernostne-programy');
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText('Věrnostné programy')).not.toBeInTheDocument();
    if (locale === 'sk') expect(expected).toBe('Vernostné programy');
  });

  it('podkategória mimo katalógu ostane v uloženom tvare', () => {
    renderCard({ offer_category: KATEGORIA, offer_subcategory: 'Vlastný názov mimo katalógu' });

    expect(screen.getByText('Vlastný názov mimo katalógu')).toBeInTheDocument();
  });

  it('bez kategórie sa kľúč prekladu vytvoriť nedá a ostane uložený text', () => {
    renderCard({ offer_subcategory: PODKATEGORIA });

    expect(screen.getByText(PODKATEGORIA)).toBeInTheDocument();
  });

  it('bez podkategórie zobrazí záložný názov z jazyka rozhrania', () => {
    renderCard({ offer_category: KATEGORIA, offer_subcategory: '' });

    expect(screen.getByText(uiText(locale, 'requests', 'noTitle'))).toBeInTheDocument();
  });
});
