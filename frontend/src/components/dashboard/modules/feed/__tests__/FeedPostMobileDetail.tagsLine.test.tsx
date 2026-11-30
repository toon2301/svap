/**
 * Označení používatelia v mobilnej obrazovke detailu príspevku (nálezy 359 a 372, rozhodnutie R94).
 *
 * Dosiaľ sa v detaile nezobrazovali vôbec. Teraz stoja pod textom a nad fotkou alebo náhľadom, rovnako ako na karte: obyčajný
 * text `@Meno`, najviac tri mená a „Viac“, vlastné označenie vždy medzi tromi so „x“. Obrazovka má vlastné potvrdenie
 * odstránenia a vlastné volanie servera; po odstránení označenie zmizne z obrazovky aj z karty pod ňou a ohlási sa zoznamu
 * (`onSelfTagRemoved`). Meno otvorí profil a obrazovka sa pred odchodom zatvorí.
 */

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedPostCard from '../FeedPostCard';
import FeedPostMobileDetail from '../FeedPostMobileDetail';
import { resetOverlayLayers } from '../../shared/overlayLayers';
import { removeOwnFeedPostTag, type FeedPost } from '@/lib/feedApi';

jest.mock('@/lib/feedApi', () => ({
  FEED_COMMENT_MAX_LENGTH: 500,
  getFeedPost: jest.fn(),
  listFeedPostComments: jest.fn(),
  listFeedCommentReplies: jest.fn(),
  createFeedPostComment: jest.fn(),
  deleteFeedPostComment: jest.fn(),
  updateFeedPostComment: jest.fn(),
  likeFeedPostComment: jest.fn(),
  unlikeFeedPostComment: jest.fn(),
  likeFeedPost: jest.fn(),
  unlikeFeedPost: jest.fn(),
  deleteFeedPost: jest.fn(),
  deleteFeedPostImage: jest.fn(),
  updateFeedPost: jest.fn(),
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

const toastError = jest.fn();
const toastSuccess = jest.fn();
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    error: (...args: unknown[]) => toastError(...args),
    success: (...args: unknown[]) => toastSuccess(...args),
  },
}));

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (_k: string, fallback: string) => fallback,
    locale: 'sk',
  }),
}));

// Celý súbor je o MOBILE – tam táto obrazovka existuje.
jest.mock('@/hooks', () => ({
  useIsMobile: () => true,
  useIsMobileState: () => ({ isMobile: true, isResolved: true }),
}));

jest.mock('../../shared/useProtectedImage', () => ({
  useProtectedImage: (src: string | null) => ({
    resolvedSrc: src,
    isProtected: false,
    isLoading: false,
    isError: false,
  }),
}));

jest.mock('../../messages/DesktopEmojiPickerButton', () => ({
  DesktopEmojiPickerButton: ({ ariaLabel }: { ariaLabel: string }) => (
    <button type="button" aria-label={ariaLabel}>
      emoji
    </button>
  ),
}));

