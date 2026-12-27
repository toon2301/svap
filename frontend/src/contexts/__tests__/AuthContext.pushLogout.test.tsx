/**
 * Odhlásenie a push odber zariadenia (nález 459): odber sa zruší pred odhlásením, server dostane jeho endpoint v oboch
 * pokusoch a zaseknutý prehliadač odhlásenie nezdrží.
 */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LOGOUT_PUSH_TIMEOUT_MS } from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { api, endpoints } from '@/lib/api';

import { __resetAuthBootstrapSnapshotForTests, AuthProvider, useAuth } from '../AuthContext';

const replaceMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: replaceMock }),
}));

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: { auth: { me: '/auth/me/', logout: '/auth/logout/' } },
  invalidateSession: jest.fn(),
  isTransientAuthFailureError: jest.fn(() => false),
  setMayHaveRefreshCookie: jest.fn(),
}));

jest.mock('@/utils/auth', () => ({ clearAuthState: jest.fn() }));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn(), hasCsrfToken: jest.fn(() => true) }));

const ENDPOINT = 'https://push.example.test/zariadenie';

/** Odber zariadenia, ktorého zrušenie vieme sledovať. */
function makeSubscription() {
  return { endpoint: ENDPOINT, unsubscribe: jest.fn().mockResolvedValue(true) };
}

/** Napodobní push API prehliadača s daným `getRegistration`. */
function setupBrowser(getRegistration: jest.Mock) {
  const serviceWorker = { register: jest.fn(), getRegistration };
  for (const target of [window, globalThis]) {
    Object.defineProperty(target, 'Notification', { configurable: true, value: { permission: 'granted' } });
    Object.defineProperty(target, 'PushManager', { configurable: true, value: function PushManager() {} });
  }
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });
  return serviceWorker;
}

/** Registrácia service workera s daným `getSubscription`. */
const registrationWith = (getSubscription: jest.Mock) =>
  jest.fn().mockResolvedValue({ pushManager: { getSubscription } });

function Consumer() {
  const { isAuthenticated, logout } = useAuth();
  return (
    <button type="button" onClick={logout}>
      {isAuthenticated ? 'Odhlásiť' : 'Neprihlásený'}
    </button>
  );
}

/** Vykreslí prihláseného používateľa a počká na overenie relácie. */
async function renderLoggedIn() {
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await screen.findByRole('button', { name: 'Odhlásiť' });
}

describe('AuthContext: odhlásenie a push odber zariadenia', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetAuthBootstrapSnapshotForTests();
    jest.mocked(api.get).mockResolvedValue({ status: 200, data: { id: 1 } } as never);
    jest.mocked(api.post).mockResolvedValue({ status: 200, data: {} } as never);
  });

  afterEach(() => {
    jest.useRealTimers();
    for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
      Reflect.deleteProperty(target, 'Notification');
      Reflect.deleteProperty(target, 'PushManager');
    }
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('zruší odber pred odhlásením a pošle jeho endpoint v oboch pokusoch', async () => {
    const subscription = makeSubscription();
    const serviceWorker = setupBrowser(
      registrationWith(jest.fn().mockResolvedValueOnce(subscription).mockResolvedValue(null)),
    );
    jest.mocked(api.post).mockRejectedValueOnce({ response: { status: 403 } });
    await renderLoggedIn();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(jest.mocked(api.post).mock.calls).toEqual([
      [endpoints.auth.logout, { expected_user_id: 1, push_endpoint: ENDPOINT }],
      [endpoints.auth.logout, { expected_user_id: 1, push_endpoint: ENDPOINT }],
    ]);
    expect(subscription.unsubscribe.mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(api.post).mock.invocationCallOrder[0],
    );
    // Odhlásenie service worker neregistruje.
    expect(serviceWorker.register).not.toHaveBeenCalled();
  });

  it('bez odberu pošle len odhlasovaný účet', async () => {
    setupBrowser(registrationWith(jest.fn().mockResolvedValue(null)));
    await renderLoggedIn();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(api.post).toHaveBeenCalledWith(endpoints.auth.logout, { expected_user_id: 1 });
  });

  it('zruší aj odber, ktorý vznikol až po prvom zrušení', async () => {
    const late = makeSubscription();
    setupBrowser(registrationWith(jest.fn().mockResolvedValueOnce(null).mockResolvedValue(late)));
    await renderLoggedIn();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(late.unsubscribe).toHaveBeenCalledTimes(1);
    expect(late.unsubscribe.mock.invocationCallOrder[0]).toBeGreaterThan(
      jest.mocked(api.post).mock.invocationCallOrder[0],
    );
  });

  it('zaseknutý prehliadač odhlásenie nezdrží dlhšie než časový limit', async () => {
    const serviceWorker = setupBrowser(jest.fn(() => new Promise(() => {})));
    await renderLoggedIn();
    jest.useFakeTimers();

    fireEvent.click(screen.getByRole('button'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(LOGOUT_PUSH_TIMEOUT_MS - 1);
    });
    expect(api.post).not.toHaveBeenCalled();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(api.post).toHaveBeenCalledWith(endpoints.auth.logout, { expected_user_id: 1 });
    expect(replaceMock).toHaveBeenCalledWith('/');
    // Na zaseknutý prehliadač sa po odpovedi servera znova nečaká.
    expect(serviceWorker.getRegistration).toHaveBeenCalledTimes(1);
  });
});
