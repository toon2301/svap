import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import ResetPasswordClient from './ResetPasswordClient';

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

/** Kontrola odkazu aj zmena hesla idú cez `api.post`; rozlíšia sa podľa cesty. */
const mockKontrola = jest.fn();
const mockZmena = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { post: (url: string, body: unknown) => (url.endsWith('/check/') ? mockKontrola(url, body) : mockZmena(url, body)) },
}));

jest.mock('@/utils/csrf', () => ({ hasCsrfToken: () => true, fetchCsrfToken: jest.fn() }));

/** Zobrazenie častíc sa v teste dá „zaseknúť“ (hodí sľub), aby sa ukázal záložný text zobrazenia Suspense. */
let mockSuspendParticles = false;

jest.mock('@/components/ParticlesBackground', () => ({
  __esModule: true,
  default: () => {
    if (mockSuspendParticles) {
      throw new Promise(() => undefined);
    }
    return null;
  },
}));

let mockParams: Record<string, string> = { uidb64: 'MQ', token: 'tajny-token' };
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  useParams: () => mockParams,
}));


/**
 * Stránka Zmena hesla v šiestich jazykoch (nález 176): všetky texty boli pevne po slovensky. Očakávané texty sú zapísané
 * výslovne pre každý jazyk, nie odvodené z kódu. Hlášky, ktoré poslal server, sa ukážu bez zmeny (ich preklad rieši samostatný nález).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

interface Texts {
  validating: string;
  title: string;
  subtitle: string;
  newPassword: string;
  newPlaceholder: string;
  confirmLabel: string;
  confirmPlaceholder: string;
  submit: string;
  submitting: string;
  back: string;
  required: string;
  minLength: string;
  complexity: string;
  confirmRequired: string;
  mismatch: string;
  failed: string;
  failedTryAgain: string;
  invalidLink: string;
  tokenInvalid: string;
  verifyFailed: string;
  requestNew: string;
  successTitle: string;
  successMessage: string;
  loading: string;
}

const TEXTS: Record<Locale, Texts> = {
  sk: {
    validating: 'Overujem token...',
    title: 'Zmena hesla',
    subtitle: 'Zadajte nové heslo pre váš účet',
    newPassword: 'Nové heslo',
    newPlaceholder: 'Zadajte nové heslo',
    confirmLabel: 'Potvrdenie hesla',
    confirmPlaceholder: 'Potvrďte nové heslo',
    submit: 'Zmeniť heslo',
    submitting: 'Mením heslo...',
    back: 'Späť na prihlásenie',
    required: 'Heslo je povinné',
    minLength: 'Heslo musí mať aspoň 8 znakov',
    complexity: 'Heslo musí obsahovať veľké písmeno, malé písmeno a číslo',
    confirmRequired: 'Potvrdenie hesla je povinné',
    mismatch: 'Heslá sa nezhodujú',
    failed: 'Chyba pri zmene hesla',
    failedTryAgain: 'Chyba pri zmene hesla. Skúste to znovu.',
    invalidLink: 'Neplatný odkaz',
    tokenInvalid: 'Token je neplatný alebo expiroval',
    verifyFailed: 'Chyba pri overovaní tokenu',
    requestNew: 'Požiadať o nový odkaz',
    successTitle: 'Heslo úspešne zmenené!',
    successMessage: 'Vaše heslo bolo úspešne zmenené. Budete presmerovaní na prihlasovaciu stránku.',
    loading: 'Načítavam...',
  },
  cs: {
    validating: 'Ověřuji token...',
    title: 'Změna hesla',
    subtitle: 'Zadejte nové heslo pro váš účet',
    newPassword: 'Nové heslo',
    newPlaceholder: 'Zadejte nové heslo',
    confirmLabel: 'Potvrdit heslo',
    confirmPlaceholder: 'Potvrďte nové heslo',
    submit: 'Změnit heslo',
    submitting: 'Měním heslo...',
    back: 'Zpět na přihlášení',
    required: 'Heslo je povinné',
    minLength: 'Heslo musí mít alespoň 8 znaků',
    complexity: 'Heslo musí obsahovat velké písmeno, malé písmeno a číslici',
    confirmRequired: 'Potvrzení hesla je povinné',
    mismatch: 'Hesla se neshodují',
    failed: 'Chyba při změně hesla',
    failedTryAgain: 'Chyba při změně hesla. Zkuste to znovu.',
    invalidLink: 'Neplatný odkaz',
    tokenInvalid: 'Token je neplatný nebo vypršel',
    verifyFailed: 'Chyba při ověřování tokenu',
    requestNew: 'Požádat o nový odkaz',
    successTitle: 'Heslo bylo úspěšně změněno!',
    successMessage: 'Vaše heslo bylo úspěšně změněno. Budete přesměrováni na přihlašovací stránku.',
    loading: 'Načítání...',
  },
  pl: {
    validating: 'Weryfikuję token...',
    title: 'Zmiana hasła',
    subtitle: 'Wpisz nowe hasło do swojego konta',
    newPassword: 'Nowe hasło',
    newPlaceholder: 'Wpisz nowe hasło',
    confirmLabel: 'Potwierdź hasło',
    confirmPlaceholder: 'Potwierdź nowe hasło',
    submit: 'Zmień hasło',
    submitting: 'Zmieniam hasło...',
    back: 'Powrót do logowania',
    required: 'Hasło jest wymagane',
    minLength: 'Hasło musi mieć co najmniej 8 znaków',
    complexity: 'Hasło musi zawierać wielką literę, małą literę i cyfrę',
    confirmRequired: 'Potwierdzenie hasła jest wymagane',
    mismatch: 'Hasła nie są takie same',
    failed: 'Błąd podczas zmiany hasła',
    failedTryAgain: 'Błąd podczas zmiany hasła. Spróbuj ponownie.',
    invalidLink: 'Nieprawidłowy link',
    tokenInvalid: 'Token jest nieprawidłowy lub wygasł',
    verifyFailed: 'Błąd podczas weryfikacji tokenu',
    requestNew: 'Poproś o nowy link',
    successTitle: 'Hasło zostało zmienione!',
    successMessage: 'Twoje hasło zostało zmienione. Zostaniesz przekierowany na stronę logowania.',
    loading: 'Ładowanie...',
  },
  en: {
    validating: 'Verifying token...',
    title: 'Change password',
    subtitle: 'Enter a new password for your account',
    newPassword: 'New password',
    newPlaceholder: 'Enter a new password',
    confirmLabel: 'Confirm Password',
    confirmPlaceholder: 'Confirm the new password',
    submit: 'Change password',
    submitting: 'Changing password...',
    back: 'Back to login',
    required: 'Password is required',
    minLength: 'Password must be at least 8 characters',
    complexity: 'The password must contain an uppercase letter, a lowercase letter and a digit',
    confirmRequired: 'Password confirmation is required',
    mismatch: 'Passwords do not match',
    failed: 'Error while changing the password',
    failedTryAgain: 'Error while changing the password. Please try again.',
    invalidLink: 'Invalid link',
    tokenInvalid: 'The token is invalid or has expired',
    verifyFailed: 'Error while verifying the token',
    requestNew: 'Request a new link',
    successTitle: 'Password changed successfully!',
    successMessage: 'Your password has been changed successfully. You will be redirected to the login page.',
    loading: 'Loading...',
  },
  de: {
    validating: 'Token wird überprüft...',
    title: 'Passwort ändern',
    subtitle: 'Geben Sie ein neues Passwort für Ihr Konto ein',
    newPassword: 'Neues Passwort',
    newPlaceholder: 'Neues Passwort eingeben',
    confirmLabel: 'Passwort bestätigen',
    confirmPlaceholder: 'Neues Passwort bestätigen',
    submit: 'Passwort ändern',
    submitting: 'Passwort wird geändert...',
    back: 'Zurück zur Anmeldung',
    required: 'Passwort ist erforderlich',
    minLength: 'Passwort muss mindestens 8 Zeichen haben',
    complexity: 'Das Passwort muss einen Großbuchstaben, einen Kleinbuchstaben und eine Ziffer enthalten',
    confirmRequired: 'Passwort-Bestätigung ist erforderlich',
    mismatch: 'Passwörter stimmen nicht überein',
    failed: 'Fehler beim Ändern des Passworts',
    failedTryAgain: 'Fehler beim Ändern des Passworts. Bitte versuchen Sie es erneut.',
    invalidLink: 'Ungültiger Link',
    tokenInvalid: 'Das Token ist ungültig oder abgelaufen',
    verifyFailed: 'Fehler bei der Überprüfung des Tokens',
    requestNew: 'Neuen Link anfordern',
    successTitle: 'Passwort erfolgreich geändert!',
    successMessage: 'Ihr Passwort wurde erfolgreich geändert. Sie werden zur Anmeldeseite weitergeleitet.',
    loading: 'Laden...',
  },
  hu: {
    validating: 'Token ellenőrzése...',
    title: 'Jelszó módosítása',
    subtitle: 'Adja meg a fiókja új jelszavát',
    newPassword: 'Új jelszó',
    newPlaceholder: 'Adja meg az új jelszót',
    confirmLabel: 'Jelszó megerősítése',
    confirmPlaceholder: 'Erősítse meg az új jelszót',
    submit: 'Jelszó módosítása',
    submitting: 'Jelszó módosítása...',
    back: 'Vissza a bejelentkezéshez',
    required: 'Jelszó kötelező',
    minLength: 'A jelszónak legalább 8 karakterből kell állnia',
    complexity: 'A jelszónak tartalmaznia kell nagybetűt, kisbetűt és számjegyet',
    confirmRequired: 'Jelszó megerősítése kötelező',
    mismatch: 'A jelszavak nem egyeznek',
    failed: 'Hiba a jelszó módosításakor',
    failedTryAgain: 'Hiba a jelszó módosításakor. Kérjük, próbálja újra.',
    invalidLink: 'Érvénytelen hivatkozás',
    tokenInvalid: 'A token érvénytelen vagy lejárt',
    verifyFailed: 'Hiba a token ellenőrzésekor',
    requestNew: 'Új hivatkozás kérése',
    successTitle: 'A jelszó sikeresen megváltozott!',
    successMessage: 'A jelszava sikeresen megváltozott. Átirányítjuk a bejelentkezési oldalra.',
    loading: 'Betöltés...',
  },
};

/** Vyplní polia a odošle formulár tlačidlom. */
function submitForm(texts: Texts, password: string, confirm: string) {
  fireEvent.change(screen.getByLabelText(texts.newPassword), { target: { name: 'password', value: password } });
  fireEvent.change(screen.getByLabelText(texts.confirmLabel), { target: { name: 'confirmPassword', value: confirm } });
  fireEvent.click(screen.getByRole('button', { name: texts.submit }));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { uidb64: 'MQ', token: 'tajny-token' };
  mockSuspendParticles = false;
  mockKontrola.mockResolvedValue({ data: { valid: true } } as never);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  mockLocale = 'sk';
  jest.restoreAllMocks();
});

