/**
 * Chyby kontaktného formulára z odpovede servera (nález 385, časť 5G, K80).
 *
 * Server posiela pri neplatných údajoch (400) chyby polí v tvare `{ pole: [text, …], error_codes: { pole: [kód, …] } }`
 * a pri zlyhaní odoslania e-mailu (500) `{ error, error_code }`. Funkcia vráti text chyby v jazyku rozhrania, ak je pre
 * kód preklad (`apiErrors.<kód>`), inak text zo servera bez zmeny (slovenčina ostáva pri texte zo servera). Obmedzenie
 * počtu pokusov (429) a odpoveď bez použiteľného textu ukážu vetu rozhrania. Nič z odpovede sa nevypisuje.
 */
import { translateApiErrorCode } from '@/lib/apiErrorTranslation';
import { fieldErrorCode, responseData, translatedErrorText } from '@/lib/apiFieldErrors';

export interface ContactFormErrors {
  general?: string;
  email?: string;
  message?: string;
}

type Translate = (key: string, fallback?: string) => string;

/** Prvá chyba poľa z odpovede 400 v jazyku rozhrania (preklad podľa kódu, inak text zo servera); bez chyby `undefined`. */
function firstFieldError(data: Record<string, unknown>, field: 'email' | 'message'): string | undefined {
  const list = data[field];
  const first = Array.isArray(list) ? list[0] : undefined;
  if (!first) return undefined;
  return translateApiErrorCode(fieldErrorCode(data, field, 0)) ?? String(first);
}

/** Chyby formulára po zlyhaní odoslania: hlásenia polí a všeobecné hlásenie v jazyku rozhrania. */
export function contactFormErrors(error: unknown, t: Translate): ContactFormErrors {
  const status = (error as { response?: { status?: unknown } } | null | undefined)?.response?.status;
  if (status === 429) {
    return { general: t('contact.errors.rateLimited', 'Príliš veľa pokusov. Skúste to neskôr.') };
  }

  const data = responseData(error);
  if (data) {
    const fieldErrors: ContactFormErrors = {};
    const email = firstFieldError(data, 'email');
    if (email) fieldErrors.email = email;
    const message = firstFieldError(data, 'message');
    if (message) fieldErrors.message = message;
    const general = translatedErrorText(data);
    if (general) fieldErrors.general = general;
    if (Object.keys(fieldErrors).length > 0) return fieldErrors;
  }

  return { general: t('contact.errors.general', 'Nepodarilo sa odoslať správu. Skúste to neskôr.') };
}
