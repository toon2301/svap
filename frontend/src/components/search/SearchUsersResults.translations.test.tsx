import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { SearchUsersResults } from './SearchUsersResults';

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
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/components/shared/VerifiedBadge', () => ({ __esModule: true, default: () => null }));

/**
 * Zoznam používateľov vo výsledkoch hľadania v šiestich jazykoch (nález 176): počet výsledkov, prázdny zoznam, náhradné meno používateľa a
 * štítok „Osoba“ alebo „Firma“ boli pevne po slovensky. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const TEXTS: Record<Locale, { count: string; none: string; user: string; individual: string; company: string }> = {
  sk: { count: '3 výsledkov', none: 'Žiadni používatelia.', user: 'Používateľ #12', individual: 'Osoba', company: 'Firma' },
  cs: { count: '3 výsledků', none: 'Žádní uživatelé.', user: 'Uživatel #12', individual: 'Osoba', company: 'Firma' },
  pl: { count: '3 wyników', none: 'Brak użytkowników.', user: 'Użytkownik #12', individual: 'Osoba prywatna', company: 'Firma' },
  en: { count: '3 results', none: 'No users.', user: 'User #12', individual: 'Individual', company: 'Company' },
  de: { count: '3 Ergebnisse', none: 'Keine Nutzer.', user: 'Nutzer #12', individual: 'Privatperson', company: 'Unternehmen' },
  hu: { count: '3 találat', none: 'Nincsenek felhasználók.', user: 'Felhasználó #12', individual: 'Magánszemély', company: 'Vállalat' },
};

describe.each(LOCALES)('SearchUsersResults, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('počet výsledkov je v jazyku rozhrania', () => {
    render(<SearchUsersResults title="Titulok" users={[]} count={3} />);

    expect(screen.getByText(TEXTS[locale].count)).toBeInTheDocument();
  });

  it('prázdny zoznam ukáže text v jazyku rozhrania', () => {
    render(<SearchUsersResults title="Titulok" users={[]} loading={false} />);

    expect(screen.getByText(TEXTS[locale].none)).toBeInTheDocument();
  });

  it('používateľ bez mena sa zobrazí s náhradným menom v jazyku rozhrania a štítkom typu účtu', () => {
    render(
      <SearchUsersResults
        title="Titulok"
        users={[
          { id: 12, display_name: '', user_type: 'individual' },
          { id: 13, display_name: 'Firemný účet', user_type: 'company' },
        ]}
      />,
    );

    // Meno a štítok sa v riadku píšu dvakrát (variant pre úzku a pre širokú obrazovku), preto `getAllByText`.
    expect(screen.getAllByText(TEXTS[locale].user).length).toBeGreaterThan(0);
    expect(screen.getAllByText(TEXTS[locale].individual).length).toBeGreaterThan(0);
    expect(screen.getAllByText(TEXTS[locale].company).length).toBeGreaterThan(0);
  });
});
