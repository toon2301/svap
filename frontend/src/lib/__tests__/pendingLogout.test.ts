/** Zápis a dokončenie odhlásenia, ktoré server ešte nepotvrdil (nález 466). */

import { sendLogoutRequest } from '@/lib/logoutRequest';

import {
  forgetPendingLogout,
  PENDING_LOGOUT_KEY,
  pendingLogoutFromStorageEvent,
  readPendingLogout,
  rememberPendingLogout,
  setPendingLogoutEndpoint,
  settlePendingLogout,
  withPendingLogoutSettled,
} from '../pendingLogout';

jest.mock('@/lib/logoutRequest', () => ({ sendLogoutRequest: jest.fn() }));

const send = jest.mocked(sendLogoutRequest);
const NOW = Date.parse('2026-12-24T10:00:00Z');
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const ENDPOINT = 'https://push.example.test/zariadenie';

/** Sľub, ktorý test dokončí sám. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

/** Nechá dobehnúť rozbehnuté mikroúlohy. */
async function flush(): Promise<void> {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  window.localStorage.clear();
  send.mockResolvedValue('done');
});

afterEach(() => jest.restoreAllMocks());

describe('záznam o nedokončenom odhlásení', () => {
  it('zapíše účet a čas kliknutia', () => {
    rememberPendingLogout(7);

    expect(readPendingLogout()).toEqual({ userId: 7, endpoint: null, at: NOW });
  });

  it('adresu doplní a záznam zmaže len pre ten istý zámer', () => {
    const first = rememberPendingLogout(7);
    setPendingLogoutEndpoint(first, ENDPOINT);
    expect(readPendingLogout()).toMatchObject({ endpoint: ENDPOINT });

    jest.mocked(Date.now).mockReturnValue(NOW + 1000);
    const second = rememberPendingLogout(7);
    setPendingLogoutEndpoint(first, 'https://push.example.test/stara');
    forgetPendingLogout(first);
    expect(readPendingLogout()).toEqual(second);

    forgetPendingLogout(second);
    expect(readPendingLogout()).toBeNull();
  });

  it.each([
    ['poškodený text', '{'],
    ['iný tvar', JSON.stringify({ userId: '7', endpoint: null, at: NOW })],
    ['vypršaný po siedmich dňoch', JSON.stringify({ userId: 7, endpoint: null, at: NOW - WEEK_MS - 1 })],
  ])('neplatný záznam (%s) zahodí', (_popis, raw) => {
    window.localStorage.setItem(PENDING_LOGOUT_KEY, raw);

    expect(readPendingLogout()).toBeNull();
    expect(window.localStorage.getItem(PENDING_LOGOUT_KEY)).toBeNull();
  });

  it('nedostupné úložisko nič nezhodí', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => rememberPendingLogout(7)).not.toThrow();
  });

  it('z udalosti storage berie len zápis vlastného kľúča', () => {
    const newValue = JSON.stringify({ userId: 7, endpoint: null, at: NOW });
    const read = (init: StorageEventInit) => pendingLogoutFromStorageEvent(new StorageEvent('storage', init));

    expect(read({ key: PENDING_LOGOUT_KEY, newValue })).toEqual({ userId: 7, endpoint: null, at: NOW });
    expect(read({ key: 'iny', newValue })).toBeNull();
    expect(read({ key: PENDING_LOGOUT_KEY, newValue: null })).toBeNull();
  });
});

