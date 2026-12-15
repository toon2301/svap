/**
 * Bublinka lajkov profilu v `ProfileMobileView` (nález 262, krok A4; výnimka z limitu 500 riadkov R119 i). Vlastný
 * profil: doterajšie len-zobrazenie nahrádza klikateľná `ProfileLikersBubble` a pri nule lajkov zmizne celý ozdobný
 * riadok aj s čiarami (R51). Cudzí profil: popri nezmenenom tlačidle lajku (`ProfileLikeButton`, toggle) pribudla
 * samostatná `LikersHeartButton` s ikonou palca (R119 ii) – obe tlačidlá musia fungovať nezávisle. Mockuje sa len
 * sieťový klient, dialóg so zoznamom je skutočný (rovnaký prístup ako `ProfileLikersBubble.test.tsx`).
 */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import type { User } from '@/types';
import ProfileMobileView from '../ProfileMobileView';
import { LanguageProvider } from '@/contexts/LanguageContext';

jest.unmock('@/contexts/LanguageContext');

jest.mock('../../ProfileEditFormMobile', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileOffersMobileSection', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileFeedSection', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfilePortfolioSection', () => ({ __esModule: true, default: () => null }));

const mockGet = jest.fn();

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: { feed: {} },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

type Props = ComponentProps<typeof ProfileMobileView>;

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
  profile_likes_count: 0,
} as User;

function liker(id: number, meno: string) {
  return { id, display_name: meno, slug: `u${id}`, user_type: 'individual', avatar_url: null };
}

function props(overrides: Partial<Props> = {}, userOverrides: Partial<User> = {}): Props {
  const displayUser = { ...baseUser, ...userOverrides } as User;
  return {
    user: displayUser,
    displayUser,
    isEditMode: false,
    isUploading: false,
    onPhotoUpload: jest.fn(),
    onAvatarClick: jest.fn(),
    activeTab: 'offers',
    onChangeTab: jest.fn(),
    onTabsKeyDown: jest.fn(),
    onOpenAllWebsitesModal: jest.fn(),
    isOtherUserProfile: false,
    onToggleFavorite: jest.fn(),
    onToggleProfileLike: jest.fn(),
    ...overrides,
  };
}

const bublinkaNazov = (pocet: number) => `Páči sa im to: ${pocet}`;

function vykresli(overrides: Partial<Props> = {}, userOverrides: Partial<User> = {}) {
  return render(
    <LanguageProvider>
      <ProfileMobileView {...props(overrides, userOverrides)} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  // Slovenčina je predvolená pre túto sadu testov (ako ProfileLikersBubble.test.tsx).
  localStorage.setItem('appLocale', 'sk');
});

describe('ProfileMobileView – bublinka lajkov (vlastný profil)', () => {
  it('pri nule lajkov zmizne celý riadok (bublinka aj ozdobné čiary)', () => {
    vykresli({ isOtherUserProfile: false }, { profile_likes_count: 0 });

    expect(screen.queryByRole('button', { name: /Páči sa im to/ })).toBeNull();
    expect(document.querySelector('.bg-gradient-to-r')).toBeNull();
    expect(document.querySelector('.bg-gradient-to-l')).toBeNull();
  });

  it('pri N lajkoch je bublinka s palcom a číslom, ťuk otvorí zoznam lajkujúcich', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({ data: { results: [liker(1, 'Aneta')], next: null, previous: null } });
    vykresli({ isOtherUserProfile: false }, { profile_likes_count: 3 });

    const bublinka = screen.getByRole('button', { name: bublinkaNazov(3) });
    expect(bublinka).toHaveTextContent('3');

    await user.click(bublinka);

    expect(await screen.findByText('Aneta')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/7/profile/likes/?page_size=20');
  });
});

describe('ProfileMobileView – bublinka lajkov (cudzí profil)', () => {
  it('pri nule lajkov nie je samostatná bublinka, tlačidlo lajku (toggle) ostáva', () => {
    vykresli({ isOtherUserProfile: true }, { profile_likes_count: 0 });

    expect(screen.queryByRole('button', { name: /Páči sa im to/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Páči sa mi profil/ })).toBeInTheDocument();
  });

  it('pri N lajkoch sú to dva samostatné prvky: tlačidlo lajku stále volá onToggleProfileLike', () => {
    const onToggleProfileLike = jest.fn();
    vykresli({ isOtherUserProfile: true, onToggleProfileLike }, { profile_likes_count: 3 });

    const lajkTlacidlo = screen.getByRole('button', { name: /Páči sa mi profil/ });
    const bublinka = screen.getByRole('button', { name: bublinkaNazov(3) });
    expect(lajkTlacidlo).not.toBe(bublinka);

    fireEvent.click(lajkTlacidlo);
    expect(onToggleProfileLike).toHaveBeenCalledTimes(1);
  });

  it('ťuk na bublinku pri cudzom profile otvorí zoznam a nevolá onToggleProfileLike', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({ data: { results: [liker(2, 'Boris')], next: null, previous: null } });
    const onToggleProfileLike = jest.fn();
    vykresli({ isOtherUserProfile: true, onToggleProfileLike }, { profile_likes_count: 3 });

    await user.click(screen.getByRole('button', { name: bublinkaNazov(3) }));

    expect(await screen.findByText('Boris')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/7/profile/likes/?page_size=20');
    expect(onToggleProfileLike).not.toHaveBeenCalled();
  });
});
