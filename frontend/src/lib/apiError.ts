/**
 * Jednotné čítanie chybovej hlášky z API odpovede.
 *
 * Backend používa jednotný tvar (Shape V+): `data.error` je vždy ľudský string.
 * Pre spätnú kompatibilitu zachovávame fallback reťazec:
 *   data.error → data.detail → data.message → chyba poľa žiadosti → error.message → fallback
 * `error.message` sa použije len pri chybe BEZ odpovede servera (obyčajná `Error` s vlastným textom z kódu).
 * Chyba axiosu bez odpovede servera (offline, výpadok, časový limit) nesie len anglickú technickú hlášku
 * („Network Error“), preto sa pri nej vždy vráti fallback (nález 306). Chyba S odpoveďou servera, ktorá nenesie
 * použiteľný text (502 či 504 z brány, 403 z ochrany CSRF), má `error.message` rovnako anglickú („Request failed
 * with status code 502“), preto sa fallback vráti aj pri nej (nález 412).
 *
 * Ak server k textu `error` pošle aj kód `error_code` a pre kód je preklad v jazyku rozhrania, zobrazí sa preklad
 * (nález 385, `translateApiErrorCode`), pri texte s číslom so zástupnými znakmi z `error_params`; inak text zo servera
 * ako doteraz.
 *
 * Miesta, ktoré dosiaľ čítali len pole `error` a pri jeho absencii ukazujú vlastný záložný text (vyhľadávanie, obľúbené,
 * lajk profilu), používajú `getServerErrorText`: ten ďalšie zdroje (`detail`, `message`, chyby polí) zámerne nečíta.
 */
import { translateApiErrorCode } from './apiErrorTranslation';

type ApiErrorLike = {
  response?: {
    data?: Record<string, unknown> & {
      error?: unknown;
      error_code?: unknown;
      error_params?: unknown;
      detail?: unknown;
      message?: unknown;
    };
  };
  message?: unknown;
  code?: unknown;
  isAxiosError?: unknown;
};

/** Kódy axiosu, pri ktorých server neodpovedal (rovnaký zoznam ako `isNetworkFailure` v profile cudzieho používateľa). */
const NETWORK_FAILURE_CODES = ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'];

/**
 * Server neodpovedal: chyba knižnice axios bez `response` (príznak `isAxiosError` alebo kód výpadku siete, DNS či
 * časového limitu). Obyčajné `Error` s vlastnou správou, bez kódu a bez príznaku axiosu, to nie je.
 */
function isAxiosErrorWithoutResponse(error: unknown): boolean {
  const candidate = error as ApiErrorLike | null | undefined;
  if (!candidate || candidate.response) return false;
  return candidate.isAxiosError === true || NETWORK_FAILURE_CODES.includes(String(candidate.code));
}

function firstNonEmptyString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') {
      return value;
    }
  }
  return undefined;
}

/**
 * Text chyby API pre používateľa. Chyba axiosu bez odpovede servera (offline, výpadok, časový limit) vráti `fallback`,
 * nie anglickú hlášku knižnice; rovnako chyba s odpoveďou servera bez použiteľného textu; inak platí poradie z
 * hlavičky súboru.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosErrorWithoutResponse(error)) return fallback;
  const candidate = error as ApiErrorLike | null | undefined;
  const data = candidate?.response?.data;
  const serverText = firstNonEmptyString(data?.error);
  if (serverText !== undefined) return translateApiErrorCode(data?.error_code, data?.error_params) ?? serverText;
  const otherText = firstNonEmptyString(data?.detail, data?.message) ?? firstFieldMessage(data, REQUEST_FIELDS);
  if (otherText !== undefined) return otherText;
  // Server odpovedal, ale bez použiteľného textu: `error.message` je technická anglická veta knižnice (nález 412).
  if (candidate?.response) return fallback;
  return firstNonEmptyString(candidate?.message) ?? fallback;
}

/**
 * Text chyby z poľa `error` odpovede servera: preklad podľa `error_code` v jazyku rozhrania (zástupné znaky z
 * `error_params`), inak text zo servera; bez použiteľného `error` vráti `undefined` a volajúci ukáže vlastný záložný
 * text (nález 385, časť 5E).
 *
 * Na rozdiel od `getApiErrorMessage` nečíta `detail`, `message` ani chyby polí a nikdy nepoužije správu výnimky, takže
 * výpadok siete, odpoveď brány alebo ochrana CSRF neukážu technickú anglickú vetu, ale doterajší záložný text miesta.
 */
export function getServerErrorText(error: unknown): string | undefined {
  const data = (error as ApiErrorLike | null | undefined)?.response?.data;
  const serverText = firstNonEmptyString(data?.error);
  if (serverText === undefined) return undefined;
  return translateApiErrorCode(data?.error_code, data?.error_params) ?? serverText;
}

const REQUEST_FIELDS = [
  'offer_id', 'proposed_offer_id', 'proposal_description', 'proposal_price_from',
  'proposal_price_currency', 'proposal_price_negotiable', 'proposal_experience_value', 'proposal_experience_unit',
] as const;

function firstListItem(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : undefined;
}

/** Polia formulárov recenzie, z ktorých `getFieldErrorMessage` číta prvú chybu (v tomto poradí). */
const FIELD_ERROR_NAMES = ['rating', 'pros', 'cons', 'text'] as const;

/** Kód prvej chyby poľa z `error_codes` (`{ pole: [kód, …] }`); bez neho `undefined`. */
function firstFieldErrorCode(errorCodes: unknown, field: string): unknown {
  if (errorCodes === null || typeof errorCodes !== 'object') return undefined;
  return firstListItem((errorCodes as Record<string, unknown>)[field]);
}

function firstFieldMessage(data: Record<string, unknown> | undefined, fields: readonly string[]): string | undefined {
  for (const field of fields) {
    const fieldText = firstNonEmptyString(firstListItem(data?.[field]));
    if (fieldText !== undefined) {
      return translateApiErrorCode(firstFieldErrorCode(data?.error_codes, field)) ?? fieldText;
    }
  }
  return undefined;
}

/**
 * Chybová hláška pre formuláre s per-field DRF chybami (list per pole).
 * Poradie: `data.error` → prvý prvok `rating`/`pros`/`cons`/`text` → fallback.
 * Volajúci môže do `fallback` vložiť napr. `error.message` a tým rozšíriť reťazec.
 *
 * K textu sa pridá preklad podľa kódu: `error_code` pri `error`, `error_codes[pole]` pri chybe poľa (nález 385).
 */
export function getFieldErrorMessage(error: unknown, fallback: string): string {
  const data = (error as ApiErrorLike)?.response?.data;
  const serverText = firstNonEmptyString(data?.error);
  if (serverText !== undefined) return translateApiErrorCode(data?.error_code, data?.error_params) ?? serverText;
  return firstFieldMessage(data, FIELD_ERROR_NAMES) ?? fallback;
}
