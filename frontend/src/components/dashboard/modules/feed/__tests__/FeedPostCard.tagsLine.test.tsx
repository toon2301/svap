/**
 * Označení používatelia v karte príspevku: poloha, vzhľad a okno detailu (nálezy 359, 372 a 368, rozhodnutie R94).
 *
 * Voľný príspevok: hlavička, text, riadok označených, fotky, riadok akcií (označení stoja pod textom a NAD fotkou; bez
 * textu hneď pod hlavičkou). Zdieľaný obsah: text zdieľajúceho, riadok označených, náhľad. Označení sú obyčajný text `@Meno`
 * bez bubliny, najviac tri mená a „Viac“. Riadok označených je pevný blok a v okne detailu sa o miesto s fotkou nedelí (nález
 * 368: blok s označenými si bral polovicu voľného miesta). Testy idú cez verejné rozhranie karty (vlastnosti, DOM,
 * `data-testid`, kontexty okna, udalosť na `window`).
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedPostCard from '../FeedPostCard';
import { FeedDetailSplitProvider } from '../FeedDetailSplitContext';
import { FeedDetailTextOnlyProvider } from '../FeedDetailTextOnlyContext';
import { FeedPostOverlayProvider } from '../../../contexts/FeedPostOverlayContext';
import { removeOwnFeedPostTag, type FeedPost } from '@/lib/feedApi';

jest.mock('@/lib/feedApi', () => ({
  FEED_COMMENT_MAX_LENGTH: 500,
  updateFeedPost: jest.fn(),
  deleteFeedPostImage: jest.fn(),
  deleteFeedPost: jest.fn(),
  getFeedPost: jest.fn(),
  likeFeedPost: jest.fn(),
  unlikeFeedPost: jest.fn(),
  listFeedPostComments: jest.fn().mockResolvedValue({ results: [], next: null, previous: null }),
  createFeedPostComment: jest.fn(),
  deleteFeedPostComment: jest.fn(),
  reportFeedPost: jest.fn(),
  shareFeedPost: jest.fn(),
  removeOwnFeedPostTag: jest.fn(),
  listFeedPostLikers: jest.fn(),
  listFeedCommentLikers: jest.fn(),
}));

jest.mock('@/lib/feedImageUpload', () => ({
  uploadFeedPostImages: jest.fn(),
  isAllowedFeedImageName: () => true,
  MAX_FEED_POST_IMAGES: 5,
  FEED_IMAGE_MAX_MB: 5,
  FEED_IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  FEED_IMAGE_ACCEPT: '.jpg,.png',
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (_k: string, fallback: string) => fallback, locale: 'sk' }),
}));

jest.mock('@/hooks', () => ({
  useIsMobile: () => false,
  useIsMobileState: () => ({ isMobile: false, isResolved: true }),
}));

jest.mock('../../shared/useProtectedImage', () => ({
  useProtectedImage: (src: string | null) => ({
    resolvedSrc: src,
    isProtected: false,
    isLoading: false,
    isError: false,
  }),
}));

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

jest.mock('framer-motion', () => ({
  motion: {
    article: ({ children, ...props }: React.ComponentProps<'article'>) => (
      <article {...props}>{children}</article>
    ),
  },
}));

const mockedRemove = removeOwnFeedPostTag as jest.MockedFunction<typeof removeOwnFeedPostTag>;

const autor = { id: 10, display_name: 'Jana', slug: 'jana', user_type: 'individual', avatar_url: null };
const povodny = { id: 21, display_name: 'Peter Malý', slug: 'peter', user_type: 'individual', avatar_url: null };

function oznaceny(id: number, vlastne = false) {
  return {
    id,
    display_name: `Označený ${id}`,
    slug: `oznaceny-${id}`,
    user_type: 'individual',
    avatar_url: null,
    can_remove_tag: vlastne,
  };
}

function oznaceni(pocet: number, vlastneId?: number) {
  return Array.from({ length: pocet }, (_unused, index) => oznaceny(index + 1, vlastneId === index + 1));
}

const FOTKA = {
  id: 11,
  status: 'approved',
  thumbnail_url: 'http://api.test/11-t.webp',
  large_url: 'http://api.test/11-l.webp',
};

function prispevok(ostatne: Record<string, unknown> = {}): FeedPost {
  return {
    id: 7,
    post_type: 'free_post',
    caption: 'Text príspevku',
    author: autor,
    images: [FOTKA],
    shared_content: null,
    shared_content_unavailable: false,
    tagged_users: oznaceni(3),
    likes_count: 1,
    comments_count: 0,
    is_liked_by_me: false,
    can_manage: false,
    created_at: '2026-01-01T10:00:00Z',
    ...ostatne,
  } as unknown as FeedPost;
}

const PONUKA = {
  type: 'offer',
  title: 'Doučovanie matematiky',
  category: 'vzdelavanie',
  caption: '',
  id: 5,
  owner: povodny,
  owner_display_name: 'Peter Malý',
  thumbnail_url: null,
  is_seeking: false,
  price_negotiable: false,
  price_from: '15',
  price_currency: 'EUR',
};

function zdielanaPonuka(ostatne: Record<string, unknown> = {}): FeedPost {
  return prispevok({
    post_type: 'shared_offer',
    images: [],
    shared_content: PONUKA,
    caption: 'Odporúčam túto ponuku',
    ...ostatne,
  });
}

/** Je `a` v dokumente pred `b`? */
function jePred(a: HTMLElement, b: HTMLElement): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

