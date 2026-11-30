import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import type { User } from '@/types';
import ProfileModule from '../ProfileModule';
import { resetProfileActionLock } from '../profile/useProfileActionLock';

const patchMock = jest.fn();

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

jest.mock('react-hot-toast', () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock('@/lib/api', () => ({ api: { patch: (...args: unknown[]) => patchMock(...args) } }));
jest.mock('@/hooks', () => ({ ...jest.requireActual('@/hooks'), useIsMobile: () => false }));
jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));

type ViewProps = { onEditSave?: (user?: User) => void; onRemoveAvatar?: () => void };
let viewProps: ViewProps = {};

jest.mock('../profile/ProfileDesktopView', () => ({
  __esModule: true,
  default: (props: ViewProps) => {
    viewProps = props;
    return <div>Profile</div>;
  },
}));
jest.mock('../profile/ProfileMobileView', () => ({
  __esModule: true,
  default: (props: ViewProps) => {
    viewProps = props;
    return <div>Profile</div>;
  },
}));
jest.mock('../profile/ProfileAvatarActionsModal', () => ({ __esModule: true, default: () => null }));
jest.mock('../profile/ProfileWebsitesModal', () => ({ __esModule: true, default: () => null }));

/**
 * Hlášky ProfileModule pri zlyhaní uloženia profilu a odstránenia fotky v šiestich jazykoch (nález 176): „Nepodarilo sa uložiť.“ a „Nepodarilo sa
 * odstrániť fotku. Skúste znova.“ boli pevne po slovensky. Text chyby zo servera sa ukáže bez zmeny. Očakávané texty sú zapísané výslovne pre každý
 * jazyk, nie odvodené z kódu (výnimka z pravidla 500 riadkov schválená v R85 (ii) výhradne v rámci nálezu 176).
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const SAVE_FAILED: Record<Locale, string> = {
  sk: 'Nepodarilo sa uložiť.',
  cs: 'Nepodařilo se uložit.',
  pl: 'Nie udało się zapisać.',
  en: 'Could not save.',
  de: 'Speichern fehlgeschlagen.',
  hu: 'A mentés nem sikerült.',
};

const REMOVE_FAILED: Record<Locale, string> = {
  sk: 'Nepodarilo sa odstrániť fotku. Skúste znova.',
  cs: 'Nepodařilo se odstranit fotku. Zkuste to znovu.',
  pl: 'Nie udało się usunąć zdjęcia. Spróbuj ponownie.',
  en: 'Failed to remove photo. Please try again.',
  de: 'Foto konnte nicht entfernt werden. Bitte versuchen Sie es erneut.',
  hu: 'A fotó nem távolítható el. Kérjük, próbálja újra.',
};

const user: User = {
  id: 4,
  username: 'tester',
  email: 'tester@example.com',
  first_name: 'Test',
  last_name: 'User',
  slug: 'test-user',
  bio: '',
  location: 'Bratislava',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 50,
};

function renderModule() {
  return render(<ProfileModule user={user} onUserUpdate={jest.fn()} onEditCancel={jest.fn()} />);
}

describe.each(LOCALES)('ProfileModule, hlášky pri zlyhaní, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
    jest.clearAllMocks();
    patchMock.mockReset();
    resetProfileActionLock();
    viewProps = {};
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('zlyhanie uloženia bez textu od servera ukáže hlášku v jazyku rozhrania', async () => {
    patchMock.mockRejectedValue(new Error('Network Error'));
    renderModule();

    await act(async () => {
      viewProps.onEditSave?.({ ...user, bio: 'Nové bio' });
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(SAVE_FAILED[locale]));
  });

  it('text chyby zo servera pri uložení sa ukáže bez zmeny', async () => {
    patchMock.mockRejectedValue({ response: { data: { validation_errors: { bio: ['Bio je príliš dlhé.'] } } } });
    renderModule();

    await act(async () => {
      viewProps.onEditSave?.({ ...user, bio: 'Nové bio' });
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Bio je príliš dlhé.'));
  });

  it('zlyhanie odstránenia fotky bez textu od servera ukáže hlášku v jazyku rozhrania', async () => {
    patchMock.mockRejectedValue(new Error('Network Error'));
    renderModule();

    await act(async () => {
      viewProps.onRemoveAvatar?.();
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(REMOVE_FAILED[locale]));
  });
});