jest.mock('../../messages/GroupUserPicker', () => ({
  GroupUserPicker: () => <div />,
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('framer-motion', () => ({
  motion: {
    article: ({ children, ...props }: React.ComponentProps<'article'>) => (
      <article {...props}>{children}</article>
    ),
  },
}));

const mockedListComments = jest.requireMock('@/lib/feedApi').listFeedPostComments as jest.Mock;
const mockedRemove = removeOwnFeedPostTag as jest.MockedFunction<typeof removeOwnFeedPostTag>;

const autor = { id: 10, display_name: 'Jana', slug: 'jana', user_type: 'individual', avatar_url: null };
const povodny = { id: 21, display_name: 'Peter Malý', slug: 'peter', user_type: 'individual', avatar_url: null };

function oznaceni(pocet: number, vlastneId?: number) {
  return Array.from({ length: pocet }, (_unused, index) => ({
    id: index + 1,
    display_name: `Označený ${index + 1}`,
    slug: `oznaceny-${index + 1}`,
    user_type: 'individual',
    avatar_url: null,
    can_remove_tag: vlastneId === index + 1,
  }));
}

function prispevok(ostatne: Record<string, unknown> = {}): FeedPost {
  return {
    id: 7,
    post_type: 'free_post',
    caption: 'Text príspevku',
    author: autor,
    images: [
      {
        id: 11,
        status: 'approved',
        thumbnail_url: 'http://api.test/11-t.webp',
        large_url: 'http://api.test/11-l.webp',
      },
    ],
    shared_content: null,
    shared_content_unavailable: false,
    tagged_users: oznaceni(3, 2),
    likes_count: 2,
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

/** Je `a` v dokumente pred `b`? */
function jePred(a: HTMLElement, b: HTMLElement): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/** Otvorí obrazovku ikonou komentárov na karte (portál potrebuje druhé kolo efektov). */
async function otvorDetail(post: FeedPost = prispevok(), onSelfTagRemoved?: (postId: number) => void) {
  const view = render(<FeedPostCard post={post} onSelfTagRemoved={onSelfTagRemoved} />);
  await userEvent.click(screen.getByTestId('feed-comments-button'));
  const detail = await screen.findByTestId('feed-mobile-detail');
  await act(async () => {});
  return { detail, view };
}

const profileEvent = jest.fn();
const listenProfile = (event: Event) => {
  profileEvent((event as CustomEvent<{ identifier: string }>).detail.identifier);
};

beforeEach(() => {
  jest.clearAllMocks();
  resetOverlayLayers();
  document.body.innerHTML = '';
  mockedListComments.mockResolvedValue({ results: [], next: null, previous: null, count: 0 });
  window.addEventListener('goToUserProfile', listenProfile);
});

afterEach(() => {
  window.removeEventListener('goToUserProfile', listenProfile);
});

describe('poloha označených v detaile príspevku', () => {
  it('označení stoja pod textom a nad fotkou', async () => {
    const { detail } = await otvorDetail();

    const text = within(detail).getByTestId('feed-mobile-detail-caption');
    const stitky = within(detail).getByTestId('feed-post-tags');
    const fotka = within(detail).getByTestId('feed-mobile-detail-photo');
    expect(jePred(text, stitky)).toBe(true);
    expect(jePred(stitky, fotka)).toBe(true);
    expect(within(detail).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(3);
    // Medzera medzi textom a riadkom je 8 px (záporný horný okraj), pod riadkom 12 px.
    expect(stitky.parentElement).toHaveClass('-mt-1', 'pb-3');
  });

  it('bez textu stoja označení na začiatku obsahu nad fotkou', async () => {
    const { detail } = await otvorDetail(prispevok({ caption: '' }));

    const stitky = within(detail).getByTestId('feed-post-tags');
    const obsah = within(detail).getByTestId('feed-mobile-detail-header-content');
    expect(obsah.firstElementChild).toBe(stitky.parentElement);
    expect(stitky.parentElement).not.toHaveClass('-mt-1');
    expect(jePred(stitky, within(detail).getByTestId('feed-mobile-detail-photo'))).toBe(true);
  });

  it('pri zdieľanej ponuke stoja označení pod textom zdieľajúceho a nad náhľadom', async () => {
    const { detail } = await otvorDetail(
      prispevok({ post_type: 'shared_offer', images: [], shared_content: PONUKA, caption: 'Odporúčam' }),
    );

    const stitky = within(detail).getByTestId('feed-post-tags');
    expect(jePred(within(detail).getByTestId('feed-mobile-detail-caption'), stitky)).toBe(true);
    expect(jePred(stitky, within(detail).getByTestId('feed-mobile-detail-shared'))).toBe(true);
  });

  it('bez označených sa riadok v detaile nekreslí', async () => {
    const { detail } = await otvorDetail(prispevok({ tagged_users: [] }));

    expect(within(detail).queryByTestId('feed-post-tags')).not.toBeInTheDocument();
  });

  it('označení sú obyčajný text bez bubliny a s fialovým písmom', async () => {
    const { detail } = await otvorDetail();

    const polozka = within(detail).getByTestId('feed-post-tag-1');
    expect(polozka.className).not.toMatch(/rounded|bg-|px-2/);
    expect(within(polozka).getByRole('button', { name: '@Označený 1' })).toHaveClass(
      'text-purple-700',
      'dark:text-purple-300',
    );
  });

  it('so štyrmi označenými ukáže tri mená a „Viac“, po ňom všetkých štyroch', async () => {
    const { detail } = await otvorDetail(prispevok({ tagged_users: oznaceni(4) }));

    expect(within(detail).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(3);
    await userEvent.click(within(detail).getByTestId('feed-post-tags-toggle'));
    expect(within(detail).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(4);
  });

  it('vlastné označenie na siedmom mieste je medzi tromi na prvom mieste', async () => {
    const { detail } = await otvorDetail(prispevok({ tagged_users: oznaceni(8, 7) }));

    const mena = within(detail)
      .getAllByTestId(/^feed-post-tag-\d+$/)
      .map((polozka) => polozka.textContent);
    expect(mena).toEqual(['@Označený 7', '@Označený 1', '@Označený 2']);
  });
});

describe('odstránenie vlastného označenia z detailu', () => {
  it('„x“ otvorí potvrdenie, po potvrdení zavolá server pre príspevok a označenie zmizne z detailu aj z karty', async () => {
    mockedRemove.mockResolvedValue(undefined);
    const onSelfTagRemoved = jest.fn();
    const { detail } = await otvorDetail(prispevok(), onSelfTagRemoved);

    await userEvent.click(within(detail).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-mobile-detail-tag-remove-confirm');
    expect(potvrdenie).toHaveTextContent('Naozaj chceš odstrániť svoje označenie z tohto príspevku?');
    expect(potvrdenie).toHaveTextContent('Príspevok ostane zverejnený, zmizne len tvoje označenie.');
    const akcia = within(potvrdenie).getByTestId('feed-mobile-detail-tag-remove-confirm-action');
    expect(akcia).toHaveTextContent('Odstrániť označenie');
    await userEvent.click(akcia);

    await waitFor(() => expect(mockedRemove).toHaveBeenCalledWith(7));
    await waitFor(() =>
      expect(screen.queryByTestId('feed-mobile-detail-tag-remove-confirm')).not.toBeInTheDocument(),
    );
    expect(within(detail).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(within(detail).getByTestId('feed-post-tag-1')).toBeInTheDocument();
    expect(toastSuccess).toHaveBeenCalledWith('Označenie bolo odstránené.');
    expect(onSelfTagRemoved).toHaveBeenCalledTimes(1);
    expect(onSelfTagRemoved).toHaveBeenCalledWith(7);

    // Karta pod obrazovkou si označenie odstránila tiež.
    await userEvent.click(within(detail).getByTestId('feed-mobile-detail-close'));
    await waitFor(() => expect(screen.queryByTestId('feed-mobile-detail')).not.toBeInTheDocument());
    expect(screen.queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(screen.getByTestId('feed-post-tag-1')).toBeInTheDocument();
  });

  it('po odstránení sa pri opätovnom otvorení detailu označenie už neukáže', async () => {
    mockedRemove.mockResolvedValue(undefined);
    const { detail } = await otvorDetail();
    await userEvent.click(within(detail).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-mobile-detail-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-mobile-detail-tag-remove-confirm-action'));
    await waitFor(() => expect(mockedRemove).toHaveBeenCalledTimes(1));
    await userEvent.click(within(detail).getByTestId('feed-mobile-detail-close'));
    await waitFor(() => expect(screen.queryByTestId('feed-mobile-detail')).not.toBeInTheDocument());

    await userEvent.click(screen.getByTestId('feed-comments-button'));
    const znova = await screen.findByTestId('feed-mobile-detail');

    expect(within(znova).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(within(znova).queryByTestId('feed-post-tag-remove')).not.toBeInTheDocument();
  });

  it('označenie odstránené na karte sa v detaile otvorenom potom neukáže', async () => {
    mockedRemove.mockResolvedValue(undefined);
    render(<FeedPostCard post={prispevok()} />);
    await userEvent.click(screen.getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-tag-remove-confirm-action'));
    await waitFor(() => expect(screen.queryByTestId('feed-post-tag-2')).not.toBeInTheDocument());

    await userEvent.click(screen.getByTestId('feed-comments-button'));
    const detail = await screen.findByTestId('feed-mobile-detail');

    expect(within(detail).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(within(detail).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(2);
  });

  it('pri chybe servera označenie aj potvrdenie ostanú a ukáže sa chybová hláška', async () => {
    mockedRemove.mockRejectedValue(new Error('chyba'));
    const onSelfTagRemoved = jest.fn();
    const { detail } = await otvorDetail(prispevok(), onSelfTagRemoved);

    await userEvent.click(within(detail).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-mobile-detail-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-mobile-detail-tag-remove-confirm-action'));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Označenie sa nepodarilo odstrániť.'));
    expect(screen.getByTestId('feed-mobile-detail-tag-remove-confirm')).toBeInTheDocument();
    expect(within(detail).getByTestId('feed-post-tag-2')).toBeInTheDocument();
    expect(onSelfTagRemoved).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('zrušenie potvrdenia nezavolá server a označenie ostane', async () => {
    const { detail } = await otvorDetail();

    await userEvent.click(within(detail).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-mobile-detail-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByRole('button', { name: /zrušiť/i }));

    expect(mockedRemove).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByTestId('feed-mobile-detail-tag-remove-confirm')).not.toBeInTheDocument(),
    );
    expect(within(detail).getByTestId('feed-post-tag-2')).toBeInTheDocument();
  });
});

describe('samostatná obrazovka detailu bez karty pod ňou', () => {
  it('označenie odstránené z obrazovky zmizne aj bez ohlásenia karte', async () => {
    mockedRemove.mockResolvedValue(undefined);
    render(<FeedPostMobileDetail post={prispevok()} onClose={jest.fn()} />);
    const detail = await screen.findByTestId('feed-mobile-detail');
    await act(async () => {});

    await userEvent.click(within(detail).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-mobile-detail-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-mobile-detail-tag-remove-confirm-action'));

    await waitFor(() => expect(mockedRemove).toHaveBeenCalledWith(7));
    await waitFor(() => expect(within(detail).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument());
    expect(within(detail).getByTestId('feed-post-tag-1')).toBeInTheDocument();
    expect(within(detail).queryByTestId('feed-post-tag-remove')).not.toBeInTheDocument();
  });

  it('ťuk na meno zavolá `onLeave` namiesto bežného zatvorenia, ak ho hostiteľ obrazovky dal', async () => {
    const onClose = jest.fn();
    const onLeave = jest.fn();
    render(<FeedPostMobileDetail post={prispevok()} onClose={onClose} onLeave={onLeave} />);
    const detail = await screen.findByTestId('feed-mobile-detail');
    await act(async () => {});

    await userEvent.click(within(detail).getByRole('button', { name: '@Označený 1' }));

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-1');
  });
});

describe('zaneprázdnené potvrdenie', () => {
  it('počas volania servera má potvrdenie text „Odstraňujem...“ a tlačidlo je vypnuté', async () => {
    let dokonci: () => void = () => undefined;
    mockedRemove.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          dokonci = resolve;
        }),
    );
    const { detail } = await otvorDetail();

    await userEvent.click(within(detail).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-mobile-detail-tag-remove-confirm');
    const akcia = within(potvrdenie).getByTestId('feed-mobile-detail-tag-remove-confirm-action');
    await userEvent.click(akcia);

    await waitFor(() => expect(akcia).toHaveTextContent('Odstraňujem...'));
    expect(akcia).toBeDisabled();

    await act(async () => {
      dokonci();
    });
    await waitFor(() =>
      expect(screen.queryByTestId('feed-mobile-detail-tag-remove-confirm')).not.toBeInTheDocument(),
    );
  });
});

describe('meno v detaile otvorí profil', () => {
  it('ťuk na meno zatvorí obrazovku a otvorí profil označeného', async () => {
    const { detail } = await otvorDetail();

    await userEvent.click(within(detail).getByRole('button', { name: '@Označený 3' }));

    expect(profileEvent).toHaveBeenCalledTimes(1);
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-3');
    await waitFor(() => expect(screen.queryByTestId('feed-mobile-detail')).not.toBeInTheDocument());
  });
});
