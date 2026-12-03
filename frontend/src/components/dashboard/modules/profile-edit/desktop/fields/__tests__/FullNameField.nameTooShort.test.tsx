/**
 * Pole mena na počítači: meno s jedným písmenom sa odmietne hneď (nález 403, rozhodnutie R100).
 *
 * Pole predtým zapísalo „A“ do rozpracovanej úpravy a ukázalo ho ako prijaté; hlášku dal server až pri záverečnom
 * uložení (kontrola v Chromiu v K74: pri opustení poľa neodišla na server žiadna požiadavka a pole ostalo s „A“).
 * Test beží so skutočným `LanguageProvider` a uloženým jazykom, ako v prehliadači.
 */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import cs from '../../../../../../../../messages/cs.json';
import de from '../../../../../../../../messages/de.json';
import en from '../../../../../../../../messages/en.json';
import hu from '../../../../../../../../messages/hu.json';
import pl from '../../../../../../../../messages/pl.json';
import sk from '../../../../../../../../messages/sk.json';
import type { User } from '@/types';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import FullNameField from '../FullNameField';

jest.unmock('@/contexts/LanguageContext');

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

type Katalog = { apiErrors: { name_too_short: string } };
const KATALOGY = { sk, cs, pl, en, de, hu } as unknown as Record<'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;

const osobnyUcet: User = {
  id: 1,
  username: 'anton-user',
  email: 'anton@example.com',
  first_name: 'Anton',
  last_name: 'Chudjačik',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01',
  updated_at: '2023-01-01',
  profile_completeness: 60,
};

const firemnyUcet: User = { ...osobnyUcet, user_type: 'company', first_name: 'Studio Anton', last_name: '', company_name: 'Studio Anton' };

/** Vykreslí pole mena pod skutočným poskytovateľom jazyka s uloženým jazykom a vráti sledované funkcie. */
function vykresliPole(
  jazyk: keyof typeof KATALOGY,
  accountType: 'personal' | 'business' = 'personal',
  stav?: { uzivatel: User; firstName: string; lastName: string },
) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  const funkcie = {
    setFirstName: jest.fn(),
    setLastName: jest.fn(),
    onEditableUserUpdate: jest.fn(),
    onBlur: jest.fn(),
  };
  const business = accountType === 'business';
  render(
    <LanguageProvider>
      <FullNameField
        editableUser={stav?.uzivatel ?? (business ? firemnyUcet : osobnyUcet)}
        accountType={accountType}
        firstName={stav?.firstName ?? (business ? 'Studio Anton' : 'Anton')}
        lastName={stav?.lastName ?? (business ? '' : 'Chudjačik')}
        setFirstName={funkcie.setFirstName}
        setLastName={funkcie.setLastName}
        onEditableUserUpdate={funkcie.onEditableUserUpdate}
        onBlur={funkcie.onBlur}
      />
    </LanguageProvider>,
  );
  return funkcie;
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('FullNameField: meno s jedným písmenom sa odmietne hneď (R100)', () => {
  it.each(JAZYKY)('jazyk %s: „A“ pri opustení poľa ukáže hlášku v jazyku rozhrania a pole sa vráti na prijaté meno', (jazyk) => {
    const f = vykresliPole(jazyk);
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'A' } });
    fireEvent.blur(pole);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(f.setFirstName).not.toHaveBeenCalled();
    expect(f.setLastName).not.toHaveBeenCalled();
    expect(f.onBlur).not.toHaveBeenCalled();
    expect(pole).toHaveValue('Anton Chudjačik');
  });

  it('Enter sa správa rovnako a následné opustenie poľa hlášku nezopakuje', () => {
    const f = vykresliPole('sk');
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'A' } });
    fireEvent.keyDown(pole, { key: 'Enter' });
    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.name_too_short);
    expect(pole).toHaveValue('Anton Chudjačik');

    fireEvent.blur(pole);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
  });

  it.each([
    ['Jana T', 'priezvisko z jedného písmena'],
    ['A Nováková', 'meno z jedného písmena'],
  ])('meno „%s“ (%s) sa odmietne', (meno) => {
    const f = vykresliPole('sk');
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: meno } });
    fireEvent.blur(pole);

    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(pole).toHaveValue('Anton Chudjačik');
  });

  it('firemný účet: názov z jedného písmena sa odmietne a pole sa vráti na prijatý názov', () => {
    const f = vykresliPole('sk', 'business');
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'A' } });
    fireEvent.blur(pole);

    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.company_name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(f.onBlur).not.toHaveBeenCalled();
    expect(pole).toHaveValue('Studio Anton');
  });

  it('platné meno sa zapíše do konceptu bez hlášky', () => {
    const f = vykresliPole('en');
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'Eva Nováková' } });
    fireEvent.blur(pole);

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.setFirstName).toHaveBeenCalledWith('Eva');
    expect(f.setLastName).toHaveBeenCalledWith('Nováková');
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Eva', last_name: 'Nováková', company_name: '' });
    expect(f.onBlur).toHaveBeenCalledTimes(1);
  });

  it('staré uložené meno z jedného písmena sa pri samotnom prejdení poľa neposudzuje', () => {
    const f = vykresliPole('sk', 'personal', { uzivatel: { ...osobnyUcet, first_name: 'A', last_name: '' }, firstName: 'A', lastName: '' });
    const pole = screen.getByRole('textbox');
    expect(pole).toHaveValue('A');

    fireEvent.blur(pole);

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(pole).toHaveValue('A');
  });

  it('zmena starého mena z jedného písmena na iné jedno písmeno sa odmietne a pole sa vráti na uložené meno', () => {
    const f = vykresliPole('sk', 'personal', { uzivatel: { ...osobnyUcet, first_name: 'A', last_name: '' }, firstName: 'A', lastName: '' });
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'B' } });
    fireEvent.blur(pole);

    expect(toast.error).toHaveBeenCalledWith(sk.apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(pole).toHaveValue('A');
  });

  it('nezmenené meno nevyvolá hlášku ani zápis', () => {
    const f = vykresliPole('sk');
    const pole = screen.getByRole('textbox');

    fireEvent.blur(pole);

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
  });
});
