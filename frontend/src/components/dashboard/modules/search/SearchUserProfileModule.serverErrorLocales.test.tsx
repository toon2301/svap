/**
 * Cudzí profil: chyby servera pri načítaní profilu, pridaní k obľúbeným a lajku profilu sa ukážu v jazyku aplikácie
 * (nález 385, časť 5E). Server posiela text po slovensky a popri ňom `error_code`; v češtine, poľštine, nemčine,
 * maďarčine a angličtine sa dovtedy ukázal slovenský text. Test beží so skutočným `LanguageProvider` a katalógmi.
 */

import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';

import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import { api } from '@/lib/api';
import { setFavoriteUserState } from '../favoritesApi';
import { setProfileLikeState } from '../profile/profileLikesApi';
import { invalidateUserProfileCache } from '../profile/profileUserCache';
import { SearchUserProfileModule } from './SearchUserProfileModule';
import sk from '../../../../../messages/sk.json';
import en from '../../../../../messages/en.json';
import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import pl from '../../../../../messages/pl.json';
import hu from '../../../../../messages/hu.json';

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
jest.mock('@/hooks', () => ({ __esModule: true, useIsMobile: () => false }));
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
jest.mock('../profile/profileOffersCache', () => ({ __esModule: true, invalidateOffersCache: jest.fn() }));
jest.mock('./hooks/useSearchApi', () => ({ __esModule: true, invalidateSearchCacheForUser: jest.fn() }));
jest.mock('./recentSearchStorage', () => ({ __esModule: true, removeUserFromRecentSearches: jest.fn() }));
jest.mock('../profile/ProfileMobileView', () => ({ __esModule: true, default: () => null }));
jest.mock('../profile/ProfileWebsitesModal', () => ({ __esModule: true, default: () => null }));
jest.mock('../shared/OfferImageGalleryLightbox', () => ({ __esModule: true, default: () => null }));
jest.mock('../profile/ProfileDesktopView', () => ({
  __esModule: true,
  default: (props: {
    onToggleFavorite: () => void;
    onToggleProfileLike: () => void;
    isFavorited: boolean;
  }) => (
    <div>
      <button type="button" onClick={props.onToggleFavorite}>
        {props.isFavorited ? 'remove favorite' : 'add favorite'}
      </button>
      <button type="button" onClick={props.onToggleProfileLike}>
        like profile
      </button>
    </div>
  ),
}));

type Dictionary = Record<string, unknown>;
const DICTIONARIES: Record<string, Dictionary> = { sk, en, cs, de, pl, hu };
const LOCALES = Object.keys(DICTIONARIES);

/** Text z katalógu daného jazyka podľa kľúča `a.b.c`; chýbajúci text zhodí test. */
function text(locale: string, key: string): string {
  const value = key
    .split('.')
    .reduce<unknown>(
      (current, segment) =>
        current && typeof current === 'object' ? (current as Dictionary)[segment] : undefined,
      DICTIONARIES[locale],
    );
  if (typeof value !== 'string') throw new Error(`${locale}: chýba text ${key}`);
  return value;
}

/** Telo chyby tak, ako ho posiela server: text po slovensky a kód. */
const failure = (status: number, error: string, errorCode?: string) => ({
  response: { status, data: errorCode ? { error, error_code: errorCode } : { error } },
});

