import { renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { translateReportError } from '@/lib/reportErrors';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

/**
 * Chyby nahlasovania fotiek a príspevkov (časť 5A nálezu 385) tak, ako ich zobrazia okná nahlásenia: cez
 * `translateReportError` a skutočný `LanguageProvider` (nie vymyslený prekladač), v každom jazyku rozhrania. Zhodu textov
 * katalógov kontroluje `apiErrorsCatalogs.reports.test.ts`, kódy a texty servera backendový
 * `test_api_error_codes_photo_feed_reports.py`.
 */

type Katalog = { apiErrors: Record<string, string>; reports: { descriptionRequired: string } };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const CUDZIE_JAZYKY = ['cs', 'pl', 'en', 'de', 'hu'];

/** Kód, text servera (slovenský) a stav odpovede každej chyby nahlasovania tak, ako ich posiela backend. */
const CHYBY_NAHLASOVANIA = [
  { kod: 'report_reason_required', text: 'Dôvod je povinný a nesmie byť prázdny.', stav: 400 },
  { kod: 'report_reason_too_long', text: 'Dôvod môže mať maximálne 100 znakov.', stav: 400 },
  { kod: 'report_description_too_long', text: 'Popis môže mať maximálne 2000 znakov.', stav: 400 },
  { kod: 'photo_report_duplicate', text: 'Túto fotku si už nahlásil.', stav: 400 },
  { kod: 'photo_report_not_found', text: 'Fotka nebola nájdená.', stav: 404 },
  { kod: 'photo_report_own', text: 'Nemôžeš nahlásiť vlastnú fotku.', stav: 403 },
  { kod: 'feed_post_report_duplicate', text: 'Tento príspevok si už nahlásil.', stav: 400 },
] as const;

const ZALOHA = 'Nepodarilo sa nahlásiť. Skús to znova.';

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: Record<string, unknown>, stav = 400) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

const wrapper = ({ children }: PropsWithChildren) => <LanguageProvider>{children}</LanguageProvider>;
const originalFetch = global.fetch;

/** Zobrazí chybu tak, ako to robia okná nahlásenia: `translateReportError(t, chyba, záloha)` v jazyku rozhrania. */
function zobraz(jazyk: string, chyba: unknown): string {
  localStorage.setItem('appLocale', jazyk);
  const { result } = renderHook(useLanguage, { wrapper });
  return translateReportError(result.current.t, chyba, ZALOHA);
}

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

describe('translateReportError so skutočným jazykom: nahlasovanie fotiek a príspevkov (časť 5A)', () => {
  it.each(CUDZIE_JAZYKY)('jazyk %s: každá chyba nahlasovania sa zobrazí preložená, nie slovenský text servera', (jazyk) => {
    for (const { kod, text, stav } of CHYBY_NAHLASOVANIA) {
      const zobrazene = zobraz(jazyk, chybaServera({ error: text, error_code: kod }, stav));
      expect({ kod, zobrazene }).toEqual({ kod, zobrazene: KATALOGY[jazyk].apiErrors[kod] });
      expect({ kod, jeSlovensky: zobrazene === text }).toEqual({ kod, jeSlovensky: false });
    }
  });

  it('slovenčina ostáva pri texte zo servera pri každej chybe nahlasovania', () => {
    for (const { kod, text, stav } of CHYBY_NAHLASOVANIA) {
      expect({ kod, zobrazene: zobraz('sk', chybaServera({ error: text, error_code: kod }, stav)) }).toEqual({ kod, zobrazene: text });
    }
  });

  it('v angličtine sú najčastejšie chyby zrozumiteľné vety: opakované nahlásenie fotky, vlastná fotka, opakované nahlásenie príspevku', () => {
    expect(zobraz('en', chybaServera({ error: 'Túto fotku si už nahlásil.', error_code: 'photo_report_duplicate' }))).toBe(
      'You have already reported this photo.',
    );
    expect(zobraz('en', chybaServera({ error: 'Nemôžeš nahlásiť vlastnú fotku.', error_code: 'photo_report_own' }, 403))).toBe(
      "You can't report your own photo.",
    );
    expect(zobraz('en', chybaServera({ error: 'Tento príspevok si už nahlásil.', error_code: 'feed_post_report_duplicate' }))).toBe(
      'You have already reported this post.',
    );
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s: starší kód `description_required` má prednosť a ide cez kľúč nahlasovania', (jazyk) => {
    const zobrazene = zobraz(jazyk, chybaServera({ error: 'Pri dôvode „iné" je popis povinný.', code: 'description_required' }));
    expect(zobrazene).toBe(KATALOGY[jazyk].reports.descriptionRequired);
    expect(zobrazene).not.toBe('Pri dôvode „iné" je popis povinný.');
  });

  it('starší kód `description_required` má prednosť aj pred `error_code` v tej istej odpovedi', () => {
    const chyba = chybaServera({ error: 'Text servera', code: 'description_required', error_code: 'photo_report_duplicate' });
    expect(zobraz('en', chyba)).toBe(en.reports.descriptionRequired);
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s: neznámy kód ukáže text zo servera, nie kľúč ani záložný text', (jazyk) => {
    const zobrazene = zobraz(jazyk, chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }));
    expect(zobrazene).toBe('Nová chyba zo servera.');
  });

  it('chyba bez kódu ukáže text zo servera aj v cudzom jazyku', () => {
    expect(zobraz('de', chybaServera({ error: 'Stará chyba bez kódu.' }))).toBe('Stará chyba bez kódu.');
  });

  it('kód, ktorý nie je text, sa nepreloží a ukáže sa text zo servera', () => {
    for (const nespravnyKod of [42, null, { kod: 'photo_report_duplicate' }, ['photo_report_duplicate'], true]) {
      expect(zobraz('en', chybaServera({ error: 'Text zo servera.', error_code: nespravnyKod }))).toBe('Text zo servera.');
    }
  });

  it('kód bez textu `error` nič neprekladá a ukáže sa záložný text okna', () => {
    expect(zobraz('en', chybaServera({ error_code: 'photo_report_duplicate' }))).toBe(ZALOHA);
  });

  it('chyba siete bez odpovede servera ukáže záložný text okna, nie anglickú vetu knižnice', () => {
    const chybaSiete = { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' };
    for (const jazyk of ['sk', ...CUDZIE_JAZYKY]) {
      expect(zobraz(jazyk, chybaSiete)).toBe(ZALOHA);
    }
  });
});
