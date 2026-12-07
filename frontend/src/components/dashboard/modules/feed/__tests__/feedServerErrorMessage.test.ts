import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { feedServerErrorMessage } from '../feedServerErrorMessage';

/**
 * Text chyby servera pri akcii na Nástenke (časť 5B nálezu 385): preklad podľa kódu, inak text zo servera, inak
 * záložný text akcie. Bez textu servera sa nezobrazí nič iné (pole `detail`, správa výnimky), aby výpadok siete alebo
 * chyba v kóde neukázali technickú anglickú vetu.
 */

const ZALOZNY_TEXT = 'Komentár sa nepodarilo pridať.';

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: unknown, stav = 400) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

const PREKLADY: Record<string, string> = {
  feed_comment_text_too_long: 'The comment can be at most {max} characters long.',
  feed_comment_not_found: 'Comment not found.',
};

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('feedServerErrorMessage: s prekladačom kódov', () => {
  beforeEach(() => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
  });

  it('preloží kód a dosadí číslo z `error_params`', () => {
    const chyba = chybaServera({
      error: 'Komentár môže mať najviac 500 znakov.',
      error_code: 'feed_comment_text_too_long',
      error_params: { max: 500 },
    });

    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe('The comment can be at most 500 characters long.');
  });

  it('preloží kód bez parametrov', () => {
    const chyba = chybaServera({ error: 'Komentár nebol nájdený.', error_code: 'feed_comment_not_found' }, 404);

    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe('Comment not found.');
  });

  it('keď server neposlal hodnotu zástupného znaku, ukáže text zo servera, nie text so zátvorkami', () => {
    const chyba = chybaServera({ error: 'Komentár môže mať najviac 500 znakov.', error_code: 'feed_comment_text_too_long' });

    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe('Komentár môže mať najviac 500 znakov.');
  });

  it('kód, ktorý katalóg nepozná, ukáže text zo servera', () => {
    const chyba = chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' });

    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe('Nová chyba zo servera.');
  });

  it('kód bez textu servera nestačí: ukáže záložný text akcie', () => {
    const chyba = chybaServera({ error_code: 'feed_comment_not_found' }, 404);

    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe(ZALOZNY_TEXT);
  });
});

describe('feedServerErrorMessage: bez prekladača (slovenčina)', () => {
  it('ukáže text zo servera aj s kódom', () => {
    const chyba = chybaServera({
      error: 'Komentár môže mať najviac 500 znakov.',
      error_code: 'feed_comment_text_too_long',
      error_params: { max: 500 },
    });

    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe('Komentár môže mať najviac 500 znakov.');
  });

  it('ukáže starší text bez kódu tak, ako ho server poslal', () => {
    expect(feedServerErrorMessage(chybaServera({ error: 'Stará chyba bez kódu.' }), ZALOZNY_TEXT)).toBe('Stará chyba bez kódu.');
  });
});

describe('feedServerErrorMessage: chyba bez použiteľného textu servera ukáže záložný text', () => {
  const PRIPADY: Array<[string, unknown]> = [
    ['výpadok siete (axios bez odpovede)', { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' }],
    ['obyčajná výnimka s vlastnou správou', new Error('offline')],
    ['odpoveď bez tela', { response: { status: 502 } }],
    ['odpoveď s prázdnym telom', chybaServera({}, 502)],
    ['odpoveď brány s HTML', chybaServera('<html>Bad Gateway</html>', 502)],
    ['len pole `detail`', chybaServera({ detail: 'Request was throttled. Expected available in 30 seconds.' }, 429)],
    ['len pole `message`', chybaServera({ message: 'Something went wrong' }, 500)],
    ['prázdny text chyby', chybaServera({ error: '' })],
    ['text chyby len z medzier', chybaServera({ error: '   ' })],
    ['text chyby, ktorý nie je reťazec', chybaServera({ error: { nested: 'x' } })],
    ['číslo namiesto textu chyby', chybaServera({ error: 5 })],
    ['`null`', null],
    ['`undefined`', undefined],
  ];

  it.each(PRIPADY)('%s', (_nazov, chyba) => {
    expect(feedServerErrorMessage(chyba, ZALOZNY_TEXT)).toBe(ZALOZNY_TEXT);
  });

  it('platí aj vtedy, keď je prekladač zapnutý a chyba nesie kód', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);

    expect(feedServerErrorMessage(chybaServera({ detail: 'x', error_code: 'feed_comment_not_found' }, 404), ZALOZNY_TEXT)).toBe(
      ZALOZNY_TEXT,
    );
  });
});
