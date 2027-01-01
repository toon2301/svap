import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useSearchParams } from 'next/navigation';

import { api } from '@/lib/api';
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import VerifyEmailPage from '../../app/verify-email/page';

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

jest.mock('next/navigation', () => ({
  useSearchParams: jest.fn(),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ refreshUser: jest.fn().mockResolvedValue(undefined) }),
}));

jest.mock('@/utils/csrf', () => ({ hasCsrfToken: () => true, fetchCsrfToken: jest.fn() }));
jest.mock('@/lib/api', () => ({
  api: { post: jest.fn() },
  endpoints: { auth: { verifyEmail: '/auth/verify-email/' } },
}));

const mockUseSearchParams = useSearchParams as jest.MockedFunction<typeof useSearchParams>;
const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;

/**
 * Stránka Overenie emailu v šiestich jazykoch (nález 176): nadpisy, texty aj tlačidlá boli pevne po slovensky a stav
 * stránky držal hotové slovenské texty. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 * Text chyby, ktorý poslal server, sa ukáže bez zmeny (jeho preklad rieši samostatný nález o chybových kódoch zo servera).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

interface Texts {
  loadingTitle: string;
  waiting: string;
  success: string;
  successRedirect: string;
  successBody: string;
  login: string;
  errorTitleNoToken: string;
  missingToken: string;
  failedTitle: string;
  failed: string;
  registerAgain: string;
  backHome: string;
  loadingFallback: string;
}

const TEXTS: Record<Locale, Texts> = {
  sk: {
    loadingTitle: 'Overujem email...',
    waiting: 'Prosím počkajte, overujem váš email...',
    success: 'Email bol úspešne overený!',
    successRedirect: 'Email bol úspešne overený! Presmerovávam na dashboard...',
    successBody: 'Váš email bol úspešne overený. Teraz sa môžete prihlásiť do svojho účtu.',
    login: 'Prihlásiť sa',
    errorTitleNoToken: 'Chyba',
    missingToken: 'Chýba verifikačný token',
    failedTitle: 'Chyba pri overovaní',
    failed: 'Nepodarilo sa overiť email',
    registerAgain: 'Registrovať sa znovu',
    backHome: 'Späť na hlavnú stránku',
    loadingFallback: 'Načítavam...',
  },
  cs: {
    loadingTitle: 'Ověřuji email...',
    waiting: 'Počkejte prosím, ověřuji váš email...',
    success: 'Email byl úspěšně ověřen!',
    successRedirect: 'Email byl úspěšně ověřen! Přesměrovávám na nástěnku...',
    successBody: 'Váš email byl úspěšně ověřen. Nyní se můžete přihlásit do svého účtu.',
    login: 'Přihlásit se',
    errorTitleNoToken: 'Chyba',
    missingToken: 'Chybí ověřovací token',
    failedTitle: 'Chyba při ověřování',
    failed: 'Email se nepodařilo ověřit',
    registerAgain: 'Zaregistrovat se znovu',
    backHome: 'Zpět na hlavní stránku',
    loadingFallback: 'Načítání...',
  },
  pl: {
    loadingTitle: 'Weryfikuję e-mail...',
    waiting: 'Proszę czekać, weryfikuję Twój e-mail...',
    success: 'E-mail został zweryfikowany!',
    successRedirect: 'E-mail został zweryfikowany! Przekierowuję do panelu...',
    successBody: 'Twój e-mail został zweryfikowany. Możesz teraz zalogować się na swoje konto.',
    login: 'Zaloguj się',
    errorTitleNoToken: 'Błąd',
    missingToken: 'Brak tokenu weryfikacyjnego',
    failedTitle: 'Błąd weryfikacji',
    failed: 'Nie udało się zweryfikować e-maila',
    registerAgain: 'Zarejestruj się ponownie',
    backHome: 'Wróć na stronę główną',
    loadingFallback: 'Ładowanie...',
  },
  en: {
    loadingTitle: 'Verifying email...',
    waiting: 'Please wait, verifying your email...',
    success: 'Email verified successfully!',
    successRedirect: 'Email verified successfully! Redirecting to the dashboard...',
    successBody: 'Your email has been verified. You can now log in to your account.',
    login: 'Login',
    errorTitleNoToken: 'Error',
    missingToken: 'The verification token is missing',
    failedTitle: 'Verification error',
    failed: 'Could not verify the email',
    registerAgain: 'Register again',
    backHome: 'Back to the home page',
    loadingFallback: 'Loading...',
  },
  de: {
    loadingTitle: 'E-Mail wird bestätigt...',
    waiting: 'Bitte warten, Ihre E-Mail wird bestätigt...',
    success: 'E-Mail erfolgreich bestätigt!',
    successRedirect: 'E-Mail erfolgreich bestätigt! Weiterleitung zum Dashboard...',
    successBody: 'Ihre E-Mail wurde bestätigt. Sie können sich jetzt in Ihr Konto einloggen.',
    login: 'Anmelden',
    errorTitleNoToken: 'Fehler',
    missingToken: 'Das Verifizierungstoken fehlt',
    failedTitle: 'Fehler bei der Bestätigung',
    failed: 'Die E-Mail konnte nicht bestätigt werden',
    registerAgain: 'Erneut registrieren',
    backHome: 'Zurück zur Startseite',
    loadingFallback: 'Laden...',
  },
  hu: {
    loadingTitle: 'E-mail ellenőrzése...',
    waiting: 'Kérjük, várjon, ellenőrizzük az e-mailjét...',
    success: 'Az e-mail sikeresen megerősítve!',
    successRedirect: 'Az e-mail sikeresen megerősítve! Átirányítás az irányítópultra...',
    successBody: 'Az e-mailje megerősítve. Most bejelentkezhet a fiókjába.',
    login: 'Bejelentkezés',
    errorTitleNoToken: 'Hiba',
    missingToken: 'Hiányzik az ellenőrző token',
    failedTitle: 'Ellenőrzési hiba',
    failed: 'Az e-mailt nem sikerült megerősíteni',
    registerAgain: 'Regisztráció újra',
    backHome: 'Vissza a főoldalra',
    loadingFallback: 'Betöltés...',
  },
};

/** Adresa s tokenom (alebo bez neho) pre stránku. */
function withToken(token: string | null) {
  mockUseSearchParams.mockReturnValue({ get: jest.fn().mockReturnValue(token) } as never);
}

