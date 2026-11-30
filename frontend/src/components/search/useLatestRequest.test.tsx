import { renderHook } from '@testing-library/react';
import { useLatestRequest } from './useLatestRequest';

/**
 * Nález 388, tretie kolo kontroly Rabbitom na PR #351: poradové číslo požiadavky. Zápis do stavu smie urobiť len posledná
 * spustená požiadavka a len kým je stránka zobrazená.
 */

describe('poradové číslo požiadavky', () => {
  it('jediná spustená požiadavka je aktuálna', () => {
    const { result } = renderHook(() => useLatestRequest());

    const isCurrent = result.current();

    expect(isCurrent()).toBe(true);
  });

  it('nová požiadavka zneplatní všetky predošlé a ostane aktuálna len posledná', () => {
    const { result } = renderHook(() => useLatestRequest());

    const prva = result.current();
    const druha = result.current();
    const tretia = result.current();

    expect(prva()).toBe(false);
    expect(druha()).toBe(false);
    expect(tretia()).toBe(true);
  });

  it('po odmontovaní stránky už žiadna požiadavka nie je aktuálna', () => {
    const { result, unmount } = renderHook(() => useLatestRequest());
    const rozbehnuta = result.current();

    unmount();

    expect(rozbehnuta()).toBe(false);
  });

  it('funkcia na spustenie požiadavky ostáva medzi vykresleniami tá istá, aby nespúšťala efekty', () => {
    const { result, rerender } = renderHook(() => useLatestRequest());
    const pred = result.current;

    rerender();

    expect(result.current).toBe(pred);
  });

  it('dva nezávislé hooky sa neovplyvňujú', () => {
    const { result } = renderHook(() => ({ ponuky: useLatestRequest(), vsetko: useLatestRequest() }));

    const ponuky = result.current.ponuky();
    const vsetko = result.current.vsetko();
    result.current.vsetko();

    expect(ponuky()).toBe(true);
    expect(vsetko()).toBe(false);
  });
});
