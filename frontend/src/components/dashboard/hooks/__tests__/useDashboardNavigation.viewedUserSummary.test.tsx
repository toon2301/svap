/**
 * Súhrn cudzieho používateľa (`viewedUserSummary`) pri otvorení profilu z vyhľadávania.
 *
 * Profil z osoby vo vyhľadávaní prinesie vlastný súhrn (meno, fotka…) priamo z výsledku.
 * Profil otvorený z konkrétnej ponuky vo vyhľadávaní žiadny súhrn nedostane – musí ho
 * vynulovať sám, inak by na novom profile chvíľu zostal súhrn predošlého (nález 250).
 */

import { renderHook } from '@testing-library/react';
import { act } from 'react';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('../../modules/profile/profileUserCache', () => ({
  primeUserSlugId: jest.fn(),
}));

jest.mock('../../modules/profile/preloadAvatar', () => ({
  preloadProfileAvatar: jest.fn(),
}));

import { useDashboardNavigation } from '../useDashboardNavigation';

let setViewedUserSummary: jest.Mock;

function renderNavigation() {
  setViewedUserSummary = jest.fn();
  const dashboardState = {
    activeModule: 'user-profile',
    setActiveModule: jest.fn(),
    setIsRightSidebarOpen: jest.fn(),
    setActiveRightItem: jest.fn(),
    setIsMobileMenuOpen: jest.fn(),
    setIsNotificationsPanelOpen: jest.fn(),
    openDesktopSettings: jest.fn(),
    closeDesktopSettings: jest.fn(),
    handleModuleChange: jest.fn(),
  } as never;

  return renderHook(() =>
    useDashboardNavigation({
      user: { id: 1, slug: 'me' } as never,
      dashboardState,
      setIsSearchOpen: jest.fn(),
      setViewedUserId: jest.fn(),
      setViewedUserSlug: jest.fn(),
      setViewedUserSummary,
      setHighlightedSkillId: jest.fn(),
      highlightTimeoutRef: { current: null },
    }),
  );
}

beforeEach(() => {
  window.history.replaceState(null, '', '/dashboard');
});

describe('otvorenie profilu z vyhľadávania nenechá súhrn z predošlého profilu', () => {
  it('z konkrétnej ponuky vynuluje súhrn (žiadny z vyhľadávania nepríde)', () => {
    const { result } = renderNavigation();

    act(() => {
      result.current.handleViewUserSkillFromSearch(2, 9, 'jana');
    });

    expect(setViewedUserSummary).toHaveBeenCalledWith(null);
  });

  it('z karty osoby nastaví súhrn z výsledku vyhľadávania, nie null', () => {
    const { result } = renderNavigation();
    const summary = { id: 2, display_name: 'Jana', avatar_url: null } as never;

    act(() => {
      result.current.handleViewUserProfileFromSearch(2, 'jana', summary);
    });

    expect(setViewedUserSummary).toHaveBeenCalledWith(summary);
  });
});
