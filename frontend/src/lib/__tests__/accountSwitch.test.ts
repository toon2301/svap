/** Zmena účtu pod rozbehnutou stránkou: účet stránky, záznam zobrazeného účtu a jeho sledovanie (nález 480). */

import { reloadPage } from '@/lib/reloadPage';

import { getPageAccountId, isShownAccountStale, trackShownAccount, watchShownAccount } from '../accountSwitch';

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));

const KEY = 'svaplyAccountIdV1';

describe('účet stránky a zobrazený účet v iných kartách', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    trackShownAccount(null);
  });

  it('zapíše účet a zmenu bez odhlásenia ohlási, stránke ostáva pôvodný', () => {
    expect(trackShownAccount(7)).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('7');
    expect(trackShownAccount(7)).toBe(false);

    expect(trackShownAccount(9)).toBe(true);
    expect(getPageAccountId()).toBe(7);
    expect(localStorage.getItem(KEY)).toBe('9');
  });

  it('po odhlásení prijme stránka nový účet bez načítania', () => {
    trackShownAccount(7);
    expect(trackShownAccount(null)).toBe(false);
    expect(trackShownAccount(9)).toBe(false);
    expect(getPageAccountId()).toBe(9);
  });

  it('rozpozná iný účet zapísaný inou kartou, bez záznamu alebo bez účtu stránky nič', () => {
    expect(isShownAccountStale()).toBe(false);
    trackShownAccount(7);
    expect(isShownAccountStale()).toBe(false);
    localStorage.removeItem(KEY);
    expect(isShownAccountStale()).toBe(false);
    localStorage.setItem(KEY, '9');
    expect(isShownAccountStale()).toBe(true);
    trackShownAccount(null);
    expect(isShownAccountStale()).toBe(false);
  });

  it.each([
    ['zmene úložiska', () => window.dispatchEvent(new StorageEvent('storage', { key: KEY }))],
    ['návrate z vyrovnávacej pamäte stránky', () => window.dispatchEvent(new Event('pageshow'))],
    ['zmene viditeľnosti karty', () => document.dispatchEvent(new Event('visibilitychange'))],
  ])('pri %s načíta stránku s iným účtom znova', (_nazov, trigger) => {
    trackShownAccount(7);
    const stop = watchShownAccount(() => false);
    localStorage.setItem(KEY, '9');

    trigger();

    expect(reloadPage).toHaveBeenCalledTimes(1);
    stop();
  });

  it('nenačíta pri rovnakom účte, pri odhlasovaní ani po ukončení sledovania', () => {
    let paused = false;
    trackShownAccount(7);
    const stop = watchShownAccount(() => paused);
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    localStorage.setItem(KEY, '9');
    paused = true;
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    paused = false;
    stop();
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    window.dispatchEvent(new Event('pageshow'));
    document.dispatchEvent(new Event('visibilitychange'));

    expect(reloadPage).not.toHaveBeenCalled();
  });
});
