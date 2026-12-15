/**
 * Ovládacia vrstva mobilného fotoprehliadača po kroku A5 nálezu 262 (R51, schválený návrh `mobil-fotka.png`): počet
 * lajkov vedľa srdiečka je len číslo, zoznam lajkujúcich otvára bublinka dole vpravo (len pri aspoň jednom lajku) a „…“
 * je hore vedľa „X“, takže sa menu otvára nadol. Vykresľuje sa samotná `FeedPhotoViewerChrome` pod skutočným
 * `LanguageProvider` v šiestich jazykoch (očakávané názvy sú zapísané výslovne, nie odvodené z kódu); jsdom
 * nepočíta rozloženie ani nenačíta CSS, preto sa kontrolujú triedy a poradie prvkov. Skutočné rozmery a farby sa merali
 * v prehliadači (karta K86, časť 5).
 */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedPhotoViewerChrome from '../FeedPhotoViewerChrome';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import type { FeedPost } from '@/lib/feedApi';

jest.unmock('@/contexts/LanguageContext');

type Jazyk = 'sk' | 'cs' | 'en' | 'pl' | 'de' | 'hu';

/** Názvy tlačidiel (kľúče `feed.likersTitle`, `feed.postMenu`, `common.close`) v každom jazyku rozhrania. */
const TEXTY: Record<Jazyk, { bublinka: string; menu: string; zavriet: string }> = {
  sk: { bublinka: 'Páči sa im to', menu: 'Možnosti príspevku', zavriet: 'Zavrieť' },
  cs: { bublinka: 'Líbí se jim to', menu: 'Možnosti příspěvku', zavriet: 'Zavřít' },
  en: { bublinka: 'Liked by', menu: 'Post options', zavriet: 'Close' },
  pl: { bublinka: 'Polubili to', menu: 'Opcje posta', zavriet: 'Zamknij' },
  de: { bublinka: 'Gefällt', menu: 'Beitragsoptionen', zavriet: 'Schließen' },
  hu: { bublinka: 'Kedvelték', menu: 'Bejegyzés beállításai', zavriet: 'Bezárás' },
};

const JAZYKY = Object.keys(TEXTY) as Jazyk[];

const autor = {
  id: 10,
  display_name: 'Jana Nováková',
  slug: 'jana',
  user_type: 'individual',
  avatar_url: null,
};

function post(prepisy: Partial<FeedPost> = {}): FeedPost {
  return {
    id: 7,
    post_type: 'free_post',
    caption: 'Text príspevku',
    author: autor,
    images: [],
    shared_content: null,
    shared_content_unavailable: false,
    tagged_users: [],
    likes_count: 2,
    comments_count: 3,
    is_liked_by_me: false,
    can_manage: false,
    created_at: '2026-01-01T10:00:00Z',
    ...prepisy,
  } as FeedPost;
}

type Vlastnosti = React.ComponentProps<typeof FeedPhotoViewerChrome>;

function vykresli(jazyk: Jazyk, prepisy: Partial<Vlastnosti> = {}) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const vlastnosti: Vlastnosti = {
    post: post(),
    isLiked: false,
    likesCount: 2,
    commentsCount: 3,
    onToggleLike: jest.fn(),
    onOpenLikers: jest.fn(),
    onOpenComments: jest.fn(),
    onOpenShare: jest.fn(),
    onOpenReport: jest.fn(),
    onOpenEdit: jest.fn(),
    onOpenDelete: jest.fn(),
    onOpenTagRemove: jest.fn(),
    onClose: jest.fn(),
    reported: false,
    ...prepisy,
  };
  const vysledok = render(
    <LanguageProvider>
      <FeedPhotoViewerChrome {...vlastnosti} />
    </LanguageProvider>,
  );
  return { ...vysledok, vlastnosti };
}

const bublinka = () => screen.queryByTestId('feed-photo-viewer-likers-bubble');
const horeLista = () => screen.getByTestId('feed-photo-viewer-top');
const akcie = () => screen.getByTestId('feed-photo-viewer-actions');

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each(JAZYKY)('Fotoprehliadač: názvy tlačidiel (%s)', (jazyk) => {
  it('bublinka má názov s počtom aj tooltip bez počtu, „…“ a „X“ majú názvy v jazyku rozhrania', () => {
    vykresli(jazyk, { likesCount: 12 });

    const b = screen.getByRole('button', { name: `${TEXTY[jazyk].bublinka}: 12` });
    expect(b).toBe(bublinka());
    expect(b).toHaveAttribute('title', TEXTY[jazyk].bublinka);
    expect(b).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.getByRole('button', { name: TEXTY[jazyk].menu })).toBe(
      screen.getByTestId('feed-photo-viewer-menu-trigger'),
    );
    expect(screen.getByRole('button', { name: TEXTY[jazyk].zavriet })).toBe(
      screen.getByTestId('feed-photo-viewer-close'),
    );
  });
});

