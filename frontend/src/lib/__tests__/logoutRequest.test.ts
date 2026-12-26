/** Požiadavka na odhlásenie: telo, CSRF token, opakovanie a výsledok (nálezy 459 a 471). */

import type { AxiosRequestConfig } from 'axios';

import { api, endpoints } from '@/lib/api';
import { fetchCsrfToken, hasCsrfToken } from '@/utils/csrf';

import { sendLogoutRequest } from '../logoutRequest';

jest.mock('@/lib/api', () => ({
  api: { post: jest.fn() },
  endpoints: { auth: { logout: '/auth/logout/' } },
}));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn(), hasCsrfToken: jest.fn() }));

const post = jest.mocked(api.post);

describe('požiadavka na odhlásenie', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(hasCsrfToken).mockReturnValue(true);
    jest.mocked(fetchCsrfToken).mockResolvedValue(undefined);
    post.mockResolvedValue({ status: 200, data: {} } as never);
  });

  it('posiela účet aj adresu odberu', async () => {
    await expect(sendLogoutRequest({ userId: 7, pushEndpoint: 'https://push.example.test/a' })).resolves.toBe('done');
    expect(post).toHaveBeenCalledWith(endpoints.auth.logout, {
      expected_user_id: 7,
      push_endpoint: 'https://push.example.test/a',
    });
    expect(fetchCsrfToken).not.toHaveBeenCalled();
  });

  it('bez účtu a adresy pošle prázdne telo', async () => {
    await sendLogoutRequest({ userId: null, pushEndpoint: null });
    expect(post).toHaveBeenCalledWith(endpoints.auth.logout, {});
  });

  it('chýbajúci CSRF token doplní pred odoslaním', async () => {
    jest.mocked(hasCsrfToken).mockReturnValue(false);
    await sendLogoutRequest({ userId: 7, pushEndpoint: null });
    expect(fetchCsrfToken).toHaveBeenCalledTimes(1);
    expect(jest.mocked(fetchCsrfToken).mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
  });

  it('po zlyhaní skúsi ešte raz s novým tokenom', async () => {
    post.mockRejectedValueOnce({ response: { status: 403 } });
    await expect(sendLogoutRequest({ userId: 7, pushEndpoint: null })).resolves.toBe('done');
    expect(post).toHaveBeenCalledTimes(2);
    expect(fetchCsrfToken).toHaveBeenCalledTimes(1);
  });

  it('po dvoch zlyhaniach vráti neúspech a nevyhodí chybu', async () => {
    post.mockRejectedValue(new Error('offline'));
    await expect(sendLogoutRequest({ userId: 7, pushEndpoint: null })).resolves.toBe('failed');
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('nezlyhá ani keď sa nepodarí získať CSRF token', async () => {
    jest.mocked(hasCsrfToken).mockReturnValue(false);
    jest.mocked(fetchCsrfToken).mockRejectedValue(new Error('offline'));
    await expect(sendLogoutRequest({ userId: 7, pushEndpoint: null })).resolves.toBe('failed');
    expect(post).not.toHaveBeenCalled();
  });

  it('odložené dokončenie posiela vek rozhodnutia a čaká najviac 10 sekúnd', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000);
    await sendLogoutRequest({ userId: 7, pushEndpoint: null, intentAt: 8_499.4 });
    const [url, body, config] = post.mock.calls[0] as unknown as [string, object, AxiosRequestConfig];
    const [serialize] = config.transformRequest as Array<(data: unknown) => string>;
    expect(url).toBe(endpoints.auth.logout);
    expect(config.timeout).toBe(10_000);
    expect(JSON.parse(serialize(body))).toEqual({ expected_user_id: 7, intent_age_ms: 1501 });
    now.mockRestore();
  });

  it('rozhodnutie z budúcnosti (posunuté hodiny) pošle s nulovým vekom', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000);
    await sendLogoutRequest({ userId: null, pushEndpoint: null, intentAt: 70_000 });
    const [, body, config] = post.mock.calls[0] as unknown as [string, object, AxiosRequestConfig];
    const [serialize] = config.transformRequest as Array<(data: unknown) => string>;
    expect(JSON.parse(serialize(body))).toEqual({ intent_age_ms: 0 });
    now.mockRestore();
  });

  it('rozpozná ponechanú reláciu iného účtu', async () => {
    post.mockResolvedValue({ status: 200, data: { session_kept: true } } as never);
    await expect(sendLogoutRequest({ userId: 7, pushEndpoint: null })).resolves.toBe('session_kept');
  });
});
