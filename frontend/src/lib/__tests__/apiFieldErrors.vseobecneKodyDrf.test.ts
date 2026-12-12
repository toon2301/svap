/**
 * Všeobecné kódy poľa z DRF (`invalid`, `max_length`) pri adresách a e-maile (audit K74, e-mail registrácie K82).
 *
 * Server ich posiela bez vlastného kódu (kontrola v Chromiu proti skutočnému backendu): `invalid` pri LinkedIn, Facebook,
 * Instagram, YouTube, kontaktnom e-maile a e-maile pri registrácii (vstup, ktorý zachytí až vlastný validátor servera,
 * napr. dlhšia doména alebo vstup nad 254 znakov bez limitu na vstupe), `max_length` pri adresách dlhších ako 200 znakov
 * a pri takom e-maile. Katalóg `apiErrors` pre ne nemá preklad, takže v angličtine a ďalších jazykoch ostával text zo
 * servera po slovensky. Kód sa preto podľa poľa zmení na kód, ktorý preklad má; v slovenčine (bez prekladača) ostáva
 * text zo servera.
 */
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { setApiErrorTranslator } from '../apiErrorTranslation';
import { firstTranslatedFieldMessage, translatedFieldMessages } from '../apiFieldErrors';

type Katalog = { apiErrors: Record<string, string> };
const KATALOGY = { sk, cs, pl, en, de, hu } as unknown as Record<'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
type Jazyk = keyof typeof KATALOGY;
/** V slovenčine ostáva text zo servera, ostatné jazyky ukazujú preklad z katalógu podľa kódu. */
const PRELOZENE_JAZYKY = (Object.keys(KATALOGY) as Jazyk[]).filter((jazyk) => jazyk !== 'sk');

const TEXT_ZO_SERVERA = 'Text zo servera po slovensky';
/** Polia s adresou, ktoré server overuje poľom `URLField` s limitom 200 znakov. */
const POLIA_S_ADRESOU = ['website', 'additional_websites', 'linkedin', 'facebook', 'instagram', 'youtube'];
/** Polia, pri ktorých server posiela všeobecné `invalid` (kontrola v prehliadači: LinkedIn, Facebook, Instagram, YouTube, kontaktný e-mail). */
const POLIA_S_INVALID = ['linkedin', 'facebook', 'instagram', 'youtube'];
/** Polia e-mailu: kontaktný e-mail profilu (audit K74) a e-mail pri registrácii (K82) – oba mapujú `invalid` na `email_invalid`
 * a `max_length` na `email_too_long`. */
const POLIA_S_EMAILOM = ['contact_email', 'email'];

/** Prekladač ako ten, ktorý registruje `LanguageProvider` pre jazyk rozhrania: text z katalógu alebo nič. */
function registrujPrekladac(jazyk: Jazyk) {
  setApiErrorTranslator((kod) => KATALOGY[jazyk].apiErrors[kod]);
}

/** Obálka chýb servera pri neplatných údajoch profilu: chyby jedného poľa, texty a kódy v rovnakom poradí. */
const obalka = (pole: string, kody: string[], texty: string[] = kody.map(() => TEXT_ZO_SERVERA)) => ({
  error: 'Neplatné údaje',
  error_code: 'invalid_data',
  details: { [pole]: texty },
  validation_errors: { [pole]: texty },
  error_codes: { [pole]: kody },
});

