/**
 * Chyby prihlásenia cez Google (nález 395).
 *
 * Keď prihlásenie zlyhá, backend presmeruje okno prihlásenia na `/auth/callback?error=<kód>`. Stránka callbacku nikdy
 * nevypíše hodnotu z adresy tak, ako je: z kódov, ktoré backend posiela, vyberie text `apiErrors.<kód>` v jazyku rozhrania.
 * Neznáma alebo chýbajúca hodnota (napr. ručne upravený odkaz) ukáže všeobecný text `auth.oauthLoginFailed`, takže do okna
 * sa cez odkaz nedá dostať cudzí text.
 */

/**
 * Kódy, ktoré posiela `backend/accounts/views/google_oauth_simple.py`. Zhodu so serverom a s katalógmi `apiErrors`
 * kontroluje backendový test `test_api_error_codes_catalogs.py`, pridanie kódu na jednom mieste bez druhého ho zlyhá.
 */
export const GOOGLE_OAUTH_ERROR_CODES = [
  'no_code',
  'invalid_state',
  'google_credentials_not_configured',
  'token_exchange_failed',
  'no_access_token',
  'user_info_failed',
  'no_email',
  'oauth_failed',
] as const;

export type GoogleOAuthErrorCode = (typeof GOOGLE_OAUTH_ERROR_CODES)[number];

/** Funkcia prekladu z `useLanguage()`: pri chýbajúcom kľúči vráti druhý argument, ak je zadaný, inak samotný kľúč. */
type Translate = (key: string, fallback?: string) => string;

/** Je hodnota z adresy jedným z kódov, ktoré posiela backend (inak sa nepoužije ako kľúč do katalógu)? */
export function isGoogleOAuthErrorCode(value: unknown): value is GoogleOAuthErrorCode {
  return typeof value === 'string' && (GOOGLE_OAUTH_ERROR_CODES as readonly string[]).includes(value);
}

/**
 * Text chyby prihlásenia cez Google v jazyku rozhrania. Známy kód dá `apiErrors.<kód>`; neznáma alebo chýbajúca hodnota
 * a kód bez prekladu dajú všeobecné `auth.oauthLoginFailed`.
 */
export function googleOAuthErrorMessage(code: unknown, t: Translate): string {
  if (isGoogleOAuthErrorCode(code)) {
    const text = t(`apiErrors.${code}`, '');
    if (typeof text === 'string' && text.trim() !== '') return text;
  }
  return t('auth.oauthLoginFailed');
}
