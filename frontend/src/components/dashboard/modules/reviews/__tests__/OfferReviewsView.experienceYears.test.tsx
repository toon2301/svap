import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';

const mockApiGet = jest.fn();

/** Skutočné jazykové súbory aplikácie: `t` z nich číta preklady vo vybranom jazyku a `locale` určuje tvary množného čísla. */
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
  api: { get: (...args: unknown[]) => mockApiGet(...args), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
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

// Ľahká náhrada desktopového podstromu: ukáže len text praxe, ktorý mu `OfferReviewsView` odovzdá.
jest.mock('../OfferReviewsDesktop', () => ({
  OfferReviewsDesktop: ({ experienceText }: { experienceText: string | null }) => (
    <span data-testid="experience">{experienceText ?? 'bez praxe'}</span>
  ),
}));
jest.mock('../OfferReviewsMobile', () => ({ OfferReviewsMobile: () => <div /> }));
jest.mock('../AddReviewModal', () => ({ AddReviewModal: () => null }));
jest.mock('../DeleteReviewConfirmModal', () => ({ DeleteReviewConfirmModal: () => null }));
jest.mock('../ReportReviewModal', () => ({ ReportReviewModal: () => null }));
jest.mock('../../profile/ProfileOpeningHoursMobileModal', () => ({ ProfileOpeningHoursMobileModal: () => null }));

import OfferReviewsView from '../OfferReviewsView';

/**
 * Dĺžka praxe na obrazovke recenzií (nález 382): text praxe je v jazyku rozhrania so správnym tvarom slova „rok“. Pred opravou mali kľúče
 * bodku v názve, `t()` ich nenašiel a vo všetkých jazykoch sa ukázal slovenský záložný text („3 roky“, „7 rokov“). Obrazovka sa vykreslí
 * skutočným `OfferReviewsView` (výnimka z pravidla 500 riadkov schválená v R85 (ii) výhradne v rámci nálezu 176).
 */
const OCAKAVANE: Array<[string, number, string]> = [
  ['sk', 1, '1 rok'],
  ['sk', 3, '3 roky'],
  ['sk', 7, '7 rokov'],
  ['cs', 3, '3 roky'],
  ['cs', 7, '7 let'],
  ['pl', 1, '1 rok'],
  ['pl', 3, '3 lata'],
  ['pl', 22, '22 lata'],
  ['pl', 7, '7 lat'],
  ['en', 1, '1 year'],
  ['en', 3, '3 years'],
  ['de', 1, '1 Jahr'],
  ['de', 7, '7 Jahre'],
  ['hu', 1, '1 év'],
  ['hu', 7, '7 év'],
];

async function vykresli(experienceYears: number | null) {
  mockApiGet.mockImplementation((url: string) => {
    if (url.startsWith('skills/')) {
      return Promise.resolve({ data: { id: 3, can_review: false, already_reviewed: false, experience_years: experienceYears } });
    }
    return Promise.resolve({
      data: { results: [], total: 0, page: 1, page_size: 10, total_pages: 1, stats: { average: 0, breakdown: {} } },
    });
  });
  let vykreslene: ReturnType<typeof render> | undefined;
  await act(async () => {
    vykreslene = render(<OfferReviewsView offerId={3} />);
  });
  await waitFor(() => expect(mockApiGet).toHaveBeenCalledTimes(2));
  return vykreslene as ReturnType<typeof render>;
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  mockLocale = 'sk';
});

describe('OfferReviewsView: dĺžka praxe v jazyku rozhrania (nález 382)', () => {
  it.each(OCAKAVANE)('%s: počet rokov praxe %i sa ukáže ako „%s“', async (locale, roky, text) => {
    mockLocale = locale;

    await vykresli(roky);

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.getByTestId('experience')).toHaveTextContent(text);
  });

  it('bez praxe (null alebo 0) obrazovka nič nezobrazí', async () => {
    await vykresli(null);

    expect(screen.getByTestId('experience')).toHaveTextContent('bez praxe');
  });

  it('po zmene jazyka sa text praxe na už vykreslenej obrazovke prepočíta bez opätovného načítania', async () => {
    const { rerender } = await vykresli(3);
    expect(screen.getByTestId('experience')).toHaveTextContent('3 roky');

    mockLocale = 'en';
    rerender(<OfferReviewsView offerId={3} />);

    expect(screen.getByTestId('experience')).toHaveTextContent('3 years');
    expect(screen.queryByText('3 roky')).not.toBeInTheDocument();
    expect(mockApiGet).toHaveBeenCalledTimes(2);
  });
});
