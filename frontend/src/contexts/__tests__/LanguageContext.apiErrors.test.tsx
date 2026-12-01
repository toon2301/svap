import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { LanguageProvider, useLanguage } from '../LanguageContext';
import { getApiErrorMessage, getFieldErrorMessage } from '@/lib/apiError';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

const wrapper = ({ children }: PropsWithChildren) => <LanguageProvider>{children}</LanguageProvider>;

const originalFetch = global.fetch;

/** Čerstvý výsledok zisťovania krajiny v úložisku (bez volania `ipapi.co`). */
const detectCountry = () =>
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }));

/** Chyba servera tak, ako ju vráti backend recenzií (nález 385): slovenský text a kód. */
const recenziaNenajdena = {
  isAxiosError: true,
  response: { status: 404, data: { error: 'Recenzia nebola nájdená', error_code: 'review_not_found' } },
};

const chybaPoliaRecenzie = {
  isAxiosError: true,
  response: {
    status: 400,
    data: {
      rating: ['Hodnotenie musí byť medzi 0.0 a 5.0.'],
      error_codes: { rating: ['review_rating_range'] },
    },
  },
};

const PREKLADY_CHYBY_RECENZIE = {
  cs: ['Recenze nebyla nalezena', 'Hodnocení musí být mezi 0,0 a 5,0.'],
  pl: ['Nie znaleziono opinii', 'Ocena musi mieścić się między 0,0 a 5,0.'],
  en: ['Review not found', 'The rating must be between 0.0 and 5.0.'],
  de: ['Bewertung nicht gefunden', 'Die Bewertung muss zwischen 0,0 und 5,0 liegen.'],
  hu: ['Az értékelés nem található', 'Az értékelésnek 0,0 és 5,0 között kell lennie.'],
} as const;

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
  detectCountry();
});

afterEach(() => {
  global.fetch = originalFetch;
  setApiErrorTranslator(null);
});

describe('LanguageProvider: preklad chýb servera podľa kódu (nález 385)', () => {
  it.each(Object.entries(PREKLADY_CHYBY_RECENZIE))(
    'jazyk %s: chyba s kódom sa zobrazí preložená z katalógu, aj chyba poľa',
    (locale, [textChyby, textPola]) => {
      localStorage.setItem('appLocale', locale);
      renderHook(useLanguage, { wrapper });

      expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe(textChyby);
      expect(getFieldErrorMessage(recenziaNenajdena, 'Záloha')).toBe(textChyby);
      expect(getFieldErrorMessage(chybaPoliaRecenzie, 'Záloha')).toBe(textPola);
    },
  );

  it('slovenčina ostáva pri texte zo servera', () => {
    localStorage.setItem('appLocale', 'sk');
    renderHook(useLanguage, { wrapper });

    expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe('Recenzia nebola nájdená');
    expect(getFieldErrorMessage(chybaPoliaRecenzie, 'Záloha')).toBe('Hodnotenie musí byť medzi 0.0 a 5.0.');
  });

  it('slovenčina ukáže text s poradovým číslom presne tak, ako ho poslal server; preklad poradové číslo vynechá', () => {
    const plusNieJeText = {
      response: { data: { pros: ['Plus #3 musí byť text.'], error_codes: { pros: ['review_pro_not_text'] } } },
    };
    localStorage.setItem('appLocale', 'sk');
    const hook = renderHook(useLanguage, { wrapper });
    expect(getFieldErrorMessage(plusNieJeText, 'Záloha')).toBe('Plus #3 musí byť text.');

    act(() => hook.result.current.setLocale('en'));
    expect(getFieldErrorMessage(plusNieJeText, 'Záloha')).toBe('A pro must be text.');
  });

  it('kód, ktorý katalóg nepozná, ukáže text zo servera', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });
    const nepoznamyKod = { response: { data: { error: 'Nová chyba', error_code: 'kod_ktory_nema_preklad' } } };

    expect(getApiErrorMessage(nepoznamyKod, 'Záloha')).toBe('Nová chyba');
  });

  it('po zmene jazyka sa použije katalóg nového jazyka a po návrate na slovenčinu text zo servera', () => {
    localStorage.setItem('appLocale', 'en');
    const hook = renderHook(useLanguage, { wrapper });
    expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe('Review not found');

    act(() => hook.result.current.setLocale('de'));
    expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe('Bewertung nicht gefunden');

    act(() => hook.result.current.setLocale('sk'));
    expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe('Recenzia nebola nájdená');
  });

  it('po odpojení providera sa prekladač zruší a chyba ostane v jazyku servera', () => {
    localStorage.setItem('appLocale', 'en');
    const hook = renderHook(useLanguage, { wrapper });
    expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe('Review not found');

    hook.unmount();
    expect(getApiErrorMessage(recenziaNenajdena, 'Záloha')).toBe('Recenzia nebola nájdená');
  });
});
