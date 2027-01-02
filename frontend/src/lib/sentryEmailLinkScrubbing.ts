/**
 * Maskovanie tokenov z e-mailových odkazov v udalostiach Sentry (nález 508). Token je v parametri (`?token=`),
 * vo fragmente (`#token=`) alebo v ceste (`/reset-password/<uid>/<token>`) a do udalosti sa dostane cez adresu,
 * breadcrumbs, spany, správu alebo značku.
 *
 * Rovnaké vzory používa `backend/swaply/sentry_scrubbing.py` (bez výnimky pre názvy súborov Next).
 */

// `&amp;` je `&` v HTML tele e-mailu; bez neho by token z fragmentovej adresy v takom reťazci ostal.
const TOKEN_PARAM = /((?:^|[?&#]|&amp;)token=)[^&#\s"']+/g;
// Šablóny ciest (`{token}`, `[token]`, `<str:token>`, aj zakódované `%5Btoken%5D`) ostávajú čitateľné.
const RESET_PATH = /(\/(?:reset-password|password-reset(?:-verify)?)\/[^/\s?#]+\/)(?!%5[Bb])[^/\s?#"'{[<]+/g;
// Strom smerovača Next.js (hlavička aj atribút trace) nesie hodnoty parametrov cesty, teda aj token, v zakódovanom
// JSON, kde ho vzory vyššie nenájdu. Na ladenie netreba, preto sa zahodí celý.
const ROUTER_STATE_KEY = /next[-_]router[-_]state[-_]tree$/i;

/** Nahradí tokeny z odkazov v jednom reťazci textom `:token`. */
export function scrubEmailLinkSecrets(value: string): string {
  return value.replace(TOKEN_PARAM, '$1:token').replace(RESET_PATH, '$1:token');
}

/**
 * Prepíše reťazce udalosti na mieste, len v obyčajných objektoch a poliach. Objekty tried (napr. rozsahy SDK
 * v `sdkProcessingMetadata`, ktoré sa neodosielajú) ostávajú nedotknuté; cyklus sa prejde iba raz.
 */
export function scrubSentryStrings(value: unknown, seen: WeakSet<object> = new WeakSet()): unknown {
  if (typeof value === 'string') {
    return scrubEmailLinkSecrets(value);
  }
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return value;
  }
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) {
    return value;
  }
  seen.add(value);
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (ROUTER_STATE_KEY.test(key)) {
      delete record[key];
      continue;
    }
    const scrubbed = scrubSentryStrings(record[key], seen);
    if (scrubbed !== record[key]) {
      record[key] = scrubbed;
    }
  }
  return value;
}
