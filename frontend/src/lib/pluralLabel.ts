/**
 * Text s počtom v správnom tvare množného čísla jazyka rozhrania (nález 176; základ pre dĺžku praxe z nálezu 382).
 *
 * Preklady sú v súboroch `messages/*.json` pod `<predpona>.{one,few,many,other}` a v texte majú zástupný znak `{{count}}`. Tvar vyberá
 * `Intl.PluralRules` jazyka: sk a cs majú one (1), few (2 až 4) a other, pri zlomkoch many; pl má one, few (2 až 4 okrem 12 až 14), many a other;
 * en a de majú one a other; hu jeden tvar. Preto sa každý tvar uvádza vo všetkých šiestich jazykoch (kontrola prekladov žiada rovnaké kľúče).
 */

type Translate = (key: string, fallback: string) => string;

export type PluralCategory = Intl.LDMLPluralRule;

/** Slovenský záložný text pre prípad, že preklad kľúča chýba: tvar `other` je povinný, ostatné tvary sú voliteľné. */
export type PluralFallbacks = Partial<Record<PluralCategory, string>> & { other: string };

/** Tvar slova podľa počtu v danom jazyku; pri nepodporovanom jazyku alebo čísle, ktoré `Intl` odmietne, tvar `other`. */
export function pluralCategory(locale: string | undefined, count: number): PluralCategory {
  try {
    return new Intl.PluralRules(locale || 'sk').select(count) as PluralCategory;
  } catch {
    return 'other';
  }
}

function withCount(template: string, count: number): string {
  return template.replace(/\{\{count\}\}/g, String(count));
}

/**
 * Text pre počet v jazyku rozhrania, napr. „1 rok“, „2 roky“, „5 rokov“ (sk), „22 lata“ (pl), „2 years“ (en). Ak jazyk nemá tvar pre danú kategóriu
 * (napr. slovenčina „many“ pri desatinnom čísle), použije sa jeho tvar `other`; ak chýba aj ten, slovenský záložný text pre kategóriu (alebo `other`).
 *
 * Preklady sa hľadajú podľa kategórie jazyka rozhrania (poľské 22 patrí do „few“), no slovenský záložný text sa vyberá podľa slovenských pravidiel
 * (22 je po slovensky „rokov“, nie „roky“), lebo je to slovenský text a jeho tvar musí byť správny po slovensky (pripomienka CodeRabbitu k PR #349).
 */
export function pluralLabel(
  t: Translate,
  locale: string | undefined,
  keyPrefix: string,
  count: number,
  fallbacks: PluralFallbacks,
): string {
  const category = pluralCategory(locale, count);
  for (const candidate of [category, 'other'] as const) {
    const template = t(`${keyPrefix}.${candidate}`, '');
    if (template) return withCount(template, count);
  }
  return withCount(fallbacks[pluralCategory('sk', count)] ?? fallbacks.other, count);
}
