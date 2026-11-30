import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { FilterChips } from './FilterChips';

let mockQuery = '';

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(mockQuery),
  useRouter: () => ({ replace: jest.fn() }),
}));

/**
 * Hodnoty filtrov prichádzajú z adresy, takže môžu obsahovať aj znaky `$`. Pri dosadzovaní do prekladu sa nesmú vykladať ako
 * špeciálne vzory náhrady (`$&`, `$'`, `$$`), inak by štítok ukázal nesprávny text. Štítky mali pred prechodom na preklady text
 * skladaný šablónou, kde sa hodnota dosadzovala bez zmeny.
 */
describe('FilterChips: hodnoty so znakmi $ v štítkoch', () => {
  it.each([
    ['rating', '$&', 'Hodnotenie $&+'],
    ['rating', '$$', 'Hodnotenie $$+'],
    ['price_min', "a$'b", "Min cena a$'b€"],
    ['price_max', '$`x', 'Max cena $`x€'],
  ])('filter %s s hodnotou %s ukáže štítok %s bez zmeny', (param, value, expectedLabel) => {
    mockQuery = `${param}=${encodeURIComponent(value)}`;

    render(<FilterChips />);

    expect(screen.getByText(expectedLabel)).toBeInTheDocument();
  });

  it('popis tlačidla na odstránenie filtra obsahuje štítok bez zmeny aj so znakmi $', () => {
    mockQuery = `rating=${encodeURIComponent('$&')}`;

    render(<FilterChips />);

    expect(screen.getByRole('button', { name: 'Odstrániť filter Hodnotenie $&+' })).toBeInTheDocument();
  });
});
