/**
 * Výber označených používateľov, ktorí sa ukážu pri zbalenom riadku označených (nálezy 359 a 372, rozhodnutie R94).
 *
 * Zbalený riadok ukáže najviac tri mená, od štvrtého sa ukáže „Viac“. Ak je medzi označenými aj prihlásený (príznak
 * `can_remove_tag` dáva backend), jeho meno sa ukáže vždy medzi tromi, na prvom mieste, aby mal „x“ na dosah a nemusel
 * riadok rozbaľovať. Pri troch a menej označených sa nič nepresúva: poradie ostáva zo servera.
 */

import type { FeedTaggedUser } from '@/lib/feedApi';

/** Koľko mien ukáže zbalený riadok označených (rozhodnutie majiteľa R94). */
export const VISIBLE_TAGGED_LIMIT = 3;

export type TaggedSplit = {
  /** Mená, ktoré sa ukážu vždy (najviac `limit`). */
  visible: FeedTaggedUser[];
  /** Mená, ktoré sa ukážu až po „Viac“. */
  hidden: FeedTaggedUser[];
};

/**
 * Rozdelí označených na viditeľných a skrytých. Pri viac než `limit` označených ide vlastné označenie prihláseného na prvé
 * miesto (aj po rozbalení, aby sa poradie pri prepínaní „Viac“ a „Menej“ nemenilo), ostatní ostávajú v poradí zo servera.
 */
export function splitVisibleTagged(
  users: readonly FeedTaggedUser[],
  limit: number = VISIBLE_TAGGED_LIMIT,
): TaggedSplit {
  if (users.length <= limit) return { visible: [...users], hidden: [] };
  const own = users.find((user) => user.can_remove_tag === true);
  const ordered = own ? [own, ...users.filter((user) => user.id !== own.id)] : [...users];
  return { visible: ordered.slice(0, limit), hidden: ordered.slice(limit) };
}

/** Označení bez vlastného označenia prihláseného (po jeho odstránení). */
export function withoutOwnTag(users: readonly FeedTaggedUser[]): FeedTaggedUser[] {
  return users.filter((user) => user.can_remove_tag !== true);
}
