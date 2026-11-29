import { starsAriaLabel } from '@/components/dashboard/modules/reviews/addReviewModalShared';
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

/**
 * Slovenský záložný text sa vyberá podľa slovenských pravidiel množného čísla, nie podľa jazyka rozhrania (pripomienka CodeRabbitu k PR #349 k nálezu 382).
 * Po zlúčení do vetvy K66-C platí oprava v spoločnom pomocníkovi `pluralLabel`, a teda aj pre popisy hviezdičiek v okne recenzie a pre odznaky na spodnej
 * navigácii. Záloha je slovenský text, takže jeho tvar musí byť správny po slovensky: 1 vec, 2 až 4 veci, ostatné (0, 5 a viac, 11, 12, 22, 24 …) vecí.
 * Pred opravou sa tvar vyberal podľa kategórie vstupného jazyka: poľské 22 patrí do „few“ a ukázalo sa „22 veci“, anglické 2 a 3 patria do „other“ a ukázalo
 * sa „2 vecí“. Očakávané texty sú zapísané výslovne, nie odvodené z kódu.
 */
const bezPrekladov = (_kluc: string, zaloha: string) => zaloha;

const SLOVENSKA_ZALOHA: PluralFallbacks = {
  one: '{{count}} vec',
  few: '{{count}} veci',
  many: '{{count}} veci',
  other: '{{count}} vecí',
};

const JAZYKY_ZALOHY = ['sk', 'cs', 'pl', 'en', 'de', 'hu', undefined] as const;

const SLOVENSKE_TVARY: Array<[number, string]> = [
  [0, '0 vecí'],
  [1, '1 vec'],
  [2, '2 veci'],
  [3, '3 veci'],
  [4, '4 veci'],
  [5, '5 vecí'],
  [11, '11 vecí'],
  [12, '12 vecí'],
  [14, '14 vecí'],
  [21, '21 vecí'],
  [22, '22 vecí'],
  [24, '24 vecí'],
  [25, '25 vecí'],
  [100, '100 vecí'],
];

const HVIEZDICKY: Array<[number, string]> = [
  [1, '1 hviezdička'],
  [2, '2 hviezdičky'],
  [3, '3 hviezdičky'],
  [4, '4 hviezdičky'],
  [5, '5 hviezdičiek'],
];

describe('pluralLabel: slovenský záložný text bez prekladov (pripomienka CodeRabbitu k PR #349)', () => {
  describe.each(JAZYKY_ZALOHY)('jazyk rozhrania %s', (jazyk) => {
    it.each(SLOVENSKE_TVARY)('počet %i sa ukáže po slovensky ako „%s“', (pocet, text) => {
      expect(pluralLabel(bezPrekladov, jazyk, 'x', pocet, SLOVENSKA_ZALOHA)).toBe(text);
    });
  });

  it('poľské 22 a 24 neukážu „veci“ (poľské „few“), ale správne slovenské „vecí“', () => {
    expect(pluralLabel(bezPrekladov, 'pl', 'x', 22, SLOVENSKA_ZALOHA)).toBe('22 vecí');
    expect(pluralLabel(bezPrekladov, 'pl', 'x', 24, SLOVENSKA_ZALOHA)).toBe('24 vecí');
  });

  it('anglické 2 a 3 neukážu „vecí“ (anglické „other“), ale slovenské „veci“', () => {
    expect(pluralLabel(bezPrekladov, 'en', 'x', 2, SLOVENSKA_ZALOHA)).toBe('2 veci');
    expect(pluralLabel(bezPrekladov, 'en', 'x', 3, SLOVENSKA_ZALOHA)).toBe('3 veci');
  });

  it('neplatný kód jazyka dá slovenské tvary, nie vždy „vecí“', () => {
    expect(pluralLabel(bezPrekladov, 'sk_SK_neplatne', 'x', 3, SLOVENSKA_ZALOHA)).toBe('3 veci');
    expect(pluralLabel(bezPrekladov, 'sk_SK_neplatne', 'x', 1, SLOVENSKA_ZALOHA)).toBe('1 vec');
  });

  it('tabuľka bez tvaru „few“ použije slovenský tvar „other“, aj keď jazyk rozhrania „few“ pozná', () => {
    const iba: PluralFallbacks = { one: '{{count}} vec', other: '{{count}} vecí' };

    expect(pluralLabel(bezPrekladov, 'pl', 'x', 3, iba)).toBe('3 vecí');
    expect(pluralLabel(bezPrekladov, 'sk', 'x', 2, iba)).toBe('2 vecí');
  });

  it('desatinné číslo použije slovenský tvar „many“', () => {
    expect(pluralLabel(bezPrekladov, 'pl', 'x', 1.5, SLOVENSKA_ZALOHA)).toBe('1.5 veci');
    expect(pluralLabel(bezPrekladov, 'en', 'x', 2.5, SLOVENSKA_ZALOHA)).toBe('2.5 veci');
  });

  it('preklad jazyka má prednosť pred slovenskou zálohou a vyberá sa podľa kategórie jazyka rozhrania', () => {
    const poslkePreklady = (kluc: string, zaloha: string) =>
      ({
        'x.one': '{{count}} rzecz',
        'x.few': '{{count}} rzeczy',
        'x.many': '{{count}} rzeczy',
        'x.other': '{{count}} rzeczy',
      })[kluc] ?? zaloha;

    expect(pluralLabel(poslkePreklady, 'pl', 'x', 22, SLOVENSKA_ZALOHA)).toBe('22 rzeczy');
    expect(pluralLabel(poslkePreklady, 'pl', 'x', 1, SLOVENSKA_ZALOHA)).toBe('1 rzecz');
  });
});

describe('starsAriaLabel: slovenský záložný text popisu hviezdičiek v každom jazyku (pripomienka CodeRabbitu k PR #349)', () => {
  describe.each(JAZYKY_ZALOHY)('jazyk rozhrania %s', (jazyk) => {
    it.each(HVIEZDICKY)('počet %i sa ohlási po slovensky ako „%s“', (pocet, text) => {
      expect(starsAriaLabel(bezPrekladov, jazyk, pocet)).toBe(text);
    });
  });
});
