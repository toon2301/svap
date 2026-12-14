/**
 * Bublinka „Páči sa mi to“ (nález 262, krok A2) pod skutočným `LanguageProvider`, so skutočným `LikersDialog`,
 * `FeedLikersDialog` a `likersApi`; mockuje sa len sieťový klient. Globálny mock jazyka v `jest.setup.js` vracia vždy
 * slovenský záložný text, preto sa texty v slovenčine aj angličtine čítajú zo skutočného poskytovateľa a očakávané
 * znenia sú zapísané výslovne. Overuje sa stavba pre E2E testy (text vo vlastnom `<span>`, riadok je jedno tlačidlo
 * s iným názvom než „Páči sa mi to“), nula lajkov a neplatné vstupy, otvorenie zoznamu zo správnej adresy, že ťuk
 * neotočí kartu ani neotvorí detail (ani klik na pozadie dialógu), Escape a návrat fokusu, preklik na profil (okenná
 * udalosť, alebo funkcia z okolia) a veta R56 pre skrytý zoznam.
 */
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { LikersBubble } from './LikersBubble';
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
const TEXTY: Record<Jazyk, { riadok: string; nazov: (pocet: number) => string; skryty: string }> = {
  sk: {
    riadok: 'Páči sa mi to',
    nazov: (pocet) => `Páči sa im to: ${pocet}`,
    skryty: 'Zoznam lajkujúcich nie je dostupný.',
  },
  en: {
    riadok: 'Likes',
    nazov: (pocet) => `Liked by: ${pocet}`,
    skryty: 'The list of people who liked this is not available.',
  },
};

const SRDCE = 'path[d^="M20.84 4.61"]';

function liker(id: number, meno: string, slug: string | null = `u${id}`) {
  return { id, display_name: meno, slug, user_type: 'individual', avatar_url: null };
}

function stranka(ludia: ReturnType<typeof liker>[]) {
  return { data: { results: ludia, next: null, previous: null } };
}

type BubbleProps = Partial<React.ComponentProps<typeof LikersBubble>>;

