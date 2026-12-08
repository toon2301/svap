/**
 * `getServerErrorText` a `translateApiErrorCodeWith` (nález 385, časť 5E): text z poľa `error` odpovede servera,
 * preložený podľa `error_code` v jazyku rozhrania. Preklady sa berú zo skutočných katalógov `messages/*.json`, nie z
 * vymyslených textov, takže test zlyhá, keď kód v katalógu chýba alebo má iný zástupný znak.
 */

import { getServerErrorText } from '../apiError';
import { setApiErrorTranslator, translateApiErrorCodeWith } from '../apiErrorTranslation';
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

type Katalog = { apiErrors: Record<string, string> };
const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

/** Kódy časti 5E s textom, ktorý server posiela po slovensky (u `search_query_too_long` s číslom 100). */
const KODY_5E: Array<[string, number, string]> = [
  ['user_not_found', 404, 'Používateľ nebol nájdený.'],
  ['favorite_own_profile', 400, 'Nemôžeš si pridať vlastný profil do obľúbených.'],
  ['favorite_type_unsupported', 400, 'Medzi obľúbené sa dajú pridať iba používatelia.'],
  ['profile_like_own', 400, 'Nemôžeš označiť vlastný profil ako páči sa mi.'],
  ['search_query_too_long', 400, 'Hľadaný výraz môže mať najviac 100 znakov.'],
  ['search_parameter_invalid', 400, 'Neplatný parameter vyhľadávania.'],
  ['server_error', 500, 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.'],
];

/** Prekladač ako ho registruje `LanguageProvider` (slovenčina ho nemá, text ostáva zo servera). */
function zaregistrujJazyk(jazyk: string) {
  setApiErrorTranslator(jazyk === 'sk' ? null : (kod) => KATALOGY[jazyk].apiErrors[kod]);
}

/** Chyba axiosu s odpoveďou servera. */
function chyba(status: number, data: unknown) {
  return { response: { status, data } };
}

/** Telo odpovede servera: text, kód a pri vyhľadávaní aj `error_params`. */
function telo(kod: string, text: string) {
  return kod === 'search_query_too_long'
    ? { error: text, error_code: kod, error_params: { max: 100 } }
    : { error: text, error_code: kod };
}

afterEach(() => setApiErrorTranslator(null));

describe('getServerErrorText: preklad kódov časti 5E v každom jazyku', () => {
  describe.each(JAZYKY)('jazyk %s', (jazyk) => {
    it.each(KODY_5E)('kód %s: preklad z katalógu, v slovenčine text zo servera', (kod, status, text) => {
      zaregistrujJazyk(jazyk);
      const ocakavany = jazyk === 'sk' ? text : KATALOGY[jazyk].apiErrors[kod].replace('{max}', '100');

      expect(getServerErrorText(chyba(status, telo(kod, text)))).toBe(ocakavany);
    });
  });

  it('slovenský katalóg dáva po dosadení čísla presne text, ktorý posiela server', () => {
    for (const [kod, , text] of KODY_5E) {
      expect(sk.apiErrors[kod as keyof typeof sk.apiErrors].replace('{max}', '100')).toBe(text);
    }
  });
});

describe('getServerErrorText: text bez prekladu a chyby bez textu', () => {
  beforeEach(() => zaregistrujJazyk('en'));

  it('neznámy kód aj kód v nesprávnom tvare nechá text zo servera', () => {
    expect(getServerErrorText(chyba(400, { error: 'Text servera', error_code: 'taky_kod_neexistuje' }))).toBe('Text servera');
    expect(getServerErrorText(chyba(400, { error: 'Text servera', error_code: 'user.not_found' }))).toBe('Text servera');
    expect(getServerErrorText(chyba(400, { error: 'Text servera', error_code: 17 }))).toBe('Text servera');
  });

  it('text bez kódu ostane tak, ako prišiel', () => {
    expect(getServerErrorText(chyba(400, { error: 'Text servera' }))).toBe('Text servera');
  });

  it('preklad s číslom bez `error_params` sa nepoužije: ostane text zo servera, nie text so zástupným znakom', () => {
    const odpoved = { error: 'Hľadaný výraz môže mať najviac 100 znakov.', error_code: 'search_query_too_long' };

    expect(getServerErrorText(chyba(400, odpoved))).toBe(odpoved.error);
    expect(getServerErrorText(chyba(400, { ...odpoved, error_params: { max: null } }))).toBe(odpoved.error);
  });

  it('bez použiteľného `error` vráti undefined, aj keď server poslal `detail`, `message` alebo kód', () => {
    for (const data of [
      { detail: 'Authentication credentials were not provided.' },
      { message: 'Správa servera.' },
      { error: '   ', error_code: 'user_not_found' },
      { error: 17, error_code: 'user_not_found' },
      { error_code: 'user_not_found' },
      '<html>502 Bad Gateway</html>',
      '',
      null,
      undefined,
    ]) {
      expect(getServerErrorText(chyba(502, data))).toBeUndefined();
    }
  });

  it('chyba bez odpovede servera nikdy nedá správu knižnice', () => {
    expect(getServerErrorText({ code: 'ERR_NETWORK', message: 'Network Error' })).toBeUndefined();
    expect(getServerErrorText(new Error('Vlastná správa'))).toBeUndefined();
    expect(getServerErrorText(null)).toBeUndefined();
    expect(getServerErrorText(undefined)).toBeUndefined();
  });

  it('bez zaregistrovaného prekladača (slovenčina, test bez providera) ostane text zo servera', () => {
    setApiErrorTranslator(null);

    expect(getServerErrorText(chyba(404, telo('user_not_found', 'Používateľ nebol nájdený.')))).toBe(
      'Používateľ nebol nájdený.',
    );
  });
});

describe('translateApiErrorCodeWith', () => {
  const slovnik = (kod: string) => KATALOGY.de.apiErrors[kod];

  it('preloží kód zadaným prekladačom a dosadí parametre', () => {
    expect(translateApiErrorCodeWith(slovnik, 'user_not_found')).toBe('Nutzer wurde nicht gefunden.');
    expect(translateApiErrorCodeWith(slovnik, 'search_query_too_long', { max: 100 })).toBe(
      'Der Suchbegriff darf höchstens 100 Zeichen lang sein.',
    );
  });

  it('nepoužije zaregistrovaný prekladač: platí len ten zadaný', () => {
    zaregistrujJazyk('en');

    expect(translateApiErrorCodeWith(slovnik, 'user_not_found')).toBe('Nutzer wurde nicht gefunden.');
  });

  it('bez prekladača, s neznámym kódom, s kódom v zlom tvare, s prázdnym prekladom aj s výnimkou vráti undefined', () => {
    expect(translateApiErrorCodeWith(null, 'user_not_found')).toBeUndefined();
    expect(translateApiErrorCodeWith(slovnik, 'taky_kod_neexistuje')).toBeUndefined();
    expect(translateApiErrorCodeWith(slovnik, 'User.NotFound')).toBeUndefined();
    expect(translateApiErrorCodeWith(() => '   ', 'user_not_found')).toBeUndefined();
    expect(
      translateApiErrorCodeWith(() => {
        throw new Error('zlyhanie');
      }, 'user_not_found'),
    ).toBeUndefined();
  });
});
