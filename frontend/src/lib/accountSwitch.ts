/**
 * Zmena účtu pod rozbehnutou stránkou (nález 480). Stránka si pamätá účet, pre ktorý načítala obsah, a ten sa mení len
 * cez odhlásenie. Účet, ktorý niektorá karta naposledy zobrazila, je v `localStorage`. Keď sa tieto dva líšia, stránka
 * sa načíta znova, aby neukazovala pôvodný účet, kým cookies už patria novému.
 */

import { reloadPage } from '@/lib/reloadPage';

const ACCOUNT_KEY = 'svaplyAccountIdV1';

let pageAccountId: number | null = null;

/** Účet, pre ktorý stránka načítala obsah; jej zápisy sa posielajú s ním. */
export function getPageAccountId(): number | null {
  return pageAccountId;
}

/**
 * Zapíše účet, ktorý karta zobrazuje (`null` po odhlásení). Vráti `true`, keď sa zmenil na iný bez odhlásenia: stránku
 * treba načítať znova a dovtedy jej zápisy ostávajú pod pôvodným účtom, takže ich server odmietne.
 */
export function trackShownAccount(id: number | null): boolean {
  if (id === null) {
    pageAccountId = null;
    return false;
  }
  try {
    window.localStorage.setItem(ACCOUNT_KEY, String(id));
  } catch {
    // Bez úložiska sa karty o sebe nedozvedia; zápis pod iným účtom aj tak odmietne server.
  }
  pageAccountId ??= id;
  return pageAccountId !== id;
}

/** Zobrazila niektorá karta medzitým iný účet, než pre ktorý táto stránka načítala obsah? */
export function isShownAccountStale(): boolean {
  if (pageAccountId === null) {
    return false;
  }
  try {
    const stored = window.localStorage.getItem(ACCOUNT_KEY);
    return stored !== null && stored !== String(pageAccountId);
  } catch {
    return false;
  }
}

/**
 * Sleduje zmenu účtu v iných kartách aj pri návrate na kartu (iOS vie udalosť úložiska uspanej karte nedoručiť) a
 * stránku s iným účtom načíta znova; počas vlastného odhlasovania (`isPaused`) nie. Vráti funkciu, ktorá sledovanie
 * ukončí.
 */
export function watchShownAccount(isPaused: () => boolean): () => void {
  const check = () => {
    if (!isPaused() && isShownAccountStale()) {
      reloadPage();
    }
  };
  window.addEventListener('storage', check);
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  return () => {
    window.removeEventListener('storage', check);
    window.removeEventListener('pageshow', check);
    document.removeEventListener('visibilitychange', check);
  };
}
