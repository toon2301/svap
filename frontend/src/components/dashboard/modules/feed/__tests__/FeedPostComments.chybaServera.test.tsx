import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import {
  createFeedPostComment,
  getFeedPost,
  listFeedPostComments,
  updateFeedPostComment,
  type FeedCommentPage,
  type FeedPostComment,
} from '@/lib/feedApi';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import FeedPostComments from '../FeedPostComments';
import { resetAnnouncedFeedPosts } from '../feedPostGone';

jest.unmock('@/contexts/LanguageContext');

/**
 * Komentáre pod príspevkom (časť 5B nálezu 385): pridanie komentára, odpoveď a úprava komentára ukážu chybu servera
 * v hlásení (toast) v jazyku rozhrania podľa kódu `error_code`, v slovenčine ostáva text zo servera. Číslo v texte
 * (najviac znakov) sa dosadí z `error_params`. Zmiznutý príspevok sa hlási naďalej jednou neutrálnou vetou, nie
 * prekladom kódu. Test beží so skutočným `LanguageProvider` (katalóg aj prekladač chýb ako v aplikácii), nie
 * s vymysleným `t`.
 */

type Katalog = { apiErrors: Record<string, string>; feed: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

jest.mock('@/lib/feedApi', () => ({
  FEED_COMMENT_MAX_LENGTH: 500,
  getFeedPost: jest.fn(),
  listFeedPostComments: jest.fn(),
  listFeedCommentReplies: jest.fn(),
  createFeedPostComment: jest.fn(),
  updateFeedPostComment: jest.fn(),
  deleteFeedPostComment: jest.fn(),
  likeFeedPostComment: jest.fn(),
  unlikeFeedPostComment: jest.fn(),
  listFeedCommentLikers: jest.fn(),
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('../../messages/DesktopEmojiPickerButton', () => ({
  DesktopEmojiPickerButton: () => null,
}));

const mockedList = listFeedPostComments as jest.MockedFunction<typeof listFeedPostComments>;
const mockedCreate = createFeedPostComment as jest.MockedFunction<typeof createFeedPostComment>;
const mockedUpdate = updateFeedPostComment as jest.MockedFunction<typeof updateFeedPostComment>;
const mockedGetPost = getFeedPost as jest.MockedFunction<typeof getFeedPost>;
const mockedToastError = jest.requireMock('react-hot-toast').default.error as jest.Mock;
const mockedToastSuccess = jest.requireMock('react-hot-toast').default.success as jest.Mock;

const POST_ID = 5;

const autor = {
  id: 1,
  display_name: 'Jana',
  slug: 'jana',
  user_type: 'individual',
  avatar_url: null,
};

/** Vlastný komentár, ktorý sa dá upraviť, zmazať aj odpovedať naň. */
function komentar(id: number, text: string): FeedPostComment {
  return {
    id,
    text,
    author: autor,
    can_delete: true,
    can_edit: true,
    likes_count: 0,
    is_liked_by_me: false,
    parent_comment_id: null,
    replies: [],
    replies_count: 0,
    created_at: '2026-01-01',
  } as FeedPostComment;
}

function stranka(results: FeedPostComment[]): FeedCommentPage {
  return { results, next: null, previous: null, count: results.length };
}

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: Record<string, unknown>, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

type Akcia = {
  nazov: string;
  /** Kľúč záložného textu akcie v katalógu `feed`, keď server žiadny text neposlal. */
  zalozny: 'commentCreateError' | 'replyCreateError' | 'commentUpdateError';
  /** Vyrobí zlyhanie samotnej akcie. */
  zlyhaj: (chyba: unknown) => void;
  /** Spustí akciu v rozhraní nad komentárom 1. */
  spusti: (jazyk: string) => Promise<void>;
};

const AKCIE: Record<'pridanie' | 'odpoveď' | 'úprava', Akcia> = {
  pridanie: {
    nazov: 'pridanie komentára',
    zalozny: 'commentCreateError',
    zlyhaj: (chyba) => mockedCreate.mockRejectedValueOnce(chyba),
    spusti: async (jazyk) => {
      await userEvent.type(screen.getByRole('textbox'), 'Môj nový komentár');
      await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].feed.commentSubmit }));
    },
  },
  odpoveď: {
    nazov: 'odpoveď na komentár',
    zalozny: 'replyCreateError',
    zlyhaj: (chyba) => mockedCreate.mockRejectedValueOnce(chyba),
    spusti: async () => {
      await userEvent.click(screen.getByTestId('feed-comment-reply-1'));
      const pole = await screen.findByTestId('feed-reply-composer');
      await userEvent.type(within(pole).getByRole('textbox'), 'Moja odpoveď');
      await userEvent.click(screen.getByTestId('feed-reply-submit'));
    },
  },
  úprava: {
    nazov: 'úprava komentára',
    zalozny: 'commentUpdateError',
    zlyhaj: (chyba) => mockedUpdate.mockRejectedValueOnce(chyba),
    spusti: async () => {
      await userEvent.click(screen.getByTestId('feed-comment-edit-1'));
      const pole = await screen.findByTestId('feed-comment-edit-composer-1');
      const textbox = within(pole).getByRole('textbox');
      await userEvent.clear(textbox);
      await userEvent.type(textbox, 'Upravený text');
      await userEvent.click(screen.getByTestId('feed-comment-edit-submit'));
    },
  },
};

