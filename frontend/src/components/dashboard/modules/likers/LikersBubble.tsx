'use client';

/**
 * Riadok „Páči sa mi to“ s bublinkou (plné fialové srdiečko a počet lajkov) na zadnej strane karty ponuky a v mobilnom
 * detaile ponuky (nález 262, krok A2). Ťuk na text aj na bublinku otvorí zoznam lajkujúcich.
 *
 * VZHĽAD (R51, R56; schválené návrhy `pc-ponuka.png` a `mobil-ponuka.png`): svetlý režim má svetlofialovú bublinku
 * (rovnaké farby ako bublinka pri komentári na Nástenke), tmavý tmavosivú; srdiečko je vždy fialové a plné, nezávisle
 * od toho, či lajk dal prihlásený používateľ. Pri nule sa bublinka ukáže tiež, ale nič sa po ťuku neotvorí.
 * Na počítači (`row`) sa nič nezväčšuje ani neposúva: bublinka má 22 px a riadok ostáva vysoký 20 px. V mobilnom
 * detaile (`sheet`) je bublinka väčšia a vyššia.
 *
 * STAVBA (pre testy a čítačky obrazovky): riadok je jedno tlačidlo; v ňom je text vo vlastnom `<span>` a za ním
 * bublinka, druhý `<span>` so srdiečkom a počtom ako jeho textom (počet nemá ďalší vnútorný prvok, aby ho hľadanie
 * podľa textu našlo práve raz). Názov tlačidla je „Páči sa im to: N“, nikdy nie „Páči sa mi to“, ktoré patrí len
 * tlačidlu lajku na prednej strane karty. Pri nule alebo bez platného ID je to rovnaký riadok ako obyčajný `<div>`.
 * Okraje riadku dáva volajúci cez `className`.
 */

import { useState, type MouseEvent } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { LikersDialog } from './LikersDialog';
import type { LikersSource } from './likersApi';

/** Rovnaká cesta srdiečka ako všade v appke; podľa nej ho nachádzajú aj E2E testy. */
const HEART_PATH =
  'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z';

type LikersBubbleVariant = 'row' | 'sheet';

/** Rozmery podľa schválených návrhov: počítač 22 px bublinka, mobil 32 px (väčšie srdiečko aj číslo). */
const VARIANT_CLASSES: Record<LikersBubbleVariant, { root: string; pill: string; heart: string }> = {
  row: {
    root: 'gap-1.5',
    // `-my-px`: bublinka je o 2 px vyššia než riadok, no výška riadku sa nemení.
    pill: 'h-[22px] -my-px gap-1 px-1.5 text-sm',
    heart: 'h-4 w-4',
  },
  sheet: {
    root: 'gap-3',
    pill: 'h-8 gap-3 pl-2.5 pr-3.5 text-2xl',
    heart: 'h-5 w-5',
  },
};

const LABEL_CLASSES = 'text-sm font-semibold text-gray-700 dark:text-gray-300';

/** Bublinka je zároveň prvkom s počtom (číslo je jej text), farba textu patrí číslu, srdiečko má vlastnú. */
const PILL_CLASSES =
  'inline-flex shrink-0 items-center justify-center rounded-full border border-violet-200 bg-violet-100 font-bold leading-none text-purple-900 dark:border-transparent dark:bg-[#343740] dark:text-gray-100';

const HEART_CLASSES = 'text-purple-600 dark:text-purple-300';

/**
 * Riadok ako tlačidlo. `min-h-0` je nutné: globálne CSS (`globals.css`, „Base button sizing“) dáva každému `button`
 * výšku aspoň 36 px, takže by sa riadok oproti pôvodnému (20 px) predĺžil a posunul by všetko pod sebou. Testy v jsdom
 * `globals.css` nenačítajú, preto sa to zistilo až v prehliadači.
 */
const BUTTON_CLASSES =
  'min-h-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60';

type LikersBubbleProps = {
  kind: LikersSource['kind'];
  /** ID zdroja lajkov (ponuky); bez platného ID sa nedá nič otvoriť. */
  id: number | null | undefined;
  /** Počet lajkov z karty; záporná, chýbajúca alebo neplatná hodnota sa berie ako nula. */
  count: number | null | undefined;
  /** Preložený text pred bublinkou („Páči sa mi to“). */
  label: string;
  /**
   * Jazyk, podľa ktorého sa formátuje počet („1 234“ alebo „1,234“). Volajúci si ho vyberá sám, lebo zadná strana
   * karty na počítači formátuje dodnes vždy po slovensky (`sk-SK`), zatiaľ čo mobilný detail podľa jazyka rozhrania.
   */
  numberLocale: string;
  variant: LikersBubbleVariant;
  /** Okraje riadku v okolí (napr. `mt-8`). */
  className?: string;
};

export function LikersBubble({
  kind,
  id,
  count,
  label,
  numberLocale,
  variant,
  className,
}: LikersBubbleProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const numeric = Number(count);
  const safeCount = Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
  const validId = typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null;
  const styles = VARIANT_CLASSES[variant];
  const rowClasses = `flex w-fit items-center ${styles.root} ${className ?? ''}`.trim();

  const content = (
    <>
      <span className={LABEL_CLASSES}>{label}</span>
      <span className={`${PILL_CLASSES} ${styles.pill}`}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="currentColor"
          className={`${HEART_CLASSES} ${styles.heart}`}
        >
          <path d={HEART_PATH} />
        </svg>
        {new Intl.NumberFormat(numberLocale).format(safeCount)}
      </span>
    </>
  );

  if (safeCount === 0 || validId === null) {
    return <div className={rowClasses}>{content}</div>;
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Karta aj mobilný detail majú vlastný klik (otočenie, otvorenie detailu): ťuk na bublinku ich nespúšťa.
    event.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-haspopup="dialog"
        aria-label={`${t('feed.likersTitle', 'Páči sa im to')}: ${safeCount}`}
        className={`${rowClasses} ${BUTTON_CLASSES}`}
      >
        {content}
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
