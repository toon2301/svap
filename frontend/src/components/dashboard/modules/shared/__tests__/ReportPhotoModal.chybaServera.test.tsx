import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import { ReportPhotoModal, type ReportPhotoTarget } from '../ReportPhotoModal';

jest.unmock('@/contexts/LanguageContext');

/**
 * Okno nahlásenia fotky (časť 5A nálezu 385): chyba servera sa ukáže v jazyku rozhrania podľa kódu `error_code`,
 * v slovenčine ostáva text zo servera. Test beží so skutočným `LanguageProvider` (katalóg aj prekladač chýb ako v
 * aplikácii), nie s vymysleným `t`.
 */

type Katalog = { apiErrors: Record<string, string>; common: { submit: string } };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

const mockPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => mockPost(...args) },
  endpoints: {
    skills: {
      reportImage: (skillId: number, imageId: number) => `/auth/skills/${skillId}/images/${imageId}/report/`,
    },
    users: {
      reportAvatar: (userId: number) => `/auth/users/${userId}/avatar/report/`,
    },
  },
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

const FOTKA_PONUKY: ReportPhotoTarget = { type: 'offer_image', skillId: 3, imageId: 9 };
const PROFILOVA_FOTKA: ReportPhotoTarget = { type: 'user_avatar', userId: 42 };

/** Chyby, ktoré server pri nahlásení fotky skutočne posiela (kód, slovenský text a stav odpovede). */
const SCENARE = [
  { nazov: 'opakované nahlásenie fotky ponuky', cielovy: FOTKA_PONUKY, kod: 'photo_report_duplicate', text: 'Túto fotku si už nahlásil.', stav: 400 },
  { nazov: 'opakované nahlásenie profilovej fotky', cielovy: PROFILOVA_FOTKA, kod: 'photo_report_duplicate', text: 'Túto fotku si už nahlásil.', stav: 400 },
  { nazov: 'nahlásenie vlastnej fotky', cielovy: FOTKA_PONUKY, kod: 'photo_report_own', text: 'Nemôžeš nahlásiť vlastnú fotku.', stav: 403 },
  { nazov: 'fotka, ktorá už neexistuje', cielovy: PROFILOVA_FOTKA, kod: 'photo_report_not_found', text: 'Fotka nebola nájdená.', stav: 404 },
  { nazov: 'príliš dlhý popis', cielovy: FOTKA_PONUKY, kod: 'report_description_too_long', text: 'Popis môže mať maximálne 2000 znakov.', stav: 400 },
] as const;

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: Record<string, unknown>, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

const originalFetch = global.fetch;

beforeEach(() => {
  mockPost.mockReset();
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
async function otvorAOdosli(jazyk: string, cielovy: ReportPhotoTarget) {
  localStorage.setItem('appLocale', jazyk);
  const onClose = jest.fn();
  const onSuccess = jest.fn();
  render(
    <LanguageProvider>
      <ReportPhotoModal open target={cielovy} onClose={onClose} onSuccess={onSuccess} />
    </LanguageProvider>,
  );
  await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].common.submit }));
  return { onClose, onSuccess };
}

/** Text chyby v okne (`div.error-alert-modern`), alebo `null`, ak sa chyba nezobrazila. */
const textChyby = () => document.body.querySelector('.error-alert-modern')?.textContent ?? null;

describe.each(JAZYKY)('okno nahlásenia fotky v jazyku %s: chyba servera', (jazyk) => {
  it.each(SCENARE)('$nazov ukáže chybu v jazyku rozhrania', async ({ cielovy, kod, text, stav }) => {
    mockPost.mockRejectedValueOnce(chybaServera({ error: text, error_code: kod }, stav));

    const { onClose, onSuccess } = await otvorAOdosli(jazyk, cielovy);

    const ocakavane = jazyk === 'sk' ? text : KATALOGY[jazyk].apiErrors[kod];
    await waitFor(() => expect(textChyby()).toBe(ocakavane));
    expect(mockPost).toHaveBeenCalledTimes(1);
    // Okno ostáva otvorené a nenahlási úspech: používateľ chybu uvidí.
    expect(onClose).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe('okno nahlásenia fotky: zrozumiteľné vety v angličtine', () => {
  it('opakované nahlásenie ukáže vetu o tom, že fotka už bola nahlásená', async () => {
    mockPost.mockRejectedValueOnce(chybaServera({ error: 'Túto fotku si už nahlásil.', error_code: 'photo_report_duplicate' }, 400));

    await otvorAOdosli('en', FOTKA_PONUKY);

    await waitFor(() => expect(textChyby()).toBe('You have already reported this photo.'));
  });

  it('nahlásenie vlastnej fotky ukáže vetu o tom, že vlastnú fotku nemožno nahlásiť', async () => {
    mockPost.mockRejectedValueOnce(chybaServera({ error: 'Nemôžeš nahlásiť vlastnú fotku.', error_code: 'photo_report_own' }, 403));

    await otvorAOdosli('en', FOTKA_PONUKY);

    await waitFor(() => expect(textChyby()).toBe("You can't report your own photo."));
  });
});

describe('okno nahlásenia fotky: chyby bez prekladu', () => {
  it('neznámy kód ukáže text zo servera, nie kľúč ani záložný text okna', async () => {
    mockPost.mockRejectedValueOnce(chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    await otvorAOdosli('en', FOTKA_PONUKY);

    await waitFor(() => expect(textChyby()).toBe('Nová chyba zo servera.'));
  });

  it('chyba bez kódu ukáže text zo servera aj v cudzom jazyku', async () => {
    mockPost.mockRejectedValueOnce(chybaServera({ error: 'Stará chyba bez kódu.' }, 400));

    await otvorAOdosli('de', FOTKA_PONUKY);

    await waitFor(() => expect(textChyby()).toBe('Stará chyba bez kódu.'));
  });

  it('výpadok siete ukáže záložný text okna v jazyku rozhrania, nie hlášku knižnice', async () => {
    mockPost.mockRejectedValueOnce({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

    await otvorAOdosli('en', FOTKA_PONUKY);

    await waitFor(() => expect(textChyby()).toBe('Could not report the photo.'));
    expect(textChyby()).not.toBe('Network Error');
  });
});
