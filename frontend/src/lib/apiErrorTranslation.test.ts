import { getApiErrorMessage, getFieldErrorMessage } from './apiError';
import { setApiErrorTranslator, translateApiErrorCode } from './apiErrorTranslation';
import { translateReportError } from './reportErrors';

/**
 * Preklad chýb servera podľa kódu (nález 385, R96). Backend posiela text po slovensky (`error`) a popri ňom kód
 * (`error_code`, pri poliach `error_codes`); ak má jazyk rozhrania preklad, zobrazí sa on, inak text zo servera.
 */

const PREKLADY: Record<string, string> = {
  request_proposed_offer_not_found: "The selected card doesn't exist.",
  review_not_found: 'Review not found',
  review_rating_range: 'The rating must be between 0.0 and 5.0.',
  review_pros_too_many: 'You can add at most 10 pros.',
  review_cons_too_many: 'You can add at most 10 cons.',
  review_report_own: "You can't report your own review.",
};

const anglickyPrekladac = (code: string) => PREKLADY[code];

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: Record<string, unknown>) => ({
  isAxiosError: true,
  message: 'Request failed with status code 400',
  response: { status: 400, data },
});

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('translateApiErrorCode', () => {
  it('bez prekladača nič nepreloží', () => {
    expect(translateApiErrorCode('review_not_found')).toBeUndefined();
  });

  it('s prekladačom vráti preklad známeho kódu', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(translateApiErrorCode('review_not_found')).toBe('Review not found');
  });

  it('neznámy kód, chýbajúci kód aj kód, ktorý nie je text, nič nepreložia', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(translateApiErrorCode('kod_ktory_nikto_nepozna')).toBeUndefined();
    expect(translateApiErrorCode(undefined)).toBeUndefined();
    expect(translateApiErrorCode(null)).toBeUndefined();
    expect(translateApiErrorCode(42)).toBeUndefined();
    expect(translateApiErrorCode({ code: 'review_not_found' })).toBeUndefined();
  });

  it('kód v nepovolenom tvare sa do katalógu vôbec nehľadá', () => {
    const prekladac = jest.fn(anglickyPrekladac);
    setApiErrorTranslator(prekladac);
    for (const kod of ['', ' ', 'Review_not_found', 'review.not.found', 'review not found', '__proto__', 'constructor.name']) {
      expect(translateApiErrorCode(kod)).toBeUndefined();
    }
    expect(prekladac).not.toHaveBeenCalled();
  });

  it('prázdny preklad a preklad, ktorý nie je text, sa ignorujú', () => {
    setApiErrorTranslator(() => '   ');
    expect(translateApiErrorCode('review_not_found')).toBeUndefined();
    setApiErrorTranslator(() => 5 as unknown as string);
    expect(translateApiErrorCode('review_not_found')).toBeUndefined();
  });

  it('prekladač, ktorý zlyhá, nikdy nepokazí zobrazenie chyby', () => {
    setApiErrorTranslator(() => {
      throw new Error('katalóg je poškodený');
    });
    expect(translateApiErrorCode('review_not_found')).toBeUndefined();
  });

  it('zrušený prekladač (null) prestane prekladať', () => {
    setApiErrorTranslator(anglickyPrekladac);
    setApiErrorTranslator(null);
    expect(translateApiErrorCode('review_not_found')).toBeUndefined();
  });
});

describe('getApiErrorMessage s kódom chyby', () => {
  const error = chybaServera({ error: 'Recenzia nebola nájdená', error_code: 'review_not_found' });

  it('v jazyku s prekladom zobrazí preklad namiesto slovenského textu', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(getApiErrorMessage(error, 'Nepodarilo sa.')).toBe('Review not found');
  });

  it('v slovenčine (bez prekladača) ostáva text zo servera', () => {
    expect(getApiErrorMessage(error, 'Nepodarilo sa.')).toBe('Recenzia nebola nájdená');
  });

  it('pri kóde bez prekladu ostáva text zo servera', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const bezPrekladu = chybaServera({ error: 'Nová chyba', error_code: 'novy_kod' });
    expect(getApiErrorMessage(bezPrekladu, 'Nepodarilo sa.')).toBe('Nová chyba');
  });

  it('bez kódu ostáva text zo servera aj pri aktívnom prekladači', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(getApiErrorMessage(chybaServera({ error: 'Stará chyba' }), 'Nepodarilo sa.')).toBe('Stará chyba');
  });

  it('kód bez textu `error` nič neprekladá: platí `detail`, `message` a nakoniec fallback', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(getApiErrorMessage(chybaServera({ error_code: 'review_not_found', detail: 'Detail zo servera' }), 'x')).toBe(
      'Detail zo servera',
    );
    expect(getApiErrorMessage(chybaServera({ error_code: 'review_not_found', message: 'Správa zo servera' }), 'x')).toBe(
      'Správa zo servera',
    );
    expect(getApiErrorMessage({ response: { data: { error_code: 'review_not_found' } } }, 'Záloha')).toBe('Záloha');
  });

  it('pri odoslaní žiadosti ukáže preklad chyby vybranej karty alebo pôvodnú správu servera', () => {
    const data = { proposed_offer_id: ['Vybraná karta neexistuje.'] };
    const error = chybaServera({
      ...data,
      error_codes: { proposed_offer_id: ['request_proposed_offer_not_found'] },
    });
    expect(getApiErrorMessage(error, 'Záloha')).toBe('Vybraná karta neexistuje.');
    setApiErrorTranslator(anglickyPrekladac);
    expect(getApiErrorMessage(error, 'Záloha')).toBe("The selected card doesn't exist.");
    expect(getApiErrorMessage(chybaServera(data), 'Záloha')).toBe('Vybraná karta neexistuje.');
  });

  it('chyba siete bez odpovede servera vráti fallback aj s prekladačom', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(getApiErrorMessage({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' }, 'Záloha')).toBe('Záloha');
  });
});

