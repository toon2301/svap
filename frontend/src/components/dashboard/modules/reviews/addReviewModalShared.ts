import { pluralLabel, type PluralFallbacks } from '@/lib/pluralLabel';

/** Zdieľané konštanty a typy pre modal Pridať/Upraviť recenziu (desktop + mobil) */

export const MAX_CHARS = 300;
export const MAX_PRO_CON_ITEMS = 10;
export const MAX_ITEM_CHARS = 120;
/** Výška oblasti zoznamu plusov/minusov – max 2 riadky, potom scroll */
export const PRO_CON_LIST_MAX_HEIGHT = '6.1rem';

export type AddReviewModalProps = {
  open: boolean;
  onClose: () => void;
  reviewerName: string;
  reviewerAvatarUrl?: string | null;
  reviewToEdit?: {
    id: number;
    rating: number;
    text: string;
    pros: string[];
    cons: string[];
  } | null;
  onSubmit?: (rating: number, text: string, pros: string[], cons: string[]) => void;
};

/** Slovenský záložný text popisu hviezdičiek, ak preklad kľúča `reviews.starsAria.*` chýba. */
const STARS_ARIA_FALLBACK: PluralFallbacks = {
  one: '{{count}} hviezdička',
  few: '{{count}} hviezdičky',
  many: '{{count}} hviezdičky',
  other: '{{count}} hviezdičiek',
};

/** Prístupný názov tlačidla hviezdičky v jazyku rozhrania so správnym tvarom slova: „1 hviezdička“, „2 hviezdičky“, „5 hviezdičiek“ (nález 176). */
export function starsAriaLabel(t: (key: string, fallback: string) => string, locale: string | undefined, stars: number): string {
  return pluralLabel(t, locale, 'reviews.starsAria', stars, STARS_ARIA_FALLBACK);
}

export function getInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return ((parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase();
  }
  if (parts[0]) return parts[0].slice(0, 2).toUpperCase();
  return '?';
}

/**
 * Pridá nepotvrdený text zo vstupu na koniec zoznamu plusov alebo mínusov: oriezaný, najviac `MAX_ITEM_CHARS` znakov;
 * prázdny text sa nepridá a zoznam nikdy nepresiahne `MAX_PRO_CON_ITEMS` položiek. Vstupný zoznam sa nemení; ak sa
 * nič nepridá, vráti sa ten istý zoznam (volajúci to pozná podľa rovnosti odkazov).
 */
export function withPendingItem(items: string[], pendingInput: string): string[] {
  const trimmed = pendingInput.trim().slice(0, MAX_ITEM_CHARS);
  if (!trimmed || items.length >= MAX_PRO_CON_ITEMS) return items;
  return [...items, trimmed];
}
