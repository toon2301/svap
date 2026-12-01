import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { classifyLoginError } from '../loginErrors';

/**
 * Čo ukáže prihlásenie po chybe servera (nález 385, 2. oblasť): neoverený účet sa pozná podľa kódu, nie podľa
 * slovenského textu, a všetky texty sa prekladajú podľa kódu zo servera.
 */

const PREKLADY: Record<string, string> = {
  login_invalid_credentials: 'Invalid login credentials.',
  login_failed: 'Invalid login credentials',
  login_account_locked: 'Your account is temporarily locked because of multiple failed attempts. Please try again later.',
  login_account_not_verified: 'Your account is not verified. Check your email and click the verification link.',
};

const t = (kluc: string, vychodzi?: string) => vychodzi ?? kluc;

const axiosChyba = (status: number, data: unknown) => ({ response: { status, data } });

const NEOVERENY_TEXT = 'Účet nie je overený. Skontrolujte si email a kliknite na verifikačný odkaz.';

describe('classifyLoginError', () => {
  afterEach(() => setApiErrorTranslator(null));

  describe('neoverený účet', () => {
    it('pozná sa podľa kódu aj po preklade textu do iného jazyka', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      const chyba = axiosChyba(400, {
        error: 'Neplatné prihlasovacie údaje',
        error_code: 'login_failed',
        validation_errors: { non_field_errors: ['Text, ktorý už neobsahuje slovenskú vetu'] },
        error_codes: { non_field_errors: ['login_account_not_verified'] },
      });
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'unverified' });
    });

    it('záloha: starší server bez kódov sa pozná podľa slovenského textu', () => {
      const chyba = axiosChyba(400, { validation_errors: { non_field_errors: [NEOVERENY_TEXT] } });
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'unverified' });
    });

    it('záloha: aj text s výzvou „Skontrolujte si email“', () => {
      const chyba = axiosChyba(400, { details: { non_field_errors: ['Skontrolujte si email.'] } });
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'unverified' });
    });

    it('chyba s textom priamo v `error` a kódom neoverenia sa tiež pozná', () => {
      expect(classifyLoginError(axiosChyba(400, { error: 'Iný text', error_code: 'login_account_not_verified' }), t)).toEqual({
        kind: 'unverified',
      });
      expect(classifyLoginError(axiosChyba(400, { error: NEOVERENY_TEXT }), t)).toEqual({ kind: 'unverified' });
    });
  });

  describe('nesprávne údaje', () => {
    const chyba = axiosChyba(400, {
      error: 'Neplatné prihlasovacie údaje',
      error_code: 'login_failed',
      validation_errors: { non_field_errors: ['Neplatné prihlasovacie údaje.'] },
      error_codes: { non_field_errors: ['login_invalid_credentials'] },
    });

    it('v slovenčine ukáže text zo servera', () => {
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'general', message: 'Neplatné prihlasovacie údaje.' });
    });

    it('v inom jazyku ukáže preklad podľa kódu chyby bez poľa', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'general', message: 'Invalid login credentials.' });
    });

    it('bez chýb bez poľa použije `error` z odpovede (preložený podľa kódu)', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      const bezPola = axiosChyba(400, { error: 'Neplatné prihlasovacie údaje', error_code: 'login_failed', validation_errors: {} });
      expect(classifyLoginError(bezPola, t)).toEqual({ kind: 'general', message: 'Invalid login credentials' });
    });

    it('bez textu servera použije text rozhrania „neplatné prihlasovacie údaje“', () => {
      expect(classifyLoginError(axiosChyba(400, { validation_errors: {} }), t)).toEqual({
        kind: 'general',
        message: 'auth.invalidCredentials',
      });
      expect(classifyLoginError(axiosChyba(400, {}), t)).toEqual({ kind: 'general', message: 'auth.invalidCredentials' });
      expect(classifyLoginError({ isAxiosError: true }, t)).toEqual({ kind: 'general', message: 'auth.invalidCredentials' });
    });

    it('chyba s textom v `error` bez polí sa preloží podľa kódu', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      const bezPola = axiosChyba(400, { error: 'Neplatné prihlasovacie údaje', error_code: 'login_failed' });
      expect(classifyLoginError(bezPola, t)).toEqual({ kind: 'general', message: 'Invalid login credentials' });
    });

    it('prvá chyba bez poľa, ktorá nie je text, sa zmení na text', () => {
      const chyba = axiosChyba(400, { validation_errors: { non_field_errors: [42] } });
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'general', message: '42' });
    });

    it('`error`, ktorý nie je text, nahradí text rozhrania', () => {
      expect(classifyLoginError(axiosChyba(400, { error: { x: 1 } }), t)).toEqual({
        kind: 'general',
        message: 'auth.invalidCredentials',
      });
    });

    it('`error` v `details` sa použije, keď chýba `error` v odpovedi', () => {
      expect(classifyLoginError(axiosChyba(400, { details: { error: 'Z podrobností' } }), t)).toEqual({
        kind: 'general',
        message: 'Z podrobností',
      });
    });
  });

  describe('zablokovaný účet (423)', () => {
    const chyba = axiosChyba(423, {
      error: 'Účet je dočasne zablokovaný kvôli viacerým neúspešným pokusom. Skúste to neskôr.',
      error_code: 'login_account_locked',
    });

    it('v slovenčine ukáže text zo servera', () => {
      expect(classifyLoginError(chyba, t)).toEqual({
        kind: 'general',
        message: 'Účet je dočasne zablokovaný kvôli viacerým neúspešným pokusom. Skúste to neskôr.',
      });
    });

    it('v inom jazyku ukáže preklad podľa kódu', () => {
      setApiErrorTranslator((kod) => PREKLADY[kod]);
      expect(classifyLoginError(chyba, t)).toEqual({ kind: 'general', message: PREKLADY.login_account_locked });
    });

    it('bez textu servera použije text rozhrania „účet je zablokovaný“', () => {
      expect(classifyLoginError(axiosChyba(423, {}), t)).toEqual({
        kind: 'general',
        message: 'Účet je dočasne zablokovaný. Skúste to neskôr.',
      });
    });
  });
});
