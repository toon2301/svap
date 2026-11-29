import {
  ALLOWED_SLOVAK_TOKENS,
  TARGET_LOCALES,
  checkTranslationQuality,
  extractPlaceholders,
  findIdenticalToSlovak,
  findPlaceholderMismatches,
  findSlovakLetters,
  findStaleAllowlistEntries,
  findUnreachableKeys,
  flattenStrings,
  parseAllowlist,
  resolveByPath,
  type Dictionary,
  type TargetLocale,
} from './checks';

/**
 * Kontrola kvality prekladov (nález 176, krok 2): slovenská kópia v inom jazyku, písmená, ktoré jazyk nepoužíva, rozdielne zástupné znaky
 * a kľúče, ktoré `t()` nenájde. Testy používajú malé slovníky; skutočné súbory `messages/*.json` overuje samostatný test.
 */

const mapa = (zaznamy: Record<string, string>) => new Map(Object.entries(zaznamy));

describe('flattenStrings a resolveByPath: cesta po bodkách ako v `t()`', () => {
  it('rozloží vnorený slovník na cesty spojené bodkou a preskočí iné hodnoty než text', () => {
    const slovnik: Dictionary = { a: 'A', b: { c: 'C', d: { e: 'E' } }, cislo: 5, pole: ['x'], nic: null };

    expect([...flattenStrings(slovnik).entries()]).toEqual([
      ['a', 'A'],
      ['b.c', 'C'],
      ['b.d.e', 'E'],
    ]);
  });

  it('nájde hodnotu podľa cesty a pri neexistujúcej ceste alebo reťazci uprostred cesty vráti undefined', () => {
    const slovnik: Dictionary = { skills: { experience: 'Prax:', title: 'Zručnosti' } };

    expect(resolveByPath(slovnik, 'skills.title')).toBe('Zručnosti');
    expect(resolveByPath(slovnik, 'skills.nie')).toBeUndefined();
    expect(resolveByPath(slovnik, 'skills.experience.years')).toBeUndefined();
    // `t()` pri reťazci uprostred cesty nepokračuje, ani pre vlastnosti reťazca ako `length`.
    expect(resolveByPath(slovnik, 'skills.title.length')).toBeUndefined();
    expect(resolveByPath(slovnik, 'nikde.nie')).toBeUndefined();
  });
});

describe('findUnreachableKeys: kľúče, ktoré `t()` nenájde (nález 382)', () => {
  it('nahlási kľúč s bodkou v názve vedľa reťazca, ako `skills.experience.oneYear`', () => {
    const slovnik: Dictionary = {
      skills: { experience: 'Prax:', 'experience.oneYear': '1 rok', 'experience.years': '{{count}} rokov', title: 'Zručnosti' },
    };

    expect(findUnreachableKeys(slovnik)).toEqual(['skills.experience.oneYear', 'skills.experience.years']);
  });

  it('kľúč s bodkou v názve je nedosiahnuteľný aj bez reťazca vedľa neho, bežné vnorené kľúče nie', () => {
    const slovnik: Dictionary = { a: { b: { c: 'C' } }, 'x.y': { z: 'Z' } };

    expect(findUnreachableKeys(slovnik)).toEqual(['x.y.z']);
    expect(findUnreachableKeys({ a: { b: { c: 'C' } } })).toEqual([]);
  });

  it('nahlási kľúč, ktorého cesta vedie cez reťazec (rodič je text)', () => {
    expect(findUnreachableKeys({ a: 'text', 'a.b': 'dieťa' })).toEqual(['a.b']);
  });
});

describe('extractPlaceholders: zástupné znaky v texte', () => {
  it('nájde {{x}}, {x} aj ${x}, bez ohľadu na medzery vo vnútri a zoradené', () => {
    expect(extractPlaceholders('Máte {{ count }} správ od {name} za ${obdobie}')).toEqual(['${obdobie}', '{name}', '{{count}}']);
  });

  it('text bez zástupných znakov vráti prázdne pole', () => {
    expect(extractPlaceholders('Obyčajná veta.')).toEqual([]);
  });
});

