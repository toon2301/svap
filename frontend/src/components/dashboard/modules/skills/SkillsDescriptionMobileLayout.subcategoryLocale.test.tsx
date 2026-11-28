import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import SkillsDescriptionMobileLayout from './SkillsDescriptionMobileLayout';
import type { SkillsDescriptionScreenState } from './skillDescriptionModal/hooks/useSkillsDescriptionScreenState';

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
 * Cesta kategórie v mobilnom popise ponuky je v jazyku rozhrania (nález 384): uložená kategória a podkategória sa
 * preložia cez katalóg `skillsCatalog`, a ak preklad chýba, ostane uložený text. Porovnanie „kategória je rovnaká ako
 * podkategória“ sa robí na uložených hodnotách, nie na preložených.
 */
const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;

const KATEGORIA = 'IT a technológie';
const PODKATEGORIA = 'Desktopové aplikácie';
const KLUC_KATEGORIE = 'it-a-technologie';
const KLUC_PODKATEGORIE = 'desktopove-aplikacie';

type Catalog = { categories: Record<string, string>; subcategories: Record<string, Record<string, string>> };
const catalogOf = (locale: string): Catalog => (mockCatalogs[locale] as { skillsCatalog: Catalog }).skillsCatalog;

/** Najmenší stav obrazovky, s ktorým sa rozloženie vykreslí bez obrázkov, otváracej doby a doplnkových údajov. */
function screenState(): SkillsDescriptionScreenState {
  return {
    isSeeking: false,
    accountType: 'personal',
    description: '',
    detailedDescription: '',
    tags: [],
    countryCode: '',
    district: '',
    location: '',
    experience: null,
    priceFrom: '',
    priceCurrency: '€',
    priceNegotiable: false,
    urgency: '',
    durationType: null,
    openingHours: {},
    isHideCardEnabled: false,
    validExistingImages: [],
    imagePreviews: [],
    totalImagesCount: 0,
    canRemoveExistingImages: false,
    setIsDescriptionModalOpen: jest.fn(),
    setIsDetailedDescriptionModalOpen: jest.fn(),
    setIsTagsModalOpen: jest.fn(),
    setIsLocationModalOpen: jest.fn(),
    setIsExperienceModalOpen: jest.fn(),
    setIsPriceModalOpen: jest.fn(),
    setIsOpeningHoursModalOpen: jest.fn(),
    setIsUrgencyModalOpen: jest.fn(),
    setIsDurationModalOpen: jest.fn(),
    handleImageInputChange: jest.fn(),
    handleRemoveExistingImageClick: jest.fn(),
    handleRemoveNewImage: jest.fn(),
    handleHideCardToggle: jest.fn(),
  } as unknown as SkillsDescriptionScreenState;
}

const renderLayout = (category: string, subcategory: string) =>
  render(<SkillsDescriptionMobileLayout category={category} subcategory={subcategory} state={screenState()} />);

afterEach(() => {
  mockLocale = 'sk';
});

describe.each(LOCALES)('SkillsDescriptionMobileLayout: cesta kategórie v jazyku %s (nález 384)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  const translatedCategory = catalogOf(locale).categories[KLUC_KATEGORIE];
  const translatedSubcategory = catalogOf(locale).subcategories[KLUC_KATEGORIE][KLUC_PODKATEGORIE];

  it('zobrazí preloženú kategóriu aj podkategóriu', () => {
    renderLayout(KATEGORIA, PODKATEGORIA);

    expect(screen.getByText(translatedCategory)).toBeInTheDocument();
    expect(screen.getByText(translatedSubcategory)).toBeInTheDocument();
    expect(screen.getByText('→')).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(translatedCategory).not.toBe(KATEGORIA);
      expect(translatedSubcategory).not.toBe(PODKATEGORIA);
      expect(screen.queryByText(KATEGORIA)).not.toBeInTheDocument();
      expect(screen.queryByText(PODKATEGORIA)).not.toBeInTheDocument();
    }
  });

  it('výber celej kategórie (rovnaký text v kategórii aj podkategórii) zobrazí jednu preloženú kategóriu bez šípky', () => {
    renderLayout(KATEGORIA, KATEGORIA);

    expect(screen.getAllByText(translatedCategory)).toHaveLength(1);
    expect(screen.queryByText('→')).not.toBeInTheDocument();
  });

  it('bez podkategórie zobrazí len preloženú kategóriu bez šípky', () => {
    renderLayout(KATEGORIA, '');

    expect(screen.getByText(translatedCategory)).toBeInTheDocument();
    expect(screen.queryByText('→')).not.toBeInTheDocument();
  });

  it('uložený český tvar „Věrnostné programy“ zobrazí ako preložený názov z katalógu', () => {
    renderLayout('Marketing a obchod', 'Věrnostné programy');

    expect(screen.getByText(catalogOf(locale).subcategories['marketing-a-obchod']['vernostne-programy'])).toBeInTheDocument();
    expect(screen.queryByText('Věrnostné programy')).not.toBeInTheDocument();
  });

  it('kategória a podkategória mimo katalógu ostanú v uloženom tvare', () => {
    renderLayout('Vlastná kategória', 'Vlastná podkategória');

    expect(screen.getByText('Vlastná kategória')).toBeInTheDocument();
    expect(screen.getByText('Vlastná podkategória')).toBeInTheDocument();
  });
});
