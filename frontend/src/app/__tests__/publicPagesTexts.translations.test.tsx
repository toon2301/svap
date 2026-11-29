// Zachytenie reCAPTCHA musí byť uvedené pred importom formulára (rovnako ako v teste registrácie).
jest.mock('react-google-recaptcha-v3', () => ({
  useGoogleReCaptcha: () => ({ executeRecaptcha: async () => 'test-captcha-token' }),
}));

import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import RegisterForm from '@/components/RegisterForm';
import Home from '../page';
import LoginPage from '../login/page';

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

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, isLoading: false, refreshUser: jest.fn() }),
}));

jest.mock('@/components/ParticlesBackground', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/LoginForm', () => ({ __esModule: true, default: () => null }));

jest.mock('@/lib/api', () => ({
  api: { post: jest.fn(), get: jest.fn() },
  endpoints: { auth: { register: '/auth/register/' } },
}));

jest.mock('@/utils/auth', () => ({ setAuthTokens: jest.fn() }));

/**
 * Texty verejných stránok v šiestich jazykoch (nález 176): „Presmerovávam...“ na stránke /login a veta o právach v pätičke úvodnej
 * stránky a registrácie boli pevne po slovensky. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const REDIRECTING: Record<Locale, string> = {
  sk: 'Presmerovávam...',
  cs: 'Přesměrovávám...',
  pl: 'Przekierowuję...',
  en: 'Redirecting...',
  de: 'Weiterleitung...',
  hu: 'Átirányítás...',
};

const RIGHTS: Record<Locale, string> = {
  sk: '© 2024 Svaply. Všetky práva vyhradené.',
  cs: '© 2024 Svaply. Všechna práva vyhrazena.',
  pl: '© 2024 Svaply. Wszelkie prawa zastrzeżone.',
  en: '© 2024 Svaply. All rights reserved.',
  de: '© 2024 Svaply. Alle Rechte vorbehalten.',
  hu: '© 2024 Svaply. Minden jog fenntartva.',
};

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  mockLocale = 'sk';
});

describe.each(LOCALES)('verejné stránky, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  it('stránka /login ukáže text presmerovania v jazyku rozhrania a presmeruje na úvod', () => {
    render(<LoginPage />);

    expect(screen.getByText(REDIRECTING[locale])).toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith('/');
  });

  it('pätička úvodnej stránky má vetu o právach v jazyku rozhrania', () => {
    render(<Home />);

    expect(screen.getByText(RIGHTS[locale])).toBeInTheDocument();
  });

  it('pätička registrácie má vetu o právach v jazyku rozhrania', () => {
    render(<RegisterForm />);

    expect(screen.getByText(RIGHTS[locale])).toBeInTheDocument();
  });
});

describe('zmena jazyka na verejných stránkach (nález 176)', () => {
  it('text presmerovania sa po zmene jazyka preloží', () => {
    mockLocale = 'sk';
    const { rerender } = render(<LoginPage />);
    expect(screen.getByText(REDIRECTING.sk)).toBeInTheDocument();

    mockLocale = 'de';
    rerender(<LoginPage />);

    expect(screen.getByText(REDIRECTING.de)).toBeInTheDocument();
    expect(screen.queryByText(REDIRECTING.sk)).not.toBeInTheDocument();
  });
});