describe('dokončenie odhlásenia', () => {
  it('bez záznamu nič neposiela', async () => {
    await expect(settlePendingLogout()).resolves.toBe('none');
    expect(send).not.toHaveBeenCalled();
  });

  it('pošle účet, adresu a čas rozhodnutia a po prijatí záznam zmaže', async () => {
    const record = rememberPendingLogout(7);
    setPendingLogoutEndpoint(record, ENDPOINT);
    jest.mocked(Date.now).mockReturnValue(NOW + 90_000);

    await expect(settlePendingLogout()).resolves.toBe('done');

    expect(send).toHaveBeenCalledWith({ userId: 7, pushEndpoint: ENDPOINT, intentAt: NOW });
    expect(readPendingLogout()).toBeNull();
  });

  it('pri hodinách posunutých dozadu dá požiadavke čas rozhodnutia a vek obmedzí ona', async () => {
    rememberPendingLogout(7);
    jest.mocked(Date.now).mockReturnValue(NOW - 5000);

    await settlePendingLogout();

    expect(send).toHaveBeenCalledWith(expect.objectContaining({ intentAt: NOW }));
  });

  it('po neúspechu záznam ponechá', async () => {
    rememberPendingLogout(7);
    send.mockResolvedValue('failed');

    await expect(settlePendingLogout()).resolves.toBe('failed');

    expect(readPendingLogout()).not.toBeNull();
  });

  it('keď server ponechá novšiu reláciu, záznam zmaže', async () => {
    rememberPendingLogout(7);
    send.mockResolvedValue('session_kept');

    await expect(settlePendingLogout()).resolves.toBe('session_kept');

    expect(readPendingLogout()).toBeNull();
  });

  it('súbežné volania pošlú jednu požiadavku', async () => {
    rememberPendingLogout(7);
    const attempt = deferred<'done'>();
    send.mockReturnValue(attempt.promise);

    const first = settlePendingLogout();
    const second = settlePendingLogout();
    attempt.resolve('done');

    await expect(Promise.all([first, second])).resolves.toEqual(['done', 'done']);
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe('prihlásenie po nedokončenom odhlásení', () => {
  it('počká na pokus o odhlásenie a po úspešnom prihlásení záznam zahodí', async () => {
    rememberPendingLogout(7);
    const attempt = deferred<'failed'>();
    send.mockReturnValue(attempt.promise);
    const login = jest.fn().mockResolvedValue('prihlásený');

    const result = withPendingLogoutSettled(login);
    await flush();
    expect(login).not.toHaveBeenCalled();

    attempt.resolve('failed');
    await expect(result).resolves.toBe('prihlásený');
    expect(readPendingLogout()).toBeNull();
  });

  it('po neúspešnom prihlásení záznam ostane', async () => {
    rememberPendingLogout(7);
    send.mockResolvedValue('failed');

    await expect(withPendingLogoutSettled(() => Promise.reject(new Error('zlé heslo')))).rejects.toThrow('zlé heslo');

    expect(readPendingLogout()).not.toBeNull();
  });

  it('počas prihlásenia sa odhlásenie neposiela a neskorší zámer ostane', async () => {
    const login = deferred<string>();
    const result = withPendingLogoutSettled(() => login.promise);
    await flush();

    rememberPendingLogout(7);
    await expect(settlePendingLogout()).resolves.toBe('none');
    expect(send).not.toHaveBeenCalled();

    login.resolve('prihlásený');
    await result;
    expect(readPendingLogout()).not.toBeNull();
    await expect(settlePendingLogout()).resolves.toBe('done');
  });
});

describe('zámery z viacerých kariet', () => {
  it('zápis z inej karty medzi čítaním a zmazaním sa nestratí', () => {
    const first = rememberPendingLogout(7);
    const read = Storage.prototype.getItem;
    // Iná karta zapíše svoj zámer práve vtedy, keď táto číta ten svoj.
    jest.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(function (this: Storage, key: string) {
      const value = read.call(this, key);
      jest.mocked(Date.now).mockReturnValue(NOW + 1);
      rememberPendingLogout(8);
      return value;
    });

    forgetPendingLogout(first);

    expect(readPendingLogout()).toEqual({ userId: 8, endpoint: null, at: NOW + 1 });
  });

  it('adresu dostane len vlastný zámer a ostatné ostanú', () => {
    const first = rememberPendingLogout(7);
    jest.mocked(Date.now).mockReturnValue(NOW + 1);
    const second = rememberPendingLogout(8);

    setPendingLogoutEndpoint(first, ENDPOINT);
    expect(readPendingLogout()).toEqual(second);

    forgetPendingLogout(second);
    expect(readPendingLogout()).toEqual({ ...first, endpoint: ENDPOINT });
  });

  it('dokončuje od najnovšieho a ďalší pokus vezme starší', async () => {
    rememberPendingLogout(7);
    jest.mocked(Date.now).mockReturnValue(NOW + 1);
    rememberPendingLogout(8);

    await settlePendingLogout();
    await settlePendingLogout();

    expect(send.mock.calls.map(([request]) => request.userId)).toEqual([8, 7]);
    expect(readPendingLogout()).toBeNull();
  });

  it('prihlásenie zmaže všetky zámery spred neho a ponechá ten, ktorý vznikol počas neho', async () => {
    rememberPendingLogout(7);
    jest.mocked(Date.now).mockReturnValue(NOW + 1);
    rememberPendingLogout(8);
    send.mockResolvedValue('failed');
    const login = deferred<string>();
    const result = withPendingLogoutSettled(() => login.promise);
    await flush();
    jest.mocked(Date.now).mockReturnValue(NOW + 2);
    const during = rememberPendingLogout(9);

    login.resolve('prihlásený');
    await result;

    expect(readPendingLogout()).toEqual(during);
    forgetPendingLogout(during);
    expect(readPendingLogout()).toBeNull();
  });

  it('udalosť storage rozpozná aj kľúč s časom a účtom', () => {
    const newValue = JSON.stringify({ userId: 7, endpoint: null, at: NOW });
    const event = new StorageEvent('storage', { key: `${PENDING_LOGOUT_KEY}:${NOW}:7`, newValue });

    expect(pendingLogoutFromStorageEvent(event)).toEqual({ userId: 7, endpoint: null, at: NOW });
  });
});
