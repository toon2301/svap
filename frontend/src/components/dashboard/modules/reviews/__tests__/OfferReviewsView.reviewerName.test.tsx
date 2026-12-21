import React from 'react';
import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';

import type { User } from '@/types';

const mockApiGet = jest.fn();
/** Prihlásený používateľ z `AuthContext` (použije sa, keď komponent nedostane prop `user`). */
let mockAuthUser: User | null = null;
/** Posledné meno recenzenta, ktoré `OfferReviewsView` odovzdal oknu „Pridať recenziu“. */
const mockZachytene: { reviewerName: string | undefined } = { reviewerName: undefined };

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
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: mockAuthUser }) }));
jest.mock('@/contexts/LanguageContext', () => {
  const t = (_k: string, fb: string) => fb;
  return { useLanguage: () => ({ t, locale: 'sk' }) };
});
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../profile/profileOffersCache', () => ({ invalidateOffersCache: jest.fn() }));

jest.mock('../OfferReviewsDesktop', () => ({ OfferReviewsDesktop: () => <div /> }));
jest.mock('../OfferReviewsMobile', () => ({ OfferReviewsMobile: () => <div /> }));
jest.mock('../DeleteReviewConfirmModal', () => ({ DeleteReviewConfirmModal: () => null }));
jest.mock('../ReportReviewModal', () => ({ ReportReviewModal: () => null }));
jest.mock('../../profile/ProfileOpeningHoursMobileModal', () => ({
  ProfileOpeningHoursMobileModal: () => null,
}));
jest.mock('../AddReviewModal', () => ({
  AddReviewModal: (props: { reviewerName: string }) => {
    mockZachytene.reviewerName = props.reviewerName;
    return null;
  },
}));

import OfferReviewsView from '../OfferReviewsView';

type Props = React.ComponentProps<typeof OfferReviewsView>;

const EMAIL = 'jana.novak@example.test';

/** Účet, ktorý sa dá upraviť podľa situácie; bez prepísania je to osobný účet bez vyplneného mena. */
function ucet(zmeny: Partial<User> = {}): User {
  return {
    id: 7,
    username: 'jana_n',
    email: EMAIL,
    first_name: '',
    last_name: '',
    company_name: '',
    user_type: 'individual',
    is_verified: true,
    is_public: true,
    ...zmeny,
  } as User;
}

async function vykresli(props: Partial<Props> = {}) {
  mockApiGet.mockImplementation((url: string) => {
    if (url.startsWith('skills/')) return Promise.resolve({ data: { can_review: true, already_reviewed: false } });
    return Promise.resolve({
      data: { results: [], total: 0, page: 1, page_size: 10, total_pages: 1, stats: { average: 0, breakdown: {} } },
    });
  });
  let vysledok!: ReturnType<typeof render>;
  await act(async () => {
    vysledok = render(<OfferReviewsView offerId={3} {...props} />);
  });
  return vysledok;
}

