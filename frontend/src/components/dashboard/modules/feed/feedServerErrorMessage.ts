/**
 * Text chyby servera pri akcii na Nástenke: nový príspevok, komentár, odpoveď, úprava komentára a zdieľanie
 * (nález 385, časť 5B).
 *
 * Server pošle k textu `error` aj kód `error_code` (pri texte s číslom aj `error_params`, napr. najviac znakov).
 * Poradie: preklad kódu v jazyku rozhrania, inak text zo servera, inak záložný text akcie.
 *
 * Správanie bez textu servera sa zámerne nemení: pole `detail`, pole `message` ani správa výnimky sa nezobrazia,
 * takže výpadok siete, odpoveď brány alebo chyba v kóde neukážu technickú anglickú vetu, ale doterajší záložný text.
 * Preto sa tu nepoužíva `getApiErrorMessage`, ktorý by tieto zdroje ukázal.
 */

import { translateApiErrorCode } from '@/lib/apiErrorTranslation';

type ServerErrorData = { error?: unknown; error_code?: unknown; error_params?: unknown };

/** Text chyby pre používateľa: preklad kódu, inak `error` zo servera, inak `fallback`. */
export function feedServerErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: ServerErrorData } } | null | undefined)?.response?.data;
  const serverText = typeof data?.error === 'string' && data.error.trim() !== '' ? data.error : undefined;
  if (serverText === undefined) return fallback;
  return translateApiErrorCode(data?.error_code, data?.error_params) ?? serverText;
}
