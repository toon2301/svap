/**
 * Obnova odberu po prihlásení a po štarte aplikácie (nález 459): bez podpory, povolenia alebo súhlasu účtu neposiela
 * nič, pri vypnutej voľbe neregistruje a po zlyhaní skúša len pri obnovení pripojenia, najviac trikrát.
 */

import { api } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';

import {
  grantPushDeviceConsent,
  MAX_DEVICE_SYNC_ATTEMPTS,
  startPushDeviceSync,
} from '../pushDeviceRegistration';

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: {
    push: {
      vapidPublicKey: '/auth/push/vapid-public-key/',
      subscriptions: '/auth/push/subscriptions/',
      subscriptionCurrent: '/auth/push/subscriptions/current/',
      preferences: '/auth/push/preferences/',
    },
  },
  ensureSessionRefreshed: jest.fn(),
}));

const ENDPOINT = 'https://push.example.test/zariadenie';
const SUBSCRIPTION = {
  endpoint: ENDPOINT,
  toJSON: () => ({ endpoint: ENDPOINT, keys: { p256dh: 'p', auth: 'a' } }),
};
let stop: () => void = () => {};

/** Napodobní push API s daným povolením; bez `supported` chýba `PushManager`. */
function setupBrowser(permission: NotificationPermission = 'granted', supported = true) {
  const registration = { pushManager: { getSubscription: jest.fn().mockResolvedValue(SUBSCRIPTION) } };
  for (const target of [window, globalThis]) {
    Object.defineProperty(target, 'Notification', { configurable: true, value: { permission } });
    Object.defineProperty(target, 'PushManager', {
      configurable: true,
      value: supported ? function PushManager() {} : undefined,
    });
  }
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register: jest.fn().mockResolvedValue(registration) },
  });
}

/** Dobehne rozbehnuté sľuby. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Obnovenie pripojenia a dobehnutie pokusu. */
async function goOnline() {
  window.dispatchEvent(new Event('online'));
  await settle();
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  setCurrentAccountId(3);
  jest.mocked(api.get).mockResolvedValue({ data: { push_notifications: true } } as never);
  jest.mocked(api.post).mockResolvedValue({ data: {} });
});

afterEach(() => {
  stop();
  setCurrentAccountId(null);
  for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
    Reflect.deleteProperty(target, 'Notification');
    Reflect.deleteProperty(target, 'PushManager');
  }
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('startPushDeviceSync', () => {
  it.each<[string, () => void]>([
    ['bez súhlasu účtu', () => { grantPushDeviceConsent(4); setupBrowser(); }],
    ['bez povolenia upozornení', () => { grantPushDeviceConsent(3); setupBrowser('default'); }],
    ['pri zablokovanom povolení', () => { grantPushDeviceConsent(3); setupBrowser('denied'); }],
    ['bez podpory push', () => { grantPushDeviceConsent(3); setupBrowser('granted', false); }],
  ])('%s neposiela nič, ani po obnovení pripojenia', async (_name, prepare) => {
    prepare();

    stop = startPushDeviceSync(3);
    await settle();
    await goOnline();

    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('pri vypnutej voľbe len prečíta voľbu a nič neregistruje', async () => {
    grantPushDeviceConsent(3);
    setupBrowser();
    jest.mocked(api.get).mockResolvedValue({ data: { push_notifications: false } } as never);

    stop = startPushDeviceSync(3);
    await settle();
    await goOnline();

    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('pri zapnutej voľbe zaregistruje zariadenie raz', async () => {
    grantPushDeviceConsent(3);
    setupBrowser();

    stop = startPushDeviceSync(3);
    await settle();
    await goOnline();

    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/auth/push/subscriptions/', expect.objectContaining({ expected_user_id: 3 }));
  });

  it('po zlyhaní skúsi pri obnovení pripojenia a po úspechu prestane', async () => {
    grantPushDeviceConsent(3);
    setupBrowser();
    jest.mocked(api.post).mockRejectedValueOnce(new Error('network'));

    stop = startPushDeviceSync(3);
    await settle();
    await goOnline();
    await goOnline();

    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it(`pokusov je spolu najviac ${MAX_DEVICE_SYNC_ATTEMPTS}`, async () => {
    grantPushDeviceConsent(3);
    setupBrowser();
    jest.mocked(api.get).mockRejectedValue(new Error('network'));

    stop = startPushDeviceSync(3);
    await settle();
    for (let i = 0; i < MAX_DEVICE_SYNC_ATTEMPTS + 2; i += 1) {
      await goOnline();
    }

    expect(api.get).toHaveBeenCalledTimes(MAX_DEVICE_SYNC_ATTEMPTS);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('zrušenie (napr. odhlásením) ukončí aj čakanie na pripojenie', async () => {
    grantPushDeviceConsent(3);
    setupBrowser();
    jest.mocked(api.get).mockRejectedValue(new Error('network'));

    stop = startPushDeviceSync(3);
    await settle();
    stop();
    await goOnline();

    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('po prihlásení iného účtu počas čítania voľby nič nepošle', async () => {
    grantPushDeviceConsent(3);
    setupBrowser();
    jest.mocked(api.get).mockImplementation(async () => {
      setCurrentAccountId(4);
      return { data: { push_notifications: true } } as never;
    });

    stop = startPushDeviceSync(3);
    await settle();

    expect(api.post).not.toHaveBeenCalled();
  });
});
