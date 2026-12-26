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
  /** Kedy používateľ o odhlásení rozhodol (`Date.now()`); len pri odloženom dokončení (nález 466). */
  intentAt?: number;
};

/** Najdlhšie čakanie na odpoveď odloženého dokončenia; prihlásenie naň čaká. */
export const DEFERRED_LOGOUT_TIMEOUT_MS = 10_000;

/**
 * Doplní do tela, ako dávno používateľ rozhodol. Počíta sa pri každom skutočnom odoslaní, teda aj po čakaní na CSRF
 * token a pri opakovaní, keď axios posiela už raz pripravený text; inak by server mohol ukončiť novšiu reláciu.
 */
const withIntentAge = (intentAt: number) => (data: unknown) =>
  JSON.stringify({
    ...(typeof data === 'string' ? JSON.parse(data) : (data as object)),
    intent_age_ms: Math.max(0, Math.round(Date.now() - intentAt)),
  });

/** Pošle odhlásenie serveru. Nikdy nezlyhá, výsledok vráti ako hodnotu. */
export async function sendLogoutRequest({ userId, pushEndpoint, intentAt }: LogoutRequest): Promise<LogoutOutcome> {
  const body = {
    ...(userId === null ? {} : { expected_user_id: userId }),
    ...(pushEndpoint ? { push_endpoint: pushEndpoint } : {}),
  };
  const post = () =>
    intentAt === undefined
      ? api.post<{ session_kept?: boolean }>(endpoints.auth.logout, body)
      : api.post<{ session_kept?: boolean }>(endpoints.auth.logout, body, {
          timeout: DEFERRED_LOGOUT_TIMEOUT_MS,
          headers: { 'Content-Type': 'application/json' },
          transformRequest: [withIntentAge(intentAt)],
        });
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
