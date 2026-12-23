/**
 * Súhlas zariadenia s upozorneniami (nález 459): na spoločnom zariadení sa odber registruje sám len účtu, ktorý si ho
 * aktivoval; zapnutie súhlas zapíše, vypnutie ho zruší a neúspešné zapnutie ho nevytvorí.
 */

import { act, renderHook, waitFor } from '@testing-library/react';

import { api } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';

import { grantPushDeviceConsent, hasPushDeviceConsent, revokePushDeviceConsent } from '../pushDeviceRegistration';
import { usePushMessagesPreference } from '../usePushMessagesPreference';

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
  endpoints: {
    push: {
      vapidPublicKey: '/auth/push/vapid-public-key/',
      subscriptions: '/auth/push/subscriptions/',
      subscriptionCurrent: '/auth/push/subscriptions/current/',
      preferences: '/auth/push/preferences/',
    },
  },
}));

const ENDPOINT = 'https://push.example.test/zdielane';

/** Spoločné zariadenie: povolenie je udelené a odber v prehliadači existuje. */
function setupBrowser() {
  const subscription = {
    endpoint: ENDPOINT,
    unsubscribe: jest.fn().mockResolvedValue(true),
    toJSON: () => ({ endpoint: ENDPOINT, keys: { p256dh: 'p', auth: 'a' } }),
  };
  const registration = {
    pushManager: {
      getSubscription: jest.fn().mockResolvedValue(subscription),
      subscribe: jest.fn().mockResolvedValue(subscription),
    },
  };
  for (const target of [window, globalThis]) {
    Object.defineProperty(target, 'Notification', { configurable: true, value: { permission: 'granted' } });
    Object.defineProperty(target, 'PushManager', { configurable: true, value: function PushManager() {} });
  }
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register: jest.fn().mockResolvedValue(registration) },
  });
  return { registration, subscription };
}

/** Uložená voľba Správ na serveri; ďalšie zmeny server potvrdí. */
function setPreference(push: boolean) {
  jest.mocked(api.get).mockResolvedValue({ data: { push_notifications: push } } as never);
}

/** Vykreslí hook a počká na načítanie voľby a stavu prehliadača. */
async function renderPreference() {
  const view = renderHook(() => usePushMessagesPreference());
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  setCurrentAccountId(1);
  jest.mocked(api.post).mockResolvedValue({ data: {} });
  jest.mocked(api.patch).mockImplementation(async (_url: string, body: unknown) => ({
    data: body,
  }) as never);
});

