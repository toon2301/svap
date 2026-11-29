'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Bars3Icon, NoSymbolIcon, XMarkIcon } from '@heroicons/react/24/outline';
import type { SkillRequest } from './types';
import { StatusPill } from './ui/StatusPill';
import { TerminationReasonNotice } from './ui/TerminationReasonNotice';
import { HelpProposalDetailsModal } from './HelpProposalDetailsModal';
import {
  getLinkedProposedOfferId,
  getRequesterProfileIdentifier,
  hasHelpProposal,
} from './helpProposalUtils';
import { requestUserName } from './requestUserName';
import { useLanguage } from '@/contexts/LanguageContext';
import { dashboardSectionPath } from '../../components/dashboardRoutes';
import { openUserProfileFromSearch } from '../profile/openUserProfileFromSearch';
import { offerSubcategoryLabel } from '../shared/offerCatalogLabels';

type Props = {
  open: boolean;
  item: SkillRequest | null;
  variant: 'received' | 'sent';
  isBusy?: boolean;
  onClose: () => void;
  onAccept?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  onHide?: () => void;
  showCompletionActions?: boolean;
  onRequestCompletion?: (id: number) => void;
  onConfirmCompletion?: (id: number) => void;
  onTerminate?: (id: number) => void;
  showReviewButton?: boolean;
  onOpenReview?: (offerId: number) => void;
};

function formatDateSk(iso?: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('sk-SK', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return '';
  }
}

const detailPrimaryActionClass =
  'min-w-0 flex-1 rounded-xl border border-transparent bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 dark:disabled:border-gray-800 dark:disabled:bg-gray-900 dark:disabled:text-gray-500';

const detailFullPrimaryActionClass =
  'w-full rounded-xl border border-transparent bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 dark:disabled:border-gray-800 dark:disabled:bg-gray-900 dark:disabled:text-gray-500';

const detailSecondaryDangerActionClass =
  'w-full rounded-xl border border-rose-200 bg-rose-50 py-3 font-semibold text-rose-700 hover:bg-rose-100 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-200 dark:hover:bg-rose-950/40 dark:disabled:border-gray-800 dark:disabled:bg-gray-900 dark:disabled:text-gray-500';

const detailSecondaryActionClass =
  'w-full rounded-xl border border-gray-200 bg-white py-3 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:border-gray-800 dark:bg-[#0f0f10] dark:text-gray-200 dark:hover:bg-gray-900/60';

const detailTertiaryActionClass =
  'w-full rounded-xl bg-transparent py-3 font-semibold text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:text-gray-400 dark:hover:bg-gray-900/50 dark:hover:text-gray-200';

const detailProposalActionClass =
  'w-full rounded-xl border border-purple-200 bg-purple-50 py-3 font-semibold text-purple-700 hover:border-purple-300 hover:bg-purple-100 hover:text-purple-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:border-purple-900/50 dark:bg-purple-950/30 dark:text-purple-200 dark:hover:border-purple-800 dark:hover:bg-purple-950/50';

const detailOverflowActionClass =
  'inline-flex h-full min-h-[2.75rem] w-10 shrink-0 items-center justify-center rounded-xl border border-transparent bg-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:text-gray-400 dark:hover:bg-gray-900/50 dark:hover:text-gray-200';

