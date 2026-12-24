/** Karta, ktorá ukazuje iný účet než prehliadač, sa načíta znova a nič cudzie neurobí (nález 480). */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { getPageAccountId } from '@/lib/accountSwitch';
import { api } from '@/lib/api';
import { releaseDevicePushOnLogout } from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { reloadPage } from '@/lib/reloadPage';

import { __resetAuthBootstrapSnapshotForTests, AuthProvider, useAuth } from '../AuthContext';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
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

const KEY = 'svaplyAccountIdV1';

/** Zobrazí účet karty, obnovu účtu a odhlásenie. */
function Consumer() {
  const { user, logout, refreshUser } = useAuth();
  return (
    <div>
      <div>Účet: {user?.id ?? 'žiadny'}</div>
      <button type="button" onClick={logout}>
        Odhlásiť
      </button>
      <button type="button" onClick={() => void refreshUser({ force: true })}>
        Obnoviť účet
      </button>
    </div>
  );
}

/** Vykreslí kartu prihlásenú účtom 7. */
async function renderTab() {
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>,
  );
  await screen.findByText('Účet: 7');
}

describe('AuthContext: iný účet v prehliadači', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    __resetAuthBootstrapSnapshotForTests();
    jest.mocked(api.get).mockResolvedValue({ status: 200, data: { id: 7 } } as never);
    jest.mocked(api.post).mockResolvedValue({ status: 200, data: {} } as never);
  });

  it('zapíše zobrazený účet pre ostatné karty', async () => {
    await renderTab();
    expect(localStorage.getItem(KEY)).toBe('7');
  });

  it('pri prihlásení iného účtu v inej karte sa načíta znova', async () => {
    await renderTab();
    localStorage.setItem(KEY, '9');

    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });

    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it('počas vlastného odhlasovania zmenu v inej karte nesleduje, odhlásenie dobehne', async () => {
    await renderTab();
    let finish: (value: unknown) => void = () => undefined;
    jest.mocked(api.post).mockReturnValue(new Promise((resolve) => (finish = resolve)) as never);

    fireEvent.click(screen.getByRole('button', { name: 'Odhlásiť' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    localStorage.setItem(KEY, '9');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });

    expect(reloadPage).not.toHaveBeenCalled();
    await act(async () => finish({ status: 200, data: {} }));
    await screen.findByText('Účet: žiadny');
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it('odhlásenie zo staršej karty cudzí účet neodhlási ani mu nezruší upozornenia', async () => {
    await renderTab();
    localStorage.setItem(KEY, '9');

    fireEvent.click(screen.getByRole('button', { name: 'Odhlásiť' }));

    expect(reloadPage).toHaveBeenCalledTimes(1);
    expect(releaseDevicePushOnLogout).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
    expect(screen.getByText('Účet: 7')).toBeInTheDocument();
  });

  it('iný účet z obnovy tej istej karty ju načíta znova a zápisy ostanú pod pôvodným', async () => {
    await renderTab();
    jest.mocked(api.get).mockResolvedValue({ status: 200, data: { id: 9 } } as never);

    fireEvent.click(screen.getByRole('button', { name: 'Obnoviť účet' }));

    await waitFor(() => expect(reloadPage).toHaveBeenCalledTimes(1));
    expect(screen.getByText('Účet: 9')).toBeInTheDocument();
    expect(getPageAccountId()).toBe(7);
    expect(localStorage.getItem(KEY)).toBe('9');
  });

  it('po odhlásení a prihlásení toho istého účtu v karte sa nič nenačíta', async () => {
    await renderTab();

    fireEvent.click(screen.getByRole('button', { name: 'Odhlásiť' }));
    await screen.findByText('Účet: žiadny');
    fireEvent.click(screen.getByRole('button', { name: 'Obnoviť účet' }));
    await screen.findByText('Účet: 7');

    expect(reloadPage).not.toHaveBeenCalled();
  });
});
