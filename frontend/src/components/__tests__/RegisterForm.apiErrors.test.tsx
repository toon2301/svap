/**
 * Chyby servera v registrácii (nálezy 385 a 392): chyby polí a chyby bez poľa (CAPTCHA, nezhoda hesiel zo servera) sa
 * ukážu preložené podľa kódu. Chyby bez poľa formulár dosiaľ nezobrazil vôbec, takže používateľ po zamietnutí
 * registrácie nevidel žiadny dôvod.
 */
jest.mock('react-google-recaptcha-v3', () => ({
  useGoogleReCaptcha: () => ({
    executeRecaptcha: async () => 'test-captcha-token',
  }),
}));
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import RegisterForm from '../RegisterForm';
import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import en from '../../../messages/en.json';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  api: {
    post: jest.fn(),
    get: jest.fn(),
  },
  endpoints: {
    auth: {
      register: '/auth/register/',
    },
  },
}));

jest.mock('@/utils/csrf', () => ({
  fetchCsrfToken: jest.fn().mockResolvedValue(undefined),
  hasCsrfToken: jest.fn().mockReturnValue(true),
}));

jest.mock('@/utils/auth', () => ({
  setAuthTokens: jest.fn(),
}));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;
const mockApiGet = api.get as jest.MockedFunction<typeof api.get>;

const axiosChyba = (status: number, data: unknown) => ({
  isAxiosError: true,
  message: `Request failed with status code ${status}`,
  response: { status, data },
});

/** Obálka validácie, aká prichádza zo servera. */
const obalka = (validationErrors: Record<string, string[]>, errorCodes: Record<string, string[]>) => ({
  error: 'Neplatné údaje',
  error_code: 'invalid_data',
  validation_errors: validationErrors,
  details: validationErrors,
  error_codes: errorCodes,
});

async function odosliRegistraciu() {
  render(<RegisterForm />);
  fireEvent.change(screen.getByLabelText('Používateľské meno *'), { target: { value: 'Nova Osoba' } });
  fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'nova@example.com' } });
  fireEvent.change(screen.getByLabelText('Heslo *'), { target: { value: 'Silne-Heslo-2026x' } });
  fireEvent.change(screen.getByLabelText('Potvrdenie hesla *'), { target: { value: 'Silne-Heslo-2026x' } });
  fireEvent.click(screen.getByRole('button', { name: 'Registrovať sa' }));
}

