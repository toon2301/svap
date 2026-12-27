/**
 * Zápisy nesú číslo účtu, pre ktorý stránka načítala obsah, a server zápis pod iným účtom odmietne (nález 480). Po
 * odmietnutí sa stránka načíta znova, najviac raz za `RELOAD_GAP_MS`, aby sa pri trvalej nezhode nezacyklila.
 */

import { getPageAccountId } from '@/lib/accountSwitch';
import { api } from '@/lib/api';
import { reloadPage } from '@/lib/reloadPage';

export const ACCOUNT_HEADER = 'X-Svaply-Account';
const RELOAD_KEY = 'svaplyAccountReloadAt';
const RELOAD_GAP_MS = 10_000;
const READ_METHODS = ['get', 'head', 'options'];

let installed = false;

/** Načíta stránku znova, ak sa to nestalo pred chvíľou. */
function reloadOnce(): void {
  try {
    if (Date.now() - Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0) < RELOAD_GAP_MS) {
      return;
    }
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Bez úložiska sa stránka načíta; zápis pod iným účtom server aj tak neprijal.
  }
  reloadPage();
}

/** Pripojí k spoločnému klientovi API hlavičku s účtom a reakciu na jeho odmietnutie. Opakované volanie nič nerobí. */
export function installAccountHeader(): void {
  if (installed) {
    return;
  }
  installed = true;
  api.interceptors.request.use((config) => {
    const accountId = getPageAccountId();
    const isWrite = !READ_METHODS.includes((config.method ?? 'get').toLowerCase());
    // Opakovaná požiadavka (po obnove relácie) si nechá účet, pre ktorý vznikla.
    if (accountId !== null && isWrite && !config.headers.has(ACCOUNT_HEADER)) {
      config.headers.set(ACCOUNT_HEADER, String(accountId));
    }
    return config;
  });
  api.interceptors.response.use(undefined, (error) => {
    if (error?.response?.status === 409 && error.response.data?.error_code === 'account_mismatch') {
      reloadOnce();
    }
    return Promise.reject(error);
  });
}
