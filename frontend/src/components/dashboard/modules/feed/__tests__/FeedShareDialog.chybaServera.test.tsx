import { render, screen } from '@testing-library/react';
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
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import FeedShareDialog from '../FeedShareDialog';

jest.unmock('@/contexts/LanguageContext');

/**
 * Dialóg „Zdieľať na Nástenku" (časť 5B nálezu 385): chyba servera sa ukáže v hlásení (toast) v jazyku rozhrania podľa
 * kódu `error_code`, v slovenčine ostáva text zo servera. Bez textu servera sa správa ako doteraz: 404, 403 a 410 ukážu
 * neutrálnu vetu „obsah nie je dostupný", ostatné záložný text zdieľania. Test beží so skutočným `LanguageProvider`
 * (katalóg aj prekladač chýb ako v aplikácii), nie s vymysleným `t`.
 */

type Katalog = { apiErrors: Record<string, string>; feed: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('../../messages/DesktopEmojiPickerButton', () => ({
  DesktopEmojiPickerButton: () => null,
}));

jest.mock('../../messages/GroupUserPicker', () => ({
  GroupUserPicker: () => null,
}));

const mockToastError = toast.error as jest.Mock;
const mockToastSuccess = toast.success as jest.Mock;

/** Chyby, ktoré server pri zdieľaní skutočne posiela (kód, slovenský text, stav a parametre textu). */
const SCENARE = [
  {
    nazov: 'zdroj, ktorý zmizol alebo je neviditeľný',
    kod: 'feed_shared_source_missing',
    text: 'Zdieľaný obsah nie je dostupný.',
    stav: 400,
    params: undefined,
  },
  {
    nazov: 'označenie používateľa, s ktorým je blokovanie',
    kod: 'feed_tag_blocked',
    text: 'Tohto používateľa nemožno označiť kvôli blokovaniu medzi vami.',
    stav: 400,
    params: undefined,
  },
  {
    // Okno ukáže najviac 10 označených, takže server toto hlási len ako poistku; číslo sa aj tak musí dosadiť.
    nazov: 'viac označených, než sa smie',
    kod: 'feed_tag_limit_reached',
    text: 'V jednom príspevku možno označiť najviac 10 používateľov.',
    stav: 400,
    params: { max: 10 },
  },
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

/** Vykreslí dialóg v jazyku rozhrania s odmietnutým zdieľaním a odošle ho tlačidlom podľa testovacieho id. */
async function zdielajSChybou(jazyk: string, chyba: unknown) {
  localStorage.setItem('appLocale', jazyk);
  const onShare = jest.fn().mockRejectedValueOnce(chyba);
  const onClose = jest.fn();
  const onShared = jest.fn();
  render(
    <LanguageProvider>
      <FeedShareDialog
        open
        onClose={onClose}
        onShared={onShared}
        preview={{ type: 'offer', title: 'Moja ponuka', meta: 'Bratislava' }}
        onShare={onShare}
      />
    </LanguageProvider>,
  );
  await userEvent.type(screen.getByRole('textbox'), 'Pozrite sa');
  await userEvent.click(screen.getByTestId('feed-share-submit'));
  return { onShare, onClose, onShared };
}

describe.each(JAZYKY)('dialóg zdieľania v jazyku %s: chyba servera', (jazyk) => {
  it.each(SCENARE)('$nazov ukáže hlásenie v jazyku rozhrania', async ({ kod, text, stav, params }) => {
    const { onShare, onClose, onShared } = await zdielajSChybou(
      jazyk,
      chybaServera({ error: text, error_code: kod, ...(params ? { error_params: params } : {}) }, stav),
    );

    const preklad = KATALOGY[jazyk].apiErrors[kod].replace('{max}', String(params?.max));
    const ocakavane = jazyk === 'sk' ? text : preklad;
    expect(onShare).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavane);
    // Pri chybe sa nehlási úspech, dialóg ostane otvorený a volajúci sa neupratuje.
    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(onShared).not.toHaveBeenCalled();
  });

  it('odpoveď 404 bez textu ukáže neutrálnu vetu „obsah nie je dostupný“ v jazyku rozhrania', async () => {
    await zdielajSChybou(jazyk, chybaServera({}, 404));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].feed.contentUnavailable);
  });

  it('výpadok siete ukáže záložný text zdieľania v jazyku rozhrania, nie hlášku knižnice', async () => {
    await zdielajSChybou(jazyk, { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].feed.shareError);
    expect(mockToastError).not.toHaveBeenCalledWith('Network Error');
  });

  it('odpoveď 429 len s poľom `detail` ukáže záložný text zdieľania, nie anglickú vetu zo servera', async () => {
    await zdielajSChybou(jazyk, chybaServera({ detail: 'Request was throttled. Expected available in 30 seconds.' }, 429));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].feed.shareError);
  });
});

describe('dialóg zdieľania: chyby bez prekladu', () => {
  it('neznámy kód ukáže text zo servera, nie kľúč ani záložný text zdieľania', async () => {
    await zdielajSChybou('en', chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    expect(mockToastError).toHaveBeenCalledWith('Nová chyba zo servera.');
  });

  it('chyba bez kódu ukáže text zo servera aj v cudzom jazyku', async () => {
    await zdielajSChybou('de', chybaServera({ error: 'Stará chyba bez kódu.' }, 400));

    expect(mockToastError).toHaveBeenCalledWith('Stará chyba bez kódu.');
  });

  it('text servera pri stave 404 má prednosť pred neutrálnou vetou, tak ako doteraz', async () => {
    await zdielajSChybou('sk', chybaServera({ error: 'Príspevok neexistuje alebo nie je dostupný.', error_code: 'feed_post_not_found' }, 404));

    expect(mockToastError).toHaveBeenCalledWith('Príspevok neexistuje alebo nie je dostupný.');
  });
});

describe('dialóg zdieľania: zrozumiteľné vety v angličtine', () => {
  it('zdroj, ktorý zmizol, ukáže vetu o nedostupnom obsahu', async () => {
    await zdielajSChybou('en', chybaServera({ error: 'Zdieľaný obsah nie je dostupný.', error_code: 'feed_shared_source_missing' }, 400));

    expect(mockToastError).toHaveBeenCalledWith("The shared content isn't available.");
  });
});
