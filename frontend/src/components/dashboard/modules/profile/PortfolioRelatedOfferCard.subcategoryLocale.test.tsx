import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { PortfolioRelatedOfferCard } from './PortfolioRelatedOfferCard';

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

/**
 * Súvisiaca ponuka v detaile práce z portfólia zobrazuje názov v jazyku rozhrania (nález 384): uložená podkategória,
 * a ak chýba, kategória sa prekladajú cez katalóg `skillsCatalog`. Predtým sa uložený text vždy zobrazil surový a názvy
 * s pomlčkou sa pri tom rozbili na slová s veľkými písmenami (napr. „cross Platform“ namiesto „cross-platform“).
 */
const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;

type Catalog = { categories: Record<string, string>; subcategories: Record<string, Record<string, string>> };
const catalogOf = (locale: string): Catalog => (mockCatalogs[locale] as { skillsCatalog: Catalog }).skillsCatalog;

const KATEGORIA = 'IT a technológie';
const PODKATEGORIA = 'Desktopové aplikácie';
const S_POMLCKOU = 'Mobilné aplikácie (iOS, Android, cross-platform)';

const offerWith = (fields: Record<string, unknown>) => ({ id: 12, is_seeking: false, ...fields });

afterEach(() => {
  mockLocale = 'sk';
});

describe.each(LOCALES)('PortfolioRelatedOfferCard: názov súvisiacej ponuky v jazyku %s (nález 384)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  const heading = (mockCatalogs[locale] as { portfolio: { relatedOffer: string } }).portfolio.relatedOffer;

  it('zobrazí nadpis a preloženú podkategóriu súvisiacej ponuky', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: KATEGORIA, subcategory: PODKATEGORIA })} />);

    const expected = catalogOf(locale).subcategories['it-a-technologie']['desktopove-aplikacie'];
    expect(screen.getByText(heading)).toBeInTheDocument();
    expect(screen.getByText(expected)).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(expected).not.toBe(PODKATEGORIA);
      expect(screen.queryByText(PODKATEGORIA)).not.toBeInTheDocument();
    }
  });

  it('bez podkategórie zobrazí preloženú kategóriu', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: KATEGORIA, subcategory: null })} />);

    expect(screen.getByText(catalogOf(locale).categories['it-a-technologie'])).toBeInTheDocument();
  });

  it('podkategória zložená len z medzier sa berie ako chýbajúca a zobrazí sa preložená kategória', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: KATEGORIA, subcategory: '  ' })} />);

    expect(screen.getByText(catalogOf(locale).categories['it-a-technologie'])).toBeInTheDocument();
  });

  it('kategória s pomlčkou v názve sa zobrazí preložená a nerozbije sa na slová', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: 'E-commerce a online predaj', subcategory: '' })} />);

    const expected = catalogOf(locale).categories['e-commerce-a-online-predaj'];
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText('E Commerce a online predaj')).not.toBeInTheDocument();
  });

  it('podkategória s pomlčkou v názve sa zobrazí preložená a nerozbije sa na slová', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: KATEGORIA, subcategory: S_POMLCKOU })} />);

    const expected = catalogOf(locale).subcategories['it-a-technologie']['mobilne-aplikacie-ios-android-cross-platform'];
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText(/cross Platform/)).not.toBeInTheDocument();
  });

  it('uložený český tvar „Věrnostné programy“ zobrazí ako preložený názov z katalógu', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: 'Marketing a obchod', subcategory: 'Věrnostné programy' })} />);

    expect(screen.getByText(catalogOf(locale).subcategories['marketing-a-obchod']['vernostne-programy'])).toBeInTheDocument();
    expect(screen.queryByText('Věrnostné programy')).not.toBeInTheDocument();
  });

  it('podkategória mimo katalógu ostane v uloženom tvare', () => {
    render(<PortfolioRelatedOfferCard offer={offerWith({ category: KATEGORIA, subcategory: 'Vlastný názov mimo katalógu' })} />);

    expect(screen.getByText('Vlastný názov mimo katalógu')).toBeInTheDocument();
  });

  it.each([
    ['bez ponuky', null],
    ['bez kategórie aj podkategórie', offerWith({ category: '', subcategory: '  ' })],
    ['s chýbajúcimi názvami', offerWith({ category: null, subcategory: null })],
  ])('kartu nevykreslí %s', (_popis, offer) => {
    const { container } = render(<PortfolioRelatedOfferCard offer={offer} />);

    expect(container).toBeEmptyDOMElement();
  });
});