describe('getFieldErrorMessage s kódmi chýb', () => {
  it('pri `error` a `error_code` zobrazí preklad, bez prekladača text zo servera', () => {
    const error = chybaServera({ error: 'Recenzia nebola nájdená', error_code: 'review_not_found' });
    expect(getFieldErrorMessage(error, 'Záloha')).toBe('Recenzia nebola nájdená');
    setApiErrorTranslator(anglickyPrekladac);
    expect(getFieldErrorMessage(error, 'Záloha')).toBe('Review not found');
  });

  it('chyba poľa sa preloží podľa kódu pod rovnakým poľom', () => {
    const error = chybaServera({
      rating: ['Hodnotenie musí byť medzi 0.0 a 5.0.'],
      error_codes: { rating: ['review_rating_range'] },
    });
    expect(getFieldErrorMessage(error, 'Záloha')).toBe('Hodnotenie musí byť medzi 0.0 a 5.0.');
    setApiErrorTranslator(anglickyPrekladac);
    expect(getFieldErrorMessage(error, 'Záloha')).toBe('The rating must be between 0.0 and 5.0.');
  });

  it('poradie polí ostáva rating, pros, cons, text a kód sa berie z poľa, ktoré dalo text', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const error = chybaServera({
      pros: ['Môžeš pridať maximálne 10 plusov.'],
      cons: ['Iná chyba'],
      error_codes: { pros: ['review_pros_too_many'], cons: ['review_rating_range'] },
    });
    expect(getFieldErrorMessage(error, 'Záloha')).toBe('You can add at most 10 pros.');
  });

  it('rating má prednosť pred plusmi a text sa berie ako posledný', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const ratingAPlusy = chybaServera({
      rating: ['Hodnotenie musí byť medzi 0.0 a 5.0.'],
      pros: ['Môžeš pridať maximálne 10 plusov.'],
      error_codes: { rating: ['review_rating_range'], pros: ['review_pros_too_many'] },
    });
    expect(getFieldErrorMessage(ratingAPlusy, 'Záloha')).toBe('The rating must be between 0.0 and 5.0.');
    const minusyAText = chybaServera({
      text: ['Text recenzie môže mať maximálne 300 znakov.'],
      cons: ['Môžeš pridať maximálne 10 minusov.'],
      error_codes: { text: ['review_text_too_long'], cons: ['review_cons_too_many'] },
    });
    expect(getFieldErrorMessage(minusyAText, 'Záloha')).toBe('You can add at most 10 cons.');
  });

  it('kód iného poľa sa nepoužije: pole bez vlastného kódu ukáže text zo servera', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const error = chybaServera({
      pros: ['Plusy musia byť zoznam.'],
      error_codes: { rating: ['review_rating_range'] },
    });
    expect(getFieldErrorMessage(error, 'Záloha')).toBe('Plusy musia byť zoznam.');
  });

  it('pokazené `error_codes` (nie slovník, nie zoznam) nič nepokazia', () => {
    setApiErrorTranslator(anglickyPrekladac);
    for (const error_codes of ['review_rating_range', null, 5, { rating: 'review_rating_range' }, { rating: [] }]) {
      const error = chybaServera({ rating: ['Text zo servera'], error_codes });
      expect(getFieldErrorMessage(error, 'Záloha')).toBe('Text zo servera');
    }
  });

  it('bez chyby poľa a bez textu vráti fallback', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(getFieldErrorMessage(chybaServera({ error_codes: { rating: ['review_rating_range'] } }), 'Záloha')).toBe('Záloha');
  });
});

describe('translateReportError s kódom chyby', () => {
  const t = (_key: string, fallback: string) => fallback;
  const error = chybaServera({ error: 'Nemôžeš nahlásiť vlastnú recenziu.', error_code: 'review_report_own' });

  it('v jazyku s prekladom ukáže preklad, v slovenčine text zo servera', () => {
    expect(translateReportError(t, error, 'Chyba pri nahlásení.')).toBe('Nemôžeš nahlásiť vlastnú recenziu.');
    setApiErrorTranslator(anglickyPrekladac);
    expect(translateReportError(t, error, 'Chyba pri nahlásení.')).toBe("You can't report your own review.");
  });

  it('starý kód `description_required` sa prekladá ako doteraz cez kľúče nahlasovania', () => {
    setApiErrorTranslator(anglickyPrekladac);
    const staryKod = chybaServera({ error: 'Pri dôvode „iné" je popis povinný.', code: 'description_required' });
    const t2 = (key: string, fallback: string) => (key === 'reports.descriptionRequired' ? 'Description required' : fallback);
    expect(translateReportError(t2, staryKod, 'Chyba pri nahlásení.')).toBe('Description required');
  });

  it('bez textu zo servera platí fallback a kód nič neprekladá', () => {
    setApiErrorTranslator(anglickyPrekladac);
    expect(translateReportError(t, chybaServera({ error_code: 'review_report_own' }), 'Chyba pri nahlásení.')).toBe(
      'Chyba pri nahlásení.',
    );
  });
});
