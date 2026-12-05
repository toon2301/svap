/**
 * Pole mena na počítači: priezvisko z jedného písmena sa prijme (nález 408, rozhodnutie R105).
 *
 * Pole predtým odmietlo novo napísané „Jana B“ hláškou o dvoch znakoch (ručný test K74, kontrola v Chromiu v K75),
 * hoci server priezvisko z jedného písmena po R105 prijíma. Test beží so skutočným `LanguageProvider` a uloženým
 * jazykom, ako v prehliadači.
 */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import en from '../../../../../../../../messages/en.json';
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
const KATALOGY = { sk, en } as unknown as Record<'sk' | 'en', Katalog>;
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

/** Vykreslí pole mena pod skutočným poskytovateľom jazyka s uloženým jazykom a vráti sledované funkcie. */
function vykresliPole(jazyk: keyof typeof KATALOGY) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  const funkcie = {
    setFirstName: jest.fn(),
    setLastName: jest.fn(),
    onEditableUserUpdate: jest.fn(),
    onBlur: jest.fn(),
  };
  render(
    <LanguageProvider>
      <FullNameField
        editableUser={osobnyUcet}
        accountType="personal"
        firstName="Anton"
        lastName="Chudjačik"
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

describe('FullNameField: priezvisko z jedného písmena sa prijme (R105)', () => {
  it.each(JAZYKY)('jazyk %s: „Jana B“ pri opustení poľa sa zapíše do konceptu bez hlášky a pole ho ponechá', (jazyk) => {
    const f = vykresliPole(jazyk);
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'Jana B' } });
    fireEvent.blur(pole);

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.setFirstName).toHaveBeenCalledWith('Jana');
    expect(f.setLastName).toHaveBeenCalledWith('B');
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Jana', last_name: 'B', company_name: '' });
    expect(f.onBlur).toHaveBeenCalledTimes(1);
    expect(pole).toHaveValue('Jana B');
  });

  it('Enter sa správa rovnako ako opustenie poľa', () => {
    const f = vykresliPole('sk');
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'Jana B' } });
    fireEvent.keyDown(pole, { key: 'Enter' });

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Jana', last_name: 'B', company_name: '' });
  });

  it('dve mená a priezvisko z jedného písmena: meno je všetko okrem posledného slova', () => {
    const f = vykresliPole('sk');
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'Jana Mária B' } });
    fireEvent.blur(pole);

    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onEditableUserUpdate).toHaveBeenCalledWith({ first_name: 'Jana Mária', last_name: 'B', company_name: '' });
  });

  it.each(JAZYKY)('jazyk %s: meno z jedného písmena s priezviskom z jedného písmena sa odmietne hláškou o mene', (jazyk) => {
    const f = vykresliPole(jazyk);
    const pole = screen.getByRole('textbox');

    fireEvent.change(pole, { target: { value: 'A B' } });
    fireEvent.blur(pole);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.name_too_short);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
    expect(pole).toHaveValue('Anton Chudjačik');
  });
});
