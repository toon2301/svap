/**
 * Kontrola kvality prekladov (nález 176, krok 2; rozhodnutie majiteľa R2: všetkých šesť jazykov má byť pri štarte preložených).
 *
 * `check:missing-translations` overuje len PRÍTOMNOSŤ kľúčov. Táto kontrola dopĺňa to, čo nechytí: slovenskú kópiu v inom jazyku,
 * slovenské písmená, rozdielne zástupné znaky a kľúče, ktoré `t()` nenájde. Funkcie sú čisté (bez čítania súborov), aby sa dali
 * pokryť testami; čítanie súborov a výpis robí `scripts/check-translation-quality.ts`.
 */

export type Dictionary = Record<string, unknown>;

export const SOURCE_LOCALE = 'sk';
export const TARGET_LOCALES = ['cs', 'pl', 'en', 'de', 'hu'] as const;
export type TargetLocale = (typeof TARGET_LOCALES)[number];

/** Hodnoty zhodné so slovenčinou, ktoré sú v danom jazyku v poriadku (technické názvy, značky, prevzaté slová); kľúč je cesta po bodkách. */
export type Allowlist = Partial<Record<TargetLocale, string[]>>;

export type FailureRule = 'identical' | 'slovak-letters' | 'placeholders' | 'unreachable';

export type Failure = {
  rule: FailureRule;
  locale: TargetLocale | typeof SOURCE_LOCALE;
  key: string;
};

/**
 * Písmená, ktoré daný jazyk nepoužíva a ktoré sa v texte objavia, keď ostal slovenský (alebo český) text. Sú úmyselne užšie než celá
 * slovenská abeceda: čeština si so slovenčinou delí veľa písmen (á, č, š, ž …), preto sa tam hľadajú len ľ, ĺ, ŕ, ô a ä. Poľština,
 * nemčina a angličtina nemajú „é“ v abecede, no používajú ho prevzaté slová (sauté, Kommuniqué, café), preto ho nehlásia.
 */
export const FOREIGN_LETTERS: Record<TargetLocale, string> = {
  cs: 'ľĺŕôä',
  pl: 'áíúýäôĺľŕčšžďťňěřů',
  en: 'áäčďíĺľňóôŕšťúýžěřů',
  de: 'áíóúýčšžďťňľĺŕôěřů',
  hu: 'čšžďťňľĺŕôäěřůý',
};

/** Slovenské pojmy, ktoré sa v prekladoch ponechali zámerne (majiteľ, K63: „IČO“ v poľštine, nemčine a maďarčine). */
export const ALLOWED_SLOVAK_TOKENS: readonly string[] = ['IČO'];

function isPlainObject(value: unknown): value is Dictionary {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Všetky textové hodnoty slovníka: kľúč je cesta spojená bodkou (`skills.title`), hodnota je text. Iné hodnoty než text sa preskočia. */
export function flattenStrings(dictionary: Dictionary, prefix = ''): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(dictionary)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result.set(path, value);
    } else if (isPlainObject(value)) {
      flattenStrings(value, path).forEach((text, nestedPath) => result.set(nestedPath, text));
    }
  }
  return result;
}

/** Hodnota podľa cesty rozloženej po bodkách, presne ako `getByPath` v `LanguageContext.tsx`, ktorým `t()` hľadá preklad. */
export function resolveByPath(dictionary: Dictionary, path: string): unknown {
  let current: unknown = dictionary;
  for (const segment of path.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/**
 * Kľúče, ktorých text `t()` nikdy nenájde, lebo cesta po bodkách vedie inam: bodka v názve kľúča (`"experience.oneYear"` vedľa
 * reťazca `experience`, nález 382) alebo reťazec uprostred cesty. `check:missing-translations` ich nevidí, lebo cestu spája bodkou.
 *
 * `t()` rozloží kľúč po bodkách a v slovníku hľadá po jednom segmente, takže názov kľúča s bodkou nenájde nikdy, aj keď vedľa neho
 * existuje vnorený kľúč s rovnakou cestou (`"experience.oneYear"` a `experience` → `oneYear`). Preto sa prechádza pôvodná štruktúra
 * slovníka a hodnota sa nahlási, ak je ktorýkoľvek segment jej cesty názvom s bodkou. Rozloženie na cesty spojené bodkou
 * (`flattenStrings`) by dva kľúče s rovnakou cestou zlúčilo a plochý by ostal neohlásený.
 */
export function findUnreachableKeys(dictionary: Dictionary): string[] {
  const unreachable: string[] = [];
  const visit = (node: Dictionary, prefix: string, reachable: boolean): void => {
    for (const [key, value] of Object.entries(node)) {
      const path = prefix ? `${prefix}.${key}` : key;
      const stillReachable = reachable && !key.includes('.');
      if (typeof value === 'string') {
        if (!stillReachable) unreachable.push(path);
      } else if (isPlainObject(value)) {
        visit(value, path, stillReachable);
      }
    }
  };
  visit(dictionary, '', true);
  return unreachable.sort();
}

/** Zástupné znaky v texte (`{{count}}`, `{name}`, `${x}`), zoradené, aby sa dali porovnať bez ohľadu na poradie vo vete. */
export function extractPlaceholders(text: string): string[] {
  return (text.match(/\$\{[^}]+\}|\{\{\s*[\w.]+\s*\}\}|\{[\w.]+\}/g) ?? []).map((token) => token.replace(/\s+/g, '')).sort();
}

/** Text bez zástupných znakov nemá čo prekladať, ak v ňom zostanú len čísla a symboly (napr. „€“, „{{count}}“). */
function hasTranslatableLetters(text: string): boolean {
  return /\p{L}/u.test(text.replace(/\$\{[^}]+\}|\{\{[^}]*\}\}|\{[^}]*\}/g, ''));
}

