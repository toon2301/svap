import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { FilterChips } from './FilterChips';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';
let mockQuery = '';
const mockReplace = jest.fn();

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
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(mockQuery),
  useRouter: () => ({ replace: mockReplace }),
}));

/**
 * Lišta aktívnych filtrov vo výsledkoch hľadania v šiestich jazykoch (nález 176): štítky filtrov, popis tlačidla na odstránenie a tlačidlo na
 * vymazanie filtrov boli pevne po slovensky, resp. po anglicky („Rating 4+“, „Clear filters“). Očakávané texty sú zapísané výslovne pre každý
 * jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const TEXTS: Record<Locale, { rating: string; min: string; max: string; offers: string; seeking: string; remove: string; clear: string }> = {
  sk: { rating: 'Hodnotenie 4+', min: 'Min cena 5€', max: 'Max cena 20€', offers: 'Ponuky', seeking: 'Hľadám', remove: 'Odstrániť filter Hodnotenie 4+', clear: 'Vymazať filtre' },
  cs: { rating: 'Hodnocení 4+', min: 'Min. cena 5€', max: 'Max. cena 20€', offers: 'Nabídky', seeking: 'Hledám', remove: 'Odebrat filtr Hodnocení 4+', clear: 'Vymazat filtry' },
  pl: { rating: 'Ocena 4+', min: 'Min. cena 5€', max: 'Maks. cena 20€', offers: 'Oferty', seeking: 'Szukam', remove: 'Usuń filtr Ocena 4+', clear: 'Wyczyść filtry' },
  en: { rating: 'Rating 4+', min: 'Min price 5€', max: 'Max price 20€', offers: 'Offers', seeking: 'I am seeking', remove: 'Remove filter Rating 4+', clear: 'Clear filters' },
  de: { rating: 'Bewertung 4+', min: 'Mindestpreis 5€', max: 'Höchstpreis 20€', offers: 'Angebote', seeking: 'Ich suche', remove: 'Filter Bewertung 4+ entfernen', clear: 'Filter löschen' },
  hu: { rating: 'Értékelés 4+', min: 'Min. ár 5€', max: 'Max. ár 20€', offers: 'Ajánlatok', seeking: 'Keresek', remove: 'Értékelés 4+ szűrő eltávolítása', clear: 'Szűrők törlése' },
};

describe.each(LOCALES)('FilterChips, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
    mockReplace.mockClear();
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('štítky filtrov hodnotenia a ceny sú v jazyku rozhrania', () => {
    mockQuery = 'q=logo&rating=4&price_min=5&price_max=20';
    render(<FilterChips />);

    expect(screen.getByText(TEXTS[locale].rating)).toBeInTheDocument();
    expect(screen.getByText(TEXTS[locale].min)).toBeInTheDocument();
    expect(screen.getByText(TEXTS[locale].max)).toBeInTheDocument();
  });

  it('štítky typu ponuky („Ponuky“ a „Hľadám“) sú v jazyku rozhrania', () => {
    mockQuery = 'q=logo&type=offer';
    const view = render(<FilterChips />);
    expect(screen.getByText(TEXTS[locale].offers)).toBeInTheDocument();

    mockQuery = 'q=logo&type=seeking';
    view.rerender(<FilterChips />);
    expect(screen.getByText(TEXTS[locale].seeking)).toBeInTheDocument();
  });

  it('tlačidlo na odstránenie filtra má popis v jazyku rozhrania a filter odstráni', () => {
    mockQuery = 'q=logo&rating=4';
    render(<FilterChips />);

    fireEvent.click(screen.getByRole('button', { name: TEXTS[locale].remove }));

    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(String(mockReplace.mock.calls[0][0])).not.toContain('rating');
  });

  it('tlačidlo na vymazanie všetkých filtrov je v jazyku rozhrania', () => {
    mockQuery = 'q=logo&rating=4';
    render(<FilterChips />);

    fireEvent.click(screen.getByRole('button', { name: TEXTS[locale].clear }));

    expect(mockReplace).toHaveBeenCalledWith('/search?q=logo', { scroll: false });
  });
});
