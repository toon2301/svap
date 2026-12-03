/**
 * Stránka callbacku Google prihlásenia so skutočným `LanguageProvider` (nález 401).
 *
 * Provider začína v slovenčine a uložený jazyk načíta až v neskoršom efekte; efekt potomka (stránky) sa spustí skôr ako efekt
 * rodiča. Text chyby sa preto nesmie zostaviť a uložiť pri prvom spracovaní adresy, ale až pri vykreslení. Globálny mock jazyka
 * v `jest.setup.js` je vždy slovenský a načítanie jazyka nepozná, preto túto chybu testy K72 nezachytili (ručný test K72
 * s angličtinou: nadpis a tlačidlo po anglicky, text chyby po slovensky).
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { GOOGLE_OAUTH_ERROR_CODES } from '@/lib/googleOAuthErrors';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import OAuthCallback from '../page';

jest.unmock('@/contexts/LanguageContext');

let mockSearchParams: URLSearchParams;
jest.mock('next/navigation', () => ({ useSearchParams: () => mockSearchParams }));
jest.mock('@/contexts/ThemeContext', () => ({ useTheme: () => ({ theme: 'light' }) }));
jest.mock('@/utils/clientLogging', () => ({ logClientDebug: jest.fn(), logClientError: jest.fn() }));

type Katalog = { apiErrors: Record<string, string>; auth: Record<string, string> };
const KATALOGY = { sk, en, cs, pl, de, hu } as unknown as Record<'sk' | 'en' | 'cs' | 'pl' | 'de' | 'hu', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;

const NONCE = 'callback-language-nonce';
const originalOpener = Object.getOwnPropertyDescriptor(window, 'opener');
let postMessage: jest.Mock;

/** Tlačidlo, ktoré ako používateľ prepne jazyk až po zobrazení stránky. */
function PrepniNaAngliccinu() {
  const { setLocale } = useLanguage();
  return <button onClick={() => setLocale('en')}>prepni jazyk</button>;
}

/** Vykreslí skutočnú stránku callbacku pod skutočným poskytovateľom jazyka, s uloženým jazykom ako v prehliadači. */
function otvorCallback(query: string, ulozenyJazyk?: string) {
  mockSearchParams = new URLSearchParams(query);
  if (ulozenyJazyk) localStorage.setItem('appLocale', ulozenyJazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  return render(
    <LanguageProvider>
      <OAuthCallback />
      <PrepniNaAngliccinu />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem('oauth_nonce', NONCE);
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
  localStorage.clear();
  if (originalOpener) Object.defineProperty(window, 'opener', originalOpener);
  else delete (window as unknown as Record<string, unknown>).opener;
});

describe.each(JAZYKY)('uložený jazyk %s', (jazyk) => {
  const katalog = KATALOGY[jazyk];

  it.each(GOOGLE_OAUTH_ERROR_CODES)('kód %s ukáže nadpis aj text chyby v tomto jazyku', (kod) => {
    otvorCallback(`error=${kod}`, jazyk);

    expect(screen.getByRole('heading', { name: katalog.auth.loginError })).toBeVisible();
    expect(screen.getByText(katalog.apiErrors[kod])).toBeVisible();
  });

  it('neznáma hodnota v adrese ukáže všeobecný text v tomto jazyku a nič z adresy', () => {
    otvorCallback('error=nieco_ine', jazyk);

    expect(screen.getByText(katalog.auth.oauthLoginFailed)).toBeVisible();
    expect(screen.queryByText('nieco_ine', { exact: false })).toBeNull();
  });

  it('adresa bez chyby a bez úspechu ukáže všeobecný text v tomto jazyku', () => {
    otvorCallback('', jazyk);

    expect(screen.getByRole('heading', { name: katalog.auth.loginError })).toBeVisible();
    expect(screen.getByText(katalog.auth.oauthLoginFailed)).toBeVisible();
  });
});

describe('správa pre otvárajúce okno', () => {
  it.each(GOOGLE_OAUTH_ERROR_CODES)('pri uloženej angličtine nesie kód %s, aby text preložilo otvárajúce okno', (kod) => {
    otvorCallback(`error=${kod}`, 'en');

    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'OAUTH_ERROR', nonce: NONCE, error_code: kod }),
      window.location.origin,
    );
  });

  it('neznámu hodnotu z adresy nepošle: kód je `null`', () => {
    otvorCallback('error=nieco_ine', 'en');

    expect(postMessage).toHaveBeenCalledTimes(1);
    const sprava = postMessage.mock.calls[0][0] as Record<string, unknown>;
    expect(sprava.error_code).toBeNull();
    expect(JSON.stringify(sprava)).not.toContain('nieco_ine');
  });

  it('adresa bez chyby a bez úspechu pošle kód `null`', () => {
    otvorCallback('', 'en');

    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'OAUTH_ERROR', nonce: NONCE, error_code: null }),
      window.location.origin,
    );
  });

  it('správu pošle práve raz a okno zavrie raz aj po zmene jazyka', async () => {
    otvorCallback('error=no_code');

    fireEvent.click(screen.getByText('prepni jazyk'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(3000);
    });

    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(window.close).toHaveBeenCalledTimes(1);
  });
});

describe('zmena jazyka po zobrazení chyby', () => {
  it('text chyby sa prepne spolu s nadpisom, nie je zamrznutý v pôvodnom jazyku', () => {
    otvorCallback('error=invalid_state');
    expect(screen.getByText(sk.apiErrors.invalid_state)).toBeVisible();

    fireEvent.click(screen.getByText('prepni jazyk'));

    expect(screen.getByRole('heading', { name: en.auth.loginError })).toBeVisible();
    expect(screen.getByText(en.apiErrors.invalid_state)).toBeVisible();
    expect(screen.queryByText(sk.apiErrors.invalid_state)).toBeNull();
  });
});
