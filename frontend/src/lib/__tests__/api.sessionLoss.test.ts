/**
 * Kedy sa po neúspešnej obnove (401) považuje prihlásenie za stratené (nález 463): len keď `/auth/me/` dvakrát po sebe
 * odpovie 401. Test používa skutočný `api.ts` aj `sessionProbe.ts`, nahradené sú len sieťové volania axios.
 */
import axios from 'axios';

import api, { ensureSessionRefreshed, setMayHaveRefreshCookie } from '../api';

jest.mock('js-cookie', () => ({
  __esModule: true,
  default: { get: (name: string) => (name === 'csrftoken' ? 'csrf123' : undefined), set: jest.fn(), remove: jest.fn() },
}));

const HINT_KEY = '__svaply_refresh_hint__';

/** Obsluha chybových odpovedí z `api.ts` (interceptor), ktorá rozhoduje o obnove a strate prihlásenia. */
const rejected = (error: unknown): Promise<unknown> =>
  (api.interceptors.response as unknown as { handlers: Array<{ rejected: (e: unknown) => Promise<unknown> }> })
    .handlers[0].rejected(error);

/** Odpoveď servera so stavom `status` tak, ako ju hlási axios. */
function httpError(status: number) {
  return { response: { status } };
}

describe('strata prihlásenia po neúspešnej obnove', () => {
  let dispatchSpy: jest.SpyInstance;
  let mockGet: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    mockGet = jest.spyOn(axios, 'get');
    jest.spyOn(axios, 'post').mockRejectedValue(httpError(401));
    localStorage.clear();
    setMayHaveRefreshCookie(true);
    dispatchSpy = jest.spyOn(window, 'dispatchEvent');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  /** Koľkokrát appka ohlásila neplatnú reláciu. */
  const sessionInvalidEvents = () =>
    dispatchSpy.mock.calls.filter(([event]) => event.type === 'auth:session-invalid').length;

  it.each([
    ['výpadok servera 503', httpError(503)],
    ['chyba siete bez odpovede', new Error('Network Error')],
  ])('%s nie je strata prihlásenia: ostane nápoveda o relácii', async (_nazov, chyba) => {
    mockGet.mockRejectedValueOnce(chyba);

    const vysledok = ensureSessionRefreshed();
    await jest.advanceTimersByTimeAsync(2_000);

    await expect(vysledok).resolves.toBe('transient_failure');
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(HINT_KEY)).toBe('1');
  });

  it('po prvej 401 overí znova až po 1,5 s; úspech druhého overenia odhlásenie zruší', async () => {
    mockGet.mockRejectedValueOnce(httpError(401)).mockResolvedValueOnce({ status: 200, headers: {} });

    const vysledok = ensureSessionRefreshed();
    await jest.advanceTimersByTimeAsync(250);
    expect(mockGet).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1_400);
    expect(mockGet).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(100);

    await expect(vysledok).resolves.toBe('refreshed');
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(HINT_KEY)).toBe('1');
  });

  it('druhé overenie s inou chybou než 401 stratu nepotvrdí', async () => {
    mockGet.mockRejectedValueOnce(httpError(401)).mockRejectedValueOnce(httpError(502));

    const vysledok = ensureSessionRefreshed();
    await jest.advanceTimersByTimeAsync(2_000);

    await expect(vysledok).resolves.toBe('transient_failure');
    expect(localStorage.getItem(HINT_KEY)).toBe('1');
  });

  it('dve 401 po sebe prihlásenie ukončia a appka to ohlási', async () => {
    mockGet.mockRejectedValue(httpError(401));

    const vysledok = rejected({ response: { status: 401 }, config: { url: '/auth/me/', method: 'get', headers: {} } });
    const ocakavanie = expect(vysledok).rejects.toMatchObject({ __svaplyAuthFailure: 'invalid_session' });
    await jest.advanceTimersByTimeAsync(2_000);
    await ocakavanie;

    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(HINT_KEY)).toBeNull();
    expect(sessionInvalidEvents()).toBe(1);
  });

  it('pri dočasnej chybe sa neplatná relácia neohlási ani cez obsluhu odpovedí', async () => {
    mockGet.mockRejectedValue(httpError(503));

    const vysledok = rejected({ response: { status: 401 }, config: { url: '/auth/me/', method: 'get', headers: {} } });
    const ocakavanie = expect(vysledok).rejects.toMatchObject({ __svaplyAuthFailure: 'transient_refresh_failure' });
    await jest.advanceTimersByTimeAsync(2_000);
    await ocakavanie;

    expect(sessionInvalidEvents()).toBe(0);
  });
});
