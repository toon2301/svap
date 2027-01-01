/**
 * Starší alebo druhýkrát použitý overovací odkaz overeného účtu (R175, nález 508): stránka povie, že účet už bol
 * overený, v jazyku aplikácie. Test beží so skutočným `LanguageProvider` a skutočnými textami (globálny mock jazyka je
 * vypnutý), takže zlyhá aj vtedy, keď sa kľúč stratí z niektorého jazyka.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

import VerifyEmailPage from './page';

jest.unmock('@/contexts/LanguageContext');

jest.mock('@/lib/api', () => ({
  api: { post: jest.fn() },
  endpoints: { auth: { verifyEmail: '/auth/verify-email/' } },
}));

jest.mock('@/utils/csrf', () => ({ hasCsrfToken: () => true, fetchCsrfToken: jest.fn() }));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ refreshUser: jest.fn().mockResolvedValue(undefined) }),
}));

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('token=11111111-1111-1111-1111-111111111111'),
  useRouter: () => ({ push: jest.fn() }),
}));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;

const TEXTY = {
  sk: ['Účet už je overený', 'Tento účet už bol overený. Môžete sa prihlásiť.', 'Prihlásiť sa'],
  cs: ['Účet už je ověřený', 'Tento účet už byl ověřen. Můžete se přihlásit.', 'Přihlásit se'],
  en: ['Account already verified', 'This account has already been verified. You can log in.', 'Login'],
  de: ['Konto bereits bestätigt', 'Dieses Konto wurde bereits bestätigt. Sie können sich einloggen.', 'Anmelden'],
  hu: ['A fiók már meg van erősítve', 'Ezt a fiókot már megerősítették. Most bejelentkezhet.', 'Bejelentkezés'],
  pl: ['Konto jest już zweryfikowane', 'To konto zostało już zweryfikowane. Możesz się zalogować.', 'Zaloguj się'],
} as const;

describe('Overenie e-mailu: účet už bol overený (R175)', () => {
  beforeEach(() => {
    localStorage.clear();
    mockApiPost.mockReset();
    mockApiPost.mockResolvedValue({
      data: { message: 'Účet už bol overený', verified: true, already_verified: true },
    } as never);
  });

  it.each(Object.keys(TEXTY) as (keyof typeof TEXTY)[])('jazyk %s: nadpis, text a odkaz na prihlásenie', async (jazyk) => {
    const [nadpis, text, prihlasit] = TEXTY[jazyk];
    localStorage.setItem('appLocale', jazyk);
    // Čerstvý odhad krajiny, aby poskytovateľ jazyka nevolal sieť.
    localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));

    render(
      <LanguageProvider>
        <VerifyEmailPage />
      </LanguageProvider>,
    );

    expect(await screen.findByRole('heading', { name: nadpis })).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: prihlasit })).toHaveAttribute('href', '/');
  });
});
