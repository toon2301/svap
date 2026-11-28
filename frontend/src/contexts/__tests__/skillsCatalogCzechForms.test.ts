/**
 * České tvary v slovenskom katalógu zručností (nález 383, možnosť A, ktorú majiteľ schválil v R87).
 *
 * Pri troch podkategóriách sa v slovenčine zobrazoval český pravopis (písmená ě, ř): „Daně a daňové poradenstvo“,
 * „Věrnostné programy“ a „Výroba kovových nábytkových prvkov (skříně, regály)“. Oprava mení len zobrazený text
 * v messages/sk.json. Uložený identifikátor v konštantách skillsCategories ostáva pôvodný, lebo ho ponuky, hľadania
 * a sledovanie ponúk porovnávajú presne; jeho zmena by bez migrácie dát pretrhla zhodu s už uloženými záznamami.
 * Kľúč prekladu sa počíta z identifikátora bez diakritiky (slugifyLabel), takže starý aj nový pravopis dávajú ten istý kľúč.
 */
import sk from '../../../messages/sk.json';
import { skillsCategories } from '@/constants/skillsCategories';
import { slugifyLabel } from '@/components/dashboard/modules/skills/skillDescriptionModal/utils';

type Dictionary = Record<string, unknown>;

/** České písmená, ktoré slovenčina nepoužíva: stopa po českom pravopise v slovenskom texte. */
const CESKE_PISMENA = /[ěřůĚŘŮ]/;

/** Zoznam „kľúč → text“ zo vnorených slovníkov; kľúče sú zapísané ako `skillsCatalog.categories.it-a-technologie`. */
function flatten(dictionary: Dictionary, prefix = ''): Array<[string, string]> {
  return Object.entries(dictionary).flatMap(([key, value]) => {
    if (typeof value === 'string') return [[`${prefix}${key}`, value] as [string, string]];
    if (value && typeof value === 'object') return flatten(value as Dictionary, `${prefix}${key}.`);
    return [];
  });
}

/** Rovnaké porovnávanie, aké používa vyhľadávanie v modále kategórií: bez diakritiky a bez ohľadu na veľkosť písmen. */
function bezDiakritiky(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

const slovenskyKatalog = (sk as unknown as { skillsCatalog: { subcategories: Record<string, Record<string, string>> } })
  .skillsCatalog;

const OPRAVENE_NAZVY = [
  {
    kategoria: 'Finančné a právne poradenstvo',
    identifikator: 'Daně a daňové poradenstvo',
    zobrazeny: 'Dane a daňové poradenstvo',
  },
  {
    kategoria: 'Marketing a obchod',
    identifikator: 'Věrnostné programy',
    zobrazeny: 'Vernostné programy',
  },
  {
    kategoria: 'Remeslá a výroba',
    identifikator: 'Výroba kovových nábytkových prvkov (skříně, regály)',
    zobrazeny: 'Výroba kovových nábytkových prvkov (skrine, regály)',
  },
];

describe('slovenský katalóg zručností bez českého pravopisu (nález 383)', () => {
  it('v slovenskom katalógu nie je žiadne české písmeno ě, ř ani ů', () => {
    const cesky = flatten(slovenskyKatalog as unknown as Dictionary, 'skillsCatalog.')
      .filter(([, value]) => CESKE_PISMENA.test(value))
      .map(([key, value]) => `${key}: ${value}`);

    expect(cesky).toEqual([]);
  });

  it.each(OPRAVENE_NAZVY)(
    'uložený identifikátor „$identifikator“ sa v slovenčine zobrazí ako „$zobrazeny“',
    ({ kategoria, identifikator, zobrazeny }) => {
      const prekladyKategorie = slovenskyKatalog.subcategories[slugifyLabel(kategoria)];

      expect(prekladyKategorie[slugifyLabel(identifikator)]).toBe(zobrazeny);
    },
  );

  it.each(OPRAVENE_NAZVY)(
    'identifikátor „$identifikator“ ostáva v konštantách nezmenený, lebo uložené dáta sa porovnávajú presne',
    ({ kategoria, identifikator }) => {
      expect(skillsCategories[kategoria]).toContain(identifikator);
    },
  );

  it('české písmená majú v konštantách len tri známe identifikátory, nový český tvar test odhalí', () => {
    const sCeskymiPismenami = Object.values(skillsCategories)
      .flat()
      .filter((nazov) => CESKE_PISMENA.test(nazov));

    expect(sCeskymiPismenami.sort()).toEqual(OPRAVENE_NAZVY.map((nazov) => nazov.identifikator).sort());
  });

  it.each(OPRAVENE_NAZVY)(
    'identifikátor aj zobrazený názov „$zobrazeny“ dávajú ten istý kľúč prekladu',
    ({ identifikator, zobrazeny }) => {
      expect(slugifyLabel(zobrazeny)).toBe(slugifyLabel(identifikator));
    },
  );

  it.each(OPRAVENE_NAZVY)(
    'zobrazený názov „$zobrazeny“ sa bez diakritiky zhoduje s identifikátorom, takže hľadanie podľa viditeľného textu ho nájde',
    ({ identifikator, zobrazeny }) => {
      expect(bezDiakritiky(zobrazeny)).toBe(bezDiakritiky(identifikator));
    },
  );
});