/** Kľúče, ktorých hodnota je rovnaká ako v slovenčine (a nie je medzi povolenými): nepreložený text alebo zabudnutá výnimka. */
export function findIdenticalToSlovak(
  source: Map<string, string>,
  target: Map<string, string>,
  allowed: ReadonlySet<string>,
): string[] {
  const identical: string[] = [];
  target.forEach((text, key) => {
    if (source.get(key) === text && hasTranslatableLetters(text) && !allowed.has(key)) identical.push(key);
  });
  return identical.sort();
}

/** Kľúče, v ktorých ostalo písmeno, ktoré daný jazyk nepoužíva (pozri `FOREIGN_LETTERS`); povolené pojmy (`IČO`) sa pred kontrolou vypustia. */
export function findSlovakLetters(
  target: Map<string, string>,
  locale: TargetLocale,
  allowedTokens: readonly string[] = ALLOWED_SLOVAK_TOKENS,
): string[] {
  const foreign = FOREIGN_LETTERS[locale];
  const found: string[] = [];
  target.forEach((text, key) => {
    const cleaned = allowedTokens.reduce((rest, token) => rest.split(token).join(' '), text).toLowerCase();
    if ([...cleaned].some((letter) => foreign.includes(letter))) found.push(key);
  });
  return found.sort();
}

/** Kľúče, kde sa zástupné znaky v preklade líšia od slovenského zdroja (chýbajúci, nový alebo premenovaný zástupný znak). */
export function findPlaceholderMismatches(source: Map<string, string>, target: Map<string, string>): string[] {
  const mismatched: string[] = [];
  target.forEach((text, key) => {
    const original = source.get(key);
    if (original === undefined) return;
    if (extractPlaceholders(original).join('|') !== extractPlaceholders(text).join('|')) mismatched.push(key);
  });
  return mismatched.sort();
}

/** Skontroluje zoznam výnimok zo súboru: objekt, v ktorom je pri jazyku pole textových kľúčov. Zlý tvar je chyba súboru, nie hodnota. */
export function parseAllowlist(raw: unknown): Allowlist {
  if (!isPlainObject(raw)) throw new Error('Zoznam výnimok musí byť objekt {jazyk: [kľúče]}.');
  const allowlist: Allowlist = {};
  for (const [locale, keys] of Object.entries(raw)) {
    if (!(TARGET_LOCALES as readonly string[]).includes(locale)) {
      throw new Error(`Zoznam výnimok: neznámy jazyk ${locale}.`);
    }
    if (!Array.isArray(keys) || keys.some((key) => typeof key !== 'string')) {
      throw new Error(`Zoznam výnimok: pri jazyku ${locale} musí byť pole textových kľúčov.`);
    }
    allowlist[locale as TargetLocale] = keys as string[];
  }
  return allowlist;
}

/** Výnimky, ktoré už nie sú potrebné (kľúč neexistuje alebo sa prestal zhodovať so slovenčinou): len upozornenie, nie chyba. */
export function findStaleAllowlistEntries(
  source: Map<string, string>,
  targets: Record<TargetLocale, Map<string, string>>,
  allowlist: Allowlist,
): Array<{ locale: TargetLocale; key: string }> {
  const stale: Array<{ locale: TargetLocale; key: string }> = [];
  for (const locale of TARGET_LOCALES) {
    for (const key of allowlist[locale] ?? []) {
      const text = targets[locale].get(key);
      if (text === undefined || text !== source.get(key)) stale.push({ locale, key });
    }
  }
  return stale;
}

/** Všetky kontroly naraz: slovenčina (kľúče dosiahnuteľné cez `t()`) a každý cieľový jazyk (zhoda, písmená, zástupné znaky, dosiahnuteľnosť). */
export function checkTranslationQuality(
  messages: Record<typeof SOURCE_LOCALE | TargetLocale, Dictionary>,
  allowlist: Allowlist,
): Failure[] {
  const failures: Failure[] = [];
  const source = flattenStrings(messages[SOURCE_LOCALE]);

  for (const key of findUnreachableKeys(messages[SOURCE_LOCALE])) {
    failures.push({ rule: 'unreachable', locale: SOURCE_LOCALE, key });
  }

  for (const locale of TARGET_LOCALES) {
    const target = flattenStrings(messages[locale]);
    const allowed = new Set(allowlist[locale] ?? []);
    for (const key of findUnreachableKeys(messages[locale])) failures.push({ rule: 'unreachable', locale, key });
    for (const key of findIdenticalToSlovak(source, target, allowed)) failures.push({ rule: 'identical', locale, key });
    for (const key of findSlovakLetters(target, locale)) failures.push({ rule: 'slovak-letters', locale, key });
    for (const key of findPlaceholderMismatches(source, target)) failures.push({ rule: 'placeholders', locale, key });
  }
  return failures;
}
