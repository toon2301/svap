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
import { createFeedPost } from '@/lib/feedApi';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import FeedPostComposerModal from '../FeedPostComposerModal';

jest.unmock('@/contexts/LanguageContext');

/**
 * Formulár nového príspevku na Nástenke (časť 5B nálezu 385): chyba servera sa ukáže v hlásení (toast) v jazyku rozhrania
 * podľa kódu `error_code`, v slovenčine ostáva text zo servera. Číslo v texte (najviac znakov, najviac označených) sa
 * dosadí z `error_params`. Test beží so skutočným `LanguageProvider` (katalóg aj prekladač chýb ako v aplikácii), nie
 * s vymysleným `t`.
 */

type Katalog = { apiErrors: Record<string, string>; feed: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

jest.mock('@/lib/feedApi', () => ({
  createFeedPost: jest.fn(),
  getFeedPost: jest.fn(),
}));

jest.mock('@/lib/feedImageUpload', () => ({
  uploadFeedPostImages: jest.fn(),
  isAllowedFeedImageName: () => true,
  MAX_FEED_POST_IMAGES: 5,
  FEED_IMAGE_MAX_MB: 5,
  FEED_IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  FEED_IMAGE_ACCEPT: '.jpg,.png',
}));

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

const mockCreateFeedPost = createFeedPost as jest.Mock;
const mockToastError = toast.error as jest.Mock;
const mockToastSuccess = toast.success as jest.Mock;

/** Chyby, ktoré server pri vytvorení príspevku skutočne posiela (kód, slovenský text, stav a parametre textu). */
const SCENARE = [
  {
    nazov: 'označenie používateľa, s ktorým je blokovanie',
    kod: 'feed_tag_blocked',
    text: 'Tohto používateľa nemožno označiť kvôli blokovaniu medzi vami.',
    stav: 400,
    params: undefined,
  },
  {
    nazov: 'text nad najväčší počet znakov',
    kod: 'feed_post_text_too_long',
    text: 'Text príspevku môže mať najviac 500 znakov.',
    stav: 400,
    params: { max: 500 },
  },
  {
    nazov: 'viac označených, než sa smie',
    kod: 'feed_tag_limit_reached',
    text: 'V jednom príspevku možno označiť najviac 10 používateľov.',
    stav: 400,
    params: { max: 10 },
  },
  {
    nazov: 'príspevok bez textu aj fotky',
    kod: 'feed_caption_required',
    text: 'Voľný príspevok musí mať text alebo fotku.',
    stav: 400,
    params: undefined,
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

/** Vykreslí formulár v jazyku rozhrania, napíše text a odošle ho tlačidlom podľa jeho testovacieho id. */
async function napisAOdosli(jazyk: string) {
  localStorage.setItem('appLocale', jazyk);
  const onCreated = jest.fn();
  render(
    <LanguageProvider>
      <FeedPostComposerModal open onClose={jest.fn()} onCreated={onCreated} />
    </LanguageProvider>,
  );
  await userEvent.type(screen.getByRole('textbox'), 'Ahoj');
  await userEvent.click(screen.getByTestId('feed-composer-submit'));
  return onCreated;
}

describe.each(JAZYKY)('formulár nového príspevku v jazyku %s: chyba servera', (jazyk) => {
  it.each(SCENARE)('$nazov ukáže hlásenie v jazyku rozhrania', async ({ kod, text, stav, params }) => {
    mockCreateFeedPost.mockRejectedValueOnce(
      chybaServera({ error: text, error_code: kod, ...(params ? { error_params: params } : {}) }, stav),
    );

    const onCreated = await napisAOdosli(jazyk);

    const preklad = KATALOGY[jazyk].apiErrors[kod].replace('{max}', String(params?.max));
    const ocakavane = jazyk === 'sk' ? text : preklad;
    expect(mockCreateFeedPost).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavane);
    // Pri chybe sa nehlási úspech a príspevok sa nepridá do zoznamu.
    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('výpadok siete ukáže záložný text formulára v jazyku rozhrania, nie hlášku knižnice', async () => {
    mockCreateFeedPost.mockRejectedValueOnce({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

    await napisAOdosli(jazyk);

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].feed.composerError);
    expect(mockToastError).not.toHaveBeenCalledWith('Network Error');
  });
});

describe('formulár nového príspevku: chyby bez prekladu', () => {
  it('neznámy kód ukáže text zo servera, nie kľúč ani záložný text formulára', async () => {
    mockCreateFeedPost.mockRejectedValueOnce(chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    await napisAOdosli('en');

    expect(mockToastError).toHaveBeenCalledWith('Nová chyba zo servera.');
  });

  it('chyba bez kódu ukáže text zo servera aj v cudzom jazyku', async () => {
    mockCreateFeedPost.mockRejectedValueOnce(chybaServera({ error: 'Stará chyba bez kódu.' }, 400));

    await napisAOdosli('de');

    expect(mockToastError).toHaveBeenCalledWith('Stará chyba bez kódu.');
  });

  it('odpoveď servera len s poľom `detail` ukáže záložný text formulára, nie anglickú vetu zo servera', async () => {
    mockCreateFeedPost.mockRejectedValueOnce(
      chybaServera({ detail: 'Request was throttled. Expected available in 30 seconds.' }, 429),
    );

    await napisAOdosli('en');

    expect(mockToastError).toHaveBeenCalledWith('The post could not be created.');
  });
});

describe('formulár nového príspevku: zrozumiteľné vety v angličtine', () => {
  it('limit označených ukáže vetu s číslom 10', async () => {
    mockCreateFeedPost.mockRejectedValueOnce(
      chybaServera(
        {
          error: 'V jednom príspevku možno označiť najviac 10 používateľov.',
          error_code: 'feed_tag_limit_reached',
          error_params: { max: 10 },
        },
        400,
      ),
    );

    await napisAOdosli('en');

    expect(mockToastError).toHaveBeenCalledWith('You can tag at most 10 users in one post.');
  });
});
