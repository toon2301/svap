/**
 * Spoločné časti bublinky lajkov (nález 262, kroky A2 a A3): riadok s počtom pri ponuke (`LikersBubble`) aj srdiečko bez
 * čísla pri portfóliu (`LikersHeartButton`) majú rovnaké farby, rovnaké srdiečko a rovnaké pravidlá pre počet a ID.
 * Karta portfólia podľa nich rozhoduje, či bublinku ukáže (a či skráti názov), takže ich číta aj ona.
 */

/** Rovnaká cesta srdiečka ako všade v appke; podľa nej ho nachádzajú aj E2E testy. */
export const HEART_PATH =
  'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z';

/** Výplň a okraj bublinky (R51): svetlý režim svetlofialová s okrajom, tmavý režim tmavosivá bez okraja. */
export const BUBBLE_SURFACE_CLASSES = 'border border-violet-200 bg-violet-100 dark:border-transparent dark:bg-[#343740]';

/** Srdiečko v bublinke je vždy fialové (svetlé v tmavom režime), nezávisle od toho, či lajk dal prihlásený používateľ. */
export const BUBBLE_HEART_CLASSES = 'text-purple-600 dark:text-purple-300';

/** Počet lajkov z karty: chýbajúca, záporná alebo neplatná hodnota je nula, desatinná sa zaokrúhli nadol. */
export function safeLikersCount(count: number | null | undefined): number {
  const numeric = Number(count);
  return Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
}

/** ID zdroja lajkov: len kladné celé číslo, inak `null` (bez neho sa nedá nič otvoriť). */
export function validLikersId(id: number | null | undefined): number | null {
  return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null;
}
