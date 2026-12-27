import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Chybové kódy 2. oblasti nálezu 385 (prihlásenie, registrácia, overenie emailu, obnova hesla) v katalógoch prekladov:
 * `apiErrors.<kód>` v šiestich jazykoch. Zhodu kódov s backendom hlída `test_api_error_codes_catalogs.py`.
 */

type Katalog = { apiErrors?: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };

/** Kódy z backendu: vlastné (42) a kódy validátorov hesla z Djanga (4). */
const KODY_OBLASTI_2 = [
  'register_passwords_mismatch',
  'register_company_name_required',
  'company_name_too_short',
  'register_email_taken',
  'register_username_required',
  'register_username_too_long',
  'register_username_taken',
  'login_invalid_credentials',
  'login_failed',
  'login_account_disabled',
  'login_account_not_verified',
  'login_credentials_required',
  'login_account_locked',
  'logout_failed',
  'verify_token_used',
  'verify_token_expired',
  'verify_token_invalid',
  'verify_token_invalid_or_expired',
  'verify_failed',
  'resend_email_unknown',
  'resend_failed',
  'invalid_data',
  'register_failed',
  'reset_link_invalid',
  'reset_link_expired',
  'reset_password_rejected',
  'reset_password_failed',
  'password_required',
  'email_required',
  'email_invalid',
  'email_too_long',
  'email_check_invalid_format',
  'email_check_failed',
  'captcha_required',
  'captcha_failed',
  'captcha_score_low',
  'captcha_unavailable',
  'captcha_invalid',
  'url_scheme_unsupported',
  'url_scheme_required',
  'url_too_long',
  'url_invalid',
  'password_too_common',
  'password_too_short',
  'password_entirely_numeric',
  'password_too_similar',
];

describe('katalógy chybových kódov apiErrors: prihlásenie a registrácia (2. oblasť)', () => {
  it('oblasť má 46 kódov a katalóg spolu 216 kľúčov (oblasti 1 až 4, chyby prihlásenia cez Google, neočakávaná chyba servera, nahlasovanie fotiek a príspevkov, Nástenka, obľúbení používatelia, lajk profilu, vyhľadávanie, správy, všeobecná chyba požiadavky, obmedzenie počtu požiadaviek, kontaktný formulár a zápis z karty s iným účtom)', () => {
    expect(KODY_OBLASTI_2).toHaveLength(46);
    expect(new Set(KODY_OBLASTI_2).size).toBe(46);
    expect(Object.keys(sk.apiErrors)).toHaveLength(216);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s má preklad každého kódu 2. oblasti', (jazyk) => {
    const katalog = KATALOGY[jazyk].apiErrors ?? {};
    const chybajuce = KODY_OBLASTI_2.filter((kod) => typeof katalog[kod] !== 'string' || katalog[kod].trim() === '');
    expect(chybajuce).toEqual([]);
  });

  it.each(['cs', 'pl', 'en', 'de', 'hu'])('jazyk %s: žiadny preklad 2. oblasti nie je totožný so slovenčinou', (jazyk) => {
    const katalog = KATALOGY[jazyk].apiErrors ?? {};
    const rovnake = KODY_OBLASTI_2.filter((kod) => katalog[kod] === sk.apiErrors[kod as keyof typeof sk.apiErrors]);
    expect(rovnake).toEqual([]);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: preklad hlásenia o krátkom hesle uvádza minimálnu dĺžku 8 znakov', (jazyk) => {
    const text = KATALOGY[jazyk].apiErrors?.password_too_short ?? '';
    expect(text).toContain('8');
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: hlásenie o limite adresy uvádza 200 znakov', (jazyk) => {
    expect(KATALOGY[jazyk].apiErrors?.url_too_long ?? '').toContain('200');
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: hlásenie o limite mena uvádza 35 znakov', (jazyk) => {
    expect(KATALOGY[jazyk].apiErrors?.register_username_too_long ?? '').toContain('35');
  });

  it('slovenské znenie hlásení Djanga o hesle sa zhoduje so znením, ktoré Django posiela', () => {
    expect(sk.apiErrors.password_too_common).toBe('Toto heslo je používané príliš často.');
    expect(sk.apiErrors.password_too_short).toBe('Toto heslo je príliš krátke. Musí obsahovať aspoň 8 znakov.');
    expect(sk.apiErrors.password_entirely_numeric).toBe('Toto heslo pozostáva iba z číslic.');
  });
});
