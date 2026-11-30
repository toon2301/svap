import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import type { User } from '@/types';
import { ProfileDesktopHeader } from './ProfileDesktopHeader';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));
jest.mock('./UserAvatar', () => ({ __esModule: true, default: () => null }));
jest.mock('./view/WebsitesRow', () => ({ __esModule: true, default: () => null }));
jest.mock('./ProfileDesktopSocialLinks', () => ({ ProfileDesktopSocialLinks: () => null }));
jest.mock('./ProfileLikeButton', () => ({ ProfileLikeButton: () => null }));

/**
 * Hlavička firemného profilu na desktope v šiestich jazykoch (nález 176): riadok „IČO: číslo“ mal popis pevne po slovensky (v angličtine
 * „Company ID (IČO)“). Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const ICO_LABEL: Record<Locale, string> = {
  sk: 'IČO',
  cs: 'IČO',
  pl: 'IČO',
  en: 'Company ID (IČO)',
  de: 'IČO',
  hu: 'IČO',
};

describe.each(LOCALES)('ProfileDesktopHeader, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('firemný profil ukáže riadok „IČO: číslo“ s popisom v jazyku rozhrania', () => {
    render(
      <ProfileDesktopHeader
        displayUser={{ id: 1, email: 'firma@example.test', ico: '12345678', ico_visible: true, user_type: 'company', company_name: 'Firma' } as unknown as User}
        accountType="business"
        isOtherUserProfile={false}
        isUploading={false}
        onPhotoUpload={jest.fn()}
        onAvatarClick={jest.fn()}
        onOpenAllWebsitesModal={jest.fn()}
        onHamburgerOpen={jest.fn()}
      />,
    );

    expect(screen.getByText(`${ICO_LABEL[locale]}: 12345678`)).toBeInTheDocument();
  });
});