describe.each(LOCALES)('stránka Zmena hesla, jazyk %s (nález 176)', (locale) => {
  const texts = TEXTS[locale];

  beforeEach(() => {
    mockLocale = locale;
  });

  it('počas overovania odkazu ukáže text overovania v jazyku rozhrania', () => {
    mockKontrola.mockReturnValue(new Promise(() => undefined) as never);

    render(<ResetPasswordClient />);

    expect(screen.getByText(texts.validating)).toBeInTheDocument();
  });

  it('formulár má nadpis, popisy polí, zástupné texty a tlačidlá v jazyku rozhrania', async () => {
    render(<ResetPasswordClient />);

    expect(await screen.findByRole('heading', { name: texts.title })).toBeInTheDocument();
    expect(screen.getByText(texts.subtitle)).toBeInTheDocument();
    expect(screen.getByLabelText(texts.newPassword)).toHaveAttribute('placeholder', texts.newPlaceholder);
    expect(screen.getByLabelText(texts.confirmLabel)).toHaveAttribute('placeholder', texts.confirmPlaceholder);
    expect(screen.getByRole('button', { name: texts.submit })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.back })).toBeInTheDocument();
  });

  it('prázdny formulár ukáže dve hlášky povinných polí v jazyku rozhrania', async () => {
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    fireEvent.click(screen.getByRole('button', { name: texts.submit }));

    expect(screen.getByText(texts.required)).toBeInTheDocument();
    expect(screen.getByText(texts.confirmRequired)).toBeInTheDocument();
    expect(mockZmena).not.toHaveBeenCalled();
  });

  it('krátke heslo ukáže hlášku o minimálnej dĺžke', async () => {
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abc1', 'Abc1');

    expect(screen.getByText(texts.minLength)).toBeInTheDocument();
    expect(mockZmena).not.toHaveBeenCalled();
  });

  it('heslo bez veľkého písmena a čísla ukáže hlášku o zložitosti hesla', async () => {
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'abcdefgh', 'abcdefgh');

    expect(screen.getByText(texts.complexity)).toBeInTheDocument();
    expect(mockZmena).not.toHaveBeenCalled();
  });

  it('rozdielne heslá ukážu hlášku o nezhode', async () => {
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abcdefg1', 'Abcdefg2');

    expect(screen.getByText(texts.mismatch)).toBeInTheDocument();
    expect(mockZmena).not.toHaveBeenCalled();
  });

  it('pri zlyhaní bez odpovede servera ukáže všeobecnú hlášku v jazyku rozhrania', async () => {
    mockZmena.mockRejectedValue(new Error('sieť'));
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abcdefg1', 'Abcdefg1');

    expect(await screen.findByText(texts.failedTryAgain)).toBeInTheDocument();
  });

  it('pri odpovedi servera bez textu chyby ukáže hlášku v jazyku rozhrania', async () => {
    mockZmena.mockRejectedValue({ response: { data: { errors: {} } } });
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abcdefg1', 'Abcdefg1');

    expect(await screen.findByText(texts.failed)).toBeInTheDocument();
  });

  it('text chyby zo servera sa ukáže bez zmeny', async () => {
    mockZmena.mockRejectedValue({
      response: {
        data: {
          errors: {
            non_field_errors: ['Text zo servera A'],
            password: ['Text zo servera B'],
            confirm_password: ['Text zo servera C'],
          },
        },
      },
    });
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abcdefg1', 'Abcdefg1');

    expect(await screen.findByText('Text zo servera A')).toBeInTheDocument();
    expect(screen.getByText('Text zo servera B')).toBeInTheDocument();
    expect(screen.getByText('Text zo servera C')).toBeInTheDocument();
    expect(screen.queryByText(texts.failed)).not.toBeInTheDocument();
  });

  it('po úspešnej zmene ukáže nadpis a text úspechu v jazyku rozhrania', async () => {
    mockZmena.mockResolvedValue({ status: 200 } as never);
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abcdefg1', 'Abcdefg1');

    expect(await screen.findByRole('heading', { name: texts.successTitle })).toBeInTheDocument();
    expect(screen.getByText(texts.successMessage)).toBeInTheDocument();
  });

  it('neplatný token ukáže nadpis, dôvod a tlačidlo nového odkazu v jazyku rozhrania', async () => {
    mockKontrola.mockResolvedValue({ data: { valid: false } } as never);

    render(<ResetPasswordClient />);

    expect(await screen.findByRole('heading', { name: texts.invalidLink })).toBeInTheDocument();
    expect(screen.getByText(texts.tokenInvalid)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.requestNew })).toBeInTheDocument();
  });

  it('zlyhanie overenia tokenu ukáže hlášku o chybe overenia v jazyku rozhrania', async () => {
    mockKontrola.mockRejectedValue(new Error('sieť'));

    render(<ResetPasswordClient />);

    expect(await screen.findByRole('heading', { name: texts.invalidLink })).toBeInTheDocument();
    expect(screen.getByText(texts.verifyFailed)).toBeInTheDocument();
  });

  it('odkaz bez údajov v adrese ukáže nadpis aj text neplatného odkazu', async () => {
    mockParams = {};

    render(<ResetPasswordClient />);

    expect(await screen.findByRole('heading', { name: texts.invalidLink })).toBeInTheDocument();
    expect(screen.getAllByText(texts.invalidLink)).toHaveLength(2);
    expect(mockKontrola).not.toHaveBeenCalled();
  });

  it('záložný text počas načítania zobrazenia častíc je v jazyku rozhrania', async () => {
    mockSuspendParticles = true;

    render(<ResetPasswordClient />);

    expect(await screen.findByText(texts.loading)).toBeInTheDocument();
  });

  it('počas zmeny hesla ukáže tlačidlo text zmeny v jazyku rozhrania', async () => {
    mockZmena.mockReturnValue(new Promise(() => undefined) as never);
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });

    submitForm(texts, 'Abcdefg1', 'Abcdefg1');

    expect(await screen.findByText(texts.submitting)).toBeInTheDocument();
  });

  it('záložný text počas načítania zobrazenia častíc po úspešnej zmene je v jazyku rozhrania', async () => {
    mockZmena.mockResolvedValue({ status: 200 } as never);
    render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: texts.title });
    mockSuspendParticles = true;

    submitForm(texts, 'Abcdefg1', 'Abcdefg1');

    expect(await screen.findByRole('heading', { name: texts.successTitle })).toBeInTheDocument();
    expect(screen.getByText(texts.loading)).toBeInTheDocument();
  });
});

