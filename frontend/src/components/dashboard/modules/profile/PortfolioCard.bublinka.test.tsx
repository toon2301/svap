/**
 * Bublinka s lajkmi na karte portfólia (nález 262, krok A3) pod skutočným `LanguageProvider`, so skutočným
 * `LikersHeartButton`, `LikersDialog` a `likersApi`; mockuje sa len sieťový klient a obrázok. Globálny mock jazyka v
 * `jest.setup.js` vracia vždy slovenský záložný text, preto sa texty v slovenčine aj angličtine čítajú zo skutočného
 * poskytovateľa. Overuje sa, kedy sa bublinka ukáže (aspoň jeden lajk a zapnuté lajky), poloha vo veľkej a v malej karte,
 * skrátenie názvu trojbodkou len pri bublinke, poradie tlačidiel v karte (E2E berie prvé tlačidlo ako detail), že ťuk
 * neotvorí detail ani nezmení lajk, a že lajk a zdieľanie fungujú ako doteraz.
 */
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { PortfolioCard } from './PortfolioCard';
import type { PortfolioItem } from './portfolioTypes';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

const mockGet = jest.fn();

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: {
    feed: {
      postLikers: (id: number) => `/auth/feed/posts/${id}/likes/`,
      postCommentLikers: (postId: number, commentId: number) =>
        `/auth/feed/posts/${postId}/comments/${commentId}/likes/`,
    },
  },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

jest.mock('../shared/BlurredContainImage', () => ({
  __esModule: true,
  default: () => <div data-testid="cover" />,
}));

type Jazyk = 'sk' | 'en';

/** Očakávané texty sú zapísané výslovne pre každý jazyk. */
const TEXTY: Record<Jazyk, { nazov: (pocet: number) => string; lajk: (pocet: number) => string }> = {
  sk: { nazov: (pocet) => `Páči sa im to: ${pocet}`, lajk: (pocet) => `Páči sa mi to (${pocet})` },
  en: { nazov: (pocet) => `Liked by: ${pocet}`, lajk: (pocet) => `Like (${pocet})` },
};

const NAZOV = 'Veľmi dlhý názov položky portfólia, ktorý sa nezmestí na jeden riadok';

function polozka(prepis: Partial<PortfolioItem> = {}): PortfolioItem {
  return {
    id: 9,
    title: NAZOV,
    category: 'remeslo',
    sort_order: 1,
    cover_image: { id: 1, thumbnail_url: 'https://cdn.test/a.webp' },
    likes_count: 3,
    is_liked_by_me: false,
    ...prepis,
  };
}

function liker(id: number, meno: string) {
  return { id, display_name: meno, slug: `u${id}`, user_type: 'individual', avatar_url: null };
}

type CardProps = Partial<React.ComponentProps<typeof PortfolioCard>>;

/** Vykreslí kartu pod skutočným poskytovateľom jazyka, bez geolokácie zo siete; lajk je predvolene zapnutý. */
function vykresli(jazyk: Jazyk, props: CardProps = {}) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const karta = (nove: CardProps) => (
    <LanguageProvider>
      <PortfolioCard
        item={polozka()}
        categoryLabel="Remeslo"
        onClick={() => undefined}
        onToggleLike={() => undefined}
        {...nove}
      />
    </LanguageProvider>
  );
  const vysledok = render(karta(props));
  return { ...vysledok, prekresli: (nove: CardProps) => vysledok.rerender(karta(nove)) };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each<Jazyk>(['sk', 'en'])('Karta portfólia: bublinka s lajkmi (%s)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it.each<[string, boolean, string, string, string]>([
    ['veľká karta', true, 'portfolio-featured-card', 'bottom-4', 'truncate pr-7'],
    ['malá karta', false, 'portfolio-grid-card', 'bottom-[11px]', 'truncate pr-8'],
  ])('%s s lajkmi: bublinka je v karte vpravo dole a názov sa skráti trojbodkou', (_nazov, featured, testid, dole, nazovTriedy) => {
    vykresli(jazyk, { featured, item: polozka({ likes_count: 4 }) });

    const karta = screen.getByTestId(testid);
    const bublinka = within(karta).getByRole('button', { name: texty.nazov(4) });
    // Pravý okraj kruhu (28 px v cieli 32 px) je 12 px od okraja karty, teda presne pod lajkom hore (`right-3`).
    expect(bublinka).toHaveClass('absolute', 'right-2.5', 'z-10', dole);
    const nadpis = within(karta).getByRole('heading', { level: 3 });
    nazovTriedy.split(' ').forEach((trieda) => expect(nadpis).toHaveClass(trieda));
  });

  it('bez lajkov bublinka nie je a názov má celú šírku (bez skrátenia)', () => {
    vykresli(jazyk, { item: polozka({ likes_count: 0 }) });

    expect(screen.queryByRole('button', { name: new RegExp(`^${texty.nazov(0).split(':')[0]}`) })).not.toBeInTheDocument();
    const nadpis = screen.getByRole('heading', { level: 3 });
    expect(nadpis).not.toHaveClass('truncate');
    expect(nadpis.className).not.toMatch(/\bpr-\d/);
  });

  it('lajk a zdieľanie fungujú ako doteraz: názov lajku ostáva, bublinka ho nezdvojí', async () => {
    const onToggleLike = jest.fn();
    const onShareToBoard = jest.fn();
    vykresli(jazyk, { item: polozka({ likes_count: 2 }), onToggleLike, onShareToBoard });

    await userEvent.click(screen.getByRole('button', { name: texty.lajk(2) }));
    await userEvent.click(screen.getByTestId('portfolio-share-button'));

    expect(onToggleLike).toHaveBeenCalledTimes(1);
    expect(onShareToBoard).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button', { name: new RegExp(texty.lajk(2).replace(/[()]/g, '\\$&')) })).toHaveLength(1);
  });
});

