import { api, endpoints } from '@/lib/api';
import { getFieldErrorMessage } from '@/lib/apiError';

/** Funkcia prekladu z `useLanguage()`: pri chýbajúcom kľúči vráti záložný text, ktorý jej pomocník vždy odovzdá. */
type Translate = (key: string, fallback: string) => string;

export type AutoReviewInput = {
  rating: number;
  text: string;
  pros: string[];
  cons: string[];
};

/**
 * Odošle recenziu z okna, ktoré sa v Spoluprácach otvorí po dokončení spolupráce (nález 175, oba súbory `Requests*` ho používajú rovnako).
 * Vráti identifikátor ponuky, ku ktorej recenzia patrí. Každá chyba je `Error` s textom pre používateľa v jazyku rozhrania: chýbajúca ponuka
 * a chýbajúce hodnotenie majú preložený text, a pri zlyhaní odoslania sa ukáže text zo servera (`error` alebo prvá chyba poľa `rating`, `pros`,
 * `cons`, `text`), inak preložený záložný text. Anglická hláška knižnice axios („Network Error“, „Request failed with status code 500“) sa
 * nikdy nezobrazí.
 */
export async function submitAutoReview(t: Translate, offerId: number | null, review: AutoReviewInput): Promise<number> {
  if (offerId == null) throw new Error(t('reviews.offerIdMissing', 'Chýba ID ponuky'));
  const { rating, text, pros, cons } = review;
  if (rating === 0 || rating < 0 || rating > 5) {
    throw new Error(t('reviews.selectRatingRequired', 'Prosím, vyber hodnotenie (hviezdičky).'));
  }
  try {
    await api.post(endpoints.reviews.list(offerId), {
      rating: Number(rating),
      text: text.trim(),
      pros: pros.filter((p) => p.trim().length > 0),
      cons: cons.filter((c) => c.trim().length > 0),
    });
  } catch (error: unknown) {
    throw new Error(getFieldErrorMessage(error, t('reviews.addReviewFailed', 'Nepodarilo sa pridať recenziu. Skúste to znova.')));
  }
  return offerId;
}
