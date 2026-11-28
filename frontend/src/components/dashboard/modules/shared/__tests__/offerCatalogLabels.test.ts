/**
 * Názvy kategórie a podkategórie ponuky na zobrazenie (nález 384): preklad z katalógu `skillsCatalog` v jazyku rozhrania,
 * a ak preklad chýba, uložený text. Test overuje presné kľúče a záložné texty a potom všetkých 2 681 podkategórií v každom
 * zo šiestich jazykov, takže zlyhá aj vtedy, keď sa kľúč z názvov prestane zhodovať s katalógom.
 */
import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { skillsCategories } from '@/constants/skillsCategories';
import { slugifyLabel } from '../../profile/profileOffersTypes';
import { offerCategoryLabel, offerSubcategoryLabel, offerTitleLabel } from '../offerCatalogLabels';

type Catalog = {
  categories: Record<string, string>;
  subcategories: Record<string, Record<string, string>>;
};

const CATALOGS: Record<string, Catalog> = {
  sk: (sk as unknown as { skillsCatalog: Catalog }).skillsCatalog,
  cs: (cs as unknown as { skillsCatalog: Catalog }).skillsCatalog,
  en: (en as unknown as { skillsCatalog: Catalog }).skillsCatalog,
  pl: (pl as unknown as { skillsCatalog: Catalog }).skillsCatalog,
  de: (de as unknown as { skillsCatalog: Catalog }).skillsCatalog,
  hu: (hu as unknown as { skillsCatalog: Catalog }).skillsCatalog,
};
const LOCALES = Object.keys(CATALOGS);

/** Preklad podľa bodkovej cesty v súbore daného jazyka; ak kľúč chýba, vráti záložný text, ako skutočný `t`. */
function translatorFor(locale: string) {
  const dictionary = { skillsCatalog: CATALOGS[locale] } as unknown as Record<string, unknown>;
  return (key: string, fallback?: string): string => {
    const value = key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
        dictionary,
      );
    return typeof value === 'string' ? value : (fallback ?? key);
  };
}

/** Zástupný `t`, ktorý si zapamätá volania a vráti „prekladaný“ text odvodený z kľúča. */
function recordingTranslator() {
  const calls: Array<[string, string | undefined]> = [];
  const t = jest.fn((key: string, fallback?: string) => {
    calls.push([key, fallback]);
    return `preklad:${key}`;
  });
  return { t, calls };
}

const KATEGORIA = 'IT a technológie';
const PODKATEGORIA = 'Desktopové aplikácie';

describe('offerCategoryLabel: názov kategórie na zobrazenie (nález 384)', () => {
  it('číta preklad z kľúča skillsCatalog.categories s uloženým názvom ako záložným textom', () => {
    const { t, calls } = recordingTranslator();

    expect(offerCategoryLabel(t, KATEGORIA)).toBe('preklad:skillsCatalog.categories.it-a-technologie');
    expect(calls).toEqual([['skillsCatalog.categories.it-a-technologie', KATEGORIA]]);
  });

  it('orezá medzery okolo uloženého názvu', () => {
    const { t, calls } = recordingTranslator();

    offerCategoryLabel(t, `  ${KATEGORIA} `);

    expect(calls).toEqual([['skillsCatalog.categories.it-a-technologie', KATEGORIA]]);
  });

  it.each([undefined, null, '', '   '])('prázdna kategória (%p) vráti prázdny text bez volania prekladu', (prazdna) => {
    const { t } = recordingTranslator();

    expect(offerCategoryLabel(t, prazdna)).toBe('');
    expect(t).not.toHaveBeenCalled();
  });

  it('názov bez písmen a číslic, z ktorého sa kľúč nedá vytvoriť, vráti nezmenený', () => {
    const { t } = recordingTranslator();

    expect(offerCategoryLabel(t, '???')).toBe('???');
    expect(t).not.toHaveBeenCalled();
  });

  it('kategória mimo katalógu ostane v uloženom tvare', () => {
    expect(offerCategoryLabel(translatorFor('en'), 'Kategória, ktorú katalóg nepozná')).toBe(
      'Kategória, ktorú katalóg nepozná',
    );
  });
});

