import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';

const mockApiPost = jest.fn();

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

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));
jest.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => mockApiPost(...args) },
  endpoints: { reviews: { list: (id: number) => `reviews/${id}` } },
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { first_name: 'Peter', last_name: 'Novák', email: 'peter@example.test', avatar_url: null } }),
}));
jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));
jest.mock('next/navigation', () => ({
  // Karta „Aktívne“: tlačidlo recenzie sa ukazuje len v stavoch „Aktívne“ a „Dokončené“.
  useSearchParams: () => new URLSearchParams('status=active'),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('../../contexts/RequestsNotificationsContext', () => ({
  useRequestsNotifications: () => ({ markAllRead: jest.fn(), unreadCount: 0 }),
}));
jest.mock('./useRequestUnreadAutoRead', () => ({ useRequestUnreadAutoRead: () => undefined }));
jest.mock('./requestsApi', () => ({
  fetchSkillRequests: jest.fn(() =>
    Promise.resolve({
      received: [{ id: 1, status: 'accepted', offer_summary: { id: 7, already_reviewed: false, can_review: true } }],
      sent: [{ id: 2, status: 'accepted', offer_summary: { id: 7, already_reviewed: false, can_review: true } }],
    }),
  ),
  getSkillRequestActionErrorMessage: jest.fn(() => 'chyba'),
  updateSkillRequest: jest.fn(),
  requestCompletion: jest.fn(),
  confirmCompletion: jest.fn(),
  terminateSkillRequest: jest.fn(),
}));
jest.mock('./ui/RequestsSkeletonList', () => ({ RequestsSkeletonList: () => null }));
jest.mock('./ui/RequestsEmptyState', () => ({ RequestsEmptyState: () => null }));
jest.mock('./TerminateExchangeModal', () => ({ TerminateExchangeModal: () => null }));

type SubmitFn = (rating: number, text: string, pros: string[], cons: string[]) => Promise<unknown>;

/** Okno „Pridať recenziu“ je tu náhrada, ktorá si zapamätá vlastnosti z `Requests*`, aby test mohol zavolať `onSubmit` a overiť, či je okno otvorené. */
let capturedModal: { open: boolean; onSubmit: SubmitFn } | null = null;
jest.mock('../reviews/AddReviewModal', () => ({
  AddReviewModal: (props: { open: boolean; onSubmit: SubmitFn }) => {
    capturedModal = { open: props.open, onSubmit: props.onSubmit };
    return null;
  },
}));

// Desktop: riadok žiadosti s tlačidlom, ktoré otvorí okno recenzie pre ponuku č. 7. Mobil: detail žiadosti má tú istú vlastnosť `onOpenReview`.
jest.mock('./RequestRow', () => ({
  RequestRow: ({
    item,
    onOpenReview,
  }: {
    item: { id: number; offer_summary?: { already_reviewed?: boolean } };
    onOpenReview?: (offerId: number) => void;
  }) => (
    <div>
      <button type="button" data-testid={`open-review-${item.id}`} onClick={() => onOpenReview?.(7)}>
        recenzia
      </button>
      <span data-testid={`reviewed-${item.id}`}>{String(item.offer_summary?.already_reviewed)}</span>
    </div>
  ),
}));
jest.mock('./RequestMobileCard', () => ({
  RequestMobileCard: ({ item }: { item: { id: number; offer_summary?: { already_reviewed?: boolean } } }) => (
    <span data-testid={`reviewed-${item.id}`}>{String(item.offer_summary?.already_reviewed)}</span>
  ),
}));
jest.mock('./RequestDetailModal', () => ({
  RequestDetailModal: ({ onOpenReview }: { onOpenReview?: (offerId: number) => void }) => (
    <button type="button" data-testid="open-review-detail" onClick={() => onOpenReview?.(7)}>
      recenzia
    </button>
  ),
}));

import { RequestsDesktop } from './RequestsDesktop';
import { RequestsMobile } from './RequestsMobile';

/**
 * Odoslanie recenzie z okna po dokončení spolupráce v Spoluprácach (nález 175 a 176), rovnako v desktopovom aj mobilnom zobrazení: hlášky sú v jazyku
 * rozhrania a anglické „Network Error“ sa nikdy neukáže; text zo servera sa ukáže bez zmeny; po úspechu sa okno zatvorí. Pred opravou sa pri výpadku
 * siete ukázalo „Network Error“ (nález 175). Očakávané texty sú zapísané výslovne pre každý jazyk (výnimka z pravidla 500 riadkov schválená v R85 (ii)
 * výhradne v rámci nálezu 176).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const VIEWS = [
  ['desktopové zobrazenie', RequestsDesktop, 'open-review-1', 'reviewed-1'],
  ['mobilné zobrazenie', RequestsMobile, 'open-review-detail', 'reviewed-1'],
] as const;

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

const serverError = (status: number, data: unknown) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status, data } });

const networkError = () => Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' });

const submit = (rating = 4, text = ' Super ', pros: string[] = ['Rýchlo', ' '], cons: string[] = []) =>
  (capturedModal as unknown as { onSubmit: SubmitFn }).onSubmit(rating, text, pros, cons);

describe.each(VIEWS)('Spolupráce, %s: odoslanie recenzie po dokončení spolupráce (nález 175 a 176)', (_name, View, openButtonId, reviewedId) => {
  async function renderView() {
    await act(async () => {
      render(<View />);
    });
    await waitFor(() => expect(screen.getByTestId(openButtonId)).toBeInTheDocument());
  }

  async function openReviewWindow() {
    await act(async () => {
      fireEvent.click(screen.getByTestId(openButtonId));
    });
    expect(capturedModal?.open).toBe(true);
  }

  beforeEach(() => {
    capturedModal = null;
    mockApiPost.mockReset();
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  describe.each(LOCALES)('jazyk %s', (locale) => {
    beforeEach(() => {
      mockLocale = locale;
    });

    it('bez vybranej ponuky okno vyhodí preloženú hlášku „Chýba ID ponuky“', async () => {
      await renderView();

      await expect(submit()).rejects.toThrow(new Error(OFFER_ID_MISSING[locale]));
      expect(mockApiPost).not.toHaveBeenCalled();
    });

    it('hodnotenie 0 vyhodí preloženú hlášku a nič neodošle', async () => {
      await renderView();
      await openReviewWindow();

      await expect(submit(0)).rejects.toThrow(new Error(SELECT_RATING[locale]));
      expect(mockApiPost).not.toHaveBeenCalled();
    });

    it('výpadok siete ukáže preložený záložný text, nie „Network Error“', async () => {
      await renderView();
      await openReviewWindow();
      mockApiPost.mockRejectedValue(networkError());

      const chyba = await submit().catch((error: Error) => error);

      expect((chyba as Error).message).toBe(ADD_FAILED[locale]);
      expect((chyba as Error).message).not.toContain('Network Error');
    });

    it('chyba servera bez textu (500) ukáže preložený záložný text, nie „Request failed with status code 500“', async () => {
      await renderView();
      await openReviewWindow();
      mockApiPost.mockRejectedValue(serverError(500, {}));

      await expect(submit()).rejects.toThrow(new Error(ADD_FAILED[locale]));
    });
  });

  it('text zo servera sa ukáže bez zmeny a okno ostane otvorené', async () => {
    await renderView();
    await openReviewWindow();
    mockApiPost.mockRejectedValue(serverError(400, { error: 'Túto ponuku ste už hodnotili.' }));

    await expect(submit()).rejects.toThrow(new Error('Túto ponuku ste už hodnotili.'));
    expect(capturedModal?.open).toBe(true);
  });

  it('úspešné odoslanie pošle recenziu na ponuku č. 7 s oriezaným textom a zatvorí okno', async () => {
    await renderView();
    await openReviewWindow();
    mockApiPost.mockResolvedValue({ data: {} });

    await act(async () => {
      await submit();
    });

    expect(mockApiPost).toHaveBeenCalledWith('reviews/7', { rating: 4, text: 'Super', pros: ['Rýchlo'], cons: [] });
    expect(capturedModal?.open).toBe(false);
  });

  it('po úspešnom odoslaní sa ponuka č. 7 v zozname označí ako ohodnotená, po zlyhaní nie', async () => {
    await renderView();
    await openReviewWindow();
    expect(screen.getByTestId(reviewedId)).toHaveTextContent('false');

    mockApiPost.mockRejectedValueOnce(networkError());
    await act(async () => {
      await submit().catch(() => undefined);
    });
    expect(screen.getByTestId(reviewedId)).toHaveTextContent('false');

    mockApiPost.mockResolvedValue({ data: {} });
    await act(async () => {
      await submit();
    });
    expect(screen.getByTestId(reviewedId)).toHaveTextContent('true');
  });
});
