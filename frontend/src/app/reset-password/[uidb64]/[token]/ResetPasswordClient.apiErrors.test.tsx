import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import en from '../../../../../messages/en.json';
import ResetPasswordClient from './ResetPasswordClient';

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
 * Chyby servera na stránke Zmena hesla (nálezy 385 a 393). Stránka čítala `data.errors`, ktoré server neposiela,
 * takže používateľ vždy videl len „Chyba pri zmene hesla“ a nevedel, prečo sa heslo neprijalo (napríklad príliš bežné).
 * Teraz sa ukáže dôvod zo servera, v jazyku rozhrania podľa kódu.
 */
const axiosChyba = (status: number, data: unknown) => ({ isAxiosError: true, message: 'Request failed', response: { status, data } });

const ZAMIETNUTE = {
  error: 'Heslo nespĺňa bezpečnostné požiadavky',
  error_code: 'reset_password_rejected',
  details: ['Toto heslo je používané príliš často.'],
  error_codes: { password: ['password_too_common'] },
};

/** Vyplní platné nové heslo (prejde kontrolou formulára) a odošle ho. */
async function odosliHeslo() {
  render(<ResetPasswordClient />);
  fireEvent.change(await screen.findByLabelText('Nové heslo'), { target: { value: 'Silne1234' } });
  fireEvent.change(screen.getByLabelText('Potvrdenie hesla'), { target: { value: 'Silne1234' } });
  fireEvent.click(screen.getByRole('button', { name: /Zmeniť heslo|Uložiť|Nastaviť/i }));
}

describe('ResetPasswordClient: chyby servera (nálezy 385 a 393)', () => {
  beforeEach(() => {
    mockZmena.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    setApiErrorTranslator(null);
    jest.restoreAllMocks();
  });

  it('zamietnuté heslo ukáže celkovú hlášku aj dôvod zo servera (nie všeobecnú chybu)', async () => {
    mockZmena.mockRejectedValueOnce(axiosChyba(400, ZAMIETNUTE));
    await odosliHeslo();

    await waitFor(() => expect(screen.getByText('Heslo nespĺňa bezpečnostné požiadavky')).toBeInTheDocument());
    const heslo = screen.getByLabelText('Nové heslo');
    expect(heslo).toHaveAttribute('aria-invalid', 'true');
    expect(heslo).toHaveAccessibleDescription('Toto heslo je používané príliš často.');
    expect(screen.queryByText('Chyba pri zmene hesla. Skúste to znovu.')).not.toBeInTheDocument();
  });

  it('prepojí chybu nezhodných hesiel s poľom potvrdenia', async () => {
    render(<ResetPasswordClient />);
    const heslo = await screen.findByLabelText('Nové heslo');
    const potvrdenie = screen.getByLabelText('Potvrdenie hesla');
    expect(potvrdenie).not.toHaveAttribute('aria-describedby');
    fireEvent.change(heslo, { target: { value: 'Silne1234' } });
    fireEvent.change(potvrdenie, { target: { value: 'Ine12345' } });
    fireEvent.click(screen.getByRole('button', { name: /Zmeniť heslo|Uložiť|Nastaviť/i }));
    expect(potvrdenie).toHaveAttribute('aria-invalid', 'true');
    expect(potvrdenie).toHaveAccessibleDescription('Heslá sa nezhodujú');
    expect(heslo).not.toHaveAttribute('aria-invalid');
  });

  it('v anglickom rozhraní ukáže celkovú hlášku aj dôvod v angličtine podľa kódu', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockZmena.mockRejectedValueOnce(axiosChyba(400, ZAMIETNUTE));
    await odosliHeslo();

    await waitFor(() => expect(screen.getByText('The password does not meet the security requirements')).toBeInTheDocument());
    expect(screen.getByText('This password is too common.')).toBeInTheDocument();
  });

  it('vypršaný odkaz ukáže dôvod odkazu, nie všeobecnú chybu', async () => {
    mockZmena.mockRejectedValueOnce(
      axiosChyba(400, { error: 'Odkaz na reset hesla vypršal alebo je neplatný', error_code: 'reset_link_expired' }),
    );
    await odosliHeslo();

    await waitFor(() => expect(screen.getByText('Odkaz na reset hesla vypršal alebo je neplatný')).toBeInTheDocument());
    expect(screen.queryByText('Chyba pri zmene hesla. Skúste to znovu.')).not.toBeInTheDocument();
  });

  it('pri obmedzení počtu pokusov (429) ukáže text rozhrania, nie text servera', async () => {
    mockZmena.mockRejectedValueOnce(
      axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', code: 'RATE_LIMITED' }),
    );
    await odosliHeslo();

    await waitFor(() => expect(screen.getByText('Príliš veľa pokusov. Skúste to o chvíľu.')).toBeInTheDocument());
    expect(screen.queryByText('Príliš veľa pokusov. Skúste to znovu neskôr.')).not.toBeInTheDocument();
  });

  it.each([
    ['výpadok siete bez odpovede', { isAxiosError: true, message: 'Network Error' }],
    ['odpoveď bez textu chyby', axiosChyba(500, {})],
  ])('%s ukáže všeobecnú chybu stránky', async (_nazov, chyba) => {
    mockZmena.mockRejectedValueOnce(chyba);
    await odosliHeslo();

    await waitFor(() => expect(screen.getByText('Chyba pri zmene hesla. Skúste to znovu.')).toBeInTheDocument());
  });

  it('starší tvar chýb `errors` zo servera sa číta ako doteraz', async () => {
    mockZmena.mockRejectedValueOnce(axiosChyba(400, { errors: { password: ['Heslo je príliš slabé.'] } }));
    await odosliHeslo();

    await waitFor(() => expect(screen.getByText('Heslo je príliš slabé.')).toBeInTheDocument());
  });
});
