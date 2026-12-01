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
 */

export type ApiErrorTranslator = (code: string) => string | undefined;

/** Kód chyby tvoria malé písmená, číslice a podčiarkovníky; cokoľvek iné (bodka, medzera) sa nehľadá v katalógu. */
const ERROR_CODE_PATTERN = /^[a-z][a-z0-9_]*$/;

let activeTranslator: ApiErrorTranslator | null = null;

/** Zaregistruje prekladač kódov (alebo ho zruší pomocou `null`); volá ho `LanguageProvider` pri zmene jazyka. */
export function setApiErrorTranslator(translator: ApiErrorTranslator | null): void {
  activeTranslator = translator;
}

/**
 * Preklad kódu chyby do jazyka rozhrania. Vráti `undefined`, keď nie je prekladač, kód nie je text v očakávanom tvare,
 * katalóg ho nepozná alebo prekladač zlyhá; volajúci vtedy použije text zo servera.
 */
export function translateApiErrorCode(code: unknown): string | undefined {
  if (!activeTranslator || typeof code !== 'string' || !ERROR_CODE_PATTERN.test(code)) return undefined;
  try {
    const translated = activeTranslator(code);
    return typeof translated === 'string' && translated.trim() !== '' ? translated : undefined;
  } catch {
    return undefined;
  }
}