/** Vykreslí bublinku pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function vykresli(jazyk: Jazyk, props: BubbleProps = {}, obal?: (deti: React.ReactNode) => React.ReactNode) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const bublinka = (nove: BubbleProps) => {
    const vnutro = (
      <LikersBubble
        kind="offer"
        id={7}
        count={5}
        label={TEXTY[jazyk].riadok}
        numberLocale="sk-SK"
        variant="row"
        {...nove}
      />
    );
    return <LanguageProvider>{obal ? obal(vnutro) : vnutro}</LanguageProvider>;
  };
  const vysledok = render(bublinka(props));
  return { ...vysledok, prekresli: (nove: BubbleProps) => vysledok.rerender(bublinka(nove)) };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each<Jazyk>(['sk', 'en'])('Bublinka „Páči sa mi to“ (%s)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it('pri aspoň jednom lajku je riadok jedno tlačidlo s názvom podľa jazyka, nikdy s názvom textu riadku', () => {
    vykresli(jazyk, { count: 5 });

    expect(screen.getByRole('button', { name: texty.nazov(5) })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: texty.riadok })).not.toBeInTheDocument();
    expect(screen.queryByTitle(texty.riadok)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('stavba pre E2E: text je vo vlastnom span, rodič textu je tlačidlo, jedno srdiečko, posledný span je číslo', () => {
    const { container } = vykresli(jazyk, { count: 5 });

    const text = screen.getByText(texty.riadok, { exact: true });
    expect(text.tagName).toBe('SPAN');
    const riadok = text.parentElement!;
    expect(riadok.tagName).toBe('BUTTON');
    expect(container.querySelectorAll(SRDCE)).toHaveLength(1);
    expect(riadok.querySelectorAll(SRDCE)).toHaveLength(1);
    const spany = riadok.querySelectorAll('span');
    expect(spany[spany.length - 1].textContent).toMatch(/^\d[\d\s  ]*$/);
    // Vo vnútri riadku nie je ďalšie tlačidlo, odkaz ani prvok s tabindex (E2E `expectWatchLikeSummary`).
    expect(riadok.querySelector('button, a, [role="button"], [tabindex]')).toBeNull();
    expect(riadok.querySelector('[aria-pressed]')).toBeNull();
  });

  it('pri nule je riadok obyčajný div s bublinkou a po ťuku sa nič neotvorí ani nenačíta', async () => {
    const { container } = vykresli(jazyk, { count: 0 });

    const text = screen.getByText(texty.riadok, { exact: true });
    expect(text.parentElement!.tagName).toBe('DIV');
    expect(container.querySelectorAll(SRDCE)).toHaveLength(1);
    expect(text.parentElement).toHaveTextContent('0');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    await userEvent.click(text);
    await userEvent.click(text.nextElementSibling!);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('prekreslenie so zmeneným počtom prepíše číslo a názov, z 1 na 0 sa tlačidlo zmení na div a naopak', () => {
    const { prekresli } = vykresli(jazyk, { count: 1 });
    expect(screen.getByRole('button', { name: texty.nazov(1) })).toHaveTextContent('1');

    prekresli({ count: 12 });
    expect(screen.getByRole('button', { name: texty.nazov(12) })).toHaveTextContent('12');

    prekresli({ count: 0 });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText(texty.riadok, { exact: true }).parentElement).toHaveTextContent('0');

    prekresli({ count: 3 });
    expect(screen.getByRole('button', { name: texty.nazov(3) })).toBeInTheDocument();
  });

  it('ťuk na text aj na bublinku otvorí zoznam ponuky zo správnej adresy a ukáže ľudí v poradí zo servera', async () => {
    mockGet.mockResolvedValue(stranka([liker(30, 'Tretia'), liker(10, 'Prvá')]));
    vykresli(jazyk, { count: 2 });

    await userEvent.click(screen.getByText(texty.riadok, { exact: true }));

    expect(await screen.findByText('Tretia')).toBeInTheDocument();
    expect(screen.getByText('Prvá')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/auth/skills/7/likes/?page_size=20');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Bublinka (číslo so srdiečkom) otvára ten istý zoznam.
    mockGet.mockClear();
    mockGet.mockResolvedValue(stranka([liker(5, 'Piata')]));
    await userEvent.click(screen.getByRole('button').querySelector(SRDCE)!);
    expect(await screen.findByText('Piata')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/skills/7/likes/?page_size=20');
  });

  it('zoznam sa dá otvoriť klávesnicou (Enter) a po zatvorení Escapom sa fokus vráti na tlačidlo', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));
    vykresli(jazyk, { count: 1 });
    const tlacidlo = screen.getByRole('button', { name: texty.nazov(1) });

    tlacidlo.focus();
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByText('Jana')).toBeInTheDocument();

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

describe('Bublinka „Páči sa mi to“: neplatné vstupy', () => {
  it.each<[string, number | null | undefined]>([
    ['chýbajúci počet', undefined],
    ['počet null', null],
    ['záporný počet', -10],
    ['nečíselný počet', Number.NaN],
    ['nekonečný počet', Number.POSITIVE_INFINITY],
  ])('%s sa berie ako nula: bublinka s nulou, nič sa neotvorí', async (_nazov, pocet) => {
    vykresli('sk', { count: pocet });

    const text = screen.getByText('Páči sa mi to', { exact: true });
    expect(text.parentElement).toHaveTextContent('0');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    await userEvent.click(text);
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('desatinný počet sa zaokrúhli nadol, počet 0,4 je nula', () => {
    const { prekresli } = vykresli('sk', { count: 3.9 });
    expect(screen.getByRole('button', { name: 'Páči sa im to: 3' })).toBeInTheDocument();

    prekresli({ count: 0.4 });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each<[string, number | null | undefined]>([
    ['chýbajúce ID', undefined],
    ['ID null', null],
    ['ID nula', 0],
    ['záporné ID', -3],
    ['desatinné ID', 1.5],
  ])('%s: počet sa ukáže, no po ťuku sa nič neotvorí ani nevolá server', async (_nazov, id) => {
    vykresli('sk', { id, count: 5 });

    const text = screen.getByText('Páči sa mi to', { exact: true });
    expect(text.parentElement).toHaveTextContent('5');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    await userEvent.click(text);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it.each<['sk-SK' | 'en', string]>([
    ['sk-SK', '1 234'],
    ['en', '1,234'],
  ])('počet 1234 sa formátuje podľa jazyka formátu %s (%s)', (numberLocale, ocakavane) => {
    vykresli('sk', { count: 1234, numberLocale });

    const riadok = screen.getByRole('button', { name: 'Páči sa im to: 1234' });
    // Presný text vrátane pevnej medzery: `toHaveTextContent` by medzery zjednotil a rozdiel by neodhalil.
    expect(riadok.querySelector('span:last-of-type')!.textContent).toBe(ocakavane);
  });
});

describe('Bublinka „Páči sa mi to“: karta a detail sa po ťuku nespustia', () => {
  /** Klikateľná karta okolo bublinky, ako ju majú výsledky vyhľadávania a Nástenka. */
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

  it('pri nule klik na riadok nič neotvorí a nič nenačíta, no k karte sa dostane ako doteraz', async () => {
    const naKlik = jest.fn();
    vykresli('sk', { count: 0 }, (deti) => <Karta deti={deti} naKlik={naKlik} />);

    await userEvent.click(screen.getByText('Páči sa mi to', { exact: true }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
    expect(naKlik).toHaveBeenCalledTimes(1);
  });

  it('klávesy sa nezastavujú: Escape z tlačidla dôjde aj k poslucháčovi na okne', async () => {
    vykresli('sk', { count: 1 });
    const naOkne = jest.fn();
    window.addEventListener('keydown', naOkne);
    try {
      const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 1' });
      tlacidlo.focus();
      await userEvent.keyboard('{Escape}');
      expect(naOkne).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('keydown', naOkne);
    }
  });

  it('klávesy z dialógu sa nezastavujú: po Tabe sa fokus presunie do dialógu a Escape ho tam zavrie', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));
    vykresli('sk', { count: 1 });
    await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));
    expect(await screen.findByText('Jana')).toBeInTheDocument();

    // Fokus ostáva na tlačidle, kým používateľ nestlačí Tab; ten ho presunie na prvé tlačidlo dialógu (Zavrieť).
    await userEvent.keyboard('{Tab}');
    expect(screen.getByRole('button', { name: 'Zavrieť' })).toHaveFocus();

    // Escape teraz vzniká vnútri dialógu: obal v karte ho nesmie zastaviť, inak by okno Escape nezachytilo.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('Bublinka „Páči sa mi to“: preklik na profil (R86 iii)', () => {
  it('bez poskytovateľa pošle okennú udalosť goToUserProfile so slugom a dialóg zavrie', async () => {
    mockGet.mockResolvedValue(stranka([liker(11, 'Jana', 'jana-novakova'), liker(12, 'Peter', null)]));
    const naUdalost = jest.fn();
    window.addEventListener('goToUserProfile', naUdalost);
    try {
      vykresli('sk', { count: 2 });
      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 2' }));
      await userEvent.click(await screen.findByTestId('feed-liker-11'));

      expect(naUdalost).toHaveBeenCalledTimes(1);
      expect((naUdalost.mock.calls[0][0] as CustomEvent).detail).toEqual({ identifier: 'jana-novakova' });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      // Bez slugu sa použije číselné ID.
      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 2' }));
      await userEvent.click(await screen.findByTestId('feed-liker-12'));
      expect(naUdalost).toHaveBeenCalledTimes(2);
      expect((naUdalost.mock.calls[1][0] as CustomEvent).detail).toEqual({ identifier: '12' });
    } finally {
      window.removeEventListener('goToUserProfile', naUdalost);
    }
  });

  it('v okolí s poskytovateľom sa použije jeho funkcia a okenná udalosť sa neposiela', async () => {
    mockGet.mockResolvedValue(stranka([liker(11, 'Jana', 'jana-novakova')]));
    const otvorProfil = jest.fn();
    const naUdalost = jest.fn();
    window.addEventListener('goToUserProfile', naUdalost);
    try {
      vykresli('sk', { count: 1 }, (deti) => (
        <LikersProfileOpenerProvider value={otvorProfil}>{deti}</LikersProfileOpenerProvider>
      ));
      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 1' }));
      await userEvent.click(await screen.findByTestId('feed-liker-11'));

      expect(otvorProfil).toHaveBeenCalledTimes(1);
      expect(otvorProfil).toHaveBeenCalledWith('jana-novakova');
      expect(naUdalost).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    } finally {
      window.removeEventListener('goToUserProfile', naUdalost);
    }
  });
});

