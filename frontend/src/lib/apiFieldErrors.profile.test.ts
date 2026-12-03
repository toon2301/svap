import { setApiErrorTranslator } from './apiErrorTranslation';
import { fieldErrorParams, firstTranslatedFieldMessage, translatedFieldMessages } from './apiFieldErrors';

/**
 * Chyby polí pri uložení profilu (nález 385, 4. oblasť): server pošle `validation_errors`/`details`, kódy v `error_codes` a
 * pri texte s číslom alebo zoznamom (fotka avatara) hodnoty v `error_field_params`; preklad ich dosadí na miesto `{max_mb}`.
 */

const PREKLADY: Record<string, string> = {
  bio_too_long: 'The bio can be at most 150 characters long',
  name_too_short: 'The name must be at least 2 characters long',
  phone_invalid: 'Enter a valid phone number',
  image_too_large: 'The image is too large. The maximum size is {max_mb} MB.',
  image_type_not_allowed: 'Invalid file type. Allowed types: {allowed}.',
};

const anglickyPrekladac = (kod: string) => PREKLADY[kod];

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('fieldErrorParams', () => {
  const data = { error_field_params: { avatar: [null, { max_mb: 5 }] } };

  it('vráti parametre chyby na danom mieste zoznamu', () => {
    expect(fieldErrorParams(data, 'avatar', 1)).toEqual({ max_mb: 5 });
  });

  it('chyba bez parametrov má na svojom mieste null', () => {
    expect(fieldErrorParams(data, 'avatar', 0)).toBeNull();
  });

  it('chýbajúce pole, chýbajúce miesto aj chýbajúci kľúč dajú undefined', () => {
    expect(fieldErrorParams(data, 'bio', 0)).toBeUndefined();
    expect(fieldErrorParams(data, 'avatar', 2)).toBeUndefined();
    expect(fieldErrorParams({}, 'avatar', 0)).toBeUndefined();
  });

  it.each([
    ['text namiesto slovníka', 'max_mb'],
    ['zoznam namiesto slovníka', [{ max_mb: 5 }]],
    ['null namiesto slovníka', null],
    ['pole nie je zoznam', { avatar: { max_mb: 5 } }],
    ['pole je text', { avatar: 'max_mb' }],
  ])('pokazený tvar (%s) nič nepokazí a dá undefined', (_nazov, error_field_params) => {
    expect(fieldErrorParams({ error_field_params }, 'avatar', 0)).toBeUndefined();
  });

  it('odpoveď, ktorá nie je slovník, dá undefined', () => {
    for (const telo of [null, undefined, 'text', 42, ['avatar']]) {
      expect(fieldErrorParams(telo, 'avatar', 0)).toBeUndefined();
    }
  });
});

describe('translatedFieldMessages s parametrami', () => {
  it('dosadí veľkosť fotky z parametrov do prekladu', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const data = {
      validation_errors: { avatar: ['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.'] },
      error_codes: { avatar: ['image_too_large'] },
      error_field_params: { avatar: [{ max_mb: 5 }] },
    };
    expect(translatedFieldMessages(data, 'avatar')).toEqual(['The image is too large. The maximum size is 5 MB.']);
  });

  it('dosadí zoznam prípon do prekladu', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const data = {
      details: { avatar: ['Neplatný typ súboru. Povolené sú: .jpg, .png.'] },
      error_codes: { avatar: ['image_type_not_allowed'] },
      error_field_params: { avatar: [{ allowed: '.jpg, .png' }] },
    };
    expect(translatedFieldMessages(data, 'avatar')).toEqual(['Invalid file type. Allowed types: .jpg, .png.']);
  });

  it('bez parametrov zo servera ostane text zo servera, aby sa neukázal zástupný znak', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const data = {
      validation_errors: { avatar: ['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.'] },
      error_codes: { avatar: ['image_too_large'] },
    };
    expect(translatedFieldMessages(data, 'avatar')).toEqual(['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.']);
  });

  it('parametre ležia na rovnakom mieste ako kód: druhá chyba dostane druhé parametre', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const data = {
      validation_errors: { avatar: ['Súbor nie je obrázok.', 'Obrázok je príliš veľký. Maximálna veľkosť je 2MB.'] },
      error_codes: { avatar: ['invalid_image', 'image_too_large'] },
      error_field_params: { avatar: [null, { max_mb: 2 }] },
    };
    expect(translatedFieldMessages(data, 'avatar')).toEqual([
      'Súbor nie je obrázok.',
      'The image is too large. The maximum size is 2 MB.',
    ]);
  });

  it('parametre sa berú z poľa, ktorého chyba sa prekladá, nie vždy z avatara', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const data = {
      validation_errors: {
        avatar: ['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.'],
        photo: ['Obrázok je príliš veľký. Maximálna veľkosť je 7MB.'],
      },
      error_codes: { avatar: ['image_too_large'], photo: ['image_too_large'] },
      error_field_params: { avatar: [{ max_mb: 5 }], photo: [{ max_mb: 7 }] },
    };
    expect(translatedFieldMessages(data, 'photo')).toEqual(['The image is too large. The maximum size is 7 MB.']);
    expect(translatedFieldMessages(data, 'avatar')).toEqual(['The image is too large. The maximum size is 5 MB.']);
  });

  it('v slovenčine (bez prekladača) ostáva text zo servera aj s parametrami', () => {
    const data = {
      validation_errors: { avatar: ['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.'] },
      error_codes: { avatar: ['image_too_large'] },
      error_field_params: { avatar: [{ max_mb: 5 }] },
    };
    expect(translatedFieldMessages(data, 'avatar')).toEqual(['Obrázok je príliš veľký. Maximálna veľkosť je 5MB.']);
  });
});

