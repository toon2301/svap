import cs from '../../messages/cs.json';
import en from '../../messages/en.json';
import sk from '../../messages/sk.json';
import {
  GOOGLE_OAUTH_ERROR_CODES,
  googleOAuthPopupErrorText,
  knownGoogleOAuthErrorCode,
} from './googleOAuthErrors';

/**
 * Hlásenie `OAUTH_ERROR` z okna callbacku (nález 401): okno callbacku v novej karte jazyk ešte nepozná, preto pošle kód a
 * text zostaví okno prihlásenia, ktoré hlásenie prijalo. Staršie hlásenie bez `error_code` (E2E testy, staršie okno) ukáže
 * text z poľa `error`.
 */

type Katalog = { apiErrors: Record<string, string>; auth: Record<string, string> };

/** Prekladač ako v aplikácii: hodnota z katalógu, inak `fallback`, inak samotný kľúč. */
const prekladac = (katalog: Katalog) => (key: string, fallback?: string): string => {
  const [oblast, kluc] = key.split('.');
  const hodnota = (katalog as unknown as Record<string, Record<string, string>>)[oblast]?.[kluc];
  return typeof hodnota === 'string' ? hodnota : (fallback ?? key);
};

const tEn = prekladac(en as unknown as Katalog);
const tCs = prekladac(cs as unknown as Katalog);
const tSk = prekladac(sk as unknown as Katalog);

describe('knownGoogleOAuthErrorCode', () => {
  it.each(GOOGLE_OAUTH_ERROR_CODES)('známy kód %s vráti nezmenený', (kod) => {
    expect(knownGoogleOAuthErrorCode(kod)).toBe(kod);
  });

  it.each([
    ['chýbajúca hodnota', undefined],
    ['null', null],
    ['prázdny text', ''],
    ['iná veľkosť písmen', 'NO_CODE'],
    ['kód s medzerou', 'no_code '],
    ['kľúč katalógu', 'apiErrors.no_code'],
    ['vlastnosť prototypu', '__proto__'],
    ['názov funkcie objektu', 'toString'],
    ['číslo', 42],
    ['objekt', { code: 'no_code' }],
    ['zoznam', ['no_code']],
    ['cudzí text', 'Vaše heslo je 1234'],
  ])('neznáma hodnota (%s) dá null', (_nazov, hodnota) => {
    expect(knownGoogleOAuthErrorCode(hodnota)).toBeNull();
  });
});

describe('googleOAuthPopupErrorText', () => {
  it.each(GOOGLE_OAUTH_ERROR_CODES)('známy kód %s sa preloží do jazyka okna a text z hlásenia sa ignoruje', (kod) => {
    const sprava = { error: 'Text z okna callbacku, ktoré jazyk ešte nepoznalo', error_code: kod };

    expect(googleOAuthPopupErrorText(sprava, tEn)).toBe(en.apiErrors[kod]);
    expect(googleOAuthPopupErrorText(sprava, tCs)).toBe(cs.apiErrors[kod]);
    expect(googleOAuthPopupErrorText(sprava, tSk)).toBe(sk.apiErrors[kod]);
  });

  it('kód null (neznáma hodnota v adrese) dá všeobecný text v jazyku okna a text z hlásenia sa ignoruje', () => {
    const sprava = { error: 'OAuth prihlásenie zlyhalo', error_code: null };

    expect(googleOAuthPopupErrorText(sprava, tEn)).toBe(en.auth.oauthLoginFailed);
    expect(googleOAuthPopupErrorText(sprava, tCs)).toBe(cs.auth.oauthLoginFailed);
  });

  it.each(['nieco_ine', 'NO_CODE', '', '__proto__', 'apiErrors.no_code'])(
    'neznámy kód „%s“ v hlásení dá všeobecný text a nikdy samotný kód',
    (kod) => {
      const text = googleOAuthPopupErrorText({ error_code: kod, error: 'x' }, tEn);

      expect(text).toBe(en.auth.oauthLoginFailed);
    },
  );

  it('známy kód bez prekladu v katalógu dá všeobecný text', () => {
    const prazdny = prekladac({ apiErrors: {}, auth: en.auth });

    expect(googleOAuthPopupErrorText({ error_code: 'no_email' }, prazdny)).toBe(en.auth.oauthLoginFailed);
  });

  it('staršie hlásenie bez kódu ukáže text z poľa error', () => {
    expect(googleOAuthPopupErrorText({ error: 'Controlled OAuth rejection' }, tEn)).toBe('Controlled OAuth rejection');
  });

  it.each([
    ['chýbajúci text', {}],
    ['prázdny text', { error: '' }],
    ['text null', { error: null }],
    ['text nie je reťazec', { error: 0 }],
    ['text je objekt', { error: { detail: 'nie je text' } }],
  ])('staršie hlásenie bez kódu a s použiteľným textom (%s) dá všeobecnú chybu prihlásenia cez Google', (_nazov, sprava) => {
    expect(googleOAuthPopupErrorText(sprava, tEn)).toBe(en.auth.googleLoginFailed);
  });

  it.each([
    ['číslo', 7],
    ['objekt', { code: 'no_code' }],
    ['zoznam', ['no_code']],
    ['pravdivostná hodnota', true],
  ])('kód nesprávneho typu (%s) sa berie ako chýbajúci a použije sa text z poľa error', (_nazov, kod) => {
    expect(googleOAuthPopupErrorText({ error: 'Text z hlásenia', error_code: kod }, tEn)).toBe('Text z hlásenia');
  });
});