describe('zmena jazyka na otvorenej stránke Zmena hesla (nález 176)', () => {
  it('formulár sa po zmene jazyka preloží a odkaz sa neoverí znova', async () => {
    mockLocale = 'sk';
    const { rerender } = render(<ResetPasswordClient />);
    await screen.findByRole('heading', { name: TEXTS.sk.title });

    mockLocale = 'de';
    rerender(<ResetPasswordClient />);

    expect(screen.getByRole('heading', { name: TEXTS.de.title })).toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.subtitle)).not.toBeInTheDocument();
    expect(mockKontrola).toHaveBeenCalledTimes(1);
  });

  it('dôvod neplatného odkazu sa po zmene jazyka preloží, lebo v stave je kód a nie text', async () => {
    mockLocale = 'sk';
    mockKontrola.mockResolvedValue({ data: { valid: false } } as never);
    const { rerender } = render(<ResetPasswordClient />);
    expect(await screen.findByText(TEXTS.sk.tokenInvalid)).toBeInTheDocument();

    mockLocale = 'pl';
    rerender(<ResetPasswordClient />);

    const heading = screen.getByRole('heading', { name: TEXTS.pl.invalidLink });
    expect(within(heading.parentElement as HTMLElement).getByText(TEXTS.pl.tokenInvalid)).toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.tokenInvalid)).not.toBeInTheDocument();
    await waitFor(() => expect(mockKontrola).toHaveBeenCalledTimes(1));
  });
});
