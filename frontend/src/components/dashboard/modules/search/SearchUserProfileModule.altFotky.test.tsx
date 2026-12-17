/**
 * Popis fotky vo fotoprehliadači cudzieho profilu (`alt` v `OfferImageGalleryLightbox`) je zobrazované
 * meno profilu, rovnaké ako nadpis profilu: u firmy `company_name`, u osoby meno a priezvisko (nález 442).
 * Zastarané `first_name` firmy po premenovaní sa tu nesmie objaviť. Ak nie je žiadne meno, popis je text
 * `skills.photos` v jazyku rozhrania.
 *
 * Test beží so skutočným `LanguageProvider` a skutočnými súbormi s textami (globálny mock jazyka je vypnutý),
 * jazyk sa nastavuje uloženým `appLocale` ako v aplikácii. Vlastný `t`, ktorý vždy vráti záložný text, by
 * nezachytil zlý kľúč ani nepreložený text (kontrola PR #375).
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SearchUserProfileModule } from './SearchUserProfileModule';
import { api } from '@/lib/api';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import { resetProfileFreshEntry } from '../profile/profileFreshEntry';
import { invalidateUserProfileCache } from '../profile/profileUserCache';

jest.unmock('@/contexts/LanguageContext');

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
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

type Jazyk = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const KATALOGY: Record<Jazyk, { skills: { photos: string } }> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY) as Jazyk[];

/** Vykreslí cudzí profil pod skutočným `LanguageProvider` v zadanom jazyku a vráti popis fotky vo fotoprehliadači. */
async function popisFotky(data: ProfileData, jazyk: Jazyk = 'sk'): Promise<string | null> {
  localStorage.setItem('appLocale', jazyk);
  (api.get as jest.Mock).mockResolvedValue({ data });
  render(
    <LanguageProvider>
      <SearchUserProfileModule userId={42} currentUserId={7} />
    </LanguageProvider>,
  );
  await waitFor(() => expect(screen.getByTestId('lightbox')).toBeInTheDocument());
  return screen.getByTestId('lightbox').getAttribute('data-alt');
}

const originalFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  global.fetch = jest.fn();
  // Čerstvý výsledok zisťovania krajiny v úložisku (bez volania externej služby).
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }),
  );
  window.history.replaceState(null, '', '/dashboard/users/42');
  resetProfileFreshEntry();
  invalidateUserProfileCache(42);
});

afterEach(() => {
  global.fetch = originalFetch;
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

  it.each(JAZYKY)(
    'bez mena aj používateľského mena je popis text „Fotky“ v jazyku rozhrania (%s)',
    async (jazyk) => {
      const alt = await popisFotky(profil({ username: '' }), jazyk);

      expect(document.documentElement.lang).toBe(jazyk);
      expect(alt).toBe(KATALOGY[jazyk].skills.photos);
    },
  );
});
