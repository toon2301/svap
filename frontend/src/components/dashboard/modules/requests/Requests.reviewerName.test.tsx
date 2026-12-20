import React from 'react';
import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';

/**
 * Meno recenzenta v okne „Pridať recenziu“ (nález 272): predtým sa pri chýbajúcom osobnom mene
 * ukázal e-mail, takže firemný účet bez mena a priezviska ukázal e-mail namiesto názvu firmy.
 * Oprava používa `getProfileDisplayName` (rovnaký pomocník ako profil a vyhľadávanie, K91).
 */

let mockUser: Record<string, unknown> | null = null;

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser }),
}));
jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: 'sk', searchCountry: 'SK', t: (_key: string, fallback?: string) => fallback ?? _key }),
}));
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('../../contexts/RequestsNotificationsContext', () => ({
  useRequestsNotifications: () => ({ markAllRead: jest.fn(), unreadCount: 0 }),
}));
jest.mock('./useRequestUnreadAutoRead', () => ({ useRequestUnreadAutoRead: () => undefined }));
jest.mock('./requestsApi', () => ({
  fetchSkillRequests: jest.fn(() => Promise.resolve({ received: [], sent: [] })),
  getSkillRequestActionErrorMessage: jest.fn(() => 'chyba'),
  updateSkillRequest: jest.fn(),
  requestCompletion: jest.fn(),
  confirmCompletion: jest.fn(),
  terminateSkillRequest: jest.fn(),
}));
jest.mock('./ui/RequestsSkeletonList', () => ({ RequestsSkeletonList: () => null }));
jest.mock('./ui/RequestsEmptyState', () => ({ RequestsEmptyState: () => null }));
jest.mock('./RequestRow', () => ({ RequestRow: () => null }));
jest.mock('./RequestMobileCard', () => ({ RequestMobileCard: () => null }));
jest.mock('./RequestDetailModal', () => ({ RequestDetailModal: () => null }));
jest.mock('./TerminateExchangeModal', () => ({ TerminateExchangeModal: () => null }));

let capturedReviewerName: string | null = null;
jest.mock('../reviews/AddReviewModal', () => ({
  AddReviewModal: (props: { reviewerName: string }) => {
    capturedReviewerName = props.reviewerName;
    return null;
  },
}));

import { RequestsDesktop } from './RequestsDesktop';
import { RequestsMobile } from './RequestsMobile';

const VIEWS = [
  ['desktopové zobrazenie', RequestsDesktop],
  ['mobilné zobrazenie', RequestsMobile],
] as const;

describe('Meno recenzenta v okne Pridať recenziu (nález 272)', () => {
  beforeEach(() => {
    capturedReviewerName = null;
  });

  it.each(VIEWS)('%s: firemný účet bez osobného mena ukáže názov firmy, nie e-mail', async (_label, View) => {
    mockUser = {
      user_type: 'company',
      company_name: 'Acme s.r.o.',
      username: 'acme',
      first_name: '',
      last_name: '',
      email: 'acme@example.test',
      avatar_url: null,
    };

    await act(async () => {
      render(<View />);
    });

    expect(capturedReviewerName).toBe('Acme s.r.o.');
  });

  it.each(VIEWS)('%s: firemný účet bez názvu firmy ukáže používateľské meno, nie e-mail', async (_label, View) => {
    mockUser = {
      user_type: 'company',
      company_name: '',
      username: 'acme',
      first_name: '',
      last_name: '',
      email: 'acme@example.test',
      avatar_url: null,
    };

    await act(async () => {
      render(<View />);
    });

    expect(capturedReviewerName).toBe('acme');
  });

  it.each(VIEWS)('%s: osobný účet s menom ukáže meno a priezvisko (bez zmeny správania)', async (_label, View) => {
    mockUser = {
      user_type: 'individual',
      company_name: '',
      username: 'peter123',
      first_name: 'Peter',
      last_name: 'Novák',
      email: 'peter@example.test',
      avatar_url: null,
    };

    await act(async () => {
      render(<View />);
    });

    expect(capturedReviewerName).toBe('Peter Novák');
  });

  it.each(VIEWS)('%s: osobný účet bez mena ukáže používateľské meno, nie e-mail', async (_label, View) => {
    mockUser = {
      user_type: 'individual',
      company_name: '',
      username: 'peter123',
      first_name: '',
      last_name: '',
      email: 'peter@example.test',
      avatar_url: null,
    };

    await act(async () => {
      render(<View />);
    });

    expect(capturedReviewerName).toBe('peter123');
  });
});
