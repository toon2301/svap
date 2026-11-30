import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { AddReviewModalDesktop } from '../AddReviewModalDesktop';
import { AddReviewModalMobile } from '../AddReviewModalMobile';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku, `locale` určuje tvary množného čísla. */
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
 * Okno „Pridať recenziu“ (desktopové aj mobilné) v každom z šiestich jazykov (nález 176 a 175): názvy tlačidiel hviezdičiek majú správny tvar slova
 * a pri chybe bez textu sa ukáže preložený záložný text, nie pevný slovenský. Hláška „Prosím, vyber hodnotenie (hviezdičky).“ v okne je poistka:
 * tlačidlo „Pridať“ je bez hodnotenia zakázané, preto sa hláška preveruje v testoch odosielania (`autoReviewSubmit.test.ts`). Očakávané texty sú
 * zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const WINDOWS = [
  ['desktopové okno', AddReviewModalDesktop],
  ['mobilné okno', AddReviewModalMobile],
] as const;

const ADD_FAILED: Record<Locale, string> = {
  sk: 'Nepodarilo sa pridať recenziu. Skúste to znova.',
  cs: 'Recenzi se nepodařilo přidat. Zkuste to znovu.',
  pl: 'Nie udało się dodać opinii. Spróbuj ponownie.',
  en: 'Could not add the review. Please try again.',
  de: 'Die Bewertung konnte nicht hinzugefügt werden. Bitte versuchen Sie es erneut.',
  hu: 'Nem sikerült hozzáadni az értékelést. Próbálja újra.',
};

const STAR_NAMES: Record<Locale, string[]> = {
  sk: ['1 hviezdička', '2 hviezdičky', '3 hviezdičky', '4 hviezdičky', '5 hviezdičiek'],
  cs: ['1 hvězdička', '2 hvězdičky', '3 hvězdičky', '4 hvězdičky', '5 hvězdiček'],
  pl: ['1 gwiazdka', '2 gwiazdki', '3 gwiazdki', '4 gwiazdki', '5 gwiazdek'],
  en: ['1 star', '2 stars', '3 stars', '4 stars', '5 stars'],
  de: ['1 Stern', '2 Sterne', '3 Sterne', '4 Sterne', '5 Sterne'],
  hu: ['1 csillag', '2 csillag', '3 csillag', '4 csillag', '5 csillag'],
};

/** Názov tlačidla „Pridať“ v jazyku rozhrania (zo skutočného súboru prekladov). */
const submitLabel = (locale: Locale) => (mockCatalogs[locale] as { reviews: { submit: string } }).reviews.submit;

describe.each(WINDOWS)('%s „Pridať recenziu“ v šiestich jazykoch (nález 176 a 175)', (_name, Modal) => {
  afterEach(() => {
    mockLocale = 'sk';
  });

  describe.each(LOCALES)('jazyk %s', (locale) => {
    beforeEach(() => {
      mockLocale = locale;
    });

    it('tlačidlá hviezdičiek majú názvy so správnym tvarom slova', () => {
      render(<Modal open onClose={jest.fn()} reviewerName="Peter Novák" onSubmit={jest.fn()} />);

      for (const name of STAR_NAMES[locale]) {
        expect(screen.getByRole('button', { name })).toBeInTheDocument();
      }
    });

    it('tlačidlo „Pridať“ je bez hodnotenia zakázané a po hodnotení zapne odoslanie', () => {
      render(<Modal open onClose={jest.fn()} reviewerName="Peter Novák" onSubmit={jest.fn()} />);

      expect(screen.getByRole('button', { name: submitLabel(locale) })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: STAR_NAMES[locale][2] }));
      expect(screen.getByRole('button', { name: submitLabel(locale) })).toBeEnabled();
    });

    it('chyba, ktorá nie je `Error`, ukáže preložený záložný text pre pridanie recenzie', async () => {
      const onSubmit = jest.fn().mockRejectedValue('zlyhanie bez správy');
      render(<Modal open onClose={jest.fn()} reviewerName="Peter Novák" onSubmit={onSubmit} />);

      fireEvent.click(screen.getByRole('button', { name: STAR_NAMES[locale][3] }));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: submitLabel(locale) }));
      });

      expect(screen.getByText(ADD_FAILED[locale])).toBeInTheDocument();
    });

    it('chyba s vlastným textom (`Error`) sa ukáže bez zmeny', async () => {
      const onSubmit = jest.fn().mockRejectedValue(new Error('Text zo servera'));
      render(<Modal open onClose={jest.fn()} reviewerName="Peter Novák" onSubmit={onSubmit} />);

      fireEvent.click(screen.getByRole('button', { name: STAR_NAMES[locale][1] }));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: submitLabel(locale) }));
      });

      expect(screen.getByText('Text zo servera')).toBeInTheDocument();
    });
  });
});
