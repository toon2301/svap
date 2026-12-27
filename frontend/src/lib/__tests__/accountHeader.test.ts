/** Zápisy nesú účet karty a po odmietnutí serverom sa stránka načíta znova (nález 480). */

import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';

import { trackShownAccount } from '@/lib/accountSwitch';
import { api } from '@/lib/api';
import { reloadPage } from '@/lib/reloadPage';

import { ACCOUNT_HEADER, installAccountHeader } from '../accountHeader';

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));

const sent: InternalAxiosRequestConfig[] = [];
let answer: { status: number; data: unknown } = { status: 200, data: {} };

/** Odpovie namiesto siete a zapamätá si odoslanú požiadavku. */
const adapter: AxiosAdapter = async (config) => {
  sent.push(config);
  const response = { data: answer.data, status: answer.status, statusText: '', headers: {}, config };
  if (answer.status >= 400) {
    throw new AxiosError('odmietnuté', 'ERR_BAD_REQUEST', config, null, response);
  }
  return response;
};

/** Hlavička účtu poslednej odoslanej požiadavky. */
const lastAccount = () => sent[sent.length - 1]?.headers.get(ACCOUNT_HEADER) ?? null;

describe('hlavička s účtom karty', () => {
  beforeAll(() => {
    api.defaults.adapter = adapter;
    installAccountHeader();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
    sessionStorage.clear();
    sent.length = 0;
    answer = { status: 200, data: {} };
    trackShownAccount(null);
    trackShownAccount(7);
  });

  afterAll(() => {
    trackShownAccount(null);
  });

  it.each(['post', 'put', 'patch', 'delete'] as const)('zápis %s nesie účet karty', async (method) => {
    await api.request({ method, url: '/auth/profile/' });
    expect(lastAccount()).toBe('7');
  });

  it('čítanie ani požiadavka bez známeho účtu hlavičku nemajú', async () => {
    await api.get('/auth/me/');
    expect(lastAccount()).toBeNull();

    trackShownAccount(null);
    await api.post('/auth/contact/', {});
    expect(lastAccount()).toBeNull();
  });

  it('opakovaná požiadavka si nechá účet, pre ktorý vznikla', async () => {
    trackShownAccount(null);
    trackShownAccount(9);
    await api.post('/auth/profile/', {}, { headers: { [ACCOUNT_HEADER]: '7' } });
    expect(lastAccount()).toBe('7');
  });

  it('po odmietnutí kvôli inému účtu načíta stránku najviac raz za 10 sekúnd', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-24T10:00:00Z'));
    answer = { status: 409, data: { error_code: 'account_mismatch' } };

    await expect(api.post('/auth/profile/', {})).rejects.toBeInstanceOf(AxiosError);
    await expect(api.post('/auth/profile/', {})).rejects.toBeInstanceOf(AxiosError);
    expect(reloadPage).toHaveBeenCalledTimes(1);

    jest.setSystemTime(new Date('2026-12-24T10:00:11Z'));
    await expect(api.post('/auth/profile/', {})).rejects.toBeInstanceOf(AxiosError);
    expect(reloadPage).toHaveBeenCalledTimes(2);
  });

  it('iný konflikt stránku nenačíta', async () => {
    answer = { status: 409, data: { error_code: 'review_already_exists' } };
    await expect(api.post('/auth/reviews/', {})).rejects.toBeInstanceOf(AxiosError);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it('druhé zapojenie nepridá ďalšie spracovanie', () => {
    const handlers = () => (api.interceptors.request as unknown as { handlers: unknown[] }).handlers.length;
    const before = handlers();
    installAccountHeader();
    expect(handlers()).toBe(before);
  });
});
