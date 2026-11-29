import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { OfferCardFront, type OfferCardFrontProps } from './offerCard/OfferCardFront';
import { ProfileOfferCardMobile } from './ProfileOfferCardMobile';
import type { Offer } from './profileOffersTypes';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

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
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../shared/OfferImageCarousel', () => ({ __esModule: true, default: () => <div data-testid="image-carousel" /> }));
jest.mock('../shared/OfferImageGalleryLightbox', () => ({ __esModule: true, default: () => null }));

/**
 * Tlačidlo „Pridať recenziu“ na karte ponuky v šiestich jazykoch (nález 176): popis aj názov tlačidla (desktopová a mobilná karta) boli pevne po
 * slovensky, hoci kľúč `reviews.addReview` existoval. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const ADD_REVIEW: Record<Locale, string> = {
  sk: 'Pridať recenziu',
  cs: 'Přidat recenzi',
  pl: 'Dodaj opinię',
  en: 'Add review',
  de: 'Bewertung hinzufügen',
  hu: 'Értékelés hozzáadása',
};

const offer: Offer = { id: 7, category: 'Domácnosť a služby', subcategory: 'Maliarske práce', description: '', images: [], is_seeking: false };

function frontProps(): OfferCardFrontProps {
  return {
    offer,
    accountType: 'personal',
    t: mockTranslate,
    onToggleFlip: jest.fn(),
    isFlipped: false,
    isHidden: false,
    isHighlighted: false,
    imageAlt: 'Maliarske práce',
    label: 'Ponúkam',
    headline: 'Maliarske práce',
    priceLabel: null,
    displayLocationText: null,
    hasMultipleImages: false,
    hasImages: false,
    imageCount: 0,
    isOtherUserProfile: true,
    reviewsHref: '/dashboard/offers/7/reviews',
  };
}

describe.each(LOCALES)('tlačidlo „Pridať recenziu“ na karte ponuky, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('desktopová karta má popis aj názov tlačidla v jazyku rozhrania', () => {
    render(<OfferCardFront {...frontProps()} />);

    const button = screen.getByRole('button', { name: ADD_REVIEW[locale] });
    expect(button).toHaveAttribute('title', ADD_REVIEW[locale]);
  });

  it('mobilná karta má popis aj názov tlačidla v jazyku rozhrania', () => {
    render(<ProfileOfferCardMobile offer={offer} accountType="personal" isTapped={false} onCardClick={jest.fn()} />);

    const button = screen.getByRole('button', { name: ADD_REVIEW[locale] });
    expect(button).toHaveAttribute('title', ADD_REVIEW[locale]);
  });
});
