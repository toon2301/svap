/**
 * Odhlásenie, o ktorom server ešte nevie (nález 466): pôvodná relácia sa po obnovení pripojenia neobnoví, odhlásenie
 * sa dokončí dodatočne a novšiu reláciu nechá tak; karta toho istého účtu sa odhlási aj bez spojenia.
 */

import { useEffect } from 'react';

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { AxiosRequestConfig } from 'axios';

import { api, endpoints, invalidateSession, setMayHaveRefreshCookie } from '@/lib/api';
import {
  finishDevicePushLogout,
  releaseDevicePushOnLogout,
} from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { LOGOUT_DEFERRED_EVENT, PENDING_LOGOUT_KEY, readPendingLogout } from '@/lib/pendingLogout';
import { reloadPage } from '@/lib/reloadPage';

import { __resetAuthBootstrapSnapshotForTests, AuthProvider, useAuth } from '../AuthContext';

const replaceMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: replaceMock }),
}));

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: { auth: { me: '/auth/me/', login: '/auth/login/', logout: '/auth/logout/' } },
  invalidateSession: jest.fn(),
  isTransientAuthFailureError: jest.fn(() => false),
  setMayHaveRefreshCookie: jest.fn(),
}));

jest.mock('@/components/dashboard/modules/notifications/pushDeviceRegistration', () => ({
  releaseDevicePushOnLogout: jest.fn(),
  finishDevicePushLogout: jest.fn(),
}));

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));
jest.mock('@/utils/auth', () => ({ clearAuthState: jest.fn() }));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn(), hasCsrfToken: jest.fn(() => true) }));

const get = jest.mocked(api.get);
const post = jest.mocked(api.post);
const release = jest.mocked(releaseDevicePushOnLogout);
const ENDPOINT = 'https://push.example.test/zariadenie';
const originalVisibility = Object.getOwnPropertyDescriptor(document, 'visibilityState');
let hidden = false;

/** Zámer z kliknutia, ktoré server nepotvrdil. */
function storedIntent(userId: number) {
  return JSON.stringify({ userId, endpoint: ENDPOINT, at: Date.now() - 60_000 });
}

/** Odhlasovacie požiadavky, ktoré odišli na server. */
function logoutCalls() {
  return post.mock.calls.filter(([url]) => url === endpoints.auth.logout);
}

/** Zobrazí stav prihlásenia, odhlásenie a prihlásenie. */
function Consumer() {
  const { isAuthenticated, isLoading, login, logout } = useAuth();
  if (isLoading) return <p>Overujem</p>;
  return (
    <>
      <p>{isAuthenticated ? 'Prihlásený' : 'Neprihlásený'}</p>
      <button type="button" onClick={logout}>
        Odhlásiť
      </button>
      <button type="button" onClick={() => void login('a@example.test', 'Heslo12345!')}>
        Prihlásiť
      </button>
    </>
  );
}

/** Vykreslí aplikáciu a počká na koniec úvodného overenia. */
async function renderApp() {
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.queryByText('Overujem')).not.toBeInTheDocument());
}

/** Vyšle udalosť okna alebo dokumentu a nechá dobehnúť jej obsluhu. */
async function emit(target: Window | Document, event: Event) {
  await act(async () => {
    target.dispatchEvent(event);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  __resetAuthBootstrapSnapshotForTests();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/dashboard');
  hidden = false;
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => (hidden ? 'hidden' : 'visible'),
  });
  get.mockResolvedValue({ status: 200, data: { id: 7 } } as never);
  post.mockResolvedValue({ status: 200, data: {} } as never);
  release.mockResolvedValue(null);
  jest.mocked(finishDevicePushLogout).mockResolvedValue(undefined);
});

afterAll(() => {
  if (originalVisibility) Object.defineProperty(document, 'visibilityState', originalVisibility);
  else delete (document as unknown as Record<string, unknown>).visibilityState;
});