describe('offerSubcategoryLabel: názov podkategórie na zobrazenie (nález 384)', () => {
  it('číta preklad z kľúča skillsCatalog.subcategories s uloženým názvom ako záložným textom', () => {
    const { t, calls } = recordingTranslator();

    expect(offerSubcategoryLabel(t, KATEGORIA, PODKATEGORIA)).toBe(
      'preklad:skillsCatalog.subcategories.it-a-technologie.desktopove-aplikacie',
    );
    expect(calls).toEqual([['skillsCatalog.subcategories.it-a-technologie.desktopove-aplikacie', PODKATEGORIA]]);
  });

  it('orezá medzery okolo kategórie aj podkategórie', () => {
    const { t, calls } = recordingTranslator();

    offerSubcategoryLabel(t, `  ${KATEGORIA}  `, `  ${PODKATEGORIA} `);

    expect(calls).toEqual([['skillsCatalog.subcategories.it-a-technologie.desktopove-aplikacie', PODKATEGORIA]]);
  });

  it.each([undefined, null, '', '   '])('prázdna podkategória (%p) vráti prázdny text bez volania prekladu', (prazdna) => {
    const { t } = recordingTranslator();

    expect(offerSubcategoryLabel(t, KATEGORIA, prazdna)).toBe('');
    expect(t).not.toHaveBeenCalled();
  });

  it.each([undefined, null, '', '   '])(
    'bez kategórie (%p) sa kľúč vytvoriť nedá a ostane uložený názov podkategórie',
    (prazdna) => {
      const { t } = recordingTranslator();

      expect(offerSubcategoryLabel(t, prazdna, PODKATEGORIA)).toBe(PODKATEGORIA);
      expect(t).not.toHaveBeenCalled();
    },
  );

  it('podkategória s rovnakým názvom ako kategória sa zobrazí ako preložená kategória', () => {
    const { t, calls } = recordingTranslator();

    expect(offerSubcategoryLabel(t, KATEGORIA, KATEGORIA)).toBe('preklad:skillsCatalog.categories.it-a-technologie');
    expect(calls).toEqual([['skillsCatalog.categories.it-a-technologie', KATEGORIA]]);
  });

  it('podkategória mimo katalógu v známej kategórii ostane v uloženom tvare', () => {
    expect(offerSubcategoryLabel(translatorFor('en'), KATEGORIA, 'Podkategória, ktorú katalóg nepozná')).toBe(
      'Podkategória, ktorú katalóg nepozná',
    );
  });

  it('známa podkategória v neznámej kategórii ostane v uloženom tvare', () => {
    expect(offerSubcategoryLabel(translatorFor('en'), 'Kategória, ktorú katalóg nepozná', PODKATEGORIA)).toBe(
      PODKATEGORIA,
    );
  });

  it('uložený český tvar „Věrnostné programy“ sa v angličtine zobrazí ako „Loyalty programs“, nie surový', () => {
    const zobrazeny = offerSubcategoryLabel(translatorFor('en'), 'Marketing a obchod', 'Věrnostné programy');

    expect(zobrazeny).toBe(CATALOGS.en.subcategories['marketing-a-obchod']['vernostne-programy']);
    expect(zobrazeny).not.toBe('Věrnostné programy');
  });

  it('uložený český tvar sa v slovenčine zobrazí opravený (nález 383)', () => {
    expect(offerSubcategoryLabel(translatorFor('sk'), 'Finančné a právne poradenstvo', 'Daně a daňové poradenstvo')).toBe(
      'Dane a daňové poradenstvo',
    );
  });
});

describe('offerTitleLabel: názov ponuky na zobrazenie (nález 384)', () => {
  it('zobrazí preloženú podkategóriu', () => {
    const { t } = recordingTranslator();

    expect(offerTitleLabel(t, KATEGORIA, PODKATEGORIA)).toBe(
      'preklad:skillsCatalog.subcategories.it-a-technologie.desktopove-aplikacie',
    );
  });

  it.each([undefined, null, '', '   '])('bez podkategórie (%p) zobrazí preloženú kategóriu', (prazdna) => {
    const { t } = recordingTranslator();

    expect(offerTitleLabel(t, KATEGORIA, prazdna)).toBe('preklad:skillsCatalog.categories.it-a-technologie');
  });

  it('bez kategórie aj podkategórie vráti prázdny text', () => {
    const { t } = recordingTranslator();

    expect(offerTitleLabel(t, undefined, undefined)).toBe('');
    expect(offerTitleLabel(t, '', null)).toBe('');
    expect(t).not.toHaveBeenCalled();
  });

  it('bez kategórie ostane uložený názov podkategórie', () => {
    const { t } = recordingTranslator();

    expect(offerTitleLabel(t, undefined, PODKATEGORIA)).toBe(PODKATEGORIA);
  });
});

describe.each(LOCALES)('celý katalóg v jazyku %s: kľúče z uložených názvov sa zhodujú s katalógom (nález 384)', (locale) => {
  const pairs = Object.entries(skillsCategories).flatMap(([category, subcategories]) =>
    subcategories.map((subcategory) => [category, subcategory] as const),
  );

  it('každá uložená podkategória sa zobrazí ako text z katalógu tohto jazyka', () => {
    const t = translatorFor(locale);
    const mismatches = pairs
      .filter(([category, subcategory]) => {
        const expected = CATALOGS[locale].subcategories[slugifyLabel(category)]?.[slugifyLabel(subcategory)];
        return typeof expected !== 'string' || expected === '' || offerSubcategoryLabel(t, category, subcategory) !== expected;
      })
      .map(([category, subcategory]) => `${category} / ${subcategory}`);

    expect(pairs).toHaveLength(2681);
    expect(mismatches).toEqual([]);
  });

  it('každá uložená kategória sa zobrazí ako text z katalógu tohto jazyka', () => {
    const t = translatorFor(locale);
    const mismatches = Object.keys(skillsCategories).filter((category) => {
      const expected = CATALOGS[locale].categories[slugifyLabel(category)];
      return typeof expected !== 'string' || expected === '' || offerCategoryLabel(t, category) !== expected;
    });

    expect(Object.keys(skillsCategories)).toHaveLength(27);
    expect(mismatches).toEqual([]);
  });
});
