import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { profileSaveErrorMessage } from './profileSaveError';

/**
 * Chyba záverečného uloženia profilu (nález 402, rozhodnutie R99): text prvej chyby prvého poľa sa preloží podľa kódu
 * v jazyku rozhrania, slovenčina ostáva pri texte zo servera, bez chyby poľa je výsledok záložný text.
 */

type Katalog = { apiErrors: Record<string, string> };
const KATALOGY = { cs, pl, en, de, hu } as unknown as Record<'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;
const SK = sk as unknown as Katalog;

const ZALOHA = 'Záložný text uloženia';

/** Kódy chýb polí, ktoré posiela uloženie profilu (telefón, meno, bio). */
const KODY = ['phone_invalid_length', 'phone_invalid', 'name_too_short', 'bio_too_long'] as const;
const POLE_KODU: Record<(typeof KODY)[number], string> = {
  phone_invalid_length: 'phone',
  phone_invalid: 'phone',
  name_too_short: 'first_name',
  bio_too_long: 'bio',
};

/** Prekladač ako v `LanguageProvider`: `apiErrors.<kód>` z katalógu jazyka, inak `undefined`. */
const prekladac = (katalog: Katalog) => (kod: string) => katalog.apiErrors[kod];

/** Odpoveď 400 servera pri uložení profilu: obálka `validation_envelope_response`. */
function chyba400(validationErrors: unknown, errorCodes?: unknown, extra: Record<string, unknown> = {}) {
  return {
    isAxiosError: true,
    response: {
      status: 400,
      data: {
        error: 'Neplatné údaje',
        error_code: 'invalid_data',
        details: validationErrors,
        validation_errors: validationErrors,
        error_codes: errorCodes,
        ...extra,
      },
    },
  };
}

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('slovenčina (bez prekladača)', () => {
  it.each(KODY)('kód %s ukáže text zo servera bez zmeny', (kod) => {
    const pole = POLE_KODU[kod];
    const text = SK.apiErrors[kod];

    expect(profileSaveErrorMessage(chyba400({ [pole]: [text] }, { [pole]: [kod] }), ZALOHA)).toBe(text);
  });
});

describe.each(JAZYKY)('jazyk %s', (jazyk) => {
  const katalog = KATALOGY[jazyk];

  beforeEach(() => {
    setApiErrorTranslator(prekladac(katalog));
  });

  it.each(KODY)('kód %s sa ukáže preložený z katalógu a nie slovenský text zo servera', (kod) => {
    const pole = POLE_KODU[kod];
    const sprava = profileSaveErrorMessage(chyba400({ [pole]: [SK.apiErrors[kod]] }, { [pole]: [kod] }), ZALOHA);

    expect(sprava).toBe(katalog.apiErrors[kod]);
    expect(sprava).not.toBe(SK.apiErrors[kod]);
  });
});

