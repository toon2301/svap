/**
 * Dátum recenzie v jazyku rozhrania (nález 176): deň, mesiac slovom a rok, napr. „12. marca 2025“ (sk), „12. března 2025“ (cs), „12 marca 2025“ (pl),
 * „March 12, 2025“ (en), „12. März 2025“ (de) a „2025. március 12.“ (hu). Mobilný zoznam recenzií mal mená mesiacov pevne po slovensky; v slovenčine
 * je výsledok rovnaký ako predtým. Neplatný dátum sa nezmení na text typu „NaN. undefined NaN“: ostane pôvodný text.
 */
export function formatReviewDate(locale: string | undefined, dateString: string): string {
  try {
    return new Intl.DateTimeFormat(locale || 'sk', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(dateString));
  } catch {
    return dateString;
  }
}
