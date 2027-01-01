/**
 * Kostra Správ má rovnaké prvky ako hlavička načítaného zoznamu (nález 284), inak riadky po načítaní poskočia.
 * Presné rozmery sa overujú v prehliadači; tu sa stráži, ktoré zástupky sa v ktorom variante kreslia.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ConversationsListSkeleton } from './ConversationsListSkeleton';

const tabs = () => screen.queryByTestId('conversation-skeleton-tabs');
const tlacidlo = () => screen.queryByTestId('conversation-skeleton-group-button');
const hladanie = () => screen.queryByTestId('conversation-skeleton-search');

describe('Kostra zoznamu správ', () => {
  it.each(['default', 'sidebar'] as const)(
    'vo variante %s má záložky, tlačidlo skupiny, vyhľadávanie a šesť riadkov',
    (variant) => {
      render(<ConversationsListSkeleton variant={variant} />);

      expect(tabs()).toBeInTheDocument();
      expect(tlacidlo()).toBeInTheDocument();
      expect(hladanie()).toBeInTheDocument();
      expect(screen.getAllByTestId('conversation-skeleton-row')).toHaveLength(6);
    },
  );

  it('v bočnom paneli (rail) tlačidlo skupiny nie je, lebo ho má hlavička panela', () => {
    render(<ConversationsListSkeleton variant="rail" />);

    expect(tabs()).toBeInTheDocument();
    expect(hladanie()).toBeInTheDocument();
    expect(tlacidlo()).not.toBeInTheDocument();
  });

  it('zástupka prepínača má na počítači rovnaké odsadenie ako zástupka vyhľadávania (nález 505)', () => {
    render(<ConversationsListSkeleton variant="rail" />);

    expect(tabs()?.className).not.toMatch(/(^|\s)(px|mx|pl|pr|ml|mr)-[1-9]/);
    expect(hladanie()?.className).not.toMatch(/(^|\s)(px|mx|pl|pr|ml|mr)-[1-9]/);
  });

  it('zástupky stoja pred riadkami v rovnakom poradí ako hlavička zoznamu', () => {
    render(<ConversationsListSkeleton />);

    const deti = Array.from(screen.getByTestId('conversations-list-skeleton').children).map(
      (prvok) => prvok.getAttribute('data-testid'),
    );
    expect(deti.slice(0, 4)).toEqual([
      'conversation-skeleton-tabs',
      'conversation-skeleton-group-button',
      'conversation-skeleton-search',
      'conversation-skeleton-row',
    ]);
  });
});
