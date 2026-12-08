import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { CreateGroupConversationModal } from './CreateGroupConversationModal';
import { createGroupConversation } from './messagingApi';

jest.unmock('@/contexts/LanguageContext');

/**
 * Okno „Nová skupina“ (časť 5D nálezu 385): chyba servera pri vytvorení skupiny sa ukáže v hlásení (toast) v jazyku
 * rozhrania podľa kódu `error_code`, v slovenčine ostáva text zo servera. Bez textu servera a pri výpadku siete sa ukáže
 * záložný text akcie v jazyku rozhrania, nie anglická veta knižnice. Test beží so skutočným `LanguageProvider` (katalóg
 * aj prekladač chýb ako v aplikácii) a so skutočným `getMessagingErrorMessage`; mockuje sa len volanie servera.
 */

type Katalog = { apiErrors: Record<string, string>; messages: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('./GroupUserPicker', () => ({
  GroupUserPicker: () => null,
}));

jest.mock('./messagingApi', () => ({
  __esModule: true,
  ...jest.requireActual('./messagingApi'),
  createGroupConversation: jest.fn(),
}));

const mockToastError = toast.error as jest.Mock;
const mockToastSuccess = toast.success as jest.Mock;
const mockCreateGroup = createGroupConversation as jest.Mock;

/** Chyby, ktoré server pri vytvorení skupiny skutočne posiela (kód, slovenský text, stav a parametre textu). */
const SCENARE = [
  {
    nazov: 'limit účastníkov skupiny',
    kod: 'messaging_group_limit_exceeded',
    text: 'Skupina môže mať maximálne 50 účastníkov.',
    stav: 400,
    params: { max: 50 },
  },
  {
    nazov: 'chýbajúci názov skupiny',
    kod: 'messaging_group_name_required',
    text: 'Názov skupiny je povinný.',
    stav: 400,
    params: undefined,
  },
  {
    nazov: 'neočakávaná chyba servera',
    kod: 'messaging_action_failed',
    text: 'Akciu sa nepodarilo dokončiť. Skúste to prosím znova.',
    stav: 400,
    params: undefined,
  },
] as const;

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: unknown, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

afterEach(() => {
  setApiErrorTranslator(null);
});

/** Vykreslí okno v jazyku rozhrania, zadá názov skupiny a odošle ho s odmietnutým volaním servera. */
async function vytvorSkupinuSChybou(jazyk: string, chyba: unknown) {
  localStorage.setItem('appLocale', jazyk);
  mockCreateGroup.mockRejectedValueOnce(chyba);
  const onClose = jest.fn();
  const onCreated = jest.fn();
  render(
    <LanguageProvider>
      <CreateGroupConversationModal open onClose={onClose} onCreated={onCreated} />
    </LanguageProvider>,
  );
  await userEvent.type(screen.getByRole('textbox'), 'Projektový tím');
  await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].messages.createGroupAction }));
  return { onClose, onCreated };
}

describe.each(JAZYKY)('okno „Nová skupina“ v jazyku %s: chyba servera', (jazyk) => {
  it.each(SCENARE)('$nazov ukáže hlásenie v jazyku rozhrania', async ({ kod, text, stav, params }) => {
    const { onClose, onCreated } = await vytvorSkupinuSChybou(
      jazyk,
      chybaServera({ error: text, error_code: kod, ...(params ? { error_params: params } : {}) }, stav),
    );

    const preklad = KATALOGY[jazyk].apiErrors[kod].replace('{max}', String(params?.max));
    const ocakavane = jazyk === 'sk' ? text : preklad;
    expect(mockCreateGroup).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavane);
    // Pri chybe sa nehlási úspech a okno ostane otvorené.
    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('odpoveď bez textu ukáže záložný text vytvorenia skupiny v jazyku rozhrania', async () => {
    await vytvorSkupinuSChybou(jazyk, chybaServera({}, 400));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].messages.groupCreateFailed);
  });

  it('výpadok siete ukáže záložný text vytvorenia skupiny, nie hlášku knižnice', async () => {
    await vytvorSkupinuSChybou(jazyk, { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].messages.groupCreateFailed);
    expect(mockToastError).not.toHaveBeenCalledWith('Network Error');
  });
});

describe('okno „Nová skupina“: chyby bez prekladu', () => {
  it('neznámy kód ukáže text zo servera, nie kľúč ani záložný text', async () => {
    await vytvorSkupinuSChybou('en', chybaServera({ error: 'Nová chyba zo servera.', error_code: 'kod_ktory_nikto_nepozna' }, 400));

    expect(mockToastError).toHaveBeenCalledWith('Nová chyba zo servera.');
  });

  it('chyba bez kódu ukáže text zo servera aj v cudzom jazyku', async () => {
    await vytvorSkupinuSChybou('de', chybaServera({ error: 'Stará chyba bez kódu.' }, 400));

    expect(mockToastError).toHaveBeenCalledWith('Stará chyba bez kódu.');
  });
});

describe('okno „Nová skupina“: zrozumiteľné vety v angličtine', () => {
  it('limit účastníkov ukáže vetu s dosadeným číslom', async () => {
    await vytvorSkupinuSChybou(
      'en',
      chybaServera(
        { error: 'Skupina môže mať maximálne 50 účastníkov.', error_code: 'messaging_group_limit_exceeded', error_params: { max: 50 } },
        400,
      ),
    );

    expect(mockToastError).toHaveBeenCalledWith('A group can have at most 50 participants.');
  });
});
