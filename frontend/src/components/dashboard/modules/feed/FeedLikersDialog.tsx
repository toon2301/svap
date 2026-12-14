'use client';

/**
 * Zoznam ľudí, čo dali lajk – príspevku, komentáru, ponuke, položke portfólia alebo profilu.
 *
 * Jeden dialóg pre všetky prípady: líši sa len zdroj dát, nie správanie. Príspevok a komentár Nástenky
 * určuje `postId` (a `commentId`), ostatné druhy `source` (nález 262, `likers/likersApi.ts`). Rovnaký
 * obal ako ostatné feed dialógy (`useFeedDialog` – Escape, fokus dovnútra,
 * Tab trap, návrat fokusu), mobil ako spodný panel, desktop ako centrovaný
 * modal.
 *
 * Donačítavanie je TLAČIDLOM, nie nekonečným scrollom: je to jednorazovo
 * otvorený zoznam, nie priebežne sledovaná sekcia ako komentáre.
 *
 * Blokovaných používateľov odfiltruje backend, takže tu netreba nič riešiť.
 *
 * Zoznam, ktorý divák nesmie vidieť, ukáže vetu „Zoznam lajkujúcich nie je dostupný.“ (R56): pri `source` ju vyvolá 404
 * zo servera a pri každom zdroji aj prázdna odpoveď, keď karta hlási aspoň jeden lajk (`expectedCount`; server posiela
 * zoznam bez počtu, takže „všetci lajkujúci sú skrytí“ sa dá poznať len z počtu na karte).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/contexts/LanguageContext';
import InitialsAvatar from '@/components/shared/InitialsAvatar';
import { useFeedDialog } from './useFeedDialog';
import { isLikersNotFound, listLikers, type LikersSource } from '../likers/likersApi';
import {
  listFeedCommentLikers,
  listFeedPostLikers,
  type FeedUserSummary,
} from '@/lib/feedApi';

const LIKERS_PAGE_SIZE = 20;

type FeedLikersDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Počet lajkov z karty: prázdny zoznam pri počte nad nulou znamená, že všetci lajkujúci sú skrytí (R56). */
  expectedCount?: number;
  /** Otvorenie profilu po kliknutí na človeka; bez neho sa pošle okenná udalosť `goToUserProfile` (počúva dashboard). */
  onOpenProfile?: (identifier: string) => void;
} & (
  | {
      postId: number;
      /** Keď je vyplnené, zoznam patrí komentáru; inak príspevku. */
      commentId?: number | null;
      source?: undefined;
    }
  | {
      /** Ponuka, položka portfólia alebo profil; zoznam má prednosť pred `postId` a `commentId`. */
      source: LikersSource;
      postId?: undefined;
      commentId?: undefined;
    }
);

