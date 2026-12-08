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
import { GroupSettingsModal } from './GroupSettingsModal';
import { deleteGroupConversation, leaveGroup, updateGroupConversation } from './messagingApi';
import type { ConversationListItem } from './types';

jest.unmock('@/contexts/LanguageContext');

/**
 * Okno „Nastavenia skupiny“ (časť 5D nálezu 385): chyba servera pri úprave, zmazaní a opustení skupiny sa ukáže v
 * hlásení (toast) v jazyku rozhrania podľa kódu `error_code`, v slovenčine ostáva text zo servera. Bez textu servera sa
 * ukáže záložný text akcie v jazyku rozhrania. Test beží so skutočným `LanguageProvider` a skutočným
 * `getMessagingErrorMessage`; mockuje sa len volanie servera.
 */

type Katalog = {
  apiErrors: Record<string, string>;
  messages: Record<string, string>;
  common: Record<string, string>;
};

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('./GroupUserPicker', () => ({
  GroupUserPicker: () => null,
}));

jest.mock('./GroupMembersList', () => ({
  GroupMembersList: () => null,
}));

jest.mock('./messagingApi', () => ({
  __esModule: true,
  ...jest.requireActual('./messagingApi'),
  updateGroupConversation: jest.fn(),
  deleteGroupConversation: jest.fn(),
  leaveGroup: jest.fn(),
}));

const mockToastError = toast.error as jest.Mock;
const mockUpdate = updateGroupConversation as jest.Mock;
const mockDelete = deleteGroupConversation as jest.Mock;
const mockLeave = leaveGroup as jest.Mock;

/** Skupina, v ktorej je prihlásený používateľ vlastníkom alebo členom. */
const skupina = (rola: 'owner' | 'member'): ConversationListItem => ({
  id: 9,
  other_user: null,
  is_group: true,
  name: 'Projektový tím',
  current_user_role: rola,
  participants: [],
  last_message_preview: null,
  last_message_at: null,
  last_read_at: null,
  has_unread: false,
  updated_at: '2026-12-08T10:00:00Z',
});

/** Chyba axiosu s odpoveďou servera. */
const chybaServera = (data: unknown, stav: number) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

/** Chyby, ktoré server pri akciách so skupinou skutočne posiela (kód, slovenský text a stav). */
const NEMAS_OPRAVNENIE = { kod: 'messaging_group_owner_required', text: 'Nemáte oprávnenie.', stav: 403 } as const;
const SKUPINA_ZMIZLA = { kod: 'messaging_group_not_found', text: 'Skupina už neexistuje.', stav: 400 } as const;
const NEMAS_PRISTUP = { kod: 'messaging_group_access_denied', text: 'Nemáte prístup.', stav: 403 } as const;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

afterEach(() => {
  setApiErrorTranslator(null);
});

/** Vykreslí okno nastavení skupiny v jazyku rozhrania s danou rolou používateľa. */
function vykresli(jazyk: string, rola: 'owner' | 'member') {
  localStorage.setItem('appLocale', jazyk);
  render(
    <LanguageProvider>
      <GroupSettingsModal
        open
        conversation={skupina(rola)}
        onClose={jest.fn()}
        onUpdated={jest.fn()}
        onDeleted={jest.fn()}
      />
    </LanguageProvider>,
  );
}

/** Text, ktorý má hlásenie ukázať: v slovenčine text zo servera, inak preklad z katalógu. */
const ocakavany = (jazyk: string, scenar: { kod: string; text: string }) =>
  jazyk === 'sk' ? scenar.text : KATALOGY[jazyk].apiErrors[scenar.kod];

describe.each(JAZYKY)('okno „Nastavenia skupiny“ v jazyku %s: chyba servera', (jazyk) => {
  it('uloženie názvu bez oprávnenia ukáže hlásenie v jazyku rozhrania', async () => {
    mockUpdate.mockRejectedValueOnce(
      chybaServera({ error: NEMAS_OPRAVNENIE.text, error_code: NEMAS_OPRAVNENIE.kod }, NEMAS_OPRAVNENIE.stav),
    );
    vykresli(jazyk, 'owner');

    await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].common.save }));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavany(jazyk, NEMAS_OPRAVNENIE));
  });

  it('zmazanie skupiny, ktorá medzitým zmizla, ukáže hlásenie v jazyku rozhrania', async () => {
    mockDelete.mockRejectedValueOnce(
      chybaServera({ error: SKUPINA_ZMIZLA.text, error_code: SKUPINA_ZMIZLA.kod }, SKUPINA_ZMIZLA.stav),
    );
    vykresli(jazyk, 'owner');

    await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].messages.deleteGroup }));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavany(jazyk, SKUPINA_ZMIZLA));
  });

  it('opustenie skupiny bez prístupu ukáže hlásenie v jazyku rozhrania', async () => {
    mockLeave.mockRejectedValueOnce(
      chybaServera({ error: NEMAS_PRISTUP.text, error_code: NEMAS_PRISTUP.kod }, NEMAS_PRISTUP.stav),
    );
    vykresli(jazyk, 'member');

    await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].messages.leaveGroup }));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(ocakavany(jazyk, NEMAS_PRISTUP));
  });

  it('zmazanie skupiny odpoveďou bez tela ukáže záložný text zmazania v jazyku rozhrania', async () => {
    mockDelete.mockRejectedValueOnce(chybaServera('', 404));
    vykresli(jazyk, 'owner');

    await userEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].messages.deleteGroup }));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].messages.groupDeleteFailed);
    expect(mockToastError).not.toHaveBeenCalledWith(expect.stringContaining('Request failed'));
  });
});
