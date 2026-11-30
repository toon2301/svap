import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import TagsSection from '../skillDescriptionModal/sections/TagsSection';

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

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn() },
}));

/**
 * Tlačidlo odstránenia tagu v šiestich jazykoch (nález 176): popis „Odstrániť tag …“ bol pevne po slovensky. Očakávané texty sú
 * zapísané výslovne pre každý jazyk, nie odvodené z kódu. Názov tagu zadáva používateľ, preto sa dosadí presne tak, ako je.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const REMOVE: Record<Locale, (tag: string) => string> = {
  sk: (tag) => `Odstrániť tag ${tag}`,
  cs: (tag) => `Odebrat tag ${tag}`,
  pl: (tag) => `Usuń tag ${tag}`,
  en: (tag) => `Remove tag ${tag}`,
  de: (tag) => `Tag ${tag} entfernen`,
  hu: (tag) => `${tag} címke eltávolítása`,
};

afterEach(() => {
  mockLocale = 'sk';
});

describe.each(LOCALES)('odstránenie tagu, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
  });

  it('tlačidlo odstránenia má popis v jazyku rozhrania a tag odstráni', () => {
    const onTagsChange = jest.fn();
    render(<TagsSection tags={['alfa', 'beta']} onTagsChange={onTagsChange} isOpen />);

    fireEvent.click(screen.getByRole('button', { name: REMOVE[locale]('alfa') }));

    expect(screen.getByRole('button', { name: REMOVE[locale]('beta') })).toBeInTheDocument();
    expect(onTagsChange).toHaveBeenCalledWith(['beta']);
  });

  it('znaky $ v názve tagu sa v popise nemenia', () => {
    render(<TagsSection tags={['$&', "a$'b", '$$']} onTagsChange={jest.fn()} isOpen />);

    for (const tag of ['$&', "a$'b", '$$']) {
      expect(screen.getByRole('button', { name: REMOVE[locale](tag) })).toBeInTheDocument();
    }
  });
});

describe('zmena jazyka pri tagoch (nález 176)', () => {
  it('popis tlačidla sa po zmene jazyka preloží', () => {
    mockLocale = 'sk';
    const { rerender } = render(<TagsSection tags={['alfa']} onTagsChange={jest.fn()} isOpen />);
    expect(screen.getByRole('button', { name: REMOVE.sk('alfa') })).toBeInTheDocument();

    mockLocale = 'hu';
    rerender(<TagsSection tags={['alfa']} onTagsChange={jest.fn()} isOpen />);

    expect(screen.getByRole('button', { name: REMOVE.hu('alfa') })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: REMOVE.sk('alfa') })).not.toBeInTheDocument();
  });
});
