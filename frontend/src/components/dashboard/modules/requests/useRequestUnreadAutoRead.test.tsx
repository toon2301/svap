import { renderHook } from '@testing-library/react';
import { useRequestUnreadAutoRead } from './useRequestUnreadAutoRead';

type Argumenty = Parameters<typeof useRequestUnreadAutoRead>[0];

/** Základ: načítaný zoznam, jedna neprečítaná žiadosť, záložky „Prijaté“ a „Čakajúce“. */
const zaklad = (poVolani: () => Promise<void>, zmeny: Partial<Argumenty> = {}): Argumenty => ({
  isLoading: false,
  unreadCount: 1,
  tab: 'received',
  statusTab: 'pending',
  markAllRead: poVolani,
  ...zmeny,
});

describe('useRequestUnreadAutoRead (schválené správanie nálezu 17)', () => {
  it('po zobrazení prijatých čakajúcich žiadostí ich označí ako prečítané', () => {
    const oznac = jest.fn().mockResolvedValue(undefined);
    renderHook((props: Argumenty) => useRequestUnreadAutoRead(props), { initialProps: zaklad(oznac) });
    expect(oznac).toHaveBeenCalledTimes(1);
  });

  it('neoznačuje nič, kým sa zoznam načítava', () => {
    const oznac = jest.fn().mockResolvedValue(undefined);
    renderHook((props: Argumenty) => useRequestUnreadAutoRead(props), { initialProps: zaklad(oznac, { isLoading: true }) });
    expect(oznac).not.toHaveBeenCalled();
  });

  it('neoznačuje nič, keď nie je žiadna neprečítaná žiadosť', () => {
    const oznac = jest.fn().mockResolvedValue(undefined);
    renderHook((props: Argumenty) => useRequestUnreadAutoRead(props), { initialProps: zaklad(oznac, { unreadCount: 0 }) });
    expect(oznac).not.toHaveBeenCalled();
  });

  it('neoznačuje nič na záložke Odoslané', () => {
    const oznac = jest.fn().mockResolvedValue(undefined);
    renderHook((props: Argumenty) => useRequestUnreadAutoRead(props), { initialProps: zaklad(oznac, { tab: 'sent' }) });
    expect(oznac).not.toHaveBeenCalled();
  });

  it.each(['active', 'completed', 'cancelled'] as const)('neoznačuje nič pri stavovej záložke %s', (statusTab) => {
    const oznac = jest.fn().mockResolvedValue(undefined);
    renderHook((props: Argumenty) => useRequestUnreadAutoRead(props), { initialProps: zaklad(oznac, { statusTab }) });
    expect(oznac).not.toHaveBeenCalled();
  });

  it('označí žiadosti až po prepnutí z inej stavovej záložky na čakajúce', () => {
    const oznac = jest.fn().mockResolvedValue(undefined);
    const { rerender } = renderHook((props: Argumenty) => useRequestUnreadAutoRead(props), {
      initialProps: zaklad(oznac, { statusTab: 'active' }),
    });
    expect(oznac).not.toHaveBeenCalled();
    rerender(zaklad(oznac, { statusTab: 'pending' }));
    expect(oznac).toHaveBeenCalledTimes(1);
  });
});
