'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Bars3Icon, NoSymbolIcon, TrashIcon } from '@heroicons/react/24/outline';
import { HelpProposalDetailsModal } from './HelpProposalDetailsModal';
import {
  getLinkedProposedOfferId,
  getRequesterProfileIdentifier,
  hasHelpProposal,
} from './helpProposalUtils';
import type { SkillRequest } from './types';
import { isDeletedUserName, requestUserName } from './requestUserName';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { dashboardSectionPath } from '../../components/dashboardRoutes';
import { openUserProfileFromSearch } from '../profile/openUserProfileFromSearch';
import { offerSubcategoryLabel } from '../shared/offerCatalogLabels';

type Props = {
  item: SkillRequest;
  variant: 'received' | 'sent';
  onAccept?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  onHide?: () => void;
  isBusy?: boolean;
  /** Iba v tabe „Aktívne“: zobraziť tlačidlá / text pre dokončenie spolupráce */
  showCompletionActions?: boolean;
  onRequestCompletion?: (id: number) => void;
  onConfirmCompletion?: (id: number) => void;
  onTerminate?: (id: number) => void;
  /** Iba v tabe „Dokončené“: zobraziť tlačidlo „Napíš recenziu“ */
  showReviewButton?: boolean;
  onOpenReview?: (offerId: number) => void;
};

function initials(name?: string | null) {
  const raw = String(name || '').trim();
  if (!raw) return '?';
  const parts = raw.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] : '';
  return (first + last).toUpperCase();
}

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

function getBackendOrigin(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_BACKEND_ORIGIN || '').trim();
  if (fromEnv && /^https?:\/\//.test(fromEnv)) return fromEnv.replace(/\/+$/, '');

  const base = String(api.defaults.baseURL || '').trim();
  if (base && /^https?:\/\//.test(base)) {
    try {
      return new URL(base).origin;
    } catch {
      // ignore
    }
  }

  // dev fallback
  return 'http://localhost:8000';
}

function resolveMediaUrl(rawUrl: string, backendOrigin: string): string {
  const origin = (backendOrigin || '').replace(/\/+$/, '');
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';

  // Absolute URL: if it points to /media but different host, rewrite to backend origin.
  if (/^https?:\/\//.test(raw)) {
    try {
      const u = new URL(raw);
      if (origin && u.pathname.startsWith('/media/') && u.origin !== origin) {
        return `${origin}${u.pathname}`;
      }
    } catch {
      // ignore
    }
    return raw;
  }

  // Relative /media/... path
  if (raw.startsWith('/')) {
    return origin ? `${origin}${raw}` : raw;
  }

  // Relative path without leading slash
  return origin ? `${origin}/${raw}` : raw;
}

const summaryPrimaryActionClass =
  'min-w-0 flex-1 inline-flex items-center justify-center gap-1 sm:gap-1.5 wide:gap-2 rounded-md border border-transparent bg-emerald-600 text-white px-1.5 compact-max:px-1 sm:px-2 md:px-2.5 hd:px-4 py-1.5 compact-max:py-1 sm:py-2 hd:py-2.5 text-[11px] compact-max:text-[10px] sm:text-xs md:text-sm hd:text-sm font-semibold hover:bg-emerald-700 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 dark:disabled:border-gray-800 dark:disabled:bg-gray-900 dark:disabled:text-gray-500';

const summarySecondaryDangerActionClass =
  'min-w-0 flex-1 inline-flex items-center justify-center gap-1 sm:gap-1.5 wide:gap-2 rounded-md border border-rose-200 bg-rose-50 text-rose-700 px-1.5 compact-max:px-1 sm:px-2 md:px-2.5 hd:px-4 py-1.5 compact-max:py-1 sm:py-2 hd:py-2.5 text-[11px] compact-max:text-[10px] sm:text-xs md:text-sm hd:text-sm font-semibold hover:bg-rose-100 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-200 dark:hover:bg-rose-950/40 dark:disabled:border-gray-800 dark:disabled:bg-gray-900 dark:disabled:text-gray-500 shrink-0';

