import { skillsCategories } from '@/constants/skillsCategories';
import { slugifyLabel } from '../profile/profileOffersTypes';
import { offerSubcategoryLabel } from '../shared/offerCatalogLabels';
import {
  MAX_CATALOG_SEARCH_NAMES,
  MIN_CATALOG_QUERY_LENGTH,
  findCatalogSearchNames,
  foldSearchText,
} from './catalogSearchNames';
import sk from '../../../../../messages/sk.json';
import cs from '../../../../../messages/cs.json';
import pl from '../../../../../messages/pl.json';
import en from '../../../../../messages/en.json';
import de from '../../../../../messages/de.json';
import hu from '../../../../../messages/hu.json';

/**
 * Nález 386 (R90, možnosť A): hľadanie podľa preloženého názvu kategórie a podkategórie.
 *
 * Pomocník z hľadaného textu nájde názvy katalógu, ktorých preklad v jazyku rozhrania text obsahuje, a vráti ich ULOŽENÉ tvary
 * (server porovnáva uložený názov). Testy overujú aj to, čo má hľadanie držať pod kontrolou: viac slov, začiatky slov
 * (nie ľubovoľná časť slova), diakritiku, najmenšiu dĺžku a príliš všeobecné výrazy, aby výsledky neboli nerelevantné.
 */

type Slovnik = Record<string, unknown>;
type Preklad = (kluc: string, zaloha: string) => string;

const STORED_LOYALTY = 'Věrnostné programy';
const DISPLAYED_LOYALTY = 'Vernostné programy';

/** Preklad ako v aplikácii: hodnota z katalógu podľa bodkovej cesty, inak záložný text. */
function vytvorPreklad(slovnik: Slovnik): Preklad {
  return (kluc, zaloha) => {
    const hodnota = kluc
      .split('.')
      .reduce<unknown>((aktualna, cast) => (aktualna && typeof aktualna === 'object' ? (aktualna as Slovnik)[cast] : undefined), slovnik);
    return typeof hodnota === 'string' ? hodnota : zaloha;
  };
}

const tSk = vytvorPreklad(sk);
const tCs = vytvorPreklad(cs);
const tPl = vytvorPreklad(pl);
const tEn = vytvorPreklad(en);
const tDe = vytvorPreklad(de);
const tHu = vytvorPreklad(hu);

