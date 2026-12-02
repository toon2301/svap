import { getApiErrorMessage, getFieldErrorMessage } from './apiError';
import { setApiErrorTranslator, translateApiErrorCode } from './apiErrorTranslation';

/**
 * Preklad kódu chyby so zástupnými znakmi (nález 385, 3. oblasť): text s číslom alebo zoznamom (najväčšia veľkosť
 * fotky) má v katalógu `{max_mb}` a server pošle hodnotu v `error_params`.
 */

const PREKLADY: Record<string, string> = {
  image_too_large: 'The image is too large. The maximum size is {max_mb} MB.',
  image_type_not_allowed: 'Invalid file type. Allowed types: {allowed}.',
  dve_miesta: 'Max {max_mb} MB, spolu {max_mb} MB.',
  bez_znakov: 'The file is too large.',
  zlozene: 'Max {a} a {b}.',
  prototyp: 'Hodnota {constructor} {toString}.',
  dlzka: 'Dĺžka {length}.',
  prvy: 'Prvý {0}.',
};

const axiosChyba = (data: unknown) => ({ response: { status: 400, data } });

describe('translateApiErrorCode so zástupnými znakmi', () => {
  beforeEach(() => setApiErrorTranslator((kod) => PREKLADY[kod]));
  afterEach(() => setApiErrorTranslator(null));

  it('dosadí číslo z parametrov', () => {
    expect(translateApiErrorCode('image_too_large', { max_mb: 5 })).toBe(
      'The image is too large. The maximum size is 5 MB.',
    );
  });

  it('dosadí text z parametrov', () => {
    expect(translateApiErrorCode('image_type_not_allowed', { allowed: '.jpg, .png' })).toBe(
      'Invalid file type. Allowed types: .jpg, .png.',
    );
  });

  it('dosadí hodnotu na všetky výskyty zástupného znaku', () => {
    expect(translateApiErrorCode('dve_miesta', { max_mb: 3 })).toBe('Max 3 MB, spolu 3 MB.');
  });

  it('dosadí viac rôznych zástupných znakov', () => {
    expect(translateApiErrorCode('zlozene', { a: 1, b: 'dva' })).toBe('Max 1 a dva.');
  });

  it('dosadí aj nulu', () => {
    expect(translateApiErrorCode('image_too_large', { max_mb: 0 })).toBe(
      'The image is too large. The maximum size is 0 MB.',
    );
  });

  it('prekladu bez zástupných znakov parametre nevadia ani nechýbajú', () => {
    expect(translateApiErrorCode('bez_znakov')).toBe('The file is too large.');
    expect(translateApiErrorCode('bez_znakov', { max_mb: 5 })).toBe('The file is too large.');
    expect(translateApiErrorCode('bez_znakov', null)).toBe('The file is too large.');
  });

  it.each([
    ['bez parametrov', undefined],
    ['parametre null', null],
    ['prázdne parametre', {}],
    ['parameter s iným názvom', { velkost: 5 }],
    ['zoznam namiesto slovníka', [5]],
    ['text namiesto slovníka', '5'],
    ['číslo namiesto slovníka', 5],
    ['hodnota null', { max_mb: null }],
    ['hodnota nie je číslo', { max_mb: Number.NaN }],
    ['hodnota nekonečná', { max_mb: Number.POSITIVE_INFINITY }],
    ['hodnota je objekt', { max_mb: { a: 1 } }],
    ['hodnota je pravdivostná', { max_mb: true }],
  ])('chýbajúca alebo nepoužiteľná hodnota (%s) preklad nepoužije, aby sa neukázal zástupný znak', (_nazov, params) => {
    expect(translateApiErrorCode('image_too_large', params)).toBeUndefined();
  });

  it('chýbajúca čo i len jedna z viacerých hodnôt preklad nepoužije', () => {
    expect(translateApiErrorCode('zlozene', { a: 1 })).toBeUndefined();
  });

  it('hodnoty z prototypu objektu sa nedosadia', () => {
    expect(translateApiErrorCode('prototyp', {})).toBeUndefined();
  });

  it('zdedená hodnota parametra (z prototypu) sa nedosadí', () => {
    expect(translateApiErrorCode('image_too_large', Object.create({ max_mb: 5 }))).toBeUndefined();
  });

  it.each([
    ['text', 'abc'],
    ['zoznam', [1, 2, 3]],
  ])('%s namiesto slovníka parametrov sa nepoužije ani na zástupný znak, ktorý má aj on (`length`, `0`)', (_nazov, params) => {
    expect(translateApiErrorCode('dlzka', params)).toBeUndefined();
    expect(translateApiErrorCode('prvy', params)).toBeUndefined();
  });

  it('kód bez prekladu v katalógu dá undefined aj s parametrami', () => {
    expect(translateApiErrorCode('neznamy_kod', { max_mb: 5 })).toBeUndefined();
  });

  it('bez prekladača (slovenčina) dá undefined aj s parametrami', () => {
    setApiErrorTranslator(null);
    expect(translateApiErrorCode('image_too_large', { max_mb: 5 })).toBeUndefined();
  });
});

describe('čítanie chýb servera s parametrami', () => {
  beforeEach(() => setApiErrorTranslator((kod) => PREKLADY[kod]));
  afterEach(() => setApiErrorTranslator(null));

  const chyba = (extra: Record<string, unknown> = {}) =>
    axiosChyba({
      error: 'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
      error_code: 'image_too_large',
      error_params: { max_mb: 5 },
      ...extra,
    });

  it('getApiErrorMessage ukáže preklad s dosadenou veľkosťou', () => {
    expect(getApiErrorMessage(chyba(), 'zaloha')).toBe('The image is too large. The maximum size is 5 MB.');
  });

  it('getApiErrorMessage pri chýbajúcich parametroch ukáže text zo servera', () => {
    expect(getApiErrorMessage(chyba({ error_params: undefined }), 'zaloha')).toBe(
      'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
    );
  });

  it('getApiErrorMessage bez prekladača ukáže text zo servera', () => {
    setApiErrorTranslator(null);
    expect(getApiErrorMessage(chyba(), 'zaloha')).toBe('Obrázok je príliš veľký. Maximálna veľkosť je 5MB.');
  });

  it('getFieldErrorMessage ukáže preklad s dosadenou veľkosťou', () => {
    expect(getFieldErrorMessage(chyba(), 'zaloha')).toBe('The image is too large. The maximum size is 5 MB.');
  });

  it('getFieldErrorMessage pri chýbajúcich parametroch ukáže text zo servera', () => {
    expect(getFieldErrorMessage(chyba({ error_params: null }), 'zaloha')).toBe(
      'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
    );
  });
});
