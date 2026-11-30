import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';

const mockApiGet = jest.fn();
const mockApiPost = jest.fn();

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

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));
jest.mock('@/lib/api', () => ({
  api: { get: (...args: unknown[]) => mockApiGet(...args), post: (...args: unknown[]) => mockApiPost(...args), patch: jest.fn(), delete: jest.fn() },
  endpoints: {
    skills: { detail: (id: number) => `skills/${id}` },
    reviews: { list: (id: number) => `reviews/${id}`, like: (id: number) => `reviews/${id}/like`, detail: (id: number) => `reviews/detail/${id}` },
  },
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 1 } }) }));
jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('../../profile/profileOffersCache', () => ({ invalidateOffersCache: jest.fn() }));

jest.mock('../OfferReviewsDesktop', () => ({ OfferReviewsDesktop: () => <div /> }));
jest.mock('../OfferReviewsMobile', () => ({ OfferReviewsMobile: () => <div /> }));
jest.mock('../DeleteReviewConfirmModal', () => ({ DeleteReviewConfirmModal: () => null }));
jest.mock('../ReportReviewModal', () => ({ ReportReviewModal: () => null }));
jest.mock('../../profile/ProfileOpeningHoursMobileModal', () => ({ ProfileOpeningHoursMobileModal: () => null }));

type SubmitFn = (rating: number, text: string, pros: string[], cons: string[]) => Promise<unknown>;

/** Okno „Pridať recenziu“ je tu náhrada, ktorá si zapamätá `onSubmit` z `OfferReviewsView`, aby ho test mohol zavolať aj s hodnotami, ktoré okno samo nepustí. */
let capturedOnSubmit: SubmitFn | null = null;
jest.mock('../AddReviewModal', () => ({
  AddReviewModal: ({ onSubmit }: { onSubmit: SubmitFn }) => {
    capturedOnSubmit = onSubmit;
    return null;
  },
}));

import OfferReviewsView from '../OfferReviewsView';

/**
 * Overenie hodnotenia a ponuky pri odoslaní recenzie v `OfferReviewsView` (nález 176): hlášky „Chýba ID ponuky“ a „Prosím, vyber hodnotenie
 * (hviezdičky).“ sú v jazyku rozhrania. Okno „Pridať recenziu“ samo odoslanie bez hodnotenia nepustí (tlačidlo je zakázané), preto test volá `onSubmit`
 * priamo. Očakávané texty sú zapísané výslovne pre každý jazyk (výnimka z pravidla 500 riadkov schválená v R85 (ii) výhradne v rámci nálezu 176).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const OFFER_ID_MISSING: Record<Locale, string> = {
  sk: 'Chýba ID ponuky',
  cs: 'Chybí ID nabídky',
  pl: 'Brak identyfikatora oferty',
  en: 'The offer ID is missing',
  de: 'Die ID des Angebots fehlt',
  hu: 'Hiányzik az ajánlat azonosítója',
};

const SELECT_RATING: Record<Locale, string> = {
  sk: 'Prosím, vyber hodnotenie (hviezdičky).',
  cs: 'Vyberte prosím hodnocení (hvězdičky).',
  pl: 'Wybierz ocenę (gwiazdki).',
  en: 'Please select a rating (stars).',
  de: 'Bitte wählen Sie eine Bewertung (Sterne) aus.',
  hu: 'Kérjük, válasszon értékelést (csillagok).',
};

async function renderView(offerId: number | null) {
  mockApiGet.mockImplementation((url: string) => {
    if (url.startsWith('skills/')) return Promise.resolve({ data: { can_review: true, already_reviewed: false } });
    return Promise.resolve({ data: { results: [], total: 0, page: 1, page_size: 10, total_pages: 1, stats: { average: 0, breakdown: {} } } });
  });
  await act(async () => {
    render(<OfferReviewsView offerId={offerId} />);
  });
  if (offerId != null) await waitFor(() => expect(mockApiGet).toHaveBeenCalled());
}

describe.each(LOCALES)('OfferReviewsView: overenie pri odoslaní recenzie, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
    capturedOnSubmit = null;
    mockApiGet.mockReset();
    mockApiPost.mockReset();
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it.each([0, -1, 6])('hodnotenie %s vyhodí preloženú hlášku a nič neodošle', async (rating) => {
    await renderView(3);

    await expect((capturedOnSubmit as unknown as SubmitFn)(rating, 'text', [], [])).rejects.toThrow(new Error(SELECT_RATING[locale]));
    expect(mockApiPost).not.toHaveBeenCalled();
  });

  it('chýbajúce číslo ponuky vyhodí preloženú hlášku a nič neodošle', async () => {
    await renderView(null);

    await expect((capturedOnSubmit as unknown as SubmitFn)(4, 'text', [], [])).rejects.toThrow(new Error(OFFER_ID_MISSING[locale]));
    expect(mockApiPost).not.toHaveBeenCalled();
  });
});
