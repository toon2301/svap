import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { getMessagingErrorMessage } from './messagingApi';

/**
 * Chyby servera v správach (časť 5D nálezu 385): `getMessagingErrorMessage` ukáže preklad podľa kódu `error_code` v
 * jazyku rozhrania, inak text zo servera, inak záložný text akcie. Preklad má prednosť aj pred záložným textom pri 429,
 * 403 a 404 (doteraz sa pri nich ukázal text zo servera bez diakritiky alebo anglický „Not found.“). Test beží s
 * katalógmi aplikácie (`messages/*.json`), nie s vymyslenými prekladmi.
 */

type Katalog = { apiErrors: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

/** Chyby správ, ktoré server posiela s kódom: kód, stav odpovede a parametre textu. */
const SCENARE = [
  { kod: 'messaging_open_rate_limited', stav: 429 },
  { kod: 'messaging_send_rate_limited', stav: 429 },
  { kod: 'messaging_mark_read_rate_limited', stav: 429 },
  { kod: 'messaging_request_action_rate_limited', stav: 429 },
  { kod: 'messaging_group_name_required', stav: 400 },
  { kod: 'messaging_group_limit_exceeded', stav: 400, params: { max: 50 } },
  { kod: 'messaging_group_invite_self', stav: 400 },
  { kod: 'messaging_group_invitation_not_pending', stav: 400 },
  { kod: 'messaging_group_owner_required', stav: 403 },
  { kod: 'messaging_group_access_denied', stav: 403 },
  { kod: 'messaging_group_not_found', stav: 400 },
  { kod: 'messaging_group_invitation_not_found', stav: 400 },
  { kod: 'messaging_group_action_invalid', stav: 400 },
  { kod: 'messaging_action_failed', stav: 400 },
  { kod: 'messaging_pin_deleted_message', stav: 400 },
  { kod: 'messaging_self_conversation', stav: 400 },
  { kod: 'messaging_shared_offer_unavailable', stav: 404 },
  { kod: 'messaging_shared_profile_unavailable', stav: 404 },
] as const;

/** Katalógový text kódu s dosadeným číslom (zástupný znak `{max}`). */
const textKatalogu = (jazyk: string, kod: string, params?: { max: number }) =>
  KATALOGY[jazyk].apiErrors[kod].replace('{max}', String(params?.max));

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: unknown, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

/** Telo odpovede tak, ako ho posiela server: text po slovensky a kód; obmedzenie počtu požiadaviek nesie aj pole `code`. */
function teloServera(kod: string, stav: number, params?: { max: number }) {
  const text = textKatalogu('sk', kod, params);
  return {
    error: text,
    ...(stav === 429 ? { message: text, code: 'RATE_LIMITED', remaining_attempts: 0 } : {}),
    error_code: kod,
    ...(params ? { error_params: params } : {}),
  };
}

const ZALOHY = {
  fallback: 'ZALOZNY-TEXT',
  rateLimitFallback: 'ZALOZNY-TEXT-429',
  unavailableFallback: 'ZALOZNY-TEXT-NEDOSTUPNE',
};

afterEach(() => {
  setApiErrorTranslator(null);
});

describe.each(JAZYKY)('getMessagingErrorMessage v jazyku %s: kódy správ', (jazyk) => {
  beforeEach(() => {
    setApiErrorTranslator((kod) => KATALOGY[jazyk].apiErrors[kod]);
  });

  it.each(SCENARE)('$kod ukáže preklad v jazyku rozhrania aj pri záložných textoch', ({ kod, stav, ...zvysok }) => {
    const params = 'params' in zvysok ? zvysok.params : undefined;
    const chyba = chybaServera(teloServera(kod, stav, params), stav);

    const text = getMessagingErrorMessage(chyba, ZALOHY);

    expect(text).toBe(textKatalogu(jazyk, kod, params));
    expect(text).not.toContain('{');
    expect(text).not.toContain('ZALOZNY-TEXT');
  });
});

describe('getMessagingErrorMessage: slovenčina bez prekladača', () => {
  it.each(SCENARE)('$kod ukáže slovenský text zo servera (s diakritikou)', ({ kod, stav, ...zvysok }) => {
    const params = 'params' in zvysok ? zvysok.params : undefined;
    const chyba = chybaServera(teloServera(kod, stav, params), stav);

    const text = getMessagingErrorMessage(chyba, ZALOHY);

    expect(text).toBe(textKatalogu('sk', kod, params));
  });

  it('štyri obmedzenia počtu požiadaviek ukážu vety s diakritikou, nie vety bez nej', () => {
    const kody = SCENARE.filter((scenar) => scenar.stav === 429).map((scenar) => scenar.kod);

    for (const kod of kody) {
      const text = getMessagingErrorMessage(chybaServera(teloServera(kod, 429), 429), ZALOHY);
      expect(text).toMatch(/Príliš veľa/);
      expect(text).not.toMatch(/Prilis vela/);
    }
  });
});

describe('getMessagingErrorMessage: kód bez prekladu a chyby bez textu', () => {
  beforeEach(() => {
    setApiErrorTranslator((kod) => KATALOGY.en.apiErrors[kod]);
  });

  it('kód, ktorý katalóg nepozná, ukáže text zo servera', () => {
    const chyba = chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400);

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe('Nová chyba zo servera.');
  });

  it('kód s číslom bez `error_params` ukáže text zo servera, nie text so zátvorkami', () => {
    const chyba = chybaServera(
      { error: 'Skupina môže mať maximálne 50 účastníkov.', error_code: 'messaging_group_limit_exceeded' },
      400,
    );

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe('Skupina môže mať maximálne 50 účastníkov.');
  });

  it('starší text bez kódu ostáva tak, ako ho server poslal', () => {
    const chyba = chybaServera({ error: 'Stará chyba bez kódu.' }, 400);

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe('Stará chyba bez kódu.');
  });

  it('obálka všeobecných chýb ukáže preklad, keď k nej server doplní `error_code` (príprava na časť 5J)', () => {
    const chyba = chybaServera(
      { error: 'Neplatné údaje', message: 'Neplatné údaje', code: 'VALIDATION_ERROR', error_code: 'invalid_data' },
      400,
    );

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe(KATALOGY.en.apiErrors.invalid_data);
  });

  it('429 bez textu ukáže záložný text pre obmedzenie, 404 bez tela záložný text nedostupnosti, 400 všeobecný záložný text', () => {
    expect(getMessagingErrorMessage(chybaServera({}, 429), ZALOHY)).toBe(ZALOHY.rateLimitFallback);
    expect(getMessagingErrorMessage(chybaServera('', 404), ZALOHY)).toBe(ZALOHY.unavailableFallback);
    expect(getMessagingErrorMessage(chybaServera({}, 403), ZALOHY)).toBe(ZALOHY.unavailableFallback);
    expect(getMessagingErrorMessage(chybaServera({}, 400), ZALOHY)).toBe(ZALOHY.fallback);
  });

  it('odpoveď brány bez použiteľného textu (HTML) ukáže záložný text, nie anglickú vetu knižnice', () => {
    const chyba = chybaServera('<html><body>Bad Gateway</body></html>', 502);

    const text = getMessagingErrorMessage(chyba, ZALOHY);

    expect(text).toBe(ZALOHY.fallback);
    expect(text).not.toContain('Request failed');
  });

  it('výpadok siete ukáže záložný text, nie „Network Error“', () => {
    const chyba = { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' };

    const text = getMessagingErrorMessage(chyba, ZALOHY);

    expect(text).toBe(ZALOHY.fallback);
    expect(text).not.toContain('Network Error');
  });

  it('obyčajná chyba s vlastným textom z kódu sa ukáže tak ako doteraz', () => {
    expect(getMessagingErrorMessage(new Error('Vlastný text chyby.'), ZALOHY)).toBe('Vlastný text chyby.');
  });
});

describe('getMessagingErrorMessage: staršie kódy `code` a dôvod odmietnutia fotky ostávajú', () => {
  beforeEach(() => {
    setApiErrorTranslator((kod) => KATALOGY.en.apiErrors[kod]);
  });

  it('`recipient_unavailable` ukáže neutrálny záložný text, aj keď telo nesie `error_code`', () => {
    const chyba = chybaServera({ code: 'recipient_unavailable', error_code: 'messaging_action_failed' }, 404);

    expect(getMessagingErrorMessage(chyba, { ...ZALOHY, recipientUnavailableFallback: 'NEUTRALNY' })).toBe('NEUTRALNY');
  });

  it('`message_request_pending` ukáže text akcie v jazyku rozhrania', () => {
    const chyba = chybaServera({ code: 'message_request_pending', error: 'Čakáte na prijatie konverzácie.' }, 403);

    expect(getMessagingErrorMessage(chyba, { ...ZALOHY, requestPendingFallback: 'CAKATE-NA-PRIJATIE' })).toBe(
      'CAKATE-NA-PRIJATIE',
    );
  });

  it('dôvod odmietnutia fotky pri 400 má prednosť pred obálkou „Neplatné údaje“', () => {
    const chyba = chybaServera(
      {
        error: 'Neplatné údaje',
        message: 'Neplatné údaje',
        code: 'VALIDATION_ERROR',
        validation_errors: { image: ['Obrázok je príliš veľký.'] },
      },
      400,
    );

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe('Obrázok je príliš veľký.');
  });
});