describe('štart aplikácie s nedokončeným odhlásením', () => {
  beforeEach(() => window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7)));

  it('bez spojenia ostane odhlásený a reláciu neoveruje', async () => {
    post.mockRejectedValue(new Error('offline'));

    await renderApp();

    expect(screen.getByText('Neprihlásený')).toBeInTheDocument();
    expect(invalidateSession).toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
    expect(readPendingLogout()).not.toBeNull();
  });

  it('po obnovení pripojenia odhlásenie dokončí s vekom rozhodnutia', async () => {
    await renderApp();

    expect(screen.getByText('Neprihlásený')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
    expect(logoutCalls()).toHaveLength(1);
    const [url, body, config] = logoutCalls()[0] as unknown as [string, object, AxiosRequestConfig];
    const [serialize] = config.transformRequest as Array<(data: unknown) => string>;
    expect(url).toBe(endpoints.auth.logout);
    expect(config.timeout).toBe(10_000);
    // Vek rozhodnutia dopĺňa až odoslanie; zámer v úložisku je minútu starý.
    const sentBody = JSON.parse(serialize(body)) as Record<string, unknown>;
    expect(sentBody).toEqual({ expected_user_id: 7, push_endpoint: ENDPOINT, intent_age_ms: expect.any(Number) });
    expect(sentBody.intent_age_ms).toBeGreaterThanOrEqual(60_000);
    expect(readPendingLogout()).toBeNull();
  });

  it('novšiu reláciu, ktorú server ponechal, načíta', async () => {
    post.mockResolvedValue({ status: 200, data: { session_kept: true } } as never);

    await renderApp();

    expect(setMayHaveRefreshCookie).toHaveBeenCalledWith(true);
    expect(get).toHaveBeenCalledWith(endpoints.auth.me, expect.anything());
    // Obnova tokenu sa povolí pred overením, inak by vypršaný prístupový token novú reláciu odhlásil.
    expect(jest.mocked(setMayHaveRefreshCookie).mock.invocationCallOrder[0]).toBeLessThan(get.mock.invocationCallOrder[0]);
    expect(screen.getByText('Prihlásený')).toBeInTheDocument();
    expect(readPendingLogout()).toBeNull();
  });
});

describe('odhlásenie bez odpovede servera', () => {
  /** Klikne na odhlásenie prihláseného používateľa. */
  async function clickLogout() {
    await renderApp();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Odhlásiť' }));
    });
  }

  it('zámer zapíše hneď pri kliknutí aj so zapamätanou adresou', async () => {
    release.mockImplementation((onRemembered) => {
      onRemembered?.(ENDPOINT);
      return new Promise(() => undefined);
    });

    await clickLogout();

    expect(readPendingLogout()).toMatchObject({ userId: 7, endpoint: ENDPOINT });
    expect(logoutCalls()).toHaveLength(0);
  });

  it('po zlyhaní ho ponechá, používateľa odhlási a povie, že sa dokončí', async () => {
    post.mockRejectedValue(new Error('offline'));
    release.mockResolvedValue(ENDPOINT);
    const notice = jest.fn();
    window.addEventListener(LOGOUT_DEFERRED_EVENT, notice);

    await clickLogout();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(screen.getByText('Neprihlásený')).toBeInTheDocument();
    expect(readPendingLogout()).toMatchObject({ userId: 7, endpoint: ENDPOINT });
    expect(notice).toHaveBeenCalledTimes(1);
    window.removeEventListener(LOGOUT_DEFERRED_EVENT, notice);
  });

  it('po prijatí serverom záznam zmaže a nič neoznámi', async () => {
    const notice = jest.fn();
    window.addEventListener(LOGOUT_DEFERRED_EVENT, notice);

    await clickLogout();

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(readPendingLogout()).toBeNull();
    expect(notice).not.toHaveBeenCalled();
    window.removeEventListener(LOGOUT_DEFERRED_EVENT, notice);
  });

  it('počas vlastného odhlasovania udalosti nič nepošlú', async () => {
    release.mockReturnValue(new Promise(() => undefined));
    await clickLogout();

    await emit(window, new Event('online'));
    await emit(document, new Event('visibilitychange'));

    expect(logoutCalls()).toHaveLength(0);
  });

  it('prihlásenie najprv skúsi odhlásenie dokončiť a potom záznam zahodí', async () => {
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7));
    post.mockImplementation((url) =>
      url === endpoints.auth.logout
        ? Promise.reject(new Error('offline'))
        : (Promise.resolve({ status: 200, data: {} }) as never),
    );
    await renderApp();
    post.mockClear();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Prihlásiť' }));
    });

    await waitFor(() => expect(screen.getByText('Prihlásený')).toBeInTheDocument());
    const urls = post.mock.calls.map(([url]) => url);
    expect(urls.indexOf(endpoints.auth.logout)).toBeGreaterThanOrEqual(0);
    expect(urls.indexOf(endpoints.auth.logout)).toBeLessThan(urls.indexOf(endpoints.auth.login));
    expect(readPendingLogout()).toBeNull();
  });
});

