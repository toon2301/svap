/**
 * Bublinka lajkov profilu v `ProfileDesktopHeader` (nález 262, krok A4). Vlastný profil: doterajšie len-zobrazenie
 * nahrádza klikateľná `ProfileLikersBubble` a pri nule lajkov zmizne celý ozdobný riadok aj s čiarami (R51). Cudzí
 * profil: popri nezmenenom tlačidle lajku (`ProfileLikeButton`, toggle) pribudla samostatná `LikersHeartButton`
 * s ikonou palca (R119 ii) – obe tlačidlá musia fungovať nezávisle. Mockuje sa len sieťový klient, dialóg so
 * zoznamom je skutočný (rovnaký prístup ako `ProfileLikersBubble.test.tsx`).
 */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import type { User } from '@/types';
import { ProfileDesktopHeader } from '../ProfileDesktopHeader';
import { LanguageProvider } from '@/contexts/LanguageContext';

jest.unmock('@/contexts/LanguageContext');

jest.mock('../UserAvatar', () => ({ __esModule: true, default: () => null }));
jest.mock('../view/WebsitesRow', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileDesktopSocialLinks', () => ({ ProfileDesktopSocialLinks: () => null }));

const mockGet = jest.fn();

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: { feed: {} },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

type Props = ComponentProps<typeof ProfileDesktopHeader>;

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

function renderHeader(overrides: Partial<Props> = {}, userOverrides: Partial<User> = {}) {
  const props: Props = {
    displayUser: { ...baseUser, ...userOverrides } as User,
    accountType: 'personal',
    isOtherUserProfile: false,
    isUploading: false,
    onPhotoUpload: jest.fn(),
    onAvatarClick: jest.fn(),
    onOpenAllWebsitesModal: jest.fn(),
    onSendMessage: jest.fn(),
    onToggleFavorite: jest.fn(),
    onToggleProfileLike: jest.fn(),
    onHamburgerOpen: jest.fn(),
    ...overrides,
  };
  return {
    ...render(
      <LanguageProvider>
        <ProfileDesktopHeader {...props} />
      </LanguageProvider>,
    ),
    props,
  };
}

const bublinkaNazov = (pocet: number) => `Páči sa im to: ${pocet}`;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  // Slovenčina je predvolená pre túto sadu testov (ako ProfileLikersBubble.test.tsx).
  localStorage.setItem('appLocale', 'sk');
});

describe('ProfileDesktopHeader – bublinka lajkov (vlastný profil)', () => {
  it('pri nule lajkov zmizne celý riadok (bublinka aj ozdobné čiary)', () => {
    renderHeader({ isOtherUserProfile: false }, { profile_likes_count: 0 });

    expect(screen.queryByRole('button', { name: /Páči sa im to/ })).toBeNull();
    expect(document.querySelector('.bg-gradient-to-r')).toBeNull();
    expect(document.querySelector('.bg-gradient-to-l')).toBeNull();
  });

  it('pri N lajkoch je bublinka s palcom a číslom, ťuk otvorí zoznam lajkujúcich', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({ data: { results: [liker(1, 'Aneta')], next: null, previous: null } });
    renderHeader({ isOtherUserProfile: false }, { profile_likes_count: 3 });

    const bublinka = screen.getByRole('button', { name: bublinkaNazov(3) });
    expect(bublinka).toHaveTextContent('3');

    await user.click(bublinka);

    expect(await screen.findByText('Aneta')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/7/profile/likes/?page_size=20');
  });
});

describe('ProfileDesktopHeader – bublinka lajkov (cudzí profil)', () => {
  it('pri nule lajkov nie je samostatná bublinka, tlačidlo lajku (toggle) ostáva', () => {
    renderHeader({ isOtherUserProfile: true }, { profile_likes_count: 0 });

    expect(screen.queryByRole('button', { name: /Páči sa im to/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Palec hore \(/ })).toBeInTheDocument();
  });

  it('pri N lajkoch sú to dva samostatné prvky: tlačidlo lajku stále volá onToggleProfileLike', () => {
    const { props } = renderHeader({ isOtherUserProfile: true }, { profile_likes_count: 3 });

    const lajkTlacidlo = screen.getByRole('button', { name: /Palec hore \(/ });
    const bublinka = screen.getByRole('button', { name: bublinkaNazov(3) });
    expect(lajkTlacidlo).not.toBe(bublinka);

    fireEvent.click(lajkTlacidlo);
    expect(props.onToggleProfileLike).toHaveBeenCalledTimes(1);
  });

  it('ťuk na bublinku pri cudzom profile otvorí zoznam a nevolá onToggleProfileLike', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({ data: { results: [liker(2, 'Boris')], next: null, previous: null } });
    const { props } = renderHeader({ isOtherUserProfile: true }, { profile_likes_count: 3 });

    await user.click(screen.getByRole('button', { name: bublinkaNazov(3) }));

    expect(await screen.findByText('Boris')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/7/profile/likes/?page_size=20');
    expect(props.onToggleProfileLike).not.toHaveBeenCalled();
  });

  // Pri nule lajkov LikersHeartButton vracia null, takže v gride chýba 4. dieťa – bez 4-stĺpcovej šablóny by
  // menu tlačidlo zostalo vedľa prázdneho stĺpca bublinky (nález z PR #369, po nálezu 429 sú oba stĺpce 2.75rem).
  it('pri nule lajkov má grid 4 stĺpce (menu tlačidlo si drží šírku 2.75rem)', () => {
    renderHeader({ isOtherUserProfile: true }, { profile_likes_count: 0 });

    const gridKontajner = document.querySelector('[class*="grid-cols-"]');
    expect(gridKontajner).toHaveClass('grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem]');
    expect(gridKontajner).not.toHaveClass(
      'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2.75rem]',
    );
  });

  it('pri N lajkoch má grid 5 stĺpcov (stĺpec bublinky je rovnako široký ako stĺpec menu)', () => {
    renderHeader({ isOtherUserProfile: true }, { profile_likes_count: 3 });

    const gridKontajner = document.querySelector('[class*="grid-cols-"]');
    expect(gridKontajner).toHaveClass('grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2.75rem]');
    expect(gridKontajner).not.toHaveClass('grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2rem_2.75rem]');
  });
});