describe('RegisterForm: chyby servera (nálezy 385 a 392)', () => {
  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({ push: jest.fn() });
    mockApiPost.mockReset();
    mockApiGet.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    setApiErrorTranslator(null);
    jest.restoreAllMocks();
  });

  it('chyba poľa email sa ukáže pod poľom, v slovenčine zo servera', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(
        400,
        obalka({ email: ['Používateľ s týmto emailom už existuje.'] }, { email: ['register_email_taken'] }),
      ),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText('Používateľ s týmto emailom už existuje.')).toBeInTheDocument());
  });

  it('chyba poľa email sa ukáže preložená podľa kódu v anglickom rozhraní', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(
        400,
        obalka({ email: ['Používateľ s týmto emailom už existuje.'] }, { email: ['register_email_taken'] }),
      ),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText('A user with this email already exists.')).toBeInTheDocument());
    expect(screen.queryByText('Používateľ s týmto emailom už existuje.')).not.toBeInTheDocument();
  });

  it('dôvod zamietnutia hesla sa ukáže pod poľom heslo preložený podľa kódu Djanga', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(
        400,
        obalka({ password: ['Toto heslo je používané príliš často.'] }, { password: ['password_too_common'] }),
      ),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText('This password is too common.')).toBeInTheDocument());
  });

  it('zlyhanie CAPTCHA (chyba bez poľa) sa ukáže vo všeobecnej chybe nad formulárom (nález 392)', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(400, obalka({ non_field_errors: ['Neplatná CAPTCHA'] }, { non_field_errors: ['captcha_invalid'] })),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText('Neplatná CAPTCHA')).toBeInTheDocument());
  });

  it('zlyhanie CAPTCHA sa ukáže preložené podľa kódu v anglickom rozhraní (nález 392)', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(400, obalka({ non_field_errors: ['Neplatná CAPTCHA'] }, { non_field_errors: ['captcha_invalid'] })),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText('Invalid CAPTCHA')).toBeInTheDocument());
  });

  it('chyba poľa bez vstupu vo formulári (webová stránka) sa ukáže vo všeobecnej chybe (nález 392)', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(
        400,
        obalka({ website: ['Webová stránka nie je platná URL adresa'] }, { website: ['url_invalid'] }),
      ),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText('Webová stránka nie je platná URL adresa')).toBeInTheDocument());
  });

  it('technická chyba servera ukáže všeobecnú chybu s úvodom, stavom a popisom ako doteraz', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(400, { error: 'Chyba pri vytváraní účtu', error_code: 'register_failed' }),
    );
    await odosliRegistraciu();

    await waitFor(() =>
      expect(
        screen.getByText('Chyba pri registrácii: Chyba pri vytváraní účtu (Status: 400) - Request failed with status code 400'),
      ).toBeInTheDocument(),
    );
  });

  it('pri obmedzení počtu pokusov (429) je v chybe text rozhrania, nie text servera', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', code: 'RATE_LIMITED' }),
    );
    await odosliRegistraciu();

    await waitFor(() => expect(screen.getByText(/Príliš veľa pokusov\. Skúste to o chvíľu\./)).toBeInTheDocument());
    expect(screen.queryByText(/Skúste to znovu neskôr/)).not.toBeInTheDocument();
  });

  describe('kontrola dostupnosti emailu po opustení poľa', () => {
    /** Vyplní email a opustí pole; kontrola čaká 500 ms (debounce), preto dlhší čas čakania. */
    async function opustiEmail() {
      render(<RegisterForm />);
      const email = screen.getByLabelText('Email *');
      fireEvent.change(email, { target: { value: 'nova@example.com' } });
      fireEvent.blur(email);
    }
    const CAKANIE = { timeout: 4000 };

    it('chyba servera sa ukáže v slovenčine bez zmeny', async () => {
      mockApiGet.mockRejectedValueOnce(
        axiosChyba(400, { error: 'Neplatný formát emailu.', error_code: 'email_check_invalid_format', available: false }),
      );
      await opustiEmail();

      await waitFor(() => expect(screen.getByText('Neplatný formát emailu.')).toBeInTheDocument(), CAKANIE);
    });

    it('chyba servera sa ukáže preložená podľa kódu v anglickom rozhraní', async () => {
      setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
      mockApiGet.mockRejectedValueOnce(
        axiosChyba(400, { error: 'Neplatný formát emailu.', error_code: 'email_check_invalid_format', available: false }),
      );
      await opustiEmail();

      await waitFor(() => expect(screen.getByText('Invalid email format.')).toBeInTheDocument(), CAKANIE);
    });

    it('pri obmedzení počtu pokusov (429) ukáže text rozhrania', async () => {
      mockApiGet.mockRejectedValueOnce(
        axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', code: 'RATE_LIMITED' }),
      );
      await opustiEmail();

      await waitFor(() => expect(screen.getByText('Príliš veľa pokusov. Skúste to o chvíľu.')).toBeInTheDocument(), CAKANIE);
    });

    it('výpadok siete ukáže hlášku rozhrania o kontrole dostupnosti emailu', async () => {
      mockApiGet.mockRejectedValueOnce({ isAxiosError: true, message: 'Network Error' });
      await opustiEmail();

      await waitFor(() => expect(screen.getByText('Chyba pri kontrole dostupnosti emailu')).toBeInTheDocument(), CAKANIE);
    });
  });
});