describe('OfferReviewsView: meno recenzenta v okne „Pridať recenziu“ (nález 450)', () => {
  beforeEach(() => {
    mockApiGet.mockReset();
    mockAuthUser = null;
    mockZachytene.reviewerName = undefined;
  });

  it.each([
    ['osobný účet s menom a priezviskom', ucet({ first_name: 'Jana', last_name: 'Nováková' }), 'personal', 'Jana Nováková'],
    ['osobný účet len s menom', ucet({ first_name: 'Jana' }), 'personal', 'Jana'],
    ['osobný účet bez vyplneného mena použije používateľské meno', ucet(), 'personal', 'jana_n'],
    ['osobný účet s medzerami namiesto mena použije používateľské meno', ucet({ first_name: '  ', last_name: ' ' }), 'personal', 'jana_n'],
    ['firemný účet s názvom firmy', ucet({ company_name: 'Firma s.r.o.', user_type: 'company' }), 'business', 'Firma s.r.o.'],
    [
      'firemný účet s názvom firmy aj osobným menom ukáže názov firmy',
      ucet({ company_name: 'Firma s.r.o.', first_name: 'Jana', last_name: 'Nováková', user_type: 'company' }),
      'business',
      'Firma s.r.o.',
    ],
    ['firemný účet bez názvu firmy použije používateľské meno', ucet({ user_type: 'company' }), 'business', 'jana_n'],
    [
      'firemný účet bez názvu firmy ukáže používateľské meno aj pri vyplnenom osobnom mene',
      ucet({ first_name: 'Jana', last_name: 'Nováková', user_type: 'company' }),
      'business',
      'jana_n',
    ],
  ] as [string, User, Props['accountType'], string][])('%s', async (_popis, user, accountType, ocakavane) => {
    await vykresli({ user, accountType });

    expect(mockZachytene.reviewerName).toBe(ocakavane);
  });

  it('typ účtu určuje prop accountType, nie pole user_type používateľa', async () => {
    await vykresli({
      user: ucet({ company_name: 'Firma s.r.o.', first_name: 'Jana', last_name: 'Nováková', user_type: 'individual' }),
      accountType: 'business',
    });
    expect(mockZachytene.reviewerName).toBe('Firma s.r.o.');

    await vykresli({
      user: ucet({ company_name: 'Firma s.r.o.', first_name: 'Jana', last_name: 'Nováková', user_type: 'company' }),
      accountType: 'personal',
    });
    expect(mockZachytene.reviewerName).toBe('Jana Nováková');
  });

  it('bez zadaného typu účtu sa berie osobný účet', async () => {
    await vykresli({ user: ucet({ company_name: 'Firma s.r.o.', first_name: 'Jana', user_type: 'company' }) });

    expect(mockZachytene.reviewerName).toBe('Jana');
  });

  it.each([
    ['personal', ucet()],
    ['personal', ucet({ first_name: ' ', last_name: '' })],
    ['business', ucet({ user_type: 'company' })],
    ['business', ucet({ company_name: '   ', user_type: 'company' })],
  ] as [Props['accountType'], User][])(
    'záloha mena nikdy nie je e-mail (%s, účet č. %#)',
    async (accountType, user) => {
      await vykresli({ user, accountType });

      expect(mockZachytene.reviewerName).not.toBe(EMAIL);
      expect(mockZachytene.reviewerName).not.toContain('@');
      expect(mockZachytene.reviewerName).toBe('jana_n');
    },
  );

  it('bez mena aj používateľského mena ostane meno prázdne a e-mail sa neukáže', async () => {
    await vykresli({ user: ucet({ username: '' }), accountType: 'personal' });
    expect(mockZachytene.reviewerName).toBe('');

    await vykresli({ user: ucet({ username: '', user_type: 'company' }), accountType: 'business' });
    expect(mockZachytene.reviewerName).toBe('');
  });

  it('zmena typu účtu prepočíta meno recenzenta', async () => {
    const user = ucet({ company_name: 'Firma s.r.o.', first_name: 'Jana', last_name: 'Nováková', user_type: 'company' });
    const { rerender } = await vykresli({ user, accountType: 'personal' });
    expect(mockZachytene.reviewerName).toBe('Jana Nováková');

    await act(async () => {
      rerender(<OfferReviewsView offerId={3} user={user} accountType="business" />);
    });

    expect(mockZachytene.reviewerName).toBe('Firma s.r.o.');
  });

  it('bez prihláseného používateľa je meno prázdne', async () => {
    await vykresli({ user: null });

    expect(mockZachytene.reviewerName).toBe('');
  });

  it('používateľ z propu má prednosť pred používateľom z prihlásenia', async () => {
    mockAuthUser = ucet({ first_name: 'Iná', last_name: 'Osoba', username: 'ina_osoba' });

    await vykresli({ user: ucet({ first_name: 'Jana', last_name: 'Nováková' }) });

    expect(mockZachytene.reviewerName).toBe('Jana Nováková');
  });

  it('bez propu user sa použije prihlásený používateľ a jeho záloha je používateľské meno', async () => {
    mockAuthUser = ucet({ username: 'ina_osoba' });

    await vykresli();

    expect(mockZachytene.reviewerName).toBe('ina_osoba');
  });
});
