/**
 * Chyby prihlásenia cez Google na stránke callbacku (nález 395): backend presmeruje okno na `/auth/callback?error=<kód>`.
 * Stránka ukáže preklad známeho kódu v jazyku rozhrania a rovnaký text pošle otvárajúcemu oknu; neznámu hodnotu z adresy
 * nikdy nevypíše (nahradí ju všeobecný text), aby sa cez odkaz nedal do okna dostať cudzí text.
 */
import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import en from '../../../../../messages/en.json';
import sk from '../../../../../messages/sk.json';
import { GOOGLE_OAUTH_ERROR_CODES } from '@/lib/googleOAuthErrors';
import OAuthCallback from '../page';

let mockSearchParams: URLSearchParams;
let mockKatalog: { apiErrors: Record<string, string>; auth: Record<string, string> } = sk;

/** Prekladač ako v aplikácii: hodnota z katalógu v zvolenom jazyku, inak `fallback`, inak samotný kľúč. */
const mockTranslate = (key: string, fallback?: string): string => {
  const [oblast, kluc] = key.split('.');
  const hodnota = (mockKatalog as unknown as Record<string, Record<string, string>>)[oblast]?.[kluc];
  return typeof hodnota === 'string' ? hodnota : (fallback ?? key);
};
jest.mock('next/navigation', () => ({ useSearchParams: () => mockSearchParams }));
jest.mock('@/contexts/ThemeContext', () => ({ useTheme: () => ({ theme: 'light' }) }));
jest.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ t: mockTranslate }) }));
jest.mock('@/utils/clientLogging', () => ({ logClientDebug: jest.fn(), logClientError: jest.fn() }));

const NONCE = 'callback-attempt-nonce';
const originalOpener = Object.getOwnPropertyDescriptor(window, 'opener');
let postMessage: jest.Mock;

/** Vykreslí skutočnú stránku callbacku len s adresou a otvárajúcim oknom pod kontrolou testu. */
function otvorCallback(query: string) {
  mockSearchParams = new URLSearchParams(query);
  return render(<OAuthCallback />);
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem('oauth_nonce', NONCE);
  mockKatalog = sk;
  postMessage = jest.fn();
  Object.defineProperty(window, 'opener', { configurable: true, writable: true, value: { postMessage } });
  jest.spyOn(window, 'close').mockImplementation(() => {});
});

afterEach(async () => {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
  cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
  if (originalOpener) Object.defineProperty(window, 'opener', originalOpener);
  else delete (window as unknown as Record<string, unknown>).opener;
});

describe.each(GOOGLE_OAUTH_ERROR_CODES)('chyba prihlásenia cez Google s kódom %s', (kod) => {
  it('v slovenčine ukáže preklad v okne a pošle ho otvárajúcemu oknu', () => {
    otvorCallback(`error=${kod}`);

    expect(screen.getByRole('heading', { name: sk.auth.loginError })).toBeVisible();
    expect(screen.getByText(sk.apiErrors[kod])).toBeVisible();
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'OAUTH_ERROR', nonce: NONCE, error: sk.apiErrors[kod], error_code: kod },
      window.location.origin,
    );
  });

  it('v angličtine ukáže anglický preklad aj v správe pre otvárajúce okno', () => {
    mockKatalog = en;
    otvorCallback(`error=${kod}`);

    expect(screen.getByText(en.apiErrors[kod])).toBeVisible();
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'OAUTH_ERROR', nonce: NONCE, error: en.apiErrors[kod], error_code: kod },
      window.location.origin,
    );
  });

  it('nevypíše kód, predponu „OAuth“ ani dvojbodku z pôvodného formátu', () => {
    otvorCallback(`error=${kod}`);

    const sprava = (postMessage.mock.calls[0][0] as { error: string }).error;
    expect(sprava).not.toContain(kod);
    expect(sprava).not.toMatch(/oauth/i);
    expect(sprava).not.toContain(':');
    expect(screen.queryByText(new RegExp(kod))).toBeNull();
  });
});

describe('neznáma hodnota chyby v adrese', () => {
  it.each([
    'access_denied',
    'NO_CODE',
    'no_code ',
    'apiErrors.no_code',
    '__proto__',
    'constructor',
    'toString',
    '<img src=x onerror=alert(1)>',
    'Vaše heslo je 1234',
  ])('hodnota „%s“ ukáže len všeobecný text a nič z adresy', (hodnota) => {
    otvorCallback(`error=${encodeURIComponent(hodnota)}`);

    expect(screen.getByText(sk.auth.oauthLoginFailed)).toBeVisible();
    expect(screen.queryByText(hodnota, { exact: false })).toBeNull();
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'OAUTH_ERROR', nonce: NONCE, error: sk.auth.oauthLoginFailed, error_code: null },
      window.location.origin,
    );
  });

  it('známy kód, ktorý v katalógu nemá preklad, ukáže všeobecný text', () => {
    mockKatalog = { apiErrors: {}, auth: sk.auth };
    otvorCallback('error=no_email');

    expect(screen.getByText(sk.auth.oauthLoginFailed)).toBeVisible();
    // Kód je známy, takže ide ďalej: otvárajúce okno ho preloží vo svojom katalógu.
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'OAUTH_ERROR', nonce: NONCE, error: sk.auth.oauthLoginFailed, error_code: 'no_email' },
      window.location.origin,
    );
  });

  it('prázdna hodnota (`error=`) nie je chyba z backendu a stránka ukáže všeobecný text', () => {
    otvorCallback('error=');

    expect(screen.getByText(sk.auth.oauthLoginFailed)).toBeVisible();
  });
});

describe('okno bez otvárajúceho okna', () => {
  it('ukáže preklad kódu a nič neposiela', () => {
    Object.defineProperty(window, 'opener', { configurable: true, writable: true, value: null });
    otvorCallback('error=invalid_state');

    expect(screen.getByText(sk.apiErrors.invalid_state)).toBeVisible();
    expect(postMessage).not.toHaveBeenCalled();
  });
});
