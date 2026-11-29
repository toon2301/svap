import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { api } from '@/lib/api';
import { HelpRequestModal } from './HelpRequestModal';
import type { Offer } from './profileOffersTypes';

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

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: { skills: { list: '/auth/skills/' }, requests: { list: '/auth/skill-requests/' } },
}));

/**
 * Modál „Chcem pomôcť“ zobrazuje názvy kariet v jazyku rozhrania (nález 384): hlavička s ponukou, na ktorú sa pomáha,
 * vybraná karta aj zoznam vlastných kariet Ponúkam. Uložené názvy sa prekladajú cez katalóg `skillsCatalog`; ak preklad
 * chýba, ostane uložený text, a bez podkategórie sa zobrazí kategória.
 */
const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;

const KATEGORIA = 'IT a technológie';
const PODKATEGORIA = 'Desktopové aplikácie';

type Catalog = { categories: Record<string, string>; subcategories: Record<string, Record<string, string>> };
const catalogOf = (locale: string): Catalog => (mockCatalogs[locale] as { skillsCatalog: Catalog }).skillsCatalog;
const uiText = (locale: string, section: string, key: string): string =>
  (mockCatalogs[locale] as Record<string, Record<string, string>>)[section][key];

const helpedOffer = (fields: Partial<Offer>): Offer =>
  ({
    id: 500,
    category: KATEGORIA,
    subcategory: PODKATEGORIA,
    description: '',
    is_seeking: true,
    ...fields,
  }) as Offer;

const ownOfferFields = (id: number, category: string, subcategory: string) => ({
  id,
  category,
  subcategory,
  description: 'Popis karty',
  is_seeking: false,
  is_hidden: false,
  price_from: null,
  price_currency: '€',
  tags: [],
});

function renderModal(offer: Offer, ownOffers: unknown[] = []) {
  (api.get as jest.Mock).mockResolvedValue({ data: ownOffers });
  return render(<HelpRequestModal open offer={offer} onClose={jest.fn()} onSubmitted={jest.fn()} />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  mockLocale = 'sk';
});

describe.each(LOCALES)('HelpRequestModal: názvy kariet v jazyku %s (nález 384)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  const translatedSubcategory = catalogOf(locale).subcategories['it-a-technologie']['desktopove-aplikacie'];
  const translatedCategory = catalogOf(locale).categories['it-a-technologie'];
  const czechFormTranslated = catalogOf(locale).subcategories['marketing-a-obchod']['vernostne-programy'];

  it('hlavička zobrazí preloženú podkategóriu ponuky, ak ponuka nemá popis', async () => {
    renderModal(helpedOffer({}));

    expect(await screen.findByText(translatedSubcategory)).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(translatedSubcategory).not.toBe(PODKATEGORIA);
      expect(screen.queryByText(PODKATEGORIA)).not.toBeInTheDocument();
    }
  });

  it('hlavička zobrazí popis ponuky namiesto názvu, ak ho ponuka má', async () => {
    renderModal(helpedOffer({ description: 'Hľadám pomoc s programom' }));

    expect(await screen.findByText('Hľadám pomoc s programom')).toBeInTheDocument();
    expect(screen.queryByText(translatedSubcategory)).not.toBeInTheDocument();
  });

  it('hlavička bez podkategórie zobrazí preloženú kategóriu', async () => {
    renderModal(helpedOffer({ subcategory: '' }));

    expect(await screen.findByText(translatedCategory)).toBeInTheDocument();
  });

  it('zoznam vlastných kariet zobrazí preložené názvy a vybraná karta sa zobrazí preložená', async () => {
    renderModal(helpedOffer({}), [
      ownOfferFields(11, KATEGORIA, PODKATEGORIA),
      ownOfferFields(12, 'Marketing a obchod', 'Věrnostné programy'),
      ownOfferFields(13, KATEGORIA, 'Vlastný názov mimo katalógu'),
    ]);

    const placeholder = uiText(locale, 'requests', 'helpModalOfferSelectPlaceholder');
    fireEvent.click(await screen.findByText(placeholder));

    const options = screen.getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual([placeholder, translatedSubcategory, czechFormTranslated, 'Vlastný názov mimo katalógu']);
    expect(screen.queryByText('Věrnostné programy')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: czechFormTranslated }));

    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
    expect(screen.getByText(czechFormTranslated)).toBeInTheDocument();
  });

  it('karta bez podkategórie sa v zozname zobrazí ako preložená kategória', async () => {
    renderModal(helpedOffer({}), [ownOfferFields(14, KATEGORIA, '')]);

    fireEvent.click(await screen.findByText(uiText(locale, 'requests', 'helpModalOfferSelectPlaceholder')));

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toContain(translatedCategory);
  });
});
