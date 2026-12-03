import { act, cleanup, renderHook } from '@testing-library/react';
import cs from '../../../../messages/cs.json';
import en from '../../../../messages/en.json';
import sk from '../../../../messages/sk.json';
import { useGoogleLogin } from '../useGoogleLogin';
import { GOOGLE_OAUTH_ERROR_CODES } from '@/lib/googleOAuthErrors';
import { setCurrentAccountId } from '@/lib/currentAccount';

/**
 * Okno prihlásenia preloží chybu z hlásenia `OAUTH_ERROR` do svojho jazyka (nález 401). Okno callbacku sa otvorí v novej
 * karte, kde jazyk ešte nie je načítaný, preto posiela len kód v poli `error_code`; staršie hlásenie s textom v poli `error`
 * (E2E testy, staršie okno) sa zobrazí tak, ako prišlo.
 */

type Katalog = { apiErrors: Record<string, string>; auth: Record<string, string> };

const mockRefreshUser = jest.fn();
const mockPush = jest.fn();
let mockKatalog: Katalog = en as unknown as Katalog;

/** Prekladač ako v aplikácii: hodnota z katalógu v zvolenom jazyku, inak `fallback`, inak samotný kľúč. */
const mockTranslatorFor = (katalog: Katalog) => (key: string, fallback?: string): string => {
  const [oblast, kluc] = key.split('.');
  const hodnota = (katalog as unknown as Record<string, Record<string, string>>)[oblast]?.[kluc];
  return typeof hodnota === 'string' ? hodnota : (fallback ?? key);
};

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ refreshUser: mockRefreshUser }) }));
jest.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ t: mockTranslatorFor(mockKatalog) }) }));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn() }));
jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), defaults: { baseURL: 'https://backend.example.test/api' } },
  endpoints: { auth: { me: '/auth/me/' } },
}));

const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
let onError: jest.Mock;

/** Spustí skutočný pokus o prihlásenie a vráti jeho nonce, aby sa dalo doručiť hlásenie okna. */
function begin() {
  const view = renderHook(() => useGoogleLogin({ onStart: jest.fn(), onError }));
  act(() => view.result.current.handleGoogleLogin());
  const nonce = sessionStorage.getItem('oauth_nonce');
  expect(nonce).not.toBeNull();
  return { view, nonce };
}

/** Doručí hlásenie z okna callbacku z vlastného pôvodu. */
async function message(data: unknown) {
  await act(async () => {
    window.dispatchEvent(new MessageEvent('message', { data, origin: window.location.origin }));
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  setCurrentAccountId(null);
  mockKatalog = en as unknown as Katalog;
  onError = jest.fn();
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => 'error-code-nonce' } });
  jest.spyOn(window, 'open').mockImplementation(() => ({ closed: false, close: jest.fn() } as unknown as Window));
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
  setCurrentAccountId(null);
  if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
});

describe('hlásenie s kódom chyby', () => {
  it.each(GOOGLE_OAUTH_ERROR_CODES)('kód %s ukáže text v jazyku okna prihlásenia a nie text z okna callbacku', async (kod) => {
    const { nonce } = begin();

    await message({
      type: 'OAUTH_ERROR',
      nonce,
      error: sk.apiErrors[kod as keyof typeof sk.apiErrors],
      error_code: kod,
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(en.apiErrors[kod as keyof typeof en.apiErrors]);
  });

  it('rovnaké hlásenie ukáže v češtine český text, ak má okno prihlásenia češtinu', async () => {
    mockKatalog = cs as unknown as Katalog;
    const { nonce } = begin();

    await message({ type: 'OAUTH_ERROR', nonce, error: sk.apiErrors.no_code, error_code: 'no_code' });

    expect(onError).toHaveBeenCalledWith(cs.apiErrors.no_code);
  });

  it('po zmene jazyka počas otvoreného pokusu ukáže chybu v novom jazyku', async () => {
    mockKatalog = sk as unknown as Katalog;
    const { view, nonce } = begin();
    mockKatalog = en as unknown as Katalog;
    view.rerender();

    await message({ type: 'OAUTH_ERROR', nonce, error_code: 'no_code' });

    expect(window.open).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(en.apiErrors.no_code);
  });

  it('kód null (neznáma hodnota v adrese) ukáže všeobecný text v jazyku okna', async () => {
    const { nonce } = begin();

    await message({ type: 'OAUTH_ERROR', nonce, error: sk.auth.oauthLoginFailed, error_code: null });

    expect(onError).toHaveBeenCalledWith(en.auth.oauthLoginFailed);
  });

  it('neznámy kód v hlásení nikdy nevypíše a ukáže všeobecný text', async () => {
    const { nonce } = begin();

    await message({ type: 'OAUTH_ERROR', nonce, error: 'x', error_code: 'nieco_ine' });

    expect(onError).toHaveBeenCalledWith(en.auth.oauthLoginFailed);
    expect(onError).not.toHaveBeenCalledWith(expect.stringContaining('nieco_ine'));
  });
});

describe('staršie hlásenie bez kódu chyby', () => {
  it('ukáže text z poľa error tak, ako prišiel (E2E testy a staršie okno callbacku)', async () => {
    const { nonce } = begin();

    await message({ type: 'OAUTH_ERROR', nonce, error: 'Controlled OAuth rejection' });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('Controlled OAuth rejection');
  });

  it('bez textu aj bez kódu ukáže všeobecnú chybu prihlásenia cez Google', async () => {
    const { nonce } = begin();

    await message({ type: 'OAUTH_ERROR', nonce });

    expect(onError).toHaveBeenCalledWith(en.auth.googleLoginFailed);
  });
});
