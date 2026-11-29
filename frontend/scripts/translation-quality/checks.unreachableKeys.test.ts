import { checkTranslationQuality, findUnreachableKeys, TARGET_LOCALES, type Dictionary } from './checks';

/**
 * Kľúče, ktoré `t()` nenájde, aj keď vedľa nich existuje vnorený kľúč s rovnakou cestou (pripomienka CodeRabbitu k PR #349).
 *
 * `t()` rozloží kľúč po bodkách a v slovníku hľadá po jednom segmente, takže názov kľúča s bodkou (`"experience.oneYear"`) nenájde nikdy.
 * Staršia kontrola najprv rozložila slovník na cesty spojené bodkou: plochý kľúč `experience.oneYear` a vnorený `experience` → `oneYear`
 * dali tú istú cestu, vnorená hodnota prepísala plochú a plochý (nedosiahnuteľný) kľúč ostal neohlásený.
 */

describe('findUnreachableKeys: plochý a vnorený kľúč s rovnakou cestou', () => {
  it('nahlási plochý kľúč, aj keď za ním nasleduje vnorený kľúč s rovnakou cestou', () => {
    const slovnik: Dictionary = { 'experience.oneYear': '1 rok', experience: { oneYear: 'jeden rok' } };

    expect(findUnreachableKeys(slovnik)).toEqual(['experience.oneYear']);
  });

  it('nahlási plochý kľúč, aj keď vnorený kľúč stojí pred ním', () => {
    const slovnik: Dictionary = { experience: { oneYear: 'jeden rok' }, 'experience.oneYear': '1 rok' };

    expect(findUnreachableKeys(slovnik)).toEqual(['experience.oneYear']);
  });

  it('nahlási plochý kľúč aj v zanorenej sekcii, napr. skills.experience.oneYear', () => {
    const slovnik: Dictionary = {
      skills: { 'experience.oneYear': '1 rok', experience: { oneYear: 'jeden rok' }, title: 'Zručnosti' },
    };

    expect(findUnreachableKeys(slovnik)).toEqual(['skills.experience.oneYear']);
  });

  it('nahlási všetky listy pod názvom s bodkou, aj keď rovnaká cesta existuje vnorene', () => {
    const slovnik: Dictionary = { 'a.b': { c: 'plochý', d: 'plochý' }, a: { b: { c: 'vnorený' } } };

    expect(findUnreachableKeys(slovnik)).toEqual(['a.b.c', 'a.b.d']);
  });

  it('samotný vnorený kľúč bez plochého súrodenca nenahlási, ani keď má rovnaký názov v inej sekcii', () => {
    const slovnik: Dictionary = { experience: { oneYear: 'jeden rok' }, skills: { experience: { oneYear: 'rok' } } };

    expect(findUnreachableKeys(slovnik)).toEqual([]);
  });

  it('plochý kľúč neodhalí len cez pád na rozdielnu hodnotu: rovnaký text v oboch tvaroch sa nahlási tiež', () => {
    const slovnik: Dictionary = { 'experience.oneYear': 'rok', experience: { oneYear: 'rok' } };

    expect(findUnreachableKeys(slovnik)).toEqual(['experience.oneYear']);
  });
});

describe('checkTranslationQuality: nedosiahnuteľný plochý kľúč vedľa vnoreného', () => {
  function slovnikyVsetkychJazykov(sk: Dictionary, ostatne: Dictionary): Record<'sk' | (typeof TARGET_LOCALES)[number], Dictionary> {
    return { sk, cs: ostatne, pl: ostatne, en: ostatne, de: ostatne, hu: ostatne };
  }

  it('ohlási pravidlo unreachable v slovenčine, ak má plochý kľúč vnoreného súrodenca s rovnakou cestou', () => {
    const sk: Dictionary = { 'experience.oneYear': '1 rok', experience: { oneYear: 'jeden rok' } };
    const ostatne: Dictionary = { experience: { oneYear: 'one year' } };

    const chyby = checkTranslationQuality(slovnikyVsetkychJazykov(sk, ostatne), {}).filter((f) => f.rule === 'unreachable');

    expect(chyby).toEqual([{ rule: 'unreachable', locale: 'sk', key: 'experience.oneYear' }]);
  });
});