describe('Bublinka „Páči sa mi to“: vzhľad podľa schválených návrhov (R51, R56)', () => {
  it('počítačový riadok: bublinka 22 px vo farbách komentárovej bublinky, riadok sa nezväčší, číslo a text 14 px', () => {
    vykresli('sk', { count: 5, variant: 'row', className: 'mt-8 xl:mt-10' });

    const riadok = screen.getByRole('button', { name: 'Páči sa im to: 5' });
    expect(riadok).toHaveClass('flex', 'w-fit', 'items-center', 'gap-1.5', 'mt-8', 'xl:mt-10');
    const bublinka = riadok.querySelector('span:last-of-type')!;
    expect(bublinka).toHaveClass('h-[22px]', '-my-px', 'rounded-full', 'border', 'border-violet-200', 'bg-violet-100');
    expect(bublinka).toHaveClass('dark:border-transparent', 'dark:bg-[#343740]');
    expect(bublinka).toHaveClass('text-sm', 'font-bold', 'text-purple-900');
    const srdce = bublinka.querySelector('svg')!;
    expect(srdce).toHaveAttribute('fill', 'currentColor');
    expect(srdce).toHaveClass('h-4', 'w-4', 'text-purple-600', 'dark:text-purple-300');
    expect(within(riadok).getByText('Páči sa mi to')).toHaveClass('text-sm', 'font-semibold');
  });

  it('mobilný detail: väčšia bublinka 32 px s väčším číslom a srdiečkom a širším odstupom', () => {
    vykresli('sk', { count: 5, variant: 'sheet', className: 'mt-2 mb-2' });

    const riadok = screen.getByRole('button', { name: 'Páči sa im to: 5' });
    expect(riadok).toHaveClass('gap-3', 'mt-2', 'mb-2');
    const bublinka = riadok.querySelector('span:last-of-type')!;
    expect(bublinka).toHaveClass('h-8', 'gap-3', 'text-2xl', 'font-bold', 'rounded-full', 'bg-violet-100');
    expect(bublinka.querySelector('svg')).toHaveClass('h-5', 'w-5');
  });

  it.each<['row' | 'sheet']>([['row'], ['sheet']])(
    'tlačidlo (%s) má min-h-0: globálne CSS dáva každému button výšku aspoň 36 px a riadok by sa predĺžil',
    (variant) => {
      vykresli('sk', { count: 5, variant });

      expect(screen.getByRole('button', { name: 'Páči sa im to: 5' })).toHaveClass('min-h-0');
    },
  );

  it('srdiečko je plné a fialové vždy, aj pri nule a pri nelajknutej ponuke', () => {
    const { prekresli } = vykresli('sk', { count: 0 });
    expect(document.querySelector(SRDCE)!.parentElement).toHaveAttribute('fill', 'currentColor');

    prekresli({ count: 9 });
    expect(document.querySelector(SRDCE)!.parentElement).toHaveAttribute('fill', 'currentColor');
    expect(document.querySelector(SRDCE)!.parentElement).toHaveClass('text-purple-600');
  });
});