describe('apiFieldErrors: všeobecné kódy DRF podľa poľa', () => {
  afterEach(() => setApiErrorTranslator(null));

  describe('invalid', () => {
    it.each(PRELOZENE_JAZYKY.flatMap((jazyk) => POLIA_S_INVALID.map((pole) => [jazyk, pole] as const)))(
      'jazyk %s, pole %s: neplatná adresa sa preloží podľa kódu url_invalid',
      (jazyk, pole) => {
        registrujPrekladac(jazyk);

        expect(translatedFieldMessages(obalka(pole, ['invalid']), pole)).toEqual([KATALOGY[jazyk].apiErrors.url_invalid]);
      },
    );

    it.each(PRELOZENE_JAZYKY.flatMap((jazyk) => POLIA_S_EMAILOM.map((pole) => [jazyk, pole] as const)))(
      'jazyk %s, pole %s: neplatný e-mail sa preloží podľa kódu email_invalid',
      (jazyk, pole) => {
        registrujPrekladac(jazyk);

        expect(translatedFieldMessages(obalka(pole, ['invalid']), pole)).toEqual([KATALOGY[jazyk].apiErrors.email_invalid]);
      },
    );

    it.each(['website', 'additional_websites'])('pole %s: aj tu sa všeobecné invalid preloží ako neplatná adresa', (pole) => {
      registrujPrekladac('en');

      expect(translatedFieldMessages(obalka(pole, ['invalid']), pole)).toEqual([en.apiErrors.url_invalid]);
    });
  });

  it('zoradí indexované chyby a pri chýbajúcom kóde zachová text konkrétnej položky', () => {
    registrujPrekladac('en');
    const data = {
      details: { additional_websites: { 3: ['Dlhá'], 1: ['Neplatná', 'Pôvodný text'] } },
      error_codes: { additional_websites: { 3: ['max_length'], 1: ['invalid'] } },
    };
    expect(translatedFieldMessages(data, 'additional_websites')).toEqual([
      en.apiErrors.url_invalid, 'Pôvodný text', en.apiErrors.url_too_long,
    ]);
  });

  describe('max_length', () => {
    it.each(PRELOZENE_JAZYKY.flatMap((jazyk) => POLIA_S_ADRESOU.map((pole) => [jazyk, pole] as const)))(
      'jazyk %s, pole %s: príliš dlhá adresa sa preloží podľa kódu url_too_long',
      (jazyk, pole) => {
        registrujPrekladac(jazyk);

        expect(translatedFieldMessages(obalka(pole, ['max_length']), pole)).toEqual([KATALOGY[jazyk].apiErrors.url_too_long]);
      },
    );

    it.each(PRELOZENE_JAZYKY.flatMap((jazyk) => POLIA_S_EMAILOM.map((pole) => [jazyk, pole] as const)))(
      'jazyk %s, pole %s: príliš dlhý e-mail sa preloží podľa kódu email_too_long',
      (jazyk, pole) => {
        registrujPrekladac(jazyk);

        expect(translatedFieldMessages(obalka(pole, ['max_length']), pole)).toEqual([KATALOGY[jazyk].apiErrors.email_too_long]);
      },
    );
  });

  describe('slovenčina a polia mimo mapovania', () => {
    it.each(
      [
        ...POLIA_S_INVALID.map((pole) => [pole, 'invalid'] as const),
        ...POLIA_S_EMAILOM.map((pole) => [pole, 'invalid'] as const),
        ...POLIA_S_ADRESOU.map((pole) => [pole, 'max_length'] as const),
        ...POLIA_S_EMAILOM.map((pole) => [pole, 'max_length'] as const),
      ],
    )('slovenčina (bez prekladača): pole %s s kódom %s ukáže text zo servera bez zmeny', (pole, kod) => {
      expect(translatedFieldMessages(obalka(pole, [kod]), pole)).toEqual([TEXT_ZO_SERVERA]);
    });

    it.each([
      ['phone', 'invalid'],
      ['first_name', 'invalid'],
      ['bio', 'max_length'],
      ['location', 'max_length'],
      ['district', 'max_length'],
    ])('pole %s s kódom %s sa nemapuje a ostane text zo servera aj v angličtine', (pole, kod) => {
      registrujPrekladac('en');

      expect(translatedFieldMessages(obalka(pole, [kod]), pole)).toEqual([TEXT_ZO_SERVERA]);
    });

    it('odpoveď bez kódov (starý server) ukáže text zo servera aj v angličtine', () => {
      registrujPrekladac('en');
      const bezKodov = { validation_errors: { linkedin: [TEXT_ZO_SERVERA] }, details: { linkedin: [TEXT_ZO_SERVERA] } };

      expect(translatedFieldMessages(bezKodov, 'linkedin')).toEqual([TEXT_ZO_SERVERA]);
    });
  });

  describe('konkrétne kódy servera ostávajú bez zmeny', () => {
    it.each([
      ['linkedin', 'url_scheme_required', en.apiErrors.url_scheme_required],
      ['website', 'url_scheme_unsupported', en.apiErrors.url_scheme_unsupported],
      ['website', 'url_invalid', en.apiErrors.url_invalid],
      ['linkedin', 'url_too_long', en.apiErrors.url_too_long],
      ['bio', 'bio_too_long', en.apiErrors.bio_too_long],
      ['phone', 'phone_invalid', en.apiErrors.phone_invalid],
    ])('pole %s s kódom %s sa preloží presne podľa neho', (pole, kod, ocakavane) => {
      registrujPrekladac('en');

      expect(translatedFieldMessages(obalka(pole, [kod]), pole)).toEqual([ocakavane]);
    });

    it('kód bez prekladu v katalógu ukáže text zo servera', () => {
      registrujPrekladac('en');

      expect(translatedFieldMessages(obalka('linkedin', ['kod_z_buducnosti']), 'linkedin')).toEqual([TEXT_ZO_SERVERA]);
    });
  });

  describe('viac chýb a okná s jednou správou', () => {
    it('dve chyby jedného poľa sa preložia každá podľa svojho kódu a v poradí zo servera', () => {
      registrujPrekladac('en');
      const data = obalka('linkedin', ['invalid', 'max_length'], ['Prvý text', 'Druhý text']);

      expect(translatedFieldMessages(data, 'linkedin')).toEqual([en.apiErrors.url_invalid, en.apiErrors.url_too_long]);
    });

    it('chyba s prekladom a chyba bez neho: preložená sa preloží a druhá ostane textom zo servera', () => {
      registrujPrekladac('en');
      const data = obalka('linkedin', ['max_length', 'kod_z_buducnosti'], ['Prvý text', 'Druhý text']);

      expect(translatedFieldMessages(data, 'linkedin')).toEqual([en.apiErrors.url_too_long, 'Druhý text']);
    });

    it('okno s adresou ukáže preklad prvej chyby svojho poľa', () => {
      registrujPrekladac('de');

      expect(firstTranslatedFieldMessage(obalka('linkedin', ['invalid']), ['linkedin'])).toBe(de.apiErrors.url_invalid);
    });

    it('okno Web ukáže preklad chyby ďalšej adresy, ak má web v poriadku', () => {
      registrujPrekladac('pl');

      expect(firstTranslatedFieldMessage(obalka('additional_websites', ['max_length']), ['website', 'additional_websites'])).toBe(
        pl.apiErrors.url_too_long,
      );
    });
  });
});