describe('findIdenticalToSlovak: nepreložený text', () => {
  const zdroj = mapa({ a: 'Hľadať', b: 'Marketing', c: '€', d: '{{count}}', e: 'Zrušiť', f: '0' });

  it('nahlási text zhodný so slovenčinou, ktorý nie je medzi výnimkami', () => {
    const cielovy = mapa({ a: 'Hľadať', b: 'Marketing', c: '€', d: '{{count}}', e: 'Cancel', f: '0' });

    expect(findIdenticalToSlovak(zdroj, cielovy, new Set())).toEqual(['a', 'b']);
  });

  it('povolený kľúč (technický názov, značka) nenahlási', () => {
    const cielovy = mapa({ a: 'Hľadať', b: 'Marketing', e: 'Cancel' });

    expect(findIdenticalToSlovak(zdroj, cielovy, new Set(['b']))).toEqual(['a']);
  });

  it('hodnota bez písmen (symbol, číslo, samotný zástupný znak) sa neprekladá, takže ju nenahlási', () => {
    expect(findIdenticalToSlovak(zdroj, mapa({ c: '€', d: '{{count}}', f: '0' }), new Set())).toEqual([]);
  });

  it('kľúč, ktorý v slovenčine nie je, nenahlási', () => {
    expect(findIdenticalToSlovak(zdroj, mapa({ nový: 'Marketing' }), new Set())).toEqual([]);
  });

  it('výsledok je zoradený podľa kľúča', () => {
    const cielovy = mapa({ z: 'Rovnaké', a: 'Rovnaké' });

    expect(findIdenticalToSlovak(mapa({ z: 'Rovnaké', a: 'Rovnaké' }), cielovy, new Set())).toEqual(['a', 'z']);
  });
});

