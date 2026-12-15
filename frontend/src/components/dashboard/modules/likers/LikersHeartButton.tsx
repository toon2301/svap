'use client';

/**
 * Bublinka bez čísla (len plná ikona) pri položke portfólia (nález 262, krok A3) a pri profile (nález 262, krok A4).
 * Ťuk na ňu otvorí zoznam lajkujúcich. Ukáže sa len pri aspoň jednom lajku: pri nule ani bez platného ID nevykreslí nič.
 *
 * VZHĽAD (R51; schválené návrhy `pc-portfolio.png` a `mobil-portfolio.png`): kruh 28 px v rovnakých farbách ako bublinka
 * pri ponuke a pri komentári (svetlý režim svetlofialová, tmavý tmavosivá), ikona vždy fialová a plná. Podľa
 * návrhov má bublinka 28 px (počítač 28,4 px, mobil 27 px) a srdiečko 13 px (glyf 10,5 až 11,8 px podľa obrázka).
 * Dotykový cieľ má 32 px ako tlačidlá lajku a zdieľania v rohu karty; viditeľný kruh je o 2 px menší z každej strany.
 * Pri profile (R119 ii, 15. 12. 2026) je ikona palec – tam je to zavedená ikona lajku profilu, nie srdce ako inde.
 *
 * Polohu určuje volajúci cez `className` (karta ju kladie absolútne do riadku s názvom, pravý okraj kruhu presne pod
 * pravým okrajom lajku hore). Kruh je dekorácia: tlačidlo má názov „Páči sa im to: N“ (nikdy „Páči sa mi to“, ktoré
 * patrí tlačidlu lajku) a rovnaký tooltip ako bublinka pri komentári.
 */

import { useState, type MouseEvent } from 'react';
import { HandThumbUpIcon } from '@heroicons/react/24/solid';
import { useLanguage } from '@/contexts/LanguageContext';
import { LikersDialog } from './LikersDialog';
import type { LikersSource } from './likersApi';
import {
  BUBBLE_HEART_CLASSES,
  BUBBLE_SURFACE_CLASSES,
  HEART_PATH,
  safeLikersCount,
  validLikersId,
} from './likersBubbleShared';

type LikersHeartButtonProps = {
  kind: LikersSource['kind'];
  /** ID zdroja lajkov (položky portfólia); bez platného ID sa nedá nič otvoriť, preto sa nič nevykreslí. */
  id: number | null | undefined;
  /** Počet lajkov z karty; záporná, chýbajúca alebo neplatná hodnota sa berie ako nula, teda bez bublinky. */
  count: number | null | undefined;
  /** Ikona v kruhu: srdce (ponuka, portfólio) alebo palec (profil, R119 ii). Predvolené srdce, aby sa portfólio nezmenilo. */
  icon?: 'heart' | 'thumb';
  /** Poloha a z-index v karte (napr. `absolute right-2.5 bottom-4`). */
  className?: string;
};

export function LikersHeartButton({ kind, id, count, icon = 'heart', className }: LikersHeartButtonProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const safeCount = safeLikersCount(count);
  const validId = validLikersId(id);
  if (safeCount === 0 || validId === null) return null;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Karta má vlastné kliky (otvorenie detailu, ťahanie pri radení): ťuk na bublinku ich nespúšťa.
    event.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      {/* `min-h-0`: globálne CSS dáva každému `button` výšku aspoň 36 px (`globals.css`, „Base button sizing“). */}
      <button
        type="button"
        onClick={handleClick}
        aria-haspopup="dialog"
        aria-label={`${t('feed.likersTitle', 'Páči sa im to')}: ${safeCount}`}
        title={t('feed.likersTitle', 'Páči sa im to')}
        className={`inline-flex h-8 min-h-0 w-8 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 ${className ?? ''}`.trim()}
      >
        <span
          aria-hidden="true"
          className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${BUBBLE_SURFACE_CLASSES} ${BUBBLE_HEART_CLASSES}`}
        >
          {icon === 'thumb' ? (
            <HandThumbUpIcon className="h-[13px] w-[13px]" />
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-[13px] w-[13px]">
              <path d={HEART_PATH} />
            </svg>
          )}
        </span>
      </button>
      <LikersDialog
        open={open}
        onClose={() => setOpen(false)}
        source={{ kind, id: validId }}
        count={safeCount}
      />
    </>
  );
}
