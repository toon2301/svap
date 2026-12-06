import { renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { LanguageProvider, useLanguage } from '../LanguageContext';
import { getApiErrorMessage } from '@/lib/apiError';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

/**
 * Kód `server_error` (nález 412): neočakávaná chyba servera (stav 500). Server pošle slovenský text s kódom a aplikácia
 * ho zobrazí v jazyku rozhrania, nie anglickú vetu „Internal server error“. Zhodu kódu s backendom stráži
 * `test_api_error_codes_catalogs.py`, telo odpovede `test_middleware_server_error_code.py`.
 */

const KATALOGY: Record<string, { apiErrors?: Record<string, string> }> = { sk, cs, pl, en, de, hu };

const TEXT_SERVERA = 'Došlo k neočakávanej chybe. Skúste to znovu neskôr.';

// Očakávané preklady sú zadané pevne, nie z katalógov, ktoré sa testujú (čakajú na kontrolu rodenými hovorcami, nález 176).
const PREKLADY = {
  cs: 'Došlo k neočekávané chybě. Zkuste to znovu později.',
  pl: 'Wystąpił nieoczekiwany błąd. Spróbuj ponownie później.',
  en: 'An unexpected error occurred. Please try again later.',
  de: 'Es ist ein unerwarteter Fehler aufgetreten. Bitte versuche es später erneut.',
  hu: 'Váratlan hiba történt. Próbáld újra később.',
} as const;

/** Chyba axiosu s telom odpovede 500 tak, ako ho posiela `GlobalErrorHandlingMiddleware.process_exception`. */
const chyba500 = {
  isAxiosError: true,
  message: 'Request failed with status code 500',
  response: {
    status: 500,
    data: {
      error: TEXT_SERVERA,
      error_code: 'server_error',
      message: TEXT_SERVERA,
      code: 'INTERNAL_ERROR',
      timestamp: '2026-12-06 10:00:00+00:00',
    },
  },
};

const wrapper = ({ children }: PropsWithChildren) => <LanguageProvider>{children}</LanguageProvider>;
const originalFetch = global.fetch;

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
  // Čerstvý výsledok zisťovania krajiny v úložisku (bez volania `ipapi.co`).
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }));
});

afterEach(() => {
  global.fetch = originalFetch;
  setApiErrorTranslator(null);
});

describe('katalógy chybových kódov apiErrors: neočakávaná chyba servera (nález 412)', () => {
  it('slovenský katalóg obsahuje presne text, ktorý posiela server', () => {
    expect(sk.apiErrors.server_error).toBe(TEXT_SERVERA);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s má neprázdny preklad bez zástupných znakov', (jazyk) => {
    const text = KATALOGY[jazyk].apiErrors?.server_error;
    expect(typeof text).toBe('string');
    expect(String(text).trim()).not.toBe('');
    expect(String(text)).not.toMatch(/[{}]/);
  });

  it.each(['cs', 'pl', 'en', 'de', 'hu'])('jazyk %s: preklad nie je totožný so slovenčinou', (jazyk) => {
    expect(KATALOGY[jazyk].apiErrors?.server_error).not.toBe(sk.apiErrors.server_error);
  });

  it('anglický preklad nie je anglická veta zo starého tela odpovede', () => {
    expect(en.apiErrors.server_error).not.toBe('Internal server error');
  });
});

describe('LanguageProvider: neočakávaná chyba servera podľa kódu (nález 412)', () => {
  it.each(Object.entries(PREKLADY))('jazyk %s: chyba 500 sa zobrazí preložená, nie anglická veta', (jazyk, ocakavany) => {
    localStorage.setItem('appLocale', jazyk);
    renderHook(useLanguage, { wrapper });

    const text = getApiErrorMessage(chyba500, 'Záložný text');

    expect(text).toBe(ocakavany);
    expect(text).not.toMatch(/Internal server error|Request failed/);
  });

  it('slovenčina ostáva pri texte zo servera', () => {
    localStorage.setItem('appLocale', 'sk');
    renderHook(useLanguage, { wrapper });

    expect(getApiErrorMessage(chyba500, 'Záložný text')).toBe(TEXT_SERVERA);
  });
});
