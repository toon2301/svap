import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { fetchCsrfToken } from '@/utils/csrf';
import { reloadPage } from '@/lib/reloadPage';

import ResetPasswordClient from './ResetPasswordClient';

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
}));

jest.mock('@/utils/csrf', () => ({
  hasCsrfToken: jest.fn(() => false),
  fetchCsrfToken: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));

jest.mock('@/components/ParticlesBackground', () => ({
  __esModule: true,
  default: () => null,
}));

let mockParams: Record<string, string> = {};

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useParams: () => mockParams,
}));

const mockApiGet = api.get as jest.MockedFunction<typeof api.get>;
const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;
const mockFetchCsrf = fetchCsrfToken as jest.MockedFunction<typeof fetchCsrfToken>;
const mockReload = reloadPage as jest.MockedFunction<typeof reloadPage>;

const TOKEN = 'abc123-0123456789abcdef0123456789abcdef';

/** Nastaví adresu stránky bez toho, aby sa spustila udalosť `hashchange`. */
const otvor = (adresa: string) => window.history.replaceState(null, '', adresa);

/** Vyplní obe polia silným heslom a odošle formulár. */
const odosliHeslo = async () => {
  fireEvent.change(await screen.findByLabelText('Nové heslo'), { target: { value: 'NoveSilne123' } });
  fireEvent.change(screen.getByLabelText('Potvrdenie hesla'), { target: { value: 'NoveSilne123' } });
  fireEvent.click(screen.getByRole('button', { name: /Zmeniť heslo|Uložiť|Nastaviť|Resetovať/i }));
};

/** Obnova hesla: uid a token z adresy idú na server v tele požiadavky, nie v ceste (nález 508). */
describe('ResetPasswordClient: údaje z odkazu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    mockApiPost.mockImplementation((url: string) =>
      Promise.resolve(url.endsWith('/check/') ? { data: { valid: true } } : { status: 200, data: {} }) as never,
    );
  });

  afterEach(() => otvor('/'));

  it.each([
    ['z fragmentu', `/reset-password#uid=MQ&token=${TOKEN}`, {}],
    ['zo staršieho tvaru s cestou', `/reset-password/MQ/${TOKEN}/`, { uidb64: 'MQ', token: TOKEN }],
  ])('overí aj potvrdí odkaz %s údajmi v tele', async (_popis, adresa, params) => {
    mockParams = params as Record<string, string>;
    otvor(adresa);
    render(<ResetPasswordClient />);

    await odosliHeslo();

    await waitFor(() =>
      expect(mockApiPost).toHaveBeenCalledWith('/auth/password-reset/confirm/', {
        uid: 'MQ',
        token: TOKEN,
        password: 'NoveSilne123',
        confirm_password: 'NoveSilne123',
      }),
    );
    expect(mockApiPost.mock.calls[0]).toEqual(['/auth/password-reset/check/', { uid: 'MQ', token: TOKEN }]);
    expect(mockApiGet).not.toHaveBeenCalled();
    mockApiPost.mock.calls.forEach(([url]) => expect(url).not.toContain(TOKEN));
  });

  it('pred odoslaním si vypýta CSRF token', async () => {
    otvor(`/reset-password#uid=MQ&token=${TOKEN}`);
    render(<ResetPasswordClient />);

    await waitFor(() => expect(mockApiPost).toHaveBeenCalled());
    expect(mockFetchCsrf.mock.invocationCallOrder[0]).toBeLessThan(mockApiPost.mock.invocationCallOrder[0]);
  });

  it.each([
    ['bez fragmentu', '/reset-password'],
    ['bez tokenu', '/reset-password#uid=MQ'],
    ['bez uid', `/reset-password#token=${TOKEN}`],
  ])('odkaz %s je neplatný a nič sa neposiela', async (_popis, adresa) => {
    otvor(adresa);
    render(<ResetPasswordClient />);

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Neplatný odkaz' })).toBeInTheDocument());
    expect(mockApiPost).not.toHaveBeenCalled();
    expect(mockApiGet).not.toHaveBeenCalled();
  });

  it('po zmene fragmentu v tej istej karte stránku načíta znova', async () => {
    otvor(`/reset-password#uid=MQ&token=${TOKEN}`);
    render(<ResetPasswordClient />);
    await screen.findByLabelText('Nové heslo');

    act(() => {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(mockReload).toHaveBeenCalledTimes(1);
  });
});