/** Chyby, ktoré server pri týchto akciách skutočne posiela (kód, slovenský text, stav a parametre textu). */
const SCENARE = [
  {
    akcia: 'pridanie',
    kod: 'feed_comment_text_too_long',
    text: 'Komentár môže mať najviac 500 znakov.',
    stav: 400,
    params: { max: 500 },
  },
  {
    akcia: 'pridanie',
    kod: 'feed_comment_text_required',
    text: 'Komentár nesmie byť prázdny.',
    stav: 400,
    params: undefined,
  },
  {
    akcia: 'odpoveď',
    kod: 'feed_reply_depth_exceeded',
    text: 'Na odpoveď sa už odpovedať nedá.',
    stav: 400,
    params: undefined,
  },
  {
    akcia: 'odpoveď',
    kod: 'feed_comment_text_too_long',
    text: 'Komentár môže mať najviac 500 znakov.',
    stav: 400,
    params: { max: 500 },
  },
  {
    // Server vráti 404 aj vtedy, keď príspevok existuje a chýba len rodič odpovede; vtedy sa príspevok najprv overí.
    akcia: 'odpoveď',
    kod: 'feed_reply_parent_missing',
    text: 'Komentár, na ktorý odpovedáš, neexistuje.',
    stav: 404,
    params: undefined,
  },
  {
    akcia: 'úprava',
    kod: 'feed_comment_not_found',
    text: 'Komentár nebol nájdený.',
    stav: 404,
    params: undefined,
  },
  {
    // 403 pri úprave znamená „nemáš právo“, nie „príspevok zmizol“; príspevok sa najprv overí.
    akcia: 'úprava',
    kod: 'feed_comment_edit_forbidden',
    text: 'Na úpravu komentára nemáš oprávnenie.',
    stav: 403,
    params: undefined,
  },
  {
    akcia: 'úprava',
    kod: 'feed_comment_text_too_long',
    text: 'Komentár môže mať najviac 500 znakov.',
    stav: 400,
    params: { max: 500 },
  },
] as const;

const originalFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  mockedList.mockReset();
  mockedCreate.mockReset();
  mockedUpdate.mockReset();
  mockedGetPost.mockReset();
  localStorage.clear();
  global.fetch = jest.fn();
  // Čerstvý výsledok zisťovania krajiny v úložisku (bez volania `ipapi.co`).
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }));
  // Pamäť „o príspevku už vieme“ je v module, medzi prípadmi ju treba vyčistiť.
  resetAnnouncedFeedPosts();
  // Príspevok existuje; test zmiznutého príspevku si to prepíše.
  mockedGetPost.mockResolvedValue({ id: POST_ID } as never);
});

afterEach(() => {
  global.fetch = originalFetch;
  setApiErrorTranslator(null);
});

/** Vykreslí komentáre v jazyku rozhrania s jedným vlastným komentárom a počká, kým sa zobrazí. */
async function otvorKomentare(jazyk: string) {
  localStorage.setItem('appLocale', jazyk);
  mockedList.mockResolvedValue(stranka([komentar(1, 'Môj komentár')]));
  const onCountChange = jest.fn();
  render(
    <LanguageProvider>
      <FeedPostComments postId={POST_ID} onCountChange={onCountChange} />
    </LanguageProvider>,
  );
  await screen.findByText('Môj komentár');
  return onCountChange;
}