const summaryTertiaryActionClass =
  'flex-[1.6] inline-flex items-center justify-center gap-1 sm:gap-1.5 wide:gap-2 rounded-md bg-transparent text-gray-500 px-1.5 compact-max:px-1 sm:px-2 md:px-2.5 hd:px-4 py-1.5 compact-max:py-1 sm:py-2 hd:py-2.5 text-[11px] compact-max:text-[10px] sm:text-xs md:text-sm hd:text-sm font-semibold hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:text-gray-400 dark:hover:bg-gray-900/50 dark:hover:text-gray-200 shrink-0 whitespace-nowrap';

const summaryProposalActionClass =
  'flex-[1.6] inline-flex items-center justify-center gap-1 sm:gap-1.5 wide:gap-2 rounded-md border border-purple-200 bg-purple-50 text-purple-700 px-1.5 compact-max:px-1 sm:px-2 md:px-2.5 hd:px-4 py-1.5 compact-max:py-1 sm:py-2 hd:py-2.5 text-[11px] compact-max:text-[10px] sm:text-xs md:text-sm hd:text-sm font-semibold hover:border-purple-300 hover:bg-purple-100 hover:text-purple-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:border-purple-900/50 dark:bg-purple-950/30 dark:text-purple-200 dark:hover:border-purple-800 dark:hover:bg-purple-950/50 shrink-0 whitespace-nowrap';

const summarySecondaryActionClass =
  'shrink-0 w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-200 bg-white text-gray-700 px-2 py-2 text-[11px] sm:text-xs font-semibold hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:border-gray-800 dark:bg-[#0f0f10] dark:text-gray-200 dark:hover:bg-gray-900/60';

const summaryOverflowActionClass =
  'inline-flex h-full min-h-[2.25rem] w-9 shrink-0 items-center justify-center rounded-md border border-transparent bg-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 dark:text-gray-400 dark:hover:bg-gray-900/50 dark:hover:text-gray-200 sm:min-h-[2.5rem] sm:w-10';

const summaryNavigationRowClass =
  'flex flex-row items-stretch justify-end gap-1 compact-max:gap-1 sm:gap-2 wide:gap-3 shrink-0';

