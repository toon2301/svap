import { render, screen, waitFor } from '@testing-library/react';

import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import en from '../../../messages/en.json';

import VerifyEmailPage from './page';

jest.mock('@/utils/csrf', () => ({ hasCsrfToken: () => true, fetchCsrfToken: jest.fn() }));
jest.mock('@/lib/api', () => ({
  api: { post: jest.fn() },
  endpoints: { auth: { verifyEmail: '/auth/verify-email/' } },
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ refreshUser: jest.fn().mockResolvedValue(undefined) }),
}));

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('token=11111111-1111-1111-1111-111111111111'),
  useRouter: () => ({ push: jest.fn() }),
}));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;

/** Chyby servera pri overení emailu (nález 385, 2. oblasť): text tokenu a obálky podľa kódu, 429 hláškou rozhrania. */
const axiosChyba = (status: number, data: unknown) => ({ isAxiosError: true, message: 'Request failed', response: { status, data } });

const OBALKA_TOKEN_POUZITY = {
  error: 'Neplatné údaje',
  error_code: 'invalid_data',
  validation_errors: { token: ['Token už bol použitý.'] },
  details: { token: ['Token už bol použitý.'] },
  error_codes: { token: ['verify_token_used'] },
};

describe('VerifyEmailPage: chyby servera (nález 385)', () => {
  beforeEach(() => {
    mockApiPost.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    setApiErrorTranslator(null);
    jest.restoreAllMocks();
  });

  it('prednosť má špecifická chyba tokenu pred obalom „Neplatné údaje“, v slovenčine zo servera', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, OBALKA_TOKEN_POUZITY));
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('Token už bol použitý.')).toBeInTheDocument());
    expect(screen.queryByText('Neplatné údaje')).not.toBeInTheDocument();
  });

  it('v anglickom rozhraní ukáže chybu tokenu preloženú podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, OBALKA_TOKEN_POUZITY));
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('This token has already been used.')).toBeInTheDocument());
  });

  it('text celkovej chyby bez chyby tokenu sa preloží podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(400, { error: 'Token je neplatný alebo expiroval', error_code: 'verify_token_invalid_or_expired', verified: false }),
    );
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('The token is invalid or has expired')).toBeInTheDocument());
  });

  it('odpoveď 200 bez overenia ukáže text chyby preložený podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockResolvedValueOnce({
      data: { verified: false, error: 'Token je neplatný alebo expiroval', error_code: 'verify_token_invalid_or_expired' },
    } as never);
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('The token is invalid or has expired')).toBeInTheDocument());
  });

  it('pri obmedzení počtu pokusov (429) ukáže text rozhrania, nie text servera', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', code: 'RATE_LIMITED' }),
    );
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('Príliš veľa pokusov. Skúste to o chvíľu.')).toBeInTheDocument());
    expect(screen.queryByText('Príliš veľa pokusov. Skúste to znovu neskôr.')).not.toBeInTheDocument();
  });

  it('výpadok siete bez odpovede ukáže všeobecnú chybu rozhrania', async () => {
    mockApiPost.mockRejectedValueOnce({ isAxiosError: true, message: 'Network Error' });
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('Nepodarilo sa overiť email')).toBeInTheDocument());
  });
});
