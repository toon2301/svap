import { pluralCategory, pluralLabel, type PluralFallbacks } from '../pluralLabel';

/**
 * Text s počtom v správnom tvare množného čísla jazyka (nález 176): výber tvaru podľa `Intl.PluralRules`, dosadenie počtu za `{{count}}` a záložné
 * texty, keď preklad kľúča chýba. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */

const PREKLADY: Record<string, Record<string, string>> = {
  sk: { one: '{{count}} položka', few: '{{count}} položky', many: '{{count}} položky', other: '{{count}} položiek' },
  pl: { one: '{{count}} pozycja', few: '{{count}} pozycje', many: '{{count}} pozycji', other: '{{count}} pozycji' },
  en: { one: '{{count}} item', few: '{{count}} items', many: '{{count}} items', other: '{{count}} items' },
};

/** Preklad podľa jazyka: kľúč `predpona.tvar` nájde v `PREKLADY`, inak vráti záložný text, ako skutočné `t`. */
const prekladac =
  (jazyk: string) =>
  (key: string, fallback: string): string =>
    PREKLADY[jazyk]?.[key.replace(/^polozky\./, '')] ?? fallback;

const ZALOHA: PluralFallbacks = { one: '{{count}} vec', few: '{{count}} veci', other: '{{count}} vecí' };

describe('pluralCategory: tvar slova podľa počtu v jazyku', () => {
  it.each([
    ['sk', 1, 'one'],
    ['sk', 2, 'few'],
    ['sk', 4, 'few'],
    ['sk', 5, 'other'],
    ['sk', 1.5, 'many'],
    ['pl', 2, 'few'],
    ['pl', 5, 'many'],
    ['pl', 12, 'many'],
    ['pl', 22, 'few'],
    ['en', 1, 'one'],
    ['en', 2, 'other'],
    ['de', 1, 'one'],
    ['de', 3, 'other'],
    ['hu', 1, 'one'],
    ['hu', 5, 'other'],
  ])('jazyk %s, počet %s: tvar %s', (jazyk, pocet, tvar) => {
    expect(pluralCategory(jazyk, pocet)).toBe(tvar);
  });

  it('chýbajúci jazyk sa berie ako slovenčina a neplatný kód jazyka ako tvar „other“', () => {
    expect(pluralCategory(undefined, 3)).toBe('few');
    expect(pluralCategory('', 3)).toBe('few');
    expect(pluralCategory('sk_SK_neplatne', 3)).toBe('other');
  });
});

describe('pluralLabel: text s počtom v jazyku rozhrania', () => {
  it.each([
    ['sk', 1, '1 položka'],
    ['sk', 3, '3 položky'],
    ['sk', 5, '5 položiek'],
    ['sk', 1.5, '1.5 položky'],
    ['pl', 1, '1 pozycja'],
    ['pl', 3, '3 pozycje'],
    ['pl', 5, '5 pozycji'],
    ['en', 1, '1 item'],
    ['en', 2, '2 items'],
  ])('jazyk %s, počet %s: „%s“', (jazyk, pocet, text) => {
    expect(pluralLabel(prekladac(jazyk), jazyk, 'polozky', pocet, ZALOHA)).toBe(text);
  });

  it('číta kľúče `<predpona>.<tvar>` a predponu odovzdá bez zmeny', () => {
    const t = jest.fn((_key: string, fallback: string) => fallback);

    pluralLabel(t, 'sk', 'reviews.starsAria', 2, ZALOHA);

    expect(t).toHaveBeenNthCalledWith(1, 'reviews.starsAria.few', '');
  });

  it('keď jazyk nemá preklad pre tvar, použije svoj tvar „other“ skôr než slovenský záložný text', () => {
    const iba = (key: string, fallback: string) => (key === 'x.other' ? '{{count}} kusov' : fallback);

    expect(pluralLabel(iba, 'sk', 'x', 3, ZALOHA)).toBe('3 kusov');
  });

  it('bez prekladov použije slovenský záložný text pre tvar a pre chýbajúci tvar text „other“', () => {
    const bez = (_key: string, fallback: string) => fallback;

    expect(pluralLabel(bez, 'sk', 'x', 1, ZALOHA)).toBe('1 vec');
    expect(pluralLabel(bez, 'sk', 'x', 3, ZALOHA)).toBe('3 veci');
    expect(pluralLabel(bez, 'sk', 'x', 5, ZALOHA)).toBe('5 vecí');
    expect(pluralLabel(bez, 'sk', 'x', 1.5, ZALOHA)).toBe('1.5 vecí');
  });

  it('zástupný znak {{count}} sa nahradí všade, kde sa v texte vyskytuje', () => {
    const dvakrat = () => '{{count}} z {{count}}';

    expect(pluralLabel(dvakrat, 'sk', 'x', 4, ZALOHA)).toBe('4 z 4');
  });

  it('prázdny preklad sa berie ako chýbajúci a použije sa záložný text', () => {
    const prazdny = () => '';

    expect(pluralLabel(prazdny, 'sk', 'x', 2, ZALOHA)).toBe('2 veci');
  });
});