const USER_NOT_FOUND = failure(404, 'Používateľ nebol nájdený.', 'user_not_found');
const FAVORITE_OWN = failure(400, 'Nemôžeš si pridať vlastný profil do obľúbených.', 'favorite_own_profile');
const LIKE_OWN = failure(400, 'Nemôžeš označiť vlastný profil ako páči sa mi.', 'profile_like_own');
const SERVER_ERROR = failure(500, 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.', 'server_error');

function renderIn(locale: string, userExtra: Record<string, unknown> = {}, ui?: React.ReactElement) {
  localStorage.setItem('appLocale', locale);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  (api.get as jest.Mock).mockResolvedValue({
    data: {
      id: 42,
      user_type: 'personal',
      first_name: 'Jana',
      last_name: 'Nováková',
      is_favorited: false,
      is_profile_liked_by_me: false,
      profile_likes_count: 0,
      ...userExtra,
    },
  });
  return render(
    <LanguageProvider>{ui ?? <SearchUserProfileModule userId={42} currentUserId={7} />}</LanguageProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  invalidateUserProfileCache(42);
  window.history.replaceState(null, '', '/dashboard/users/42');
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe.each(LOCALES)('jazyk %s: chyby servera pri akciách na profile', (locale) => {
  const toastText = () => (toast.error as jest.Mock).mock.calls.at(-1)?.[0];

  it('pridanie k obľúbeným: používateľ sa medzitým zablokoval alebo zmizol (404 `user_not_found`)', async () => {
    (setFavoriteUserState as jest.Mock).mockRejectedValue(USER_NOT_FOUND);
    renderIn(locale);

    fireEvent.click(await screen.findByRole('button', { name: 'add favorite' }));

    await waitFor(() => expect(toastText()).toBe(text(locale, 'apiErrors.user_not_found')));
  });

  it('pridanie vlastného profilu k obľúbeným (400 `favorite_own_profile`)', async () => {
    (setFavoriteUserState as jest.Mock).mockRejectedValue(FAVORITE_OWN);
    renderIn(locale);

    fireEvent.click(await screen.findByRole('button', { name: 'add favorite' }));

    await waitFor(() => expect(toastText()).toBe(text(locale, 'apiErrors.favorite_own_profile')));
  });

  it('lajk vlastného profilu (400 `profile_like_own`)', async () => {
    (setProfileLikeState as jest.Mock).mockRejectedValue(LIKE_OWN);
    renderIn(locale);

    fireEvent.click(await screen.findByRole('button', { name: 'like profile' }));

    await waitFor(() => expect(toastText()).toBe(text(locale, 'apiErrors.profile_like_own')));
  });

  it('lajk profilu, ktorý zmizol (404 `user_not_found`)', async () => {
    (setProfileLikeState as jest.Mock).mockRejectedValue(USER_NOT_FOUND);
    renderIn(locale);

    fireEvent.click(await screen.findByRole('button', { name: 'like profile' }));

    await waitFor(() => expect(toastText()).toBe(text(locale, 'apiErrors.user_not_found')));
  });
});

describe.each(LOCALES)('jazyk %s: chyba načítania profilu', (locale) => {
  it('neočakávaná chyba servera (500 `server_error`): text v jazyku aplikácie a žiadny slovenský text', async () => {
    localStorage.setItem('appLocale', locale);
    localStorage.setItem(
      GEO_DETECTION_CACHE_KEY,
      JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
    );
    (api.get as jest.Mock).mockRejectedValue(SERVER_ERROR);
    render(
      <LanguageProvider>
        <SearchUserProfileModule userId={42} currentUserId={7} />
      </LanguageProvider>,
    );

    expect(await screen.findByText(text(locale, 'apiErrors.server_error'))).toBeInTheDocument();
    if (locale !== 'sk') {
      expect(document.body).not.toHaveTextContent('Došlo k neočakávanej chybe');
    }
  });
});

describe('chyba servera bez prekladu', () => {
  it('neznámy kód a chyba bez kódu ukážu text zo servera tak, ako prišiel', async () => {
    (setFavoriteUserState as jest.Mock).mockRejectedValueOnce(failure(400, 'Text zo servera', 'taky_kod_neexistuje'));
    (setFavoriteUserState as jest.Mock).mockRejectedValueOnce(failure(400, 'Iný text zo servera'));
    renderIn('en');

    fireEvent.click(await screen.findByRole('button', { name: 'add favorite' }));
    await waitFor(() => expect(toast.error).toHaveBeenLastCalledWith('Text zo servera'));

    fireEvent.click(screen.getByRole('button', { name: 'add favorite' }));
    await waitFor(() => expect(toast.error).toHaveBeenLastCalledWith('Iný text zo servera'));
  });
});

describe('zmena jazyka pri zobrazenej chybe servera', () => {
  function LocaleSwitch({ to }: { to: string }) {
    const { setLocale } = useLanguage();
    return (
      <button type="button" onClick={() => setLocale(to as never)}>
        switch locale
      </button>
    );
  }

  it('hotová chyba načítania s kódom sa po zmene jazyka prepíše do nového jazyka bez nového načítania', async () => {
    (api.get as jest.Mock).mockRejectedValue(SERVER_ERROR);
    localStorage.setItem('appLocale', 'sk');
    localStorage.setItem(
      GEO_DETECTION_CACHE_KEY,
      JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
    );
    render(
      <LanguageProvider>
        <LocaleSwitch to="cs" />
        <SearchUserProfileModule userId={42} currentUserId={7} />
      </LanguageProvider>,
    );
    expect(await screen.findByText(text('sk', 'apiErrors.server_error'))).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'switch locale' }));
    });

    expect(screen.getByText(text('cs', 'apiErrors.server_error'))).toBeInTheDocument();
    expect(screen.queryByText(text('sk', 'apiErrors.server_error'))).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledTimes(1);
  });
});
