/**
 * Chyby registrácie z odpovede servera pre formulár (nález 385, 2. oblasť; nález 392).
 *
 * Server pri neplatných údajoch pošle `validation_errors` (pole -> zoznam textov, chyby bez poľa pod `non_field_errors`)
 * a `error_codes` s kódmi. Texty sa preložia podľa kódu (`translatedFieldMessages`), slovenčina ostáva pri texte servera.
 *
 * Formulár má vlastné miesto len pre polia `username`, `email`, `password`, `password_confirm` a `company_name`. Chyby
 * ostatných polí a chyby bez poľa (CAPTCHA, nezhoda hesiel, chýbajúci názov firmy, web) formulár dosiaľ nezobrazil
 * vôbec, takže používateľ nevidel, prečo sa registrácia nepodarila. Prvá z nich sa teraz ukáže vo všeobecnej chybe
 * (`general`) nad formulárom.
 */
import { responseData, readFieldErrors, translatedErrorText, translatedFieldMessages } from '@/lib/apiFieldErrors';

export type RegisterErrors = Record<string, string>;
type Translate = (key: string, fallback?: string) => string;

/** Polia, ktorým formulár ukazuje chybu pod vstupom. */
const FIELDS_WITH_INPUT = ['username', 'email', 'password', 'password_confirm', 'company_name'];

/** Pole, ktoré sa v odpovedi nemá zobraziť ako chyba (príznak, nie text používateľovi). */
const IGNORED_FIELDS = ['error_codes'];

/**
 * Chyby polí z odpovede pre stav formulára, alebo `undefined`, ak odpoveď nenesie čitateľnú chybu poľa.
 * Pole s viacerými chybami ich spojí medzerou.
 */
export function fieldErrorsForForm(data: unknown): RegisterErrors | undefined {
  const fields = readFieldErrors(data);
  if (!fields) return undefined;
  const errors: RegisterErrors = {};
  let general: string | undefined;
  for (const field of Object.keys(fields)) {
    if (IGNORED_FIELDS.includes(field)) continue;
    const messages = translatedFieldMessages(data, field);
    if (messages.length === 0) continue;
    if (FIELDS_WITH_INPUT.includes(field)) {
      errors[field] = messages.join(' ');
    } else if (general === undefined) {
      general = messages[0];
    }
  }
  if (general !== undefined) errors.general = general;
  return Object.keys(errors).length > 0 ? errors : undefined;
}

/**
 * Chyba pre stav formulára po neúspešnej registrácii. Chyby polí majú prednosť; inak vznikne všeobecná chyba
 * `Chyba pri registrácii: …` so stavom a technickým popisom, ako doteraz, ale text servera je preložený podľa kódu a pri
 * obmedzení počtu pokusov (429) je to text rozhrania.
 */
export function registrationErrors(error: unknown, t: Translate): RegisterErrors {
  const rawData = (error as { response?: { data?: unknown } } | null)?.response?.data;
  const data = responseData(error);
  const status = (error as { response?: { status?: number } } | null)?.response?.status;

  if (status !== 429) {
    const fieldErrors = fieldErrorsForForm(data);
    if (fieldErrors) return fieldErrors;
  }

  let message = t('auth.registrationError');
  if (rawData) {
    if (status === 429) {
      message += t('auth.tooManyRequests');
    } else {
      const text = translatedErrorText(rawData);
      if (text !== undefined) {
        message += text;
      } else if (typeof data?.message === 'string' && data.message) {
        message += data.message;
      } else {
        message += JSON.stringify(rawData);
      }
    }
  }
  if (status) message += ` (Status: ${status})`;
  const technical = (error as { message?: unknown } | null)?.message;
  if (typeof technical === 'string' && technical) message += ` - ${technical}`;
  return { general: message };
}
