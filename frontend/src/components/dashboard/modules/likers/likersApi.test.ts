/**
 * Čítanie zoznamu ľudí, čo dali lajk ponuke, položke portfólia alebo profilu (nález 262, krok A1): tri adresy, veľkosť
 * stránky a pokračovanie cez adresu kurzora, ošetrenie neplatného `id` a tvaru odpovede, zachovanie chyby servera.
 * Skrývanie súkromných, neaktívnych a blokovaných účtov robí server (backendové testy `test_likers_*`), klient nič
 * nefiltruje, preto sa tu overuje, že sa odpoveď vráti bez zmeny.
 */
import { api } from '@/lib/api';
import { isLikersNotFound, likersEndpoint, listLikers, type LikersSource } from './likersApi';

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: jest.fn() },
  endpoints: {},
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

const mockGet = api.get as jest.Mock;

const liker = (id: number, slug: string) => ({
  id,
  display_name: `Používateľ ${id}`,
  slug,
  user_type: 'individual',
  avatar_url: null,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockResolvedValue({ data: { results: [], next: null, previous: null } });
});

describe('likersEndpoint', () => {
  it.each<[string, LikersSource, string]>([
    ['ponuka a dopyt', { kind: 'offer', id: 5 }, '/auth/skills/5/likes/'],
    ['položka portfólia', { kind: 'portfolio', id: 7 }, '/auth/portfolio/7/likes/'],
    ['profil používateľa', { kind: 'profile', id: 9 }, '/auth/dashboard/users/9/profile/likes/'],
  ])('%s má svoju adresu zoznamu lajkujúcich', (_nazov, zdroj, adresa) => {
    expect(likersEndpoint(zdroj)).toBe(adresa);
  });

  it.each([0, -3, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'neplatné id %p vyhodí chybu, nevznikne adresa',
    (id) => {
      expect(() => likersEndpoint({ kind: 'offer', id })).toThrow('Invalid likers source id.');
    },
  );
});

describe('listLikers', () => {
  it('prvá stránka pošle veľkosť stránky v adrese zdroja', async () => {
    await listLikers({ kind: 'portfolio', id: 7 }, { pageSize: 20 });

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/auth/portfolio/7/likes/?page_size=20');
  });

  it('bez veľkosti stránky použije čistú adresu zdroja', async () => {
    await listLikers({ kind: 'profile', id: 9 });

    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/9/profile/likes/');
  });

  it('pokračovanie prejde na relatívnu cestu z adresy kurzora a veľkosť stránky už nepridáva', async () => {
    await listLikers(
      { kind: 'offer', id: 5 },
      { pageSize: 20, cursorUrl: 'http://localhost/api/auth/skills/5/likes/?cursor=abc&page_size=20' },
    );

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/auth/skills/5/likes/?cursor=abc&page_size=20');
  });

  it('vráti ľudí v poradí zo servera bez filtrovania a bez zmeny', async () => {
    const ludia = [liker(30, 'tretia'), liker(10, 'prva'), liker(20, 'druha')];
    mockGet.mockResolvedValue({
      data: { results: ludia, next: 'http://localhost/api/auth/skills/5/likes/?cursor=x', previous: null },
    });

    const stranka = await listLikers({ kind: 'offer', id: 5 }, { pageSize: 20 });

    expect(stranka.results).toEqual(ludia);
    expect(stranka.next).toBe('http://localhost/api/auth/skills/5/likes/?cursor=x');
    expect(stranka.previous).toBeNull();
  });

  it.each([
    ['prázdne telo odpovede', undefined],
    ['telo bez zoznamu', {}],
    ['zoznam, ktorý nie je pole', { results: 'nie pole', next: 5, previous: false }],
  ])('%s sa zmení na prázdnu stránku bez pádu', async (_nazov, telo) => {
    mockGet.mockResolvedValue({ data: telo });

    await expect(listLikers({ kind: 'offer', id: 5 })).resolves.toEqual({
      results: [],
      next: null,
      previous: null,
    });
  });

  it('neplatné id zdroja nevolá server', async () => {
    await expect(listLikers({ kind: 'offer', id: 0 }, { pageSize: 20 })).rejects.toThrow(
      'Invalid likers source id.',
    );

    expect(mockGet).not.toHaveBeenCalled();
  });

  it('chybu servera pošle ďalej so zachovaným stavovým kódom', async () => {
    const chyba = { response: { status: 404, data: { error: 'Ponuka nebola najdena' } } };
    mockGet.mockRejectedValue(chyba);

    await expect(listLikers({ kind: 'offer', id: 5 }, { pageSize: 20 })).rejects.toBe(chyba);
  });
});

describe('isLikersNotFound', () => {
  it('stav 404 je zoznam, ktorý divák nesmie vidieť', () => {
    expect(isLikersNotFound({ response: { status: 404 } })).toBe(true);
  });

  it.each([
    ['401 pri neplatnej relácii', { response: { status: 401 } }],
    ['500 zo servera', { response: { status: 500 } }],
    ['429 pri obmedzení počtu požiadaviek', { response: { status: 429 } }],
    ['výpadok siete bez odpovede', { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' }],
    ['obyčajná chyba', new Error('zlyhalo')],
    ['null', null],
    ['undefined', undefined],
  ])('%s nie je 404', (_nazov, chyba) => {
    expect(isLikersNotFound(chyba)).toBe(false);
  });
});
