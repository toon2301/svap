/**
 * Bublinka bez čísla pri položke portfólia (nález 262, krok A3) pod skutočným `LanguageProvider`, so skutočným
 * `LikersDialog`, `FeedLikersDialog` a `likersApi`; mockuje sa len sieťový klient. Globálny mock jazyka v `jest.setup.js`
 * vracia vždy slovenský záložný text, preto sa texty v slovenčine aj angličtine čítajú zo skutočného poskytovateľa a
 * očakávané znenia sú zapísané výslovne. Overuje sa názov tlačidla (nikdy „Páči sa mi to“, ktoré patrí lajku), že v
 * bublinke nie je číslo, nula lajkov a neplatné vstupy, otvorenie zoznamu zo správnej adresy, Enter, Tab, Escape a návrat
 * fokusu, že ťuk neotvorí kartu, preklik na profil, veta R56 pre skrytý zoznam a voliteľná ikona palca pri profile (R119 ii).
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { LikersHeartButton } from './LikersHeartButton';
import { LikersProfileOpenerProvider } from './LikersProfileOpenerContext';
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

type Jazyk = 'sk' | 'en';

/** Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu. */
const TEXTY: Record<
  Jazyk,
  { nazov: (pocet: number) => string; tooltip: string; lajk: string; skryty: string; zavriet: string }
> = {
  sk: {
    nazov: (pocet) => `Páči sa im to: ${pocet}`,
    tooltip: 'Páči sa im to',
    lajk: 'Páči sa mi to',
    skryty: 'Zoznam lajkujúcich nie je dostupný.',
    zavriet: 'Zavrieť',
  },
  en: {
    nazov: (pocet) => `Liked by: ${pocet}`,
    tooltip: 'Liked by',
    lajk: 'Like',
    skryty: 'The list of people who liked this is not available.',
    zavriet: 'Close',
  },
};

const SRDCE = 'path[d^="M20.84 4.61"]';

function liker(id: number, meno: string, slug: string | null = `u${id}`) {
  return { id, display_name: meno, slug, user_type: 'individual', avatar_url: null };
}

function stranka(ludia: ReturnType<typeof liker>[]) {
  return { data: { results: ludia, next: null, previous: null } };
}

type HeartProps = Partial<React.ComponentProps<typeof LikersHeartButton>>;

