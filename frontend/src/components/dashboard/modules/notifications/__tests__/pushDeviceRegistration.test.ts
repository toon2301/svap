/**
 * Registrácia odberu push tohto zariadenia viazaná na účet (nález 459): posiela id účtu, po zmene účtu ani počas
 * odhlásenia nič neposiela a pri nezhode relácie ju skúsi zopakovať práve raz.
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

describe('oneskorené zrušenie odberu po odhlásení (nález 459)', () => {
  type FakeSubscription = { endpoint: string; unsubscribe: jest.Mock; toJSON: () => object };

  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    jest.mocked(api.get).mockResolvedValue({ data: { public_key: 'AAAA' } } as never);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  /** Prehliadač, ktorý odber naozaj drží (zrušenie ho odstráni, `subscribe` vytvorí nový); na začiatku odber účtu 7. */
  function setupDevice() {
    const browser = setupBrowser();
    let current: FakeSubscription | null = null;
    const create = (endpoint: string): FakeSubscription => {
      const subscription: FakeSubscription = {
        endpoint,
        unsubscribe: jest.fn(async () => {
          if (current === subscription) current = null;
          return true;
        }),
        toJSON: () => ({ endpoint, keys: { p256dh: 'p', auth: 'a' } }),
      };
      return subscription;
    };
    const previous = create(ENDPOINT);
    current = previous;
    browser.registration.pushManager.getSubscription.mockImplementation(async () => current);
    browser.registration.pushManager.subscribe.mockImplementation(async () => (current = create(`${ENDPOINT}-novy`)));
    browser.serviceWorker.getRegistration.mockResolvedValue(browser.registration);
    return { ...browser, previous, current: () => current };
  }

  /** Odhlásenie, ktoré na zrušenie odberu čaká len po limit, a jeho dokončenie po odpovedi servera. */
  async function logoutPastLimit() {
    const release = releaseDevicePushOnLogout();
    await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS);
    await release;
    await finishDevicePushLogout();
  }

  /** Ďalší účet si na tom istom zariadení aktivuje upozornenia. */
  async function activateNextAccount() {
    setCurrentAccountId(8);
    await expect(registerThisDevice(8)).resolves.toBe(true);
  }

  it.each(['service workera', 'odberu'] as const)(
    'pri pomalom čítaní %s nový účet dostane vlastný odber a oneskorené zrušenie ho nechá',
    async (slow) => {
      const device = setupDevice();
      const pending = deferred<unknown>();
      const read =
        slow === 'service workera' ? device.serviceWorker.getRegistration : device.registration.pushManager.getSubscription;
      read.mockReturnValueOnce(pending.promise);

      await logoutPastLimit();
      await activateNextAccount();
      const mine = device.current();
      pending.resolve(slow === 'service workera' ? device.registration : mine);
      await jest.advanceTimersByTimeAsync(0);

      expect(mine).not.toBe(device.previous);
      expect(mine?.unsubscribe).not.toHaveBeenCalled();
      expect(device.current()).toBe(mine);
    },
  );

  it('druhé zrušenie po odpovedi servera, ktoré presiahlo limit, odber ďalšieho účtu nezruší', async () => {
    const device = setupDevice();
    await releaseDevicePushOnLogout();
    expect(device.previous.unsubscribe).toHaveBeenCalledTimes(1);

    const pending = deferred<unknown>();
    device.serviceWorker.getRegistration.mockReturnValueOnce(pending.promise);
    const finish = finishDevicePushLogout();
    await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS);
    await finish;
    await activateNextAccount();
    const mine = device.current();
    pending.resolve(device.registration);
    await jest.advanceTimersByTimeAsync(0);

    expect(mine?.unsubscribe).not.toHaveBeenCalled();
    expect(device.current()).toBe(mine);
  });

  it('odber účtu aktivovaného v inej karte sa oneskoreným zrušením nezruší', async () => {
    const device = setupDevice();
    const pending = deferred<unknown>();
    device.serviceWorker.getRegistration.mockReturnValueOnce(pending.promise);
    await logoutPastLimit();

    // Druhá karta má vlastné moduly, ale spoločný prehliadač aj úložisko; existujúci odber použije.
    let otherTab!: typeof import('../pushDeviceRegistration');
    let otherAccount!: typeof import('@/lib/currentAccount');
    await jest.isolateModulesAsync(async () => {
      otherTab = await import('../pushDeviceRegistration');
      otherAccount = await import('@/lib/currentAccount');
    });
    otherAccount.setCurrentAccountId(8);
    await expect(otherTab.registerThisDevice(8)).resolves.toBe(true);
    pending.resolve(device.registration);
    await jest.advanceTimersByTimeAsync(0);

    expect(device.previous.unsubscribe).not.toHaveBeenCalled();
    expect(device.current()).toBe(device.previous);
  });

  it('aj bez úložiska odber ďalšieho účtu v tej istej karte ostane', async () => {
    const storage = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage');
    });
    const device = setupDevice();
    const pending = deferred<unknown>();
    device.serviceWorker.getRegistration.mockReturnValueOnce(pending.promise);
    await logoutPastLimit();
    await activateNextAccount();
    const mine = device.current();
    pending.resolve(device.registration);
    await jest.advanceTimersByTimeAsync(0);

    expect(mine?.unsubscribe).not.toHaveBeenCalled();
    expect(device.current()).toBe(mine);
    storage.mockRestore();
  });

  it('bez ďalšej registrácie sa odber po limite aj tak zruší', async () => {
    const device = setupDevice();
    const pending = deferred<unknown>();
    device.serviceWorker.getRegistration.mockReturnValueOnce(pending.promise);
    await logoutPastLimit();
    pending.resolve(device.registration);
    await jest.advanceTimersByTimeAsync(0);

    expect(device.previous.unsubscribe).toHaveBeenCalledTimes(1);
    expect(device.current()).toBeNull();
  });

  it('odber, ktorý odhlásenie nestihlo zrušiť, nový účet neprevezme ani pri zlyhanej registrácii', async () => {
    const device = setupDevice();
    device.serviceWorker.getRegistration.mockReturnValueOnce(deferred<unknown>().promise);
    await logoutPastLimit();
    jest.mocked(api.post).mockRejectedValueOnce(new Error('network'));
    setCurrentAccountId(8);

    await expect(registerThisDevice(8)).rejects.toThrow('network');

    expect(device.previous.unsubscribe).toHaveBeenCalledTimes(1);
    expect(device.current()).not.toBe(device.previous);
  });

  it('kým zrušenie pred registráciou beží, nič sa neodošle a jeho neskoré dokončenie nový odber nezasiahne', async () => {
    const device = setupDevice();
    const atLogout = deferred<unknown>();
    const beforeRegistration = deferred<unknown>();
    device.serviceWorker.getRegistration
      .mockReturnValueOnce(atLogout.promise)
      .mockReturnValueOnce(beforeRegistration.promise);
    await logoutPastLimit();

    setCurrentAccountId(8);
    const rejected = expect(registerThisDevice(8)).rejects.toThrow('still being released');
    await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS);
    await rejected;
    expect(api.post).not.toHaveBeenCalled();
    atLogout.resolve(device.registration);
    beforeRegistration.resolve(device.registration);
    await jest.advanceTimersByTimeAsync(0);
    await activateNextAccount();
    const mine = device.current();

    expect(mine).not.toBe(device.previous);
    expect(mine?.unsubscribe).not.toHaveBeenCalled();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('odber zaregistrovaný v inej karte počas čakania na odpoveď odhlásenia sa zruší (odpoveď maže cookies)', async () => {
    const device = setupDevice();
    await releaseDevicePushOnLogout();

    let otherTab!: typeof import('../pushDeviceRegistration');
    let otherAccount!: typeof import('@/lib/currentAccount');
    await jest.isolateModulesAsync(async () => {
      otherTab = await import('../pushDeviceRegistration');
      otherAccount = await import('@/lib/currentAccount');
      const otherApi = await import('@/lib/api');
      jest.mocked(otherApi.api.get).mockResolvedValue({ data: { public_key: 'AAAA' } } as never);
    });
    otherAccount.setCurrentAccountId(8);
    await expect(otherTab.registerThisDevice(8)).resolves.toBe(true);
    const theirs = device.current();
    await finishDevicePushLogout();

    expect(theirs).not.toBeNull();
    expect(theirs?.unsubscribe).toHaveBeenCalledTimes(1);
    expect(device.current()).toBeNull();
  });

  it('zaseknuté rušenie: registrácia po limite ohlási chybu bez odoslania a po jeho dokončení sa podarí', async () => {
    const device = setupDevice();
    const pending = deferred<void>();
    const unsubscribe = device.previous.unsubscribe.getMockImplementation() as () => Promise<boolean>;
    device.previous.unsubscribe.mockImplementationOnce(() => pending.promise.then(unsubscribe));
    await logoutPastLimit();

    setCurrentAccountId(8);
    const rejected = expect(registerThisDevice(8)).rejects.toThrow('still being released');
    await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS);
    await rejected;
    expect(api.post).not.toHaveBeenCalled();
    expect(device.registration.pushManager.subscribe).not.toHaveBeenCalled();

    pending.resolve();
    await jest.advanceTimersByTimeAsync(0);
    await activateNextAccount();

    expect(device.current()).not.toBeNull();
    expect(device.current()).not.toBe(device.previous);
  });

  it('nový účet počká, kým sa predošlý odber zruší', async () => {
    const device = setupDevice();
    const pending = deferred<boolean>();
    device.previous.unsubscribe.mockReturnValueOnce(pending.promise);
    await logoutPastLimit();

    setCurrentAccountId(8);
    const run = registerThisDevice(8);
    await jest.advanceTimersByTimeAsync(0);
    expect(device.registration.pushManager.getSubscription).toHaveBeenCalledTimes(1);
    pending.resolve(true);

    await expect(run).resolves.toBe(true);
    expect(device.registration.pushManager.getSubscription).toHaveBeenCalledTimes(2);
  });

  it('ak sa počas čakania na rušenie zmení účet, registrácia sa prehliadača už nedotkne', async () => {
    const device = setupDevice();
    const pending = deferred<boolean>();
    device.previous.unsubscribe.mockReturnValueOnce(pending.promise);
    await logoutPastLimit();

    setCurrentAccountId(8);
    const run = registerThisDevice(8);
    setCurrentAccountId(9);
    pending.resolve(true);

    await expect(run).resolves.toBe(false);
    expect(device.serviceWorker.register).not.toHaveBeenCalled();
  });
});
