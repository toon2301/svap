/**
 * Hláška pri donačítaní odpovedí patrí len aktuálnemu dopytu (nález 353, K101).
 *
 * Rovnako ako `loadMore` pri komentároch: dopyt, ktorý medzitým zneplatnila mutácia (pridaný alebo zmazaný komentár)
 * alebo prechod na iný príspevok, sa po zlyhaní neohlási ani nepozastaví donačítavanie. Správanie celého komponentu
 * (opakovaný pokus sentinela) overuje `FeedPostComments.repliesPauseStale.test.tsx`.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import { listFeedCommentReplies, listFeedPostComments, type FeedPostComment } from '@/lib/feedApi';
import { useFeedCommentsLoader } from '../useFeedCommentsLoader';

jest.mock('@/lib/feedApi', () => ({
  listFeedPostComments: jest.fn(),
  listFeedCommentReplies: jest.fn(),
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

const mockedList = listFeedPostComments as jest.MockedFunction<typeof listFeedPostComments>;
const mockedReplies = listFeedCommentReplies as jest.MockedFunction<typeof listFeedCommentReplies>;
const toastError = toast.error as unknown as jest.Mock;

const COMMENT = { id: 1, replies: [], replies_count: 3 } as unknown as FeedPostComment;

describe('useFeedCommentsLoader – hláška pri zlyhaní odpovedí', () => {
  let rejectReplies: (error: unknown) => void = () => undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedList.mockResolvedValue({ results: [COMMENT], next: null, previous: null, count: 1 });
    mockedReplies.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectReplies = reject;
        }),
    );
  });

  /** Načíta komentáre a spustí donačítanie odpovedí, ktoré ostane rozbehnuté. */
  async function spustiDopytNaOdpovede() {
    const hook = renderHook(
      ({ postId }) =>
        useFeedCommentsLoader({ postId, t: (key: string) => key, announceNewComments: jest.fn() }),
      { initialProps: { postId: 5 } },
    );
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    let dopyt: Promise<boolean> = Promise.resolve(true);
    act(() => {
      dopyt = hook.result.current.loadMoreReplies(COMMENT.id);
    });
    return { ...hook, dopyt: () => dopyt };
  }

  async function zlyhaj(dopyt: () => Promise<boolean>): Promise<boolean> {
    let vysledok = true;
    await act(async () => {
      rejectReplies(new Error('Network Error'));
      vysledok = await dopyt();
    });
    return vysledok;
  }

  it('zlyhanie aktuálneho dopytu ohlási a donačítavanie odpovedí pozastaví', async () => {
    const { result, dopyt, unmount } = await spustiDopytNaOdpovede();

    expect(await zlyhaj(dopyt)).toBe(false);

    expect(toastError).toHaveBeenCalledTimes(1);
    expect(toastError).toHaveBeenCalledWith('feed.repliesLoadError');
    expect(result.current.repliesPaused).toBe(true);
    unmount();
  });

  it('po mutácii počas dopytu zlyhanie neohlási ani nepozastaví', async () => {
    const { result, dopyt, unmount } = await spustiDopytNaOdpovede();
    // To isté robí pridanie, úprava alebo zmazanie komentára v `useFeedCommentMutations`.
    act(() => {
      result.current.loadSeqRef.current += 1;
    });

    expect(await zlyhaj(dopyt)).toBe(false);

    expect(toastError).not.toHaveBeenCalled();
    expect(result.current.repliesPaused).toBe(false);
    unmount();
  });

  it('po prechode na iný príspevok zlyhanie starého dopytu neohlási', async () => {
    const { result, rerender, dopyt, unmount } = await spustiDopytNaOdpovede();
    rerender({ postId: 6 });
    await waitFor(() => expect(mockedList).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(await zlyhaj(dopyt)).toBe(false);

    expect(toastError).not.toHaveBeenCalled();
    expect(result.current.repliesPaused).toBe(false);
    unmount();
  });
});
