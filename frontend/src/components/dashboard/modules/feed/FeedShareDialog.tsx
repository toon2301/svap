'use client';

/**
 * Jednokrokový dialóg „zdieľať na Nástenku".
 *
 * JEDNA implementácia pre všetky tri zdroje (príspevok, ponuka, portfólio) –
 * líšia sa len náhľadom a tým, ktoré `shared_*_id` ide na backend. Preto sa
 * volajúcemu odovzdáva hotový `preview` a funkcia `onShare`; dialóg sám o type
 * zdroja nič nevie.
 *
 * Sprievodný text ide vždy do `caption` (je to text NOVÉHO príspevku) –
 * snapshot pôvodného obsahu si backend dopĺňa sám.
 *
 * Po úspechu dialóg zavrie seba aj vrstvy nad sebou, dostane používateľa na
 * Nástenku a nechá tam nový príspevok zvýrazniť. Je to jediné miesto, ktorým
 * prejdú všetky zdroje, takže sa správanie nedá rozísť podľa toho, odkiaľ sa
 * zdieľalo.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/contexts/LanguageContext';
import { useIsMobile } from '@/hooks';
import { useFeedDialog } from './useFeedDialog';
import {
  emitFeedShareLanding,
  isFeedLandingTargetMounted,
} from './feedShareLanding';
import { requestFeedHomeNavigation } from './feedHomeNavigation';
import SharedContentPreviewCard from './SharedContentPreviewCard';
import type { SharedContentCard } from './sharedContentCard';
import { DesktopEmojiPickerButton } from '../messages/DesktopEmojiPickerButton';
import { GroupUserPicker } from '../messages/GroupUserPicker';
import type { GroupMemberCandidate } from '../messages/types';
import { useEmojiInsertion } from './useEmojiInsertion';
import { translateFeedActionError } from './feedActionErrors';
import { emitFeedPostCreated } from './feedShareEvents';
import type { FeedPost } from '@/lib/feedApi';
import { feedServerErrorMessage } from './feedServerErrorMessage';

const SHARE_CAPTION_MAX_LENGTH = 500;
/** Zhodné s MAX_FEED_POST_TAGS na backende – limit validuje aj BE. */
const MAX_FEED_POST_TAGS = 10;

/**
 * Náhľad v dialógu je TÁ ISTÁ karta, aká o chvíľu pristane vo feede – preto
 * spoločný dátový tvar, nie vlastný. Viď sharedContentCard.ts.
 */
export type FeedSharePreview = SharedContentCard;

type FeedShareDialogProps = {
  open: boolean;
  onClose: () => void;
  preview: FeedSharePreview;
  /** Vlastné volanie API – rozhoduje, ktorý `shared_*_id` sa pošle. */
  onShare: (caption: string, taggedUserIds: number[]) => Promise<FeedPost>;
  /**
   * Volá sa PO úspechu; feed sa notifikuje aj eventom (viď feedShareEvents).
   *
   * Na upratanie po volajúcom (zavrieť jeho modal, vyčistiť výber) – NIE na
   * navigáciu. Tú robí dialóg sám a pre všetky vstupné body rovnako.
   */
  onShared?: (created: FeedPost) => void;
};