afterEach(() => {
  setCurrentAccountId(null);
  for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
    Reflect.deleteProperty(target, 'Notification');
    Reflect.deleteProperty(target, 'PushManager');
  }
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('usePushMessagesPreference: súhlas zariadenia (nález 459)', () => {
  it('účtu, ktorý si zariadenie neaktivoval, sa odber sám nezaregistruje, hoci ho iný účet aktivoval', async () => {
    grantPushDeviceConsent(2);
    setupBrowser();
    setPreference(true);

    const { result } = await renderPreference();

    expect(result.current.value).toBe(true);
    expect(result.current.deviceActivated).toBe(false);
    expect(api.post).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  it('po odhlásení predošlého účtu (prehliadač bez odberu) Nastavenia neaktivovanému účtu odber nevytvoria', async () => {
    grantPushDeviceConsent(2);
    const { registration } = setupBrowser();
    registration.pushManager.getSubscription.mockResolvedValue(null);
    setPreference(true);

    const { result } = await renderPreference();
    await act(async () => {
      await Promise.resolve();
    });

    expect(registration.pushManager.subscribe).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  it('zapnutie zapíše súhlas tohto účtu', async () => {
    setupBrowser();
    setPreference(false);
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });

    expect(api.post).toHaveBeenCalledWith('/auth/push/subscriptions/', expect.objectContaining({ expected_user_id: 1 }));
    expect(hasPushDeviceConsent(1)).toBe(true);
    expect(result.current.deviceActivated).toBe(true);
  });

  it('neuložená voľba súhlas nevytvorí', async () => {
    setupBrowser();
    setPreference(false);
    jest.mocked(api.patch).mockRejectedValue({ isAxiosError: true, message: 'Network Error' });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });

    expect(hasPushDeviceConsent(1)).toBe(false);
    consoleError.mockRestore();
  });

  it('vypnutie v inej karte počas ukladania zapnutia súhlas neobnoví', async () => {
    setupBrowser();
    setPreference(false);
    let finishSave: () => void = () => undefined;
    jest.mocked(api.patch).mockImplementation(
      ((_url: string, body: unknown) =>
        new Promise((resolve) => {
          finishSave = () => resolve({ data: body });
        })) as never,
    );
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });
    await waitFor(() => expect(api.patch).toHaveBeenCalledTimes(1));
    // Druhá karta medzitým voľbu vypla a súhlas tohto zariadenia zrušila.
    revokePushDeviceConsent(1);
    await act(async () => {
      finishSave();
    });

    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(result.current.deviceActivated).toBe(false);
  });

  it('vypnutie v inej karte počas registrácie zapnutia voľbu neuloží a odber zruší', async () => {
    const { subscription } = setupBrowser();
    setPreference(false);
    let finishRegistration: () => void = () => undefined;
    jest.mocked(api.post).mockImplementationOnce(
      (() =>
        new Promise((resolve) => {
          finishRegistration = () => resolve({ data: {} });
        })) as never,
    );
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    revokePushDeviceConsent(1);
    await act(async () => {
      finishRegistration();
    });

    expect(api.patch).not.toHaveBeenCalled();
    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenLastCalledWith('/auth/push/subscriptions/current/', { endpoint: ENDPOINT });
    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('potvrdenie v staršej karte po vypnutí inde zapne voľbu aj na serveri (nález 470)', async () => {
    setupBrowser();
    let serverPush = true;
    setPreference(true);
    jest.mocked(api.patch).mockImplementation((async (_url: string, body: { push_notifications: boolean }) => {
      serverPush = body.push_notifications;
      return { data: body };
    }) as never);
    const { result } = await renderPreference();
    // Iná karta medzitým Správy vypla; táto karta o tom nevie.
    serverPush = false;
    revokePushDeviceConsent(1);

    await act(async () => {
      result.current.onChange(true);
    });

    expect(api.patch).toHaveBeenCalledTimes(1);
    expect(serverPush).toBe(true);
    expect(hasPushDeviceConsent(1)).toBe(true);
    expect(result.current.deviceActivated).toBe(true);
  });

  it('ak zápis voľby zlyhá, potvrdenie v karte so zapnutou voľbou neohlási úspech (nález 470)', async () => {
    setupBrowser();
    setPreference(true);
    jest.mocked(api.patch).mockRejectedValue({ isAxiosError: true, message: 'Network Error' });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });

    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(result.current.deviceActivated).toBe(false);
    expect(result.current.error).toBe('Nastavenia upozornení sa nepodarilo uložiť.');
    consoleError.mockRestore();
  });

  it('vypnutie v inej karte počas potvrdzovania súhlas nezapíše a odber zruší (nález 470)', async () => {
    const { subscription } = setupBrowser();
    setPreference(true);
    let finishSave: () => void = () => undefined;
    jest.mocked(api.patch).mockImplementation(
      ((_url: string, body: unknown) =>
        new Promise((resolve) => {
          finishSave = () => resolve({ data: body });
        })) as never,
    );
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });
    await waitFor(() => expect(api.patch).toHaveBeenCalledTimes(1));
    revokePushDeviceConsent(1);
    await act(async () => {
      finishSave();
    });

    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(result.current.deviceActivated).toBe(false);
  });

  it('vypínanie začaté v inej karte, ktorá ešte čaká na odpoveď, zapnutie neprebije (nález 470)', async () => {
    const { subscription } = setupBrowser();
    setPreference(true);
    let finishRegistration: () => void = () => undefined;
    jest.mocked(api.post).mockImplementationOnce(
      (() =>
        new Promise((resolve) => {
          finishRegistration = () => resolve({ data: {} });
        })) as never,
    );
    // Druhá karta: zápis `false` sa nedokončí, takže súhlas ešte zrušený nie je.
    jest.mocked(api.patch).mockImplementationOnce((() => new Promise(() => undefined)) as never);
    const enabling = await renderPreference();
    const disabling = await renderPreference();

    await act(async () => {
      enabling.result.current.onChange(true);
    });
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    await act(async () => {
      disabling.result.current.onChange(false);
    });
    await act(async () => {
      finishRegistration();
    });

    expect(api.patch).toHaveBeenCalledTimes(1);
    expect(api.patch).toHaveBeenCalledWith('/auth/push/preferences/', { push_notifications: false });
    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(enabling.result.current.deviceActivated).toBe(false);
  });

  it('po skoršom vypnutí opätovné zapnutie súhlas znova zapíše', async () => {
    revokePushDeviceConsent(1);
    setupBrowser();
    setPreference(false);
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(true);
    });

    expect(api.patch).toHaveBeenCalledTimes(1);
    expect(hasPushDeviceConsent(1)).toBe(true);
  });

  it('vypnutie zruší súhlas, aj keď odhlásenie odberu zlyhá', async () => {
    grantPushDeviceConsent(1);
    setupBrowser();
    setPreference(true);
    jest.mocked(api.post).mockImplementation(async (url: string) => {
      if (url === '/auth/push/subscriptions/current/') throw new Error('server');
      return { data: {} } as never;
    });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { result } = await renderPreference();

    await act(async () => {
      result.current.onChange(false);
    });

    expect(hasPushDeviceConsent(1)).toBe(false);
    consoleError.mockRestore();
  });

  it('aktivovanému zariadeniu bez odberu ho Nastavenia zaregistrujú samy', async () => {
    grantPushDeviceConsent(1);
    const { registration } = setupBrowser();
    registration.pushManager.getSubscription.mockResolvedValueOnce(null);
    setPreference(true);

    await renderPreference();

    expect(api.post).toHaveBeenCalledWith('/auth/push/subscriptions/', expect.objectContaining({ expected_user_id: 1 }));
  });

  it('súhlas zrušený v inej karte rozbehnutú automatickú registráciu zastaví', async () => {
    grantPushDeviceConsent(1);
    const { registration, subscription } = setupBrowser();
    let finishRead!: (value: unknown) => void;
    registration.pushManager.getSubscription
      .mockResolvedValueOnce(null)
      .mockReturnValueOnce(new Promise((resolve) => {
        finishRead = resolve;
      }));
    setPreference(true);

    await renderPreference();
    expect(registration.pushManager.getSubscription).toHaveBeenCalledTimes(2);
    revokePushDeviceConsent(1);
    await act(async () => {
      finishRead(subscription);
    });

    expect(api.post).not.toHaveBeenCalled();
  });
});

