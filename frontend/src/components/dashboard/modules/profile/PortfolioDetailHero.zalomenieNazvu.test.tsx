/**
 * Zalomenie dlhého názvu v detaile portfólia (nález 428): nadpis má triedu na zalomenie vrátane dlhých slov bez
 * medzier (`break-words`), tlačidlo lajku ostáva `shrink-0` na svojom mieste. Mockuje sa len obrázok (mimo rozsahu).
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PortfolioDetailHero } from './PortfolioDetailHero';
import type { PortfolioItem } from './portfolioTypes';
import { LanguageProvider } from '@/contexts/LanguageContext';

jest.unmock('@/contexts/LanguageContext');

jest.mock('../shared/BlurredContainImage', () => ({
  __esModule: true,
  default: () => <div data-testid="cover" />,
}));

const DLHE_SLOVO_BEZ_MEDZIER =
  'Pozastovatelnopodnikatelskoremeselnickoinstalaterskoelektrikarskopanelakovarenovacnarobotickainternetovoprogramatorska';

function polozka(prepis: Partial<PortfolioItem> = {}): PortfolioItem {
  return {
    id: 1,
    title: DLHE_SLOVO_BEZ_MEDZIER,
    category: 'remeslo',
    sort_order: 1,
    likes_count: 2,
    is_liked_by_me: false,
    ...prepis,
  };
}

function vykresli(prepis: Partial<PortfolioItem> = {}) {
  return render(
    <LanguageProvider>
      <PortfolioDetailHero
        item={polozka(prepis)}
        categoryLabel="Remeslo"
        onOpenImage={jest.fn()}
        onToggleLike={jest.fn()}
      />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  // Slovenčina je predvolená pre túto sadu testov (ako ProfileLikersBubble.test.tsx).
  localStorage.setItem('appLocale', 'sk');
});

describe('PortfolioDetailHero – zalomenie dlhého názvu (nález 428)', () => {
  it('nadpis má triedu na zalomenie dlhých slov bez medzier', () => {
    vykresli();

    const nadpis = screen.getByRole('heading', { level: 1 });
    expect(nadpis).toHaveClass('break-words');
    expect(nadpis).toHaveTextContent(DLHE_SLOVO_BEZ_MEDZIER);
  });

  it('tlačidlo lajku ostáva shrink-0 (poloha sa nemení)', () => {
    vykresli();

    const tlacidloLajku = screen.getByRole('button', { name: /Páči sa mi to/i });
    expect(tlacidloLajku).toHaveClass('shrink-0');
  });

  it('krátky názov sa zobrazí bez zmeny (bez regresie)', () => {
    vykresli({ title: 'Krátky názov' });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Krátky názov');
  });
});
