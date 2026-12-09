import { renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import sk from '../../../../../messages/sk.json';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import { getMessagingErrorMessage } from './messagingApi';

jest.unmock('@/contexts/LanguageContext');

/**
 * Dôvod odmietnutia fotky v správe (časť 5D nálezu 385, K80, R112): server pošle dôvod ako `error` s `error_code`
 * (pri veľkosti a prípone aj s `error_params`) a bez `validation_errors.image`. `getMessagingErrorMessage` ho ukáže
 * v jazyku rozhrania a `messagingApi.ts` sa nemení. Test beží so skutočným `LanguageProvider` a katalógmi aplikácie,
 * preklady sú zadané pevne (čakajú na kontrolu rodenými hovorcami, nález 176). Odpovede servera kontroluje
 * `backend/tests/test_api_error_codes_messaging_photos.py`.
 */

const POVOLENE = '.jpg, .jpeg, .png, .gif, .webp, .heic, .heif';

type Kod =
  | 'image_too_large'
  | 'image_type_not_allowed'
  | 'image_invalid_content'
  | 'image_moderation_rejected'
  | 'image_moderation_failed';

/** Odpoveď servera pre každý kód: text po slovensky tak, ako ho posiela server, a hodnoty pre preklad. */
const ODPOVEDE: Record<Kod, { error: string; error_params?: Record<string, unknown> }> = {
  image_too_large: {
    error: 'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
    error_params: { max_mb: 5 },
  },
  image_type_not_allowed: {
    error: `Neplatný typ súboru. Povolené sú: ${POVOLENE}.`,
    error_params: { allowed: POVOLENE },
  },
  image_invalid_content: { error: 'Súbor nie je platný obrázok (neznámy alebo poškodený formát).' },
  image_moderation_rejected: { error: 'Fotka nebola prijatá kvôli nevhodnému obsahu.' },
  image_moderation_failed: { error: 'Kontrola bezpečnosti obrázka zlyhala, skúste neskôr.' },
};

const KODY = Object.keys(ODPOVEDE) as Kod[];

const PREKLADY: Record<string, Record<Kod, string>> = {
  cs: {
    image_too_large: 'Obrázek je příliš velký. Maximální velikost je 5 MB.',
    image_type_not_allowed: `Neplatný typ souboru. Povolené jsou: ${POVOLENE}.`,
    image_invalid_content: 'Soubor není platný obrázek (neznámý nebo poškozený formát).',
    image_moderation_rejected: 'Fotka nebyla přijata kvůli nevhodnému obsahu.',
    image_moderation_failed: 'Kontrola bezpečnosti obrázku selhala, zkuste to později.',
  },
  pl: {
    image_too_large: 'Obraz jest zbyt duży. Maksymalny rozmiar to 5 MB.',
    image_type_not_allowed: `Nieprawidłowy typ pliku. Dozwolone są: ${POVOLENE}.`,
    image_invalid_content: 'Plik nie jest prawidłowym obrazem (nieznany lub uszkodzony format).',
    image_moderation_rejected: 'Zdjęcie nie zostało zaakceptowane ze względu na nieodpowiednią treść.',
    image_moderation_failed: 'Kontrola bezpieczeństwa obrazu nie powiodła się, spróbuj później.',
  },
  en: {
    image_too_large: 'The image is too large. The maximum size is 5 MB.',
    image_type_not_allowed: `Invalid file type. Allowed types: ${POVOLENE}.`,
    image_invalid_content: 'The file is not a valid image (unknown or corrupted format).',
    image_moderation_rejected: 'Photo was not accepted due to inappropriate content.',
    image_moderation_failed: 'The image safety check failed. Please try again later.',
  },
  de: {
    image_too_large: 'Das Bild ist zu groß. Die maximale Größe beträgt 5 MB.',
    image_type_not_allowed: `Ungültiger Dateityp. Erlaubt sind: ${POVOLENE}.`,
    image_invalid_content: 'Die Datei ist kein gültiges Bild (unbekanntes oder beschädigtes Format).',
    image_moderation_rejected: 'Das Foto wurde wegen unangemessener Inhalte abgelehnt.',
    image_moderation_failed: 'Die Sicherheitsprüfung des Bildes ist fehlgeschlagen. Bitte versuchen Sie es später erneut.',
  },
  hu: {
    image_too_large: 'A kép túl nagy. A maximális méret 5 MB.',
    image_type_not_allowed: `Érvénytelen fájltípus. Engedélyezett: ${POVOLENE}.`,
    image_invalid_content: 'A fájl nem érvényes kép (ismeretlen vagy sérült formátum).',
    image_moderation_rejected: 'A fotót nem fogadtuk el nem megfelelő tartalom miatt.',
    image_moderation_failed: 'A kép biztonsági ellenőrzése nem sikerült, próbálja újra később.',
  },
};

const ZALOHY = {
  fallback: 'ZALOZNY-TEXT',
  rateLimitFallback: 'ZALOZNY-TEXT-429',
  unavailableFallback: 'ZALOZNY-TEXT-NEDOSTUPNE',
};

/** Chyba axiosu s odpoveďou 400 tak, ako ju posiela server pri odmietnutej fotke (bez `validation_errors`). */
function chybaFotky(kod: Kod, upravy: (telo: Record<string, unknown>) => void = () => undefined) {
  const telo: Record<string, unknown> = { ...ODPOVEDE[kod], error_code: kod };
  upravy(telo);
  return { isAxiosError: true, message: 'Request failed with status code 400', response: { status: 400, data: telo } };
}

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

describe('getMessagingErrorMessage: dôvod odmietnutia fotky v jazyku rozhrania', () => {
  it('slovenské vety v odpovediach servera sú vety zo slovenského katalógu s dosadenými hodnotami', () => {
    for (const kod of KODY) {
      const zKatalogu = sk.apiErrors[kod].replace('{max_mb}', '5').replace('{allowed}', POVOLENE);
      expect({ kod, text: ODPOVEDE[kod].error }).toEqual({ kod, text: zKatalogu });
    }
  });

  it.each(Object.keys(PREKLADY))('jazyk %s: každý dôvod sa ukáže preložený aj pri záložných textoch', (jazyk) => {
    localStorage.setItem('appLocale', jazyk);
    renderHook(useLanguage, { wrapper });

    for (const kod of KODY) {
      const text = getMessagingErrorMessage(chybaFotky(kod), ZALOHY);

      expect({ kod, text }).toEqual({ kod, text: PREKLADY[jazyk][kod] });
    }
  });

  it('slovenčina ostáva pri vete zo servera', () => {
    localStorage.setItem('appLocale', 'sk');
    renderHook(useLanguage, { wrapper });

    for (const kod of KODY) {
      const text = getMessagingErrorMessage(chybaFotky(kod), ZALOHY);

      expect({ kod, text }).toEqual({ kod, text: ODPOVEDE[kod].error });
    }
  });

  it('kód s hodnotou bez `error_params` ukáže text zo servera, nie text so zátvorkami', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });

    for (const kod of ['image_too_large', 'image_type_not_allowed'] as const) {
      const text = getMessagingErrorMessage(chybaFotky(kod, (telo) => delete telo.error_params), ZALOHY);

      expect({ kod, text }).toEqual({ kod, text: ODPOVEDE[kod].error });
    }
  });

  it('starší tvar s `validation_errors.image` ukáže slovenský text bez prekladu, preto ho nový tvar neposiela', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });
    const chyba = chybaFotky('image_invalid_content', (telo) => {
      telo.validation_errors = { image: [ODPOVEDE.image_invalid_content.error] };
    });

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe(ODPOVEDE.image_invalid_content.error);
  });

  it('odpoveď bez kódu (starší server) ukáže text zo servera aj v angličtine', () => {
    localStorage.setItem('appLocale', 'en');
    renderHook(useLanguage, { wrapper });
    const chyba = chybaFotky('image_moderation_rejected', (telo) => delete telo.error_code);

    expect(getMessagingErrorMessage(chyba, ZALOHY)).toBe(ODPOVEDE.image_moderation_rejected.error);
  });
});
