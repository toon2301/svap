import { renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { LanguageProvider, useLanguage } from '../LanguageContext';
import { getMessagingErrorMessage } from '@/components/dashboard/modules/messages/messagingApi';
import { messagingServerErrorText } from '@/components/dashboard/modules/messages/messagingServerErrorText';
import { getApiErrorMessage, getServerErrorText } from '@/lib/apiError';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

/**
 * Všeobecná obálka chýb servera (nález 385, časť 5J, K80, R112): chyba 400 nesie `error_code: invalid_data`, ostatné
 * chyby DRF (404, 403, 405 a ďalšie) `error_code: request_failed` a odpoveď 429 obmedzenia bez vlastného kódu
 * `error_code: rate_limited` (vyhľadávanie si drží vlastnú vetu s kódom `search_rate_limited`, lebo sa ukazuje na
 * stránke vyhľadávania). Slovenské vety obálky sa nemenia, v ostatných jazykoch sa ukáže preklad. Zhodu kódov
 * a slovenských viet so serverom stráži `test_api_error_codes_catalogs.py`, telo odpovede `backend/tests/test_api_error_codes_obalka.py`
 * (400 a ostatné chyby) a `backend/tests/test_api_error_codes_rate_limit.py` (429).
 */

const KATALOGY: Record<string, { apiErrors?: Record<string, string> }> = { sk, cs, pl, en, de, hu };

const TEXT_VSEOBECNA_CHYBA = 'Došlo k chybe pri spracovaní požiadavky';
const TEXT_NEPLATNE_UDAJE = 'Neplatné údaje';
const TEXT_PRILIS_VELA_POKUSOV = 'Príliš veľa pokusov. Skúste to znovu neskôr.';
const TEXT_PRILIS_VELA_VYHLADAVANI = 'Príliš veľa vyhľadávaní. Skúste to prosím o chvíľu.';

// Očakávané preklady sú zadané pevne, nie z katalógov, ktoré sa testujú (čakajú na kontrolu rodenými hovorcami, nález 176).
const PREKLADY_VSEOBECNEJ_CHYBY = {
  cs: 'Při zpracování požadavku došlo k chybě',
  pl: 'Podczas przetwarzania żądania wystąpił błąd',
  en: 'An error occurred while processing the request',
  de: 'Bei der Verarbeitung der Anfrage ist ein Fehler aufgetreten',
  hu: 'Hiba történt a kérés feldolgozása közben',
} as const;

const PREKLADY_NEPLATNYCH_UDAJOV = {
  cs: 'Zadané údaje nejsou platné',
  pl: 'Nieprawidłowe dane',
  en: 'Invalid data',
  de: 'Ungültige Angaben',
  hu: 'Érvénytelen adatok',
} as const;

const PREKLADY_PRILIS_VELA_POKUSOV = {
  cs: 'Příliš mnoho pokusů. Zkuste to znovu později.',
  pl: 'Zbyt wiele prób. Spróbuj ponownie później.',
  en: 'Too many attempts. Please try again later.',
  de: 'Zu viele Versuche. Bitte versuche es später erneut.',
  hu: 'Túl sok próbálkozás. Próbáld újra később.',
} as const;

/** Chyba axiosu s obálkou, ktorú posiela `custom_exception_handler` (staršie polia ostali). */
const chybaObalky = (stav: number, text: string, kod: string, vyssie: Record<string, unknown> = {}) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: {
    status: stav,
    data: {
      error: text,
      error_code: kod,
      message: text,
      code: 'NOT_FOUND',
      details: null,
      timestamp: '2026-12-08 10:00:00+00:00',
      ...vyssie,
    },
  },
});

const PREKLADY_PRILIS_VELA_VYHLADAVANI = {
  cs: 'Příliš mnoho vyhledávání. Zkuste to prosím za chvíli.',
  pl: 'Zbyt wiele wyszukiwań. Spróbuj ponownie za chwilę.',
  en: 'Too many searches. Please try again in a moment.',
  de: 'Zu viele Suchanfragen. Bitte versuche es in einem Moment erneut.',
  hu: 'Túl sok keresés. Próbáld újra egy pillanat múlva.',
} as const;

/** Odpoveď 429 obmedzenia bez vlastného kódu (`rate_limit` v `swaply/rate_limiting.py`): kľúče ako posiela server. */
const chyba429 = (kod = 'rate_limited', text = TEXT_PRILIS_VELA_POKUSOV) =>
  chybaObalky(429, text, kod, { code: 'RATE_LIMITED', remaining_attempts: 0, reset_time: '2026-12-08T10:01:00+00:00' });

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

