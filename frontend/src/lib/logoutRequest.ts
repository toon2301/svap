/**
 * Požiadavka na odhlásenie. Posiela účet, ktorý sa chce odhlásiť, aby server neodhlásil iný účet, ktorý sa medzitým
 * prihlásil v tom istom prehliadači (nález 471). Chýbajúci CSRF token sa doplní a po zlyhaní sa skúsi ešte raz s novým.
 * Odložené dokončenie (nález 466) posiela aj vek rozhodnutia a na odpoveď čaká kratšie.
 */

import { api, endpoints } from '@/lib/api';
import { fetchCsrfToken, hasCsrfToken } from '@/utils/csrf';

/** `session_kept`: server reláciu nechal, lebo v prehliadači je prihlásený iný účet. */
export type LogoutOutcome = 'done' | 'session_kept' | 'failed';

export type LogoutRequest = {
  /** Účet, ktorý sa odhlasuje; `null`, ak sa ešte nezistil. */
  userId: number | null;
  /** Adresa push odberu tohto zariadenia, ktorú má server vymazať (nález 459). */
  pushEndpoint: string | null;
  /** Ako dávno používateľ o odhlásení rozhodol; len pri odloženom dokončení (nález 466). */
  intentAgeMs?: number;
};

/** Najdlhšie čakanie na odpoveď odloženého dokončenia; prihlásenie naň čaká. */
export const DEFERRED_LOGOUT_TIMEOUT_MS = 10_000;

/** Pošle odhlásenie serveru. Nikdy nezlyhá, výsledok vráti ako hodnotu. */
export async function sendLogoutRequest({ userId, pushEndpoint, intentAgeMs }: LogoutRequest): Promise<LogoutOutcome> {
  const body = {
    ...(userId === null ? {} : { expected_user_id: userId }),
    ...(pushEndpoint ? { push_endpoint: pushEndpoint } : {}),
    ...(intentAgeMs === undefined ? {} : { intent_age_ms: Math.round(intentAgeMs) }),
  };
  const post = () =>
    intentAgeMs === undefined
      ? api.post<{ session_kept?: boolean }>(endpoints.auth.logout, body)
      : api.post<{ session_kept?: boolean }>(endpoints.auth.logout, body, { timeout: DEFERRED_LOGOUT_TIMEOUT_MS });
  let response: Awaited<ReturnType<typeof post>>;
  try {
    if (!hasCsrfToken()) {
      await fetchCsrfToken();
    }
    response = await post();
  } catch {
    try {
      // Po prihlásení len cez cookies nemusí byť CSRF token čitateľný; s čerstvým sa skúsi ešte raz, aby server
      // cookies naozaj zrušil a tvrdé načítanie stránky starú reláciu neobnovilo.
      await fetchCsrfToken();
      response = await post();
    } catch {
      return 'failed';
    }
  }
  return response?.data?.session_kept ? 'session_kept' : 'done';
}
