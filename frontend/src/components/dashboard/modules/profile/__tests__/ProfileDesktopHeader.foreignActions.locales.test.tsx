/**
 * Riadok tlačidiel pod menom (nález 430): texty „+ Pridať k obľúbeným“/„Odobrať z obľúbených“, „Ponúkam/Hľadám“ a
 * „Palec hore“ v jazyku aplikácie. Doplnenie k `ProfileDesktopHeader.foreignActions.test.tsx`, ktorý beží so
 * slovenským globálnym mockom z `jest.setup.js` a vopred zvolenými šírkami sond – overuje teda mechanizmus
 * prepínania tried, nie skutočné preklady, kvôli ktorým nález vznikol (POSTUP.md, časť 12, bod 2). Tu sa používa
 * skutočný `LanguageProvider` a uložený `appLocale`, rovnaký vzor ako `ProfileForeignMenu.locales.test.tsx`.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import type { User } from '@/types';
import { ProfileDesktopHeader } from '../ProfileDesktopHeader';

jest.unmock('@/contexts/LanguageContext');

jest.mock('../UserAvatar', () => ({ __esModule: true, default: () => null }));
jest.mock('../view/WebsitesRow', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileDesktopSocialLinks', () => ({ ProfileDesktopSocialLinks: () => null }));

type Props = ComponentProps<typeof ProfileDesktopHeader>;

const LOCALES = ['sk', 'en', 'cs', 'de', 'pl', 'hu'] as const;
type Locale = (typeof LOCALES)[number];

const ADD_TO_FAVORITES: Record<Locale, string> = {
  sk: '+ Pridať k obľúbeným',
  en: '+ Add to favorites',
  cs: '+ Přidat do oblíbených',
  de: '+ Zu Favoriten hinzufügen',
  pl: '+ Dodaj do ulubionych',
  hu: '+ Kedvencekhez adás',
};
const REMOVE_FROM_FAVORITES: Record<Locale, string> = {
  sk: 'Odobrať z obľúbených',
  en: 'Remove from favorites',
  cs: 'Odebrat z oblíbených',
  de: 'Aus Favoriten entfernen',
  pl: 'Usuń z ulubionych',
  hu: 'Eltávolítás a kedvencek közül',
};
const SKILLS: Record<Locale, string> = {
  sk: 'Ponúkam/Hľadám',
  en: 'Offers / Looking for',
  cs: 'Nabízím/Hledám',
  de: 'Anbieten/Suche',
  pl: 'Oferuję/Szukam',
  hu: 'Kínálok/Keresek',
};
const THUMBS_UP: Record<Locale, string> = {
  sk: 'Palec hore',
  en: 'Thumbs up',
  cs: 'Palec nahoru',
  de: 'Daumen hoch',
  pl: 'Kciuk w górę',
  hu: 'Tetszik',
};
/** Primárne tlačidlo cudzieho profilu – potrebné len na nájdenie stĺpca pre test zúženia, text sa neoveruje. */
const SEND_MESSAGE: Record<Locale, string> = {
  sk: 'Poslať správu',
  en: 'Send message',
  cs: 'Poslat zprávu',
  de: 'Nachricht senden',
  pl: 'Wyślij wiadomość',
  hu: 'Üzenet küldése',
};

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
  profile_likes_count: 3,
} as User;

function renderIn(locale: Locale, overrides: Partial<Props> = {}, userOverrides: Partial<User> = {}) {
  localStorage.setItem('appLocale', locale);
  // Čerstvý odhad krajiny, aby provider nevolal sieť (rovnaký dôvod ako v ProfileForeignMenu.locales.test.tsx).
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const props: Props = {
    displayUser: { ...baseUser, ...userOverrides } as User,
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
    ...overrides,
  };
  return render(
    <LanguageProvider>
      <ProfileDesktopHeader {...props} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('ProfileDesktopHeader – texty tlačidiel nálezu 430 v jazyku aplikácie', () => {
  it.each(LOCALES)('cudzí profil, jazyk %s: „+ Pridať k obľúbeným“ v jazyku aplikácie', (locale) => {
    renderIn(locale);
    expect(screen.getByRole('button', { name: ADD_TO_FAVORITES[locale] })).toBeInTheDocument();
  });

  it.each(LOCALES)(
    'cudzí profil, jazyk %s: po zapnutí obľúbených „Odobrať z obľúbených“ v jazyku aplikácie',
    (locale) => {
      renderIn(locale, { isFavorited: true });
      expect(screen.getByRole('button', { name: REMOVE_FROM_FAVORITES[locale] })).toBeInTheDocument();
    },
  );

  it.each(LOCALES)('cudzí profil, jazyk %s: tlačidlo lajku „Palec hore“ v jazyku aplikácie', (locale) => {
    renderIn(locale);
    expect(screen.getByRole('button', { name: new RegExp(`^${THUMBS_UP[locale]} \\(`) })).toBeInTheDocument();
  });

  it.each(LOCALES)('vlastný profil, jazyk %s: „Ponúkam/Hľadám“ v jazyku aplikácie', (locale) => {
    renderIn(locale, { isOtherUserProfile: false, onSkillsClick: jest.fn() });
    expect(screen.getByRole('button', { name: SKILLS[locale] })).toBeInTheDocument();
  });

  it.each(LOCALES)(
    'jazyk %s: skutočný (nie slovenský) preklad ostáva celý v DOM aj po prepnutí na zúžený štýl',
    (locale) => {
      renderIn(locale);
      const primary = screen.getByRole('button', { name: SEND_MESSAGE[locale] });
      Object.defineProperty(primary, 'clientWidth', { value: 100, configurable: true });
      [
        screen.getByTestId('profile-actions-primary-probe'),
        screen.getByTestId('profile-actions-secondary-probe'),
        screen.queryByTestId('profile-actions-like-probe'),
      ].forEach((node) => {
        if (node) Object.defineProperty(node, 'offsetWidth', { value: 200, configurable: true });
      });
      fireEvent(window, new Event('resize'));

      const favoriteButton = screen.getByRole('button', { name: ADD_TO_FAVORITES[locale] });
      expect(favoriteButton.className).toContain('text-xs');
    },
  );
});
