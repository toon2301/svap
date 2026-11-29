import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { experienceYearsLabel } from '../experienceYears';

/**
 * Dĺžka praxe v rokoch (nález 382): správny tvar slova „rok“ podľa pravidiel množného čísla jazyka. Pred opravou mali kľúče
 * `skills.experience.oneYear` a `skills.experience.years` bodku v názve, takže ich `t()` nenašiel a všade sa ukázal slovenský
 * záložný text („1 rok“, „2 roky“, „5 rokov“). Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */

type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const SLOVNIKY = { sk, cs, pl, en, de, hu } as unknown as Record<Locale, Record<string, unknown>>;

/** Preklad podľa bodkovej cesty v súbore jazyka ako `t()` v `LanguageContext`; kľúč, ktorý neexistuje, vráti záložný text. */
function prekladac(locale: Locale) {
  return (key: string, fallback: string): string => {
    const hodnota = key
      .split('.')
      .reduce<unknown>(
        (uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined),
        SLOVNIKY[locale],
      );
    return typeof hodnota === 'string' ? hodnota : fallback;
  };
}

const OCAKAVANE: Record<Locale, Record<number, string>> = {
  sk: { 1: '1 rok', 2: '2 roky', 3: '3 roky', 4: '4 roky', 5: '5 rokov', 11: '11 rokov', 12: '12 rokov', 21: '21 rokov', 22: '22 rokov', 100: '100 rokov' },
  cs: { 1: '1 rok', 2: '2 roky', 3: '3 roky', 4: '4 roky', 5: '5 let', 11: '11 let', 12: '12 let', 21: '21 let', 22: '22 let', 100: '100 let' },
  pl: { 1: '1 rok', 2: '2 lata', 3: '3 lata', 4: '4 lata', 5: '5 lat', 11: '11 lat', 12: '12 lat', 21: '21 lat', 22: '22 lata', 24: '24 lata', 25: '25 lat', 100: '100 lat' },
  en: { 1: '1 year', 2: '2 years', 5: '5 years', 11: '11 years', 22: '22 years' },
  de: { 1: '1 Jahr', 2: '2 Jahre', 5: '5 Jahre', 11: '11 Jahre', 22: '22 Jahre' },
  hu: { 1: '1 év', 2: '2 év', 5: '5 év', 11: '11 év', 22: '22 év' },
};

const PRIPADY = (Object.keys(OCAKAVANE) as Locale[]).flatMap((locale) =>
  Object.entries(OCAKAVANE[locale]).map(([roky, text]) => [locale, Number(roky), text] as const),
);

describe('experienceYearsLabel: tvar slova „rok“ podľa jazyka (nález 382)', () => {
  it.each(PRIPADY)('%s: počet %i sa zobrazí ako „%s“', (locale, roky, text) => {
    expect(experienceYearsLabel(prekladac(locale), locale, roky)).toBe(text);
  });

  it('poľština rozlišuje tvary „lata“ (22 až 24) a „lat“ (12 až 14, 25), čo pravidlo 1 / 2 až 4 / 5 a viac nevie', () => {
    const t = prekladac('pl');

    expect(experienceYearsLabel(t, 'pl', 22)).toBe('22 lata');
    expect(experienceYearsLabel(t, 'pl', 32)).toBe('32 lata');
    expect(experienceYearsLabel(t, 'pl', 12)).toBe('12 lat');
    expect(experienceYearsLabel(t, 'pl', 14)).toBe('14 lat');
    expect(experienceYearsLabel(t, 'pl', 25)).toBe('25 lat');
  });

  it('zástupný znak {{count}} nahradí počtom a v texte nezostane', () => {
    for (const locale of Object.keys(SLOVNIKY) as Locale[]) {
      expect(experienceYearsLabel(prekladac(locale), locale, 7)).not.toContain('{{count}}');
      expect(experienceYearsLabel(prekladac(locale), locale, 7)).toContain('7');
    }
  });

  it('každý jazyk má všetky štyri tvary (one, few, many, other) so zástupným znakom {{count}}', () => {
    for (const locale of Object.keys(SLOVNIKY) as Locale[]) {
      const tvary = (SLOVNIKY[locale].skills as { experienceYears: Record<string, string> }).experienceYears;

      expect(Object.keys(tvary).sort()).toEqual(['few', 'many', 'one', 'other']);
      for (const text of Object.values(tvary)) expect(text).toContain('{{count}}');
    }
  });

  it('staré kľúče s bodkou v názve už v žiadnom jazyku nie sú', () => {
    for (const locale of Object.keys(SLOVNIKY) as Locale[]) {
      expect(SLOVNIKY[locale].skills).not.toHaveProperty(['experience.oneYear']);
      expect(SLOVNIKY[locale].skills).not.toHaveProperty(['experience.years']);
    }
  });

  it('bez prekladov použije slovenský záložný text v tvaroch 1 rok, 2 až 4 roky a 5 rokov', () => {
    const bezPrekladov = (_kluc: string, zaloha: string) => zaloha;

    expect(experienceYearsLabel(bezPrekladov, 'sk', 1)).toBe('1 rok');
    expect(experienceYearsLabel(bezPrekladov, 'sk', 3)).toBe('3 roky');
    expect(experienceYearsLabel(bezPrekladov, 'sk', 5)).toBe('5 rokov');
    expect(experienceYearsLabel(bezPrekladov, 'sk', 22)).toBe('22 rokov');
  });

  it('ak jazyk nemá tvar pre kategóriu, použije svoj tvar „other“ skôr než slovenský záložný text', () => {
    const iba = (kluc: string, zaloha: string) => (kluc === 'skills.experienceYears.other' ? '{{count}} years' : zaloha);

    expect(experienceYearsLabel(iba, 'en', 1)).toBe('1 years');
    expect(experienceYearsLabel(iba, 'sk', 3)).toBe('3 years');
  });

  it('neplatný alebo chýbajúci kód jazyka sa berie ako „other“ (neplatný) a slovenčina (chýbajúci)', () => {
    const t = prekladac('sk');

    expect(experienceYearsLabel(t, 'sk_SK_neplatne', 3)).toBe('3 rokov');
    expect(experienceYearsLabel(t, undefined, 3)).toBe('3 roky');
  });

  it('desatinné číslo použije tvar pre zlomky jazyka (pri slovenčine „many“ a pri angličtine „other“)', () => {
    expect(experienceYearsLabel(prekladac('sk'), 'sk', 1.5)).toBe('1.5 rokov');
    expect(experienceYearsLabel(prekladac('en'), 'en', 1.5)).toBe('1.5 years');
  });
});
