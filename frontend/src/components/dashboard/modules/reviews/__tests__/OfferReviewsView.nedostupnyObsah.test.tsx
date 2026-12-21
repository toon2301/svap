import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockApiGet = jest.fn();
const mockToast = jest.fn();

/**
 * Zjednodušený model histórie prehliadača, ktorý zodpovedá správaniu routera: `push` pridá nový záznam
 * (záznamy pred ním zostanú), `replace` prepíše aktuálny záznam a `back` sa vráti o jeden záznam.
 * Skutočné tlačidlo Späť v prehliadači sa overuje v Chromiu (karta K93, kontrola v prehliadači).
 */
const mockHistory = { entries: [] as string[], index: 0 };

function nastavHistoriu(...entries: string[]) {
  mockHistory.entries = entries;
  mockHistory.index = entries.length - 1;
}

const aktualnaAdresa = () => mockHistory.entries[mockHistory.index];

const mockRouterPush = jest.fn((url: string) => {
  mockHistory.entries = [...mockHistory.entries.slice(0, mockHistory.index + 1), url];
  mockHistory.index += 1;
});
const mockRouterReplace = jest.fn((url: string) => {
  mockHistory.entries[mockHistory.index] = url;
});
const mockRouterBack = jest.fn(() => {
  if (mockHistory.index > 0) mockHistory.index -= 1;
});
const mockRouter = { push: mockRouterPush, replace: mockRouterReplace, back: mockRouterBack };

jest.mock('@/lib/api', () => ({
  api: {
    get: (...args: unknown[]) => mockApiGet(...args),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
  endpoints: {
    skills: { detail: (id: number) => `skills/${id}` },
    reviews: {
      list: (id: number) => `reviews-list/${id}`,
      detail: (id: number) => `review-detail/${id}`,
      like: (id: number) => `review-like/${id}`,
    },
  },
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 1 } }) }));
// Stabilná referencia t (ako reálny LanguageContext, kde je t memoizované cez useCallback).
jest.mock('@/contexts/LanguageContext', () => {
  const t = (_k: string, fb: string) => fb;
  return { useLanguage: () => ({ t }) };
});
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('review_id=5'),
  useRouter: () => mockRouter,
}));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: (...a: unknown[]) => mockToast(...a) }));
jest.mock('../../profile/profileOffersCache', () => ({ invalidateOffersCache: jest.fn() }));

jest.mock('../OfferReviewsDesktop', () => ({ OfferReviewsDesktop: () => <div /> }));
jest.mock('../OfferReviewsMobile', () => ({ OfferReviewsMobile: () => <div /> }));
jest.mock('../AddReviewModal', () => ({ AddReviewModal: () => null }));
jest.mock('../DeleteReviewConfirmModal', () => ({ DeleteReviewConfirmModal: () => null }));
jest.mock('../ReportReviewModal', () => ({ ReportReviewModal: () => null }));
jest.mock('../../profile/ProfileOpeningHoursMobileModal', () => ({
  ProfileOpeningHoursMobileModal: () => null,
}));

import OfferReviewsView from '../OfferReviewsView';

const ADRESA_RECENZII = '/dashboard/offers/5/reviews?review_id=5';
const PREDOSLA_STRANKA = '/dashboard/users/jana-novak';

/** Ponuka 5 už neexistuje (404), čo spustí overenie recenzie z upozornenia; `detail` určuje odpoveď na ňu. */
function zmazanaPonuka(detail: () => Promise<unknown>) {
  mockApiGet.mockImplementation((url: string) => {
    if (url.startsWith('skills/')) return Promise.reject({ response: { status: 404 } });
    if (url.startsWith('review-detail/')) return detail();
    if (url.startsWith('reviews-list/')) return Promise.reject({ response: { status: 404 } });
    return Promise.resolve({ data: {} });
  });
}

describe('OfferReviewsView: nedostupný obsah a tlačidlo Späť (nález 174)', () => {
  beforeEach(() => {
    mockApiGet.mockReset();
    mockToast.mockReset();
    mockRouterPush.mockClear();
    mockRouterReplace.mockClear();
    mockRouterBack.mockClear();
    // Do recenzií sa prišlo z profilu, takže tá stránka je v histórii tesne pred nimi.
    nastavHistoriu(PREDOSLA_STRANKA, ADRESA_RECENZII);
  });

  it.each([
    ['recenzia sa nenašla (404)', () => Promise.reject({ response: { status: 404 } })],
    ['profil nie je dostupný (403)', () => Promise.reject({ response: { status: 403 } })],
    [
      'odpoveď bez použiteľného používateľa',
      () => Promise.resolve({ data: { offer: null, reviewed_user_id: null } }),
    ],
  ])(
    '%s: nástenka nahradí záznam recenzií a Späť vedie na predošlú stránku',
    async (_popis, detail) => {
      zmazanaPonuka(detail);

      render(<OfferReviewsView offerId={5} />);

      await waitFor(() => expect(aktualnaAdresa()).toBe('/dashboard'));
      expect(mockRouterReplace).toHaveBeenCalledTimes(1);
      expect(mockRouterPush).not.toHaveBeenCalled();
      // Záznam recenzií je prepísaný, nie ponechaný pod nástenkou, takže história nenarástla.
      expect(mockHistory.entries).toEqual([PREDOSLA_STRANKA, '/dashboard']);
      expect(mockHistory.entries).not.toContain(ADRESA_RECENZII);

      mockRouterBack();
      expect(aktualnaAdresa()).toBe(PREDOSLA_STRANKA);
    },
  );

  it('po presmerovaní na nástenku sa Späť nevracia na adresu recenzií ani po opakovanom stlačení', async () => {
    zmazanaPonuka(() => Promise.reject({ response: { status: 404 } }));

    render(<OfferReviewsView offerId={5} />);
    await waitFor(() => expect(aktualnaAdresa()).toBe('/dashboard'));

    mockRouterBack();
    mockRouterBack();

    expect(aktualnaAdresa()).toBe(PREDOSLA_STRANKA);
    expect(mockHistory.entries).not.toContain(ADRESA_RECENZII);
  });

  it('úspešné presmerovanie na profil recenzovaného nemení históriu cez router', async () => {
    zmazanaPonuka(() => Promise.resolve({ data: { offer: null, reviewed_user_id: 42 } }));
    const dispatchSpy = jest.spyOn(window, 'dispatchEvent');

    render(<OfferReviewsView offerId={5} />);

    await waitFor(() => expect(mockToast).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        dispatchSpy.mock.calls.some(([evt]) => evt instanceof CustomEvent && evt.type === 'goToUserProfile'),
      ).toBe(true),
    );
    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockHistory.entries).toEqual([PREDOSLA_STRANKA, ADRESA_RECENZII]);

    dispatchSpy.mockRestore();
  });

  it('existujúca ponuka: stránka recenzií ostáva v histórii a nič sa nepresmerúva', async () => {
    mockApiGet.mockImplementation((url: string) => {
      if (url.startsWith('skills/')) return Promise.resolve({ data: { id: 5 } });
      return Promise.resolve({
        data: { results: [], total: 0, page: 1, page_size: 10, total_pages: 1, stats: { average: 0, breakdown: {} } },
      });
    });

    await act(async () => {
      render(<OfferReviewsView offerId={5} />);
    });
    await waitFor(() => expect(mockApiGet).toHaveBeenCalledWith('reviews-list/5', expect.anything()));

    expect(mockToast).not.toHaveBeenCalled();
    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockHistory.entries).toEqual([PREDOSLA_STRANKA, ADRESA_RECENZII]);
  });
});
