import { setApiErrorTranslator } from '../apiErrorTranslation';
import { resetPasswordServerErrors } from '../resetPasswordErrors';

/** Chyby servera pri nastavení nového hesla (nálezy 385 a 393). */

const PREKLADY: Record<string, string> = {
  reset_password_rejected: 'The password does not meet the security requirements',
  reset_link_expired: 'The password reset link has expired or is invalid',
  password_too_common: 'This password is too common.',
};

const axiosChyba = (data: unknown) => ({ response: { status: 400, data } });

describe('resetPasswordServerErrors', () => {
  afterEach(() => setApiErrorTranslator(null));

  const zamietnute = axiosChyba({
    error: 'Heslo nespĺňa bezpečnostné požiadavky',
    error_code: 'reset_password_rejected',
    details: ['Toto heslo je používané príliš často.', 'Toto heslo pozostáva iba z číslic.'],
    error_codes: { password: ['password_too_common', 'password_entirely_numeric'] },
  });

  it('zamietnuté heslo ukáže celkovú hlášku aj dôvody, v slovenčine zo servera', () => {
    expect(resetPasswordServerErrors(zamietnute)).toEqual({
      general: 'Heslo nespĺňa bezpečnostné požiadavky',
      password: 'Toto heslo je používané príliš často. Toto heslo pozostáva iba z číslic.',
    });
  });

  it('v inom jazyku preloží celkovú hlášku aj tie dôvody, pre ktoré je kód v katalógu', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(resetPasswordServerErrors(zamietnute)).toEqual({
      general: 'The password does not meet the security requirements',
      password: 'This password is too common. Toto heslo pozostáva iba z číslic.',
    });
  });

  it('vypršaný odkaz ukáže len celkovú hlášku, bez dôvodov pri hesle', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    const vypr = axiosChyba({ error: 'Odkaz na reset hesla vypršal alebo je neplatný', error_code: 'reset_link_expired' });
    expect(resetPasswordServerErrors(vypr)).toEqual({ general: 'The password reset link has expired or is invalid' });
  });

  it('zamietnuté heslo bez zoznamu dôvodov dá len celkovú hlášku', () => {
    const bezDovodov = axiosChyba({ error: 'Heslo nespĺňa bezpečnostné požiadavky', error_code: 'reset_password_rejected' });
    expect(resetPasswordServerErrors(bezDovodov)).toEqual({ general: 'Heslo nespĺňa bezpečnostné požiadavky' });
  });

  it('dôvody sa čítajú len pri kóde zamietnutého hesla', () => {
    const inyKod = axiosChyba({ error: 'Iná chyba', error_code: 'reset_password_failed', details: ['Dôvod.'] });
    expect(resetPasswordServerErrors(inyKod)).toEqual({ general: 'Iná chyba' });
  });

  it.each([
    ['odpoveď bez textu chyby', axiosChyba({})],
    ['prázdny text chyby', axiosChyba({ error: ' ' })],
    ['výpadok siete bez odpovede', { isAxiosError: true }],
  ])('%s dá undefined (platí všeobecná chyba stránky)', (_nazov, chyba) => {
    expect(resetPasswordServerErrors(chyba)).toBeUndefined();
  });
});
