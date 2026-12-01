/**
 * Označení používatelia v mobilnom prehliadači fotky (nálezy 359 a 372, rozhodnutie R94).
 *
 * Dosiaľ sa v prehliadači nezobrazovali vôbec. Teraz stoja v hornej tmavej vrstve pod textom príspevku, ako obyčajný biely
 * text `@Meno`: najviac tri mená a „Viac“, vlastné označenie vždy medzi tromi so „x“. Prehliadač má vlastné potvrdenie
 * odstránenia a vlastné volanie servera; po odstránení označenie zmizne z prehliadača aj z karty pod ním a ohlási sa zoznamu
 * (`onSelfTagRemoved`). Meno otvorí profil a prehliadač sa pred odchodom zatvorí.
 */

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedPhotoViewer from '../FeedPhotoViewer';
import FeedPostCard from '../FeedPostCard';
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

// Celý súbor je o MOBILE – tam ťuk na fotku otvára prehliadač.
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

/** Je `a` v dokumente pred `b`? */
function jePred(a: HTMLElement, b: HTMLElement): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/** Vykreslí kartu vo feede a ťukne na fotku – tak sa prehliadač otvára. */
async function otvorPrehliadac(post: FeedPost = prispevok(), onSelfTagRemoved?: (postId: number) => void) {
  render(<FeedPostCard post={post} onSelfTagRemoved={onSelfTagRemoved} />);
  await userEvent.click(screen.getByTestId('feed-image-open-11'));
  return await screen.findByTestId('feed-photo-viewer');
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

describe('poloha a vzhľad označených v prehliadači fotky', () => {
  it('označení stoja v hornej vrstve pod textom príspevku', async () => {
    const prehliadac = await otvorPrehliadac();

    const horna = within(prehliadac).getByTestId('feed-photo-viewer-top');
    const text = within(horna).getByTestId('feed-photo-viewer-caption');
    const stitky = within(horna).getByTestId('feed-post-tags');
    expect(jePred(within(horna).getByTestId('feed-photo-viewer-author'), text)).toBe(true);
    expect(jePred(text, stitky)).toBe(true);
    expect(within(horna).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(3);
  });

  it('bez označených sa riadok v prehliadači nekreslí', async () => {
    const prehliadac = await otvorPrehliadac(prispevok({ tagged_users: [] }));

    expect(within(prehliadac).queryByTestId('feed-post-tags')).not.toBeInTheDocument();
  });

  it('označení sú biely text bez bubliny a vrstva s nimi prijíma ťuky (ostatná plocha nie)', async () => {
    const prehliadac = await otvorPrehliadac();

    const meno = within(prehliadac).getByRole('button', { name: '@Označený 1' });
    expect(meno).toHaveClass('text-white');
    expect(meno).not.toHaveClass('text-purple-700');
    expect(within(prehliadac).getByTestId('feed-post-tag-1').className).not.toMatch(/rounded|bg-|px-2/);
    const obsah = within(prehliadac).getByTestId('feed-photo-viewer-content');
    expect(obsah).toHaveClass('pointer-events-auto');
    expect(obsah).toContainElement(meno);
  });

  it('so štyrmi označenými ukáže tri mená a „Viac“, po ňom všetkých štyroch', async () => {
    const prehliadac = await otvorPrehliadac(prispevok({ tagged_users: oznaceni(4) }));

    expect(within(prehliadac).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(3);
    await userEvent.click(within(prehliadac).getByTestId('feed-post-tags-toggle'));
    expect(within(prehliadac).getAllByTestId(/^feed-post-tag-\d+$/)).toHaveLength(4);
  });

  it('ťuk na „Viac“ nezabalí ovládaciu vrstvu prehliadača', async () => {
    const prehliadac = await otvorPrehliadac(prispevok({ tagged_users: oznaceni(5) }));

    await userEvent.click(within(prehliadac).getByTestId('feed-post-tags-toggle'));

    expect(within(prehliadac).getByTestId('feed-photo-viewer-top')).toBeInTheDocument();
    expect(within(prehliadac).getByTestId('feed-photo-viewer-actions')).toBeInTheDocument();
  });

  it('vlastné označenie na siedmom mieste je medzi tromi na prvom mieste', async () => {
    const prehliadac = await otvorPrehliadac(prispevok({ tagged_users: oznaceni(8, 7) }));

    const mena = within(prehliadac)
      .getAllByTestId(/^feed-post-tag-\d+$/)
      .map((polozka) => polozka.textContent);
    expect(mena).toEqual(['@Označený 7', '@Označený 1', '@Označený 2']);
  });
});

describe('odstránenie vlastného označenia z prehliadača', () => {
  it('„x“ otvorí potvrdenie, po potvrdení zavolá server pre príspevok a označenie zmizne z prehliadača aj z karty', async () => {
    mockedRemove.mockResolvedValue(undefined);
    const onSelfTagRemoved = jest.fn();
    const prehliadac = await otvorPrehliadac(prispevok(), onSelfTagRemoved);

    await userEvent.click(within(prehliadac).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-photo-viewer-tag-remove-confirm');
    expect(potvrdenie).toHaveTextContent('Naozaj chceš odstrániť svoje označenie z tohto príspevku?');
    expect(potvrdenie).toHaveTextContent('Príspevok ostane zverejnený, zmizne len tvoje označenie.');
    const akcia = within(potvrdenie).getByTestId('feed-photo-viewer-tag-remove-confirm-action');
    expect(akcia).toHaveTextContent('Odstrániť označenie');
    await userEvent.click(akcia);

    await waitFor(() => expect(mockedRemove).toHaveBeenCalledWith(7));
    await waitFor(() =>
      expect(screen.queryByTestId('feed-photo-viewer-tag-remove-confirm')).not.toBeInTheDocument(),
    );
    expect(within(prehliadac).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(within(prehliadac).getByTestId('feed-post-tag-1')).toBeInTheDocument();
    expect(toastSuccess).toHaveBeenCalledWith('Označenie bolo odstránené.');
    expect(onSelfTagRemoved).toHaveBeenCalledTimes(1);
    expect(onSelfTagRemoved).toHaveBeenCalledWith(7);

    // Karta pod prehliadačom si označenie odstránila tiež.
    await userEvent.click(within(prehliadac).getByTestId('feed-photo-viewer-close'));
    await waitFor(() => expect(screen.queryByTestId('feed-photo-viewer')).not.toBeInTheDocument());
    expect(screen.queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(screen.getByTestId('feed-post-tag-1')).toBeInTheDocument();
  });

  it('po odstránení sa pri opätovnom otvorení prehliadača označenie už neukáže', async () => {
    mockedRemove.mockResolvedValue(undefined);
    const prehliadac = await otvorPrehliadac();
    await userEvent.click(within(prehliadac).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-photo-viewer-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-photo-viewer-tag-remove-confirm-action'));
    await waitFor(() => expect(mockedRemove).toHaveBeenCalledTimes(1));
    await userEvent.click(within(prehliadac).getByTestId('feed-photo-viewer-close'));
    await waitFor(() => expect(screen.queryByTestId('feed-photo-viewer')).not.toBeInTheDocument());

    await userEvent.click(screen.getByTestId('feed-image-open-11'));
    const znova = await screen.findByTestId('feed-photo-viewer');

    expect(within(znova).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument();
    expect(within(znova).queryByTestId('feed-post-tag-remove')).not.toBeInTheDocument();
  });

  it('pri chybe servera označenie aj potvrdenie ostanú a ukáže sa chybová hláška', async () => {
    mockedRemove.mockRejectedValue(new Error('chyba'));
    const onSelfTagRemoved = jest.fn();
    const prehliadac = await otvorPrehliadac(prispevok(), onSelfTagRemoved);

    await userEvent.click(within(prehliadac).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-photo-viewer-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-photo-viewer-tag-remove-confirm-action'));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Označenie sa nepodarilo odstrániť.'));
    expect(screen.getByTestId('feed-photo-viewer-tag-remove-confirm')).toBeInTheDocument();
    expect(within(prehliadac).getByTestId('feed-post-tag-2')).toBeInTheDocument();
    expect(onSelfTagRemoved).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('zrušenie potvrdenia nezavolá server a označenie ostane', async () => {
    const prehliadac = await otvorPrehliadac();

    await userEvent.click(within(prehliadac).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-photo-viewer-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByRole('button', { name: /zrušiť/i }));

    expect(mockedRemove).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByTestId('feed-photo-viewer-tag-remove-confirm')).not.toBeInTheDocument(),
    );
    expect(within(prehliadac).getByTestId('feed-post-tag-2')).toBeInTheDocument();
  });
});

describe('samostatný prehliadač bez karty pod ním', () => {
  it('označenie odstránené z prehliadača zmizne aj bez ohlásenia karte', async () => {
    mockedRemove.mockResolvedValue(undefined);
    render(<FeedPhotoViewer post={prispevok()} initialIndex={0} onClose={jest.fn()} />);
    const prehliadac = await screen.findByTestId('feed-photo-viewer');

    await userEvent.click(within(prehliadac).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-photo-viewer-tag-remove-confirm');
    await userEvent.click(within(potvrdenie).getByTestId('feed-photo-viewer-tag-remove-confirm-action'));

    await waitFor(() => expect(mockedRemove).toHaveBeenCalledWith(7));
    await waitFor(() => expect(within(prehliadac).queryByTestId('feed-post-tag-2')).not.toBeInTheDocument());
    expect(within(prehliadac).getByTestId('feed-post-tag-1')).toBeInTheDocument();
    expect(within(prehliadac).queryByTestId('feed-post-tag-remove')).not.toBeInTheDocument();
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
    const prehliadac = await otvorPrehliadac();

    await userEvent.click(within(prehliadac).getByTestId('feed-post-tag-remove'));
    const potvrdenie = await screen.findByTestId('feed-photo-viewer-tag-remove-confirm');
    const akcia = within(potvrdenie).getByTestId('feed-photo-viewer-tag-remove-confirm-action');
    await userEvent.click(akcia);

    await waitFor(() => expect(akcia).toHaveTextContent('Odstraňujem...'));
    expect(akcia).toBeDisabled();

    await act(async () => {
      dokonci();
    });
    await waitFor(() =>
      expect(screen.queryByTestId('feed-photo-viewer-tag-remove-confirm')).not.toBeInTheDocument(),
    );
  });
});

describe('meno v prehliadači otvorí profil', () => {
  it('ťuk na meno zavrie prehliadač a otvorí profil označeného', async () => {
    const prehliadac = await otvorPrehliadac();

    await userEvent.click(within(prehliadac).getByRole('button', { name: '@Označený 3' }));

    expect(profileEvent).toHaveBeenCalledTimes(1);
    expect(profileEvent).toHaveBeenLastCalledWith('oznaceny-3');
    await waitFor(() => expect(screen.queryByTestId('feed-photo-viewer')).not.toBeInTheDocument());
  });
});