describe('ostatné karty', () => {
  /** Udalosť, akú dostane karta, keď iná karta zapíše zámer. */
  const fromOtherTab = (userId: number) =>
    new StorageEvent('storage', { key: PENDING_LOGOUT_KEY, newValue: storedIntent(userId) });

  it('toho istého účtu sa odhlási hneď, aj keď záznam medzitým zmizol', async () => {
    await renderApp();

    await emit(window, fromOtherTab(7));

    expect(screen.getByText('Neprihlásený')).toBeInTheDocument();
    expect(invalidateSession).toHaveBeenCalled();
    expect(replaceMock).toHaveBeenCalledWith('/');
    expect(logoutCalls()).toHaveLength(0);
  });

  it('samotná udalosť odhlásenie neposiela, to robí karta, ktorá odhlasuje', async () => {
    await renderApp();
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7));

    await emit(window, fromOtherTab(7));

    expect(screen.getByText('Neprihlásený')).toBeInTheDocument();
    expect(logoutCalls()).toHaveLength(0);
  });

  it('iného účtu ostane prihlásená', async () => {
    await renderApp();

    await emit(window, fromOtherTab(8));

    expect(screen.getByText('Prihlásený')).toBeInTheDocument();
    expect(invalidateSession).not.toHaveBeenCalled();
  });

  it('návrat na kartu odhlási jej účet a odhlásenie dokončí', async () => {
    await renderApp();
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7));

    hidden = true;
    await emit(document, new Event('visibilitychange'));
    expect(screen.getByText('Neprihlásený')).toBeInTheDocument();
    expect(logoutCalls()).toHaveLength(0);

    hidden = false;
    await emit(document, new Event('visibilitychange'));
    expect(logoutCalls()).toHaveLength(1);
    expect(readPendingLogout()).toBeNull();
  });

  it('obnovenie pripojenia dokončí odhlásenie aj na skrytej karte a novšiu reláciu načíta', async () => {
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7));
    post.mockRejectedValue(new Error('offline'));
    await renderApp();
    post.mockClear();
    post.mockResolvedValue({ status: 200, data: { session_kept: true } } as never);
    hidden = true;

    await emit(window, new Event('online'));

    expect(logoutCalls()).toHaveLength(1);
    await waitFor(() => expect(reloadPage).toHaveBeenCalledTimes(1));
  });

  it('prvé zobrazenie stránky neposiela nič navyše', async () => {
    await renderApp();
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7));

    await emit(window, Object.assign(new Event('pageshow'), { persisted: false }));

    expect(screen.getByText('Prihlásený')).toBeInTheDocument();
    expect(logoutCalls()).toHaveLength(0);
  });
});

