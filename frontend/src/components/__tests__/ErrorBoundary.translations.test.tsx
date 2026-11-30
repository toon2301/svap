import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import ErrorBoundary from '../ErrorBoundary';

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

jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }));

/**
 * Chybová stránka aplikácie v šiestich jazykoch (nález 176): nadpis, popis, tlačidlá aj nadpis technických detailov boli pevne
 * po slovensky. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const TEXTS: Record<Locale, { title: string; description: string; retry: string; home: string; details: string }> = {
  sk: {
    title: 'Oops! Niečo sa pokazilo',
    description: 'Došlo k neočakávanej chybe. Skúste obnoviť stránku alebo sa vráťte na hlavnú stránku.',
    retry: 'Skúsiť znovu',
    home: 'Domov',
    details: 'Technické detaily (len pre vývojárov)',
  },
  cs: {
    title: 'Jejda! Něco se pokazilo',
    description: 'Došlo k neočekávané chybě. Zkuste stránku obnovit nebo se vraťte na hlavní stránku.',
    retry: 'Zkusit znovu',
    home: 'Domů',
    details: 'Technické podrobnosti (jen pro vývojáře)',
  },
  pl: {
    title: 'Ups! Coś poszło nie tak',
    description: 'Wystąpił nieoczekiwany błąd. Spróbuj odświeżyć stronę lub wróć na stronę główną.',
    retry: 'Spróbuj ponownie',
    home: 'Strona główna',
    details: 'Szczegóły techniczne (tylko dla programistów)',
  },
  en: {
    title: 'Oops! Something went wrong',
    description: 'An unexpected error occurred. Try reloading the page or go back to the home page.',
    retry: 'Try again',
    home: 'Home',
    details: 'Technical details (developers only)',
  },
  de: {
    title: 'Hoppla! Etwas ist schiefgelaufen',
    description: 'Es ist ein unerwarteter Fehler aufgetreten. Laden Sie die Seite neu oder kehren Sie zur Startseite zurück.',
    retry: 'Erneut versuchen',
    home: 'Startseite',
    details: 'Technische Details (nur für Entwickler)',
  },
  hu: {
    title: 'Hoppá! Valami hiba történt',
    description: 'Váratlan hiba történt. Töltse újra az oldalt, vagy térjen vissza a főoldalra.',
    retry: 'Újrapróbálás',
    home: 'Főoldal',
    details: 'Műszaki részletek (csak fejlesztőknek)',
  },
};

/** Počet vykreslení `Bomb`: ak hranica chybu nezachytí znova, počet sa po zmene jazyka nezvýši. */
let bombRenders = 0;

function Bomb(): JSX.Element {
  bombRenders += 1;
  throw new Error('Skúšobná chyba');
}

beforeEach(() => {
  bombRenders = 0;
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  mockLocale = 'sk';
  jest.restoreAllMocks();
});

describe.each(LOCALES)('chybová stránka aplikácie, jazyk %s (nález 176)', (locale) => {
  const texts = TEXTS[locale];

  beforeEach(() => {
    mockLocale = locale;
  });

  it('ukáže nadpis, popis a obe tlačidlá v jazyku rozhrania', () => {
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: texts.title })).toBeInTheDocument();
    expect(screen.getByText(texts.description)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.retry })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.home })).toBeInTheDocument();
  });

  it('nadpis technických detailov pri vývoji je v jazyku rozhrania', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      render(
        <ErrorBoundary>
          <Bomb />
        </ErrorBoundary>,
      );

      expect(screen.getByText(texts.details)).toBeInTheDocument();
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });
});

describe('zmena jazyka na zobrazenej chybovej stránke (nález 176)', () => {
  it('po zmene jazyka sa existujúca chybová stránka preloží bez nového zachytenia chyby', () => {
    mockLocale = 'sk';
    // Jeden element pre obe vykreslenia (pripomienka CodeRabbitu k PR #350): hranica pri zmene `children` chybový stav maže a `Bomb` by chybu
    // vyvolal znova, takže by test nerozlíšil preloženie existujúcej chybovej stránky od nového zachytenia chyby.
    const bomb = <Bomb />;
    const { rerender } = render(<ErrorBoundary>{bomb}</ErrorBoundary>);
    expect(screen.getByRole('heading', { name: TEXTS.sk.title })).toBeInTheDocument();
    const vykreleniaPredZmenou = bombRenders;
    expect(vykreleniaPredZmenou).toBeGreaterThan(0);

    mockLocale = 'en';
    rerender(<ErrorBoundary>{bomb}</ErrorBoundary>);

    expect(screen.getByRole('heading', { name: TEXTS.en.title })).toBeInTheDocument();
    expect(screen.getByText(TEXTS.en.description)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: TEXTS.en.retry })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: TEXTS.en.home })).toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.description)).not.toBeInTheDocument();
    expect(bombRenders).toBe(vykreleniaPredZmenou);
  });

  it('nový potomok po zmene jazyka chybový stav zmaže a chybu zachytí znova už v novom jazyku', () => {
    mockLocale = 'sk';
    const { rerender } = render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    const vykreleniaPredZmenou = bombRenders;

    mockLocale = 'de';
    rerender(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );

    expect(bombRenders).toBeGreaterThan(vykreleniaPredZmenou);
    expect(screen.getByRole('heading', { name: TEXTS.de.title })).toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.description)).not.toBeInTheDocument();
  });
});
