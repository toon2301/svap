import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { profilePhotoErrorMessage } from './profilePhotoError';

/**
 * Chyba nahratia a odstránenia fotky profilu (nález 385, časť 5L, rozhodnutie R114): chyba poľa `avatar` sa preloží podľa
 * kódu v jazyku rozhrania, slovenčina ostáva pri texte zo servera a technická veta výnimky sa nikdy neukáže.
 */

type Katalog = { apiErrors: Record<string, string> };
const KATALOGY = { cs, pl, en, de, hu } as unknown as Record<'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;
const SK = sk as unknown as Katalog;

const ZALOHA = 'Záložný text fotky';
const PRAZDNE_NAHRANIE = 'Fotka sa nedostala na server';
const POVOLENE_PRIPONY = '.jpg, .jpeg, .png, .gif, .webp, .heic, .heif';

/** Veta zo servera pre predvolenú chybu DRF `max_length`, ktorú K81 nepremieňa (nález 421). */
const TEXT_DLHY_NAZOV = 'Uistite sa, že názov súboru nemá viac ako 100 znakov.';

/** Prekladač ako v `LanguageProvider`: `apiErrors.<kód>` z katalógu jazyka, inak `undefined`. */
const prekladac = (katalog: Katalog) => (kod: string) => katalog.apiErrors[kod];

/** Odpoveď 400 pri uložení profilu s chybou fotky: obálka `validation_envelope_response` v tvare zo servera. */
function chybaFotky(kod: string, text: string, parametre?: unknown) {
  const data: Record<string, unknown> = {
    error: 'Neplatné údaje',
    error_code: 'invalid_data',
    details: { avatar: [text] },
    validation_errors: { avatar: [text] },
    error_codes: { avatar: [kod] },
  };
  if (parametre !== undefined) data.error_field_params = { avatar: [parametre] };
  return { isAxiosError: true, response: { status: 400, data } };
}

const OBSAH = { kod: 'image_invalid_content', text: SK.apiErrors.image_invalid_content };
const TYP = {
  kod: 'image_type_not_allowed',
  text: SK.apiErrors.image_type_not_allowed.replace('{allowed}', POVOLENE_PRIPONY),
};
const VELKOST = {
  kod: 'image_too_large',
  text: SK.apiErrors.image_too_large.replace('{max_mb}', '5'),
};

const volanie = (chyba: unknown) => profilePhotoErrorMessage(chyba, { fallback: ZALOHA, emptyUpload: PRAZDNE_NAHRANIE });

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('slovenčina (bez prekladača)', () => {
  it('kód obsahu fotky ukáže text zo servera bez zmeny', () => {
    expect(volanie(chybaFotky(OBSAH.kod, OBSAH.text))).toBe(OBSAH.text);
  });

  it('kód typu fotky ukáže text zo servera s dosadenými príponami', () => {
    expect(volanie(chybaFotky(TYP.kod, TYP.text, { allowed: POVOLENE_PRIPONY }))).toBe(TYP.text);
  });

  it('kód veľkosti fotky ukáže text zo servera s dosadenou veľkosťou', () => {
    expect(volanie(chybaFotky(VELKOST.kod, VELKOST.text, { max_mb: 5 }))).toBe(VELKOST.text);
  });

  it('kód bez prekladu (dlhý názov súboru) ukáže text zo servera', () => {
    expect(volanie(chybaFotky('max_length', TEXT_DLHY_NAZOV))).toBe(TEXT_DLHY_NAZOV);
  });
});