describe('Fotoprehliadač: počet lajkov je len číslo, zoznam otvára bublinka', () => {
  it('číslo vedľa srdiečka nie je tlačidlo, ukáže aj nulu a ťuk naň nič neotvorí', async () => {
    const { vlastnosti, rerender } = vykresli('sk', { likesCount: 0 });

    const cislo = screen.getByTestId('feed-photo-viewer-like-count');
    expect(cislo.tagName).toBe('SPAN');
    expect(cislo.closest('button')).toBeNull();
    expect(cislo).toHaveTextContent('0');

    rerender(
      <LanguageProvider>
        <FeedPhotoViewerChrome {...vlastnosti} likesCount={5} />
      </LanguageProvider>,
    );
    const cisloPoLajkoch = screen.getByTestId('feed-photo-viewer-like-count');
    expect(cisloPoLajkoch).toHaveTextContent('5');
    await userEvent.click(cisloPoLajkoch);
    expect(vlastnosti.onOpenLikers).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Páči sa im to: 5/ })).toBe(bublinka());
  });

  it('číslo je len vizuálne priblížené k srdiečku: nezachytáva ťuky a nezmenšuje jeho dotykový cieľ 44 px', () => {
    vykresli('sk');

    const srdce = screen.getByTestId('feed-photo-viewer-like');
    expect(srdce).toHaveClass('h-11', 'min-w-11');
    expect(screen.getByTestId('feed-photo-viewer-like-count')).toHaveClass('pointer-events-none', '-ml-2');
  });

  it('bublinka sa ukáže len pri aspoň jednom lajku', () => {
    const { vlastnosti, rerender } = vykresli('sk', { likesCount: 0 });
    expect(bublinka()).toBeNull();

    rerender(
      <LanguageProvider>
        <FeedPhotoViewerChrome {...vlastnosti} likesCount={1} />
      </LanguageProvider>,
    );
    expect(bublinka()).not.toBeNull();

    rerender(
      <LanguageProvider>
        <FeedPhotoViewerChrome {...vlastnosti} likesCount={0} />
      </LanguageProvider>,
    );
    expect(bublinka()).toBeNull();
  });

  it('ťuk na bublinku otvorí zoznam lajkujúcich a neprepne lajk', async () => {
    const { vlastnosti } = vykresli('sk', { likesCount: 3 });

    await userEvent.click(bublinka()!);

    expect(vlastnosti.onOpenLikers).toHaveBeenCalledTimes(1);
    expect(vlastnosti.onToggleLike).not.toHaveBeenCalled();
  });

  it('bublinka je dole vpravo: posledná v riadku akcií, odsunutá doprava, cieľ 44 px s kruhom 34 px a srdiečkom 18 px', () => {
    vykresli('sk', { likesCount: 3 });

    const b = bublinka()!;
    const riadok = akcie().firstElementChild!;
    expect(riadok.lastElementChild).toBe(b);
    expect(b).toHaveClass('ml-auto', 'h-11', 'w-11', 'rounded-full');
    const kruh = b.querySelector('span')!;
    expect(kruh).toHaveAttribute('aria-hidden', 'true');
    expect(kruh).toHaveClass('h-[34px]', 'w-[34px]', 'rounded-full');
    expect(kruh.querySelector('svg')).toHaveClass('h-[18px]', 'w-[18px]');
    expect(kruh.querySelector('svg')).toHaveAttribute('fill', 'currentColor');
    expect(b.textContent).toBe('');
  });

  it('bublinka je vždy v tmavých farbách bublinky (fotka je vždy tmavá), nezávisle od témy aplikácie', () => {
    vykresli('sk', { likesCount: 3 });

    const b = bublinka()!;
    // `dark` na tlačidle zapne varianty `dark:` pre kruh v ňom; farby sú rovnaké konštanty ako pri ostatných bublinkách.
    expect(b).toHaveClass('dark');
    const kruh = b.querySelector('span')!;
    expect(kruh).toHaveClass('dark:bg-[#343740]', 'dark:border-transparent', 'text-purple-600', 'dark:text-purple-300');
    expect(kruh).toHaveClass('bg-violet-100', 'border-violet-200');
  });
});

