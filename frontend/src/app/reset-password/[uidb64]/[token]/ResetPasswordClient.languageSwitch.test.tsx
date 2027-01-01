import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import sk from '../../../../../messages/sk.json';
import ResetPasswordClient from './ResetPasswordClient';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, en, de };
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

/** Kontrola odkazu prejde; zmenu hesla (druhá cesta toho istého `api.post`) nastaví každý test. */
const mockZmena = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    post: (url: string, body: unknown) =>
      url.endsWith('/check/') ? Promise.resolve({ data: { valid: true } }) : mockZmena(url, body),
  },
}));

jest.mock('@/utils/csrf', () => ({ hasCsrfToken: () => true, fetchCsrfToken: jest.fn() }));

jest.mock('@/components/ParticlesBackground', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useParams: () => ({ uidb64: 'MQ', token: 'tajny-token' }),
}));


/**
 * Chyby formulára Zmena hesla po zmene jazyka (pripomienka CodeRabbitu k PR #350): vlastné chyby sa ukladali ako už preložený text, takže po
 * zmene jazyka (na verejnej stránke ho môže zmeniť až zistenie podľa IP adresy) zostali v pôvodnom jazyku, hoci popisy polí sa preložili. Teraz
 * sa ukladá kód chyby a text sa prekladá pri vykresľovaní; hláška zo servera ostáva bez zmeny. Očakávané texty sú zapísané výslovne.
 */
const SK = {
  newPassword: 'Nové heslo',
  confirmLabel: 'Potvrdenie hesla',
  submit: 'Zmeniť heslo',
  required: 'Heslo je povinné',
  minLength: 'Heslo musí mať aspoň 8 znakov',
  complexity: 'Heslo musí obsahovať veľké písmeno, malé písmeno a číslo',
  confirmRequired: 'Potvrdenie hesla je povinné',
  mismatch: 'Heslá sa nezhodujú',
  failed: 'Chyba pri zmene hesla',
  failedTryAgain: 'Chyba pri zmene hesla. Skúste to znovu.',
};

const DE = {
  required: 'Passwort ist erforderlich',
  confirmRequired: 'Passwort-Bestätigung ist erforderlich',
  complexity: 'Das Passwort muss einen Großbuchstaben, einen Kleinbuchstaben und eine Ziffer enthalten',
  failed: 'Fehler beim Ändern des Passworts',
};

const EN = {
  minLength: 'Password must be at least 8 characters',
  mismatch: 'Passwords do not match',
  failedTryAgain: 'Error while changing the password. Please try again.',
};

/** Vyplní polia (v slovenčine) a odošle formulár; vráti polia, aby sa dali použiť aj po zmene jazyka. */
function vyplnAOdosli(heslo: string, potvrdenie: string) {
  const password = screen.getByLabelText(SK.newPassword);
  const confirm = screen.getByLabelText(SK.confirmLabel);
  fireEvent.change(password, { target: { name: 'password', value: heslo } });
  fireEvent.change(confirm, { target: { name: 'confirmPassword', value: potvrdenie } });
  fireEvent.click(screen.getByRole('button', { name: SK.submit }));
  return { password, confirm };
}

/** Zobrazí stránku v slovenčine po overení odkazu. */
async function zobrazFormular() {
  const view = render(<ResetPasswordClient />);
  await screen.findByLabelText(SK.newPassword);
  return view;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLocale = 'sk';
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  mockLocale = 'sk';
  jest.restoreAllMocks();
});