export function RequestSummaryCard({
  item,
  variant,
  onAccept,
  onReject,
  onCancel,
  onHide,
  isBusy = false,
  showCompletionActions = false,
  onRequestCompletion,
  onConfirmCompletion,
  onTerminate,
  showReviewButton = false,
  onOpenReview,
}: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  // A sent exchange in completion_requested state awaits THIS user's completion
  // confirmation (received = we requested it), so only then does the card pulse.
  const awaitsMyConfirmation = variant === 'sent' && item.status === 'completion_requested';

  const who = variant === 'received' ? item.requester_summary : item.recipient_summary;
  const whoId = who?.id ?? (variant === 'received' ? item.requester : item.recipient);
  const rawWhoName = who?.display_name || (variant === 'received' ? item.requester_display_name : item.recipient_display_name) || '';
  // Zmazaný účet → "Zmazaný používateľ" namiesto surového "deleted-user-<uuid>".
  const whoName = requestUserName(rawWhoName, t);
  const whoIsDeleted = isDeletedUserName(rawWhoName);
  const whoAvatar = who?.avatar_url || null;
  const [avatarError, setAvatarError] = useState(false);
  const [terminateMenuOpen, setTerminateMenuOpen] = useState(false);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const terminateMenuRef = useRef<HTMLDivElement | null>(null);

  const offer = item.offer_summary || null;
  const isSeeking = offer?.is_seeking ?? item.offer_is_seeking ?? false;
  const isOfferHidden = offer?.is_hidden === true || item.offer_is_hidden === true;
  const subcategory = (offer?.subcategory || item.offer_subcategory || '').trim();
  // Uložený názov podkategórie sa zobrazí v jazyku rozhrania (nález 384).
  const subcategoryLabel = offerSubcategoryLabel(t, offer?.category || item.offer_category, subcategory);
  const description = (item.offer_description || '').trim();
  const dateToShow = item.updated_at ?? item.created_at;
  const created = formatDateSk(dateToShow);
  const canHide =
    item.status === 'cancelled' || item.status === 'rejected' || item.status === 'terminated';
  const reviewOfferId = Number(offer?.id ?? item.offer);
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
    (item.status === 'accepted' || item.status === 'completion_requested');

  const avatarSrc = useMemo(() => {
    if (!whoAvatar) return '';
    const resolved = resolveMediaUrl(whoAvatar, getBackendOrigin());
    if (!resolved) return '';
    return resolved;
  }, [whoAvatar]);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarSrc]);

  useEffect(() => {
    setTerminateMenuOpen(false);
  }, [item.id]);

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

  const hasAvatar = Boolean(avatarSrc && !avatarError);
  const canShowProposal = variant === 'received' && hasHelpProposal(item);

  const priceLabel = useMemo(() => {
    if (offer?.price_negotiable === true) return t('skills.priceNegotiable', 'Dohodou');
    const p = offer?.price_from ?? null;
    if (typeof p !== 'number') return '';
    const cur = (offer?.price_currency || '€').trim() || '€';
    return `od ${p} ${cur}`;
  }, [offer?.price_currency, offer?.price_from, offer?.price_negotiable, t]);

  const intentText = useMemo(() => {
    if (isOfferHidden) {
      return variant === 'received'
        ? t('requests.youHiddenThisCard')
        : t('requests.offerNoLongerOffered');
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
  }, [variant, isSeeking, isOfferHidden, t]);

  const handleProfileClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window === 'undefined') return;
      const currentUserId = user?.id;
      const isOwnProfile =
        typeof whoId === 'number' && typeof currentUserId === 'number' && whoId === currentUserId;
      if (isOwnProfile) {
        window.dispatchEvent(new CustomEvent('goToMyProfile', { detail: {} }));
        return;
      }
      const identifier =
        (who?.slug && String(who.slug).trim()) || (typeof whoId === 'number' ? String(whoId) : null);
      if (!identifier) return;
      window.dispatchEvent(
        new CustomEvent('goToUserProfile', { detail: { identifier } }),
      );
    },
    [user?.id, who?.slug, whoId],
  );

  const handleView = () => {
    const offerId = offer?.id ?? item.offer;
    if (typeof offerId !== 'number' || !Number.isFinite(offerId)) {
      toast(t('requests.toastCardUnavailable'));
      return;
    }

    // Pri prijatých žiadostiach ide o moju kartu -> otvor môj profil modul (nie /dashboard/users/...)
    // Tým pádom sa nikdy nezobrazia "Požiadať/Správa" na vlastnej karte.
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
          return;
        }
      } catch {
        // ignore
      }

      const ownProfilePath = dashboardSectionPath('profile');
      if (ownProfilePath) {
        router.push(`${ownProfilePath}?highlight=${encodeURIComponent(String(offerId))}`);
      }
      return;
    }

    let profileIdentifier: string | null = null;

    // odoslané: karta patrí recipientovi, otvor jeho profil
    // Skús najprv z offer_summary.owner, potom z recipient_summary, potom z recipient ID
    const owner = offer?.owner;
    if (owner?.slug) {
      profileIdentifier = String(owner.slug);
    } else if (owner?.id && typeof owner.id === 'number') {
      profileIdentifier = String(owner.id);
    } else {
      // Fallback: recipient_summary alebo recipient ID
      const slug = item.recipient_summary?.slug;
      if (slug) {
        profileIdentifier = String(slug);
      } else if (typeof item.recipient === 'number') {
        profileIdentifier = String(item.recipient);
      }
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

    // Preferuj internú SPA navigáciu v Dashboarde (bez potreby reloadu/SSR renderu).
    // Fallback na Next router, ak event listener nie je dostupný.
    try {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('goToUserProfile', {
            detail: { identifier: profileIdentifier, highlightId: offerId },
          }),
        );
        return;
      }
    } catch {
      // ignore
    }

    openUserProfileFromSearch(router, profileIdentifier, { highlightSkillId: offerId });
  };

  const handleViewProposal = () => {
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
    } catch {
      openUserProfileFromSearch(router, profileIdentifier, { highlightSkillId: offerId });
    }
  };

  const renderTerminateMenu = (align: 'stretch' | 'center') => {
    if (!canTerminate) return null;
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
          onClick={() => setTerminateMenuOpen((open) => !open)}
          className={summaryOverflowActionClass}
        >
          <Bars3Icon className="h-5 w-5" aria-hidden />
        </button>
        {terminateMenuOpen ? (
          <div
            role="menu"
            className="absolute right-0 top-full z-30 mt-1 min-w-[11rem] rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-[#0f0f10]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setTerminateMenuOpen(false);
                onTerminate?.(item.id);
              }}
              disabled={isBusy}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50 dark:text-amber-100 dark:hover:bg-amber-950/40"
            >
              <NoSymbolIcon className="h-4 w-4 shrink-0" aria-hidden />
              {t('requests.terminateExchange')}
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <>
    <div
      className={`group relative pt-4 pb-4${
        awaitsMyConfirmation ? ' awaiting-confirmation-pulse rounded-2xl px-3 z-10' : ''
      }`}
    >
      {/* Pri skrytej karte: hláška o skrytí v pôvodnom mieste (v strede hore) */}
      {isOfferHidden && (
        <div className="w-full text-center pt-1 pb-1">
          <div className="text-sm sm:text-base font-semibold text-purple-700 dark:text-purple-300">
            {intentText}
          </div>
        </div>
      )}
      <div className="flex flex-row items-start gap-3 sm:gap-4">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Avatar, meno – klikateľné, presmerujú na profil */}
        <div className="px-3 pt-0 pb-2 flex items-center gap-2">
          <button
            type="button"
            onClick={handleProfileClick}
            className="w-8 h-8 sm:w-9 sm:h-9 flex-shrink-0 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 p-0 border-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 focus-visible:ring-offset-1"
            aria-label={t('requests.openProfile', 'Otvoriť profil')}
          >
            {hasAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarSrc}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div className="h-full w-full grid place-items-center">
                <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200">
                  {whoIsDeleted ? '?' : initials(whoName)}
                </span>
              </div>
            )}
          </button>
          <div className="min-w-0 flex-1 text-xs sm:text-sm leading-tight">
            {isOfferHidden ? (
              <button
                type="button"
                onClick={handleProfileClick}
                className="font-semibold text-gray-900 dark:text-white bg-transparent border-0 p-0 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 rounded"
                aria-label={t('requests.openProfile', 'Otvoriť profil')}
              >
                {whoName}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleProfileClick}
                  className="font-semibold text-gray-900 dark:text-white bg-transparent border-0 p-0 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 rounded"
                  aria-label={t('requests.openProfile', 'Otvoriť profil')}
                >
                  {whoName}
                </button>
                <span className="font-semibold text-purple-700 dark:text-purple-300">
                  {' '}{intentText}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 p-0.5 pt-0 pb-0.5 min-w-0 relative flex flex-col">
          <div className="mt-2 flex-1 px-3">
            <div className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white leading-tight">
              {subcategoryLabel || t('requests.noTitle')}
            </div>
            {description && (
              <div className="mt-1 text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 leading-tight italic">
                &ldquo;{description}&rdquo;
              </div>
            )}
          </div>
          <div className="mt-auto" />
        </div>
      </div>

      {/* Pravý panel: výška podľa obsahu — flex namiesto absolute, aby sa karta prispôsobila */}
      <div
        className="shrink-0 flex flex-col items-stretch justify-start px-0 sm:px-1 compact-max:pl-2 compact-max:pr-0 compact:pl-2 compact:pr-0 pt-0 sm:pt-0 gap-3 sm:gap-4 w-56 sm:w-64 md:w-72 compact:w-96 wide:w-80"
        aria-label="Akcie"
      >
        <div className="shrink-0 flex items-center justify-end gap-2">
          {created && (
            <div className="text-right text-xs sm:text-sm wide:text-base font-medium text-gray-500 dark:text-gray-400">
              {created}
            </div>
          )}
          {canHide && onHide && (
            <button
              type="button"
              onClick={onHide}
              disabled={isBusy}
              className="inline-flex items-center justify-center rounded-md p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-900/40 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60"
              aria-label={t('common.delete', 'Odstrániť')}
              title={t('common.delete', 'Odstrániť')}
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex flex-col gap-2 shrink-0">
          {variant === 'received' ? (
            <>
              <div className="flex flex-row items-stretch justify-center gap-1 compact-max:gap-1 sm:gap-2 wide:gap-3">
                <button
                  type="button"
                  onClick={onAccept}
                  disabled={isBusy || item.status !== 'pending'}
                  className={summaryPrimaryActionClass}
                >
                  {t('requests.accept')}
                </button>
                <button
                  type="button"
                  onClick={onReject}
                  disabled={isBusy || item.status !== 'pending'}
                  className={summarySecondaryDangerActionClass}
                >
                  {t('requests.reject')}
                </button>
              </div>
              {(canShowProposal || !isOfferHidden) && (
                <div className={summaryNavigationRowClass}>
                  {canShowProposal && (
                    <button
                      type="button"
                      onClick={handleViewProposal}
                      className={summaryProposalActionClass}
                    >
                      {t('requests.showProposal', 'Zobraziť ponuku')}
                    </button>
                  )}
                  {!isOfferHidden && (
                    <button
                      type="button"
                      onClick={handleView}
                      className={summaryTertiaryActionClass}
                    >
                      {t('requests.showCard')}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-row items-stretch justify-center gap-1 compact-max:gap-1 sm:gap-2 wide:gap-3">
              {!isOfferHidden && (
                <button
                  type="button"
                  onClick={handleView}
                  className={summaryTertiaryActionClass}
                >
                  {t('requests.showCard')}
                </button>
              )}
              {item.status === 'pending' && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isBusy}
                  className={summarySecondaryDangerActionClass}
                >
                  <NoSymbolIcon className="w-3 h-3 compact-max:w-2.5 compact-max:h-2.5 sm:w-4 sm:h-4 hd:w-5 hd:h-5 shrink-0" />
                  {t('requests.cancel')}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Completion akcie – len v tabe Aktívne */}
        {showCompletionActions && (
          <div className="shrink-0 flex flex-col gap-1.5">
            {variant === 'received' && item.status === 'accepted' && onRequestCompletion && (
              <div className="flex flex-row items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => onRequestCompletion(item.id)}
                  disabled={isBusy}
                  className={summaryPrimaryActionClass}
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
                  className={summaryPrimaryActionClass}
                >
                  {t('requests.confirmCompletion', 'Potvrdiť dokončenie')}
                </button>
                {renderTerminateMenu('stretch')}
              </div>
            )}
            {variant === 'sent' && item.status === 'accepted' && (
              <div className="flex flex-row items-center gap-2 py-1">
                <p className="min-w-0 flex-1 text-center text-[11px] sm:text-xs text-gray-500 dark:text-gray-400">
                  {t('requests.completionInProgress', 'Spolupráca prebieha')}
                </p>
                {renderTerminateMenu('center')}
              </div>
            )}
            {variant === 'received' && item.status === 'completion_requested' && (
              <div className="flex flex-row items-center gap-2 py-1">
                <p className="min-w-0 flex-1 text-center text-[11px] sm:text-xs text-gray-500 dark:text-gray-400">
                  {t('requests.completionAwaitingOther', 'Čaká sa na potvrdenie druhej strany')}
                </p>
                {renderTerminateMenu('center')}
              </div>
            )}
          </div>
        )}

        {/* Review button: sent exchanges only, controlled by backend can_review. */}
        {canShowReviewButton && (
          <button
            type="button"
            onClick={() => onOpenReview?.(reviewOfferId)}
            disabled={isBusy}
            className={summarySecondaryActionClass}
          >
            {t('reviews.addReview', 'Pridať recenziu')}
          </button>
        )}

        {priceLabel && (
          <div className="shrink-0 pt-2 pb-2 flex justify-end">
            <span className="inline-flex items-center rounded-full border border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20 px-2.5 py-1 text-[11px] font-semibold text-purple-800 dark:text-purple-200">
              {priceLabel}
            </span>
          </div>
        )}
      </div>
      </div>
    </div>
    <HelpProposalDetailsModal
      open={proposalModalOpen}
      item={item}
      onClose={() => setProposalModalOpen(false)}
    />
    </>
  );
}


