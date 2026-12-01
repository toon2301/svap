/**
 * Odstránenie vlastného označenia z prehliadača fotky a mobilného detailu (nálezy 359 a 372, rozhodnutie R94).
 *
 * Označenie sa z obrazovky odstráni až po potvrdení serverom; po úspechu sa zavrie potvrdenie, ukáže hláška a zavolá sa
 * `onRemoved`. Pri chybe potvrdenie ostáva otvorené a ukáže sa chybová hláška. Druhé odstránenie počas prebiehajúceho prvého
 * server nevolá znova. Očakávané texty sú zapísané výslovne.
 */

import { act, renderHook } from '@testing-library/react';
import { removeOwnFeedPostTag } from '@/lib/feedApi';
import { useFeedOwnTagRemoval } from '../useFeedOwnTagRemoval';

jest.mock('@/lib/feedApi', () => ({
  removeOwnFeedPostTag: jest.fn(),
}));

const toastError = jest.fn();
const toastSuccess = jest.fn();
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    error: (...args: unknown[]) => toastError(...args),
    success: (...args: unknown[]) => toastSuccess(...args),
  },
}));

const mockedRemove = removeOwnFeedPostTag as jest.MockedFunction<typeof removeOwnFeedPostTag>;
const t = (_key: string, fallback?: string) => fallback ?? '';

function pripravHook() {
  const onRemoved = jest.fn();
  const hook = renderHook(() => useFeedOwnTagRemoval({ postId: 42, t, onRemoved }));
  return { ...hook, onRemoved };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('odstránenie vlastného označenia', () => {
  it('na začiatku je potvrdenie zavreté a nič sa neodstraňuje', () => {
    const { result } = pripravHook();

    expect(result.current.tagRemoveOpen).toBe(false);
    expect(result.current.removingTag).toBe(false);
  });

  it('potvrdenie sa dá otvoriť a zavrieť', () => {
    const { result } = pripravHook();

    act(() => result.current.setTagRemoveOpen(true));
    expect(result.current.tagRemoveOpen).toBe(true);
    act(() => result.current.setTagRemoveOpen(false));
    expect(result.current.tagRemoveOpen).toBe(false);
  });

  it('po úspechu zavolá server s číslom príspevku, zavrie potvrdenie, ukáže hlášku a zavolá `onRemoved`', async () => {
    mockedRemove.mockResolvedValue(undefined);
    const { result, onRemoved } = pripravHook();
    act(() => result.current.setTagRemoveOpen(true));

    await act(async () => {
      await result.current.handleRemoveOwnTag();
    });

    expect(mockedRemove).toHaveBeenCalledTimes(1);
    expect(mockedRemove).toHaveBeenCalledWith(42);
    expect(result.current.tagRemoveOpen).toBe(false);
    expect(toastSuccess).toHaveBeenCalledWith('Označenie bolo odstránené.');
    expect(onRemoved).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
  });

  it('pri chybe servera potvrdenie ostane otvorené, ukáže sa chybová hláška a `onRemoved` sa nezavolá', async () => {
    mockedRemove.mockRejectedValue(new Error('chyba'));
    const { result, onRemoved } = pripravHook();
    act(() => result.current.setTagRemoveOpen(true));

    await act(async () => {
      await result.current.handleRemoveOwnTag();
    });

    expect(result.current.tagRemoveOpen).toBe(true);
    expect(toastError).toHaveBeenCalledWith('Označenie sa nepodarilo odstrániť.');
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(onRemoved).not.toHaveBeenCalled();
  });

  it.each([403, 404, 410])('chyba %i ukáže neutrálnu hlášku o nedostupnom obsahu', async (stav) => {
    mockedRemove.mockRejectedValue({ response: { status: stav } });
    const { result } = pripravHook();

    await act(async () => {
      await result.current.handleRemoveOwnTag();
    });

    expect(toastError).toHaveBeenCalledWith('Na tento obsah momentálne nie je možné reagovať.');
  });

  it('počas volania servera je stav odstraňovania zapnutý a po úspechu vypnutý', async () => {
    let dokonci: () => void = () => undefined;
    mockedRemove.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          dokonci = resolve;
        }),
    );
    const { result } = pripravHook();

    let prebieha: Promise<void> = Promise.resolve();
    act(() => {
      prebieha = result.current.handleRemoveOwnTag();
    });
    expect(result.current.removingTag).toBe(true);

    await act(async () => {
      dokonci();
      await prebieha;
    });
    expect(result.current.removingTag).toBe(false);
  });

  it('po chybe sa stav odstraňovania vypne a odstránenie sa dá skúsiť znova', async () => {
    mockedRemove.mockRejectedValueOnce(new Error('chyba')).mockResolvedValueOnce(undefined);
    const { result, onRemoved } = pripravHook();

    await act(async () => {
      await result.current.handleRemoveOwnTag();
    });
    expect(result.current.removingTag).toBe(false);
    expect(onRemoved).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.handleRemoveOwnTag();
    });
    expect(mockedRemove).toHaveBeenCalledTimes(2);
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });

  it('druhé odstránenie počas prebiehajúceho prvého nezavolá server znova', async () => {
    let dokonci: () => void = () => undefined;
    mockedRemove.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          dokonci = resolve;
        }),
    );
    const { result, onRemoved } = pripravHook();

    let prve: Promise<void> = Promise.resolve();
    act(() => {
      prve = result.current.handleRemoveOwnTag();
    });
    await act(async () => {
      await result.current.handleRemoveOwnTag();
    });

    expect(mockedRemove).toHaveBeenCalledTimes(1);

    await act(async () => {
      dokonci();
      await prve;
    });
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });
});
