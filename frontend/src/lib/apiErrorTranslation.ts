/**
 * Preklad chýb servera podľa kódu (nález 385, rozhodnutia R85 a R96).
 *
 * Backend posiela text chyby po slovensky (`error`) a popri ňom stabilný kód (`error_code`, pri chybách polí
 * `error_codes`). Ak je pre kód v jazyku rozhrania preklad (`apiErrors.<kód>` v katalógoch `messages/*.json`),
 * zobrazí sa on; inak ostáva text zo servera. Slovenčina text zo servera nemení.
 *
 * Funkcie na čítanie chýb (`getApiErrorMessage`, `getFieldErrorMessage`) nie sú v Reacte, preto prekladač
 * zaregistruje `LanguageProvider` (`setApiErrorTranslator`) a mení ho podľa jazyka rozhrania. Bez prekladača
 * (slovenčina, testy bez `LanguageProvider`) sa nič nepreloží.
 *
 * Text s číslom alebo zoznamom (napr. najväčšia veľkosť fotky) má v katalógu na mieste hodnoty zástupný znak
 * `{max_mb}`; server pošle hodnoty v `error_params` (`{"max_mb": 5}`) a tu sa dosadia. Ak server niektorú hodnotu
 * neposlal (chyba poľa formulára ich nenesie), preklad sa nepoužije a ostane text zo servera, aby sa používateľovi
 * nikdy neukázal text so zástupným znakom.
 *
 * Prekladač provider zaregistruje až v efekte, takže pri samotnej zmene jazyka je pri vykresľovaní ešte starý. Text, ktorý
 * sa má po zmene jazyka prepísať hneď (chyba načítania profilu), preto preloží `translateApiErrorCodeWith` pomocou `t`
 * aktuálneho jazyka; ostatné miesta čítajú chybu pri udalosti, keď je prekladač už aktuálny, a používajú `translateApiErrorCode`.
 */

export type ApiErrorTranslator = (code: string) => string | undefined;

/** Kód chyby tvoria malé písmená, číslice a podčiarkovníky; cokoľvek iné (bodka, medzera) sa nehľadá v katalógu. */
const ERROR_CODE_PATTERN = /^[a-z][a-z0-9_]*$/;

/** Zástupný znak v preklade: `{max_mb}`. */
const PLACEHOLDER_PATTERN = /\{(\w+)\}/g;

let activeTranslator: ApiErrorTranslator | null = null;

/** Zaregistruje prekladač kódov (alebo ho zruší pomocou `null`); volá ho `LanguageProvider` pri zmene jazyka. */
export function setApiErrorTranslator(translator: ApiErrorTranslator | null): void {
  activeTranslator = translator;
}

/** Hodnota parametra, ktorá sa smie dosadiť do textu: reťazec alebo konečné číslo. */
function placeholderValue(params: unknown, name: string): string | undefined {
  if (params === null || typeof params !== 'object' || Array.isArray(params)) return undefined;
  if (!Object.prototype.hasOwnProperty.call(params, name)) return undefined;
  const value = (params as Record<string, unknown>)[name];
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : undefined;
}

/** Dosadí `params` do zástupných znakov prekladu; ak chýba čo i len jedna hodnota, vráti `undefined`. */
function fillPlaceholders(template: string, params: unknown): string | undefined {
  let missing = false;
  const filled = template.replace(PLACEHOLDER_PATTERN, (_match, name: string) => {
    const value = placeholderValue(params, name);
    if (value === undefined) missing = true;
    return value ?? '';
  });
  return missing ? undefined : filled;
}

/**
 * Preklad kódu chyby do jazyka rozhrania, so zástupnými znakmi doplnenými z `params` (`error_params` zo servera).
 * Vráti `undefined`, keď nie je prekladač, kód nie je text v očakávanom tvare, katalóg ho nepozná, prekladač zlyhá alebo
 * chýba hodnota zástupného znaku; volajúci vtedy použije text zo servera.
 */
export function translateApiErrorCode(code: unknown, params?: unknown): string | undefined {
  return translateApiErrorCodeWith(activeTranslator, code, params);
}

/**
 * To isté ako `translateApiErrorCode`, ale s prekladačom zadaným volajúcim (napr. cez `t` aktuálneho jazyka) namiesto
 * zaregistrovaného; bez prekladača (`null`) vráti `undefined`.
 */
export function translateApiErrorCodeWith(
  translator: ApiErrorTranslator | null,
  code: unknown,
  params?: unknown,
): string | undefined {
  if (!translator || typeof code !== 'string' || !ERROR_CODE_PATTERN.test(code)) return undefined;
  try {
    const translated = translator(code);
    if (typeof translated !== 'string' || translated.trim() === '') return undefined;
    return fillPlaceholders(translated, params);
  } catch {
    return undefined;
  }
}
