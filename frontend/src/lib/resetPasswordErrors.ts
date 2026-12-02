/**
 * Chyby zo servera pri nastavení nového hesla (nález 385, 2. oblasť; nález 393).
 *
 * Server pošle pri zamietnutí `{ error, error_code }` a pri nespĺňajúcom hesle aj `details` (zoznam dôvodov) s kódmi
 * `error_codes.password` v rovnakom poradí. Stránka však čítala `data.errors` (množné číslo), ktoré server neposiela, takže
 * ukázala vždy len všeobecnú chybu a používateľ nevedel, prečo sa heslo neprijalo (napríklad „príliš bežné“).
 * Texty sa preložia podľa kódu, slovenčina ostáva pri texte zo servera.
 */
import { responseData, translatedDetailMessages, translatedErrorText } from './apiFieldErrors';

export type ResetPasswordServerErrors = {
  /** Celková hláška zo servera (napr. „Heslo nespĺňa bezpečnostné požiadavky“ alebo „Odkaz … vypršal“). */
  general: string;
  /** Dôvody zamietnutia nového hesla spojené medzerou; len pri kóde `reset_password_rejected`. */
  password?: string;
};

/** Chyby zo servera pre formulár, alebo `undefined`, ak odpoveď nenesie text chyby (vtedy platí všeobecná hláška stránky). */
export function resetPasswordServerErrors(error: unknown): ResetPasswordServerErrors | undefined {
  const data = responseData(error);
  const general = translatedErrorText(data);
  if (general === undefined) return undefined;
  const result: ResetPasswordServerErrors = { general };
  if (data?.error_code === 'reset_password_rejected') {
    const reasons = translatedDetailMessages(data, 'password');
    if (reasons.length > 0) result.password = reasons.join(' ');
  }
  return result;
}
