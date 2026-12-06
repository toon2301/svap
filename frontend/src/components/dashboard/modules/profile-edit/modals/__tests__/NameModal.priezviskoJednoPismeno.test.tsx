/**
 * Okno Meno na mobile: priezvisko z jedného písmena sa prijme (nález 408, rozhodnutie R105).
 *
 * Majiteľ v ručnom teste K74 zistil, že mobil odmietol „Jana B“ hláškou o dvoch znakoch, kým server ho podľa R105
 * má prijať. Test beží so skutočným `LanguageProvider` a uloženým jazykom, ako v prehliadači, a okno dostane
 * `onEditableUserUpdate` tak, ako ho dáva `ProfileEditModals` (aj bez neho pre priame uloženie).
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import en from '../../../../../../../messages/en.json';
import sk from '../../../../../../../messages/sk.json';
import type { User } from '@/types';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import NameModal from '../NameModal';

jest.unmock('@/contexts/LanguageContext');

const patchMock = jest.fn();

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/lib/api', () => ({
  api: { patch: (...args: unknown[]) => patchMock(...args) },
}));

type Katalog = { common: { save: string }; apiErrors: { name_too_short: string } };
const KATALOGY = { sk, en } as unknown as Record<'sk' | 'en', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;

const user: User = {
  id: 4,
  username: 'tester',
  email: 'tester@example.com',
  first_name: 'Jana',
  last_name: 'Testová',
  slug: 'jana-testova',
  bio: '',
  location: 'Bratislava',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 50,
};

/** Vykreslí okno Meno pod skutočným poskytovateľom jazyka s uloženým jazykom a vráti všetky sledované funkcie. */
function vykresliOkno(jazyk: keyof typeof KATALOGY, koncept = true) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  const funkcie = {
    setFirstName: jest.fn(),
    setLastName: jest.fn(),
    setOriginalFirstName: jest.fn(),
    setOriginalLastName: jest.fn(),
    onClose: jest.fn(),
    onEditableUserUpdate: jest.fn(),
    onUserUpdate: jest.fn(),
  };
  render(
    <LanguageProvider>
      <NameModal
        isOpen
        firstName="Jana"
        lastName="Testová"
        originalFirstName="Jana"
        originalLastName="Testová"
        setFirstName={funkcie.setFirstName}
        setLastName={funkcie.setLastName}
        setOriginalFirstName={funkcie.setOriginalFirstName}
        setOriginalLastName={funkcie.setOriginalLastName}
        onClose={funkcie.onClose}
        onEditableUserUpdate={koncept ? funkcie.onEditableUserUpdate : undefined}
        onUserUpdate={funkcie.onUserUpdate}
        accountType="personal"
        user={user}
      />
    </LanguageProvider>,
  );
  return funkcie;
}

/** Napíše meno do poľa a stlačí „Uložiť“ v okne (názov tlačidla je v jazyku rozhrania). */
async function napisAUloz(jazyk: keyof typeof KATALOGY, meno: string) {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: meno } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].common.save }));
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  patchMock.mockReset();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('NameModal: priezvisko z jedného písmena sa prijme (R105)', () => {
  it.each(JAZYKY)('jazyk %s: „Jana T“ sa zapíše do konceptu, okno sa zavrie a nezobrazí sa žiadna hláška', async (jazyk) => {
    const f = vykresliOkno(jazyk);

    await napisAUloz(jazyk, 'Jana T');

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Jana', last_name: 'T', company_name: '' });
    expect(f.setFirstName).toHaveBeenCalledWith('Jana');
    expect(f.setLastName).toHaveBeenCalledWith('T');
    expect(f.setOriginalFirstName).toHaveBeenCalledWith('Jana');
    expect(f.setOriginalLastName).toHaveBeenCalledWith('T');
    expect(f.onClose).toHaveBeenCalledTimes(1);
    expect(patchMock).not.toHaveBeenCalled();
  });

  it('dve mená a priezvisko z jedného písmena: meno je všetko okrem posledného slova', async () => {
    const f = vykresliOkno('sk');

    await napisAUloz('sk', 'Jana Mária T');

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Jana Mária', last_name: 'T', company_name: '' });
    expect(f.onClose).toHaveBeenCalledTimes(1);
  });

  it('priame uloženie bez konceptu pošle na server priezvisko z jedného písmena', async () => {
    patchMock.mockResolvedValue({ data: { user: { ...user, last_name: 'T' } } });
    const f = vykresliOkno('sk', false);

    await napisAUloz('sk', 'Jana T');

    expect(toast.error).not.toHaveBeenCalled();
    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { first_name: 'Jana', last_name: 'T', company_name: '' });
    expect(f.onUserUpdate).toHaveBeenCalledTimes(1);
    expect(f.onClose).toHaveBeenCalledTimes(1);
  });

  it.each(JAZYKY)('jazyk %s: meno z jedného písmena s priezviskom z jedného písmena sa odmietne hláškou o mene', async (jazyk) => {
    const f = vykresliOkno(jazyk);

    await napisAUloz(jazyk, 'A T');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(f.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('A T');
  });
});