/** Vykreslí bublinku pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function vykresli(jazyk: Jazyk, props: HeartProps = {}, obal?: (deti: React.ReactNode) => React.ReactNode) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const bublinka = (nove: HeartProps) => {
    const vnutro = <LikersHeartButton kind="portfolio" id={42} count={3} {...nove} />;
    return <LanguageProvider>{obal ? obal(vnutro) : vnutro}</LanguageProvider>;
  };
  const vysledok = render(bublinka(props));
  return { ...vysledok, prekresli: (nove: HeartProps) => vysledok.rerender(bublinka(nove)) };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each<Jazyk>(['sk', 'en'])('Bublinka lajkov pri portfóliu (%s)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it('pri aspoň jednom lajku je jedno tlačidlo s názvom podľa jazyka a tooltipom bez počtu, nikdy s názvom lajku', () => {
    vykresli(jazyk, { count: 5 });

    const tlacidlo = screen.getByRole('button', { name: texty.nazov(5) });
    expect(tlacidlo).toHaveAttribute('title', texty.tooltip);
    expect(tlacidlo).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    // Tlačidlo lajku portfólia sa volá „Páči sa mi to (N)“ a má rovnaký tooltip: bublinka sa s ním nesmie zhodovať
    // (porovnáva sa celý začiatok názvu, lebo anglické „Like“ je začiatkom „Liked by“).
    expect(
      screen.queryByRole('button', { name: (nazov) => nazov.startsWith(`${texty.lajk} (`) }),
    ).not.toBeInTheDocument();
    expect(screen.queryByTitle(texty.lajk)).not.toBeInTheDocument();
  });

  it('bublinka nemá číslo ani text: v tlačidle je len srdiečko', () => {
    vykresli(jazyk, { count: 12 });

    const tlacidlo = screen.getByRole('button', { name: texty.nazov(12) });
    expect(tlacidlo.textContent).toBe('');
    expect(tlacidlo.querySelectorAll('svg')).toHaveLength(1);
    expect(tlacidlo.querySelector(SRDCE)).toBeInTheDocument();
  });

  it('ťuk otvorí zoznam portfólia zo správnej adresy a ukáže ľudí v poradí zo servera', async () => {
    mockGet.mockResolvedValue(stranka([liker(30, 'Tretia'), liker(10, 'Prvá')]));
    vykresli(jazyk, { count: 2, id: 42 });

    await userEvent.click(screen.getByRole('button', { name: texty.nazov(2) }));

    expect(await screen.findByText('Tretia')).toBeInTheDocument();
    expect(screen.getByText('Prvá')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/auth/portfolio/42/likes/?page_size=20');
  });

  it('Enter otvorí zoznam s fokusom v dialógu, Escape ho zavrie a vráti fokus na bublinku', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));
    vykresli(jazyk, { count: 1 });
    const tlacidlo = screen.getByRole('button', { name: texty.nazov(1) });

    tlacidlo.focus();
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByText('Jana')).toBeInTheDocument();

    // Prvé tlačidlo dostane fokus už pri otvorení, nie až po stlačení Tab.
    expect(screen.getByRole('button', { name: texty.zavriet })).toHaveFocus();

    // Escape vzniká vnútri dialógu: nič ho nesmie zastaviť skôr, než ho zachytí okno.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(tlacidlo).toHaveFocus();
  });

  it('skrytý zoznam: 404 aj prázdna odpoveď pri nenulovom počte ukážu vetu R56', async () => {
    mockGet.mockRejectedValue({ response: { status: 404 } });
    const prvy = vykresli(jazyk, { count: 4 });
    await userEvent.click(screen.getByRole('button', { name: texty.nazov(4) }));
    expect(await screen.findByTestId('feed-likers-unavailable')).toHaveTextContent(texty.skryty);
    prvy.unmount();

    mockGet.mockReset();
    mockGet.mockResolvedValue(stranka([]));
    vykresli(jazyk, { count: 4 });
    await userEvent.click(screen.getByRole('button', { name: texty.nazov(4) }));
    expect(await screen.findByTestId('feed-likers-unavailable')).toHaveTextContent(texty.skryty);
  });
});

describe('Bublinka lajkov pri portfóliu: nula lajkov a neplatné vstupy', () => {
  it.each<[string, number | null | undefined]>([
    ['chýbajúci počet', undefined],
    ['počet null', null],
    ['nula lajkov', 0],
    ['záporný počet', -10],
    ['nečíselný počet', Number.NaN],
    ['nekonečný počet', Number.POSITIVE_INFINITY],
    ['počet 0,4', 0.4],
  ])('%s: bublinka sa nevykreslí vôbec', (_nazov, pocet) => {
    const { container } = vykresli('sk', { count: pocet });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('desatinný počet sa zaokrúhli nadol', () => {
    vykresli('sk', { count: 3.9 });

    expect(screen.getByRole('button', { name: 'Páči sa im to: 3' })).toBeInTheDocument();
  });

  it.each<[string, number | null | undefined]>([
    ['chýbajúce ID', undefined],
    ['ID null', null],
    ['ID nula', 0],
    ['záporné ID', -3],
    ['desatinné ID', 1.5],
  ])('%s: bublinka sa nevykreslí a server sa nevolá', (_nazov, id) => {
    vykresli('sk', { id, count: 5 });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('prekreslenie so zmeneným počtom prepíše názov, z 1 na 0 bublinka zmizne a naopak sa objaví', () => {
    const { prekresli } = vykresli('sk', { count: 1 });
    expect(screen.getByRole('button', { name: 'Páči sa im to: 1' })).toBeInTheDocument();

    prekresli({ count: 7 });
    expect(screen.getByRole('button', { name: 'Páči sa im to: 7' })).toBeInTheDocument();

    prekresli({ count: 0 });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    prekresli({ count: 2 });
    expect(screen.getByRole('button', { name: 'Páči sa im to: 2' })).toBeInTheDocument();
  });
});

describe('Bublinka lajkov pri portfóliu: vzhľad podľa schválených návrhov (R51)', () => {
  it('dotykový cieľ 32 px s min-h-0 a polohou od volajúceho, vo vnútri kruh 28 px vo farbách bublinky pri ponuke', () => {
    vykresli('sk', { count: 5, className: 'absolute right-2.5 bottom-4' });

    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 5' });
    // `min-h-0`: globálne CSS dáva každému button výšku aspoň 36 px (v jsdom sa `globals.css` nenačíta).
    expect(tlacidlo).toHaveClass('h-8', 'w-8', 'min-h-0', 'rounded-full', 'absolute', 'right-2.5', 'bottom-4');
    const kruh = tlacidlo.querySelector('span')!;
    expect(kruh).toHaveAttribute('aria-hidden', 'true');
    expect(kruh).toHaveClass('h-7', 'w-7', 'rounded-full', 'border', 'border-violet-200', 'bg-violet-100');
    expect(kruh).toHaveClass('dark:border-transparent', 'dark:bg-[#343740]');
    expect(kruh).toHaveClass('text-purple-600', 'dark:text-purple-300');
  });

  it('srdiečko je plné, má 13 px a farbu preberá z kruhu', () => {
    vykresli('sk', { count: 5 });

    const srdce = document.querySelector(SRDCE)!.parentElement!;
    expect(srdce).toHaveAttribute('fill', 'currentColor');
    expect(srdce).toHaveClass('h-[13px]', 'w-[13px]');
  });

  it('icon="thumb" (profil, R119 ii) vykreslí ikonu palca namiesto srdca, rovnaký rozmer a kruh', () => {
    vykresli('sk', { kind: 'profile', count: 5, icon: 'thumb' });

    expect(document.querySelector(SRDCE)).toBeNull();
    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 5' });
    const kruh = tlacidlo.querySelector('span')!;
    expect(kruh.querySelector('svg')).toHaveClass('h-[13px]', 'w-[13px]');
  });
});

describe('Bublinka lajkov pri portfóliu: karta okolo bublinky sa po ťuku nespustí', () => {
  /** Klikateľná karta okolo bublinky, ako ju má položka portfólia (otvorí detail). */
  function Karta({ deti, naKlik }: { deti: React.ReactNode; naKlik: () => void }) {
    return (
      <div data-testid="karta" onClick={naKlik}>
        {deti}
      </div>
    );
  }

  it('ťuk na bublinku, klik v dialógu aj klik na jeho pozadie nespustia klik karty', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));
    const naKlik = jest.fn();
    vykresli('sk', { count: 1 }, (deti) => <Karta deti={deti} naKlik={naKlik} />);

    await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));
    expect(await screen.findByText('Jana')).toBeInTheDocument();
    expect(naKlik).not.toHaveBeenCalled();

    // Klik na pozadie zatvorí dialóg a nesmie sa preniesť na kartu.
    fireEvent.click(screen.getByTestId('feed-likers-dialog'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(naKlik).not.toHaveBeenCalled();

    // Klik na človeka v zozname ho tiež nesmie preniesť.
    await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));
    await userEvent.click(await screen.findByTestId('feed-liker-1'));
    expect(naKlik).not.toHaveBeenCalled();
  });
});