describe('katalógy chybových kódov apiErrors: všeobecná obálka chýb (časť 5J nálezu 385)', () => {
  it('slovenský katalóg obsahuje presné vety, ktoré posiela server', () => {
    expect(sk.apiErrors.request_failed).toBe(TEXT_VSEOBECNA_CHYBA);
    expect(sk.apiErrors.invalid_data).toBe(TEXT_NEPLATNE_UDAJE);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s má neprázdny preklad bez zástupných znakov', (jazyk) => {
    for (const kod of ['request_failed', 'invalid_data']) {
      const text = KATALOGY[jazyk].apiErrors?.[kod];
      expect({ kod, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jeText: true });
      expect({ kod, zastupnyZnak: /[{}]/.test(String(text)) }).toEqual({ kod, zastupnyZnak: false });
    }
  });

  it.each(['cs', 'pl', 'en', 'de', 'hu'])('jazyk %s: preklad všeobecnej chyby nie je totožný so slovenčinou', (jazyk) => {
    expect(KATALOGY[jazyk].apiErrors?.request_failed).not.toBe(sk.apiErrors.request_failed);
  });
});

describe('LanguageProvider: všeobecná obálka chýb podľa kódu (časť 5J nálezu 385)', () => {
  it.each(Object.entries(PREKLADY_VSEOBECNEJ_CHYBY))('jazyk %s: chyby 404, 403 a 405 sa ukážu preložené', (jazyk, ocakavany) => {
    localStorage.setItem('appLocale', jazyk);
    renderHook(useLanguage, { wrapper });

    for (const stav of [404, 403, 405]) {
      const chyba = chybaObalky(stav, TEXT_VSEOBECNA_CHYBA, 'request_failed');
      expect({ stav, text: getApiErrorMessage(chyba, 'Záložný text') }).toEqual({ stav, text: ocakavany });
      expect({ stav, text: messagingServerErrorText(chyba) }).toEqual({ stav, text: ocakavany });
    }
  });

  it.each(Object.entries(PREKLADY_NEPLATNYCH_UDAJOV))('jazyk %s: chyba 400 bez textu poľa sa ukáže preložená', (jazyk, ocakavany) => {
    localStorage.setItem('appLocale', jazyk);
    renderHook(useLanguage, { wrapper });

    const chyba = chybaObalky(400, TEXT_NEPLATNE_UDAJE, 'invalid_data', { code: 'VALIDATION_ERROR', validation_errors: { pole: ['Povinné pole.'] } });

    expect(getApiErrorMessage(chyba, 'Záložný text')).toBe(ocakavany);
  });

  it('slovenčina ostáva pri vete zo servera', () => {
    localStorage.setItem('appLocale', 'sk');
    renderHook(useLanguage, { wrapper });

    expect(getApiErrorMessage(chybaObalky(404, TEXT_VSEOBECNA_CHYBA, 'request_failed'), 'Záložný text')).toBe(TEXT_VSEOBECNA_CHYBA);
    expect(getApiErrorMessage(chybaObalky(400, TEXT_NEPLATNE_UDAJE, 'invalid_data'), 'Záložný text')).toBe(TEXT_NEPLATNE_UDAJE);
  });

  it('staršia odpoveď bez kódu ukáže vetu zo servera aj v angličtine', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });

    const bezKodu = chybaObalky(404, TEXT_VSEOBECNA_CHYBA, 'request_failed');
    delete (bezKodu.response.data as Record<string, unknown>).error_code;

    expect(getApiErrorMessage(bezKodu, 'Záložný text')).toBe(TEXT_VSEOBECNA_CHYBA);
  });
});

