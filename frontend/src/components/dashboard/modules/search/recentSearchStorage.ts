'use client';

import type { SearchResults } from './types';

const RECENT_SEARCH_KEY_BASE = 'searchRecentResults';
/** Počítadlo zmazaní histórie; je v úložisku, aby ho videli všetky karty. Nezačína sa ako kľúče histórie. */
const DELETIONS_KEY = 'searchHistoryDeletions';

function recentSearchStorageKey(viewerUserId: number): string {
  return `${RECENT_SEARCH_KEY_BASE}_${viewerUserId}`;
}

/**
 * Aktuálny stav počítadla zmazaní histórie. Zápis, ktorý dobieha po požiadavke na server alebo z pamäte karty, si ho
 * zapamätá vopred a zapíše len vtedy, keď sa medzitým nezmenil; inak by obnovil históriu, ktorú medzitým zmazalo
 * odhlásenie alebo strata prihlásenia, aj v inej karte (nález 463).
 */
export function recentSearchDeletions(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(DELETIONS_KEY) ?? '';
  } catch {
    return '';
  }
}

function countRecentSearchDeletion(): void {
  try {
    window.localStorage.setItem(DELETIONS_KEY, String((Number(recentSearchDeletions()) || 0) + 1));
  } catch {
    // Bez úložiska nie je čo obnoviť.
  }
}

/** Zmaže históriu hľadaní odhlasovaného účtu pri výslovnom odhlásení. */
export function removeRecentSearches(viewerUserId: number | null | undefined): void {
  if (typeof window === 'undefined' || !viewerUserId) return;
  countRecentSearchDeletion();
  try {
    window.localStorage.removeItem(recentSearchStorageKey(viewerUserId));
  } catch {
    // Úložisko môže byť nedostupné (napr. obmedzenia súkromia v prehliadači).
  }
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
  countRecentSearchDeletion();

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

/**
 * Prepíše uloženú históriu hľadaní účtu, ale len ak jej kľúč v úložisku ešte existuje.
 *
 * Používajú ju zápisy, ktoré berú celý zoznam z pamäte karty (obnova mien v histórii). Ak kľúč medzitým
 * zmazala iná karta alebo strata prihlásenia (`clearAllRecentSearches`), zastaraný zoznam z tejto karty
 * ho nesmie vytvoriť znova, inak by história zostala v prehliadači aj po strate prihlásenia. S parametrom
 * `deletionsAtRead` (stav počítadla pri načítaní zoznamu) sa nezapíše ani vtedy, keď po zmazaní už vznikla nová
 * história. Zápis sa vtedy vynechá a pamäť karty sa nemení. Nové hľadanie ju nepoužíva: ním kľúč vzniká a základ
 * berie z úložiska, nie z pamäte karty.
 *
 * Kontrola a zápis nie sú atomické voči iným kartám: poistka uzatvára reálne okno (odpoveď servera alebo
 * obnova mien o sekundy až minúty po zmazaní), nie súbeh v rámci jednej milisekundy. Nikdy nevyhodí
 * výnimku: ukladanie je best effort a nesmie zhodiť vykresľovanie.
 */
export function writeRecentSearchesIfPresent(
  viewerUserId: number,
  searches: SearchResults[],
  deletionsAtRead?: string,
): void {
  if (typeof window === 'undefined' || !Number.isInteger(viewerUserId) || viewerUserId <= 0) {
    return;
  }
  if (deletionsAtRead !== undefined && recentSearchDeletions() !== deletionsAtRead) return;

  try {
    const storageKey = recentSearchStorageKey(viewerUserId);
    if (window.localStorage.getItem(storageKey) === null) return;
    window.localStorage.setItem(storageKey, JSON.stringify(searches));
  } catch {
    // Úložisko môže byť nedostupné alebo plné; história sa jednoducho neuloží.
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
