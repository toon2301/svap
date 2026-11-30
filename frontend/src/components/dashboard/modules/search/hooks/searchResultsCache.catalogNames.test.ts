import { buildSearchCacheKey, type SearchCacheKeyInput } from './searchResultsCache';

/**
 * Nález 386 (R90): výsledky hľadania pre rovnaký text sa líšia podľa uložených názvov katalógu, ktoré sa k textu pridávajú
 * podľa jazyka rozhrania, preto musia byť súčasťou kľúča vyrovnávacej pamäte. Bez názvov ostáva kľúč presne taký ako predtým.
 */

const BASE: SearchCacheKeyInput = {
  viewerId: 12,
  query: 'loy',
  offerType: 'all',
  onlyMyLocation: false,
  priceMin: '',
  priceMax: '',
  country: 'CZ',
};

describe('kľúč vyrovnávacej pamäte hľadania s názvami katalógu', () => {
  it('bez názvov katalógu je kľúč rovnaký ako bez tohto poľa', () => {
    const bezPola = buildSearchCacheKey(BASE);

    expect(buildSearchCacheKey({ ...BASE, catalogNames: [] })).toBe(bezPola);
    expect(buildSearchCacheKey({ ...BASE, catalogNames: undefined })).toBe(bezPola);
    expect(JSON.parse(bezPola as string)).not.toHaveProperty('catalogNames');
  });

  it('s názvami katalógu je kľúč iný než bez nich, aby sa výsledky z rôznych jazykov nemiešali', () => {
    const bezNazvov = buildSearchCacheKey(BASE);
    const sNazvami = buildSearchCacheKey({ ...BASE, catalogNames: ['Věrnostné programy'] });

    expect(sNazvami).not.toBe(bezNazvov);
    expect(JSON.parse(sNazvami as string).catalogNames).toEqual(['Věrnostné programy']);
  });

  it('rôzne názvy katalógu dajú rôzny kľúč a rovnaké názvy rovnaký kľúč', () => {
    const prvy = buildSearchCacheKey({ ...BASE, catalogNames: ['A', 'B'] });

    expect(buildSearchCacheKey({ ...BASE, catalogNames: ['A', 'B'] })).toBe(prvy);
    expect(buildSearchCacheKey({ ...BASE, catalogNames: ['A', 'C'] })).not.toBe(prvy);
  });
});