describe('findSlovakLetters: písmená, ktoré jazyk nepoužíva', () => {
  it.each<[TargetLocale, string]>([
    ['cs', 'Hľadať'],
    ['cs', 'Vôbec nie'],
    ['cs', 'Päť'],
    ['pl', 'Ľudia'],
    ['pl', 'Žiadosti'],
    ['pl', 'Čas'],
    ['en', 'Šablóna'],
    ['en', 'Ľudia'],
    ['de', 'Späť na vyhľadávanie'],
    ['de', 'Šablone'],
    ['hu', 'Žiadosť'],
    ['hu', 'Päť'],
  ])('%s: text „%s“ obsahuje písmeno, ktoré jazyk nepoužíva', (locale, text) => {
    expect(findSlovakLetters(mapa({ k: text }), locale)).toEqual(['k']);
  });

  it.each<[TargetLocale, string]>([
    ['cs', 'Žádosti o dovednost, příliš dlouhý text, řeč, ůstav'],
    ['pl', 'Prośby o umiejętności, łódź, żółć, ąęśźń'],
    ['en', 'Requests and the café menu – “quoted” text'],
    ['de', 'Nachrichten, Größe, Überblick, Sauté, Kommuniqué, Ärger'],
    ['hu', 'Kérések, értesítések, őrült, űrlap, ö és ü'],
  ])('%s: správne písmená daného jazyka nenahlási', (locale, text) => {
    expect(findSlovakLetters(mapa({ k: text }), locale)).toEqual([]);
  });

  // Očakávania sú zapísané výslovne (nie z `FOREIGN_LETTERS`), aby test zlyhal, keď niekto písmeno zo zoznamu vypustí alebo doplní.
  const PISMENA: Record<TargetLocale, { zakazane: string; povolene: string }> = {
    cs: { zakazane: 'ľĺŕôä', povolene: 'áčďéěíňóřšťúůýž' },
    pl: { zakazane: 'áéíúýäôĺľŕčšžďťňěřů', povolene: 'ąćęłńóśźż' },
    en: { zakazane: 'áäčďíĺľňóôŕšťúýžěřů', povolene: 'é' },
    de: { zakazane: 'áíóúýčšžďťňľĺŕôěřů', povolene: 'äöüßé' },
    hu: { zakazane: 'čšžďťňľĺŕôäěřůý', povolene: 'áéíóöőúüű' },
  };

  it.each(TARGET_LOCALES.flatMap((locale) => [...PISMENA[locale].zakazane].map((pismeno) => [locale, pismeno] as const)))(
    '%s: písmeno „%s“ sa nahlási',
    (locale, pismeno) => {
      expect(findSlovakLetters(mapa({ k: `ab${pismeno}cd` }), locale)).toEqual(['k']);
      expect(findSlovakLetters(mapa({ k: `AB${pismeno.toUpperCase()}CD` }), locale)).toEqual(['k']);
    },
  );

  it.each(TARGET_LOCALES.flatMap((locale) => [...PISMENA[locale].povolene].map((pismeno) => [locale, pismeno] as const)))(
    '%s: písmeno „%s“ patrí jazyku a nenahlási sa',
    (locale, pismeno) => {
      expect(findSlovakLetters(mapa({ k: `ab${pismeno}cd` }), locale)).toEqual([]);
    },
  );

  it('povolený slovenský pojem „IČO“ nenahlási, no ďalšie slovenské písmeno v tom istom texte áno', () => {
    expect(ALLOWED_SLOVAK_TOKENS).toContain('IČO');
    expect(findSlovakLetters(mapa({ ok: 'Das IČO muss acht Ziffern haben.' }), 'de')).toEqual([]);
    expect(findSlovakLetters(mapa({ zle: 'Das IČO je povinné ľ' }), 'de')).toEqual(['zle']);
  });

  it('povolené pojmy sa dajú odovzdať aj samostatne', () => {
    expect(findSlovakLetters(mapa({ k: 'Foo Čar' }), 'hu', [])).toEqual(['k']);
    expect(findSlovakLetters(mapa({ k: 'Foo Čar' }), 'hu', ['Čar'])).toEqual([]);
  });
});

describe('findPlaceholderMismatches: zástupné znaky preklad zachová', () => {
  const zdroj = mapa({ a: 'Máte {{count}} správ.', b: 'Ahoj {name}', c: 'Bez zástupného znaku' });

  it('nahlási chýbajúci, nový aj premenovaný zástupný znak', () => {
    const cielovy = mapa({ a: 'You have messages.', b: 'Hello {user}', c: 'Without {{extra}}' });

    expect(findPlaceholderMismatches(zdroj, cielovy)).toEqual(['a', 'b', 'c']);
  });

  it('rovnaké zástupné znaky v inom poradí vo vete sú v poriadku', () => {
    const zlozitejsi = mapa({ a: '{{from}} až {{to}}' });

    expect(findPlaceholderMismatches(zlozitejsi, mapa({ a: '{{to}} bis {{from}}' }))).toEqual([]);
  });

  it('kľúč, ktorý v slovenčine nie je, nenahlási', () => {
    expect(findPlaceholderMismatches(zdroj, mapa({ iny: 'Hello {name}' }))).toEqual([]);
  });
});

