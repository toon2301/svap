/**
 * Chyby kontaktného formulára z odpovede servera (nález 385, časť 5G, K80, R112): hlásenia polí a všeobecné hlásenie
 * v jazyku rozhrania podľa kódu zo servera. Tvary odpovedí sú rovnaké, aké posiela server (kontrola
 * `backend/tests/test_api_error_codes_contact.py`): chyby polí ako `{ pole: [text], error_codes: { pole: [kód] } }`
 * a zlyhanie odoslania ako `{ error, error_code }`.
 */
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import en from '../../../../messages/en.json';
import { contactFormErrors } from '../contactErrors';

/** Vety rozhrania pomenované podľa kľúča, aby test nezávisel od ich znenia. */
const t = (kluc: string) => `«${kluc}»`;

const axiosChyba = (stav: number, data: unknown) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

const NEPLATNY_EMAIL = { email: ['Zadajte platnú emailovú adresu'], error_codes: { email: ['email_invalid'] } };
const PRAZDNA_SPRAVA = { message: ['Správa je povinná.'], error_codes: { message: ['contact_message_required'] } };
const DLHA_SPRAVA = { message: ['Správa môže mať maximálne 2000 znakov.'], error_codes: { message: ['contact_message_too_long'] } };
const CHYBA_ODOSLANIA = { error: 'Chyba pri odosielaní správy. Skúste to neskôr.', error_code: 'contact_send_failed' };

// Očakávané preklady sú zadané pevne, nie z katalógu, ktorý sa testuje (čaká na kontrolu rodenými hovorcami, nález 176).
const ANGLICKY = {
  emailInvalid: 'Enter a valid email address',
  spravaPovinna: 'Please enter a message.',
  spravaDlha: 'Your message can be at most 2000 characters.',
  odoslanie: 'An error occurred while sending your message. Please try again later.',
};

function prelozDoAngliny() {
  setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
}

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('contactFormErrors: slovenčina (bez prekladača)', () => {
  it('chyby polí ostanú pri texte zo servera bez zmeny', () => {
    expect(contactFormErrors(axiosChyba(400, NEPLATNY_EMAIL), t)).toEqual({ email: 'Zadajte platnú emailovú adresu' });
    expect(contactFormErrors(axiosChyba(400, PRAZDNA_SPRAVA), t)).toEqual({ message: 'Správa je povinná.' });
    expect(contactFormErrors(axiosChyba(400, DLHA_SPRAVA), t)).toEqual({ message: 'Správa môže mať maximálne 2000 znakov.' });
  });

  it('zlyhanie odoslania ostane pri texte zo servera bez zmeny', () => {
    expect(contactFormErrors(axiosChyba(500, CHYBA_ODOSLANIA), t)).toEqual({
      general: 'Chyba pri odosielaní správy. Skúste to neskôr.',
    });
  });
});

