/**
 * Šípka späť v mobilnej konverzácii otvorenej zo zoznamu (nález 14).
 *
 * Predtým šípka pridala do histórie ďalší záznam so zoznamom, takže „Späť" po nej
 * vrátilo konverzáciu, ktorú používateľ práve opustil (slučka medzi zoznamom a
 * konverzáciou). Teraz konverzácia otvorená nad zoznamom nesie značku pôvodu
 * a šípka urobí skutočný krok späť; bez značky nahradí konverzáciu zoznamom.
 *
 * Testy bežia nad skutočnou históriou jsdom (nič sa nepodstrkuje): krok späť je
 * v jsdom asynchrónny, preto sa čaká na `popstate`.
 */

import { act, renderHook } from '@testing-library/react';
import {
  adoptMessagesProfileOrigin,
  openMessagesFromProfile,
  resetMessagesProfileOrigin,
} from '../../modules/messages/messagesProfileOrigin';
import { navigateMessagesUrl } from '../../modules/messages/messagesRouting';
import { useDashboardBackHandlers } from '../useDashboardBackHandlers';

const KEY = '__svaplyMessagesProfileOrigin';
const MARKER = { version: 1 };
const LIST = '/dashboard/messages';

type HookInput = Parameters<typeof useDashboardBackHandlers>[0];

const makeInput = (): HookInput => ({
  searchParams: new URLSearchParams(''),
  handleMobileBack: jest.fn(),
  handleNotificationNavigate: jest.fn(),
  selectedSkillsCategory: null,
  setActiveModule: jest.fn(),
  setActiveRightItem: jest.fn(),
  setIsMobileMenuOpen: jest.fn(),
  setIsRightSidebarOpen: jest.fn(),
});

/** Adresa, ktorú prehliadač práve ukazuje (cesta a parametre). */
const here = () => window.location.pathname + window.location.search;
const stateOf = () => window.history.state as Record<string, unknown> | null;

/** Čaká na `popstate`, ktorý v jsdom príde asynchrónne po `history.back()`. */
const waitForPopstate = () =>
  new Promise<void>((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true });
  });

/** Šípka späť v hornej lište mobilných Správ. */
const pressArrow = (input: HookInput = makeInput()) => {
  const mounted = renderHook(() => useDashboardBackHandlers(input));
  act(() => {
    mounted.result.current.handleMobileMessagesBack();
  });
  return mounted;
};

/** Používateľ je v zozname konverzácií, pred ním je dashboard. */
const startAtList = () => {
  window.history.replaceState(null, '', '/dashboard');
  window.history.pushState({ __NA: true }, '', LIST);
};

beforeEach(() => {
  resetMessagesProfileOrigin();
});

afterEach(() => {
  jest.restoreAllMocks();
  resetMessagesProfileOrigin();
});

describe('navigateMessagesUrl: značka pôvodu pri otvorení konverzácie nad zoznamom', () => {
  it.each([
    ['konverzácia', () => navigateMessagesUrl(9), `${LIST}?conversationId=9`],
    [
      'rozpísaná konverzácia s používateľom',
      () => navigateMessagesUrl(null, { targetUserId: 42 }),
      `${LIST}?targetUserId=42`,
    ],
  ])('zapíše do nového záznamu značku a nič iné: %s', (_nazov, otvor, adresa) => {
    startAtList();
    const pushState = jest.spyOn(window.history, 'pushState');

    otvor();

    expect(pushState).toHaveBeenCalledWith({ [KEY]: MARKER }, '', adresa);
    expect(here()).toBe(adresa);
    expect(Object.keys(stateOf() ?? {})).toEqual([KEY]);
  });

  it.each([
    ['z inej konverzácie', `${LIST}?conversationId=3`],
    ['z rozpísanej konverzácie', `${LIST}?targetUserId=3`],
    ['zo zoznamu s ďalším parametrom', `${LIST}?foo=1`],
    ['z dashboardu', '/dashboard'],
    ['z profilu', '/dashboard/users/jana'],
  ])('značku nezapíše, keď sa konverzácia otvára %s', (_nazov, odkial) => {
    window.history.replaceState(null, '', odkial);
    const pushState = jest.spyOn(window.history, 'pushState');

    navigateMessagesUrl(9);

    expect(pushState).toHaveBeenCalledWith(null, '', `${LIST}?conversationId=9`);
  });

  it('návrat na zoznam značku nenesie ani vtedy, keď sa píše zo zoznamu', () => {
    startAtList();
    const pushState = jest.spyOn(window.history, 'pushState');

    navigateMessagesUrl();

    expect(pushState).toHaveBeenCalledWith(null, '', LIST);
  });

  it('každý záznam dostane vlastný objekt značky (Next ho dopĺňa svojimi kľúčmi)', () => {
    startAtList();
    const pushState = jest.spyOn(window.history, 'pushState');

    navigateMessagesUrl(9);
    window.history.replaceState(null, '', LIST);
    navigateMessagesUrl(10);

    const first = pushState.mock.calls[0][0];
    const second = pushState.mock.calls[1][0];
    expect(first).toEqual({ [KEY]: MARKER });
    expect(second).toEqual({ [KEY]: MARKER });
    expect(first).not.toBe(second);
  });
});

