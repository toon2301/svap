/**
 * Dĺžka praxe v rokoch so správnym tvarom slova „rok“ podľa pravidiel množného čísla jazyka (nález 382).
 *
 * Kľúče `skills.experience.oneYear` a `skills.experience.years` mali v súboroch prekladov bodku v názve, takže ich `t()` nenašiel a na obrazovke
 * recenzií sa vždy ukázal slovenský záložný text. Nové kľúče `skills.experienceYears.<tvar>` majú tvary, ktoré pozná `Intl.PluralRules` jazyka
 * (sk a cs: one, few, other; pl: one, few, many, other; en a de: one, other; hu: jeden tvar), a v texte zástupný znak `{{count}}`.
 */

type Translate = (key: string, fallback: string) => string;

type PluralCategory = Intl.LDMLPluralRule;

/** Slovenský záložný text, ak preklad kľúča chýba (rovnaký, aký mal kód pred opravou: „1 rok“, „2 roky“, „5 rokov“). */
const SLOVAK_FALLBACK: Record<PluralCategory, string> = {
  zero: '{{count}} rokov',
  one: '{{count}} rok',
  two: '{{count}} roky',
  few: '{{count}} roky',
  many: '{{count}} rokov',
  other: '{{count}} rokov',
};

/** Tvar slova podľa počtu v danom jazyku; pri nepodporovanom jazyku alebo čísle, ktoré `Intl` odmietne, tvar `other`. */
function pluralCategory(locale: string | undefined, years: number): PluralCategory {
  try {
    return new Intl.PluralRules(locale || 'sk').select(years) as PluralCategory;
  } catch {
    return 'other';
  }
}

/**
 * Text praxe pre počet rokov v jazyku rozhrania, napr. „1 rok“, „2 roky“, „5 rokov“ (sk), „22 lata“ (pl), „2 years“ (en). Ak jazyk nemá tvar pre danú
 * kategóriu (napr. slovenčina „many“ pri desatinnom čísle), použije sa jeho tvar `other`; ak chýba aj ten, slovenský záložný text.
 *
 * Preklady sa hľadajú podľa kategórie jazyka rozhrania (poľské 22 patrí do „few“), no slovenský záložný text sa vyberá podľa slovenských
 * pravidiel (22 je po slovensky „rokov“, nie „roky“), lebo je to slovenský text a jeho tvar musí byť správny po slovensky.
 */
export function experienceYearsLabel(t: Translate, locale: string | undefined, years: number): string {
  const category = pluralCategory(locale, years);
  for (const candidate of [category, 'other'] as const) {
    const template = t(`skills.experienceYears.${candidate}`, '');
    if (template) return template.replace('{{count}}', String(years));
  }
  return SLOVAK_FALLBACK[pluralCategory('sk', years)].replace('{{count}}', String(years));
}
