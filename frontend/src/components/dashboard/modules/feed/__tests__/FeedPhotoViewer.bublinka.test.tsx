/**
 * Zoznam lajkujúcich z bublinky vo fotoprehliadači (nález 262, krok A5; R51 a R56). Celý prehliadač pod kartou vo feede
 * so skutočným `LanguageProvider` (slovensky a anglicky; očakávané znenia sú zapísané výslovne) a skutočným
 * `FeedLikersDialog`; mockuje sa len sieťový klient `feedApi`. Odpoveď zoznamu nenesie počet, takže „všetci lajkujúci sú
 * skrytí“ sa pozná len z počtu lajkov na prehliadači: dialóg musí dostať `expectedCount`, inak by pri prázdnom zozname
 * ukázal „Zatiaľ nikto.“ namiesto vety o nedostupnom zozname.
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedPostCard from '../FeedPostCard';
import { resetOverlayLayers } from '../../shared/overlayLayers';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import type { FeedPost } from '@/lib/feedApi';

jest.unmock('@/contexts/LanguageContext');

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

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

// Prehliadač sa otvára len na mobile.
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

const feedApi = jest.requireMock('@/lib/feedApi');
const mockedListLikers = feedApi.listFeedPostLikers as jest.Mock;

const autor = {
  id: 10,
  display_name: 'Jana Nováková',
  slug: 'jana',
  user_type: 'individual',
  avatar_url: null,
};

function post(pocetLajkov: number): FeedPost {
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
    tagged_users: [],
    likes_count: pocetLajkov,
    comments_count: 0,
    is_liked_by_me: false,
    can_manage: false,
    created_at: '2026-01-01T10:00:00Z',
  } as unknown as FeedPost;
}

/** Vykreslí kartu vo feede, ťukne na fotku (otvorí prehliadač) a vráti prehliadač. */
async function otvorPrehliadac(jazyk: 'sk' | 'en', pocetLajkov: number) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  render(
    <LanguageProvider>
      <FeedPostCard post={post(pocetLajkov)} />
    </LanguageProvider>,
  );
  await userEvent.click(screen.getByTestId('feed-image-open-11'));
  return await screen.findByTestId('feed-photo-viewer');
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  resetOverlayLayers();
  feedApi.listFeedPostComments.mockResolvedValue({ results: [], next: null, previous: null, count: 0 });
});

describe.each([
  ['sk', 'Zoznam lajkujúcich nie je dostupný.'],
  ['en', 'The list of people who liked this is not available.'],
] as const)('Zoznam lajkujúcich z bublinky vo fotoprehliadači (%s)', (jazyk, vetaSkryty) => {
  it('keď sú všetci lajkujúci skrytí, ukáže vetu o nedostupnom zozname a nie „Zatiaľ nikto“', async () => {
    mockedListLikers.mockResolvedValue({ results: [], next: null, previous: null, count: 0 });
    await otvorPrehliadac(jazyk, 2);

    await userEvent.click(screen.getByTestId('feed-photo-viewer-likers-bubble'));

    expect(await screen.findByTestId('feed-likers-unavailable')).toHaveTextContent(vetaSkryty);
    expect(screen.queryByTestId('feed-likers-empty')).toBeNull();
    expect(mockedListLikers).toHaveBeenCalledWith(7, expect.anything());
  });

  it('keď server pošle lajkujúcich, ukáže ich a vetu o nedostupnom zozname nie', async () => {
    mockedListLikers.mockResolvedValue({
      results: [{ id: 31, display_name: 'Boris', slug: 'boris', user_type: 'individual', avatar_url: null }],
      next: null,
      previous: null,
      count: 1,
    });
    await otvorPrehliadac(jazyk, 1);

    await userEvent.click(screen.getByTestId('feed-photo-viewer-likers-bubble'));

    expect(await screen.findByTestId('feed-liker-31')).toHaveTextContent('Boris');
    expect(screen.queryByTestId('feed-likers-unavailable')).toBeNull();
  });
});

describe('Zoznam lajkujúcich z bublinky vo fotoprehliadači: bez bubliny pri nule', () => {
  it('pri nule lajkov bublinka nie je, ťuk na číslo zoznam neotvorí a zoznam sa nevolá', async () => {
    await otvorPrehliadac('sk', 0);

    expect(screen.queryByTestId('feed-photo-viewer-likers-bubble')).toBeNull();
    await userEvent.click(screen.getByTestId('feed-photo-viewer-like-count'));

    expect(screen.queryByTestId('feed-likers-dialog')).toBeNull();
    expect(mockedListLikers).not.toHaveBeenCalled();
  });
});

describe('Zoznam lajkujúcich z bublinky vo fotoprehliadači: bublinka sleduje počet lajkov', () => {
  it('po lajku z nuly sa bublinka objaví a po jeho zrušení zmizne', async () => {
    feedApi.likeFeedPost.mockResolvedValue({ is_liked_by_me: true, likes_count: 1 });
    feedApi.unlikeFeedPost.mockResolvedValue({ is_liked_by_me: false, likes_count: 0 });
    await otvorPrehliadac('sk', 0);
    expect(screen.queryByTestId('feed-photo-viewer-likers-bubble')).toBeNull();

    await userEvent.click(screen.getByTestId('feed-photo-viewer-like'));

    expect(await screen.findByTestId('feed-photo-viewer-likers-bubble')).toBeInTheDocument();
    expect(screen.getByTestId('feed-photo-viewer-like-count')).toHaveTextContent('1');

    await userEvent.click(screen.getByTestId('feed-photo-viewer-like'));

    await waitFor(() => expect(screen.queryByTestId('feed-photo-viewer-likers-bubble')).toBeNull());
    expect(screen.getByTestId('feed-photo-viewer-like-count')).toHaveTextContent('0');
    expect(feedApi.likeFeedPost).toHaveBeenCalledTimes(1);
    expect(feedApi.unlikeFeedPost).toHaveBeenCalledTimes(1);
  });
});
