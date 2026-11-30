/**
 * Nález 176 (R88): riadok s IČO v mobilnom profile firemného účtu mal pevný slovenský popis „IČO:“, hoci katalóg má kľúč
 * `profile.icoLabel` pre každý jazyk (v angličtine „Company ID (IČO)“).
 *
 * Test vykreslí skutočný mobilný profil firmy so skutočnými katalógmi `messages/*.json` všetkých šiestich jazykov.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import type { User } from '@/types';
import ProfileMobileView from '../ProfileMobileView';
import sk from '../../../../../../messages/sk.json';
import cs from '../../../../../../messages/cs.json';
import pl from '../../../../../../messages/pl.json';
import en from '../../../../../../messages/en.json';
import de from '../../../../../../messages/de.json';
import hu from '../../../../../../messages/hu.json';

const mockCatalogs: Record<string, unknown> = { sk, cs, pl, en, de, hu };
let mockLocale = 'sk';

/** Preklad podľa bodkovej cesty v katalógu aktuálneho jazyka; ak kľúč chýba, vráti záložný text z kódu. */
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

jest.mock('../../ProfileEditFormMobile', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileOffersMobileSection', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileFeedSection', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfilePortfolioSection', () => ({ __esModule: true, default: () => null }));

type Props = ComponentProps<typeof ProfileMobileView>;

const LOCALES = ['sk', 'cs', 'pl', 'en', 'de', 'hu'] as const;

const company = {
  id: 7,
  username: 'firma',
  email: 'f@example.com',
  first_name: 'Firma',
  last_name: 'Test',
  company_name: 'Firma Test',
  slug: 'firma',
  user_type: 'company',
  ico: '12345678',
  ico_visible: true,
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 80,
} as unknown as User;

function props(overrides: Partial<Props> = {}): Props {
  return {
    user: company,
    displayUser: company,
    accountType: 'business',
    isEditMode: false,
    isUploading: false,
    onPhotoUpload: jest.fn(),
    onAvatarClick: jest.fn(),
    activeTab: 'offers',
    onChangeTab: jest.fn(),
    onTabsKeyDown: jest.fn(),
    onOpenAllWebsitesModal: jest.fn(),
    isOtherUserProfile: false,
    ...overrides,
  };
}

/** Popis IČO z katalógu daného jazyka. */
function icoLabel(locale: string): string {
  const profile = (mockCatalogs[locale] as { profile: { icoLabel: unknown } }).profile;
  expect(typeof profile.icoLabel).toBe('string');
  return profile.icoLabel as string;
}

beforeEach(() => {
  mockLocale = 'sk';
});

describe('riadok s IČO v mobilnom profile firmy', () => {
  it.each(LOCALES)('v jazyku %s začína popisom z katalógu a končí číslom IČO', (locale) => {
    mockLocale = locale;

    render(<ProfileMobileView {...props()} />);

    expect(screen.getByText(`${icoLabel(locale)}: 12345678`)).toBeInTheDocument();
  });

  it('v slovenčine ostáva riadok „IČO: 12345678“ bez zmeny', () => {
    render(<ProfileMobileView {...props()} />);

    expect(screen.getByText('IČO: 12345678')).toBeInTheDocument();
  });

  it('v angličtine je popis „Company ID (IČO)“ namiesto slovenského „IČO:“', () => {
    mockLocale = 'en';

    render(<ProfileMobileView {...props()} />);

    expect(screen.getByText('Company ID (IČO): 12345678')).toBeInTheDocument();
    expect(screen.queryByText('IČO: 12345678')).not.toBeInTheDocument();
  });

  it('riadok sa nezobrazí pri osobnom účte ani pri skrytom IČO cudzieho profilu', () => {
    const { rerender } = render(<ProfileMobileView {...props({ accountType: 'personal' })} />);
    expect(screen.queryByText(/12345678/)).not.toBeInTheDocument();

    rerender(
      <ProfileMobileView
        {...props({
          isOtherUserProfile: true,
          displayUser: { ...company, ico_visible: false } as unknown as User,
        })}
      />,
    );
    expect(screen.queryByText(/12345678/)).not.toBeInTheDocument();
  });
});