const profileEvent = jest.fn();
const listenProfile = (event: Event) => {
  profileEvent((event as CustomEvent<{ identifier: string }>).detail.identifier);
};

beforeEach(() => {
  jest.clearAllMocks();
  document.body.innerHTML = '';
  window.addEventListener('goToUserProfile', listenProfile);
});

afterEach(() => {
  window.removeEventListener('goToUserProfile', listenProfile);
});

describe('voľný príspevok: poloha označených v karte', () => {
  it('s textom a fotkou stoja označení pod textom a nad fotkou', () => {
    render(<FeedPostCard post={prispevok()} />);

    const text = screen.getByTestId('feed-post-caption');
    const stitky = screen.getByTestId('feed-post-tags');
    const fotka = screen.getByTestId('feed-post-image');
    const akcie = screen.getByTestId('feed-like-button');
    expect(jePred(text, stitky)).toBe(true);
    expect(jePred(stitky, fotka)).toBe(true);
    expect(jePred(fotka, akcie)).toBe(true);
  });

  it('bez textu stoja označení hneď pod hlavičkou a nad fotkou', () => {
    render(<FeedPostCard post={prispevok({ caption: '' })} />);

    expect(screen.queryByTestId('feed-post-caption')).not.toBeInTheDocument();
    expect(jePred(screen.getByTestId('feed-post-author-name'), screen.getByTestId('feed-post-tags'))).toBe(true);
    expect(jePred(screen.getByTestId('feed-post-tags'), screen.getByTestId('feed-post-image'))).toBe(true);
    // Bez textu nie je čo stiahnuť: riadok nemá záporný horný okraj.
    expect(screen.getByTestId('feed-post-tags').parentElement).not.toHaveClass('-mt-1');
  });

  it('len s textom (bez fotky) stoja označení pod textom a nad riadkom akcií', () => {
    render(<FeedPostCard post={prispevok({ images: [] })} />);

    expect(screen.queryByTestId('feed-post-image')).not.toBeInTheDocument();
    expect(jePred(screen.getByTestId('feed-post-caption'), screen.getByTestId('feed-post-tags'))).toBe(true);
    expect(jePred(screen.getByTestId('feed-post-tags'), screen.getByTestId('feed-like-button'))).toBe(true);
  });

  it('riadok označených je v karte práve raz', () => {
    render(<FeedPostCard post={prispevok()} />);

    expect(screen.getAllByTestId('feed-post-tags')).toHaveLength(1);
    expect(screen.getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(3);
  });

  it('bez označených sa riadok nekreslí', () => {
    render(<FeedPostCard post={prispevok({ tagged_users: [] })} />);

    expect(screen.queryByTestId('feed-post-tags')).not.toBeInTheDocument();
  });

  it('riadok označených je blok priamo v koreni karty, hneď za textom', () => {
    render(<FeedPostCard post={prispevok()} />);

    const koren = screen.getByTestId('feed-post-card');
    const stitky = screen.getByTestId('feed-post-tags');
    const blok = stitky.parentElement as HTMLElement;
    expect(blok.parentElement).toBe(koren);
    // Text: odsek je v koreni `FeedPostCaption`, ten je v bloku textu karty (`px-4 py-3`).
    expect(blok.previousElementSibling).toBe(screen.getByTestId('feed-post-caption').parentElement?.parentElement);
    expect(blok).toHaveClass('px-4', 'pb-3', '-mt-1');
  });
});

describe('označení v karte majú vzhľad obyčajného textu', () => {
  it('meno nemá bublinu ani pozadie a je fialové', () => {
    render(<FeedPostCard post={prispevok()} />);

    const polozka = screen.getByTestId('feed-post-tag-1');
    expect(polozka).toHaveTextContent('@Označený 1');
    expect(polozka.className).not.toMatch(/rounded|bg-|px-2/);
    expect(within(polozka).getByRole('button', { name: '@Označený 1' })).toHaveClass(
      'text-purple-700',
      'dark:text-purple-300',
    );
  });

  it('so štyrmi označenými ukáže tri mená a „Viac“, po ňom všetkých štyroch', async () => {
    render(<FeedPostCard post={prispevok({ tagged_users: oznaceni(4) })} />);

    expect(screen.getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(3);
    await userEvent.click(screen.getByTestId('feed-post-tags-toggle'));
    expect(screen.getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(4);
  });

  it('vlastné označenie na siedmom mieste je v karte medzi tromi na prvom mieste so „x“', () => {
    render(<FeedPostCard post={prispevok({ tagged_users: oznaceni(8, 7) })} />);

    const viditelni = screen.getAllByTestId(/^feed-post-tag-\d+$/).map((polozka) => polozka.textContent);
    expect(viditelni).toEqual(['@Označený 7', '@Označený 1', '@Označený 2']);
    expect(screen.getAllByTestId('feed-post-tag-remove')).toHaveLength(1);
  });

  it('ťuk na meno otvorí profil označeného', async () => {
    render(<FeedPostCard post={prispevok()} />);

    await userEvent.click(screen.getByRole('button', { name: '@Označený 2' }));

    expect(profileEvent).toHaveBeenCalledTimes(1);
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-2');
  });
});

describe('zdieľaný obsah: poloha označených', () => {
  it('označení stoja pod textom zdieľajúceho a nad náhľadom ponuky', () => {
    render(<FeedPostCard post={zdielanaPonuka()} />);

    const text = screen.getByTestId('feed-post-caption');
    const stitky = screen.getByTestId('feed-post-tags');
    const nahlad = screen.getByTestId('feed-shared-compact-preview');
    expect(jePred(text, stitky)).toBe(true);
    expect(jePred(stitky, nahlad)).toBe(true);
    expect(screen.getAllByTestId('feed-post-tags')).toHaveLength(1);
    // Medzera medzi textom a riadkom je 8 px (záporný horný okraj), rovnako ako pri voľnom príspevku.
    expect(stitky.parentElement).toHaveClass('-mt-1');
  });

  it('bez textu zdieľajúceho stoja označení nad náhľadom', () => {
    render(<FeedPostCard post={zdielanaPonuka({ caption: '' })} />);

    expect(screen.queryByTestId('feed-post-caption')).not.toBeInTheDocument();
    expect(jePred(screen.getByTestId('feed-post-tags'), screen.getByTestId('feed-shared-compact-preview'))).toBe(true);
    expect(screen.getByTestId('feed-post-tags').parentElement).not.toHaveClass('-mt-1');
  });

  it('bez označených sa v zdieľanom obsahu nekreslí nič navyše', () => {
    render(<FeedPostCard post={zdielanaPonuka({ tagged_users: [] })} />);

    expect(screen.queryByTestId('feed-post-tags')).not.toBeInTheDocument();
    expect(screen.getByTestId('feed-shared-compact-preview')).toBeInTheDocument();
  });

  it('ťuk na meno otvorí profil označeného a nie zdroj zdieľanej ponuky', async () => {
    render(<FeedPostCard post={zdielanaPonuka()} />);

    await userEvent.click(screen.getByRole('button', { name: '@Označený 1' }));

    expect(profileEvent).toHaveBeenCalledTimes(1);
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-1');
  });

  it('„x“ pri vlastnom označení otvorí potvrdenie a po potvrdení označenie zmizne', async () => {
    mockedRemove.mockResolvedValue(undefined);
    render(<FeedPostCard post={zdielanaPonuka({ tagged_users: oznaceni(3, 2) })} />);

    await userEvent.click(screen.getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-tag-remove-confirm-action'));

    await waitFor(() => expect(mockedRemove).toHaveBeenCalledWith(7));
    await waitFor(() => expect(screen.queryByTestId('feed-post-tag-2')).not.toBeInTheDocument());
    expect(screen.getByTestId('feed-post-tag-1')).toBeInTheDocument();
  });
});

describe('okno detailu: riadok označených je pevný a s fotkou o miesto nesúperí (nález 368)', () => {
  function okno(post: FeedPost, lenText = false) {
    const onTargetChange = jest.fn();
    render(
      <FeedPostOverlayProvider onTargetChange={onTargetChange}>
        <FeedDetailSplitProvider value>
          <FeedDetailTextOnlyProvider value={lenText}>
            <FeedPostCard post={post} variant="detail" fillHeight />
          </FeedDetailTextOnlyProvider>
        </FeedDetailSplitProvider>
      </FeedPostOverlayProvider>,
    );
    return onTargetChange;
  }

  it('blok s označenými je `shrink-0` bez `flex-1` a bez posúvania, pružná je len fotka', () => {
    okno(prispevok());

    const blok = screen.getByTestId('feed-post-tags').parentElement as HTMLElement;
    expect(blok).toHaveClass('shrink-0');
    expect(blok).not.toHaveClass('flex-1');
    expect(blok).not.toHaveClass('overflow-y-auto');
    expect(screen.getByTestId('feed-post-media-fill')).toHaveClass('flex-1');
  });

  it('označení stoja nad pružnou plochou fotky', () => {
    okno(prispevok());

    expect(jePred(screen.getByTestId('feed-post-tags'), screen.getByTestId('feed-post-media-fill'))).toBe(true);
  });

  it('okno príspevku len s textom: označení sú pevný blok pod pružným textom', () => {
    okno(prispevok({ images: [] }), true);

    const blok = screen.getByTestId('feed-post-tags').parentElement as HTMLElement;
    expect(blok).toHaveClass('shrink-0');
    expect(blok).not.toHaveClass('flex-1');
    expect(jePred(screen.getByTestId('feed-post-caption'), screen.getByTestId('feed-post-tags'))).toBe(true);
  });

  it('zdieľaný obsah v okne: označení sú vo zdieľanom bloku pod textom zdieľajúceho', () => {
    okno(zdielanaPonuka());

    expect(jePred(screen.getByTestId('feed-post-caption'), screen.getByTestId('feed-post-tags'))).toBe(true);
    expect(screen.getAllByTestId('feed-post-tags')).toHaveLength(1);
  });

  it('zdieľaný obsah v okne: ťuk na meno najprv zatvorí okno bez zásahu do histórie a až potom otvorí profil', async () => {
    const onTargetChange = okno(zdielanaPonuka());

    await userEvent.click(screen.getByRole('button', { name: '@Označený 2' }));

    expect(onTargetChange).toHaveBeenCalledTimes(1);
    expect(onTargetChange).toHaveBeenCalledWith(null, { keepHistory: true });
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-2');
    expect(onTargetChange.mock.invocationCallOrder[0]).toBeLessThan(profileEvent.mock.invocationCallOrder[0]);
  });

  it('ťuk na meno najprv zatvorí okno bez zásahu do histórie a až potom otvorí profil', async () => {
    const onTargetChange = okno(prispevok());

    await userEvent.click(screen.getByRole('button', { name: '@Označený 3' }));

    expect(onTargetChange).toHaveBeenCalledTimes(1);
    expect(onTargetChange).toHaveBeenCalledWith(null, { keepHistory: true });
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-3');
    expect(onTargetChange.mock.invocationCallOrder[0]).toBeLessThan(profileEvent.mock.invocationCallOrder[0]);
  });
});