describe('Bublinka lajkov pri portfóliu: preklik na profil (R86 iii)', () => {
  it('bez poskytovateľa pošle okennú udalosť goToUserProfile so slugom a dialóg zavrie', async () => {
    mockGet.mockResolvedValue(stranka([liker(11, 'Jana', 'jana-novakova')]));
    const naUdalost = jest.fn();
    window.addEventListener('goToUserProfile', naUdalost);
    try {
      vykresli('sk', { count: 1 });
      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));
      await userEvent.click(await screen.findByTestId('feed-liker-11'));

      expect(naUdalost).toHaveBeenCalledTimes(1);
      expect((naUdalost.mock.calls[0][0] as CustomEvent).detail).toEqual({ identifier: 'jana-novakova' });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    } finally {
      window.removeEventListener('goToUserProfile', naUdalost);
    }
  });

  it('v okolí s poskytovateľom sa použije jeho funkcia a okenná udalosť sa neposiela', async () => {
    mockGet.mockResolvedValue(stranka([liker(11, 'Jana', 'jana-novakova')]));
    const otvor = jest.fn();
    const naUdalost = jest.fn();
    window.addEventListener('goToUserProfile', naUdalost);
    try {
      vykresli('sk', { count: 1 }, (deti) => (
        <LikersProfileOpenerProvider value={otvor}>{deti}</LikersProfileOpenerProvider>
      ));
      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));
      await userEvent.click(await screen.findByTestId('feed-liker-11'));

      expect(otvor).toHaveBeenCalledTimes(1);
      expect(otvor).toHaveBeenCalledWith('jana-novakova');
      expect(naUdalost).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('goToUserProfile', naUdalost);
    }
  });
});
