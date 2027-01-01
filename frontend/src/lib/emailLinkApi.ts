/**
 * Požiadavky stránok z e-mailových odkazov. Token ide v tele, nie v adrese, aby sa nedostal do logov (nález 508).
 * Sú to verejné cesty, no POST vyžaduje CSRF token; vypýta sa vopred, aby prvá požiadavka neskončila 403.
 */
import { api, endpoints } from '@/lib/api';
import { fetchCsrfToken, hasCsrfToken } from '@/utils/csrf';

/** POST s tokenom CSRF: ak v prehliadači ešte nie je, najprv sa načíta. */
async function postWithCsrf(url: string, body: Record<string, string>) {
  if (!hasCsrfToken()) {
    await fetchCsrfToken();
  }
  return api.post(url, body);
}

/** Overí e-mail tokenom z odkazu. */
export function postEmailVerification(token: string) {
  return postWithCsrf(endpoints.auth.verifyEmail, { token });
}

/** Overí, či odkaz na obnovu hesla ešte platí. */
export function postResetLinkCheck(uid: string, token: string) {
  return postWithCsrf('/auth/password-reset/check/', { uid, token });
}

/** Nastaví nové heslo cez odkaz na obnovu hesla. */
export function postPasswordReset(uid: string, token: string, password: string, confirmPassword: string) {
  return postWithCsrf('/auth/password-reset/confirm/', { uid, token, password, confirm_password: confirmPassword });
}
