import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { fieldErrorsForForm, registrationErrors } from '../registerErrors';

/**
 * Chyby registrácie pre formulár (nálezy 385 a 392): preklad podľa kódu, chyby bez poľa (CAPTCHA, nezhoda hesiel)
 * vo všeobecnej chybe a zachovaná podoba všeobecnej chyby so stavom a technickým popisom.
 */

const PREKLADY: Record<string, string> = {
  register_email_taken: 'A user with this email already exists.',
  register_passwords_mismatch: 'The passwords do not match.',
  captcha_invalid: 'Invalid CAPTCHA',
  password_too_common: 'This password is too common.',
  invalid_data: 'Invalid data',
};

const t = (kluc: string) =>
  ({
    'auth.registrationError': 'Chyba pri registrácii: ',
    'auth.tooManyRequests': 'Príliš veľa pokusov. Skúste to o chvíľu.',
  })[kluc] ?? kluc;

function odpoved(status: number, data: unknown, message = 'Request failed with status code 400') {
  return { message, response: { status, data } };
}

describe('registerErrors', () => {
  afterEach(() => setApiErrorTranslator(null));

  describe('fieldErrorsForForm', () => {
    it('chyby polí s vlastným miestom vo formulári zostanú pri svojom poli', () => {
      const data = {
        validation_errors: { email: ['Používateľ s týmto emailom už existuje.'], username: ['Používateľské meno je už obsadené.'] },
      };
      expect(fieldErrorsForForm(data)).toEqual({
        email: 'Používateľ s týmto emailom už existuje.',
        username: 'Používateľské meno je už obsadené.',
      });
    });

    it('viac chýb jedného poľa spojí medzerou (heslo: bežné aj číselné)', () => {
      const data = { validation_errors: { password: ['Toto heslo je používané príliš často.', 'Toto heslo pozostáva iba z číslic.'] } };
      expect(fieldErrorsForForm(data)).toEqual({
        password: 'Toto heslo je používané príliš často. Toto heslo pozostáva iba z číslic.',
      });
    });

    it('preloží texty podľa kódov zo servera', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      const data = {
        validation_errors: { email: ['Používateľ s týmto emailom už existuje.'], password: ['Toto heslo je používané príliš často.'] },
        error_codes: { email: ['register_email_taken'], password: ['password_too_common'] },
      };
      expect(fieldErrorsForForm(data)).toEqual({
        email: 'A user with this email already exists.',
        password: 'This password is too common.',
      });
    });

    it('chyba bez poľa (nezhoda hesiel) sa ukáže vo všeobecnej chybe, lebo formulár pre ňu nemá miesto', () => {
      const data = { validation_errors: { non_field_errors: ['Heslá sa nezhodujú.'] } };
      expect(fieldErrorsForForm(data)).toEqual({ general: 'Heslá sa nezhodujú.' });
    });

    it('CAPTCHA a pole bez vstupu vo formulári (web) idú do všeobecnej chyby a preložia sa podľa kódu', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      const data = {
        validation_errors: { non_field_errors: ['Neplatná CAPTCHA'], website: ['Webová stránka nie je platná URL adresa'] },
        error_codes: { non_field_errors: ['captcha_invalid'], website: ['url_invalid'] },
      };
      expect(fieldErrorsForForm(data)).toEqual({ general: 'Invalid CAPTCHA' });
    });

    it('prvá chyba bez vstupu vyhrá, ďalšie sa nezmestia do jedného oznamu', () => {
      const data = { validation_errors: { website: ['Prvá.'], non_field_errors: ['Druhá.'] } };
      expect(fieldErrorsForForm(data)).toEqual({ general: 'Prvá.' });
    });

    it('z viacerých chýb poľa bez vstupu sa do všeobecnej chyby berie prvá', () => {
      const data = { validation_errors: { non_field_errors: ['Prvá.', 'Druhá.'] } };
      expect(fieldErrorsForForm(data)).toEqual({ general: 'Prvá.' });
    });

    it('pole error_codes sa nikdy nezobrazí ako chyba', () => {
      const data = { validation_errors: { error_codes: ['x'], email: ['Text.'] } };
      expect(fieldErrorsForForm(data)).toEqual({ email: 'Text.' });
    });

    it('číta aj `details`, ak chýba validation_errors', () => {
      expect(fieldErrorsForForm({ details: { email: ['Text.'] } })).toEqual({ email: 'Text.' });
    });

    it.each([
      ['odpoveď bez polí', { error: 'Chyba pri vytváraní účtu' }],
      ['prázdny slovník polí', { validation_errors: {} }],
      ['polia bez čitateľného textu', { validation_errors: { email: [] } }],
      ['bez odpovede', undefined],
    ])('%s dá undefined', (_nazov, data) => {
      expect(fieldErrorsForForm(data)).toBeUndefined();
    });
  });

  describe('registrationErrors', () => {
    it('chyby polí majú prednosť pred všeobecnou chybou', () => {
      const chyby = registrationErrors(odpoved(400, { error: 'Neplatné údaje', validation_errors: { email: ['Text.'] } }), t);
      expect(chyby).toEqual({ email: 'Text.' });
    });

    it('všeobecná chyba má podobu ako doteraz: úvod, text servera, stav a technický popis', () => {
      const chyby = registrationErrors(odpoved(400, { error: 'Chyba pri vytváraní účtu', error_code: 'register_failed' }), t);
      expect(chyby).toEqual({
        general: 'Chyba pri registrácii: Chyba pri vytváraní účtu (Status: 400) - Request failed with status code 400',
      });
    });

    it('text servera sa preloží podľa kódu', () => {
      setApiErrorTranslator((kod) => ({ register_failed: 'Error while creating the account' })[kod]);
      const chyby = registrationErrors(odpoved(400, { error: 'Chyba pri vytváraní účtu', error_code: 'register_failed' }), t);
      expect(chyby.general).toBe(
        'Chyba pri registrácii: Error while creating the account (Status: 400) - Request failed with status code 400',
      );
    });

    it('bez `error` sa použije `message` a až potom celé telo odpovede', () => {
      expect(registrationErrors(odpoved(500, { message: 'Zlyhanie služby' }), t).general).toContain('Chyba pri registrácii: Zlyhanie služby (Status: 500)');
      expect(registrationErrors(odpoved(500, { iné: 1 }), t).general).toContain('Chyba pri registrácii: {"iné":1} (Status: 500)');
    });

    it('pri obmedzení počtu pokusov (429) je to text rozhrania, nie text servera', () => {
      const chyby = registrationErrors(
        odpoved(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', code: 'RATE_LIMITED' }, 'Request failed with status code 429'),
        t,
      );
      expect(chyby.general).toBe(
        'Chyba pri registrácii: Príliš veľa pokusov. Skúste to o chvíľu. (Status: 429) - Request failed with status code 429',
      );
    });

    it('aj bez tela odpovede 429 zobrazí pokyn skúsiť registráciu neskôr', () => {
      expect(registrationErrors({ response: { status: 429 } }, t).general).toContain(t('auth.tooManyRequests'));
    });

    it('obmedzenie počtu pokusov (429) má prednosť aj pred chybami polí v odpovedi', () => {
      const chyby = registrationErrors(
        odpoved(429, { error: 'Príliš veľa pokusov.', validation_errors: { email: ['Text.'] } }, 'Request failed with status code 429'),
        t,
      );
      expect(chyby).toEqual({
        general: 'Chyba pri registrácii: Príliš veľa pokusov. Skúste to o chvíľu. (Status: 429) - Request failed with status code 429',
      });
    });

    it('výpadok siete bez odpovede dá úvod a technický popis knižnice', () => {
      const chyby = registrationErrors({ message: 'Network Error', isAxiosError: true }, t);
      expect(chyby).toEqual({ general: 'Chyba pri registrácii:  - Network Error' });
    });

    it('telo odpovede, ktoré je text (nie slovník), sa ukáže ako doteraz', () => {
      const chyby = registrationErrors(odpoved(502, 'Bad Gateway'), t);
      expect(chyby.general).toContain('Chyba pri registrácii: "Bad Gateway" (Status: 502)');
    });
  });
});
