/**
 * Záloha zvýraznenia v `sessionStorage` sa maže, keď sa zvýraznenie vynuluje (nález 24).
 *
 * Záloha slúži na obnovu zvýraznenej karty po F5, keď adresa parameter už nemá. Tri miesta
 * zvýraznenie vynulovali, no zálohu nechali: `goToUserProfile` a `goToMyProfile` bez zvýraznenia
 * (`useProfileWindowEvents`) a otvorenie vlastného profilu zo sprievodcu
 * (`useOnboardingHandlers`). Po refreshi do minúty sa potom vrátila stará karta.
 *
 * Skutočné hooky bežia nad skutočným `sessionStorage`. Refresh stránky sa simuluje novým dokumentom
 * (`__resetHighlightDocumentEntryForTests`), novým namontovaním `useDashboardHighlighting` a
 * adresou, ktorú prehliadač drží.
 */

import { renderHook } from '@testing-library/react';

const replaceMock = jest.fn((url: string) => {
  window.history.replaceState(null, '', url);
});
let searchParams = new URLSearchParams();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => searchParams,
}));

import {
  __resetHighlightDocumentEntryForTests,
  useDashboardHighlighting,
} from '../useDashboardHighlighting';
import { useOnboardingHandlers } from '../useOnboardingHandlers';
import { useProfileWindowEvents } from '../useProfileWindowEvents';

const ID_KEY = 'highlightedSkillId';
const TIME_KEY = 'highlightedSkillTime';

function zaloha() {
  return { id: sessionStorage.getItem(ID_KEY), cas: sessionStorage.getItem(TIME_KEY) };
}

function adresa() {
  return window.location.pathname + window.location.search;
}

function odosli(udalost: string, detail?: unknown) {
  window.dispatchEvent(new CustomEvent(udalost, { detail }));
}

/** Okno, v ktorom beží `useProfileWindowEvents`: všetky nastavovače sú záznamníky. */
function namontujUdalostiProfilu() {
  const nastavZvyraznenie = jest.fn();
  const setActiveModule = jest.fn();
  const hook = renderHook(() =>
    useProfileWindowEvents({
      user: { id: 1, slug: 'moj-profil' },
      userProfile: {
        setViewedUserId: jest.fn(),
        setViewedUserSlug: jest.fn(),
        setViewedUserSummary: jest.fn(),
      },
      highlighting: { setHighlightedSkillId: nastavZvyraznenie },
      setActiveModule,
      setIsRightSidebarOpen: jest.fn(),
      setActiveRightItem: jest.fn(),
      setIsMobileMenuOpen: jest.fn(),
      setIsSearchOpen: jest.fn(),
      setIsNotificationsPanelOpen: jest.fn(),
      setIsMobileOfferDetailOpen: jest.fn(),
    }),
  );
  return { ...hook, nastavZvyraznenie, setActiveModule };
}

/** Sprievodca: `handleDesktopOnboardingProfileOpen` so záznamníkmi namiesto nastavovačov. */
function namontujSprievodcu() {
  const nastavZvyraznenie = jest.fn();
  const setActiveModule = jest.fn();
  const setOwnProfileTab = jest.fn();
  const hook = renderHook(() =>
    useOnboardingHandlers({
      activeModule: 'home',
      handleMainModuleChange: jest.fn(),
      highlighting: { setHighlightedSkillId: nastavZvyraznenie },
      setActiveModule,
      setActiveRightItem: jest.fn(),
      setIsMobileMenuOpen: jest.fn(),
      setIsNotificationsPanelOpen: jest.fn(),
      setIsRightSidebarOpen: jest.fn(),
      setIsSearchOpen: jest.fn(),
      setOwnProfileTab,
      setViewedUserId: jest.fn(),
      setViewedUserSlug: jest.fn(),
      setViewedUserSummary: jest.fn(),
    }),
  );
  return { ...hook, nastavZvyraznenie, setActiveModule, setOwnProfileTab };
}

/** Refresh stránky: nový dokument, `sessionStorage` ostáva, adresu drží prehliadač. */
function znovuNacitajStranku(activeModule: 'profile' | 'user-profile') {
  __resetHighlightDocumentEntryForTests();
  replaceMock.mockClear();
  searchParams = new URLSearchParams(window.location.search);
  return renderHook(() => useDashboardHighlighting({ activeModule }));
}

beforeEach(() => {
  __resetHighlightDocumentEntryForTests();
  replaceMock.mockClear();
  searchParams = new URLSearchParams();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, '', '/dashboard');
});