/** Zápis voľby, ktorý mení hodnotu „na serveri“; vracia čítačku aktuálnej hodnoty a nastavenie zmeny odinakiaľ. */
function setupServer(initial: boolean) {
  const server = { push: initial };
  jest.mocked(api.get).mockImplementation((async () => ({ data: { push_notifications: server.push } })) as never);
  jest.mocked(api.patch).mockImplementation((async (_url: string, body: { push_notifications: boolean }) => {
    server.push = body.push_notifications;
    return { data: body };
  }) as never);
  return server;
}

describe('usePushMessagesPreference: vypnutie a viac kariet (nález 472)', () => {
  it('„Vypnuté“ v staršej karte po zapnutí inde vypne voľbu aj na serveri a zruší odber', async () => {
    const { subscription } = setupBrowser();
    const server = setupServer(false);
    const { result } = await renderPreference();
    // Iná karta medzitým Správy zapla a zariadenie aktivovala; táto karta o tom nevie.
    server.push = true;
    grantPushDeviceConsent(1);

    await act(async () => {
      result.current.onChange(false);
    });

    expect(api.patch).toHaveBeenCalledWith('/auth/push/preferences/', { push_notifications: false });
    expect(server.push).toBe(false);
    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
  });

  it('ak zápis vypnutia zlyhá, staršia karta neohlási úspech a zariadenie ostane aktivované', async () => {
    const { subscription } = setupBrowser();
    const server = setupServer(false);
    const { result } = await renderPreference();
    server.push = true;
    grantPushDeviceConsent(1);
    jest.mocked(api.patch).mockRejectedValue({ isAxiosError: true, message: 'Network Error' });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await act(async () => {
      result.current.onChange(false);
    });

    expect(result.current.error).toBe('Nastavenia upozornení sa nepodarilo uložiť.');
    expect(hasPushDeviceConsent(1)).toBe(true);
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('vypnutie zo staršej karty počas potvrdzovania v inej karte potvrdenie zastaví a voľbu vypne', async () => {
    setupBrowser();
    const server = setupServer(false);
    const stale = await renderPreference();
    server.push = true;
    let finishRegistration: () => void = () => undefined;
    jest.mocked(api.post).mockImplementationOnce(
      (() =>
        new Promise((resolve) => {
          finishRegistration = () => resolve({ data: {} });
        })) as never,
    );
    const confirming = await renderPreference();

    await act(async () => {
      confirming.result.current.onChange(true);
    });
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    await act(async () => {
      stale.result.current.onChange(false);
    });
    await act(async () => {
      finishRegistration();
    });

    expect(api.patch).toHaveBeenCalledTimes(1);
    expect(server.push).toBe(false);
    expect(hasPushDeviceConsent(1)).toBe(false);
    expect(confirming.result.current.deviceActivated).toBe(false);
  });

  it('striedavé zapínanie a vypínanie v dvoch kartách skončí na serveri vždy podľa posledného kliknutia', async () => {
    setupBrowser();
    const server = setupServer(false);
    const first = await renderPreference();
    const second = await renderPreference();

    /** Klikne v karte a overí stav na serveri aj súhlas zariadenia. */
    const clickAndCheck = async (view: typeof first, enabled: boolean) => {
      await act(async () => {
        view.result.current.onChange(enabled);
      });
      expect(server.push).toBe(enabled);
      expect(hasPushDeviceConsent(1)).toBe(enabled);
    };

    await clickAndCheck(first, true);
    // Druhá karta ešte ukazuje „Vypnuté“.
    await clickAndCheck(second, false);
    // Prvá karta ešte ukazuje „Zapnuté“.
    await clickAndCheck(first, true);
    await clickAndCheck(second, false);
    await clickAndCheck(second, true);
    await clickAndCheck(first, false);
  });
});
