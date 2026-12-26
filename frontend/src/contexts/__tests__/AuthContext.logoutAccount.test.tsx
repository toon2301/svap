/**
 * Odhlásenie a iný účet v tom istom prehliadači (nález 471): server dostane odhlasovaný účet, a keď reláciu nechá, lebo
 * patrí inému účtu, karta sa nevyčistí ako po odhlásení, ale načíta sa znova.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { api, endpoints, setMayHaveRefreshCookie } from '@/lib/api';
import { finishDevicePushLogout } from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { reloadPage } from '@/lib/reloadPage';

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

jest.mock('@/components/dashboard/modules/notifications/pushDeviceRegistration', () => ({
  releaseDevicePushOnLogout: jest.fn().mockResolvedValue(null),
  finishDevicePushLogout: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));
jest.mock('@/utils/auth', () => ({ clearAuthState: jest.fn() }));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn(), hasCsrfToken: jest.fn(() => true) }));

/** Zobrazí stav prihlásenia a tlačidlo odhlásenia. */
function Consumer() {
  const { isAuthenticated, logout } = useAuth();
  return (
    <button type="button" onClick={logout}>
      {isAuthenticated ? 'Odhlásiť' : 'Neprihlásený'}
    </button>
  );
}

/** Vykreslí prihláseného používateľa s číslom 7 a počká na overenie relácie. */
async function renderLoggedIn() {
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await screen.findByRole('button', { name: 'Odhlásiť' });
}

describe('AuthContext: odhlásenie pri inom účte v prehliadači', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetAuthBootstrapSnapshotForTests();
    jest.mocked(api.get).mockResolvedValue({ status: 200, data: { id: 7 } } as never);
    jest.mocked(api.post).mockResolvedValue({ status: 200, data: {} } as never);
  });

  it('pošle serveru účet, ktorý sa odhlasuje', async () => {
    await renderLoggedIn();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(api.post).toHaveBeenCalledWith(endpoints.auth.logout, { expected_user_id: 7 });
    expect(finishDevicePushLogout).toHaveBeenCalledTimes(1);
    expect(reloadPage).not.toHaveBeenCalled();
    expect(setMayHaveRefreshCookie).not.toHaveBeenCalledWith(false);
  });

  it('pri ponechanej relácii obnoví príznak obnovy a načíta stránku bez čistenia po odhlásení', async () => {
    jest.mocked(api.post).mockResolvedValue({ status: 200, data: { session_kept: true } } as never);
    await renderLoggedIn();
    jest.mocked(setMayHaveRefreshCookie).mockClear();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(reloadPage).toHaveBeenCalledTimes(1));
    expect(setMayHaveRefreshCookie).toHaveBeenCalledWith(true);
    expect(finishDevicePushLogout).not.toHaveBeenCalled();
    expect(replaceMock).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Odhlásiť' })).toBeInTheDocument();
  });

  it('pri zlyhaní oboch pokusov odhlási kartu miestne ako doteraz', async () => {
    jest.mocked(api.post).mockRejectedValue(new Error('offline'));
    await renderLoggedIn();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/'));
    expect(screen.getByRole('button', { name: 'Neprihlásený' })).toBeInTheDocument();
    expect(finishDevicePushLogout).toHaveBeenCalledTimes(1);
    expect(reloadPage).not.toHaveBeenCalled();
  });
});
