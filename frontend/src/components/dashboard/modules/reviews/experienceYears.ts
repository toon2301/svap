import { pluralLabel, type PluralFallbacks } from '@/lib/pluralLabel';

/**
 * Dĺžka praxe v rokoch so správnym tvarom slova „rok“ podľa pravidiel množného čísla jazyka (nález 382).
 *
 * Kľúče `skills.experience.oneYear` a `skills.experience.years` mali v súboroch prekladov bodku v názve, takže ich `t()` nenašiel a na obrazovke
 * recenzií sa vždy ukázal slovenský záložný text. Nové kľúče `skills.experienceYears.<tvar>` majú tvary, ktoré pozná `Intl.PluralRules` jazyka
 * (sk a cs: one, few, other; pl: one, few, many, other; en a de: one, other; hu: jeden tvar), a v texte zástupný znak `{{count}}`. Výber tvaru
 * a dosadenie počtu robí spoločný pomocník `pluralLabel` (nález 176).
 */

type Translate = (key: string, fallback: string) => string;

/** Slovenský záložný text, ak preklad kľúča chýba (rovnaký, aký mal kód pred opravou: „1 rok“, „2 roky“, „5 rokov“). */
const SLOVAK_FALLBACK: PluralFallbacks = {
  zero: '{{count}} rokov',
  one: '{{count}} rok',
  two: '{{count}} roky',
  few: '{{count}} roky',
  many: '{{count}} rokov',
  other: '{{count}} rokov',
};

/**
 * Text praxe pre počet rokov v jazyku rozhrania, napr. „1 rok“, „2 roky“, „5 rokov“ (sk), „22 lata“ (pl), „2 years“ (en). Slovenský záložný text, keď chýba
 * preklad, sa vyberá podľa slovenských pravidiel, nie podľa jazyka rozhrania (poľské 22 patrí v poľštine do „few“, no po slovensky je to „22 rokov“); robí to
 * `pluralLabel` (pripomienka CodeRabbitu k PR #349).
 */
export function experienceYearsLabel(t: Translate, locale: string | undefined, years: number): string {
  return pluralLabel(t, locale, 'skills.experienceYears', years, SLOVAK_FALLBACK);
}
