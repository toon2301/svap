'use client';

/**
 * Klikateľná bublinka „Palec hore • N“ na vlastnom profile (nález 262, krok A4). Nahrádza doterajšie neinteraktívne
 * zobrazenie počtu lajkov profilu (`ProfileLikeButton` bez `onToggle`); ťuk otvorí zoznam lajkujúcich. Pri nule
 * lajkov alebo bez platného ID nevykreslí nič – volajúci (`ProfileDesktopHeader`, `ProfileMobileView`) potom skryje
 * aj okolité ozdobné čiary (R51: „pri nule... celý riadok zmizne“, platí len pre vlastný profil).
 *
 * VZHĽAD (R51, R119 ii; schválené návrhy `pc-profil.png` a `mobil-profil.png`): rovnaké farby bubliny ako všade
 * inde (`likersBubbleShared`), ikona palca – na profile je to zavedená ikona lajku, nie srdce ako pri ponuke,
 * portfóliu a komentároch (R119 ii, 15. 12. 2026). Štítok pre čítačky je rovnaký ako pri ostatných bublinkách
 * („Páči sa im to: N“), nikdy „Palec hore“, ktoré by na toggle tlačidle znamenalo inú akciu.
 */

import { useState, type MouseEvent } from 'react';
import { HandThumbUpIcon } from '@heroicons/react/24/solid';
import { useLanguage } from '@/contexts/LanguageContext';
import { LikersDialog } from './LikersDialog';
import { BUBBLE_HEART_CLASSES, BUBBLE_SURFACE_CLASSES, safeLikersCount, validLikersId } from './likersBubbleShared';

type ProfileLikersBubbleVariant = 'desktop' | 'mobile';

/** Rozmery podľa doterajšieho `ProfileLikeButton` na tom istom mieste (počítač väčší, mobil kompaktný). */
const VARIANT_CLASSES: Record<ProfileLikersBubbleVariant, { pill: string; icon: string }> = {
  desktop: { pill: 'h-auto gap-2 px-2 py-1 text-sm', icon: 'h-5 w-5' },
  mobile: { pill: 'h-auto gap-1.5 px-1 py-0.5 text-[13px]', icon: 'h-4 w-4' },
};

type ProfileLikersBubbleProps = {
  /** ID profilu (vlastníka); bez platného ID sa nedá nič otvoriť. */
  userId: number | null | undefined;
  /** Počet lajkov profilu z karty; záporná, chýbajúca alebo neplatná hodnota je nula (bublinka sa nevykreslí). */
  count: number | null | undefined;
  variant: ProfileLikersBubbleVariant;
  className?: string;
};

export function ProfileLikersBubble({ userId, count, variant, className }: ProfileLikersBubbleProps) {
  const { t, locale } = useLanguage();
  const [open, setOpen] = useState(false);

  const safeCount = safeLikersCount(count);
  const validId = validLikersId(userId);
  if (safeCount === 0 || validId === null) return null;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  };

  const styles = VARIANT_CLASSES[variant];

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-haspopup="dialog"
        aria-label={`${t('feed.likersTitle', 'Páči sa im to')}: ${safeCount}`}
        title={t('feed.likersTitle', 'Páči sa im to')}
        className={`inline-flex min-h-0 min-w-0 items-center justify-center rounded-full font-bold leading-none ${BUBBLE_SURFACE_CLASSES} ${BUBBLE_HEART_CLASSES} ${styles.pill} focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 ${className ?? ''}`.trim()}
      >
        <HandThumbUpIcon className={styles.icon} />
        <span className="tabular-nums">{new Intl.NumberFormat(locale || 'sk-SK').format(safeCount)}</span>
      </button>
      <LikersDialog
        open={open}
        onClose={() => setOpen(false)}
        source={{ kind: 'profile', id: validId }}
        count={safeCount}
      />
    </>
  );
}