describe('potomok žiada obnovenie počas dokončovania odhlásenia', () => {
  /** Potomok, ktorý pri zobrazení žiada obnoviť identitu, ako stránka overenia e-mailu s už použitým odkazom. */
  function RefreshingChild() {
    const { refreshUser } = useAuth();
    useEffect(() => {
      void refreshUser({ force: true }).catch(() => undefined);
    }, [refreshUser]);
    return null;
  }

  /** Vykreslí aplikáciu s nedokončeným odhlásením a vráti dokončenie jeho požiadavky. */
  async function renderWithWaitingLogout() {
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(7));
    let finish: (value: unknown) => void = () => undefined;
    post.mockImplementation((url) =>
      url === endpoints.auth.logout
        ? (new Promise((resolve) => {
            finish = resolve;
          }) as never)
        : (Promise.resolve({ status: 200, data: {} }) as never),
    );
    render(
      <AuthProvider>
        <Consumer />
        <RefreshingChild />
      </AuthProvider>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    return (value: unknown) => act(async () => finish(value));
  }

  it('identitu neobnoví, kým sa odhlásenie nedokončí, ani po ňom', async () => {
    const finish = await renderWithWaitingLogout();
    expect(get).not.toHaveBeenCalled();

    await finish({ status: 200, data: {} });

    await waitFor(() => expect(screen.getByText('Neprihlásený')).toBeInTheDocument());
    expect(get).not.toHaveBeenCalled();
    expect(logoutCalls()).toHaveLength(1);
  });

  it('keď server hlási novšiu reláciu, obnoví ju', async () => {
    const finish = await renderWithWaitingLogout();

    await finish({ status: 200, data: { session_kept: true } });

    await waitFor(() => expect(screen.getByText('Prihlásený')).toBeInTheDocument());
    expect(get).toHaveBeenCalled();
  });
});

describe('obnovenie identity počas odhlasovania karty', () => {
  /** Tlačidlo, ktorým si potomok vyžiada obnovenie identity. */
  function RefreshButton() {
    const { refreshUser } = useAuth();
    return (
      <button type="button" onClick={() => void refreshUser({ force: true })}>
        Obnoviť
      </button>
    );
  }

  /** Vykreslí prihlásenú aplikáciu, ktorej zisťovanie adresy push odberu pri odhlásení ešte neskončilo. */
  async function renderLoggedIn() {
    release.mockImplementation(() => new Promise(() => undefined));
    render(
      <AuthProvider>
        <Consumer />
        <RefreshButton />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('Prihlásený')).toBeInTheDocument());
    get.mockClear();
  }

  /** Klikne na tlačidlo a nechá dobehnúť jeho obsluhu. */
  async function click(name: string) {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name }));
    });
  }

  it('neposiela druhé odhlásenie bez adresy odberu ani auth/me', async () => {
    await renderLoggedIn();

    await click('Odhlásiť');
    await click('Obnoviť');

    expect(logoutCalls()).toHaveLength(0);
    expect(get).not.toHaveBeenCalled();
    expect(readPendingLogout()).toMatchObject({ userId: 7 });
  });

  it('neposiela auth/me ani nepovolí obnovu tokenu, keď sa odhlásenie začne počas čakania na iné dokončenie', async () => {
    await renderLoggedIn();
    window.localStorage.setItem(PENDING_LOGOUT_KEY, storedIntent(8));
    let finish: (value: unknown) => void = () => undefined;
    post.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }) as never,
    );

    await click('Obnoviť');
    await click('Odhlásiť');
    jest.mocked(setMayHaveRefreshCookie).mockClear();
    await act(async () => finish({ status: 200, data: { session_kept: true } }));

    expect(logoutCalls()).toHaveLength(1);
    expect(get).not.toHaveBeenCalled();
    expect(setMayHaveRefreshCookie).not.toHaveBeenCalledWith(true);
  });
});
