import { formatReviewDate } from '../reviewDate';

/**
 * Dátum recenzie v mobilnom zozname (nález 176): mená mesiacov boli pevne po slovensky („12. marca 2025“) vo všetkých jazykoch. Teraz sa dátum píše
 * v jazyku rozhrania, v slovenčine rovnako ako predtým. Dátumy sú zapísané bez časového pásma (miestny čas), aby deň nezávisel od pásma stroja.
 * Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
const OCAKAVANE: Array<[string, string, string]> = [
  ['sk', '2025-03-12T12:00:00', '12. marca 2025'],
  ['sk', '2025-01-05T12:00:00', '5. januára 2025'],
  ['sk', '2025-10-31T12:00:00', '31. októbra 2025'],
  ['cs', '2025-03-12T12:00:00', '12. března 2025'],
  ['cs', '2025-01-05T12:00:00', '5. ledna 2025'],
  ['pl', '2025-03-12T12:00:00', '12 marca 2025'],
  ['pl', '2025-01-05T12:00:00', '5 stycznia 2025'],
  ['en', '2025-03-12T12:00:00', 'March 12, 2025'],
  ['en', '2025-01-05T12:00:00', 'January 5, 2025'],
  ['de', '2025-03-12T12:00:00', '12. März 2025'],
  ['de', '2025-01-05T12:00:00', '5. Januar 2025'],
  ['hu', '2025-03-12T12:00:00', '2025. március 12.'],
  ['hu', '2025-01-05T12:00:00', '2025. január 5.'],
];

describe('formatReviewDate: dátum recenzie v jazyku rozhrania (nález 176)', () => {
  it.each(OCAKAVANE)('jazyk %s: %s sa zobrazí ako „%s“', (locale, datum, text) => {
    expect(formatReviewDate(locale, datum)).toBe(text);
  });

  it('bez jazyka sa použije slovenčina', () => {
    expect(formatReviewDate(undefined, '2025-03-12T12:00:00')).toBe('12. marca 2025');
    expect(formatReviewDate('', '2025-03-12T12:00:00')).toBe('12. marca 2025');
  });

  it('neplatný dátum ostane ako pôvodný text, nie „NaN. undefined NaN“', () => {
    expect(formatReviewDate('sk', 'nie je dátum')).toBe('nie je dátum');
    expect(formatReviewDate('en', '')).toBe('');
  });

  it('neplatný kód jazyka nezhodí zobrazenie a vráti pôvodný text', () => {
    expect(formatReviewDate('sk_SK_neplatne', '2025-03-12T12:00:00')).toBe('2025-03-12T12:00:00');
  });
});
