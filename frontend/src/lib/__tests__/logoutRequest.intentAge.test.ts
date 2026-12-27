/** Vek rozhodnutia o odloženom odhlásení sa počíta pri každom skutočnom odoslaní, aj po CSRF opakovaní (nález 466). */

import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';

import { api } from '@/lib/api';

import { sendLogoutRequest } from '../logoutRequest';

let mockClock = 0;

// Načítanie CSRF tokenu na pomalej sieti trvá, čas medzitým beží.
jest.mock('@/utils/csrf', () => ({
  fetchCsrfToken: jest.fn(async () => {
    mockClock += 5_000;
  }),
  getCsrfToken: jest.fn(() => 'token'),
  hasCsrfToken: jest.fn(() => false),
}));

const sent: InternalAxiosRequestConfig[] = [];

/** Prvý pokus odmietne pre CSRF, ako keď token v prehliadači neplatí, druhý prijme. */
const adapter: AxiosAdapter = async (config) => {
  sent.push({ ...config });
  const rejected = sent.length === 1;
  const response = {
    data: rejected ? { detail: 'CSRF Failed: CSRF token incorrect.' } : {},
    status: rejected ? 403 : 200,
    statusText: '',
    headers: {},
    config,
  };
  if (rejected) {
    throw new AxiosError('odmietnuté', 'ERR_BAD_REQUEST', config, null, response);
  }
  return response;
};

/** Telo požiadavky tak, ako odišlo. */
const bodyOf = (index: number) => JSON.parse(String(sent[index]?.data)) as Record<string, unknown>;

describe('vek rozhodnutia pri odloženom odhlásení', () => {
  const originalAdapter = api.defaults.adapter;

  beforeAll(() => {
    api.defaults.adapter = adapter;
  });

  afterAll(() => {
    api.defaults.adapter = originalAdapter;
  });

  beforeEach(() => {
    sent.length = 0;
    mockClock = 100_000;
    jest.spyOn(Date, 'now').mockImplementation(() => mockClock);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('zahrnie čakanie na CSRF token pred prvým odoslaním aj pred opakovaním', async () => {
    await expect(sendLogoutRequest({ userId: 7, pushEndpoint: null, intentAt: 99_000 })).resolves.toBe('done');

    expect(sent).toHaveLength(2);
    // 1 s od rozhodnutia a 5 s čakania na prvý token; pred opakovaním ďalších 5 s na nový.
    expect(bodyOf(0)).toEqual({ expected_user_id: 7, intent_age_ms: 6_000 });
    expect(bodyOf(1)).toEqual({ expected_user_id: 7, intent_age_ms: 11_000 });
    expect(sent[1].headers.getContentType()).toBe('application/json');
  });
});
