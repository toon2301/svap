import { clearAllRecentSearches, writeRecentSearchesIfPresent } from './recentSearchStorage';
import type { SearchResults } from './types';

const KLUC = 'searchRecentResults_7';

/** História s jedným používateľom pod daným menom (ostatné polia sú pre test nepodstatné). */
function historia(meno: string): SearchResults[] {
  return [
    { skills: [], users: [{ id: 9, display_name: meno, slug: 'synteticky-slug', is_verified: false }] },
  ];
}

/** Meno prvého používateľa v prvej položke histórie uloženej pod daným kľúčom (`null`, ak kľúč chýba). */
function ulozeneMeno(kluc: string): string | null {
  const ulozene = window.localStorage.getItem(kluc);
  if (ulozene === null) return null;
  return (JSON.parse(ulozene) as SearchResults[])[0]?.users[0]?.display_name ?? null;
}

describe('writeRecentSearchesIfPresent', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('prepíše uloženú históriu účtu, keď jej kľúč existuje', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));

    writeRecentSearchesIfPresent(7, historia('Nové Meno'));

    expect(ulozeneMeno(KLUC)).toBe('Nové Meno');
  });

  it('zapíše aj prázdny zoznam, keď kľúč existuje, a kľúč ostane', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));

    writeRecentSearchesIfPresent(7, []);

    expect(window.localStorage.getItem(KLUC)).toBe('[]');
  });

  it('nevytvorí kľúč, keď história účtu v úložisku nie je (zmazala ju iná karta)', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));
    window.localStorage.removeItem(KLUC);

    writeRecentSearchesIfPresent(7, historia('Nové Meno'));

    expect(window.localStorage.getItem(KLUC)).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it('po strate prihlásenia (clearAllRecentSearches) zastaraný zoznam z pamäte kľúč znova nevytvorí', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));
    window.localStorage.setItem('searchRecentResults_8', JSON.stringify(historia('Iný účet')));
    window.localStorage.setItem('searchRecentResults', JSON.stringify(historia('Starý kľúč')));

    clearAllRecentSearches();
    writeRecentSearchesIfPresent(7, historia('Nové Meno'));
    writeRecentSearchesIfPresent(8, historia('Nové Meno'));

    // Po zmazaní ostane len počítadlo zmazaní (nález 463), žiadna história.
    expect(Object.keys(window.localStorage)).toEqual(['searchHistoryDeletions']);
  });

  it('zapisuje len do kľúča daného účtu: história iného účtu ostane bez zmeny a chýbajúci kľúč sa nevytvorí', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));
    window.localStorage.setItem('searchRecentResults_8', JSON.stringify(historia('Iný účet')));

    writeRecentSearchesIfPresent(7, historia('Nové Meno'));
    writeRecentSearchesIfPresent(9, historia('Nové Meno'));

    expect(ulozeneMeno(KLUC)).toBe('Nové Meno');
    expect(ulozeneMeno('searchRecentResults_8')).toBe('Iný účet');
    expect(window.localStorage.getItem('searchRecentResults_9')).toBeNull();
    expect(window.localStorage.length).toBe(2);
  });

  it('starý kľúč bez prípony nezmení a kľúč s príponou nevytvorí', () => {
    window.localStorage.setItem('searchRecentResults', JSON.stringify(historia('Starý kľúč')));

    writeRecentSearchesIfPresent(7, historia('Nové Meno'));

    expect(ulozeneMeno('searchRecentResults')).toBe('Starý kľúč');
    expect(window.localStorage.getItem(KLUC)).toBeNull();
  });

  it.each([0, -3, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'neplatné id účtu (%s) nič nezapíše, ani keď existuje kľúč s takým názvom',
    (id) => {
      const kluc = `searchRecentResults_${id}`;
      window.localStorage.setItem(kluc, JSON.stringify(historia('Staré Meno')));

      writeRecentSearchesIfPresent(id, historia('Nové Meno'));

      expect(ulozeneMeno(kluc)).toBe('Staré Meno');
    },
  );

  it('nevyhodí výnimku a pôvodná história ostane, keď úložisko zlyhá pri zápise (plné úložisko)', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Úložisko je plné', 'QuotaExceededError');
    });

    expect(() => writeRecentSearchesIfPresent(7, historia('Nové Meno'))).not.toThrow();
    expect(ulozeneMeno(KLUC)).toBe('Staré Meno');
  });

  it('nevyhodí výnimku a nič nezapíše, keď úložisko zlyhá pri čítaní', () => {
    window.localStorage.setItem(KLUC, JSON.stringify(historia('Staré Meno')));
    const zapis = jest.spyOn(Storage.prototype, 'setItem');
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Úložisko nie je dostupné', 'SecurityError');
    });

    expect(() => writeRecentSearchesIfPresent(7, historia('Nové Meno'))).not.toThrow();
    expect(zapis).not.toHaveBeenCalled();
  });

  it('nevyhodí výnimku, keď je úložisko prehliadača nedostupné', () => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Úložisko nie je dostupné', 'SecurityError');
    });

    expect(() => writeRecentSearchesIfPresent(7, historia('Nové Meno'))).not.toThrow();
  });
});