beforeEach(() => {
  jest.clearAllMocks();
  withToken('test-token');
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  mockLocale = 'sk';
  jest.restoreAllMocks();
});

describe.each(LOCALES)('stránka Overenie emailu, jazyk %s (nález 176)', (locale) => {
  const texts = TEXTS[locale];

  beforeEach(() => {
    mockLocale = locale;
  });

  it('počas overovania ukáže nadpis a text čakania v jazyku rozhrania', () => {
    mockApiPost.mockReturnValue(new Promise(() => undefined) as never);

    render(<VerifyEmailPage />);

    expect(screen.getByRole('heading', { name: texts.loadingTitle })).toBeInTheDocument();
    expect(screen.getByText(texts.waiting)).toBeInTheDocument();
  });

  it('po úspešnom overení ukáže nadpis, text a odkaz na prihlásenie v jazyku rozhrania', async () => {
    mockApiPost.mockResolvedValue({ data: { verified: true } } as never);

    render(<VerifyEmailPage />);

    expect(await screen.findByRole('heading', { name: texts.success })).toBeInTheDocument();
    expect(screen.getByText(texts.successBody)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: texts.login })).toBeInTheDocument();
  });

  it('po overení s automatickým prihlásením ukáže nadpis s presmerovaním v jazyku rozhrania', async () => {
    mockApiPost.mockResolvedValue({ data: { verified: true, tokens: { access: 'a', refresh: 'b' } } } as never);

    render(<VerifyEmailPage />);

    expect(await screen.findByRole('heading', { name: texts.successRedirect })).toBeInTheDocument();
    expect(screen.getByText(texts.successBody)).toBeInTheDocument();
  });

  it('adresa bez tokenu ukáže nadpis chyby a text chýbajúceho tokenu bez volania servera', async () => {
    withToken(null);

    render(<VerifyEmailPage />);

    expect(await screen.findByRole('heading', { name: texts.errorTitleNoToken })).toBeInTheDocument();
    expect(screen.getByText(texts.missingToken)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: texts.registerAgain })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: texts.backHome })).toBeInTheDocument();
    expect(mockApiPost).not.toHaveBeenCalled();
  });

  it('neúspešné overenie bez textu zo servera ukáže nadpis a text v jazyku rozhrania', async () => {
    mockApiPost.mockResolvedValue({ data: { verified: false } } as never);

    render(<VerifyEmailPage />);

    expect(await screen.findByRole('heading', { name: texts.failedTitle })).toBeInTheDocument();
    expect(screen.getByText(texts.failed)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: texts.registerAgain })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: texts.backHome })).toBeInTheDocument();
  });

  it('text chyby zo servera pri neúspešnom overení sa ukáže bez zmeny', async () => {
    mockApiPost.mockResolvedValue({ data: { verified: false, error: 'Text zo servera A' } } as never);

    render(<VerifyEmailPage />);

    expect(await screen.findByText('Text zo servera A')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: texts.failedTitle })).toBeInTheDocument();
    expect(screen.queryByText(texts.failed)).not.toBeInTheDocument();
  });

  it('chyba tokenu zo servera má prednosť pred všeobecnou chybou a ukáže sa bez zmeny', async () => {
    mockApiPost.mockRejectedValue({
      response: { data: { error: 'Všeobecný text zo servera', validation_errors: { token: ['Text tokenu zo servera'] } } },
    });

    render(<VerifyEmailPage />);

    expect(await screen.findByText('Text tokenu zo servera')).toBeInTheDocument();
    expect(screen.queryByText('Všeobecný text zo servera')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: texts.failedTitle })).toBeInTheDocument();
  });

  it('všeobecný text chyby zo servera sa ukáže bez zmeny', async () => {
    mockApiPost.mockRejectedValue({ response: { data: { error: 'Všeobecný text zo servera' } } });

    render(<VerifyEmailPage />);

    expect(await screen.findByText('Všeobecný text zo servera')).toBeInTheDocument();
  });

  it('zlyhanie bez odpovede servera ukáže nadpis a text v jazyku rozhrania', async () => {
    mockApiPost.mockRejectedValue(new Error('sieť'));

    render(<VerifyEmailPage />);

    expect(await screen.findByRole('heading', { name: texts.failedTitle })).toBeInTheDocument();
    expect(screen.getByText(texts.failed)).toBeInTheDocument();
  });

  it('záložný text počas načítania adresy je v jazyku rozhrania', () => {
    mockUseSearchParams.mockImplementation(() => {
      throw new Promise(() => undefined);
    });

    render(<VerifyEmailPage />);

    expect(screen.getByText(texts.loadingFallback)).toBeInTheDocument();
  });
});