export default function FeedLikersDialog({
  open,
  onClose,
  postId,
  commentId,
  source,
  expectedCount,
  onOpenProfile,
}: FeedLikersDialogProps) {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [users, setUsers] = useState<FeedUserSummary[]>([]);
  const [nextUrl, setNextUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const requestGeneration = useRef<{ cancelled: boolean } | null>(null);

  useEffect(() => setMounted(true), []);

  // `source` je objekt a volajúci ho tvorí pri každom vykreslení, preto sa sleduje len jeho druh a id (inak by sa
  // zoznam načítal znova pri každom vykreslení).
  const sourceKind = source?.kind;
  const sourceId = source?.id;

  const fetchPage = useCallback(
    (params: { pageSize?: number; cursorUrl?: string | null }) => {
      if (sourceKind !== undefined && sourceId !== undefined) {
        return listLikers({ kind: sourceKind, id: sourceId }, params);
      }
      return commentId
        ? listFeedCommentLikers(postId as number, commentId, params)
        : listFeedPostLikers(postId as number, params);
    },
    [postId, commentId, sourceKind, sourceId],
  );

  useEffect(() => {
    if (!open) return;
    const generation = { cancelled: false };
    requestGeneration.current = generation;
    setUsers([]);
    setNextUrl(null);
    setLoadingMore(false);
    setLoading(true);
    setFailed(false);
    setUnavailable(false);
    fetchPage({ pageSize: LIKERS_PAGE_SIZE })
      .then((page) => {
        if (generation.cancelled) return;
        setUsers(page.results);
        setNextUrl(page.next);
      })
      .catch((error) => {
        if (generation.cancelled) return;
        // 404 pri novom zdroji: server rovnako odpovedá pri skrytej ponuke, bloku aj zmazanej položke (R56).
        if (sourceKind !== undefined && isLikersNotFound(error)) setUnavailable(true);
        else setFailed(true);
      })
      .finally(() => {
        if (!generation.cancelled) setLoading(false);
      });
    return () => {
      // Zneplatní aj dočítavanie pri zatvorení, zmene zdroja a návrate na ten istý zdroj.
      generation.cancelled = true;
    };
  }, [open, fetchPage, sourceKind]);

  const dialogRef = useFeedDialog({ open, onClose, canClose: true, ready: mounted });

  const handleLoadMore = async () => {
    if (!nextUrl || loadingMore) return;
    const generation = requestGeneration.current;
    if (!generation || generation.cancelled) return;
    setLoadingMore(true);
    try {
      const page = await fetchPage({ cursorUrl: nextUrl });
      if (generation.cancelled) return;
      setUsers((current) => {
        const seen = new Set(current.map((user) => user.id));
        return [...current, ...page.results.filter((user) => !seen.has(user.id))];
      });
      setNextUrl(page.next);
    } catch {
      // Ticho: zoznam ostáva použiteľný, tlačidlo sa dá skúsiť znova.
    } finally {
      if (!generation.cancelled) setLoadingMore(false);
    }
  };

  const goToProfile = (user: FeedUserSummary) => {
    const identifier = user.slug || String(user.id);
    if (onOpenProfile) {
      onClose();
      onOpenProfile(identifier);
      return;
    }
    if (typeof window === 'undefined') return;
    onClose();
    // Rovnaký globálny event ako pri otvorení profilu z karty príspevku.
    window.dispatchEvent(new CustomEvent('goToUserProfile', { detail: { identifier } }));
  };

  // Server pri 404 nepovie dôvod, pri prázdnej odpovedi ho prezradí len počet lajkov na karte (R56).
  const hidden = unavailable || (!loading && !failed && users.length === 0 && (expectedCount ?? 0) > 0);

  if (!open || !mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feed-likers-title"
      data-testid="feed-likers-dialog"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex max-h-[80vh] w-full max-w-sm flex-col overflow-hidden rounded-t-2xl border border-gray-200 bg-white shadow-xl sm:max-h-[70vh] sm:rounded-2xl dark:border-gray-800 dark:bg-[#0f0f10]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2
            id="feed-likers-title"
            className="text-base font-semibold text-gray-900 dark:text-white"
          >
            {t('feed.likersTitle', 'Páči sa im to')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close', 'Zavrieť')}
            className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto subtle-scrollbar px-2 py-2">
          {loading ? (
            <p className="px-2 py-4 text-sm text-gray-500 dark:text-gray-400">
              {t('common.loading', 'Načítavam...')}
            </p>
          ) : hidden ? (
            <p
              data-testid="feed-likers-unavailable"
              className="px-2 py-4 text-sm text-gray-500 dark:text-gray-400"
            >
              {t('feed.likersUnavailable', 'Zoznam lajkujúcich nie je dostupný.')}
            </p>
          ) : failed ? (
            <p className="px-2 py-4 text-sm text-gray-500 dark:text-gray-400">
              {t('feed.likersLoadError', 'Zoznam sa nepodarilo načítať.')}
            </p>
          ) : users.length === 0 ? (
            <p
              data-testid="feed-likers-empty"
              className="px-2 py-4 text-sm text-gray-500 dark:text-gray-400"
            >
              {t('feed.likersEmpty', 'Zatiaľ nikto.')}
            </p>
          ) : (
            <ul>
              {users.map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => goToProfile(user)}
                    data-testid={`feed-liker-${user.id}`}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <InitialsAvatar
                      name={user.display_name}
                      avatarUrl={user.avatar_url}
                      size="sm"
                    />
                    <span className="truncate text-sm font-medium text-gray-900 dark:text-white">
                      {user.display_name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {nextUrl && !loading ? (
            <button
              type="button"
              onClick={() => void handleLoadMore()}
              disabled={loadingMore}
              data-testid="feed-likers-load-more"
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-purple-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              {loadingMore
                ? t('common.loading', 'Načítavam...')
                : t('feed.loadMore', 'Zobraziť ďalšie')}
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