describe('contactFormErrors: iný jazyk než slovenčina (prekladač kódov)', () => {
  beforeEach(prelozDoAngliny);

  it('neplatná adresa sa ukáže preložená podľa kódu poľa', () => {
    expect(contactFormErrors(axiosChyba(400, NEPLATNY_EMAIL), t)).toEqual({ email: ANGLICKY.emailInvalid });
  });

  it('prázdna a príliš dlhá správa sa ukážu preložené', () => {
    expect(contactFormErrors(axiosChyba(400, PRAZDNA_SPRAVA), t)).toEqual({ message: ANGLICKY.spravaPovinna });
    expect(contactFormErrors(axiosChyba(400, DLHA_SPRAVA), t)).toEqual({ message: ANGLICKY.spravaDlha });
  });

  it('chyby oboch polí naraz sa preložia každá podľa kódu svojho poľa', () => {
    const obe = {
      email: NEPLATNY_EMAIL.email,
      message: DLHA_SPRAVA.message,
      error_codes: { ...NEPLATNY_EMAIL.error_codes, ...DLHA_SPRAVA.error_codes },
    };

    expect(contactFormErrors(axiosChyba(400, obe), t)).toEqual({
      email: ANGLICKY.emailInvalid,
      message: ANGLICKY.spravaDlha,
    });
  });

  it('kód iného poľa neprekladá chybu poľa, ktoré kód nemá', () => {
    const bezKoduPreEmail = {
      email: ['Zadajte platnú emailovú adresu'],
      message: DLHA_SPRAVA.message,
      error_codes: DLHA_SPRAVA.error_codes,
    };

    expect(contactFormErrors(axiosChyba(400, bezKoduPreEmail), t)).toEqual({
      email: 'Zadajte platnú emailovú adresu',
      message: ANGLICKY.spravaDlha,
    });
  });

  it('zlyhanie odoslania sa ukáže preložené podľa error_code', () => {
    expect(contactFormErrors(axiosChyba(500, CHYBA_ODOSLANIA), t)).toEqual({ general: ANGLICKY.odoslanie });
  });

  it('odpoveď bez kódov (starší server) ukáže text zo servera', () => {
    expect(contactFormErrors(axiosChyba(400, { message: ['Správa je povinná.'] }), t)).toEqual({ message: 'Správa je povinná.' });
    expect(contactFormErrors(axiosChyba(500, { error: 'Chyba pri odosielaní správy. Skúste to neskôr.' }), t)).toEqual({
      general: 'Chyba pri odosielaní správy. Skúste to neskôr.',
    });
  });

  it('neznámy kód ukáže text zo servera, nie kód', () => {
    const neznamy = { message: ['Správa je povinná.'], error_codes: { message: ['kod_ktory_katalog_nema'] } };

    expect(contactFormErrors(axiosChyba(400, neznamy), t)).toEqual({ message: 'Správa je povinná.' });
  });

  it('pokazený zoznam kódov neprevráti chybu, ukáže text zo servera', () => {
    const pokazene = [
      { message: ['Správa je povinná.'], error_codes: 'contact_message_required' },
      { message: ['Správa je povinná.'], error_codes: { message: 'contact_message_required' } },
      { message: ['Správa je povinná.'], error_codes: { message: [42] } },
      { message: ['Správa je povinná.'], error_codes: { message: [] } },
    ];

    for (const telo of pokazene) {
      expect(contactFormErrors(axiosChyba(400, telo), t)).toEqual({ message: 'Správa je povinná.' });
    }
  });
});

describe('contactFormErrors: obmedzenie počtu pokusov a odpovede bez použiteľného textu', () => {
  it('odpoveď 429 ukáže vetu rozhrania aj vtedy, keď server pošle kód a text', () => {
    prelozDoAngliny();
    const telo = { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', error_code: 'rate_limited' };

    expect(contactFormErrors(axiosChyba(429, telo), t)).toEqual({ general: '«contact.errors.rateLimited»' });
    expect(contactFormErrors(axiosChyba(429, undefined), t)).toEqual({ general: '«contact.errors.rateLimited»' });
  });

  it.each([
    ['chyba siete bez odpovede', new Error('Network Error')],
    ['prázdne telo', axiosChyba(500, '')],
    ['telo bez hodnoty', axiosChyba(500, null)],
    ['telo s HTML namiesto JSON', axiosChyba(502, '<html><body>Bad gateway</body></html>')],
    ['prázdny objekt', axiosChyba(400, {})],
    ['pole bez textu', axiosChyba(400, { email: [], message: [] })],
    ['pole s prázdnym textom', axiosChyba(400, { email: [''], message: [''] })],
    ['pole ako text namiesto zoznamu', axiosChyba(400, { email: 'Zadajte platnú emailovú adresu' })],
    ['error bez textu', axiosChyba(500, { error: '   ', error_code: 'contact_send_failed' })],
    ['chyba nie je objekt', 'Network Error'],
    ['chyba je null', null],
    ['chyba je undefined', undefined],
  ])('%s ukáže všeobecnú vetu rozhrania', (_popis, chyba) => {
    prelozDoAngliny();

    expect(contactFormErrors(chyba, t)).toEqual({ general: '«contact.errors.general»' });
  });
});