describe('zmena jazyka na otvorenej stránke Overenie emailu (nález 176)', () => {
  it('výsledok overenia sa po zmene jazyka preloží a jednorazový token sa nepošle znova', async () => {
    mockLocale = 'sk';
    mockApiPost.mockResolvedValue({ data: { verified: true } } as never);
    const { rerender } = render(<VerifyEmailPage />);
    expect(await screen.findByRole('heading', { name: TEXTS.sk.success })).toBeInTheDocument();

    mockLocale = 'cs';
    rerender(<VerifyEmailPage />);

    expect(screen.getByRole('heading', { name: TEXTS.cs.success })).toBeInTheDocument();
    expect(screen.getByText(TEXTS.cs.successBody)).toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.successBody)).not.toBeInTheDocument();
    expect(mockApiPost).toHaveBeenCalledTimes(1);
  });

  it('chyba overenia sa po zmene jazyka preloží', async () => {
    mockLocale = 'sk';
    mockApiPost.mockResolvedValue({ data: { verified: false } } as never);
    const { rerender } = render(<VerifyEmailPage />);
    expect(await screen.findByText(TEXTS.sk.failed)).toBeInTheDocument();

    mockLocale = 'de';
    rerender(<VerifyEmailPage />);

    expect(screen.getByText(TEXTS.de.failed)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: TEXTS.de.failedTitle })).toBeInTheDocument();
    expect(mockApiPost).toHaveBeenCalledTimes(1);
  });
});