describe('hľadanie podľa preloženého názvu katalógu', () => {
  it('anglický výraz „loy“ nájde uložený identifikátor podkategórie, nie jej zobrazený slovenský názov', () => {
    const names = findCatalogSearchNames('loy', tEn, 'en');

    expect(names).toContain(STORED_LOYALTY);
    expect(names).not.toContain(DISPLAYED_LOYALTY);
  });

  it('výraz „loy“ nájde len názvy so slovom začínajúcim „loy“, nie názvy s „loy“ vnútri slova (napr. „Employee“)', () => {
    const names = findCatalogSearchNames('loy', tEn, 'en');
    const anglickyNazov = (kategoria: string, nazov: string) => foldSearchText(offerSubcategoryLabel(tEn, kategoria, nazov));
    const vsetky = Object.entries(skillsCategories).flatMap(([kategoria, zoznam]) =>
      zoznam.map((nazov) => ({ nazov, anglicky: anglickyNazov(kategoria, nazov) })),
    );
    const sLoyVnutri = vsetky.filter(({ anglicky }) => anglicky.includes('loy') && !/(^|[^a-z0-9])loy/.test(anglicky));

    expect(names.length).toBeGreaterThan(0);
    for (const nazov of names) {
      const zhoda = vsetky.find((polozka) => polozka.nazov === nazov);
      expect(zhoda?.anglicky).toMatch(/(^|[^a-z0-9])loy/);
    }
    // Dôkaz, že test niečo overuje: v katalógu existujú názvy s „loy“ vnútri slova a nesmú sa vrátiť.
    expect(sLoyVnutri.length).toBeGreaterThan(0);
    for (const { nazov } of sLoyVnutri) expect(names).not.toContain(nazov);
  });

  it('viac slov sa nájde v ľubovoľnom poradí, v ľubovoľnej veľkosti písmen a aj so začiatkom slova', () => {
    for (const query of ['loyalty programs', 'programs loyalty', 'loy prog', 'LOYALTY, PROGRAMS', '  Loyalty   Prog  ']) {
      expect(findCatalogSearchNames(query, tEn, 'en')).toContain(STORED_LOYALTY);
    }
  });

  it('každé zadané slovo musí sedieť v tom istom názve, inak sa nič nedoplní', () => {
    expect(findCatalogSearchNames('loyalty xyzqq', tEn, 'en')).toEqual([]);
    expect(findCatalogSearchNames('loyalty marketing', tEn, 'en')).toEqual([]);
  });

  it('časť slova od druhého písmena („oyalty“) nie je začiatok slova, preto nič nenájde', () => {
    expect(findCatalogSearchNames('oyalty', tEn, 'en')).toEqual([]);
  });

  it('názov kategórie vráti uložený názov kategórie', () => {
    const names = findCatalogSearchNames('language services', tEn, 'en');

    expect(names).toContain('Jazykové služby a preklady');
  });

  it('funguje vo všetkých piatich neslovenských jazykoch: začiatok prvého slova prekladu nájde uložený názov', () => {
    const jazyky: ReadonlyArray<readonly [string, Preklad]> = [['cs', tCs], ['pl', tPl], ['en', tEn], ['de', tDe], ['hu', tHu]];
    for (const [jazyk, t] of jazyky) {
      const preklad = t(`skillsCatalog.subcategories.marketing-a-obchod.${slugifyLabel(STORED_LOYALTY)}`, STORED_LOYALTY);
      const prveSlovo = preklad.split(/[^\p{L}\p{N}]+/u).filter(Boolean)[0];
      expect(findCatalogSearchNames(prveSlovo.slice(0, 4), t, jazyk)).toContain(STORED_LOYALTY);
    }
  });

  it('bez diakritiky a bez ohľadu na veľkosť písmen, aj poľské „ł“', () => {
    const names = findCatalogSearchNames('USLUGI JEZYKOWE', tPl, 'pl');

    expect(names).toContain('Jazykové služby a preklady');
  });

  it('slovenské rozhranie nedoplňuje nič, ani keď sa slovenský názov zhoduje', () => {
    expect(findCatalogSearchNames('vernostne', tSk, 'sk')).toEqual([]);
    expect(findCatalogSearchNames('Vernostné programy', tSk, 'sk')).toEqual([]);
  });

  it('bez známeho jazyka rozhrania sa nič nedoplní', () => {
    expect(findCatalogSearchNames('loyalty', tEn, undefined)).toEqual([]);
    expect(findCatalogSearchNames('loyalty', tEn, '')).toEqual([]);
  });

  it('príliš krátky text (menej než tri písmená) nič nedoplní', () => {
    expect(MIN_CATALOG_QUERY_LENGTH).toBe(3);
    expect(findCatalogSearchNames('lo', tEn, 'en')).toEqual([]);
    expect(findCatalogSearchNames(' l o ', tEn, 'en')).toEqual([]);
    expect(findCatalogSearchNames('', tEn, 'en')).toEqual([]);
    expect(findCatalogSearchNames('loy', tEn, 'en')).not.toEqual([]);
  });

  it('znaky bez písmen a číslic (napr. samé čiarky) nič nedoplnia', () => {
    expect(findCatalogSearchNames(',,, ---', tEn, 'en')).toEqual([]);
  });

  it('zhoda v jednej podkategórii pod dvoma kategóriami vráti názov len raz', () => {
    const names = findCatalogSearchNames('influencer marketing', tEn, 'en');

    expect(new Set(names).size).toBe(names.length);
  });

  it('príliš všeobecný výraz (viac než povolený počet názvov) nič nedoplní', () => {
    const rovnaky: Preklad = () => 'Zebra item';

    expect(findCatalogSearchNames('zebra', rovnaky, 'en')).toEqual([]);
  });

  it('presne povolený počet názvov sa ešte doplní, o jeden viac už nie', () => {
    const podkategorie = Object.entries(skillsCategories).flatMap(([kategoria, zoznam]) =>
      zoznam.map((nazov) => `skillsCatalog.subcategories.${slugifyLabel(kategoria)}.${slugifyLabel(nazov)}`),
    );
    const sPrvymi = (pocet: number): Preklad => {
      const zebra = new Set(podkategorie.slice(0, pocet));
      return (kluc) => (zebra.has(kluc) ? 'Zebra item' : 'Other');
    };

    expect(MAX_CATALOG_SEARCH_NAMES).toBe(60);
    expect(findCatalogSearchNames('zebra', sPrvymi(MAX_CATALOG_SEARCH_NAMES), 'en')).toHaveLength(MAX_CATALOG_SEARCH_NAMES);
    expect(findCatalogSearchNames('zebra', sPrvymi(MAX_CATALOG_SEARCH_NAMES + 1), 'en')).toEqual([]);
  });

  it('vrátené názvy sú vždy uložené názvy z katalógu', () => {
    const vsetky = new Set<string>();
    for (const [kategoria, zoznam] of Object.entries(skillsCategories)) {
      vsetky.add(kategoria);
      zoznam.forEach((nazov) => vsetky.add(nazov));
    }
    for (const query of ['loy', 'tax', 'language services', 'repair', 'photo']) {
      for (const name of findCatalogSearchNames(query, tEn, 'en')) {
        expect(vsetky.has(name)).toBe(true);
      }
    }
  });
});

describe('katalóg pre hľadanie podľa názvov', () => {
  it('žiadny názov kategórie nie je zároveň názvom podkategórie (zoznam sa porovnáva s oboma poľami)', () => {
    const podkategorie = new Set(Object.values(skillsCategories).flat());

    const spolocne = Object.keys(skillsCategories).filter((kategoria) => podkategorie.has(kategoria));

    expect(spolocne).toEqual([]);
  });

  it('žiadny uložený názov nie je dlhší než hranica servera (120 znakov)', () => {
    const vsetky = [...Object.keys(skillsCategories), ...Object.values(skillsCategories).flat()];

    expect(vsetky.filter((nazov) => nazov.length > 120)).toEqual([]);
  });
});

describe('zjednodušenie textu na porovnanie', () => {
  it('odstráni diakritiku, zmenší písmená a nahradí poľské „ł“ a nemecké „ß“', () => {
    expect(foldSearchText('Věrnostné Programy')).toBe('vernostne programy');
    expect(foldSearchText('Usługi')).toBe('uslugi');
    expect(foldSearchText('Straße')).toBe('strasse');
    expect(foldSearchText('Ő és Ű')).toBe('o es u');
  });
});