describe('šípka späť v konverzácii otvorenej zo zoznamu', () => {
  it('urobí skutočný krok späť na zoznam: história nerastie a nič sa nepridá ani nenahradí', async () => {
    startAtList();
    navigateMessagesUrl(9);
    const length = window.history.length;
    const pushState = jest.spyOn(window.history, 'pushState');
    const replaceState = jest.spyOn(window.history, 'replaceState');
    const back = jest.spyOn(window.history, 'back');
    const popstate = waitForPopstate();

    pressArrow();
    await popstate;

    expect(here()).toBe(LIST);
    expect(window.history.length).toBe(length);
    expect(back).toHaveBeenCalledTimes(1);
    expect(pushState).not.toHaveBeenCalled();
    expect(replaceState).not.toHaveBeenCalled();
  });

  it('„Späť" po šípke už nevráti opustenú konverzáciu, ale stránku pred zoznamom', async () => {
    startAtList();
    navigateMessagesUrl(9);
    const arrived = waitForPopstate();
    pressArrow();
    await arrived;
    expect(here()).toBe(LIST);

    const next = waitForPopstate();
    window.history.back();
    await next;

    expect(here()).toBe('/dashboard');
  });

  it('druhé rýchle ťuknutie, kým krok späť neprebehol, nič nerobí (nevráti sa až za zoznam)', async () => {
    startAtList();
    navigateMessagesUrl(9);
    const back = jest.spyOn(window.history, 'back');
    const popstate = waitForPopstate();
    const input = makeInput();
    const mounted = renderHook(() => useDashboardBackHandlers(input));

    act(() => {
      mounted.result.current.handleMobileMessagesBack();
      mounted.result.current.handleMobileMessagesBack();
    });
    await popstate;
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(back).toHaveBeenCalledTimes(1);
    expect(here()).toBe(LIST);
  });

  it('po návrate na zoznam funguje otvorenie ďalšej konverzácie aj jej šípka, história stále nerastie', async () => {
    startAtList();
    navigateMessagesUrl(9);
    const length = window.history.length;

    const first = waitForPopstate();
    pressArrow();
    await first;
    expect(window.history.length).toBe(length);

    navigateMessagesUrl(10);
    expect(here()).toBe(`${LIST}?conversationId=10`);
    expect(window.history.length).toBe(length);
    expect(stateOf()?.[KEY]).toEqual(MARKER);

    const second = waitForPopstate();
    pressArrow();
    await second;

    expect(here()).toBe(LIST);
    expect(window.history.length).toBe(length);
  });

  it('značka prežije nahradenie záznamu pri prvej správe v rozpísanej konverzácii', async () => {
    startAtList();
    navigateMessagesUrl(null, { targetUserId: 42 });
    navigateMessagesUrl(9, { mode: 'replace' });
    expect(here()).toBe(`${LIST}?conversationId=9`);
    expect(stateOf()?.[KEY]).toEqual(MARKER);
    const popstate = waitForPopstate();

    pressArrow();
    await popstate;

    expect(here()).toBe(LIST);
  });

  it('nezmenené správanie: konverzácia z profilu vráti na ten profil', async () => {
    window.history.replaceState(null, '', '/dashboard/users/jana');
    openMessagesFromProfile(
      { push: (url) => window.history.pushState({ __NA: true }, '', url) },
      `${LIST}?targetUserId=42`,
    );
    adoptMessagesProfileOrigin();
    const popstate = waitForPopstate();

    pressArrow();
    await popstate;

    expect(here()).toBe('/dashboard/users/jana');
  });
});

