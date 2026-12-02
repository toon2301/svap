/**
 * Čo ukáže prihlásenie po chybe servera (nález 385, 2. oblasť).
 *
 * Server pošle pri nesprávnych údajoch obálku s `validation_errors` (chyby bez poľa pod `non_field_errors`),
 * pri zablokovanom účte stav 423 s `error`. Text sa preloží podľa kódu (`error_code`, `error_codes`), slovenčina
 * ostáva pri texte zo servera.
 *
 * NEOVERENÝ ÚČET sa poznal podľa slovenského textu hlášky („nie je overený“), čo by pri preklade textu prestalo
 * fungovať. Teraz ho určuje kód `login_account_not_verified`; porovnanie textu ostáva ako záloha pre odpoveď bez kódu.
 */
import { translateApiErrorCode } from '@/lib/apiErrorTranslation';
import { fieldErrorCode, readFieldErrors, responseData, translatedErrorText } from '@/lib/apiFieldErrors';

type Translate = (key: string, fallback?: string) => string;

export type LoginFailure = { kind: 'unverified' } | { kind: 'general'; message: string };

const UNVERIFIED_CODE = 'login_account_not_verified';

/** Neoverený účet: kód zo servera, inak slovenský text hlášky (starší server bez kódov). */
function isUnverified(code: unknown, text: string): boolean {
  return code === UNVERIFIED_CODE || text.includes('nie je overený') || text.includes('Skontrolujte si email');
}

/**
 * Výsledok neúspešného prihlásenia pre formulár: výzva na overenie emailu, alebo všeobecná chyba.
 * Stav 429 a chybu overenia relácie rieši formulár sám, ešte pred týmto volaním.
 */
export function classifyLoginError(error: unknown, t: Translate): LoginFailure {
  const data = responseData(error);
  const status = (error as { response?: { status?: number } } | null)?.response?.status;

  if (status === 423) {
    return {
      kind: 'general',
      message: translatedErrorText(data) ?? t('auth.accountLocked', 'Účet je dočasne zablokovaný. Skúste to neskôr.'),
    };
  }

  const fieldErrors = readFieldErrors(data);
  if (fieldErrors) {
    const nonField = fieldErrors.non_field_errors;
    if (Array.isArray(nonField) && nonField.length > 0) {
      const text = typeof nonField[0] === 'string' ? nonField[0] : String(nonField[0]);
      const code = fieldErrorCode(data, 'non_field_errors', 0);
      if (isUnverified(code, text)) return { kind: 'unverified' };
      return { kind: 'general', message: translateApiErrorCode(code) ?? text };
    }
    const fromDetails = typeof fieldErrors.error === 'string' && fieldErrors.error ? fieldErrors.error : undefined;
    return {
      kind: 'general',
      message: translatedErrorText(data) ?? fromDetails ?? t('auth.invalidCredentials'),
    };
  }

  if (data?.error) {
    const raw = data.error;
    if (typeof raw !== 'string') return { kind: 'general', message: t('auth.invalidCredentials') };
    if (isUnverified(data.error_code, raw)) return { kind: 'unverified' };
    return { kind: 'general', message: translatedErrorText(data) ?? raw };
  }

  return { kind: 'general', message: t('auth.invalidCredentials') };
}
