import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Kódy chýb 4. oblasti nálezu 385 (profil, zmazanie účtu, nahlásenie používateľa) v katalógoch `apiErrors.<kód>` v šiestich
 * jazykoch. Zhodu kódov so serverom kontrolujú backendové testy (`test_api_error_codes_catalogs.py`); tu je zoznam kódov,
 * znenia s internými názvami po úprave (R98) a pravidlo, že žiadny jazyk neukáže interný názov typu účtu ani poľa.
 */

type Katalog = { apiErrors: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

const KODY_PROFILU = [
  'name_required',
  'name_too_short',
  'name_too_long',
  'name_invalid_characters',
  'phone_invalid',
  'phone_invalid_length',
  'bio_too_long',
  'profile_user_type_invalid',
  'company_name_required',
  'full_name_too_long',
  'websites_limit_reached',
  'location_too_long',
  'district_too_long',
  'job_title_too_long',
  'ico_not_numeric',
  'ico_invalid_length',
] as const;

const KODY_ZMAZANIA_UCTU = [
  'account_password_not_set',
  'account_password_wrong',
  'account_deletion_token_missing',
  'account_deletion_link_invalid',
  'account_deletion_link_used',
  'account_deletion_failed',
] as const;

const KODY_NAHLASENIA = [
  'user_report_user_not_found',
  'user_report_self',
  'user_report_duplicate',
  'user_report_reason_required',
  'user_report_reason_too_long',
  'user_report_description_too_long',
] as const;

const KODY_OBLASTI_4 = [...KODY_PROFILU, ...KODY_ZMAZANIA_UCTU, ...KODY_NAHLASENIA];

/** Interné názvy, ktoré používateľ v slovenskom texte nemá vidieť: hodnoty typu účtu, názov poľa dôvodu a stav „accepted“. */
const INTERNE_NAZVY = /\b(individual|company|reason|accepted)\b/i;

/** Hodnoty typu účtu zo servera; v cudzom jazyku to môžu byť bežné slová, preto sa kontrolujú len v texte o type účtu. */
const HODNOTY_TYPU_UCTU = /\b(individual|company)\b/i;

describe('katalógy chybových kódov 4. oblasti (profil, zmazanie účtu, nahlásenie)', () => {
  it('oblasť má 28 nových kódov a katalóg má spolu aspoň 142 kódov', () => {
    expect(KODY_OBLASTI_4).toHaveLength(28);
    expect(new Set(KODY_OBLASTI_4).size).toBe(28);
    expect(Object.keys(sk.apiErrors).length).toBeGreaterThanOrEqual(142);
  });

  it.each(JAZYKY)('jazyk %s má preklad každého kódu oblasti ako neprázdny text', (jazyk) => {
    for (const kod of KODY_OBLASTI_4) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      expect({ kod, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jeText: true });
    }
  });

  it('slovenské texty oblasti nemajú interné názvy typu účtu, poľa ani stavu', () => {
    for (const kod of KODY_OBLASTI_4) {
      const text = sk.apiErrors[kod as keyof typeof sk.apiErrors];
      expect({ kod, interneNazvy: INTERNE_NAZVY.test(text) }).toEqual({ kod, interneNazvy: false });
    }
  });

  it.each(JAZYKY)('jazyk %s: text o type účtu nemá hodnoty „individual“ ani „company“', (jazyk) => {
    expect(HODNOTY_TYPU_UCTU.test(KATALOGY[jazyk].apiErrors.profile_user_type_invalid)).toBe(false);
  });

  it('hlášky s internými názvami majú nové slovenské znenie (R98)', () => {
    expect(sk.apiErrors.profile_user_type_invalid).toBe('Typ účtu môže byť iba osobný alebo firemný.');
    expect(sk.apiErrors.user_report_reason_required).toBe('Dôvod je povinný a nesmie byť prázdny.');
  });

  it('typ účtu v ostatných jazykoch hovorí o osobnom a firemnom účte, nie o hodnotách typu', () => {
    expect(cs.apiErrors.profile_user_type_invalid).toBe('Typ účtu může být pouze osobní nebo firemní účet.');
    expect(pl.apiErrors.profile_user_type_invalid).toBe('Typ konta może być tylko kontem osobistym lub firmowym.');
    expect(en.apiErrors.profile_user_type_invalid).toBe('The account type can only be a personal or a business account.');
    expect(de.apiErrors.profile_user_type_invalid).toBe('Als Kontotyp ist nur ein Privatkonto oder ein Firmenkonto möglich.');
    expect(hu.apiErrors.profile_user_type_invalid).toBe('A fiók típusa csak személyes vagy üzleti fiók lehet.');
  });

  it('texty chýb mena majú všeobecné znenie, lebo server ich skladá aj pre priezvisko', () => {
    expect(en.apiErrors.name_required).toBe('The name is required');
    expect(cs.apiErrors.name_required).toBe('Jméno nebo příjmení je povinné');
    expect(pl.apiErrors.name_required).toBe('Imię lub nazwisko jest wymagane');
  });

  it('chyby so slovenským textom bez názvu poľa (zmazanie účtu a nahlásenie) majú v angličtine krátky text', () => {
    expect(en.apiErrors.account_password_wrong).toBe('Incorrect password.');
    expect(en.apiErrors.user_report_self).toBe("You can't report yourself.");
    expect(en.apiErrors.user_report_duplicate).toBe('You have already reported this user.');
  });
});
