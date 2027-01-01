import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { fetchCsrfToken } from '@/utils/csrf';
import { reloadPage } from '@/lib/reloadPage';

import VerifyEmailPage from './page';

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: { auth: { verifyEmail: '/auth/verify-email/' } },
}));

jest.mock('@/utils/csrf', () => ({
  hasCsrfToken: jest.fn(() => false),
  fetchCsrfToken: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ refreshUser: jest.fn().mockResolvedValue(undefined) }),
}));

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({ push: jest.fn() }),
}));

const mockApiGet = api.get as jest.MockedFunction<typeof api.get>;
const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;
const mockFetchCsrf = fetchCsrfToken as jest.MockedFunction<typeof fetchCsrfToken>;
const mockReload = reloadPage as jest.MockedFunction<typeof reloadPage>;

const TOKEN = '11111111-1111-1111-1111-111111111111';
const INY_TOKEN = '22222222-2222-2222-2222-222222222222';

/** Nastaví adresu stránky bez toho, aby sa spustila udalosť `hashchange`. */
const otvor = (adresa: string) => window.history.replaceState(null, '', adresa);

/** Overenie e-mailu: token z adresy ide na server v tele požiadavky (nález 508). */
describe('VerifyEmailPage: token z odkazu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApiPost.mockResolvedValue({ data: { verified: true } } as never);
    mockApiGet.mockResolvedValue({ data: { verified: true } } as never);
  });

  afterEach(() => otvor('/'));

  it.each([
    ['z fragmentu', `/verify-email#token=${TOKEN}`],
    ['zo staršieho tvaru s parametrom', `/verify-email?token=${TOKEN}`],
    ['z fragmentu s medzerami okolo', `/verify-email#token=%20${TOKEN}%20`],
  ])('pošle token %s v tele požiadavky POST', async (_popis, adresa) => {
    otvor(adresa);
    render(<VerifyEmailPage />);

    await waitFor(() => expect(mockApiPost).toHaveBeenCalledWith('/auth/verify-email/', { token: TOKEN }));
    expect(mockApiGet).not.toHaveBeenCalled();
    expect(mockApiPost).toHaveBeenCalledTimes(1);
  });

  it('má prednosť token z fragmentu pred parametrom', async () => {
    otvor(`/verify-email?token=${INY_TOKEN}#token=${TOKEN}`);
    render(<VerifyEmailPage />);

    await waitFor(() => expect(mockApiPost).toHaveBeenCalledWith('/auth/verify-email/', { token: TOKEN }));
  });

  it('pred odoslaním si vypýta CSRF token', async () => {
    otvor(`/verify-email#token=${TOKEN}`);
    render(<VerifyEmailPage />);

    await waitFor(() => expect(mockApiPost).toHaveBeenCalled());
    expect(mockFetchCsrf).toHaveBeenCalled();
    expect(mockFetchCsrf.mock.invocationCallOrder[0]).toBeLessThan(mockApiPost.mock.invocationCallOrder[0]);
  });

  it('bez tokenu nič neposiela a ukáže chýbajúci token', async () => {
    otvor('/verify-email#uid=MQ');
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('Chýba verifikačný token')).toBeInTheDocument());
    expect(mockApiPost).not.toHaveBeenCalled();
    expect(mockApiGet).not.toHaveBeenCalled();
  });

  it('pri už overenom účte povie, že účet je overený, a nepresmeruje', async () => {
    mockApiPost.mockResolvedValueOnce({ data: { verified: true, already_verified: true } } as never);
    otvor(`/verify-email#token=${TOKEN}`);
    render(<VerifyEmailPage />);

    await waitFor(() => expect(screen.getByText('Účet už je overený')).toBeInTheDocument());
    expect(screen.getByText('Tento účet už bol overený. Môžete sa prihlásiť.')).toBeInTheDocument();
    expect(screen.getByText('Prihlásiť sa')).toBeInTheDocument();
    expect(screen.queryByText('Email bol úspešne overený!')).not.toBeInTheDocument();
  });

  it('po zmene fragmentu v tej istej karte stránku načíta znova', async () => {
    otvor(`/verify-email#token=${TOKEN}`);
    render(<VerifyEmailPage />);
    await waitFor(() => expect(mockApiPost).toHaveBeenCalled());

    act(() => {
      otvor(`/verify-email#token=${INY_TOKEN}`);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(mockReload).toHaveBeenCalledTimes(1);
  });
});
