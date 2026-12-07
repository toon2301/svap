import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { reportFeedPost } from '@/lib/feedApi';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import FeedPostReportModal from '../FeedPostReportModal';

jest.unmock('@/contexts/LanguageContext');

/**
 * Okno nahlásenia príspevku na nástenke (časť 5A nálezu 385): chyba servera sa ukáže v hlásení (toast) v jazyku rozhrania
 * podľa kódu `error_code`, v slovenčine ostáva text zo servera. Test beží so skutočným `LanguageProvider` (katalóg aj
 * prekladač chýb ako v aplikácii), nie s vymysleným `t`.
 */

type Katalog = { apiErrors: Record<string, string>; common: { submit: string } };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

jest.mock('@/lib/feedApi', () => ({ reportFeedPost: jest.fn() }));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const mockReportFeedPost = reportFeedPost as jest.Mock;
const mockToastError = toast.error as jest.Mock;
const mockToastSuccess = toast.success as jest.Mock;

/** Chyby, ktoré server pri nahlásení príspevku skutočne posiela (kód, slovenský text a stav odpovede). */
const SCENARE = [
  { nazov: 'opakované nahlásenie príspevku', kod: 'feed_post_report_duplicate', text: 'Tento príspevok si už nahlásil.', stav: 400 },
  { nazov: 'príliš dlhý popis', kod: 'report_description_too_long', text: 'Popis môže mať maximálne 2000 znakov.', stav: 400 },
  { nazov: 'príliš dlhý dôvod', kod: 'report_reason_too_long', text: 'Dôvod môže mať maximálne 100 znakov.', stav: 400 },
] as const;

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: Record<string, unknown>, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

const originalFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  global.fetch = jest.fn();
  // Čerstvý výsledok zisťovania krajiny v úložisku (bez volania `ipapi.co`).
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }));
});

afterEach(() => {
  global.fetch = originalFetch;
  setApiErrorTranslator(null);
});

/** Vykreslí okno v jazyku rozhrania a odošle nahlásenie tlačidlom s jeho skutočným nápisom. */
async function otvorAOdosli(jazyk: string) {
  localStorage.setItem('appLocale', jazyk);
  const onClose = jest.fn();
  const onReported = jest.fn();
  render(
    <LanguageProvider>
      <FeedPostReportModal open onClose={onClose} postId={5} onReported={onReported} />
    </LanguageProvider>,
  );
  const okno = screen.getByTestId('feed-report-modal');
  await userEvent.click(within(okno).getByRole('button', { name: KATALOGY[jazyk].common.submit }));
  return { onClose, onReported };
}

describe.each(JAZYKY)('okno nahlásenia príspevku v jazyku %s: chyba servera', (jazyk) => {
  it.each(SCENARE)('$nazov ukáže hlásenie v jazyku rozhrania', async ({ kod, text, stav }) => {
    mockReportFeedPost.mockRejectedValueOnce(chybaServera({ error: text, error_code: kod }, stav));

    const { onReported } = await otvorAOdosli(jazyk);

    const ocakavane = jazyk === 'sk' ? text : KATALOGY[jazyk].apiErrors[kod];
    expect(mockReportFeedPost).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavane);
    // Pri chybe sa nehlási úspech.
    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(onReported).not.toHaveBeenCalled();
  });
});

describe('okno nahlásenia príspevku: zrozumiteľná veta v angličtine', () => {
  it('opakované nahlásenie ukáže vetu o tom, že príspevok už bol nahlásený', async () => {
    mockReportFeedPost.mockRejectedValueOnce(
      chybaServera({ error: 'Tento príspevok si už nahlásil.', error_code: 'feed_post_report_duplicate' }, 400),
    );

    await otvorAOdosli('en');

    expect(mockToastError).toHaveBeenCalledWith('You have already reported this post.');
  });
});

describe('okno nahlásenia príspevku: chyby bez prekladu', () => {
  it('neznámy kód ukáže text zo servera, nie kľúč ani záložný text okna', async () => {
    mockReportFeedPost.mockRejectedValueOnce(chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    await otvorAOdosli('en');

    expect(mockToastError).toHaveBeenCalledWith('Nová chyba zo servera.');
  });

  it('chyba bez kódu ukáže text zo servera aj v cudzom jazyku', async () => {
    mockReportFeedPost.mockRejectedValueOnce(chybaServera({ error: 'Stará chyba bez kódu.' }, 400));

    await otvorAOdosli('de');

    expect(mockToastError).toHaveBeenCalledWith('Stará chyba bez kódu.');
  });

  it('výpadok siete ukáže záložný text okna v jazyku rozhrania, nie hlášku knižnice', async () => {
    mockReportFeedPost.mockRejectedValueOnce({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

    await otvorAOdosli('en');

    expect(mockToastError).toHaveBeenCalledWith('The report could not be sent.');
    expect(mockToastError).not.toHaveBeenCalledWith('Network Error');
  });
});