describe.each(JAZYKY)('jazyk %s', (jazyk) => {
  const katalog = KATALOGY[jazyk];

  beforeEach(() => {
    setApiErrorTranslator(prekladac(katalog));
  });

  it('obsah fotky sa ukáže preložený z katalógu a nie slovenský text zo servera', () => {
    const sprava = volanie(chybaFotky(OBSAH.kod, OBSAH.text));

    expect(sprava).toBe(katalog.apiErrors.image_invalid_content);
    expect(sprava).not.toBe(OBSAH.text);
  });

  it('typ fotky sa ukáže preložený a s povolenými príponami zo servera', () => {
    const sprava = volanie(chybaFotky(TYP.kod, TYP.text, { allowed: POVOLENE_PRIPONY }));

    expect(sprava).toBe(katalog.apiErrors.image_type_not_allowed.replace('{allowed}', POVOLENE_PRIPONY));
    expect(sprava).toContain(POVOLENE_PRIPONY);
    expect(sprava).not.toContain('{');
  });

  it('veľkosť fotky sa ukáže preložená a s najväčšou veľkosťou zo servera', () => {
    const sprava = volanie(chybaFotky(VELKOST.kod, VELKOST.text, { max_mb: 5 }));

    expect(sprava).toBe(katalog.apiErrors.image_too_large.replace('{max_mb}', '5'));
    expect(sprava).not.toContain('{');
  });

  it('typ fotky bez prípon zo servera ukáže text zo servera, nie preklad so zástupným znakom', () => {
    const sprava = volanie(chybaFotky(TYP.kod, TYP.text));

    expect(sprava).toBe(TYP.text);
    expect(sprava).not.toContain('{');
  });

  it('kód bez prekladu (dlhý názov súboru) ukáže text zo servera', () => {
    expect(volanie(chybaFotky('max_length', TEXT_DLHY_NAZOV))).toBe(TEXT_DLHY_NAZOV);
  });

  it('celková chyba bez chyby poľa (obmedzenie počtu požiadaviek) sa ukáže preložená', () => {
    const chyba = {
      isAxiosError: true,
      response: { status: 429, data: { error: SK.apiErrors.rate_limited, error_code: 'rate_limited' } },
    };

    expect(volanie(chyba)).toBe(katalog.apiErrors.rate_limited);
  });

  it('prázdne nahratie (chyba iOS/WebKit) ukáže vlastný text a nie preklad chyby servera', () => {
    const chyba = {
      isAxiosError: true,
      response: { status: 400, data: { code: 'empty_avatar_upload' } },
    };

    expect(volanie(chyba)).toBe(PRAZDNE_NAHRANIE);
  });
});

describe('poradie zdrojov textu', () => {
  beforeEach(() => {
    setApiErrorTranslator(prekladac(KATALOGY.en));
  });

  it('chyba poľa fotky má prednosť pred celkovým textom „Neplatné údaje“', () => {
    expect(volanie(chybaFotky(OBSAH.kod, OBSAH.text))).toBe(KATALOGY.en.apiErrors.image_invalid_content);
  });

  it('pri viacerých chybách fotky sa ukáže prvá v poradí zo servera', () => {
    const chyba = {
      isAxiosError: true,
      response: {
        status: 400,
        data: {
          error: 'Neplatné údaje',
          error_code: 'invalid_data',
          validation_errors: { avatar: [VELKOST.text, OBSAH.text] },
          error_codes: { avatar: [VELKOST.kod, OBSAH.kod] },
          error_field_params: { avatar: [{ max_mb: 5 }, null] },
        },
      },
    };

    expect(volanie(chyba)).toBe(KATALOGY.en.apiErrors.image_too_large.replace('{max_mb}', '5'));
  });

  it('bez chyby poľa sa ukáže celková chyba servera preložená podľa kódu', () => {
    const chyba = {
      isAxiosError: true,
      response: { status: 400, data: { error: 'Neplatné údaje', error_code: 'invalid_data' } },
    };

    expect(volanie(chyba)).toBe(KATALOGY.en.apiErrors.invalid_data);
  });

  it('prázdne nahratie má prednosť pred chybou poľa aj pred celkovou chybou servera', () => {
    const odpoved = chybaFotky(OBSAH.kod, OBSAH.text).response.data;
    const chyba = { isAxiosError: true, response: { status: 400, data: { ...odpoved, code: 'empty_avatar_upload' } } };

    expect(volanie(chyba)).toBe(PRAZDNE_NAHRANIE);
  });

  it('odstránenie fotky (bez textu pre prázdne nahratie) nepoužije kód `empty_avatar_upload`', () => {
    const chyba = { isAxiosError: true, response: { status: 400, data: { code: 'empty_avatar_upload' } } };

    expect(profilePhotoErrorMessage(chyba, { fallback: ZALOHA })).toBe(ZALOHA);
  });
});

describe('záložný text', () => {
  beforeEach(() => {
    setApiErrorTranslator(prekladac(KATALOGY.en));
  });

  it('výpadok siete (chyba axiosu bez odpovede) ukáže záložný text a nie anglickú vetu knižnice', () => {
    expect(volanie({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' })).toBe(ZALOHA);
  });

  it('odpoveď brány bez použiteľného textu ukáže záložný text a nie anglickú vetu knižnice', () => {
    const chyba = {
      isAxiosError: true,
      message: 'Request failed with status code 502',
      response: { status: 502, data: '<html>Bad Gateway</html>' },
    };

    expect(volanie(chyba)).toBe(ZALOHA);
  });

  it('chyba kódu s vlastnou správou ukáže záložný text a nie správu výnimky', () => {
    expect(volanie(new TypeError("Cannot read properties of undefined (reading 'avatar')"))).toBe(ZALOHA);
  });

  it('chýbajúca alebo nepoužiteľná chyba ukáže záložný text', () => {
    for (const chyba of [undefined, null, 'chyba', 42, {}]) {
      expect(volanie(chyba)).toBe(ZALOHA);
    }
  });
});
