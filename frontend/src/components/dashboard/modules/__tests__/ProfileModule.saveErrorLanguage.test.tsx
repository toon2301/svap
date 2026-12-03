/**
 * Chyba záverečného uloženia profilu v jazyku rozhrania (nález 402, rozhodnutie R99).
 *
 * Okná úprav (telefón, meno, bio…) len zapisujú do rozpracovanej úpravy; na server ide všetko naraz až pri záverečnom
 * uložení. Hláška z neho sa predtým ukázala vždy tak, ako ju poslal server (po slovensky), aj keď bolo rozhranie po
 * anglicky (ručný test K72: telefón „12345“ na mobile). Test beží so skutočným `LanguageProvider` a uloženým jazykom,
 * ako v prehliadači.
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import type { User } from '@/types';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import ProfileModule from '../ProfileModule';
import { resetProfileActionLock } from '../profile/useProfileActionLock';

jest.unmock('@/contexts/LanguageContext');

const patchMock = jest.fn();

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/lib/api', () => ({
  api: { patch: (...args: unknown[]) => patchMock(...args) },
}));

jest.mock('@/hooks', () => ({
  ...jest.requireActual('@/hooks'),
  useIsMobile: () => false,
}));

interface MockProfileViewProps {
  editableUser?: User | null;
  isEditMode?: boolean;
  onEditSave?: (user?: User) => void | Promise<void>;
}

function MockProfileView({ editableUser, isEditMode, onEditSave }: MockProfileViewProps) {
  return isEditMode && editableUser ? (
    <button type="button" onClick={() => onEditSave?.(editableUser)}>
      Save
    </button>
  ) : (
    <div>Profile</div>
  );
}

jest.mock('../profile/ProfileDesktopView', () => ({
  __esModule: true,
  default: (props: MockProfileViewProps) => <MockProfileView {...props} />,
}));

jest.mock('../profile/ProfileMobileView', () => ({
  __esModule: true,
  default: (props: MockProfileViewProps) => <MockProfileView {...props} />,
}));

jest.mock('../profile/ProfileAvatarActionsModal', () => ({ __esModule: true, default: () => null }));
jest.mock('../profile/ProfileWebsitesModal', () => ({ __esModule: true, default: () => null }));

type Katalog = { apiErrors: Record<string, string>; profile: Record<string, string> };
const KATALOGY = { cs, pl, en, de, hu } as unknown as Record<'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;
const SK = sk as unknown as Katalog;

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

/**
 * Odpoveď 400 servera pre telefón „12345“ z ručného testu K72: číslo je kratšie ako deväť znakov, preto ho server odmietne
 * kódom `phone_invalid` (kód `phone_invalid_length` je len pre číslo dlhšie ako 15 znakov); text je po slovensky.
 */
const telefon12345 = {
  isAxiosError: true,
  response: {
    status: 400,
    data: {
      error: 'Neplatné údaje',
      error_code: 'invalid_data',
      validation_errors: { phone: [SK.apiErrors.phone_invalid] },
      details: { phone: [SK.apiErrors.phone_invalid] },
      error_codes: { phone: ['phone_invalid'] },
    },
  },
};

/** Vykreslí modul v režime úpravy pod skutočným poskytovateľom jazyka s uloženým jazykom a stlačí uloženie. */
async function ulozProfil(jazyk: string, chyba: unknown) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  patchMock.mockRejectedValue(chyba);
  const onEditCancel = jest.fn();
  const onUserUpdate = jest.fn();
  render(
    <LanguageProvider>
      <ProfileModule user={user} isEditMode onUserUpdate={onUserUpdate} onEditCancel={onEditCancel} />
    </LanguageProvider>,
  );
  const tlacidlo = await screen.findByRole('button', { name: 'Save' });
  await act(async () => {
    fireEvent.click(tlacidlo);
  });
  await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
  return { onEditCancel, onUserUpdate };
}

beforeEach(() => {
  jest.clearAllMocks();
  patchMock.mockReset();
  resetProfileActionLock();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('ProfileModule: chyba záverečného uloženia v jazyku rozhrania', () => {
  it.each(JAZYKY)('jazyk %s: telefón „12345“ ukáže preložený text, nie slovenský zo servera', async (jazyk) => {
    await ulozProfil(jazyk, telefon12345);

    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.phone_invalid);
    expect(toast.error).not.toHaveBeenCalledWith(SK.apiErrors.phone_invalid);
  });

  it('slovenčina ukáže text zo servera bez zmeny', async () => {
    await ulozProfil('sk', telefon12345);

    expect(toast.error).toHaveBeenCalledWith(SK.apiErrors.phone_invalid);
  });

  it('prvá chyba prvého poľa v poradí zo servera, aj keď ďalšie pole má tiež chybu', async () => {
    const chyba = {
      response: {
        status: 400,
        data: {
          validation_errors: { first_name: [SK.apiErrors.name_too_short], phone: [SK.apiErrors.phone_invalid] },
          error_codes: { first_name: ['name_too_short'], phone: ['phone_invalid'] },
        },
      },
    };

    await ulozProfil('en', chyba);

    expect(toast.error).toHaveBeenCalledWith(en.apiErrors.name_too_short);
  });

  it('výpadok siete ukáže všeobecnú hlášku uloženia v jazyku rozhrania', async () => {
    await ulozProfil('en', new Error('Network Error'));

    expect(toast.error).toHaveBeenCalledWith(en.profile.saveFailed);
  });

  it('chyba servera bez chyby poľa ukáže všeobecnú hlášku uloženia v jazyku rozhrania', async () => {
    await ulozProfil('de', { response: { status: 500, data: { error: 'Chyba servera', error_code: 'server_error' } } });

    expect(toast.error).toHaveBeenCalledWith(de.profile.saveFailed);
  });

  it('po chybe sa úprava neukončí a zmeny sa vrátia späť na pôvodné údaje', async () => {
    const { onEditCancel, onUserUpdate } = await ulozProfil('en', telefon12345);

    expect(onEditCancel).not.toHaveBeenCalled();
    const vratenie = onUserUpdate.mock.calls.at(-1)?.[0] as (predchadzajuci: User | null) => User | null;
    expect(vratenie(null)).toEqual(user);
  });
});