describe('katalógy chybových kódov apiErrors: kódy odpovede 429 (časť 5J nálezu 385)', () => {
  it('slovenský katalóg obsahuje presné vety, ktoré posiela server', () => {
    expect(sk.apiErrors.rate_limited).toBe(TEXT_PRILIS_VELA_POKUSOV);
    expect(sk.apiErrors.search_rate_limited).toBe(TEXT_PRILIS_VELA_VYHLADAVANI);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s má neprázdny preklad bez zástupných znakov', (jazyk) => {
    for (const kod of ['rate_limited', 'search_rate_limited']) {
      const text = KATALOGY[jazyk].apiErrors?.[kod];
      expect({ kod, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jeText: true });
      expect({ kod, zastupnyZnak: /[{}]/.test(String(text)) }).toEqual({ kod, zastupnyZnak: false });
    }
  });

  it.each(['cs', 'pl', 'en', 'de', 'hu'])('jazyk %s: preklady nie sú totožné so slovenčinou', (jazyk) => {
    expect(KATALOGY[jazyk].apiErrors?.rate_limited).not.toBe(sk.apiErrors.rate_limited);
    expect(KATALOGY[jazyk].apiErrors?.search_rate_limited).not.toBe(sk.apiErrors.search_rate_limited);
  });
});

describe('LanguageProvider: odpoveď 429 podľa kódu (časť 5J nálezu 385)', () => {
  it.each(Object.entries(PREKLADY_PRILIS_VELA_POKUSOV))('jazyk %s: odpoveď 429 sa ukáže preložená', (jazyk, ocakavany) => {
    localStorage.setItem('appLocale', jazyk);
    renderHook(useLanguage, { wrapper });

    expect(getApiErrorMessage(chyba429(), 'Záložný text')).toBe(ocakavany);
    expect(messagingServerErrorText(chyba429())).toBe(ocakavany);
  });

  it.each(Object.entries(PREKLADY_PRILIS_VELA_POKUSOV))(
    'jazyk %s: čítač chýb správ pri 429 ukáže preklad namiesto pevnej vety rozhrania',
    (jazyk, ocakavany) => {
      localStorage.setItem('appLocale', jazyk);
      renderHook(useLanguage, { wrapper });

      const text = getMessagingErrorMessage(chyba429(), { fallback: 'Záložný text', rateLimitFallback: 'Pevná veta rozhrania' });

      expect(text).toBe(ocakavany);
    },
  );

  it('slovenčina ostáva pri vete zo servera', () => {
    localStorage.setItem('appLocale', 'sk');
    renderHook(useLanguage, { wrapper });

    expect(getApiErrorMessage(chyba429(), 'Záložný text')).toBe(TEXT_PRILIS_VELA_POKUSOV);
  });

  it.each(Object.entries(PREKLADY_PRILIS_VELA_VYHLADAVANI))(
    'jazyk %s: odpoveď 429 pri vyhľadávaní sa ukáže preložená aj na stránke vyhľadávania',
    (jazyk, ocakavany) => {
      localStorage.setItem('appLocale', jazyk);
      renderHook(useLanguage, { wrapper });

      const chyba = chyba429('search_rate_limited', TEXT_PRILIS_VELA_VYHLADAVANI);

      // Stránka vyhľadávania číta text chyby cez `getServerErrorText`, ostatné miesta cez `getApiErrorMessage`.
      expect(getServerErrorText(chyba)).toBe(ocakavany);
      expect(getApiErrorMessage(chyba, 'Záložný text')).toBe(ocakavany);
      expect(ocakavany).not.toBe(PREKLADY_PRILIS_VELA_POKUSOV[jazyk as keyof typeof PREKLADY_PRILIS_VELA_POKUSOV]);
    },
  );

  it('vyhľadávanie v slovenčine ostáva pri doterajšej vete zo servera', () => {
    localStorage.setItem('appLocale', 'sk');
    renderHook(useLanguage, { wrapper });

    expect(getServerErrorText(chyba429('search_rate_limited', TEXT_PRILIS_VELA_VYHLADAVANI))).toBe(TEXT_PRILIS_VELA_VYHLADAVANI);
  });

  it('obmedzenie správ s vlastným kódom si drží vlastnú vetu, nie všeobecný preklad', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });

    const vlastny = chyba429('messaging_send_rate_limited', 'Príliš veľa odoslaných správ. Skúste to prosím znova neskôr.');
    const text = getApiErrorMessage(vlastny, 'Záložný text');

    expect(text).not.toBe(PREKLADY_PRILIS_VELA_POKUSOV.en);
    expect(text).toBe(en.apiErrors.messaging_send_rate_limited);
  });

  it('staršia odpoveď 429 bez kódu ukáže vetu zo servera aj v angličtine', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });

    const bezKodu = chyba429();
    delete (bezKodu.response.data as Record<string, unknown>).error_code;

    expect(getApiErrorMessage(bezKodu, 'Záložný text')).toBe(TEXT_PRILIS_VELA_POKUSOV);
  });
});
