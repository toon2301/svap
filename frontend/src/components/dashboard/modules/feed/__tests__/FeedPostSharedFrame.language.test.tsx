/**
 * Rám pôvodného príspevku a nápis „Znovu zdieľané“ pri prezdieľaní (R170, nález 504) pod skutočným `LanguageProvider`.
 *
 * Vlastné aj cudzie zdieľanie delí text zdieľajúceho od pôvodného príspevku rám s menom pôvodného autora. Nápis „Znovu
 * zdieľané“ má karta na Nástenke aj obrazovka príspevku na mobile, ktorá ho predtým nemala. Texty číta skutočný
 * poskytovateľ jazyka, aby chýbajúci kľúč neprešiel pod slovenským záložným textom z globálneho mocku.
 */
import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import FeedPostCard from '../FeedPostCard';
import FeedPostMobileDetail from '../FeedPostMobileDetail';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import { resetOverlayLayers } from '../../shared/overlayLayers';
import type { FeedPost } from '@/lib/feedApi';

jest.unmock('@/contexts/LanguageContext');

jest.mock('@/lib/feedApi', () => ({
  FEED_COMMENT_MAX_LENGTH: 500,
  getFeedPost: jest.fn(() => new Promise(() => {})),
  listFeedPostComments: jest.fn(() => Promise.resolve({ results: [], next: null, previous: null, count: 0 })),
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

let mockIsMobile = false;

jest.mock('@/hooks', () => ({
  useIsMobile: () => mockIsMobile,
  useIsMobileState: () => ({ isMobile: mockIsMobile, isResolved: true }),
}));

jest.mock('../../shared/useProtectedImage', () => ({
  useProtectedImage: (src: string | null) => ({ resolvedSrc: src, isProtected: false, isLoading: false, isError: false }),
}));

jest.mock('../../messages/DesktopEmojiPickerButton', () => ({
  DesktopEmojiPickerButton: ({ ariaLabel }: { ariaLabel: string }) => <button type="button" aria-label={ariaLabel} />,
}));

jest.mock('../../messages/GroupUserPicker', () => ({
  GroupUserPicker: () => <div />,
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/dashboard',
  useSearchParams: () => new URLSearchParams(),
}));

// Karta je `motion.article`; globálna atrapa z `jest.setup.js` ho nepozná.
jest.mock('framer-motion', () => ({
  motion: {
    article: ({ children, ...props }: React.ComponentProps<'article'>) => <article {...props}>{children}</article>,
    div: 'div',
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  useIsPresent: () => true,
  useReducedMotion: () => false,
}));

/** Očakávané znenia sú zapísané výslovne pre každý jazyk, nie odvodené z kódu. */
const ZNOVU: Array<[string, string]> = [
  ['sk', 'Znovu zdieľané'],
  ['en', 'Reshared'],
  ['de', 'Erneut geteilt'],
];

const autor = { id: 10, display_name: 'Ján Autor', slug: 'jan', user_type: 'individual', avatar_url: null };
const iny = { id: 21, display_name: 'Eva Iná', slug: 'eva', user_type: 'individual', avatar_url: null };

function prezdielanie(povodny: typeof autor, fotka: string | null = null): FeedPost {
  return {
    id: 7,
    post_type: 'shared_feed_post',
    caption: 'Text zdieľajúceho',
    author: autor,
    images: [],
    shared_content: {
      type: 'feed_post',
      title: '',
      category: '',
      caption: 'Pôvodný text',
      id: 9,
      owner: povodny,
      owner_display_name: povodny.display_name,
      thumbnail_url: fotka,
      is_seeking: null,
      price_negotiable: null,
      price_from: null,
      price_currency: '',
    },
    shared_content_unavailable: false,
    tagged_users: [],
    likes_count: 0,
    comments_count: 0,
    is_liked_by_me: false,
    can_manage: false,
    created_at: '2026-01-01T10:00:00Z',
  } as unknown as FeedPost;
}

function ukaz(jazyk: string, uzol: React.ReactElement) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  return render(<LanguageProvider>{uzol}</LanguageProvider>);
}

/** Rám pôvodného príspevku a v ňom riadok s menom pôvodného autora. */
function ocakavajRamSAutorom(meno: string) {
  const ram = screen.getByTestId('feed-shared-post-preview');
  expect(ram).toHaveClass('rounded-2xl', 'border');
  expect(within(ram).getByTestId('feed-shared-card-owner')).toHaveTextContent(meno);
  expect(ram).toHaveTextContent('Pôvodný text');
  expect(ram).not.toHaveTextContent('Text zdieľajúceho');
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  resetOverlayLayers();
  mockIsMobile = false;
});

describe('prezdieľanie príspevku: rám pôvodného obsahu a nápis (R170)', () => {
  it.each(ZNOVU)('%s: karta vlastného zdieľania má nápis a rám s pôvodným autorom', async (jazyk, text) => {
    ukaz(jazyk, <FeedPostCard post={prezdielanie(autor)} />);

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.getByTestId('feed-shared-label')).toHaveTextContent(text);
    ocakavajRamSAutorom('Ján Autor');
  });

  it.each(ZNOVU)('%s: mobilná obrazovka vlastného zdieľania má nápis nad textom a rám s autorom', async (jazyk, text) => {
    mockIsMobile = true;
    ukaz(jazyk, <FeedPostMobileDetail post={prezdielanie(autor)} onClose={jest.fn()} />);

    const napis = await screen.findByTestId('feed-shared-label');
    await screen.findByText(text);
    expect(napis).toHaveTextContent(text);
    expect(napis.compareDocumentPosition(screen.getByTestId('feed-mobile-detail-caption'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    ocakavajRamSAutorom('Ján Autor');
  });

  it('cudzie zdieľanie na karte: nápis menuje zdieľajúceho, rám pôvodného autora', async () => {
    ukaz('en', <FeedPostCard post={prezdielanie(iny)} />);

    expect(await screen.findByTestId('feed-shared-label')).toHaveTextContent('Ján Autor');
    expect(screen.queryByText('Reshared')).not.toBeInTheDocument();
    ocakavajRamSAutorom('Eva Iná');
  });

  it('cudzie zdieľanie na mobilnej obrazovke: bez nápisu, rám s pôvodným autorom', async () => {
    mockIsMobile = true;
    ukaz('sk', <FeedPostMobileDetail post={prezdielanie(iny)} onClose={jest.fn()} />);

    await screen.findByTestId('feed-mobile-detail-shared');
    expect(screen.queryByTestId('feed-shared-label')).not.toBeInTheDocument();
    ocakavajRamSAutorom('Eva Iná');
  });

  it('prezdieľaný príspevok s fotkou: text aj fotka sú v tom istom ráme', async () => {
    ukaz('sk', <FeedPostCard post={prezdielanie(iny, 'http://api.test/zdielany.webp')} />);

    await screen.findByTestId('feed-shared-label');
    const ram = screen.getByTestId('feed-shared-post-preview');
    expect(ram).toContainElement(screen.getByTestId('feed-shared-card-media'));
    expect(ram).toContainElement(screen.getByTestId('feed-shared-caption'));
    // Fotka siaha po okraje rámu (záporné okraje ruší jeho `p-3`), aby v ňom nevznikol druhý rám okolo nej.
    expect(screen.getByTestId('feed-shared-card-media')).toHaveClass('-mx-3', '-mb-3');
  });
});
