import cs from '../../messages/cs.json';
import de from '../../messages/de.json';
import en from '../../messages/en.json';
import hu from '../../messages/hu.json';
import pl from '../../messages/pl.json';
import sk from '../../messages/sk.json';
import { GOOGLE_OAUTH_ERROR_CODES, googleOAuthErrorMessage, isGoogleOAuthErrorCode } from './googleOAuthErrors';

/**
 * Chyby prihlásenia cez Google (nález 395): okno callbacku dostane od backendu `?error=<kód>`. Tu je zoznam kódov,
 * ich preklady vo všetkých jazykoch a pravidlo, že neznáma hodnota z adresy sa nikdy nevypíše tak, ako je.
 */

const KATALOGY: Record<string, { apiErrors: Record<string, string>; auth: Record<string, string> }> = {
  sk,
  cs,
  pl,
  en,
  de,
  hu,
};
const JAZYKY = Object.keys(KATALOGY);

/** Prekladač ako v aplikácii: hodnota z katalógu, inak `fallback`, inak samotný kľúč. */
function prekladac(jazyk: string) {
  return (key: string, fallback?: string): string => {
    const [oblast, kluc] = key.split('.');
    const hodnota = (KATALOGY[jazyk] as unknown as Record<string, Record<string, string>>)[oblast]?.[kluc];
    return typeof hodnota === 'string' ? hodnota : (fallback ?? key);
  };
}

describe('zoznam kódov chýb prihlásenia cez Google', () => {
  it('obsahuje osem kódov, ktoré posiela backend, bez duplicít a v tvare kódu', () => {
    expect([...GOOGLE_OAUTH_ERROR_CODES].sort()).toEqual(
      [
        'google_credentials_not_configured',
        'invalid_state',
        'no_access_token',
        'no_code',
        'no_email',
        'oauth_failed',
        'token_exchange_failed',
        'user_info_failed',
      ].sort(),
    );
    expect(new Set(GOOGLE_OAUTH_ERROR_CODES).size).toBe(GOOGLE_OAUTH_ERROR_CODES.length);
    for (const kod of GOOGLE_OAUTH_ERROR_CODES) expect(kod).toMatch(/^[a-z][a-z0-9_]*$/);
  });

  it.each(JAZYKY)('jazyk %s má preklad každého kódu ako neprázdny text s ukončujúcou bodkou', (jazyk) => {
    for (const kod of GOOGLE_OAUTH_ERROR_CODES) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      expect({ kod, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jeText: true });
      expect({ kod, bodka: /[.。]$/.test(text) }).toEqual({ kod, bodka: true });
    }
  });

  it.each(JAZYKY)('jazyk %s: text chyby neobsahuje interný názov kódu ani slovo „OAuth“', (jazyk) => {
    for (const kod of GOOGLE_OAUTH_ERROR_CODES) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      expect({ kod, text: text.includes(kod) }).toEqual({ kod, text: false });
      expect({ kod, oauth: /oauth/i.test(text) }).toEqual({ kod, oauth: false });
    }
  });

  it('slovenské texty hovoria, čo sa stalo a čo má používateľ urobiť', () => {
    expect(sk.apiErrors.no_code).toBe('Prihlásenie cez Google bolo zrušené alebo sa nedokončilo. Skúste to prosím znova.');
    expect(sk.apiErrors.invalid_state).toBe('Prihlásenie cez Google vypršalo alebo sa ho nepodarilo overiť. Skúste to prosím znova.');
    expect(sk.apiErrors.google_credentials_not_configured).toBe('Prihlásenie cez Google momentálne nie je dostupné. Skúste to prosím neskôr.');
    expect(sk.apiErrors.no_email).toContain('Skúste iný účet Google.');
  });

  it('chyby, ktorým pomôže len nové prihlásenie, majú rovnaký všeobecný text', () => {
    for (const jazyk of JAZYKY) {
      const a = KATALOGY[jazyk].apiErrors;
      expect(new Set([a.token_exchange_failed, a.no_access_token, a.oauth_failed]).size).toBe(1);
    }
  });
});

describe('isGoogleOAuthErrorCode', () => {
  it.each([...GOOGLE_OAUTH_ERROR_CODES])('kód %s je známy', (kod) => {
    expect(isGoogleOAuthErrorCode(kod)).toBe(true);
  });

  it.each([
    'access_denied',
    '',
    ' no_code',
    'no_code ',
    'NO_CODE',
    'apiErrors.no_code',
    '__proto__',
    'constructor',
    'toString',
    'hasOwnProperty',
    '<script>alert(1)</script>',
  ])('hodnota „%s“ nie je známy kód', (hodnota) => {
    expect(isGoogleOAuthErrorCode(hodnota)).toBe(false);
  });

  it.each([null, undefined, 0, 1, true, {}, [], ['no_code'], { toString: () => 'no_code' }])(
    'hodnota, ktorá nie je text (%p), nie je známy kód',
    (hodnota) => {
      expect(isGoogleOAuthErrorCode(hodnota)).toBe(false);
    },
  );
});

describe('googleOAuthErrorMessage', () => {
  it.each(JAZYKY)('známy kód dá preklad v jazyku %s', (jazyk) => {
    const t = prekladac(jazyk);
    for (const kod of GOOGLE_OAUTH_ERROR_CODES) {
      expect(googleOAuthErrorMessage(kod, t)).toBe(KATALOGY[jazyk].apiErrors[kod]);
    }
  });

  it.each(JAZYKY)('neznáma hodnota v jazyku %s dá všeobecný text a nie hodnotu z adresy', (jazyk) => {
    const t = prekladac(jazyk);
    const vseobecny = KATALOGY[jazyk].auth.oauthLoginFailed;
    for (const hodnota of ['access_denied', 'NO_CODE', '__proto__', 'constructor', '<b>cudzí text</b>']) {
      const text = googleOAuthErrorMessage(hodnota, t);
      expect(text).toBe(vseobecny);
      expect(text).not.toContain(hodnota);
    }
  });

  it('chýbajúca hodnota (null, undefined, prázdny text) dá všeobecný text', () => {
    const t = prekladac('sk');
    for (const hodnota of [null, undefined, '', 5, {}]) {
      expect(googleOAuthErrorMessage(hodnota, t)).toBe(sk.auth.oauthLoginFailed);
    }
  });

  it('známy kód bez prekladu v katalógu dá všeobecný text, nie kľúč', () => {
    const bezPrekladu = (key: string, fallback?: string) => (key === 'auth.oauthLoginFailed' ? 'Všeobecná chyba' : (fallback ?? key));
    expect(googleOAuthErrorMessage('no_email', bezPrekladu)).toBe('Všeobecná chyba');
  });

  it('prázdny preklad (len medzery) dá všeobecný text', () => {
    const prazdny = (key: string) => (key === 'auth.oauthLoginFailed' ? 'Všeobecná chyba' : '   ');
    expect(googleOAuthErrorMessage('no_code', prazdny)).toBe('Všeobecná chyba');
  });

  it('hľadá preklad pod kľúčom apiErrors.<kód>', () => {
    const t = jest.fn((key: string, fallback?: string) => fallback ?? key);
    googleOAuthErrorMessage('invalid_state', t);
    expect(t).toHaveBeenCalledWith('apiErrors.invalid_state', '');
  });
});
