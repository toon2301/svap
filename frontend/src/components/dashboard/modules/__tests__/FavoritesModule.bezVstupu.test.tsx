/**
 * Obľúbené bez vstupnej animácie (nález 287, pokus podľa R28, K101).
 *
 * Modul sa pri každom otvorení vyfadoval z priehľadnosti 0; majiteľ na iPhone overí, či je to príčina preblikov.
 * Test beží so skutočným `framer-motion` (globálny mock ho nahrádza obyčajným `div`), aby si animácie všimol.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import FavoritesModule from '../FavoritesModule';
import { fetchFavoriteUsers } from '../favoritesApi';

jest.unmock('framer-motion');

jest.mock('../favoritesApi', () => ({
  __esModule: true,
  fetchFavoriteUsers: jest.fn(),
  setFavoriteUserState: jest.fn(),
}));

describe('Obľúbené bez vstupnej animácie', () => {
  it('nadpis aj karty sú hneď viditeľné, nevyfadujú sa z priehľadnosti 0', async () => {
    (fetchFavoriteUsers as jest.Mock).mockResolvedValue([
      { id: 1, display_name: 'Ukážka Prvá', avatar_url: null },
      { id: 2, display_name: 'Ukážka Druhá', avatar_url: null },
    ]);

    const { container } = render(<FavoritesModule />);
    await screen.findAllByText('Ukážka Druhá');

    const koren = container.firstElementChild as HTMLElement;
    const karty = container.querySelectorAll('.rounded-xl.border');
    expect(karty).toHaveLength(2);
    for (const prvok of [koren, ...karty]) {
      expect(prvok).not.toHaveAttribute('style');
    }
  });
});