describe('Karta portfólia: kedy sa bublinka ukáže', () => {
  it.each<[string, Partial<PortfolioItem>]>([
    ['chýbajúci počet', { likes_count: undefined }],
    ['záporný počet', { likes_count: -4 }],
    ['nečíselný počet', { likes_count: Number.NaN }],
    ['počet 0,4', { likes_count: 0.4 }],
    ['ID nula', { id: 0 }],
    ['záporné ID', { id: -3 }],
  ])('%s: bublinka nie je a názov sa neskracuje', (_nazov, prepis) => {
    vykresli('sk', { item: polozka(prepis) });

    expect(screen.queryByRole('button', { name: /^Páči sa im to/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).not.toHaveClass('truncate');
  });

  it('bez tlačidla lajku (režim radenia, mriežka bez akcií) nie je bublinka ani pri lajkoch, názov sa neskracuje', () => {
    vykresli('sk', { item: polozka({ likes_count: 5 }), onToggleLike: undefined, onShareToBoard: undefined });

    expect(screen.queryByRole('button', { name: /^Páči sa im to/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).not.toHaveClass('truncate');
  });

  it('karta bez detailu (bez onClick) ukáže bublinku tiež', () => {
    vykresli('sk', { item: polozka({ likes_count: 2 }), onClick: undefined });

    expect(screen.getByRole('button', { name: 'Páči sa im to: 2' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('truncate');
  });

  it('prekreslenie z 0 na 1 lajk bublinku pridá a z 1 na 0 odoberie aj skrátenie názvu', () => {
    const { prekresli } = vykresli('sk', { item: polozka({ likes_count: 0 }) });
    expect(screen.queryByRole('button', { name: /^Páči sa im to/ })).not.toBeInTheDocument();

    prekresli({ item: polozka({ likes_count: 1 }) });
    expect(screen.getByRole('button', { name: 'Páči sa im to: 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('truncate');

    prekresli({ item: polozka({ likes_count: 0 }) });
    expect(screen.queryByRole('button', { name: /^Páči sa im to/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).not.toHaveClass('truncate');
  });
});

describe('Karta portfólia: poradie tlačidiel a klikanie na bublinku', () => {
  it('prvé tlačidlo v karte je tlačidlo detailu a bublinka je v DOM posledná (E2E berie `button` first() ako detail)', () => {
    vykresli('sk', { item: polozka({ likes_count: 3 }), onShareToBoard: () => undefined });

    const tlacidla = within(screen.getByTestId('portfolio-grid-card')).getAllByRole('button');
    expect(tlacidla[0]).toHaveAttribute('aria-label', NAZOV);
    expect(tlacidla[tlacidla.length - 1]).toHaveAttribute('aria-label', 'Páči sa im to: 3');
  });

  it('ťuk na bublinku otvorí zoznam portfólia, neotvorí detail a nezmení lajk', async () => {
    mockGet.mockResolvedValue({ data: { results: [liker(1, 'Jana')], next: null, previous: null } });
    const onClick = jest.fn();
    const onToggleLike = jest.fn();
    vykresli('sk', { item: polozka({ id: 9, likes_count: 1 }), onClick, onToggleLike });

    await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));

    expect(await screen.findByText('Jana')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/portfolio/9/likes/?page_size=20');
    expect(onClick).not.toHaveBeenCalled();
    expect(onToggleLike).not.toHaveBeenCalled();
  });
});