describe('výber chyby', () => {
  beforeEach(() => {
    setApiErrorTranslator(prekladac(en as unknown as Katalog));
  });

  it('ukáže chybu prvého poľa v poradí zo servera, nie podľa abecedy ani podľa kódu', () => {
    const chyba = chyba400(
      { phone: ['Telefón zo servera'], bio: ['Bio zo servera'] },
      { phone: ['phone_invalid'], bio: ['bio_too_long'] },
    );

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(en.apiErrors.phone_invalid);
  });

  it('pole bez chyby sa preskočí a ukáže sa chyba ďalšieho poľa', () => {
    const chyba = chyba400(
      { first_name: [], phone: ['Telefón zo servera'] },
      { first_name: [], phone: ['phone_invalid_length'] },
    );

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(en.apiErrors.phone_invalid_length);
  });

  it('z viacerých chýb jedného poľa ukáže prvú', () => {
    const chyba = chyba400(
      { phone: ['Prvá chyba', 'Druhá chyba'] },
      { phone: ['phone_invalid', 'phone_invalid_length'] },
    );

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(en.apiErrors.phone_invalid);
  });

  it('prázdny alebo nepísaný text sa vynechá a kód sa berie z pôvodného miesta v zozname', () => {
    const chyba = chyba400(
      { phone: ['', '   ', 7, null, 'Druhá chyba'] },
      { phone: ['phone_invalid', 'phone_invalid', 'phone_invalid', 'phone_invalid', 'phone_invalid_length'] },
    );

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(en.apiErrors.phone_invalid_length);
  });

  it('chyba bez kódu ukáže text zo servera', () => {
    expect(profileSaveErrorMessage(chyba400({ bio: ['Bio zo servera'] }, {}), ZALOHA)).toBe('Bio zo servera');
    expect(profileSaveErrorMessage(chyba400({ bio: ['Bio zo servera'] }), ZALOHA)).toBe('Bio zo servera');
  });

  it('kód, ktorý katalóg nepozná, ukáže text zo servera a nikdy samotný kód', () => {
    const sprava = profileSaveErrorMessage(chyba400({ bio: ['Bio zo servera'] }, { bio: ['neznamy_kod'] }), ZALOHA);

    expect(sprava).toBe('Bio zo servera');
    expect(sprava).not.toContain('neznamy_kod');
  });

  it('chyba poľa v zozname `details` (bez `validation_errors`) sa ukáže tiež', () => {
    const chyba = {
      response: { data: { details: { phone: ['Telefón zo servera'] }, error_codes: { phone: ['phone_invalid'] } } },
    };

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(en.apiErrors.phone_invalid);
  });

  it('text s číslom dosadí parametre zo servera do prekladu', () => {
    const chyba = chyba400(
      { avatar: ['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.'] },
      { avatar: ['image_too_large'] },
      { error_field_params: { avatar: [{ max_mb: 5 }] } },
    );

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(en.apiErrors.image_too_large.replace('{max_mb}', '5'));
  });

  it('text zo servera ostáva, ak chýba hodnota zástupného znaku prekladu', () => {
    const chyba = chyba400({ avatar: ['Obrázok je príliš veľký.'] }, { avatar: ['image_too_large'] });

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe('Obrázok je príliš veľký.');
  });
});

describe('záložný text', () => {
  beforeEach(() => {
    setApiErrorTranslator(prekladac(en as unknown as Katalog));
  });

  it.each([
    ['chyba bez odpovede servera (výpadok siete)', new Error('Network Error')],
    ['axios bez odpovede', { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' }],
    [
      'zlyhanie servera s celkovou chybou a kódom',
      { response: { status: 500, data: { error: 'Chyba servera', error_code: 'server_error' } } },
    ],
    ['obmedzenie počtu požiadaviek', { response: { status: 429, data: { detail: 'Request was throttled.' } } }],
    ['prázdny slovník chýb polí', chyba400({}, {})],
    ['chyby polí bez textu', chyba400({ phone: [], bio: [''] }, { phone: [], bio: [''] })],
    ['chyby polí nie sú slovník', chyba400(['Text v zozname'])],
    ['telo odpovede je text', { response: { status: 502, data: '<html>Bad gateway</html>' } }],
    ['odpoveď bez tela', { response: { status: 500 } }],
    ['hodnota null', null],
    ['hodnota undefined', undefined],
    ['text namiesto chyby', 'chyba'],
  ])('%s dá záložný text', (_nazov, chyba) => {
    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(ZALOHA);
  });

  it('celková chyba servera sa pri záložnom texte nepoužije (ostáva všeobecná hláška uloženia)', () => {
    const chyba = { response: { status: 500, data: { error: 'Chyba servera', error_code: 'invalid_data' } } };

    expect(profileSaveErrorMessage(chyba, ZALOHA)).toBe(ZALOHA);
    expect(profileSaveErrorMessage(chyba, ZALOHA)).not.toBe(en.apiErrors.invalid_data);
  });
});
