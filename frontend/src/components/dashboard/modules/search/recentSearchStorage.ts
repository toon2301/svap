'use client';

import type { SearchResults } from './types';

const RECENT_SEARCH_KEY_BASE = 'searchRecentResults';

function recentSearchStorageKey(viewerUserId: number): string {
  return `${RECENT_SEARCH_KEY_BASE}_${viewerUserId}`;
}

/**
 * Zmaže históriu hľadaní VŠETKÝCH účtov v tomto prehliadači: kľúče
 * `searchRecentResults_<id>` aj starý kľúč bez prípony `searchRecentResults`.
 *
 * Volá sa, keď aplikácia vyhodnotí prihlásenie ako stratené, teda v tých istých
 * prípadoch, v ktorých už dnes zhodí identitu účtu. Po novom načítaní stránky ešte
 * nevieme, komu história patrila, preto sa nedá mazať len kľúč známeho účtu. Iné
 * kľúče úložiska sa nedotknú. Nikdy nevyhodí výnimku: mazanie je best effort
 * a nesmie zhodiť tok zneplatnenia relácie.
 */
export function clearAllRecentSearches(): void {
  if (typeof window === 'undefined') return;

  try {
    const storage = window.localStorage;
    const keys: string[] = [];
    // Najprv zozbierať, až potom mazať: mazanie počas iterácie posúva indexy.
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key === RECENT_SEARCH_KEY_BASE || key?.startsWith(`${RECENT_SEARCH_KEY_BASE}_`)) {
        keys.push(key);
      }
    }

    for (const key of keys) {
      try {
        storage.removeItem(key);
      } catch {
        // Jeden neodstrániteľný kľúč nesmie zastaviť mazanie ostatných.
      }
    }
  } catch {
    // Úložisko môže byť nedostupné (napr. obmedzenia súkromia v prehliadači).
  }
}

export function removeUserFromRecentSearches(
  viewerUserId: number,
  hiddenUserId: number,
): void {
  if (
    typeof window === 'undefined' ||
    !Number.isInteger(viewerUserId) ||
    viewerUserId <= 0 ||
    !Number.isInteger(hiddenUserId) ||
    hiddenUserId <= 0
  ) {
    return;
  }

  const storageKey = recentSearchStorageKey(viewerUserId);
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return;

    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(storageKey);
      return;
    }

    const filtered = (parsed as SearchResults[])
      .map((result) => ({
        users: Array.isArray(result?.users)
          ? result.users.filter((user) => user.id !== hiddenUserId)
          : [],
        skills: Array.isArray(result?.skills)
          ? result.skills.filter((skill) => skill.user_id !== hiddenUserId)
          : [],
      }))
      .filter((result) => result.users.length > 0 || result.skills.length > 0);

    window.localStorage.setItem(storageKey, JSON.stringify(filtered));
  } catch {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Storage may be unavailable (for example, browser privacy restrictions).
    }
  }
}