describe('firstTranslatedFieldMessage', () => {
  const data = {
    error: 'Neplatné údaje',
    error_code: 'invalid_data',
    validation_errors: {
      last_name: ['Priezvisko musí mať aspoň 2 znaky'],
      bio: ['Bio môže mať maximálne 150 znakov', 'Druhá chyba'],
      phone: ['Zadajte platné telefónne číslo'],
    },
    error_codes: { last_name: ['name_too_short'], bio: ['bio_too_long', 'neznamy_kod'], phone: ['phone_invalid'] },
  };

  it('v slovenčine vráti text zo servera bez zmeny', () => {
    expect(firstTranslatedFieldMessage(data, ['bio'])).toBe('Bio môže mať maximálne 150 znakov');
  });

  it('v jazyku s prekladom vráti preklad prvej chyby poľa', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(firstTranslatedFieldMessage(data, ['bio'])).toBe('The bio can be at most 150 characters long');
  });

  it('berie pole v poradí, v akom ho volajúci určil, nie v poradí zo servera', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(firstTranslatedFieldMessage(data, ['phone', 'bio'])).toBe('Enter a valid phone number');
    expect(firstTranslatedFieldMessage(data, ['bio', 'phone'])).toBe('The bio can be at most 150 characters long');
  });

  it('preskočí pole, ktoré chybu nemá, a vezme prvé, ktoré ju má', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(firstTranslatedFieldMessage(data, ['first_name', 'company_name', 'last_name'])).toBe(
      'The name must be at least 2 characters long',
    );
  });

  it('pole s kódom bez prekladu ukáže text zo servera', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const bezPrekladu = { validation_errors: { bio: ['Text zo servera'] }, error_codes: { bio: ['neznamy_kod'] } };
    expect(firstTranslatedFieldMessage(bezPrekladu, ['bio'])).toBe('Text zo servera');
  });

  it('bez chyby v týchto poliach vráti undefined, aby volajúci použil celkové hlásenie', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(firstTranslatedFieldMessage(data, ['website', 'location'])).toBeUndefined();
    expect(firstTranslatedFieldMessage(data, [])).toBeUndefined();
  });

  it('prázdne texty a chyby, ktoré nie sú text, sa nepoužijú', () => {
    const pokazene = { validation_errors: { bio: ['', '   ', 5, null], phone: ['Zadajte platné telefónne číslo'] } };
    expect(firstTranslatedFieldMessage(pokazene, ['bio'])).toBeUndefined();
    expect(firstTranslatedFieldMessage(pokazene, ['bio', 'phone'])).toBe('Zadajte platné telefónne číslo');
  });

  it('odpoveď bez polí alebo ktorá nie je slovník dá undefined', () => {
    for (const telo of [undefined, null, 'chyba', 42, [], { error: 'Neplatné údaje' }, { details: ['text'] }]) {
      expect(firstTranslatedFieldMessage(telo, ['bio'])).toBeUndefined();
    }
  });

  it('chyba poľa ako samotný text (nie zoznam) sa berie ako jedna chyba', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const telo = { details: { bio: 'Bio môže mať maximálne 150 znakov' }, error_codes: { bio: ['bio_too_long'] } };
    expect(firstTranslatedFieldMessage(telo, ['bio'])).toBe('The bio can be at most 150 characters long');
  });
});
