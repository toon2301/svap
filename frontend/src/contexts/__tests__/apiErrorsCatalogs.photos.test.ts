import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Chybové kódy 3. oblasti nálezu 385 (nahrávanie fotiek ponúk a portfólia, kontrola fotiek) v katalógoch prekladov:
 * `apiErrors.<kód>` v šiestich jazykoch. Zhodu kódov s backendom hlídá `test_api_error_codes_catalogs.py`.
 */

type Katalog = { apiErrors?: Record<string, string>; skills?: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };

/** Kódy z backendu (22): ponuky, spoločné nahrávanie fotiek, validátor fotiek a portfólio. */
const KODY_OBLASTI_3 = [
  'skill_not_found',
  'skill_image_not_found',
  'skill_images_limit_reached',
  'skill_image_field_required',
  'skill_images_use_storage',
  'image_invalid_file',
  'image_too_large',
  'image_invalid_type',
  'image_type_not_allowed',
  'file_too_large',
  'upload_key_missing',
  'upload_key_invalid',
  'upload_not_found',
  'storage_not_configured',
  'upload_prepare_failed',
  'image_moderation_rejected',
  'image_moderation_failed',
  'image_invalid_content',
  'portfolio_cover_not_approved',
  'upload_invalid',
  'upload_save_failed',
  'image_decode_failed',
];

describe('katalógy chybových kódov apiErrors: nahrávanie fotiek (3. oblasť)', () => {
  it('oblasť má 22 kódov a katalóg spolu 216 kľúčov (oblasti 1 až 4, chyby prihlásenia cez Google, neočakávaná chyba servera, nahlasovanie fotiek a príspevkov, Nástenka, obľúbení používatelia, lajk profilu, vyhľadávanie, správy, všeobecná chyba požiadavky, obmedzenie počtu požiadaviek, kontaktný formulár a zápis z karty s iným účtom)', () => {
    expect(KODY_OBLASTI_3).toHaveLength(22);
    expect(new Set(KODY_OBLASTI_3).size).toBe(22);
    expect(Object.keys(sk.apiErrors)).toHaveLength(216);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s má preklad každého kódu 3. oblasti', (jazyk) => {
    const katalog = KATALOGY[jazyk].apiErrors ?? {};
    const chybajuce = KODY_OBLASTI_3.filter((kod) => typeof katalog[kod] !== 'string' || katalog[kod].trim() === '');
    expect(chybajuce).toEqual([]);
  });

  it.each(['cs', 'pl', 'en', 'de', 'hu'])('jazyk %s: žiadny preklad 3. oblasti nie je totožný so slovenčinou', (jazyk) => {
    const katalog = KATALOGY[jazyk].apiErrors ?? {};
    const rovnake = KODY_OBLASTI_3.filter((kod) => katalog[kod] === sk.apiErrors[kod as keyof typeof sk.apiErrors]);
    expect(rovnake).toEqual([]);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: veľkosť fotky a zoznam prípon sú zástupné znaky', (jazyk) => {
    const katalog = KATALOGY[jazyk].apiErrors ?? {};
    expect(katalog.image_too_large).toContain('{max_mb}');
    expect(katalog.image_type_not_allowed).toContain('{allowed}');
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: odmietnutie moderáciou má rovnaké znenie ako hlásenie pri ponuke', (jazyk) => {
    const katalog = KATALOGY[jazyk];
    expect(katalog.apiErrors?.image_moderation_rejected).toBe(katalog.skills?.uploadModerationRejected);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: nečitateľná fotka nemá znenie nevhodného obsahu', (jazyk) => {
    const katalog = KATALOGY[jazyk].apiErrors ?? {};
    expect(katalog.image_decode_failed).not.toBe(katalog.image_moderation_rejected);
  });

  it('slovenské znenie limitu fotiek ponuky uvádza číslo 6', () => {
    expect(sk.apiErrors.skill_images_limit_reached).toBe('Maximálny počet obrázkov je 6');
    for (const jazyk of ['cs', 'pl', 'en', 'de', 'hu']) {
      expect(KATALOGY[jazyk].apiErrors?.skill_images_limit_reached).toContain('6');
    }
  });
});
