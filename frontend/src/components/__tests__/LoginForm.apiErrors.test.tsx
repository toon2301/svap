/**
 * Chyby servera v prihlásení (nález 385, 2. oblasť): text preložený podľa kódu zo servera a neoverený účet určený
 * podľa kódu, nie podľa slovenskej vety (po preklade textu by porovnanie vety prestalo fungovať).
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import LoginForm from '../LoginForm';
import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { hasCsrfToken } from '@/utils/csrf';
import { useAuth } from '@/contexts/AuthContext';
import en from '../../../messages/en.json';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/utils/csrf', () => ({
  fetchCsrfToken: jest.fn(),
  hasCsrfToken: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  api: {
    post: jest.fn(),
    defaults: { baseURL: '' },
  },
  endpoints: {
    auth: {
      login: '/auth/login/',
      resendVerification: '/auth/resend-verification/',
    },
  },
}));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;

const axiosChyba = (status: number, data: unknown) => ({ isAxiosError: true, message: 'Request failed', response: { status, data } });

const NESPRAVNE_UDAJE = {
  error: 'Neplatné prihlasovacie údaje',
  error_code: 'login_failed',
  validation_errors: { non_field_errors: ['Neplatné prihlasovacie údaje.'] },
  details: { non_field_errors: ['Neplatné prihlasovacie údaje.'] },
  error_codes: { non_field_errors: ['login_invalid_credentials'] },
};

const NEOVERENY_UCET = {
  error: 'Neplatné prihlasovacie údaje',
  error_code: 'login_failed',
  validation_errors: { non_field_errors: ['Účet nie je overený. Skontrolujte si email a kliknite na verifikačný odkaz.'] },
  error_codes: { non_field_errors: ['login_account_not_verified'] },
};

async function prihlasSa() {
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'meno@example.com' } });
  fireEvent.change(screen.getByLabelText('Heslo'), { target: { value: 'Silne-Heslo-2026x' } });
  fireEvent.click(screen.getByRole('button', { name: 'Prihlásiť sa' }));
}

describe('LoginForm: chyby servera (nález 385)', () => {
  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue({ push: jest.fn() });
    (useAuth as jest.Mock).mockReturnValue({ refreshUser: jest.fn() });
    (hasCsrfToken as jest.Mock).mockReturnValue(true);
    mockApiPost.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    setApiErrorTranslator(null);
    jest.restoreAllMocks();
  });

  it('nesprávne údaje ukážu text zo servera v slovenčine bez zmeny', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, NESPRAVNE_UDAJE));
    await prihlasSa();

    await waitFor(() => expect(screen.getByText('Neplatné prihlasovacie údaje.')).toBeInTheDocument());
  });

  it('nesprávne údaje v anglickom rozhraní ukážu preklad podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, NESPRAVNE_UDAJE));
    await prihlasSa();

    await waitFor(() => expect(screen.getByText('Invalid login credentials.')).toBeInTheDocument());
    expect(screen.queryByText('Neplatné prihlasovacie údaje.')).not.toBeInTheDocument();
  });

  it('zablokovaný účet (423) ukáže preklad podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(423, {
        error: 'Účet je dočasne zablokovaný kvôli viacerým neúspešným pokusom. Skúste to neskôr.',
        error_code: 'login_account_locked',
      }),
    );
    await prihlasSa();

    await waitFor(() =>
      expect(
        screen.getByText('Your account is temporarily locked because of multiple failed attempts. Please try again later.'),
      ).toBeInTheDocument(),
    );
  });

  it('neoverený účet ukáže výzvu na overenie emailu aj v jazyku, v ktorom už text nezodpovedá slovenskej vete', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(400, {
        ...NEOVERENY_UCET,
        validation_errors: { non_field_errors: ['Text, ktorý neobsahuje pôvodnú vetu o overení'] },
      }),
    );
    await prihlasSa();

    await waitFor(() => expect(screen.getByText(/Váš email nie je overený/)).toBeInTheDocument());
    expect(screen.queryByText('Your account is not verified. Check your email and click the verification link.')).not.toBeInTheDocument();
  });

  it('neoverený účet bez kódu (starší server) sa pozná podľa slovenskej vety ako doteraz', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(400, { validation_errors: { non_field_errors: ['Účet nie je overený. Skontrolujte si email a kliknite na verifikačný odkaz.'] } }),
    );
    await prihlasSa();

    await waitFor(() => expect(screen.getByText(/Váš email nie je overený/)).toBeInTheDocument());
  });

  it('pri obmedzení počtu pokusov (429) ukáže text rozhrania', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste znova o chvíľu.', code: 'RATE_LIMITED' }));
    await prihlasSa();

    await waitFor(() => expect(screen.getByText('Príliš veľa pokusov. Skúste to o chvíľu.')).toBeInTheDocument());
  });

  describe('opätovné odoslanie overenia po neoverenom účte', () => {
    /** Prihlási neoverený účet a počká na výzvu s tlačidlom „Znovu odoslať verifikáciu“. */
    async function otvorVyzvuNaOverenie() {
      mockApiPost.mockRejectedValueOnce(axiosChyba(400, NEOVERENY_UCET));
      await prihlasSa();
      await waitFor(() => expect(screen.getByText(/Váš email nie je overený/)).toBeInTheDocument());
    }

    const tlacidloOpatovnehoOdoslania = () => screen.getAllByRole('button', { name: 'Znovu odoslať verifikáciu' })[0];

    it('chyba servera sa ukáže preložená podľa kódu', async () => {
      setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
      await otvorVyzvuNaOverenie();
      mockApiPost.mockRejectedValueOnce(
        axiosChyba(400, { error: 'Neplatné údaje', error_code: 'invalid_data', validation_errors: { email: ['Text.'] } }),
      );
      fireEvent.click(tlacidloOpatovnehoOdoslania());

      await waitFor(() => expect(screen.getByText('Invalid data')).toBeInTheDocument());
    });

    it('chyba servera v slovenčine ostáva bez zmeny', async () => {
      await otvorVyzvuNaOverenie();
      mockApiPost.mockRejectedValueOnce(axiosChyba(400, { error: 'Chyba pri odosielaní verifikačného emailu', error_code: 'resend_failed' }));
      fireEvent.click(tlacidloOpatovnehoOdoslania());

      await waitFor(() => expect(screen.getByText('Chyba pri odosielaní verifikačného emailu')).toBeInTheDocument());
    });

    it('pri obmedzení počtu pokusov (429) ukáže text rozhrania', async () => {
      await otvorVyzvuNaOverenie();
      mockApiPost.mockRejectedValueOnce(axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.' }));
      fireEvent.click(tlacidloOpatovnehoOdoslania());

      await waitFor(() => expect(screen.getByText('Príliš veľa pokusov. Skúste to o chvíľu.')).toBeInTheDocument());
    });

    it('výpadok siete bez textu servera ukáže chybu, nie text o úspešnom odoslaní (nález 394)', async () => {
      await otvorVyzvuNaOverenie();
      mockApiPost.mockRejectedValueOnce({ isAxiosError: true, message: 'Network Error' });
      fireEvent.click(tlacidloOpatovnehoOdoslania());

      await waitFor(() =>
        expect(screen.getByText('Verifikačný email sa nepodarilo odoslať. Skúste to znova.')).toBeInTheDocument(),
      );
      expect(screen.queryByText('✓ Verifikačný email bol odoslaný!')).not.toBeInTheDocument();
    });
  });
});