describe('Zmena hesla: chyby formulára po zmene jazyka (pripomienka CodeRabbitu k PR #350)', () => {
  it('chyby prázdneho formulára sa po zmene jazyka preložia', async () => {
    const { rerender } = await zobrazFormular();
    vyplnAOdosli('', '');
    expect(screen.getByText(SK.required)).toBeInTheDocument();
    expect(screen.getByText(SK.confirmRequired)).toBeInTheDocument();

    mockLocale = 'de';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText(DE.required)).toBeInTheDocument();
    expect(screen.getByText(DE.confirmRequired)).toBeInTheDocument();
    expect(screen.queryByText(SK.required)).not.toBeInTheDocument();
    expect(screen.queryByText(SK.confirmRequired)).not.toBeInTheDocument();
  });

  it('chyba krátkeho hesla sa po zmene jazyka preloží', async () => {
    const { rerender } = await zobrazFormular();
    vyplnAOdosli('Ab1', 'Ab1');
    expect(screen.getByText(SK.minLength)).toBeInTheDocument();

    mockLocale = 'en';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText(EN.minLength)).toBeInTheDocument();
    expect(screen.queryByText(SK.minLength)).not.toBeInTheDocument();
  });

  it('chyba zložitosti hesla a nezhody hesiel sa po zmene jazyka preložia', async () => {
    const { rerender } = await zobrazFormular();
    vyplnAOdosli('abcdefgh', 'abcdefgX');
    expect(screen.getByText(SK.complexity)).toBeInTheDocument();
    expect(screen.getByText(SK.mismatch)).toBeInTheDocument();

    mockLocale = 'de';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText(DE.complexity)).toBeInTheDocument();
    expect(screen.queryByText(SK.complexity)).not.toBeInTheDocument();
    expect(screen.queryByText(SK.mismatch)).not.toBeInTheDocument();

    mockLocale = 'en';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText(EN.mismatch)).toBeInTheDocument();
  });

  it('po úprave poľa sa jeho chyba zmaže aj po zmene jazyka a chyba druhého poľa sa preloží', async () => {
    const { rerender } = await zobrazFormular();
    const { password } = vyplnAOdosli('', '');

    mockLocale = 'de';
    rerender(<ResetPasswordClient />);
    fireEvent.change(password, { target: { name: 'password', value: 'Abcdefg1' } });

    expect(screen.queryByText(DE.required)).not.toBeInTheDocument();
    expect(screen.getByText(DE.confirmRequired)).toBeInTheDocument();
  });

  it('chyba bez odpovede servera sa po zmene jazyka preloží', async () => {
    mockZmena.mockRejectedValue(new Error('sieť'));
    const { rerender } = await zobrazFormular();
    vyplnAOdosli('Abcdefg1', 'Abcdefg1');
    expect(await screen.findByText(SK.failedTryAgain)).toBeInTheDocument();

    mockLocale = 'en';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText(EN.failedTryAgain)).toBeInTheDocument();
    expect(screen.queryByText(SK.failedTryAgain)).not.toBeInTheDocument();
  });

  it('odpoveď servera bez textu chyby sa po zmene jazyka preloží', async () => {
    mockZmena.mockRejectedValue({ response: { data: { errors: {} } } });
    const { rerender } = await zobrazFormular();
    vyplnAOdosli('Abcdefg1', 'Abcdefg1');
    expect(await screen.findByText(SK.failed)).toBeInTheDocument();

    mockLocale = 'de';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText(DE.failed)).toBeInTheDocument();
    expect(screen.queryByText(SK.failed)).not.toBeInTheDocument();
  });

  it('hlášky zo servera ostanú po zmene jazyka bez zmeny', async () => {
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
    const { rerender } = await zobrazFormular();
    vyplnAOdosli('Abcdefg1', 'Abcdefg1');
    expect(await screen.findByText('Text zo servera A')).toBeInTheDocument();

    mockLocale = 'de';
    rerender(<ResetPasswordClient />);

    expect(screen.getByText('Text zo servera A')).toBeInTheDocument();
    expect(screen.getByText('Text zo servera B')).toBeInTheDocument();
    expect(screen.getByText('Text zo servera C')).toBeInTheDocument();
    expect(screen.queryByText(DE.failed)).not.toBeInTheDocument();
  });

  it('prázdna alebo netextová hláška zo servera sa nepokladá za text chyby', async () => {
    mockZmena.mockRejectedValue({
      response: { data: { errors: { non_field_errors: [''], password: [{ nie: 'text' }], confirm_password: [] } } },
    });
    await zobrazFormular();
    vyplnAOdosli('Abcdefg1', 'Abcdefg1');

    expect(await screen.findByText(SK.failed)).toBeInTheDocument();
    expect(screen.queryByText(SK.required)).not.toBeInTheDocument();
    expect(screen.queryByText('[object Object]')).not.toBeInTheDocument();
  });
});
