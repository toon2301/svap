/**
 * Prihlásenie cez Google po odhlásení, o ktorom server ešte nevie (nález 466): okno sa otvorí hneď v kliknutí, ale na
 * Google ide až po dokončení odhlásenia; dovtedy sa stará relácia neoveruje.
 */

import { act, renderHook } from '@testing-library/react';

import { api } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';
import { PENDING_LOGOUT_KEY } from '@/lib/pendingLogout';
import { sendLogoutRequest, type LogoutOutcome } from '@/lib/logoutRequest';

import { useGoogleLogin } from '../useGoogleLogin';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ refreshUser: jest.fn() }) }));
jest.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn() }));
jest.mock('@/lib/logoutRequest', () => ({ sendLogoutRequest: jest.fn() }));
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), defaults: { baseURL: 'https://backend.example.test/api' } },
  endpoints: { auth: { me: '/auth/me/' } },
}));

const send = jest.mocked(sendLogoutRequest);
const get = jest.mocked(api.get);
const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
const popup = { closed: false, close: jest.fn(), location: { replace: jest.fn() } };
let openPopup: jest.SpyInstance;
let onError: jest.Mock;
let settle: (outcome: LogoutOutcome) => void;

/** Spustí prihlásenie cez Google v čerstvom hooku. */
function begin() {
  const view = renderHook(() => useGoogleLogin({ onStart: jest.fn(), onError }));
  act(() => view.result.current.handleGoogleLogin());
  return view;
}

/** Nechá dobehnúť rozbehnuté mikroúlohy. */
async function flush() {
  await act(async () => {
    for (let index = 0; index < 5; index += 1) await Promise.resolve();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  setCurrentAccountId(null);
  window.localStorage.setItem(PENDING_LOGOUT_KEY, JSON.stringify({ userId: 7, endpoint: null, at: Date.now() }));
  send.mockImplementation(() => new Promise((resolve) => { settle = resolve; }));
  get.mockResolvedValue({ status: 401, data: {} } as never);
  onError = jest.fn();
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => 'nonce' } });
  popup.closed = false;
  openPopup = jest.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
});

afterEach(async () => {
  // Rozbehnutý pokus sa dokončí, aby neovplyvnil ďalší test.
  settle?.('done');
  await flush();
  jest.restoreAllMocks();
  if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
});

describe('Google po nedokončenom odhlásení', () => {
  it('otvorí prázdne okno hneď a na Google ide až po odhlásení', async () => {
    const view = begin();
    expect(openPopup).toHaveBeenCalledWith('about:blank', 'google-login', expect.any(String));

    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(get).not.toHaveBeenCalled();
    expect(popup.location.replace).not.toHaveBeenCalled();

    settle('done');
    await flush();
    expect(popup.location.replace).toHaveBeenCalledWith(
      expect.stringContaining('https://backend.example.test/api/oauth/google/login/?callback='),
    );
    view.unmount();
  });

  it('keď sa odhlásiť nedá, okno zavrie a povie chybu', async () => {
    const view = begin();

    settle('failed');
    await flush();

    expect(popup.close).toHaveBeenCalled();
    expect(popup.location.replace).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith('auth.googleLoginFailed');
    expect(view.result.current.isGoogleLoading).toBe(false);
  });

  it('zrušený pokus okno nepresmeruje', async () => {
    const view = begin();
    act(() => view.result.current.cancelGoogleLogin());

    settle('done');
    await flush();

    expect(popup.location.replace).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
