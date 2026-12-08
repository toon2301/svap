/**
 * Chyby servera pri profile cudzieho používateľa, obľúbených a lajku profilu sa ukážu v jazyku rozhrania
 * (nález 385, časť 5E). Server posiela text po slovensky a popri ňom `error_code`; preklady sa berú zo skutočných
 * katalógov `messages/*.json`.
 */

import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import {
  classifyProfileLoadFailure,
  profileActionErrorMessage,
  profileLoadFailureMessage,
  type SearchProfileApiError,
} from './foreignProfileHelpers';
import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';

type Slovnik = Record<string, unknown>;
const KATALOGY: Record<string, Slovnik> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

/** Preklad kľúča `a.b.c` z katalógu daného jazyka; `undefined`, keď kľúč nie je text. */
function hodnota(jazyk: string, kluc: string): string | undefined {
  const najdene = kluc
    .split('.')
    .reduce<unknown>((cur, seg) => (cur && typeof cur === 'object' ? (cur as Slovnik)[seg] : undefined), KATALOGY[jazyk]);
  return typeof najdene === 'string' ? najdene : undefined;
}

/** `t` ako ho dáva `LanguageProvider`: text z katalógu, inak záložný text, inak kľúč. */
const tPreJazyk = (jazyk: string) => (kluc: string, zalozny?: string) => hodnota(jazyk, kluc) ?? zalozny ?? kluc;

/** Prekladač chýb ako ho registruje `LanguageProvider` (slovenčina ho nemá, text ostáva zo servera). */
function zaregistrujJazyk(jazyk: string) {
  setApiErrorTranslator(jazyk === 'sk' ? null : (kod) => hodnota(jazyk, `apiErrors.${kod}`));
}

const FALLBACK = 'Záložný text akcie';
const chyba = (status: number, data: unknown): SearchProfileApiError => ({ response: { status, data } as never });

