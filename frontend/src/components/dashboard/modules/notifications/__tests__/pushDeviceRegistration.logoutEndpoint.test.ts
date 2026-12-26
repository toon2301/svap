/**
 * Adresa odberu push pre odhlásenie (nález 475): ak prehliadač na čítanie odberu neodpovie, odhlásenie pošle adresu,
 * ktorú účet na tomto zariadení naposledy zaregistroval, aby server jeho riadok zmazal.
 */

import { api, ensureSessionRefreshed } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';

import {
  finishDevicePushLogout,
  LOGOUT_PUSH_TIMEOUT_MS,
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
const NEWER_ENDPOINT = 'https://push.example.test/zariadenie-nove';

/** Odber prehliadača s danou adresou. */
function subscription(endpoint: string) {
  return {
    endpoint,
    unsubscribe: jest.fn().mockResolvedValue(true),
    toJSON: () => ({ endpoint, keys: { p256dh: 'p', auth: 'a' } }),
  };
}

/** Napodobní push API prehliadača; vracia mock čítania odberu. */
function setupBrowser() {
  const getSubscription = jest.fn().mockResolvedValue(subscription(ENDPOINT));
  const registration = { pushManager: { getSubscription, subscribe: jest.fn() } };
  const serviceWorker = {
    register: jest.fn().mockResolvedValue(registration),
    getRegistration: jest.fn().mockResolvedValue(registration),
  };
  for (const target of [window, globalThis]) {
    Object.defineProperty(target, 'Notification', { configurable: true, value: { permission: 'granted' } });
    Object.defineProperty(target, 'PushManager', { configurable: true, value: function PushManager() {} });
  }
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });
  return getSubscription;
}

/** Odhlásenie, pri ktorom prehliadač na čítanie odberu do limitu neodpovie. */
async function releaseWithStuckBrowser(getSubscription: jest.Mock): Promise<string | null> {
  getSubscription.mockReturnValue(new Promise(() => undefined));
  const release = releaseDevicePushOnLogout();
  await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS);
  return release;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  window.localStorage.clear();
  jest.mocked(api.post).mockResolvedValue({ data: {} });
  jest.mocked(ensureSessionRefreshed).mockResolvedValue('refreshed');
  setCurrentAccountId(7);
});

afterEach(async () => {
  await finishDevicePushLogout();
  jest.useRealTimers();
  setCurrentAccountId(null);
  for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
    Reflect.deleteProperty(target, 'Notification');
    Reflect.deleteProperty(target, 'PushManager');
  }
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('adresa odberu pri odhlásení, keď prehliadač neodpovie', () => {
  it('zapamätanú adresu odovzdá hneď, ešte pred čakaním na prehliadač', async () => {
    const getSubscription = setupBrowser();
    await registerThisDevice(7);
    getSubscription.mockReturnValue(new Promise(() => undefined));
    const onRemembered = jest.fn();

    const release = releaseDevicePushOnLogout(onRemembered);
    expect(onRemembered).toHaveBeenCalledWith(ENDPOINT);

    await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS);
    await expect(release).resolves.toBe(ENDPOINT);
  });

  it('pošle adresu, ktorú účet zaregistroval', async () => {
    const getSubscription = setupBrowser();
    await registerThisDevice(7);

    await expect(releaseWithStuckBrowser(getSubscription)).resolves.toBe(ENDPOINT);
  });

  it('adresu iného účtu nepošle', async () => {
    const getSubscription = setupBrowser();
    await registerThisDevice(7);
    setCurrentAccountId(8);

    await expect(releaseWithStuckBrowser(getSubscription)).resolves.toBeNull();
  });

  it('po neúspešnej registrácii si nič nezapamätá', async () => {
    const getSubscription = setupBrowser();
    jest.mocked(api.post).mockRejectedValue({ response: { status: 500 } });
    await expect(registerThisDevice(7)).rejects.toBeDefined();

    await expect(releaseWithStuckBrowser(getSubscription)).resolves.toBeNull();
  });

  it('adresu prečítanú prehliadačom uprednostní pred zapamätanou', async () => {
    const getSubscription = setupBrowser();
    await registerThisDevice(7);
    getSubscription.mockResolvedValue(subscription(NEWER_ENDPOINT));

    await expect(releaseDevicePushOnLogout()).resolves.toBe(NEWER_ENDPOINT);
  });
});
