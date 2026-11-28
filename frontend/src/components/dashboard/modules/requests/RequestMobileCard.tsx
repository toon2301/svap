'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { SkillRequest } from './types';
import { isDeletedUserName, requestUserName } from './requestUserName';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { offerSubcategoryLabel } from '../shared/offerCatalogLabels';

type Props = {
  item: SkillRequest;
  variant: 'received' | 'sent';
  onPress: () => void;
};

function initials(name?: string | null) {
  const raw = String(name || '').trim();
  if (!raw) return '?';
  const parts = raw.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] : '';
  return (first + last).toUpperCase();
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

  return 'http://localhost:8000';
}

function resolveMediaUrl(rawUrl: string, backendOrigin: string): string {
  const origin = (backendOrigin || '').replace(/\/+$/, '');
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';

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

  if (raw.startsWith('/')) return origin ? `${origin}${raw}` : raw;
  return origin ? `${origin}/${raw}` : raw;
}

export function RequestMobileCard({ item, variant, onPress }: Props) {
  const { t } = useLanguage();
  const { user } = useAuth();

  // A sent exchange in completion_requested state is waiting for THIS user to
  // confirm completion (received = we requested it, so no pulse for us).
  const awaitsMyConfirmation = variant === 'sent' && item.status === 'completion_requested';

  const who = variant === 'received' ? item.requester_summary : item.recipient_summary;
  const whoId = who?.id ?? (variant === 'received' ? item.requester : item.recipient);
  const rawWhoName =
    who?.display_name ||
    (variant === 'received' ? item.requester_display_name : item.recipient_display_name) ||
    '';
  // Zmazaný účet → "Zmazaný používateľ" namiesto surového "deleted-user-<uuid>".
  const whoName = requestUserName(rawWhoName, t);
  const whoIsDeleted = isDeletedUserName(rawWhoName);
  const whoAvatar = who?.avatar_url || null;
  const [avatarError, setAvatarError] = useState(false);

  const offer = item.offer_summary || null;
  const isSeeking = offer?.is_seeking ?? item.offer_is_seeking ?? false;
  const isOfferHidden = offer?.is_hidden === true || item.offer_is_hidden === true;
  const subcategory = (offer?.subcategory || item.offer_subcategory || '').trim();
  // Uložený názov podkategórie sa zobrazí v jazyku rozhrania (nález 384).
  const subcategoryLabel = offerSubcategoryLabel(t, offer?.category || item.offer_category, subcategory);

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

  const avatarSrc = useMemo(() => {
    if (!whoAvatar) return '';
    const resolved = resolveMediaUrl(whoAvatar, getBackendOrigin());
    if (!resolved) return '';
    return resolved;
  }, [whoAvatar]);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarSrc]);

  const hasAvatar = Boolean(avatarSrc && !avatarError);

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

  const profileAriaLabel = t('requests.openProfile', 'Otvoriť profil');

  return (
    <div
      className={`relative w-full bg-white dark:bg-[#0f0f10]${
        awaitsMyConfirmation ? ' awaiting-confirmation-pulse z-10' : ''
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onPress}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPress();
          }
        }}
        className="relative w-full text-left px-6 py-3 sm:px-8 active:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 overflow-hidden cursor-pointer"
        aria-label={t('requests.openDetail', 'Otvoriť detail žiadosti')}
      >
        <div className="relative flex items-start gap-3">
          <button
            type="button"
            onClick={handleProfileClick}
            className="w-10 h-10 shrink-0 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 p-0 border-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent"
            aria-label={profileAriaLabel}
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
                <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{whoIsDeleted ? '?' : initials(whoName)}</span>
              </div>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="min-w-0">
              {/* Scoped to the name text only (max-w-full inline-block, not
                  w-full) so the empty space beside a short name opens the
                  request detail via the card's onPress, not the profile. */}
              <button
                type="button"
                onClick={handleProfileClick}
                className="inline-block max-w-full text-left text-sm font-semibold text-gray-900 dark:text-white truncate bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 rounded focus-visible:ring-offset-1"
                aria-label={profileAriaLabel}
              >
                {whoName}
              </button>
              <div className="text-xs font-semibold text-purple-700 dark:text-purple-300 truncate mt-0.5">
                {intentText}
              </div>
            </div>

            <div className="mt-2">
              <div className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">
                {subcategoryLabel || t('requests.noTitle')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

