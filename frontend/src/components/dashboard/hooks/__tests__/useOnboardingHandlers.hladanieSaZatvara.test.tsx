/**
 * Desktopový sprievodca otvorí žiadosti a panel hľadania sa zavrie (nález 26).
 *
 * `handleDesktopOnboardingRequestsOpen` kedysi sám volal `setIsSearchOpen(false)` pred
 * `handleMainModuleChange('requests')`. Panel hľadania však zatvára už `handleMainModuleChange`
 * pri každom prepnutí modulu, takže to bolo navyše. Test beží nad skutočným `useDashboardNavigation`
 * a stráži, že sa panel zavrie aj bez toho volania a že sa modul naozaj prepne.
 *
 * `DashboardContent` pred touto navigáciou ešte zatvára panel upozornení a ruší zámer žiadostí, takže
 * panel hľadania zatvára vždy najmenej tak, ako tu.
 */

import { renderHook } from '@testing-library/react';
import { act } from 'react';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('../../modules/profile/profileUserCache', () => ({
  primeUserSlugId: jest.fn(),
}));

import { useDashboardNavigation } from '../useDashboardNavigation';
import { useOnboardingHandlers } from '../useOnboardingHandlers';

/** Sprievodca napojený na skutočnú navigáciu dashboardu; nastavovače sú záznamníky. */
function namontujSprievodcuSNavigaciou() {
  const setIsSearchOpen = jest.fn();
  const handleModuleChange = jest.fn();
  const dashboardState = {
    activeModule: 'home',
    setActiveModule: jest.fn(),
    setIsRightSidebarOpen: jest.fn(),
    setActiveRightItem: jest.fn(),
    setIsMobileMenuOpen: jest.fn(),
    setIsNotificationsPanelOpen: jest.fn(),
    openDesktopSettings: jest.fn(),
    closeDesktopSettings: jest.fn(),
    handleModuleChange,
  } as never;
  const noop = jest.fn();

  const hook = renderHook(() => {
    const navigation = useDashboardNavigation({
      user: { id: 1, slug: 'me' } as never,
      dashboardState,
      setIsSearchOpen,
      setViewedUserId: noop,
      setViewedUserSlug: noop,
      setViewedUserSummary: noop,
      setHighlightedSkillId: noop,
      highlightTimeoutRef: { current: null },
    });
    return useOnboardingHandlers({
      activeModule: 'home',
      handleMainModuleChange: navigation.handleMainModuleChange,
      highlighting: { setHighlightedSkillId: noop },
      setActiveModule: noop,
      setActiveRightItem: noop,
      setIsMobileMenuOpen: noop,
      setIsNotificationsPanelOpen: noop,
      setIsRightSidebarOpen: noop,
      setIsSearchOpen,
      setOwnProfileTab: noop,
      setViewedUserId: noop,
      setViewedUserSlug: noop,
      setViewedUserSummary: noop,
    });
  });
  return { ...hook, setIsSearchOpen, handleModuleChange };
}

beforeEach(() => {
  window.history.replaceState(null, '', '/dashboard');
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
});

describe('otvorenie žiadostí zo sprievodcu', () => {
  it.each(['handleDesktopOnboardingRequestsOpen', 'handleOnboardingRequestsOpen'] as const)(
    '%s zavrie panel hľadania a prepne modul na žiadosti',
    (nazov) => {
      const { result, setIsSearchOpen, handleModuleChange } = namontujSprievodcuSNavigaciou();

      act(() => result.current[nazov]());

      expect(setIsSearchOpen).toHaveBeenCalledWith(false);
      expect(setIsSearchOpen).not.toHaveBeenCalledWith(true);
      expect(handleModuleChange).toHaveBeenCalledWith('requests');
      expect(window.location.pathname).toBe('/dashboard/requests');
    },
  );
});
