import { experienceYearsLabel } from '../experienceYears';

/**
 * Slovenský záložný text dĺžky praxe sa vyberá podľa slovenských pravidiel množného čísla, nie podľa jazyka rozhrania (pripomienka
 * CodeRabbitu k PR #349). Záloha je slovenský text, takže tvar slova „rok“ musí byť správny po slovensky: 1 rok, 2 až 4 roky, ostatné
 * (0, 5 a viac, 11, 12, 22, 24 …) rokov. Pred opravou sa tvar vyberal podľa kategórie vstupného jazyka: poľské 22 patrí do „few“ (lata),
 * a tak sa ukázalo „22 roky“, anglické 2 a 3 patria do „other“, a tak sa ukázalo „2 rokov“ a „3 rokov“.
 */

const bezPrekladov = (_kluc: string, zaloha: string) => zaloha;

const SLOVENSKE_TVARY: Array<[number, string]> = [
  [0, '0 rokov'],
  [1, '1 rok'],
  [2, '2 roky'],
  [3, '3 roky'],
  [4, '4 roky'],
  [5, '5 rokov'],
  [11, '11 rokov'],
  [12, '12 rokov'],
  [14, '14 rokov'],
  [21, '21 rokov'],
  [22, '22 rokov'],
  [24, '24 rokov'],
  [25, '25 rokov'],
  [100, '100 rokov'],
];

describe('experienceYearsLabel: slovenský záložný text bez prekladov (pripomienka CodeRabbitu k PR #349)', () => {
  describe.each(['sk', 'cs', 'pl', 'en', 'de', 'hu', undefined] as const)('jazyk rozhrania %s', (jazyk) => {
    it.each(SLOVENSKE_TVARY)('počet %i sa ukáže po slovensky ako „%s“', (roky, text) => {
      expect(experienceYearsLabel(bezPrekladov, jazyk, roky)).toBe(text);
    });
  });

  it('poľské 22 neukáže „22 roky“ (poľské „few“), ale správne slovenské „22 rokov“', () => {
    expect(experienceYearsLabel(bezPrekladov, 'pl', 22)).toBe('22 rokov');
    expect(experienceYearsLabel(bezPrekladov, 'pl', 24)).toBe('24 rokov');
  });

  it('anglické 2 a 3 neukážu „rokov“ (anglické „other“), ale slovenské „roky“', () => {
    expect(experienceYearsLabel(bezPrekladov, 'en', 2)).toBe('2 roky');
    expect(experienceYearsLabel(bezPrekladov, 'en', 3)).toBe('3 roky');
  });

  it('neplatný kód jazyka dá slovenské tvary, nie vždy „rokov“', () => {
    expect(experienceYearsLabel(bezPrekladov, 'sk_SK_neplatne', 3)).toBe('3 roky');
    expect(experienceYearsLabel(bezPrekladov, 'sk_SK_neplatne', 1)).toBe('1 rok');
  });

  it('preklad jazyka má prednosť pred slovenskou zálohou a vyberá sa podľa kategórie jazyka rozhrania', () => {
    const poslkePreklady = (kluc: string, zaloha: string) =>
      ({
        'skills.experienceYears.one': '{{count}} rok',
        'skills.experienceYears.few': '{{count}} lata',
        'skills.experienceYears.many': '{{count}} lat',
        'skills.experienceYears.other': '{{count}} lat',
      })[kluc] ?? zaloha;

    expect(experienceYearsLabel(poslkePreklady, 'pl', 22)).toBe('22 lata');
    expect(experienceYearsLabel(poslkePreklady, 'pl', 25)).toBe('25 lat');
  });

  it('chýbajúci tvar jazyka sa najprv nahradí jeho „other“ a až potom slovenskou zálohou', () => {
    const lenOther = (kluc: string, zaloha: string) => (kluc === 'skills.experienceYears.other' ? '{{count}} lat' : zaloha);

    expect(experienceYearsLabel(lenOther, 'pl', 22)).toBe('22 lat');
    expect(experienceYearsLabel(lenOther, 'sk', 3)).toBe('3 lat');
  });

  it('desatinné číslo použije slovenský tvar „rokov“', () => {
    expect(experienceYearsLabel(bezPrekladov, 'pl', 1.5)).toBe('1.5 rokov');
    expect(experienceYearsLabel(bezPrekladov, 'en', 2.5)).toBe('2.5 rokov');
  });
});
