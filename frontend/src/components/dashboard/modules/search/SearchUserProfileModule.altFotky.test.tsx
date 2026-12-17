/**
 * Popis fotky vo fotoprehliadači cudzieho profilu (`alt` v `OfferImageGalleryLightbox`) je zobrazované
 * meno profilu, rovnaké ako nadpis profilu: u firmy `company_name`, u osoby meno a priezvisko (nález 442).
 * Zastarané `first_name` firmy po premenovaní sa tu nesmie objaviť.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import { SearchUserProfileModule } from './SearchUserProfileModule';
import { api } from '@/lib/api';
import { resetProfileFreshEntry } from '../profile/profileFreshEntry';
import { invalidateUserProfileCache } from '../profile/profileUserCache';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({
    t: (_key: string, fallback?: string) => fallback ?? _key,
  }),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
  }),
}));

jest.mock('@/hooks', () => ({
  __esModule: true,
  useIsMobile: () => false,
}));

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: {
    dashboard: { userProfile: (id: number) => `/auth/dashboard/users/${id}/` },
    users: { block: (id: number) => `/auth/users/${id}/block/` },
  },
}));

jest.mock('../favoritesApi', () => ({ __esModule: true, setFavoriteUserState: jest.fn() }));
jest.mock('../messages/messagingApi', () => ({ __esModule: true, getMessagingErrorMessage: jest.fn() }));
jest.mock('../profile/profileLikesApi', () => ({ __esModule: true, setProfileLikeState: jest.fn() }));

jest.mock('../profile/ProfileDesktopView', () => ({ __esModule: true, default: () => null }));
jest.mock('../profile/ProfileMobileView', () => ({ __esModule: true, default: () => null }));
jest.mock('../profile/ProfileWebsitesModal', () => ({ __esModule: true, default: () => null }));
jest.mock('../shared/OfferImageGalleryLightbox', () => ({
  __esModule: true,
  default: ({ alt }: { alt: string }) => <div data-testid="lightbox" data-alt={alt} />,
}));

type ProfileData = Record<string, unknown>;

const profil = (extra: ProfileData): ProfileData => ({
  id: 42,
  username: 'test_user',
  user_type: 'individual',
  first_name: '',
  last_name: '',
  is_favorited: false,
  ...extra,
});

async function popisFotky(data: ProfileData): Promise<string | null> {
  (api.get as jest.Mock).mockResolvedValue({ data });
  render(<SearchUserProfileModule userId={42} currentUserId={7} />);
  await waitFor(() => expect(screen.getByTestId('lightbox')).toBeInTheDocument());
  return screen.getByTestId('lightbox').getAttribute('data-alt');
}

beforeEach(() => {
  jest.clearAllMocks();
  window.history.replaceState(null, '', '/dashboard/users/42');
  resetProfileFreshEntry();
  invalidateUserProfileCache(42);
});

describe('SearchUserProfileModule – popis fotky podľa zobrazovaného mena', () => {
  it('firma po premenovaní má popis podľa názvu firmy, nie podľa zastaraného mena', async () => {
    const alt = await popisFotky(
      profil({ user_type: 'company', first_name: 'Test', company_name: 'Martin' }),
    );

    expect(alt).toBe('Martin');
  });

  it('osoba má popis z mena a priezviska aj s pozostatkom názvu firmy', async () => {
    const alt = await popisFotky(
      profil({
        first_name: 'Jana',
        last_name: 'Nováková',
        company_name: 'Martin',
      }),
    );

    expect(alt).toBe('Jana Nováková');
  });

  it('osoba iba s menom nemá v popise zbytočnú medzeru', async () => {
    const alt = await popisFotky(profil({ first_name: 'Jana' }));

    expect(alt).toBe('Jana');
  });

  it('firma bez názvu má popis podľa používateľského mena', async () => {
    const alt = await popisFotky(profil({ user_type: 'company', username: 'firma_user' }));

    expect(alt).toBe('firma_user');
  });

  it('bez mena aj používateľského mena sa použije záložný text Fotky', async () => {
    const alt = await popisFotky(profil({ username: '' }));

    expect(alt).toBe('Fotky');
  });
});