export function RequestDetailModal({
  open,
  item,
  variant,
  isBusy = false,
  onClose,
  onAccept,
  onReject,
  onCancel,
  onHide,
  showCompletionActions = false,
  onRequestCompletion,
  onConfirmCompletion,
  onTerminate,
  showReviewButton = false,
  onOpenReview,
}: Props) {
  const { t } = useLanguage();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [terminateMenuOpen, setTerminateMenuOpen] = useState(false);
  const [terminationReasonOpen, setTerminationReasonOpen] = useState(false);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const terminateMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) {
      setTerminateMenuOpen(false);
      setTerminationReasonOpen(false);
      setProposalModalOpen(false);
    }
  }, [open]);

  useEffect(() => {
    setTerminateMenuOpen(false);
    setTerminationReasonOpen(false);
    setProposalModalOpen(false);
  }, [item?.id]);

  useEffect(() => {
    if (isBusy) setTerminateMenuOpen(false);
  }, [isBusy]);

  useEffect(() => {
    if (!terminateMenuOpen) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const el = terminateMenuRef.current;
      if (el && !el.contains(e.target as Node)) {
        setTerminateMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTerminateMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [terminateMenuOpen]);

  const offer = item?.offer_summary || null;
  const isSeeking = offer?.is_seeking ?? item?.offer_is_seeking ?? false;
  const isOfferHidden = offer?.is_hidden === true || item?.offer_is_hidden === true;
  const subcategory = (offer?.subcategory || item?.offer_subcategory || '').trim();
  // Uložený názov podkategórie sa zobrazí v jazyku rozhrania (nález 384).
  const subcategoryLabel = offerSubcategoryLabel(t, offer?.category || item?.offer_category, subcategory);
  const description = (item?.offer_description || '').trim();
  const dateToShow = item?.updated_at ?? item?.created_at;
  const created = formatDateSk(dateToShow);

  const priceLabel = useMemo(() => {
    if (offer?.price_negotiable === true) return t('skills.priceNegotiable', 'Dohodou');
    const p = offer?.price_from ?? null;
    if (typeof p !== 'number') return '';
    const cur = (offer?.price_currency || '€').trim() || '€';
    return `od ${p} ${cur}`;
  }, [offer?.price_currency, offer?.price_from, offer?.price_negotiable, t]);

  const who = variant === 'received' ? item?.requester_summary : item?.recipient_summary;
  const rawWhoName =
    who?.display_name ||
    (variant === 'received' ? item?.requester_display_name : item?.recipient_display_name) ||
    '';
  // Zmazaný účet → "Zmazaný používateľ" namiesto surového "deleted-user-<uuid>".
  const whoName = requestUserName(rawWhoName, t);

  const intentText = useMemo(() => {
    if (isOfferHidden) {
      return variant === 'received' ? t('requests.youHiddenThisCard') : t('requests.offerNoLongerOffered');
    }
    const key =
      variant === 'received'
        ? isSeeking
          ? 'requests.intentOfferSeeks'
          : 'requests.intentUserRequests'
        : isSeeking
          ? 'requests.intentUserSeeks'
          : 'requests.intentUserOffers';
    const text = t(key);
    return text.endsWith('!') ? text : `${text}!`;
  }, [isOfferHidden, isSeeking, t, variant]);

  const canHide =
    item?.status === 'cancelled' || item?.status === 'rejected' || item?.status === 'terminated';
  const reviewOfferId = Number(offer?.id ?? item?.offer);
  const canShowReviewButton =
    showReviewButton &&
    variant === 'sent' &&
    offer?.can_review === true &&
    Number.isInteger(reviewOfferId) &&
    reviewOfferId > 0 &&
    offer?.already_reviewed !== true &&
    typeof onOpenReview === 'function';
  const canTerminate =
    showCompletionActions &&
    typeof onTerminate === 'function' &&
    (item?.status === 'accepted' || item?.status === 'completion_requested');
  const hasTerminationReason = item?.status === 'terminated' && Boolean(item?.termination?.reason);
  const canShowProposal = variant === 'received' && hasHelpProposal(item);
  const terminationReasonId =
    item?.id != null ? `request-detail-termination-reason-${item.id}` : undefined;

  const handleView = () => {
    if (!item) return;
    const offerId = offer?.id ?? item.offer;
    if (typeof offerId !== 'number' || !Number.isFinite(offerId)) {
      toast(t('requests.toastCardUnavailable'));
      return;
    }

    // Pri prijatých žiadostiach ide o moju kartu -> otvor môj profil modul.
    if (variant === 'received') {
      try {
        sessionStorage.setItem('highlightedSkillId', String(offerId));
        sessionStorage.setItem('highlightedSkillTime', String(Date.now()));
      } catch {
        // ignore
      }

      try {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('goToMyProfile', {
              detail: { highlightId: offerId },
            }),
          );
          onClose();
          return;
        }
      } catch {
        // ignore
      }

      onClose();
      const ownProfilePath = dashboardSectionPath('profile');
      if (ownProfilePath) {
        router.push(`${ownProfilePath}?highlight=${encodeURIComponent(String(offerId))}`);
      }
      return;
    }

    // Odoslané: otvor profil vlastníka karty / recipienta.
    let profileIdentifier: string | null = null;
    const owner = offer?.owner;
    if (owner?.slug) {
      profileIdentifier = String(owner.slug);
    } else if (owner?.id && typeof owner.id === 'number') {
      profileIdentifier = String(owner.id);
    } else {
      const slug = item.recipient_summary?.slug;
      if (slug) profileIdentifier = String(slug);
      else if (typeof item.recipient === 'number') profileIdentifier = String(item.recipient);
    }

    if (!profileIdentifier) {
      toast(t('requests.toastProfileOpenFailed'));
      return;
    }

    try {
      sessionStorage.setItem('highlightedSkillId', String(offerId));
      sessionStorage.setItem('highlightedSkillTime', String(Date.now()));
    } catch {
      // ignore
    }

    try {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('goToUserProfile', {
            detail: { identifier: profileIdentifier, highlightId: offerId },
          }),
        );
        onClose();
        return;
      }
    } catch {
      // ignore
    }

    onClose();
    openUserProfileFromSearch(router, profileIdentifier, { highlightSkillId: offerId });
  };

  const handleViewProposal = () => {
    if (!item) return;
    const offerId = getLinkedProposedOfferId(item);
    const profileIdentifier = getRequesterProfileIdentifier(item);
    if (!offerId || !profileIdentifier || typeof window === 'undefined') {
      setProposalModalOpen(true);
      return;
    }

    try {
      sessionStorage.setItem('highlightedSkillId', String(offerId));
      sessionStorage.setItem('highlightedSkillTime', String(Date.now()));
    } catch {
      // ignore
    }

    try {
      window.dispatchEvent(
        new CustomEvent('goToUserProfile', {
          detail: { identifier: profileIdentifier, highlightId: offerId },
        }),
      );
      onClose();
    } catch {
      onClose();
      openUserProfileFromSearch(router, profileIdentifier, { highlightSkillId: offerId });
    }
  };

  const handleTerminationPillClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hasTerminationReason) return;
    setTerminationReasonOpen((open) => !open);
  };

  const renderTerminateMenu = (align: 'stretch' | 'center') => {
    if (!canTerminate || !item) return null;
    const wrapClass =
      align === 'stretch'
        ? 'relative flex shrink-0 items-stretch self-stretch'
        : 'relative flex shrink-0 items-center self-center';
    return (
      <div ref={terminateMenuRef} className={wrapClass}>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={terminateMenuOpen}
          aria-label={t('common.menu')}
          disabled={isBusy}
          onClick={() => setTerminateMenuOpen((v) => !v)}
          className={detailOverflowActionClass}
        >
          <Bars3Icon className="h-5 w-5" aria-hidden />
        </button>
        {terminateMenuOpen ? (
          <div
            role="menu"
            className="absolute right-0 bottom-full z-[100] mb-1 min-w-[11rem] rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-[#0f0f10]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setTerminateMenuOpen(false);
                onTerminate?.(item.id);
              }}
              disabled={isBusy}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50 dark:text-amber-100 dark:hover:bg-amber-950/40"
            >
              <NoSymbolIcon className="h-4 w-4 shrink-0" aria-hidden />
              {t('requests.terminateExchange', 'Predčasne ukončiť')}
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  if (!open || !mounted || typeof document === 'undefined') return null;

  return (
    <>
    {createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={t('requests.detailTitle', 'Detail žiadosti')}
      onClick={onClose}
    >
      <div
        className="absolute inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl bg-white dark:bg-[#0f0f10] border-t border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                {whoName}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-purple-700 dark:text-purple-300 truncate">
                {intentText}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60"
              aria-label={t('common.close', 'Zavrieť')}
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {priceLabel && (
                <span className="inline-flex items-center rounded-full border border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20 px-2.5 py-1 text-xs font-semibold text-purple-800 dark:text-purple-200">
                  {priceLabel}
                </span>
              )}
              {item?.status && (
                <StatusPill
                  status={item.status}
                  onClick={hasTerminationReason ? handleTerminationPillClick : undefined}
                  ariaControls={hasTerminationReason ? terminationReasonId : undefined}
                  ariaExpanded={hasTerminationReason ? terminationReasonOpen : undefined}
                  title={hasTerminationReason ? t('requests.terminationReasonLabel') : undefined}
                />
              )}
            </div>
            {created && <div className="text-xs text-gray-500 dark:text-gray-400">{created}</div>}
          </div>
          {terminationReasonOpen ? (
            <TerminationReasonNotice
              id={terminationReasonId}
              status={item?.status}
              termination={item?.termination}
              className="mt-3"
            />
          ) : null}
        </div>

        <div className="px-5 py-4 overflow-auto">
          <div className="text-base font-semibold text-gray-900 dark:text-white leading-tight">
            {subcategoryLabel || t('requests.noTitle')}
          </div>
          {description && (
            <div className="mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed italic">
              &ldquo;{description}&rdquo;
            </div>
          )}

          {isOfferHidden && (
            <div className="mt-4 rounded-2xl border border-purple-200 dark:border-purple-800/40 bg-purple-50 dark:bg-purple-900/20 px-4 py-3 text-sm font-semibold text-purple-800 dark:text-purple-200">
              {intentText}
            </div>
          )}
        </div>

        <div className="relative z-10 px-5 pb-5 pt-3 border-t border-gray-200 dark:border-gray-800 space-y-3 overflow-visible">
          {showCompletionActions && item && (
            <>
              {variant === 'received' && item.status === 'accepted' && onRequestCompletion && (
                <div className="flex flex-row items-stretch gap-2">
                  <button
                    type="button"
                    onClick={() => onRequestCompletion(item.id)}
                    disabled={isBusy}
                    className={detailPrimaryActionClass}
                  >
                    {t('requests.markAsCompleted', 'Označiť ako dokončené')}
                  </button>
                  {renderTerminateMenu('stretch')}
                </div>
              )}
              {variant === 'sent' && item.status === 'completion_requested' && onConfirmCompletion && (
                <div className="flex flex-row items-stretch gap-2">
                  <button
                    type="button"
                    onClick={() => onConfirmCompletion(item.id)}
                    disabled={isBusy}
                    className={detailPrimaryActionClass}
                  >
                    {t('requests.confirmCompletion', 'Potvrdiť dokončenie')}
                  </button>
                  {renderTerminateMenu('stretch')}
                </div>
              )}
              {variant === 'sent' && item.status === 'accepted' && (
                <div className="flex flex-row items-center gap-2 py-1">
                  <p className="min-w-0 flex-1 text-center text-sm text-gray-500 dark:text-gray-400">
                    {t('requests.completionInProgress', 'Spolupráca prebieha')}
                  </p>
                  {renderTerminateMenu('center')}
                </div>
              )}
              {variant === 'received' && item.status === 'completion_requested' && (
                <div className="flex flex-row items-center gap-2 py-1">
                  <p className="min-w-0 flex-1 text-center text-sm text-gray-500 dark:text-gray-400">
                    {t('requests.completionAwaitingOther', 'Čaká sa na potvrdenie druhej strany')}
                  </p>
                  {renderTerminateMenu('center')}
                </div>
              )}
            </>
          )}

          {variant === 'received' ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onAccept}
                  disabled={isBusy || item?.status !== 'pending'}
                  className={detailFullPrimaryActionClass}
                >
                  {t('requests.accept')}
                </button>
                <button
                  type="button"
                  onClick={onReject}
                  disabled={isBusy || item?.status !== 'pending'}
                  className={detailSecondaryDangerActionClass}
                >
                  {t('requests.reject')}
                </button>
              </div>

              {canShowProposal && (
                <button
                  type="button"
                  onClick={handleViewProposal}
                  className={detailProposalActionClass}
                >
                  {t('requests.showProposal', 'Zobraziť ponuku')}
                </button>
              )}

              {!isOfferHidden && (
                <button
                  type="button"
                  onClick={handleView}
                  className={detailTertiaryActionClass}
                >
                  {t('requests.showCard')}
                </button>
              )}
            </>
          ) : (
            <>
              {!isOfferHidden && (
                <button
                  type="button"
                  onClick={handleView}
                  className={detailTertiaryActionClass}
                >
                  {t('requests.showCard')}
                </button>
              )}
              {item?.status === 'pending' && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isBusy}
                  className={detailSecondaryDangerActionClass}
                >
                  {t('requests.cancel')}
                </button>
              )}
            </>
          )}

          {/* Review button: sent exchanges only, controlled by backend can_review. */}
          {canShowReviewButton && (
            <button
              type="button"
              onClick={() => onOpenReview?.(reviewOfferId)}
              disabled={isBusy}
              className={detailSecondaryActionClass}
            >
              {t('reviews.addReview', 'Pridať recenziu')}
            </button>
          )}

          {canHide && onHide && (
            <button
              type="button"
              onClick={onHide}
              disabled={isBusy}
              className="w-full py-3 rounded-xl font-semibold bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-200 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-950/50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
            >
              {t('common.delete', 'Odstrániť')}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
    )}
    <HelpProposalDetailsModal
      open={proposalModalOpen}
      item={item}
      onClose={() => setProposalModalOpen(false)}
    />
    </>
  );
}

