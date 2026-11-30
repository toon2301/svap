import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import type { Review } from '../ReviewCard';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku, `locale` určuje zápis dátumu. */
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
jest.mock('../OwnerResponseModal', () => ({ OwnerResponseModal: () => null }));

import { OfferReviewsMobile } from '../OfferReviewsMobile';

/**
 * Dátum recenzie v mobilnom zozname (nález 176): píše sa v jazyku rozhrania („12. marca 2025“ v slovenčine ako predtým), nie pevne po slovensky.
 * Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu (výnimka z pravidla 500 riadkov schválená v R85 (ii) výhradne v rámci
 * nálezu 176).
 */
const review: Review = {
  id: 5,
  reviewer_id: 2,
  reviewer_display_name: 'Anna Kováčová',
  reviewer_avatar_url: null,
  rating: 4,
  text: 'Veľmi dobrá spolupráca',
  pros: [],
  cons: [],
  likes_count: 0,
  is_liked_by_me: false,
  created_at: '2025-03-12T12:00:00',
  updated_at: '2025-03-12T12:00:00',
};

const OCAKAVANE: Array<[string, string]> = [
  ['sk', '12. marca 2025'],
  ['cs', '12. března 2025'],
  ['pl', '12 marca 2025'],
  ['en', 'March 12, 2025'],
  ['de', '12. März 2025'],
  ['hu', '2025. március 12.'],
];

function renderList() {
  return render(
    <OfferReviewsMobile
      offer={null}
      loading={false}
      reviews={[review]}
      reviewsLoading={false}
      isOwnOffer={false}
      isBusinessOwner={false}
      can_review={false}
      already_reviewed={false}
      displayName="Ponuka"
      imageAlt="Ponuka"
      locationText={null}
      experienceText={null}
      priceLabel={null}
      headingText="Ponuka"
      todayHoursText={null}
      currentUserId={1}
      onAddReviewClick={jest.fn()}
      onEditReview={jest.fn()}
      onDeleteReviewClick={jest.fn()}
      onOpenHoursClick={jest.fn()}
      onOwnerResponseSaved={jest.fn()}
    />,
  );
}

describe.each(OCAKAVANE)('OfferReviewsMobile: dátum recenzie, jazyk %s (nález 176)', (locale, datum) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it(`dátum recenzie sa ukáže ako „${datum}“`, () => {
    renderList();

    expect(screen.getByText(datum)).toBeInTheDocument();
  });
});
