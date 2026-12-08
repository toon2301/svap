'use client';

/**
 * Pomocné časti profilu cudzieho používateľa (`SearchUserProfileModule`):
 * tvar chyby z API a adresa avatara.
 */

import { translateApiErrorCode, translateApiErrorCodeWith } from '@/lib/apiErrorTranslation';
import type { User } from '@/types';

/** Tvar chyby z API, z ktorého sa berie text pre používateľa. */
export type SearchProfileApiError = {
  /** Kód chyby knižnice axios (napr. `ERR_NETWORK`); pri chybe bez odpovede servera chýba `response`. */
  code?: string;
  response?: {
    status?: number;
    data?: {
      error?: string;
      /** Stabilný kód chyby zo servera (nález 385, časť 5E); podľa neho sa ukáže preklad v jazyku rozhrania. */
      error_code?: string;
      /** Hodnoty zástupných znakov prekladu (napr. `{ max: 100 }`). */
      error_params?: unknown;
      detail?: string;
    };
  };
  message?: string;
};

const NETWORK_FAILURE_CODES = ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'];

/**
 * Server neodpovedal: výpadok siete, DNS alebo časový limit. Knižnica axios vtedy nenastaví `response`
 * a jej `message` je technický anglický text („Network Error“, „timeout of 30000ms exceeded“),
 * ktorý sa používateľovi ukázať nesmie.
 */
export function isNetworkFailure(error: SearchProfileApiError | null | undefined): boolean {
  return !error?.response && NETWORK_FAILURE_CODES.includes(String(error?.code));
}

/**
 * Druh zlyhania načítania profilu. V stave sa drží namiesto hotového textu, aby sa text preložil až pri
 * vykresľovaní: efekt s načítaním si pamätá `t` z čias, keď sa spustil (po čerstvom načítaní stránky je
 * ešte slovenský, jazyk sa nastaví až po pripojení), a hotový text by zostal v pôvodnom jazyku aj po jeho
 * zmene.
 */
export type ProfileLoadFailure =
  | { kind: 'notFound' | 'rateLimited' | 'network' | 'generic' }
  | { kind: 'server'; message: string; code?: string; params?: unknown };

/** Text chyby od servera: `message` je text zo servera, `code` a `params` slúžia na jeho preklad (ak ich server poslal). */
type ServerText = { message: string; code?: string; params?: unknown };

/**
 * Text, ktorý poslal server (`error`, inak `detail`), s kódom chyby a jeho parametrami. Technická správa
 * knižnice (`message`) sa nepoužíva nikdy. Prázdny alebo nereťazcový text sa preskočí (do stránky
 * by sa nedal vypísať). Kód a parametre patria len k `error`: `detail` je text frameworku bez nášho kódu.
 */
function serverTextOf(error: SearchProfileApiError | null | undefined): ServerText | null {
  const data = error?.response?.data;
  const serverText = data?.error || data?.detail;
  if (typeof serverText !== 'string' || !serverText.trim()) return null;
  if (serverText !== data?.error || typeof data?.error_code !== 'string') return { message: serverText };
  return { message: serverText, code: data.error_code, params: data.error_params };
}

/**
 * Text pre používateľa pri udalosti (kliknutie, načítanie v efekte): preklad kódu v jazyku rozhrania (nález 385),
 * inak text zo servera tak, ako prišiel.
 */
function serverMessageOf({ message, code, params }: ServerText): string {
  return translateApiErrorCode(code, params) ?? message;
}

export function classifyProfileLoadFailure(
  error: SearchProfileApiError | null | undefined,
): ProfileLoadFailure {
  const status = error?.response?.status;
  if (status === 404) return { kind: 'notFound' };
  if (status === 429) return { kind: 'rateLimited' };
  const serverText = serverTextOf(error);
  if (serverText) return { kind: 'server', ...serverText };
  return { kind: isNetworkFailure(error) ? 'network' : 'generic' };
}

export function profileLoadFailureMessage(
  failure: ProfileLoadFailure,
  t: (key: string, fallback?: string) => string,
): string {
  switch (failure.kind) {
    case 'notFound':
      return t('search.userProfileNotFound', 'Profil používateľa sa nepodarilo načítať.');
    case 'rateLimited':
      return t(
        'search.userProfileRateLimited',
        'Príliš veľa požiadaviek pri načítavaní profilu, skúste to o chvíľu.',
      );
    case 'server':
      // Pri vykresľovaní sa kód prekladá cez `t` aktuálneho jazyka: zaregistrovaný prekladač je pri samotnej zmene
      // jazyka ešte starý, takže by po prepnutí jazyka ostal text v pôvodnom jazyku.
      return (
        translateApiErrorCodeWith((code) => t(`apiErrors.${code}`, '') || undefined, failure.code, failure.params) ??
        failure.message
      );
    case 'network':
      return t('common.networkError', 'Chyba siete. Skontrolujte pripojenie a skúste to znova.');
    default:
      return t('search.userProfileLoadError', 'Nepodarilo sa načítať profil používateľa.');
  }
}

/**
 * Hláška pri zlyhaní akcie na profile (obľúbené, „páči sa mi“): text od servera (preložený podľa kódu chyby),
 * pri výpadku siete hláška o sieti, inak záložný text danej akcie.
 */
export function profileActionErrorMessage(
  error: SearchProfileApiError | null | undefined,
  fallback: string,
  t: (key: string, fallback?: string) => string,
): string {
  const serverText = serverTextOf(error);
  if (serverText) return serverMessageOf(serverText);
  return isNetworkFailure(error)
    ? t('common.networkError', 'Chyba siete. Skontrolujte pripojenie a skúste to znova.')
    : fallback;
}

function withStableAvatarVersion(url: string, version?: string | null): string {
  const cleanVersion = String(version || '').trim();
  if (!cleanVersion) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${encodeURIComponent(cleanVersion)}`;
}

/** Adresa avatara aj s verziou (`updated_at`); `null`, keď profil žiadny nemá. */
export function getProfileAvatarUrl(user: User): string | null {
  const rawUrl = user.avatar_url || user.avatar || '';
  const cleanUrl = rawUrl.trim();
  return cleanUrl ? withStableAvatarVersion(cleanUrl, user.updated_at) : null;
}
