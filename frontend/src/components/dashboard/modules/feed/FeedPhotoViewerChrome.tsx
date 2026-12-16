'use client';

/**
 * Ovládacia vrstva mobilného prehliadača fotiek – všetko, čo leží NAD fotkou.
 *
 * Fotku samotnú (aj prepínanie medzi viacerými) rieši `ImageLightbox`; tento
 * komponent je len jeho `chrome`, takže o swipe, klávesnicu ani vrstvy sa
 * nestará. Hlavička s autorom, „..." menu a „X" je hore, dole je riadok akcií
 * a vpravo bublinka so zoznamom lajkujúcich (nález 262, krok A5; R51, návrh
 * `navrhy/mobil-fotka.png`). Popis príspevku a označení používatelia sa
 * posúvajú spolu pod hlavičkou.
 *
 * Čitateľnosť bieleho textu drží jemný gradient hore aj dole – nie plná
 * plocha, aby fotka pod ním ostala vidieť.
 */

import { useState } from 'react';
import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/contexts/LanguageContext';
import InitialsAvatar from '@/components/shared/InitialsAvatar';
import type { FeedPost } from '@/lib/feedApi';
import {
  BUBBLE_HEART_CLASSES,
  BUBBLE_SURFACE_CLASSES,
  HEART_PATH,
} from '../likers/likersBubbleShared';
import FeedPostCaption, { CARD_CAPTION_LINES } from './FeedPostCaption';
import FeedPostTagsLine from './FeedPostTagsLine';
import ShareIcon from './ShareIcon';
import { canOpenUserProfile, openUserProfile } from './feedProfileNavigation';
import { formatRelativeTime } from './feedRelativeTime';

/** Tmavý závoj za textom – dosť na čitateľnosť, nie nepriehľadný. */
const TOP_SCRIM =
  'bg-gradient-to-b from-black/75 via-black/45 to-transparent';
const BOTTOM_SCRIM =
  'bg-gradient-to-t from-black/75 via-black/45 to-transparent';

/** Spoločný vzhľad ikon v riadku akcií – biele na fotke, dotykový cieľ 44 px. */
const ACTION_BUTTON =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 text-white transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70';

/** Tlačidlá hore („..." menu a „X"): tmavý kruh 44 px, aby boli čitateľné aj na svetlej fotke. */
const TOP_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70';

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

type FeedPhotoViewerChromeProps = {
  post: FeedPost;
  isLiked: boolean;
  likesCount: number;
  commentsCount: number;
  onToggleLike: () => void;
  onOpenLikers: () => void;
  onOpenComments: () => void;
  onOpenShare: () => void;
  onOpenReport: () => void;
  onOpenEdit: () => void;
  onOpenDelete: () => void;
  /** Ťuk na „x“ pri vlastnom označení: otvorí potvrdenie odstránenia (nálezy 359 a 372). */
  onOpenTagRemove: () => void;
  onClose: () => void;
  /** Autor už príspevok nahlásil – položka v menu ostáva, ale je vyčerpaná. */
  reported: boolean;
};