export default function FeedShareDialog({
  open,
  onClose,
  preview,
  onShare,
  onShared,
}: FeedShareDialogProps) {
  const { t } = useLanguage();
  // Mobil má emoji priamo na systémovej klávesnici – appkové
  // tlačidlo je tam duplicitné, tak ho tam nekreslíme.
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);
  const [caption, setCaption] = useState('');
  const [taggedUsers, setTaggedUsers] = useState<GroupMemberCandidate[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const { textareaRef, insertEmoji } = useEmojiInsertion(caption, setCaption);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    setCaption('');
    setTaggedUsers([]);
  }, [open]);

  const dialogRef = useFeedDialog({ open, onClose, canClose: !submitting });

  if (!open || !mounted || typeof document === 'undefined') return null;

  const tooLong = caption.length > SHARE_CAPTION_MAX_LENGTH;

  const handleSubmit = async () => {
    if (tooLong || submitting) return;
    setSubmitting(true);
    try {
      const created = await onShare(
        caption.trim(),
        taggedUsers.map((user) => user.id),
      );
      toast.success(t('feed.shareSuccess', 'Príspevok bol zdieľaný.'));
      // Feed nemusí byť namountovaný (zdieľa sa z profilu) – event ho vloží na
      // vrch, keď je, a inak sa ticho stratí. Viď feedShareEvents.
      emitFeedPostCreated(created);
      onShared?.(created);
      onClose();

      // Pristátie na Nástenke – pre KAŽDÝ vstupný bod rovnako.
      //
      // Rieši sa tu, nie u volajúcich: dialóg je jediné miesto, ktorým prejde
      // zdieľanie príspevku, ponuky aj portfólia, a jediné, ktoré má odpoveď
      // servera. Žiadny detail sa neotvára – ani mobilný, ani desktopový.
      //
      // `created.id` je z odpovede POST-u, takže je k dispozícii hneď. Kontrola
      // je poistka proti neúplnej odpovedi: bez nej by sa zvýrazňovalo `NaN`.
      const createdId = Number(created?.id);
      if (!Number.isSafeInteger(createdId) || createdId <= 0) return;

      // Otvorené vrstvy sa zatvárajú SAMY na tento signál – každá vie o svojej
      // histórii najlepšie (okno detailu si napríklad nechá vlastný záznam,
      // aby naň viedlo Späť, a keď je feed pod ním, na Nástenku preskočí samo).
      // Feed si podľa toho istého signálu zvýrazní nový príspevok.
      emitFeedShareLanding(createdId);

      // Navigácia LEN keď Nástenka na obrazovke nie je (zdieľanie z profilu).
      // Nedá sa to čítať z adresy: po zatvorení okna detailu ostáva adresa
      // ešte na ceste príspevku, hoci feed pod ním môže byť.
      //
      // Ide to cez modulovú navigáciu dashboardu, nie cez `router.push`:
      // Next router je celý čas na route `/dashboard` (adresu si appka
      // prepisuje sama), takže push na tú istú route neprepne `activeModule`
      // a navonok sa nestane nič. Viď feedHomeNavigation.
      if (!isFeedLandingTargetMounted()) {
        requestFeedHomeNavigation();
      }
    } catch (err) {
      // Skrytá/nedostupná ponuka či portfólio vracia z BE zrozumiteľnú hlášku –
      // FE ju len zobrazí, validáciu neduplikuje. Zobrazí sa preklad podľa
      // `error_code` v jazyku rozhrania, inak text zo servera (nález 385, 5B).
      // Keď server text nepošle (výpadok siete, brána), sieťové a rate-limit
      // chyby idú cez spoločný helper, nech sa správajú ako inde vo feede.
      toast.error(
        feedServerErrorMessage(
          err,
          translateFeedActionError(t, err, () =>
            t('feed.shareError', 'Zdieľanie sa nepodarilo.'),
          ),
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feed-share-title"
      data-testid="feed-share-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex max-h-[90vh] supports-[height:100dvh]:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-gray-200 bg-white shadow-xl sm:max-h-[85vh] sm:rounded-2xl dark:border-gray-800 dark:bg-[#0f0f10]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex-1 overflow-y-auto subtle-scrollbar p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="feed-share-title"
              className="text-lg font-semibold text-gray-900 dark:text-white"
            >
              {t('feed.shareToBoard', 'Zdieľať na Nástenku')}
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label={t('common.close', 'Zavrieť')}
              className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 dark:hover:bg-gray-800 dark:hover:text-gray-300"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <textarea
            ref={textareaRef}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            rows={3}
            disabled={submitting}
            placeholder={t('feed.shareCaptionPlaceholder', 'Pridaj vlastný komentár...')}
            aria-label={t('feed.shareCaptionPlaceholder', 'Pridaj vlastný komentár...')}
            className="w-full resize-y subtle-scrollbar rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400/60 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-900/50 dark:text-white dark:placeholder-gray-500"
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            {isMobile ? null : (
              <DesktopEmojiPickerButton
                ariaLabel={t('feed.emojiPicker', 'Pridať emoji')}
                disabled={submitting}
                onSelect={insertEmoji}
                className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-purple-600 dark:hover:bg-gray-800 dark:hover:text-purple-300"
              />
            )}
            <span className="text-xs tabular-nums text-gray-400 dark:text-gray-500">
              <span className={tooLong ? 'font-semibold text-red-600 dark:text-red-400' : ''}>
                {caption.length}/{SHARE_CAPTION_MAX_LENGTH}
              </span>
            </span>
          </div>

          {/* Označenie ľudí – rovnaký picker ako zdieľanie ponuky do správ.
              Voliteľné; limit aj blokovanie validuje BE. */}
          <div className="mt-3" data-testid="feed-share-tag-picker">
            <p className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('feed.shareTagPeople', 'Označiť ľudí')}{' '}
              <span className="font-normal text-gray-400 dark:text-gray-500">
                ({t('common.optional', 'nepovinné')})
              </span>
            </p>
            <GroupUserPicker
              selectedUsers={taggedUsers}
              maxSelected={MAX_FEED_POST_TAGS}
              disabled={submitting}
              placeholder={t('feed.shareTagPlaceholder', 'Hľadať používateľov...')}
              onSelectedUsersChange={setTaggedUsers}
            />
          </div>

          {/* Presne tá karta, akú používateľ o chvíľu uvidí vo feede – žiadna
              druhá implementácia náhľadu. Bez `onOpen*`: v dialógu sa nikam
              neodchádza, karta je len ukážka. */}
          <div data-testid="feed-share-preview" className="mt-3">
            <SharedContentPreviewCard data={preview} />
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800/50"
            >
              {t('common.cancel', 'Zrušiť')}
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={submitting || tooLong}
              data-testid="feed-share-submit"
              className="rounded-lg bg-purple-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? t('common.sending', 'Odosielam...')
                : t('feed.shareSubmit', 'Zdieľať')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
