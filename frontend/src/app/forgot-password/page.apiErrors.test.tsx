import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import en from '../../../messages/en.json';

import ForgotPasswordPage from './page';

jest.mock('@/lib/api', () => ({
  api: {
    post: jest.fn(),
  },
}));

jest.mock('@/components/ParticlesBackground', () => ({
  __esModule: true,
  default: () => null,
}));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;

/** Chyby servera pri žiadosti o reset hesla (nález 385, 2. oblasť): text podľa kódu a hláška rozhrania pri 429. */
const axiosChyba = (status: number, data: unknown) => ({ isAxiosError: true, message: 'Request failed', response: { status, data } });

async function odosliEmail() {
  render(<ForgotPasswordPage />);
  fireEvent.change(screen.getByLabelText('Emailová adresa'), { target: { value: 'reset@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Odoslať email' }));
}

describe('ForgotPasswordPage: chyby servera (nález 385)', () => {
  beforeEach(() => {
    mockApiPost.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    setApiErrorTranslator(null);
    jest.restoreAllMocks();
  });

  it('ukáže text chyby zo servera v slovenčine bez zmeny', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, { error: 'Zadajte platnú emailovú adresu', error_code: 'email_invalid' }));
    await odosliEmail();

    await waitFor(() => expect(screen.getByText('Zadajte platnú emailovú adresu')).toBeInTheDocument());
  });

  it('v anglickom rozhraní ukáže preklad podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, { error: 'Zadajte platnú emailovú adresu', error_code: 'email_invalid' }));
    await odosliEmail();

    await waitFor(() => expect(screen.getByText('Enter a valid email address')).toBeInTheDocument());
    expect(screen.queryByText('Zadajte platnú emailovú adresu')).not.toBeInTheDocument();
  });

  it('pri obmedzení počtu pokusov (429) ukáže text rozhrania, nie text servera', async () => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', code: 'RATE_LIMITED' }),
    );
    await odosliEmail();

    await waitFor(() => expect(screen.getByText('Príliš veľa pokusov. Skúste to o chvíľu.')).toBeInTheDocument());
    expect(screen.queryByText('Príliš veľa pokusov. Skúste to znovu neskôr.')).not.toBeInTheDocument();
  });

  it('bez textu servera (výpadok siete) ukáže všeobecnú chybu rozhrania', async () => {
    mockApiPost.mockRejectedValueOnce({ isAxiosError: true, message: 'Network Error' });
    await odosliEmail();

    await waitFor(() => expect(screen.getByText('Chyba pri odosielaní emailu pre reset hesla')).toBeInTheDocument());
  });
});
