/**
 * Registrácia odberu push tohto zariadenia viazaná na účet (nález 459): posiela id účtu, po zmene účtu ani počas
 * odhlásenia nič neposiela a pri nezhode relácie ju skúsi zopakovať práve raz.
 */

import { api, ensureSessionRefreshed } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';

import {
  finishDevicePushLogout,
  registerThisDevice,
  releaseDevicePushOnLogout,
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
  unsubscribe: jest.fn().mockResolvedValue(true),
  toJSON: () => ({ endpoint: ENDPOINT, keys: { p256dh: 'p', auth: 'a' } }),
};
const BODY = { subscription: { endpoint: ENDPOINT, keys: { p256dh: 'p', auth: 'a' } }, expected_user_id: 7 };
const MISMATCH = { response: { status: 403, data: { error_code: 'push_session_mismatch' } } };

/** Napodobní push API prehliadača; `getSubscription` určuje test. */
function setupBrowser(getSubscription: jest.Mock = jest.fn().mockResolvedValue(SUBSCRIPTION)) {
  const registration = { pushManager: { getSubscription, subscribe: jest.fn() } };
  const serviceWorker = {
    register: jest.fn().mockResolvedValue(registration),
    getRegistration: jest.fn().mockResolvedValue(undefined),
  };
  for (const target of [window, globalThis]) {
    Object.defineProperty(target, 'Notification', { configurable: true, value: { permission: 'granted' } });
    Object.defineProperty(target, 'PushManager', { configurable: true, value: function PushManager() {} });
  }
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });
  return { registration, serviceWorker };
}

/** Sľub, ktorý test dokončí sám. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(api.post).mockResolvedValue({ data: {} });
  jest.mocked(ensureSessionRefreshed).mockResolvedValue('refreshed');
  setCurrentAccountId(7);
});

afterEach(() => {
  setCurrentAccountId(null);
  for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
    Reflect.deleteProperty(target, 'Notification');
    Reflect.deleteProperty(target, 'PushManager');
  }
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('registerThisDevice', () => {
  it('zaregistruje odber pre id účtu, pre ktorý ho volajúci žiada', async () => {
    setupBrowser();

    await expect(registerThisDevice(7)).resolves.toBe(true);

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/auth/push/subscriptions/', BODY);
  });

  it('pre iný než prihlásený účet nevytvorí odber ani nič nepošle', async () => {
    const { serviceWorker } = setupBrowser();

    await expect(registerThisDevice(8)).resolves.toBe(false);

    expect(serviceWorker.register).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('po zmene účtu počas čakania na prehliadač už nič nepošle', async () => {
    const pending = deferred<typeof SUBSCRIPTION>();
    setupBrowser(jest.fn().mockReturnValue(pending.promise));

    const run = registerThisDevice(7);
    setCurrentAccountId(8);
    pending.resolve(SUBSCRIPTION);

    await expect(run).resolves.toBe(false);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('odhlásenie začaté počas čakania na prehliadač zastaví odoslanie; po ňom sa registrovať dá', async () => {
    const pending = deferred<typeof SUBSCRIPTION>();
    setupBrowser(jest.fn().mockReturnValueOnce(pending.promise).mockResolvedValue(SUBSCRIPTION));

    const run = registerThisDevice(7);
    await releaseDevicePushOnLogout();
    pending.resolve(SUBSCRIPTION);
    await expect(run).resolves.toBe(false);
    await expect(registerThisDevice(7)).resolves.toBe(false);
    expect(api.post).not.toHaveBeenCalled();

    await finishDevicePushLogout();
    await expect(registerThisDevice(7)).resolves.toBe(true);
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('súbežné volania pre ten istý účet zdieľajú jeden beh', async () => {
    const { registration } = setupBrowser();

    const first = registerThisDevice(7);
    const second = registerThisDevice(7);

    expect(second).toBe(first);
    await Promise.all([first, second]);
    expect(registration.pushManager.getSubscription).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('pri nezhode relácie ju raz obnoví a registráciu zopakuje', async () => {
    setupBrowser();
    jest.mocked(api.post).mockRejectedValueOnce(MISMATCH);

    await expect(registerThisDevice(7)).resolves.toBe(true);

    expect(ensureSessionRefreshed).toHaveBeenCalledTimes(1);
    expect(jest.mocked(api.post).mock.calls).toEqual([
      ['/auth/push/subscriptions/', BODY],
      ['/auth/push/subscriptions/', BODY],
    ]);
  });

  it('ak sa po obnove relácie prihlásil iný účet, opakovanie nepošle', async () => {
    setupBrowser();
    jest.mocked(api.post).mockRejectedValueOnce(MISMATCH);
    jest.mocked(ensureSessionRefreshed).mockImplementation(async () => {
      setCurrentAccountId(8);
      return 'refreshed';
    });

    await expect(registerThisDevice(7)).resolves.toBe(false);

    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['druhá nezhoda sa už neopakuje', MISMATCH, 'refreshed', 2, 1],
    ['bez obnovenej relácie sa neopakuje', MISMATCH, 'invalid_session', 1, 1],
    ['iná chyba 403 (napríklad CSRF) sa neopakuje ani neobnovuje reláciu', { response: { status: 403, data: {} } }, 'refreshed', 1, 0],
    ['chyba siete sa neopakuje', new Error('network'), 'refreshed', 1, 0],
  ] as const)('%s', async (_name, error, refresh, posts, refreshes) => {
    setupBrowser();
    jest.mocked(api.post).mockRejectedValue(error);
    jest.mocked(ensureSessionRefreshed).mockResolvedValue(refresh);

    await expect(registerThisDevice(7)).rejects.toBe(error);

    expect(api.post).toHaveBeenCalledTimes(posts);
    expect(ensureSessionRefreshed).toHaveBeenCalledTimes(refreshes);
  });
});
