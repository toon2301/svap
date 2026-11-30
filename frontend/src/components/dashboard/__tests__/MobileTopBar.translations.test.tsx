import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../messages/cs.json';
import de from '../../../../messages/de.json';
import en from '../../../../messages/en.json';
import hu from '../../../../messages/hu.json';
import pl from '../../../../messages/pl.json';
import sk from '../../../../messages/sk.json';
import MobileTopBar from '../MobileTopBar';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));

/**
 * Horná lišta na mobile pri opise ponuky v šiestich jazykoch (nález 176): popisy tlačidiel „Uložiť“ a „Zatvoriť“ (krížik) boli pevne po slovensky.
 * Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const TEXTS: Record<Locale, { save: string; close: string }> = {
  sk: { save: 'Uložiť', close: 'Zatvoriť' },
  cs: { save: 'Uložit', close: 'Zavřít' },
  pl: { save: 'Zapisz', close: 'Zamknij' },
  en: { save: 'Save', close: 'Close' },
  de: { save: 'Speichern', close: 'Schließen' },
  hu: { save: 'Mentés', close: 'Bezárás' },
};

describe.each(LOCALES)('MobileTopBar pri opise ponuky, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('tlačidlá uloženia a zatvorenia majú popis v jazyku rozhrania', () => {
    render(<MobileTopBar onMenuClick={jest.fn()} activeModule="skills-describe" onSaveClick={jest.fn()} onBackClick={jest.fn()} />);

    expect(screen.getByRole('button', { name: TEXTS[locale].save })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: TEXTS[locale].close })).toBeInTheDocument();
  });
});