describe('Fotoprehliadač: „…“ je hore vedľa „X“, menu sa otvára nadol', () => {
  it('„…“ je v hornej lište hneď pred „X“ v spoločnej skupine a dole v riadku akcií už nie je', () => {
    vykresli('sk');

    const menu = screen.getByTestId('feed-photo-viewer-menu-trigger');
    const zavriet = screen.getByTestId('feed-photo-viewer-close');
    expect(within(horeLista()).getByTestId('feed-photo-viewer-menu-trigger')).toBe(menu);
    expect(within(akcie()).queryByTestId('feed-photo-viewer-menu-trigger')).toBeNull();
    expect(menu.parentElement).toBe(zavriet.parentElement);
    expect(menu.nextElementSibling).toBe(zavriet);
    // Tmavý kruh 44 px ako „X“, aby bolo čitateľné aj na svetlej fotke.
    for (const tlacidlo of [menu, zavriet]) {
      expect(tlacidlo).toHaveClass('h-11', 'w-11', 'rounded-full', 'bg-black/40', 'text-white');
    }
  });

  it('menu sa otvorí pod tlačidlami pri pravom okraji skupiny (top-12), nie nahor', async () => {
    vykresli('sk');

    await userEvent.click(screen.getByTestId('feed-photo-viewer-menu-trigger'));

    const okno = screen.getByTestId('feed-photo-viewer-menu');
    expect(okno).toHaveClass('top-12', 'right-0', 'absolute');
    expect(okno).not.toHaveClass('bottom-12');
    expect(okno.parentElement).toBe(screen.getByTestId('feed-photo-viewer-close').parentElement);
    expect(okno.parentElement).toHaveClass('relative', 'pointer-events-auto');
    expect(screen.getByTestId('feed-photo-viewer-menu-trigger')).toHaveAttribute('aria-expanded', 'true');
  });

  it('cudzí príspevok ponúka len nahlásenie, vlastný aj úpravu a zmazanie; zdieľanie v menu nie je', async () => {
    const { rerender, vlastnosti } = vykresli('sk');
    await userEvent.click(screen.getByTestId('feed-photo-viewer-menu-trigger'));
    let okno = screen.getByTestId('feed-photo-viewer-menu');
    expect(within(okno).getByTestId('feed-photo-viewer-report')).toBeInTheDocument();
    expect(within(okno).queryByTestId('feed-photo-viewer-edit')).toBeNull();
    expect(within(okno).queryByTestId('feed-photo-viewer-delete')).toBeNull();
    expect(within(okno).queryByText('Zdieľať ďalej')).toBeNull();

    rerender(
      <LanguageProvider>
        <FeedPhotoViewerChrome {...vlastnosti} post={post({ can_manage: true })} />
      </LanguageProvider>,
    );
    okno = screen.getByTestId('feed-photo-viewer-menu');
    expect(within(okno).getByTestId('feed-photo-viewer-edit')).toBeInTheDocument();
    expect(within(okno).getByTestId('feed-photo-viewer-delete')).toBeInTheDocument();
  });

  it('položka menu zavolá svoju akciu a menu sa zavrie; vyčerpané nahlásenie je neaktívne', async () => {
    const { vlastnosti } = vykresli('sk', { post: post({ can_manage: true }) });

    await userEvent.click(screen.getByTestId('feed-photo-viewer-menu-trigger'));
    await userEvent.click(screen.getByTestId('feed-photo-viewer-edit'));
    expect(vlastnosti.onOpenEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('feed-photo-viewer-menu')).toBeNull();

    await userEvent.click(screen.getByTestId('feed-photo-viewer-menu-trigger'));
    await userEvent.click(screen.getByTestId('feed-photo-viewer-delete'));
    expect(vlastnosti.onOpenDelete).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByTestId('feed-photo-viewer-menu-trigger'));
    await userEvent.click(screen.getByTestId('feed-photo-viewer-report'));
    expect(vlastnosti.onOpenReport).toHaveBeenCalledTimes(1);
  });

  it('ťuk na „…“ menu otvorí aj zavrie a „X“ stále zatvára prehliadač', async () => {
    const { vlastnosti } = vykresli('sk');

    const menu = screen.getByTestId('feed-photo-viewer-menu-trigger');
    await userEvent.click(menu);
    expect(screen.getByTestId('feed-photo-viewer-menu')).toBeInTheDocument();
    await userEvent.click(menu);
    expect(screen.queryByTestId('feed-photo-viewer-menu')).toBeNull();

    fireEvent.click(screen.getByTestId('feed-photo-viewer-close'));
    expect(vlastnosti.onClose).toHaveBeenCalledTimes(1);
  });

  it('poradie ovládania v dokumente (aj pre klávesnicu) je autor, „…“, „X“ a dole srdiečko, komentáre, zdieľanie, bublinka', () => {
    vykresli('sk', { likesCount: 3 });

    const poradie = screen
      .getAllByRole('button')
      .map((tlacidlo) => tlacidlo.getAttribute('data-testid'))
      .filter(Boolean);
    expect(poradie).toEqual([
      'feed-photo-viewer-author',
      'feed-photo-viewer-menu-trigger',
      'feed-photo-viewer-close',
      'feed-photo-viewer-like',
      'feed-photo-viewer-comments',
      'feed-photo-viewer-share',
      'feed-photo-viewer-likers-bubble',
    ]);
  });
});