describe.each(JAZYKY)('komentáre v jazyku %s: chyba servera', (jazyk) => {
  it.each(SCENARE)('$akcia: $kod ukáže hlásenie v jazyku rozhrania', async ({ akcia, kod, text, stav, params }) => {
    const onCountChange = await otvorKomentare(jazyk);
    AKCIE[akcia].zlyhaj(chybaServera({ error: text, error_code: kod, ...(params ? { error_params: params } : {}) }, stav));

    await AKCIE[akcia].spusti(jazyk);

    const preklad = KATALOGY[jazyk].apiErrors[kod].replace('{max}', String(params?.max));
    const ocakavane = jazyk === 'sk' ? text : preklad;
    await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith(ocakavane));
    expect(mockedToastError).toHaveBeenCalledTimes(1);
    // Pri chybe sa nehlási úspech a počet pri ikone sa nepohne.
    expect(mockedToastSuccess).not.toHaveBeenCalled();
    expect(onCountChange).not.toHaveBeenCalled();
  });

  it.each(Object.keys(AKCIE) as (keyof typeof AKCIE)[])(
    '%s: výpadok siete ukáže záložný text akcie v jazyku rozhrania, nie hlášku knižnice',
    async (akcia) => {
      await otvorKomentare(jazyk);
      AKCIE[akcia].zlyhaj({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

      await AKCIE[akcia].spusti(jazyk);

      await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith(KATALOGY[jazyk].feed[AKCIE[akcia].zalozny]));
      expect(mockedToastError).toHaveBeenCalledTimes(1);
      expect(mockedToastError).not.toHaveBeenCalledWith('Network Error');
    },
  );

  it.each(Object.keys(AKCIE) as (keyof typeof AKCIE)[])(
    '%s: odpoveď 429 len s poľom `detail` ukáže záložný text akcie, nie anglickú vetu zo servera',
    async (akcia) => {
      await otvorKomentare(jazyk);
      AKCIE[akcia].zlyhaj(chybaServera({ detail: 'Request was throttled. Expected available in 30 seconds.' }, 429));

      await AKCIE[akcia].spusti(jazyk);

      await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith(KATALOGY[jazyk].feed[AKCIE[akcia].zalozny]));
      expect(mockedToastError).toHaveBeenCalledTimes(1);
    },
  );
});

describe('komentáre: chyby bez prekladu', () => {
  it.each(Object.keys(AKCIE) as (keyof typeof AKCIE)[])('%s: neznámy kód ukáže text zo servera, nie kľúč', async (akcia) => {
    await otvorKomentare('en');
    AKCIE[akcia].zlyhaj(chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    await AKCIE[akcia].spusti('en');

    await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith('Nová chyba zo servera.'));
    expect(mockedToastError).toHaveBeenCalledTimes(1);
  });

  it.each(Object.keys(AKCIE) as (keyof typeof AKCIE)[])('%s: chyba bez kódu ukáže text zo servera aj v cudzom jazyku', async (akcia) => {
    await otvorKomentare('de');
    AKCIE[akcia].zlyhaj(chybaServera({ error: 'Stará chyba bez kódu.' }, 400));

    await AKCIE[akcia].spusti('de');

    await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith('Stará chyba bez kódu.'));
    expect(mockedToastError).toHaveBeenCalledTimes(1);
  });
});

describe('komentáre: zmiznutý príspevok má prednosť pred prekladom kódu', () => {
  it.each([404, 403, 410])('pridanie komentára: %i ukáže vetu o zmiznutom príspevku v jazyku rozhrania', async (stav) => {
    await otvorKomentare('en');
    AKCIE.pridanie.zlyhaj(chybaServera({ error: 'Príspevok nebol nájdený.', error_code: 'feed_post_not_found' }, stav));

    await AKCIE.pridanie.spusti('en');

    await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith('This post is no longer available.'));
    // Jedna neutrálna veta, nie navyše preklad kódu „Post not found.“ ani záložný text akcie.
    expect(mockedToastError).toHaveBeenCalledTimes(1);
    expect(mockedToastError).not.toHaveBeenCalledWith('Post not found.');
  });

  it('odpoveď: 404, keď detail príspevku zlyhá rovnako, ukáže vetu o zmiznutom príspevku, nie preklad kódu', async () => {
    await otvorKomentare('de');
    AKCIE['odpoveď'].zlyhaj(chybaServera({ error: 'Komentár, na ktorý odpovedáš, neexistuje.', error_code: 'feed_reply_parent_missing' }, 404));
    mockedGetPost.mockRejectedValue(chybaServera({}, 404));

    await AKCIE['odpoveď'].spusti('de');

    await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith(KATALOGY.de.feed.postUnavailable));
    expect(mockedToastError).toHaveBeenCalledTimes(1);
    expect(mockedToastError).not.toHaveBeenCalledWith(KATALOGY.de.apiErrors.feed_reply_parent_missing);
  });

  it('úprava: 404, keď príspevok existuje, ukáže preklad kódu a overí príspevok jediným dopytom', async () => {
    await otvorKomentare('pl');
    AKCIE['úprava'].zlyhaj(chybaServera({ error: 'Komentár nebol nájdený.', error_code: 'feed_comment_not_found' }, 404));

    await AKCIE['úprava'].spusti('pl');

    await waitFor(() => expect(mockedToastError).toHaveBeenCalledWith(KATALOGY.pl.apiErrors.feed_comment_not_found));
    expect(mockedToastError).toHaveBeenCalledTimes(1);
    expect(mockedGetPost).toHaveBeenCalledTimes(1);
    expect(mockedGetPost).toHaveBeenCalledWith(POST_ID);
  });
});
