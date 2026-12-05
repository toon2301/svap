/**
 * Oznámenia na mobile nezachytávajú ťuknutia (nález 405, rozhodnutie R104 B).
 *
 * Oznámenie sa na mobile zobrazuje cez celú šírku hore a prekrýva hlavičku okien na celú obrazovku (tlačidlá ← a ✓),
 * takže ťuknutie na tlačidlo pod ním zachytilo oznámenie (audit K72 a K73 v Chromiu). Existujúce testy
 * `Providers.test.tsx` mockujú Toaster a kontrolujú len jeho vstupy; tento test používa skutočný `react-hot-toast` a
 * kontroluje inline štýl vykresleného panela oznámenia pre všetky štyri typy (`toast`, `success`, `error`, `loading`).
 */
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';

jest.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockUseIsMobileState = jest.fn();
jest.mock('@/hooks/useIsMobile', () => ({
  useIsMobileState: () => mockUseIsMobileState(),
}));

import { Providers } from '../providers';

type Vyvolanie = (text: string) => string;

/** Štyri typy oznámení, ktoré aplikácia vyvoláva (`toast.custom` sa v kóde nepoužíva). */
const TYPY_OZNAMENI: Array<[string, Vyvolanie]> = [
  ['obyčajné oznámenie', (text) => toast(text)],
  ['úspech', (text) => toast.success(text)],
  ['chyba', (text) => toast.error(text)],
  ['načítavanie', (text) => toast.loading(text)],
];

async function vykresliProvidery() {
  await act(async () => {
    render(
      <Providers>
        <div />
      </Providers>,
    );
  });
}

/** Vyvolá oznámenie a vráti jeho panel: rodič prvku s `role="status"`, na ktorom `react-hot-toast` drží inline štýl. */
async function vyvolajOznamenie(vyvolanie: Vyvolanie): Promise<HTMLElement> {
  await act(async () => {
    vyvolanie('Text oznámenia');
  });
  const sprava = screen.getByText('Text oznámenia');
  const panel = sprava.closest('[role="status"]')?.parentElement;
  if (!panel) throw new Error('Panel oznámenia sa nenašiel');
  return panel;
}

describe('Providers: oznámenie na mobile nezachytáva ťuknutia (R104 B)', () => {
  beforeEach(() => {
    mockUseIsMobileState.mockReset();
  });

  afterEach(() => {
    act(() => {
      toast.remove();
    });
  });

  it.each(TYPY_OZNAMENI)('mobil: %s má v inline štýle pointer-events none', async (_nazov, vyvolanie) => {
    mockUseIsMobileState.mockReturnValue({ isMobile: true, isResolved: true });
    await vykresliProvidery();

    const panel = await vyvolajOznamenie(vyvolanie);

    expect(panel.style.pointerEvents).toBe('none');
  });

  it.each(TYPY_OZNAMENI)('počítač: %s nemá pointer-events nastavené', async (_nazov, vyvolanie) => {
    mockUseIsMobileState.mockReturnValue({ isMobile: false, isResolved: true });
    await vykresliProvidery();

    const panel = await vyvolajOznamenie(vyvolanie);

    expect(panel.style.pointerEvents).toBe('');
  });

  it.each(TYPY_OZNAMENI)('pred rozlíšením viewportu (isResolved=false): %s nemá pointer-events nastavené', async (_nazov, vyvolanie) => {
    mockUseIsMobileState.mockReturnValue({ isMobile: true, isResolved: false });
    await vykresliProvidery();

    const panel = await vyvolajOznamenie(vyvolanie);

    expect(panel.style.pointerEvents).toBe('');
  });

  it('mobil: vzhľad oznámenia sa nezmenil, mení sa len zachytávanie ťuknutí', async () => {
    mockUseIsMobileState.mockReturnValue({ isMobile: true, isResolved: true });
    await vykresliProvidery();

    const panel = await vyvolajOznamenie((text) => toast.error(text));

    expect(panel.style.width).toBe('100%');
    expect(panel.style.maxWidth).toBe('calc(100vw - 24px)');
    expect(panel.style.borderRadius).toBe('16px');
    expect(panel.style.padding).toBe('16px 20px');
  });
});