describe('kontrola postupu: bez vynulovania sa zálohované zvýraznenie po refreshi vráti', () => {
  it('záloha z navigácie so zvýraznením obnoví kartu aj pri adrese bez parametra', () => {
    const { unmount } = namontujUdalostiProfilu();
    odosli('goToUserProfile', { identifier: 'jana', highlightId: 7 });
    expect(zaloha().id).toBe('7');
    unmount();

    // Adresa o parameter prišla (napr. ho zrušil časovač), záloha ostala.
    window.history.replaceState(null, '', '/dashboard/users/jana');
    const { result } = znovuNacitajStranku('user-profile');

    expect(result.current.highlightedSkillId).toBe(7);
    expect(replaceMock).toHaveBeenCalledWith('/dashboard/users/jana?highlight=7');
  });
});

describe('goToUserProfile', () => {
  it('bez zvýraznenia zmaže zálohu a po refreshi sa staré zvýraznenie nevráti', () => {
    const { unmount } = namontujUdalostiProfilu();
    odosli('goToUserProfile', { identifier: 'jana', highlightId: 7 });
    expect(zaloha().id).toBe('7');

    odosli('goToUserProfile', { identifier: 'jana' });

    expect(zaloha()).toEqual({ id: null, cas: null });
    unmount();

    const { result } = znovuNacitajStranku('user-profile');
    expect(adresa()).toBe('/dashboard/users/jana');
    expect(result.current.highlightedSkillId).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('s novým zvýraznením prepíše zálohu a navigácia ostane na profile s parametrom', () => {
    const { nastavZvyraznenie, setActiveModule } = namontujUdalostiProfilu();
    odosli('goToUserProfile', { identifier: 'jana', highlightId: 7 });

    odosli('goToUserProfile', { identifier: 'jana', highlightId: 9 });

    expect(zaloha().id).toBe('9');
    expect(adresa()).toBe('/dashboard/users/jana?highlight=9');
    expect(setActiveModule).toHaveBeenLastCalledWith('user-profile');
    expect(nastavZvyraznenie).toHaveBeenLastCalledWith(9);
  });

  it('bez zvýraznenia aj naďalej otvorí profil: modul, adresa a vynulovanie stavu', () => {
    const { nastavZvyraznenie, setActiveModule } = namontujUdalostiProfilu();

    odosli('goToUserProfile', { identifier: 'jana' });

    expect(setActiveModule).toHaveBeenLastCalledWith('user-profile');
    expect(nastavZvyraznenie).toHaveBeenLastCalledWith(null);
    expect(adresa()).toBe('/dashboard/users/jana');
  });
});

describe('goToMyProfile', () => {
  it('bez zvýraznenia zmaže zálohu a po refreshi sa staré zvýraznenie nevráti', () => {
    const { unmount } = namontujUdalostiProfilu();
    odosli('goToMyProfile', { highlightId: 7 });
    expect(zaloha().id).toBe('7');

    odosli('goToMyProfile');

    expect(zaloha()).toEqual({ id: null, cas: null });
    unmount();

    const { result } = znovuNacitajStranku('profile');
    expect(adresa()).toBe('/dashboard/profile');
    expect(result.current.highlightedSkillId).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('s novým zvýraznením prepíše zálohu a navigácia ostane na vlastnom profile s parametrom', () => {
    const { nastavZvyraznenie, setActiveModule } = namontujUdalostiProfilu();
    odosli('goToMyProfile', { highlightId: 7 });

    odosli('goToMyProfile', { highlightId: 9 });

    expect(zaloha().id).toBe('9');
    expect(adresa()).toBe('/dashboard/profile?highlight=9');
    expect(setActiveModule).toHaveBeenLastCalledWith('profile');
    expect(nastavZvyraznenie).toHaveBeenLastCalledWith(9);
  });
});

describe('sprievodca: otvorenie vlastného profilu', () => {
  it('zmaže zálohu a po refreshi sa staré zvýraznenie nevráti', () => {
    sessionStorage.setItem(ID_KEY, '7');
    sessionStorage.setItem(TIME_KEY, String(Date.now()));
    const { result, unmount } = namontujSprievodcu();

    result.current.handleDesktopOnboardingProfileOpen();

    expect(zaloha()).toEqual({ id: null, cas: null });
    unmount();

    const znovu = znovuNacitajStranku('profile');
    expect(adresa()).toBe('/dashboard/profile');
    expect(znovu.result.current.highlightedSkillId).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('sprievodca naďalej otvorí vlastný profil na ponukách', () => {
    const { result, nastavZvyraznenie, setActiveModule, setOwnProfileTab } = namontujSprievodcu();

    result.current.handleDesktopOnboardingProfileOpen();

    expect(setOwnProfileTab).toHaveBeenCalledWith('offers');
    expect(setActiveModule).toHaveBeenCalledWith('profile');
    expect(nastavZvyraznenie).toHaveBeenCalledWith(null);
    expect(localStorage.getItem('activeModule')).toBe('profile');
    expect(adresa()).toBe('/dashboard/profile');
  });
});
