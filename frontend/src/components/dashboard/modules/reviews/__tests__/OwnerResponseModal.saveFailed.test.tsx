import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';

const mockApiPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => mockApiPost(...args) },
  endpoints: { reviews: { respond: (id: number) => `reviews/${id}/respond` } },
}));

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

import { OwnerResponseModal } from '../OwnerResponseModal';

/**
 * Okno odpovede vlastníka na recenziu (nález 176): keď uloženie zlyhá bez textu chyby, ukáže sa hláška v jazyku rozhrania, nie pevné slovenské
 * „Chyba pri ukladaní.“. Text chyby (`Error`) sa ukáže bez zmeny. Očakávané texty sú zapísané výslovne pre každý jazyk.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const SAVE_FAILED: Record<Locale, string> = {
  sk: 'Chyba pri ukladaní.',
  cs: 'Chyba při ukládání.',
  pl: 'Błąd podczas zapisywania.',
  en: 'Error while saving.',
  de: 'Fehler beim Speichern.',
  hu: 'Hiba a mentés közben.',
};

const saveLabel = (locale: Locale) => (mockCatalogs[locale] as { common: { save: string } }).common.save;
const placeholderOf = (locale: Locale) => (mockCatalogs[locale] as { reviews: { ownerResponsePlaceholder: string } }).reviews.ownerResponsePlaceholder;

function renderModal() {
  return render(
    <OwnerResponseModal
      open
      onClose={jest.fn()}
      reviewId={9}
      mode="edit"
      ownerResponse=""
      ownerRespondedAt={null}
      onSave={jest.fn()}
    />,
  );
}

async function writeAndSave(locale: Locale) {
  fireEvent.change(screen.getByPlaceholderText(placeholderOf(locale)), { target: { value: 'Ďakujem za recenziu' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: saveLabel(locale) }));
  });
}

describe.each(LOCALES)('OwnerResponseModal: zlyhanie uloženia, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
    mockApiPost.mockReset();
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('chyba, ktorá nie je `Error`, ukáže hlášku v jazyku rozhrania', async () => {
    mockApiPost.mockRejectedValue('zlyhanie bez správy');
    renderModal();

    await writeAndSave(locale);

    expect(screen.getByText(SAVE_FAILED[locale])).toBeInTheDocument();
  });

  it('chyba s vlastným textom (`Error`) sa ukáže bez zmeny', async () => {
    mockApiPost.mockRejectedValue(new Error('Odpoveď už existuje.'));
    renderModal();

    await writeAndSave(locale);

    expect(screen.getByText('Odpoveď už existuje.')).toBeInTheDocument();
    expect(screen.queryByText(SAVE_FAILED[locale])).not.toBeInTheDocument();
  });
});
