/**
 * Mobilný zoznam Nastavení a „Znížiť pohyb“ (nález 289).
 *
 * Bez nastavenia sa panel vysúva zľava nad stmaveným pozadím. S ním sa iba prelína a pozadie sa
 * nestmavuje. Test beží so skutočným `framer-motion`; nahrádza sa len zisťovanie nastavenia systému.
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AnimatePresence } from 'framer-motion';

import MobileSidebarDrawer from '../MobileSidebarDrawer';

let mockZnizenyPohyb = false;

jest.mock('framer-motion', () => ({
  ...jest.requireActual('framer-motion'),
  useReducedMotion: () => mockZnizenyPohyb,
}));

const onClose = jest.fn();

/** Panel zabalený tak, ako ho vykresľuje `Sidebar`. */
function Zoznam({ otvoreny }: { otvoreny: boolean }) {
  return (
    <AnimatePresence>
      {otvoreny && (
        <MobileSidebarDrawer onClose={onClose}>
          <p>obsah</p>
        </MobileSidebarDrawer>
      )}
    </AnimatePresence>
  );
}

const panel = () => screen.getByText('obsah').parentElement as HTMLElement;
const pozadie = () => panel().previousElementSibling as HTMLElement;

describe('Mobilný zoznam Nastavení', () => {
  beforeEach(() => {
    mockZnizenyPohyb = false;
    onClose.mockClear();
  });

  it('bez „Znížiť pohyb“ sa panel vysúva zľava a pozadie sa stmavuje', () => {
    render(<Zoznam otvoreny />);

    expect(panel().style.transform).toBe('translateX(-100%)');
    expect(panel().style.opacity).toBe('');
    expect(pozadie()).toHaveClass('bg-black', 'bg-opacity-50');
  });

  it('so „Znížiť pohyb“ sa panel iba vyfadí, bez posunu a bez stmavenia', async () => {
    mockZnizenyPohyb = true;
    render(<Zoznam otvoreny />);

    expect(panel().style.opacity).toBe('0');
    expect(panel().style.transform).toBe('');
    expect(pozadie()).not.toHaveClass('bg-black');
    await waitFor(() => expect(panel().style.opacity).toBe('1'));
    expect(panel().style.transform).toBe('');
  });

  it('so „Znížiť pohyb“ panel pri zatvorení postupne zmizne a až potom sa odstráni', async () => {
    mockZnizenyPohyb = true;
    const { rerender } = render(<Zoznam otvoreny />);
    await waitFor(() => expect(panel().style.opacity).toBe('1'));

    rerender(<Zoznam otvoreny={false} />);

    // Odchod sa animuje priehľadnosťou, obsah ešte chvíľu ostáva.
    expect(screen.getByText('obsah')).toBeInTheDocument();
    await waitFor(() => expect(Number(panel().style.opacity)).toBeLessThan(1));
    expect(panel().style.transform).toBe('');
    await waitFor(() => expect(screen.queryByText('obsah')).not.toBeInTheDocument());
  });

  it('ťuk na pozadie zoznam zatvorí', () => {
    render(<Zoznam otvoreny />);

    fireEvent.click(pozadie());

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
