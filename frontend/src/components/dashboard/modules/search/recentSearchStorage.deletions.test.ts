/**
 * Počítadlo zmazaní histórie hľadaní (nález 463): rastie pri strate prihlásenia aj pri odhlásení, aj keď žiadna história
 * nie je, a zoznam načítaný pred zmazaním sa po ňom z pamäte karty už nezapíše.
 */
import {
  clearAllRecentSearches,
  recentSearchDeletions,
  removeRecentSearches,
  writeRecentSearchesIfPresent,
} from './recentSearchStorage';

const historia = (meno: string) => [{ users: [{ id: 9, display_name: meno, is_verified: false }], skills: [] }];

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('strata prihlásenia aj odhlásenie počítadlo zvýšia, aj keď žiadna história nie je', () => {
  const pred = recentSearchDeletions();

  clearAllRecentSearches();
  const poStrate = recentSearchDeletions();
  removeRecentSearches(7);

  expect(new Set([pred, poStrate, recentSearchDeletions()]).size).toBe(3);
});

it('odhlásenie zmaže len históriu daného účtu', () => {
  window.localStorage.setItem('searchRecentResults_7', JSON.stringify(historia('Ja')));
  window.localStorage.setItem('searchRecentResults_8', JSON.stringify(historia('Iný účet')));

  removeRecentSearches(7);

  expect(window.localStorage.getItem('searchRecentResults_7')).toBeNull();
  expect(window.localStorage.getItem('searchRecentResults_8')).not.toBeNull();
});

it.each([null, undefined, 0])('bez známeho účtu (%s) odhlásenie nič nezmaže ani nezapočíta', (id) => {
  window.localStorage.setItem('searchRecentResults_7', JSON.stringify(historia('Ja')));

  removeRecentSearches(id);

  expect(window.localStorage.getItem('searchRecentResults_7')).not.toBeNull();
  expect(recentSearchDeletions()).toBe('');
});

it('po zmazaní sa zoznam načítaný pred ním nezapíše ani do novej histórie', () => {
  window.localStorage.setItem('searchRecentResults_7', JSON.stringify(historia('Staré')));
  const priNacitani = recentSearchDeletions();
  clearAllRecentSearches();
  window.localStorage.setItem('searchRecentResults_7', JSON.stringify(historia('Po prihlásení')));

  writeRecentSearchesIfPresent(7, historia('Zo starej pamäte'), priNacitani);
  expect(window.localStorage.getItem('searchRecentResults_7')).toContain('Po prihlásení');

  writeRecentSearchesIfPresent(7, historia('Aktuálne'), recentSearchDeletions());
  expect(window.localStorage.getItem('searchRecentResults_7')).toContain('Aktuálne');
});

it('nedostupné úložisko počítadlo ani mazanie nezhodí', () => {
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Úložisko nie je dostupné', 'SecurityError');
  });

  expect(recentSearchDeletions()).toBe('');
  expect(() => removeRecentSearches(7)).not.toThrow();
  expect(() => clearAllRecentSearches()).not.toThrow();
});
