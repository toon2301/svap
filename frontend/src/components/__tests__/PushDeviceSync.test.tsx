import { render } from '@testing-library/react';

import { startPushDeviceSync } from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { useAuth } from '@/contexts/AuthContext';

import PushDeviceSync from '../PushDeviceSync';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/components/dashboard/modules/notifications/pushDeviceRegistration', () => ({
  startPushDeviceSync: jest.fn(),
}));

/** Prihlásený účet podľa `useAuth`. */
const setUser = (id: number | null) =>
  jest.mocked(useAuth).mockReturnValue({ user: id === null ? null : { id } } as never);

describe('PushDeviceSync (nález 459)', () => {
  const stop = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(startPushDeviceSync).mockReturnValue(stop);
  });

  it('bez prihlásenia nič nespustí', () => {
    setUser(null);

    render(<PushDeviceSync />);

    expect(startPushDeviceSync).not.toHaveBeenCalled();
  });

  it('po prihlásení spustí obnovu raz a pri odhlásení ju zruší', () => {
    setUser(null);
    const view = render(<PushDeviceSync />);

    setUser(5);
    view.rerender(<PushDeviceSync />);
    view.rerender(<PushDeviceSync />);
    expect(startPushDeviceSync).toHaveBeenCalledTimes(1);
    expect(startPushDeviceSync).toHaveBeenCalledWith(5);

    setUser(null);
    view.rerender(<PushDeviceSync />);
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
