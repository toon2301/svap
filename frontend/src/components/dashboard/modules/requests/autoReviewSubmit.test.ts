import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';

const mockApiPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => mockApiPost(...args) },
  endpoints: { reviews: { list: (id: number) => `reviews/${id}` } },
}));

import { submitAutoReview } from './autoReviewSubmit';

/**
 * Odoslanie recenzie z okna po dokončení spolupráce (nález 175 a 176): texty chýb sú v jazyku rozhrania a anglická hláška knižnice axios
 * („Network Error“, „Request failed with status code 500“) sa nikdy nezobrazí; text zo servera sa ukáže bez zmeny. Pred opravou sa pri výpadku
 * siete ukázalo „Network Error“ a hlášky „Chýba ID ponuky“ a „Prosím, vyber hodnotenie (hviezdičky).“ boli pevne po slovensky. Očakávané texty sú
 * zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const SLOVNIKY = { sk, cs, pl, en, de, hu } as unknown as Record<Locale, Record<string, unknown>>;
const LOCALES = Object.keys(SLOVNIKY) as Locale[];

/** Preklad podľa bodkovej cesty v súbore jazyka ako `t()` v `LanguageContext`; kľúč, ktorý neexistuje, vráti záložný text. */
function prekladac(locale: Locale) {
  return (key: string, fallback: string): string => {
    const hodnota = key
      .split('.')
      .reduce<unknown>(
        (uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined),
        SLOVNIKY[locale],
      );
    return typeof hodnota === 'string' ? hodnota : fallback;
  };
}

const OFFER_ID_MISSING: Record<Locale, string> = {
  sk: 'Chýba ID ponuky',
  cs: 'Chybí ID nabídky',
  pl: 'Brak identyfikatora oferty',
  en: 'The offer ID is missing',
  de: 'Die ID des Angebots fehlt',
  hu: 'Hiányzik az ajánlat azonosítója',
};

const SELECT_RATING: Record<Locale, string> = {
  sk: 'Prosím, vyber hodnotenie (hviezdičky).',
  cs: 'Vyberte prosím hodnocení (hvězdičky).',
  pl: 'Wybierz ocenę (gwiazdki).',
  en: 'Please select a rating (stars).',
  de: 'Bitte wählen Sie eine Bewertung (Sterne) aus.',
  hu: 'Kérjük, válasszon értékelést (csillagok).',
};

const ADD_FAILED: Record<Locale, string> = {
  sk: 'Nepodarilo sa pridať recenziu. Skúste to znova.',
  cs: 'Recenzi se nepodařilo přidat. Zkuste to znovu.',
  pl: 'Nie udało się dodać opinii. Spróbuj ponownie.',
  en: 'Could not add the review. Please try again.',
  de: 'Die Bewertung konnte nicht hinzugefügt werden. Bitte versuchen Sie es erneut.',
  hu: 'Nem sikerült hozzáadni az értékelést. Próbálja újra.',
};

const review = (overrides: Partial<{ rating: number; text: string; pros: string[]; cons: string[] }> = {}) => ({
  rating: 4,
  text: '  Skvelá spolupráca  ',
  pros: ['Rýchlo', '   ', 'Férovo'],
  cons: ['', 'Drahšie'],
  ...overrides,
});

/** Chyba axiosu s odpoveďou servera. */
const serverError = (status: number, data: unknown) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status, data } });

/** Výpadok siete: chyba axiosu bez odpovede servera, ktorá nesie len anglické „Network Error“. */
const networkError = () => Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' });

beforeEach(() => {
  mockApiPost.mockReset();
});