export default function FeedPhotoViewerChrome({
  post,
  isLiked,
  likesCount,
  commentsCount,
  onToggleLike,
  onOpenLikers,
  onOpenComments,
  onOpenShare,
  onOpenReport,
  onOpenEdit,
  onOpenDelete,
  onOpenTagRemove,
  onClose,
  reported,
}: FeedPhotoViewerChromeProps) {
  const { t, locale } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const author = post.author;
  const authorName = author?.display_name || '';
  const caption = post.caption || '';
  const taggedUsers = post.tagged_users ?? [];
  const authorClickable = canOpenUserProfile(author);

  const openAuthorProfile = () =>
    openUserProfile(author, { beforeNavigate: onClose });

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Pás s akciami má vlastnú výšku. Pri nedostatku miesta sa zmenší iba
          posúvateľná časť pod hlavičkou. Ťuk mimo ovládania dopadne na fotku. */}
      <div
        data-testid="feed-photo-viewer-top"
        className={`flex min-h-0 flex-col px-3 pb-6 pt-3 ${TOP_SCRIM}`}
      >
        <div className="flex shrink-0 items-start gap-2">
          {/* Meno sa NIKDY nezalomí ani nepretečie: `min-w-0` + `truncate`
              nechajú „X" vpravo vždy jeho miesto. */}
          <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={openAuthorProfile}
              disabled={!authorClickable}
              data-testid="feed-photo-viewer-author"
              aria-label={t('feed.openProfile', 'Otvoriť profil')}
              className="flex min-w-0 items-center gap-2 rounded-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default"
            >
              <InitialsAvatar
                name={authorName}
                avatarUrl={author?.avatar_url}
                size="sm"
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">
                  {authorName}
                </span>
                <span className="block truncate text-xs text-white/70">
                  {formatRelativeTime(post.created_at, t, locale)}
                </span>
              </span>
            </button>
          </div>

          {/* „..." je vľavo od „X" (R51): menu sa preto otvára nadol, pod obe
              tlačidlá, pri pravom okraji skupiny. */}
          <div className="pointer-events-auto relative flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              data-testid="feed-photo-viewer-menu-trigger"
              aria-label={t('feed.postMenu', 'Možnosti príspevku')}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={TOP_BUTTON}
            >
              <EllipsisHorizontalIcon className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={onClose}
              data-testid="feed-photo-viewer-close"
              aria-label={t('common.close', 'Zavrieť')}
              className={TOP_BUTTON}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                data-testid="feed-photo-viewer-menu"
                aria-label={t('feed.postMenu', 'Možnosti príspevku')}
                className="absolute right-0 top-12 z-30 w-56 overflow-hidden rounded-xl border border-white/15 bg-[#101012] shadow-2xl"
              >
                {/* Zdieľanie tu ZÁMERNE nie je – má vlastnú ikonu v riadku
                    akcií a dve cesty k tej istej akcii len mätú. */}
                <button
                  type="button"
                  role="menuitem"
                  disabled={reported}
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenReport();
                  }}
                  data-testid="feed-photo-viewer-report"
                  className="block w-full px-4 py-3 text-left text-sm text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:text-white/40"
                >
                  {reported
                    ? t('feed.alreadyReported', 'Už nahlásené')
                    : t('feed.reportPost', 'Nahlásiť príspevok')}
                </button>
                {/* Upravovať aj mazať smie iba autor – rozhoduje o tom backend
                    cez `can_manage`, FE si to neodvodzuje sám. */}
                {post.can_manage ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenEdit();
                    }}
                    data-testid="feed-photo-viewer-edit"
                    className="block w-full border-t border-white/10 px-4 py-3 text-left text-sm text-white transition-colors hover:bg-white/10"
                  >
                    {t('feed.editPost', 'Upraviť príspevok')}
                  </button>
                ) : null}
                {post.can_manage ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenDelete();
                    }}
                    data-testid="feed-photo-viewer-delete"
                    className="block w-full border-t border-white/10 px-4 py-3 text-left text-sm text-red-400 transition-colors hover:bg-red-500/15"
                  >
                    {t('feed.deletePost', 'Zmazať príspevok')}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {caption || taggedUsers.length > 0 ? (
          <div
            role="region"
            aria-label={t('feed.postDetail', 'Detail príspevku')}
            tabIndex={0}
            data-testid="feed-photo-viewer-content"
            // Vlastný strop `40vh` tu ZÁMERNE nie je (nález 431): drží ho už popis sám
            // (`expansionBound="viewer"` nižšie), takže posúvanie aj posuvník patria jemu,
            // nie tomuto obalu. `overflow-y-auto` ostáva ako poistka – keby pri veľmi nízkej
            // výške obrazovky nezostalo miesto ani na popis a mená spolu, oblasť sa posunie
            // sama namiesto prekrytia riadku akcií dole (ten má `shrink-0`, nikdy neustúpi).
            className="pointer-events-auto -mx-2 min-h-0 overflow-y-auto overscroll-y-contain px-2 subtle-scrollbar focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
          >
            {caption ? (
              <div className="mt-2 pr-12">
                <FeedPostCaption
                  text={caption}
                  testId="feed-photo-viewer-caption"
                  tone="onPhoto"
                  maxLines={CARD_CAPTION_LINES}
                  collapseBlankLines
                  boundedExpansion
                  expansionBound="viewer"
                />
              </div>
            ) : null}

            {taggedUsers.length > 0 ? (
              <div className="mt-1.5 pr-12">
                <FeedPostTagsLine
                  taggedUsers={taggedUsers}
                  onRemoveOwn={onOpenTagRemove}
                  beforeNavigate={onClose}
                  t={t}
                  tone="onPhoto"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* DOLE – riadok akcií. */}
      <div
        data-testid="feed-photo-viewer-actions"
        className={`shrink-0 px-2 pb-3 pt-8 ${BOTTOM_SCRIM}`}
      >
        <div className="pointer-events-auto flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleLike}
            data-testid="feed-photo-viewer-like"
            aria-label={t('feed.likes', 'Páči sa mi')}
            aria-pressed={isLiked}
            className={`${ACTION_BUTTON} ${isLiked ? 'text-purple-300' : ''}`}
          >
            <HeartIcon filled={isLiked} />
          </button>
          {/* Počet lajkov je len číslo (R51), zoznam lajkujúcich otvára bublinka
              vpravo. `-ml-2` ho približuje k srdiečku ako v návrhu a
              `pointer-events-none` nechá ťuk v prekrytej časti na tlačidle
              lajku, takže jeho dotykový cieľ ostáva 44 px. */}
          <span
            data-testid="feed-photo-viewer-like-count"
            className="pointer-events-none -ml-2 mr-1 text-sm font-medium tabular-nums text-white"
          >
            {likesCount}
          </span>

          <button
            type="button"
            onClick={onOpenComments}
            data-testid="feed-photo-viewer-comments"
            aria-label={t('feed.comments', 'Komentáre')}
            className={ACTION_BUTTON}
          >
            <CommentIcon />
          </button>
          <span
            data-testid="feed-photo-viewer-comments-count"
            className="text-sm font-medium tabular-nums text-white"
          >
            {commentsCount}
          </span>

          <button
            type="button"
            onClick={onOpenShare}
            data-testid="feed-photo-viewer-share"
            aria-label={t('feed.sharePost', 'Zdieľať ďalej')}
            className={`${ACTION_BUTTON} ml-1`}
          >
            <ShareIcon className="h-6 w-6" />
          </button>

          {/* Bublinka so zoznamom lajkujúcich: len pri aspoň jednom lajku (R51),
              vpravo na mieste, kde bolo „...". Fotka je vždy tmavá, preto je aj
              bublinka vždy v tmavých farbách: `dark` na tlačidle zapne varianty
              `dark:` pre kruh v ňom, farby sú tie isté ako v tmavom režime inde. */}
          {likesCount > 0 ? (
            <button
              type="button"
              onClick={onOpenLikers}
              data-testid="feed-photo-viewer-likers-bubble"
              aria-haspopup="dialog"
              aria-label={`${t('feed.likersTitle', 'Páči sa im to')}: ${likesCount}`}
              title={t('feed.likersTitle', 'Páči sa im to')}
              className="dark ml-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <span
                aria-hidden="true"
                className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-full ${BUBBLE_SURFACE_CLASSES} ${BUBBLE_HEART_CLASSES}`}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]">
                  <path d={HEART_PATH} />
                </svg>
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