describe('parseAllowlist a findStaleAllowlistEntries: zoznam výnimok', () => {
  it('prijme objekt {jazyk: [kľúče]} a odmietne zlý tvar alebo neznámy jazyk', () => {
    expect(parseAllowlist({ cs: ['a.b'], hu: [] })).toEqual({ cs: ['a.b'], hu: [] });
    expect(() => parseAllowlist([])).toThrow('objekt');
    expect(() => parseAllowlist({ sk: ['a'] })).toThrow('neznámy jazyk');
    expect(() => parseAllowlist({ cs: 'a' })).toThrow('pole textových kľúčov');
    expect(() => parseAllowlist({ cs: [1] })).toThrow('pole textových kľúčov');
  });

  it('upozorní na výnimku, ktorá už nie je potrebná: kľúč neexistuje alebo sa už nezhoduje so slovenčinou', () => {
    const zdroj = mapa({ a: 'Marketing', b: 'Hľadať' });
    const ciele = Object.fromEntries(
      TARGET_LOCALES.map((locale) => [locale, locale === 'cs' ? mapa({ a: 'Marketing', b: 'Hledat' }) : mapa({})]),
    ) as Record<TargetLocale, Map<string, string>>;

    expect(findStaleAllowlistEntries(zdroj, ciele, { cs: ['a', 'b', 'neexistuje'] })).toEqual([
      { locale: 'cs', key: 'b' },
      { locale: 'cs', key: 'neexistuje' },
    ]);
  });
});

describe('checkTranslationQuality: všetky kontroly naraz', () => {
  const slovenske: Dictionary = {
    nav: { home: 'Domov', search: 'Hľadať', brand: 'Marketing' },
    count: 'Máte {{count}} správ.',
    skills: { experience: 'Prax:', 'experience.years': '{{count}} rokov' },
  };
  const spravne = (nahrady: Dictionary = {}): Dictionary => ({
    nav: { home: 'Home', search: 'Search', brand: 'Marketing' },
    count: 'You have {{count}} messages.',
    skills: { experience: 'Experience:', 'experience.years': '{{count}} years' },
    ...nahrady,
  });
  const vsetky = (cielove: Partial<Record<TargetLocale, Dictionary>>) =>
    ({ sk: slovenske, cs: spravne(), pl: spravne(), en: spravne(), de: spravne(), hu: spravne(), ...cielove }) as Record<
      'sk' | TargetLocale,
      Dictionary
    >;

  it('čisté preklady prejdú iba s výnimkou pre technický názov a kľúč s bodkou hlási v slovenčine aj v každom jazyku', () => {
    const allowlist = Object.fromEntries(TARGET_LOCALES.map((locale) => [locale, ['nav.brand']]));
    const nedosiahnutelne = checkTranslationQuality(vsetky({}), allowlist).filter((f) => f.rule === 'unreachable');

    expect(nedosiahnutelne.map((f) => `${f.locale}:${f.key}`).sort()).toEqual(
      ['cs', 'de', 'en', 'hu', 'pl', 'sk'].map((locale) => `${locale}:skills.experience.years`).sort(),
    );
    expect(checkTranslationQuality(vsetky({}), allowlist).filter((f) => f.rule !== 'unreachable')).toEqual([]);
  });

  it('bez výnimky nahlási technický názov zhodný so slovenčinou', () => {
    const chyby = checkTranslationQuality(vsetky({ en: spravne() }), { cs: ['nav.brand'], pl: ['nav.brand'], de: ['nav.brand'], hu: ['nav.brand'] });

    expect(chyby.filter((f) => f.rule === 'identical')).toEqual([{ rule: 'identical', locale: 'en', key: 'nav.brand' }]);
  });

  it('nahlási nepreložený text, slovenské písmeno aj rozdielny zástupný znak v jednom jazyku', () => {
    const polstina = spravne({
      nav: { home: 'Domov', search: 'Ľudia', brand: 'Marketing' },
      count: 'Masz {{total}} wiadomości.',
    });
    const allowlist = Object.fromEntries(TARGET_LOCALES.map((locale) => [locale, ['nav.brand']]));
    const chyby = checkTranslationQuality(vsetky({ pl: polstina }), allowlist).filter((f) => f.locale === 'pl' && f.rule !== 'unreachable');

    expect(chyby).toEqual(
      expect.arrayContaining([
        { rule: 'identical', locale: 'pl', key: 'nav.home' },
        { rule: 'slovak-letters', locale: 'pl', key: 'nav.search' },
        { rule: 'placeholders', locale: 'pl', key: 'count' },
      ]),
    );
    expect(chyby).toHaveLength(3);
  });
});
