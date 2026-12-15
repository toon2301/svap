/**
 * Cudzí profil na počítači (nález 429, R124): bublinka zoznamu lajkujúcich je rovnako vysoká, široká a zaoblená ako
 * tlačidlo menu vedľa nej (44 × 40 px, `rounded-2xl`) a oba majú vlastný stĺpec rovnakej šírky. Skutočná hlavička pod
 * skutočným `LanguageProvider` v šiestich jazykoch; očakávané znenia sú zapísané výslovne. Jest nepočíta rozloženie,
 * preto test porovnáva triedy, ktoré určujú rozmery; skutočné rozmery sa merali v prehliadači (karta K86, časť 4).
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import type { User } from '@/types';
import { ProfileDesktopHeader } from '../ProfileDesktopHeader';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

jest.mock('../UserAvatar', () => ({ __esModule: true, default: () => null }));
jest.mock('../view/WebsitesRow', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileDesktopSocialLinks', () => ({ ProfileDesktopSocialLinks: () => null }));

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: jest.fn() },
  endpoints: { feed: {} },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

type Jazyk = 'sk' | 'cs' | 'en' | 'pl' | 'de' | 'hu';

/** Názov bublinky (`feed.likersTitle`) a text tlačidla lajku (`profile.thumbsUp`) v každom jazyku rozhrania. */
const TEXTY: Record<Jazyk, { bublinka: string; palec: string }> = {
  sk: { bublinka: 'Páči sa im to', palec: 'Palec hore' },
  cs: { bublinka: 'Líbí se jim to', palec: 'Palec nahoru' },
  en: { bublinka: 'Liked by', palec: 'Thumbs up' },
  pl: { bublinka: 'Polubili to', palec: 'Kciuk w górę' },
  de: { bublinka: 'Gefällt', palec: 'Daumen hoch' },
  hu: { bublinka: 'Kedvelték', palec: 'Tetszik' },
};

const JAZYKY = Object.keys(TEXTY) as Jazyk[];

const baseUser = {
  id: 7,
  username: 'jana',
  email: 'j@example.com',
  first_name: 'Jana',
  last_name: 'Nováková',
  slug: 'jana',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 80,
} as User;

function vykresli(jazyk: Jazyk, pocetLajkov: number) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const props: ComponentProps<typeof ProfileDesktopHeader> = {
    displayUser: { ...baseUser, profile_likes_count: pocetLajkov } as User,
    accountType: 'personal',
    isOtherUserProfile: true,
    isUploading: false,
    onPhotoUpload: jest.fn(),
    onAvatarClick: jest.fn(),
    onOpenAllWebsitesModal: jest.fn(),
    onSendMessage: jest.fn(),
    onToggleFavorite: jest.fn(),
    onToggleProfileLike: jest.fn(),
    onHamburgerOpen: jest.fn(),
  };
  return render(
    <LanguageProvider>
      <ProfileDesktopHeader {...props} />
    </LanguageProvider>,
  );
}

/** Triedy, ktoré určujú výšku, šírku a zaoblenie prvku (bez `min-h-0`, ktorý len ruší globálnu minimálnu výšku). */
function rozmeryZTried(prvok: HTMLElement) {
  return Array.from(prvok.classList)
    .filter((trieda) => /^(h|w|rounded)-/.test(trieda))
    .sort();
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each(JAZYKY)('Cudzí profil na počítači: bublinka lajkujúcich a menu (%s)', (jazyk) => {
  it('bublinka má rovnakú výšku, šírku a zaoblenie ako menu', () => {
    vykresli(jazyk, 3);

    const bublinka = screen.getByRole('button', { name: `${TEXTY[jazyk].bublinka}: 3` });
    const menu = screen.getByRole('button', { name: 'Menu' });

    expect(rozmeryZTried(bublinka)).toEqual(['h-10', 'rounded-2xl', 'w-11']);
    expect(rozmeryZTried(menu)).toEqual(['h-10', 'rounded-2xl', 'w-11']);
    expect(rozmeryZTried(bublinka)).toEqual(rozmeryZTried(menu));
  });

  it('tlačidlo lajku má text v jazyku rozhrania a bublinka je od neho samostatný prvok', () => {
    vykresli(jazyk, 3);

    const lajk = screen.getByRole('button', { name: `${TEXTY[jazyk].palec} (3)` });
    const bublinka = screen.getByRole('button', { name: `${TEXTY[jazyk].bublinka}: 3` });
    expect(lajk).not.toBe(bublinka);
    expect(lajk).toHaveTextContent(TEXTY[jazyk].palec);
    expect(bublinka.textContent).toBe('');
  });

  it('pri nule lajkov bublinka nie je a menu má rovnaké rozmery ako pri lajkoch', () => {
    vykresli(jazyk, 0);

    expect(screen.queryByRole('button', { name: new RegExp(TEXTY[jazyk].bublinka) })).toBeNull();
    expect(rozmeryZTried(screen.getByRole('button', { name: 'Menu' }))).toEqual(['h-10', 'rounded-2xl', 'w-11']);
  });
});

describe('Cudzí profil na počítači: veľké počty lajkov v bublinke', () => {
  it('bublinka nenesie číslo, takže veľký počet (tisíce) nemení jej rozmery', () => {
    vykresli('sk', 1234567);

    const bublinka = screen.getByRole('button', { name: 'Páči sa im to: 1234567' });
    expect(bublinka.textContent).toBe('');
    expect(rozmeryZTried(bublinka)).toEqual(['h-10', 'rounded-2xl', 'w-11']);
  });
});
