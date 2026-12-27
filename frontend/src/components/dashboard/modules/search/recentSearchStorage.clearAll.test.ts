import { clearAllRecentSearches } from './recentSearchStorage';

const HISTORIA = JSON.stringify([
  { users: [{ id: 9, display_name: 'Syntetický používateľ' }], skills: [] },
]);

function kluceHistorie(): string[] {
  return Object.keys(window.localStorage).filter(
    (kluc) => kluc === 'searchRecentResults' || kluc.startsWith('searchRecentResults_'),
  );
}

describe('clearAllRecentSearches', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('zmaže históriu všetkých účtov aj starý kľúč bez prípony', () => {
    window.localStorage.setItem('searchRecentResults_3', HISTORIA);
    window.localStorage.setItem('searchRecentResults_42', HISTORIA);
    window.localStorage.setItem('searchRecentResults', HISTORIA);

    clearAllRecentSearches();

    expect(kluceHistorie()).toEqual([]);
    // Po zmazaní ostane len počítadlo zmazaní (nález 463), žiadna história.
    expect(Object.keys(window.localStorage)).toEqual(['searchHistoryDeletions']);
  });

  it('nechá nesúvisiace kľúče a kľúče s podobným názvom', () => {
    window.localStorage.setItem('searchRecentResults_3', HISTORIA);
    window.localStorage.setItem('activeModule', 'home');
    window.localStorage.setItem('appLocale', 'sk');
    window.localStorage.setItem('svaply:seen-badge:search:3', '5');
    window.localStorage.setItem('searchRecentResultsExtra', 'x');
    window.localStorage.setItem('mojSearchRecentResults_3', 'x');

    clearAllRecentSearches();

    expect(window.localStorage.getItem('searchRecentResults_3')).toBeNull();
    expect(Object.keys(window.localStorage).sort()).toEqual([
      'activeModule',
      'appLocale',
      'mojSearchRecentResults_3',
      'searchHistoryDeletions',
      'searchRecentResultsExtra',
      'svaply:seen-badge:search:3',
    ]);
  });

  it('zmaže aj viac kľúčov idúcich po sebe, mazanie nepreskočí žiadny', () => {
    for (let id = 1; id <= 8; id += 1) {
      window.localStorage.setItem(`searchRecentResults_${id}`, HISTORIA);
    }

    clearAllRecentSearches();

    expect(kluceHistorie()).toEqual([]);
  });

  it('nevyhodí výnimku a nič nezmaže, keď je úložisko prázdne', () => {
    expect(() => clearAllRecentSearches()).not.toThrow();
    // Po zmazaní ostane len počítadlo zmazaní (nález 463), žiadna história.
    expect(Object.keys(window.localStorage)).toEqual(['searchHistoryDeletions']);
  });

  it('jeden neodstrániteľný kľúč nezastaví mazanie ostatných', () => {
    window.localStorage.setItem('searchRecentResults_1', HISTORIA);
    window.localStorage.setItem('searchRecentResults_2', HISTORIA);
    window.localStorage.setItem('searchRecentResults_3', HISTORIA);
    window.localStorage.setItem('searchRecentResults', HISTORIA);

    const povodne = Storage.prototype.removeItem;
    let prvyPokus = true;
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(function (
      this: Storage,
      kluc: string,
    ) {
      if (prvyPokus) {
        prvyPokus = false;
        throw new DOMException('Úložisko nie je dostupné', 'SecurityError');
      }
      povodne.call(this, kluc);
    });

    expect(() => clearAllRecentSearches()).not.toThrow();

    // Zlyhalo mazanie jedného kľúča, zvyšné tri sa zmazali.
    expect(kluceHistorie()).toHaveLength(1);
  });

  it('preskočí neplatný (prázdny) názov kľúča a zmaže ostatné', () => {
    window.localStorage.setItem('searchRecentResults_1', HISTORIA);
    window.localStorage.setItem('searchRecentResults_2', HISTORIA);
    window.localStorage.setItem('searchRecentResults_3', HISTORIA);

    const povodne = Storage.prototype.key;
    jest.spyOn(Storage.prototype, 'key').mockImplementation(function (this: Storage, index: number) {
      return index === 0 ? null : povodne.call(this, index);
    });

    expect(() => clearAllRecentSearches()).not.toThrow();

    // Skrytý kľúč na indexe 0 sa nezmaže, ostatné dva áno.
    expect(kluceHistorie()).toHaveLength(1);
  });

  it('nevyhodí výnimku, keď je úložisko prehliadača nedostupné', () => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Úložisko nie je dostupné', 'SecurityError');
    });

    expect(() => clearAllRecentSearches()).not.toThrow();
  });

  it('nevyhodí výnimku, keď úložisko zlyhá pri čítaní zoznamu kľúčov', () => {
    window.localStorage.setItem('searchRecentResults_3', HISTORIA);
    jest.spyOn(Storage.prototype, 'key').mockImplementation(() => {
      throw new DOMException('Úložisko nie je dostupné', 'SecurityError');
    });

    expect(() => clearAllRecentSearches()).not.toThrow();
  });
});
