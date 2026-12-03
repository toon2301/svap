/**
 * Okno Meno na mobile: meno s jedným písmenom sa odmietne hneď (nález 403, rozhodnutie R100).
 *
 * Okno predtým zapísalo „A“ do rozpracovanej úpravy, zavrelo sa a v zozname bolo „A“ ako prijaté; chybu ukázal server
 * až pri záverečnom uložení (ručný test K72 a kontrola v Chromiu v K74). Test beží so skutočným `LanguageProvider`
 * a uloženým jazykom, ako v prehliadači, a okno dostane `onEditableUserUpdate` tak, ako ho dáva `ProfileEditModals`.
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import cs from '../../../../../../../messages/cs.json';
import de from '../../../../../../../messages/de.json';
import en from '../../../../../../../messages/en.json';
import hu from '../../../../../../../messages/hu.json';
import pl from '../../../../../../../messages/pl.json';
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
const KATALOGY = { sk, cs, pl, en, de, hu } as unknown as Record<'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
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
function vykresliOkno(jazyk: keyof typeof KATALOGY, accountType: 'personal' | 'business' = 'personal', koncept = true) {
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
  };
  render(
    <LanguageProvider>
      <NameModal
        isOpen
        firstName={accountType === 'business' ? 'Studio Jana' : 'Jana'}
        lastName={accountType === 'business' ? '' : 'Testová'}
        originalFirstName={accountType === 'business' ? 'Studio Jana' : 'Jana'}
        originalLastName={accountType === 'business' ? '' : 'Testová'}
        setFirstName={funkcie.setFirstName}
        setLastName={funkcie.setLastName}
        setOriginalFirstName={funkcie.setOriginalFirstName}
        setOriginalLastName={funkcie.setOriginalLastName}
        onClose={funkcie.onClose}
        onEditableUserUpdate={koncept ? funkcie.onEditableUserUpdate : undefined}
        accountType={accountType}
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

describe('NameModal: meno s jedným písmenom sa odmietne hneď (R100)', () => {
  it.each(JAZYKY)('jazyk %s: „A“ ukáže hlášku v jazyku rozhrania a nič nezapíše', async (jazyk) => {
    const f = vykresliOkno(jazyk);

    await napisAUloz(jazyk, 'A');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(f.setFirstName).not.toHaveBeenCalled();
    expect(f.setOriginalFirstName).not.toHaveBeenCalled();
    expect(patchMock).not.toHaveBeenCalled();
    // Okno ostane otvorené s napísaným menom, aby ho používateľ mohol opraviť.
    expect(f.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('A');
  });

  it.each([
    ['Jana T', 'priezvisko z jedného písmena'],
    ['A Nováková', 'meno z jedného písmena'],
    ['  A  ', 'jedno písmeno s medzerami okolo'],
  ])('meno „%s“ (%s) sa odmietne', async (meno) => {
    const f = vykresliOkno('sk');

    await napisAUloz('sk', meno);

    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(f.onClose).not.toHaveBeenCalled();
  });

  it('firemný účet: názov z jedného písmena sa odmietne rovnako', async () => {
    const f = vykresliOkno('sk', 'business');

    await napisAUloz('sk', 'A');

    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.company_name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(f.onClose).not.toHaveBeenCalled();
  });

  it('bez konceptu (priame uloženie) sa meno s jedným písmenom neodošle na server', async () => {
    const f = vykresliOkno('sk', 'personal', false);

    await napisAUloz('sk', 'A');

    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.name_too_short);
    expect(patchMock).not.toHaveBeenCalled();
    expect(f.onClose).not.toHaveBeenCalled();
  });

  it('platné meno sa zapíše do konceptu a okno sa zavrie bez hlášky', async () => {
    const f = vykresliOkno('en');

    await napisAUloz('en', 'Eva Nováková');

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Eva', last_name: 'Nováková', company_name: '' });
    expect(f.onClose).toHaveBeenCalledTimes(1);
  });

  it('meno z dvoch písmen je platné', async () => {
    const f = vykresliOkno('sk');

    await napisAUloz('sk', 'Jo');

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Jo', last_name: '', company_name: '' });
    expect(f.onClose).toHaveBeenCalledTimes(1);
  });

  it('opravené meno po odmietnutí sa v tom istom okne prijme', async () => {
    const f = vykresliOkno('sk');

    await napisAUloz('sk', 'A');
    expect(f.onClose).not.toHaveBeenCalled();
    await napisAUloz('sk', 'Anna');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Anna', last_name: '', company_name: '' });
    expect(f.onClose).toHaveBeenCalledTimes(1);
  });
});