describe('submitAutoReview: úspešné odoslanie (nález 175)', () => {
  it('pošle recenziu na zoznam recenzií ponuky s oriezaným textom a bez prázdnych plusov a mínusov a vráti číslo ponuky', async () => {
    mockApiPost.mockResolvedValue({ data: {} });
    const r = review();

    const offerId = await submitAutoReview(prekladac('sk'), 12, r);

    expect(offerId).toBe(12);
    expect(mockApiPost).toHaveBeenCalledTimes(1);
    expect(mockApiPost).toHaveBeenCalledWith('reviews/12', {
      rating: 4,
      text: 'Skvelá spolupráca',
      pros: ['Rýchlo', 'Férovo'],
      cons: ['Drahšie'],
    });
  });

  it.each([0.5, 1, 4.5, 5])('hodnotenie %s je platné', async (rating) => {
    mockApiPost.mockResolvedValue({ data: {} });

    await expect(submitAutoReview(prekladac('sk'), 3, review({ rating }))).resolves.toBe(3);
  });
});

describe.each(LOCALES)('submitAutoReview: chyby v jazyku %s (nález 175 a 176)', (locale) => {
  const t = () => prekladac(locale);

  it('chýbajúca ponuka vyhodí preloženú hlášku a nič neodošle', async () => {
    await expect(submitAutoReview(t(), null, review())).rejects.toThrow(new Error(OFFER_ID_MISSING[locale]));
    expect(mockApiPost).not.toHaveBeenCalled();
  });

  it.each([0, -1, 6, 100])('hodnotenie %s vyhodí preloženú hlášku a nič neodošle', async (rating) => {
    await expect(submitAutoReview(t(), 5, review({ rating }))).rejects.toThrow(new Error(SELECT_RATING[locale]));
    expect(mockApiPost).not.toHaveBeenCalled();
  });

  it('výpadok siete ukáže preložený záložný text, nie „Network Error“', async () => {
    mockApiPost.mockRejectedValue(networkError());

    const chyba = await submitAutoReview(t(), 5, review()).catch((error: Error) => error);

    expect(chyba).toBeInstanceOf(Error);
    expect((chyba as Error).message).toBe(ADD_FAILED[locale]);
    expect((chyba as Error).message).not.toContain('Network Error');
  });

  it('chyba servera bez textu (500) ukáže preložený záložný text, nie „Request failed with status code 500“', async () => {
    mockApiPost.mockRejectedValue(serverError(500, {}));

    await expect(submitAutoReview(t(), 5, review())).rejects.toThrow(new Error(ADD_FAILED[locale]));
  });

  it('odpoveď len s `detail` (bez `error` a chýb polí) ukáže preložený záložný text', async () => {
    mockApiPost.mockRejectedValue(serverError(403, { detail: 'You do not have permission to perform this action.' }));

    await expect(submitAutoReview(t(), 5, review())).rejects.toThrow(new Error(ADD_FAILED[locale]));
  });
});

describe('submitAutoReview: text zo servera sa ukáže bez zmeny (nález 175)', () => {
  it.each([
    ['`error`', { error: 'Túto ponuku ste už hodnotili.' }, 'Túto ponuku ste už hodnotili.'],
    ['prvá chyba poľa `rating`', { rating: ['Hodnotenie musí byť od 1 do 5.', 'Druhá chyba'] }, 'Hodnotenie musí byť od 1 do 5.'],
    ['prvá chyba poľa `pros`', { pros: ['Plus je príliš dlhý.'] }, 'Plus je príliš dlhý.'],
    ['prvá chyba poľa `cons`', { cons: ['Mínus je príliš dlhý.'] }, 'Mínus je príliš dlhý.'],
    ['prvá chyba poľa `text`', { text: ['Text je príliš dlhý.'] }, 'Text je príliš dlhý.'],
  ])('chyba %s', async (_popis, data, ocakavany) => {
    mockApiPost.mockRejectedValue(serverError(400, data));

    await expect(submitAutoReview(prekladac('en'), 5, review())).rejects.toThrow(new Error(ocakavany));
  });

  it('`error` má prednosť pred chybami polí', async () => {
    mockApiPost.mockRejectedValue(serverError(400, { error: 'Hlavná chyba', rating: ['Chyba poľa'] }));

    await expect(submitAutoReview(prekladac('sk'), 5, review())).rejects.toThrow(new Error('Hlavná chyba'));
  });
});
