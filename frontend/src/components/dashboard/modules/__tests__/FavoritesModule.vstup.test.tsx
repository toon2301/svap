/**
 * Vstupná animácia Obľúbených (nález 287, R166).
 *
 * Po pokuse bez animácie (K101) sa majiteľ rozhodol vrátiť ju. Test beží so skutočným `framer-motion`
 * (globálny mock ho nahrádza obyčajným `div`), aby animácie videl. Animačné hodiny riadi test sám
 * (`MotionGlobalConfig.useManualTiming`): kým ich neposunie, animácia stojí na začiatku bez ohľadu na to,
 * ako rýchly je stroj.
 */

import React from 'react';
import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MotionConfig, MotionGlobalConfig, frameData } from 'framer-motion';

import FavoritesModule from '../FavoritesModule';
import { fetchFavoriteUsers } from '../favoritesApi';

jest.unmock('framer-motion');

jest.mock('../favoritesApi', () => ({
  __esModule: true,
  fetchFavoriteUsers: jest.fn(),
  setFavoriteUserState: jest.fn(),
}));

const OBLUBENI = [
  { id: 1, display_name: 'Ukážka Prvá', avatar_url: null },
  { id: 2, display_name: 'Ukážka Druhá', avatar_url: null },
];

/** Pripraví odpoveď servera, ktorú test doručí až vo chvíli, keď chce vidieť karty. */
function odlozenaOdpoved() {
  let dorucit: () => Promise<void> = async () => undefined;
  (fetchFavoriteUsers as jest.Mock).mockImplementation(
    () =>
      new Promise((resolve) => {
        dorucit = () => act(async () => resolve(OBLUBENI));
      }),
  );
  return () => dorucit();
}

const karty = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('.rounded-xl.border'));

/** Nechá framer-motion spracovať dve snímky pri aktuálnom stave animačných hodín. */
const snimky = () =>
  act(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });

/** Posunie animačné hodiny o `ms` po 50 ms krokoch a po každom kroku nechá prebehnúť snímky. */
async function posunCas(ms: number) {
  for (let uplynulo = 0; uplynulo < ms; uplynulo += 50) {
    frameData.timestamp += 50;
    await snimky();
  }
}

/** Prvok je uprostred prelínania: už nie je neviditeľný a ešte nie je celý viditeľný. */
function ocakavajRozprelinany(prvok: HTMLElement) {
  expect(Number(prvok.style.opacity)).toBeGreaterThan(0);
  expect(Number(prvok.style.opacity)).toBeLessThan(1);
}

beforeEach(() => {
  MotionGlobalConfig.useManualTiming = true;
  // Hodiny len rastú; štart nesmie byť 0, lebo ten framer-motion berie ako „ešte nezačalo“.
  frameData.timestamp += 1000;
});

afterEach(() => {
  MotionGlobalConfig.useManualTiming = false;
});

describe('Vstupná animácia Obľúbených', () => {
  it('modul sa vyfadí zdola a karty sa vyfadia so zväčšením', async () => {
    const dorucit = odlozenaOdpoved();
    const { container } = render(<FavoritesModule />);
    const koren = container.firstElementChild as HTMLElement;

    await snimky();
    expect(koren.style.opacity).toBe('0');
    expect(koren.style.transform).toBe('translateY(20px)');

    await dorucit();
    await snimky();
    expect(karty(container)).toHaveLength(2);
    for (const karta of karty(container)) {
      expect(karta.style.opacity).toBe('0');
      expect(karta.style.transform).toBe('scale(0.98)');
    }

    // V polovici prelínania je všetko medzi začiatkom a cieľom: animácia beží v čase, neskočí.
    await posunCas(150);
    for (const prvok of [koren, ...karty(container)]) ocakavajRozprelinany(prvok);
    expect(koren.style.transform).toMatch(/^translateY\(.+px\)$/);
    expect(koren.style.transform).not.toBe('translateY(20px)');

    // Po dobehnutí animácie je všetko plne viditeľné a na svojom mieste.
    await posunCas(1000);
    for (const prvok of [koren, ...karty(container)]) {
      expect(prvok.style.opacity).toBe('1');
      expect(prvok.style.transform).toBe('none');
    }
  });

  it('so „Znížiť pohyb“ sa obsah len prelína, bez posunu a zväčšovania', async () => {
    const dorucit = odlozenaOdpoved();
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <FavoritesModule />
      </MotionConfig>,
    );
    const transformacie = new Set<string>();
    const pozorovatel = new MutationObserver((zmeny) => {
      zmeny.forEach((zmena) => transformacie.add((zmena.target as HTMLElement).style.transform));
    });
    pozorovatel.observe(container, { subtree: true, attributes: true, attributeFilter: ['style'] });

    await dorucit();
    await posunCas(150);
    expect(karty(container)).toHaveLength(2);
    // Prelínanie beží, ale posun a mierka sú už v cieli.
    for (const karta of karty(container)) {
      ocakavajRozprelinany(karta);
      expect(karta.style.transform).toBe('none');
    }

    await posunCas(1000);
    for (const karta of karty(container)) expect(karta.style.opacity).toBe('1');
    pozorovatel.disconnect();

    // Posun a mierka skočia rovno na cieľ: nikdy sa neobjaví medzihodnota.
    for (const hodnota of transformacie) {
      expect(['', 'none', 'translateY(20px)', 'scale(0.98)']).toContain(hodnota);
    }
    expect(transformacie).toContain('none');
  });
});