describe('šípka späť v konverzácii bez značky pôvodu (notifikácia, žiadosť, odkaz)', () => {
  it('nahradí konverzáciu zoznamom: história nerastie a nič sa nepridá', () => {
    window.history.replaceState(null, '', '/dashboard');
    window.history.pushState({ __NA: true }, '', `${LIST}?conversationId=9`);
    const length = window.history.length;
    const pushState = jest.spyOn(window.history, 'pushState');
    const back = jest.spyOn(window.history, 'back');
    const replaceState = jest.spyOn(window.history, 'replaceState');
    const input = makeInput();

    pressArrow(input);

    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(replaceState).toHaveBeenCalledWith(null, '', LIST);
    expect(pushState).not.toHaveBeenCalled();
    expect(back).not.toHaveBeenCalled();
    expect(here()).toBe(LIST);
    expect(window.history.length).toBe(length);
    expect(input.setActiveModule).toHaveBeenCalledWith('messages');
    expect(input.setIsRightSidebarOpen).toHaveBeenCalledWith(false);
    expect(input.setActiveRightItem).toHaveBeenCalledWith('');
    expect(input.setIsMobileMenuOpen).toHaveBeenCalledWith(false);
  });

  it('„Späť" po šípke vedie na stránku pred konverzáciou, nie znova do konverzácie', async () => {
    window.history.replaceState(null, '', '/dashboard');
    window.history.pushState({ __NA: true }, '', `${LIST}?conversationId=9`);
    pressArrow();
    expect(here()).toBe(LIST);
    const popstate = waitForPopstate();

    window.history.back();
    await popstate;

    expect(here()).toBe('/dashboard');
  });
});

describe('šípka späť podľa toho, kde sa prehliadač práve nachádza', () => {
  it.each([
    ['konverzácia v dotaze', `${LIST}?conversationId=9`],
    ['rozpísaná konverzácia v dotaze', `${LIST}?targetUserId=42`],
    ['konverzácia v adrese', `${LIST}/9`],
  ])('v adrese Správ (%s) nahradí záznam zoznamom a história nerastie', (_nazov, odkial) => {
    window.history.replaceState(null, '', '/dashboard');
    window.history.pushState({ __NA: true }, '', odkial);
    const length = window.history.length;
    const pushState = jest.spyOn(window.history, 'pushState');
    const replaceState = jest.spyOn(window.history, 'replaceState');

    pressArrow();

    expect(replaceState).toHaveBeenCalledWith(null, '', LIST);
    expect(pushState).not.toHaveBeenCalled();
    expect(here()).toBe(LIST);
    expect(window.history.length).toBe(length);
  });

  it.each([
    ['dashboard', '/dashboard'],
    ['cudzí profil', '/dashboard/users/jana'],
    ['adresa, ktorá len začína ako Správy', `${LIST}-archiv`],
  ])('mimo Správ (%s) zapíše zoznam ako nový záznam, nič nenahradí', (_nazov, odkial) => {
    window.history.replaceState(null, '', odkial);
    const length = window.history.length;
    const pushState = jest.spyOn(window.history, 'pushState');
    const replaceState = jest.spyOn(window.history, 'replaceState');

    pressArrow();

    expect(pushState).toHaveBeenCalledWith(null, '', LIST);
    expect(replaceState).not.toHaveBeenCalled();
    expect(here()).toBe(LIST);
    expect(window.history.length).toBe(length + 1);
  });
});
