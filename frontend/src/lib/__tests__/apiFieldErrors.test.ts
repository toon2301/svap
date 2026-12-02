import { setApiErrorTranslator } from '../apiErrorTranslation';
import {
  fieldErrorCode,
  readFieldErrors,
  responseData,
  translatedDetailMessages,
  translatedErrorText,
  translatedFieldMessages,
} from '../apiFieldErrors';

/**
 * Čítanie chýb polí s prekladom podľa kódu (nález 385, 2. oblasť): obálka validácie prihlásenia a registrácie
 * a zoznam dôvodov pri obnove hesla.
 */

const PREKLADY: Record<string, string> = {
  register_email_taken: 'A user with this email already exists.',
  verify_token_used: 'This token has already been used.',
  invalid_data: 'Invalid data',
  password_too_common: 'This password is too common.',
};

const axiosChyba = (data: unknown) => ({ response: { status: 400, data } });

describe('apiFieldErrors', () => {
  afterEach(() => setApiErrorTranslator(null));

  describe('responseData', () => {
    it('vráti telo odpovede axiosu', () => {
      expect(responseData(axiosChyba({ error: 'x' }))).toEqual({ error: 'x' });
    });

    it.each([
      ['bez odpovede (výpadok siete)', { isAxiosError: true }],
      ['telo je text', { response: { data: '<html>chyba</html>' } }],
      ['telo je zoznam', { response: { data: ['a'] } }],
      ['hodnota null', null],
      ['hodnota undefined', undefined],
    ])('%s dá undefined', (_nazov, chyba) => {
      expect(responseData(chyba)).toBeUndefined();
    });
  });

  describe('readFieldErrors', () => {
    it('číta validation_errors', () => {
      expect(readFieldErrors({ validation_errors: { email: ['a'] }, details: { email: ['b'] } })).toEqual({
        email: ['a'],
      });
    });

    it('bez validation_errors číta details, ak je to slovník', () => {
      expect(readFieldErrors({ details: { email: ['b'] } })).toEqual({ email: ['b'] });
    });

    it('zoznam v details (reset hesla) nie je chyba poľa', () => {
      expect(readFieldErrors({ details: ['Toto heslo je príliš krátke.'] })).toBeUndefined();
    });

    it('odpoveď bez chýb polí dá undefined', () => {
      expect(readFieldErrors({ error: 'x' })).toBeUndefined();
      expect(readFieldErrors(undefined)).toBeUndefined();
    });
  });

  describe('fieldErrorCode', () => {
    const odpoved = { error_codes: { email: ['register_email_taken', 'druhy'], token: 'nie-je-zoznam' } };

    it('vráti kód na danom mieste zoznamu', () => {
      expect(fieldErrorCode(odpoved, 'email', 0)).toBe('register_email_taken');
      expect(fieldErrorCode(odpoved, 'email', 1)).toBe('druhy');
    });

    it('chýbajúci kód, pole alebo zoznam dá undefined', () => {
      expect(fieldErrorCode(odpoved, 'email', 2)).toBeUndefined();
      expect(fieldErrorCode(odpoved, 'username', 0)).toBeUndefined();
      expect(fieldErrorCode(odpoved, 'token', 0)).toBeUndefined();
      expect(fieldErrorCode({}, 'email', 0)).toBeUndefined();
      expect(fieldErrorCode(null, 'email', 0)).toBeUndefined();
    });

    it('kód, ktorý nie je text, sa ignoruje', () => {
      expect(fieldErrorCode({ error_codes: { email: [5] } }, 'email', 0)).toBeUndefined();
    });
  });

  describe('translatedFieldMessages', () => {
    const odpoved = {
      validation_errors: { email: ['Používateľ s týmto emailom už existuje.'], token: ['Token už bol použitý.', 'Druhý.'] },
      error_codes: { email: ['register_email_taken'], token: ['verify_token_used'] },
    };

    it('bez prekladača (slovenčina) vráti texty zo servera', () => {
      expect(translatedFieldMessages(odpoved, 'email')).toEqual(['Používateľ s týmto emailom už existuje.']);
    });

    it('s prekladačom nahradí text prekladom podľa kódu v rovnakom poradí', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(translatedFieldMessages(odpoved, 'email')).toEqual(['A user with this email already exists.']);
      expect(translatedFieldMessages(odpoved, 'token')).toEqual(['This token has already been used.', 'Druhý.']);
    });

    it('kód bez prekladu ponechá text zo servera', () => {
      setApiErrorTranslator(() => undefined);
      expect(translatedFieldMessages(odpoved, 'email')).toEqual(['Používateľ s týmto emailom už existuje.']);
    });

    it('odpoveď bez error_codes (starší server) ponechá texty', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(translatedFieldMessages({ validation_errors: { email: ['Text.'] } }, 'email')).toEqual(['Text.']);
    });

    it('text poľa, ktorý nie je zoznam, sa berie ako jedna chyba', () => {
      expect(translatedFieldMessages({ validation_errors: { email: 'Jedna chyba.' } }, 'email')).toEqual(['Jedna chyba.']);
    });

    it('prázdne a nepísané položky sa vynechajú', () => {
      expect(translatedFieldMessages({ validation_errors: { email: ['', '  ', 7, 'Text.'] } }, 'email')).toEqual(['Text.']);
    });

    it('pole bez chyby alebo odpoveď bez polí dá prázdny zoznam', () => {
      expect(translatedFieldMessages(odpoved, 'username')).toEqual([]);
      expect(translatedFieldMessages({ error: 'x' }, 'email')).toEqual([]);
      expect(translatedFieldMessages(undefined, 'email')).toEqual([]);
    });

    it('kód sa páruje podľa pozície v zozname: vynechaná položka ho neposunie', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      const posunute = {
        validation_errors: { email: ['', 'Používateľ s týmto emailom už existuje.'] },
        error_codes: { email: ['nepouzity', 'register_email_taken'] },
      };
      expect(translatedFieldMessages(posunute, 'email')).toEqual(['A user with this email already exists.']);
    });
  });

  describe('translatedDetailMessages', () => {
    const odpoved = {
      details: ['Toto heslo je používané príliš často.', 'Toto heslo pozostáva iba z číslic.'],
      error_codes: { password: ['password_too_common', 'password_entirely_numeric'] },
    };

    it('preloží len dôvody, pre ktoré je kód v katalógu, ostatné nechá zo servera', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(translatedDetailMessages(odpoved, 'password')).toEqual([
        'This password is too common.',
        'Toto heslo pozostáva iba z číslic.',
      ]);
    });

    it('bez prekladača vráti texty zo servera', () => {
      expect(translatedDetailMessages(odpoved, 'password')).toEqual(odpoved.details);
    });

    it('prázdne a nepísané položky zoznamu dôvodov sa vynechajú', () => {
      const odpoved2 = { details: ['', '  ', 7, 'Dôvod.'], error_codes: { password: ['a', 'b', 'c', 'd'] } };
      expect(translatedDetailMessages(odpoved2, 'password')).toEqual(['Dôvod.']);
    });

    it('details v tvare slovníka alebo chýbajúce dá prázdny zoznam', () => {
      expect(translatedDetailMessages({ details: { email: ['a'] } }, 'password')).toEqual([]);
      expect(translatedDetailMessages({}, 'password')).toEqual([]);
    });
  });

  describe('translatedErrorText', () => {
    it('bez prekladača vráti text servera', () => {
      expect(translatedErrorText({ error: 'Neplatné údaje', error_code: 'invalid_data' })).toBe('Neplatné údaje');
    });

    it('s prekladačom vráti preklad podľa error_code', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(translatedErrorText({ error: 'Neplatné údaje', error_code: 'invalid_data' })).toBe('Invalid data');
    });

    it('neznámy kód ponechá text servera', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(translatedErrorText({ error: 'Text.', error_code: 'neznamy_kod' })).toBe('Text.');
    });

    it('chýbajúci alebo prázdny error dá undefined', () => {
      expect(translatedErrorText({})).toBeUndefined();
      expect(translatedErrorText({ error: '  ' })).toBeUndefined();
      expect(translatedErrorText({ error: 5 })).toBeUndefined();
      expect(translatedErrorText(undefined)).toBeUndefined();
    });
  });
});
