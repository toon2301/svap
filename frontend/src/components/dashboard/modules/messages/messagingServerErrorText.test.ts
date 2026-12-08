import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { messagingServerErrorText } from './messagingServerErrorText';

/**
 * Text chyby servera pre správy (nález 385, časť 5D): preklad podľa `error_code`, inak text zo servera, inak `null`
 * (volajúci vtedy ukáže záložný text svojej akcie). Technickú anglickú vetu knižnice axios funkcia nikdy nevráti.
 */

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: unknown, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

afterEach(() => {
  setApiErrorTranslator(null);
});

describe('messagingServerErrorText: text s prekladom', () => {
  it('kód s prekladom vráti preklad v jazyku rozhrania', () => {
    setApiErrorTranslator((kod) => (kod === 'messaging_group_invite_self' ? 'You cannot invite yourself.' : undefined));

    const text = messagingServerErrorText(
      chybaServera({ error: 'Nemôžete pozvať samého seba.', error_code: 'messaging_group_invite_self' }, 400),
    );

    expect(text).toBe('You cannot invite yourself.');
  });

  it('kód s číslom dosadí `error_params` do prekladu', () => {
    setApiErrorTranslator((kod) => (kod === 'messaging_group_limit_exceeded' ? 'At most {max} participants.' : undefined));

    const text = messagingServerErrorText(
      chybaServera(
        { error: 'Skupina môže mať maximálne 50 účastníkov.', error_code: 'messaging_group_limit_exceeded', error_params: { max: 50 } },
        400,
      ),
    );

    expect(text).toBe('At most 50 participants.');
  });

  it('kód bez prekladu vráti text zo servera', () => {
    setApiErrorTranslator(() => undefined);

    const text = messagingServerErrorText(chybaServera({ error: 'Nová chyba.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    expect(text).toBe('Nová chyba.');
  });

  it('text bez kódu vráti text zo servera, aj keď je prekladač nastavený', () => {
    setApiErrorTranslator(() => 'Preklad, ktorý sa nemá použiť.');

    expect(messagingServerErrorText(chybaServera({ error: 'Stará chyba bez kódu.' }, 400))).toBe('Stará chyba bez kódu.');
  });

  it('prázdny `error` prepustí `detail` zo servera', () => {
    expect(messagingServerErrorText(chybaServera({ error: '   ', detail: 'Podrobnosť zo servera.' }, 400))).toBe(
      'Podrobnosť zo servera.',
    );
  });
});

describe('messagingServerErrorText: chyba bez použiteľného textu vráti null', () => {
  it('výpadok siete vráti null, nie „Network Error“', () => {
    expect(messagingServerErrorText({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' })).toBeNull();
  });

  it('odpoveď bez tela vráti null, nie „Request failed with status code 404“', () => {
    expect(messagingServerErrorText(chybaServera('', 404))).toBeNull();
    expect(messagingServerErrorText(chybaServera({}, 429))).toBeNull();
  });

  it('odpoveď brány s HTML vráti null', () => {
    expect(messagingServerErrorText(chybaServera('<html><body>Bad Gateway</body></html>', 502))).toBeNull();
  });

  it('prázdna alebo neznáma chyba vráti null', () => {
    expect(messagingServerErrorText(undefined)).toBeNull();
    expect(messagingServerErrorText(null)).toBeNull();
    expect(messagingServerErrorText({})).toBeNull();
  });

  it('obyčajná chyba s vlastným textom z kódu vráti tento text', () => {
    expect(messagingServerErrorText(new Error('Vlastný text chyby.'))).toBe('Vlastný text chyby.');
  });
});