/** Chyby, ktoré server pri týchto akciách posiela: stav, text po slovensky a kód. */
const CHYBY_AKCII: Array<[string, number, string]> = [
  ['user_not_found', 404, 'Používateľ nebol nájdený.'],
  ['favorite_own_profile', 400, 'Nemôžeš si pridať vlastný profil do obľúbených.'],
  ['profile_like_own', 400, 'Nemôžeš označiť vlastný profil ako páči sa mi.'],
  ['server_error', 500, 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.'],
];

afterEach(() => setApiErrorTranslator(null));

describe.each(JAZYKY)('jazyk %s: hláška pri zlyhaní akcie na profile', (jazyk) => {
  it.each(CHYBY_AKCII)('kód %s: preklad z katalógu (v slovenčine text zo servera)', (kod, status, text) => {
    zaregistrujJazyk(jazyk);
    const ocakavany = jazyk === 'sk' ? text : hodnota(jazyk, `apiErrors.${kod}`);

    expect(ocakavany).toBeTruthy();
    expect(
      profileActionErrorMessage(chyba(status, { error: text, error_code: kod }), FALLBACK, tPreJazyk(jazyk)),
    ).toBe(ocakavany);
  });
});

describe.each(JAZYKY)('jazyk %s: chyba načítania profilu sa preloží až pri vykresľovaní', (jazyk) => {
  it.each(CHYBY_AKCII.filter(([kod]) => kod === 'server_error'))(
    'kód %s: zaradenie nesie text aj kód a preklad dá `t` aktuálneho jazyka bez zaregistrovaného prekladača',
    (kod, status, text) => {
      setApiErrorTranslator(null);
      const zlyhanie = classifyProfileLoadFailure(chyba(status, { error: text, error_code: kod }));

      expect(zlyhanie).toEqual({ kind: 'server', message: text, code: kod });
      expect(profileLoadFailureMessage(zlyhanie, tPreJazyk(jazyk))).toBe(
        hodnota(jazyk, `apiErrors.${kod}`),
      );
    },
  );

  it('po zmene jazyka sa ten istý stav prepíše do nového jazyka', () => {
    const zlyhanie = classifyProfileLoadFailure(
      chyba(500, { error: 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.', error_code: 'server_error' }),
    );

    expect(profileLoadFailureMessage(zlyhanie, tPreJazyk('sk'))).toBe(hodnota('sk', 'apiErrors.server_error'));
    expect(profileLoadFailureMessage(zlyhanie, tPreJazyk(jazyk))).toBe(hodnota(jazyk, 'apiErrors.server_error'));
  });
});

describe.each(JAZYKY)('jazyk %s: parametre kódu zo servera sa prenesú až do prekladu', (jazyk) => {
  // Žiadny kód akcií na profile dnes parametre nemá. Pomocné funkcie ich ale musia preniesť, aby neskôr pridaný
  // kód so zástupným znakom nevypísal prázdne miesto alebo text bez čísla; preto sa tu berie existujúci kód s `{max}`.
  const KOD = 'search_query_too_long';
  const TEXT = 'Hľadaný výraz môže mať najviac 100 znakov.';
  const data = { error: TEXT, error_code: KOD, error_params: { max: 100 } };
  const preklad = () => (hodnota(jazyk, `apiErrors.${KOD}`) ?? '').replace('{max}', '100');

  it('hláška akcie dosadí číslo zo servera', () => {
    zaregistrujJazyk(jazyk);
    const ocakavany = jazyk === 'sk' ? TEXT : preklad();

    expect(ocakavany).toContain('100');
    expect(profileActionErrorMessage(chyba(400, data), FALLBACK, tPreJazyk(jazyk))).toBe(ocakavany);
  });

  it('zaradenie chyby načítania nesie parametre a vykreslený text dosadí číslo', () => {
    setApiErrorTranslator(null);
    const zlyhanie = classifyProfileLoadFailure(chyba(500, data));

    expect(zlyhanie).toEqual({ kind: 'server', message: TEXT, code: KOD, params: { max: 100 } });
    expect(preklad()).toContain('100');
    expect(profileLoadFailureMessage(zlyhanie, tPreJazyk(jazyk))).toBe(preklad());
  });
});

describe('chyba profilu: čo sa nepreklada', () => {
  const t = tPreJazyk('en');

  it('404 a 429 ostanú pri svojich pevných textoch aj vtedy, keď server poslal kód', () => {
    expect(classifyProfileLoadFailure(chyba(404, { error: 'Používateľ nebol nájdený.', error_code: 'user_not_found' }))).toEqual({
      kind: 'notFound',
    });
    expect(classifyProfileLoadFailure(chyba(429, { error: 'Príliš veľa', error_code: 'rate_limited' }))).toEqual({
      kind: 'rateLimited',
    });
  });

  it('neznámy kód aj chýbajúci kód nechajú text zo servera', () => {
    for (const data of [{ error: 'Text servera', error_code: 'taky_kod_neexistuje' }, { error: 'Text servera' }]) {
      expect(profileLoadFailureMessage(classifyProfileLoadFailure(chyba(500, data)), t)).toBe('Text servera');
      expect(profileActionErrorMessage(chyba(400, data), FALLBACK, t)).toBe('Text servera');
    }
  });

  it('text z poľa `detail` kód nenesie a neprekladá sa, ani keď server kód poslal', () => {
    zaregistrujJazyk('en');
    const data = { detail: 'Text frameworku', error_code: 'user_not_found' };

    expect(classifyProfileLoadFailure(chyba(500, data))).toEqual({ kind: 'server', message: 'Text frameworku' });
    expect(profileActionErrorMessage(chyba(500, data), FALLBACK, t)).toBe('Text frameworku');
  });

  it('prázdny `error` s kódom a bez iného textu dá záložný text, nie preklad kódu', () => {
    zaregistrujJazyk('en');

    expect(profileActionErrorMessage(chyba(400, { error: '  ', error_code: 'user_not_found' }), FALLBACK, t)).toBe(FALLBACK);
    expect(classifyProfileLoadFailure(chyba(500, { error: '', error_code: 'user_not_found' }))).toEqual({ kind: 'generic' });
  });

  it('výpadok siete a chyba bez textu sa nemenia', () => {
    zaregistrujJazyk('en');
    const siet = { code: 'ERR_NETWORK', message: 'Network Error' };

    expect(profileActionErrorMessage(siet, FALLBACK, t)).toBe(hodnota('en', 'common.networkError'));
    expect(profileActionErrorMessage({ response: { status: 502 }, message: 'Request failed' }, FALLBACK, t)).toBe(FALLBACK);
    expect(profileLoadFailureMessage(classifyProfileLoadFailure(siet), t)).toBe(hodnota('en', 'common.networkError'));
  });

  it('kód v nesprávnom tvare sa nehľadá v katalógu (nedá sa ním siahnuť na iný kľúč)', () => {
    const zlyhanie = classifyProfileLoadFailure(chyba(500, { error: 'Text servera', error_code: 'search.error' }));

    expect(profileLoadFailureMessage(zlyhanie, t)).toBe('Text servera');
  });
});
