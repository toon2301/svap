/**
 * Chyby servera pri prepínačoch viditeľnosti IČO a kontaktného emailu (nález 385, 4. oblasť): prepínač sa ukladá hneď po
 * kliknutí, takže chybu ukáže toast. Text chyby poľa sa preloží podľa kódu z `error_codes` (v slovenčine ostáva text
 * zo servera) a pri chybe vo viacerých poliach sa ukáže prvé pole v poradí okna (prepínač pred samotnou hodnotou).
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import type { User } from '@/types';
import en from '../../../../../messages/en.json';
import ProfileEditFields from '../ProfileEditFields';
import ContactEmailModal from '../profile-edit/modals/ContactEmailModal';

jest.mock('@/lib/api', () => ({ api: { patch: jest.fn() } }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));

const mockPatch = api.patch as jest.Mock;
const mockToastError = toast.error as jest.Mock;
const noop = jest.fn();

const firma = {
  id: 1,
  username: 'firma',
  email: 'firma@example.com',
  first_name: 'Firma',
  last_name: '',
  user_type: 'company',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01',
  updated_at: '2023-01-01',
  profile_completeness: 50,
  ico: '12345678',
  ico_visible: true,
  contact_email: 'firma@example.com',
  contact_email_visible: true,
} as User;

/** Prekladač ako v aplikácii: anglický katalóg `apiErrors`. */
const anglickyPrekladac = (kod: string) => (en.apiErrors as Record<string, string>)[kod];

const chybaServera = (details: Record<string, string[]>, kody: Record<string, string[]>) => ({
  isAxiosError: true,
  message: 'Request failed with status code 400',
  response: {
    status: 400,
    data: {
      error: 'Neplatné údaje',
      error_code: 'invalid_data',
      details,
      validation_errors: details,
      error_codes: kody,
    },
  },
});

/** Okno bez nastavených otvárateľov okien: stačí na kliknutie na prepínač pod poľom. */
const vykresliPolia = () =>
  render(
    <ProfileEditFields
      user={firma}
      accountType="business"
      setIsNameModalOpen={noop}
      setIsBioModalOpen={noop}
      setIsLocationModalOpen={noop}
      setIsContactModalOpen={noop}
      setIsContactEmailModalOpen={noop}
      setIsProfessionModalOpen={noop}
      setIsWebsiteModalOpen={noop}
      setIsInstagramModalOpen={noop}
      setIsFacebookModalOpen={noop}
      setIsLinkedinModalOpen={noop}
      setIsYouTubeModalOpen={noop}
      setIsIcoModalOpen={noop}
    />,
  );

const vykresliOknoEmailu = () =>
  render(
    <ContactEmailModal
      isOpen
      contactEmail="firma@example.com"
      contactEmailVisible
      originalContactEmail="firma@example.com"
      originalContactEmailVisible
      setContactEmail={noop}
      setContactEmailVisible={noop}
      onClose={noop}
    />,
  );

type Prepinac = {
  nazov: string;
  vykresli: () => unknown;
  /** Kliknutie na prepínač viditeľnosti. */
  prepni: () => void;
  /** Pole hodnoty a pole prepínača, v ktorých server hlási chybu (v poradí, v akom ich okno číta). */
  poleHodnoty: string;
  polePrepinaca: string;
  textHodnoty: string;
  kodHodnoty: string;
  anglickyHodnoty: string;
};

const PREPINACE: Prepinac[] = [
  {
    nazov: 'IČO v zozname polí',
    vykresli: vykresliPolia,
    prepni: () => fireEvent.click(screen.getByRole('switch', { name: 'Skryť IČO' })),
    poleHodnoty: 'ico',
    polePrepinaca: 'ico_visible',
    textHodnoty: 'IČO môže obsahovať iba číslice',
    kodHodnoty: 'ico_not_numeric',
    anglickyHodnoty: en.apiErrors.ico_not_numeric,
  },
  {
    nazov: 'kontaktný email v zozname polí',
    vykresli: vykresliPolia,
    prepni: () => fireEvent.click(screen.getByRole('switch', { name: 'Skryť kontaktný email' })),
    poleHodnoty: 'contact_email',
    polePrepinaca: 'contact_email_visible',
    textHodnoty: 'Zadajte platný kontaktný email.',
    kodHodnoty: 'url_invalid',
    anglickyHodnoty: en.apiErrors.url_invalid,
  },
  {
    nazov: 'kontaktný email v okne emailu',
    vykresli: vykresliOknoEmailu,
    prepni: () => fireEvent.click(document.querySelector('button.relative.inline-flex') as HTMLElement),
    poleHodnoty: 'contact_email',
    polePrepinaca: 'contact_email_visible',
    textHodnoty: 'Zadajte platný kontaktný email.',
    kodHodnoty: 'url_invalid',
    anglickyHodnoty: en.apiErrors.url_invalid,
  },
];

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  setApiErrorTranslator(null);
});

describe.each(PREPINACE)('prepínač viditeľnosti: $nazov', (p) => {
  it('v slovenčine ukáže text chyby poľa hodnoty zo servera', async () => {
    mockPatch.mockRejectedValueOnce(
      chybaServera({ [p.poleHodnoty]: [p.textHodnoty] }, { [p.poleHodnoty]: [p.kodHodnoty] }),
    );
    p.vykresli();
    p.prepni();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(p.textHodnoty));
  });

  it('v anglickom rozhraní ukáže preklad chyby poľa hodnoty podľa kódu', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(
      chybaServera({ [p.poleHodnoty]: [p.textHodnoty] }, { [p.poleHodnoty]: [p.kodHodnoty] }),
    );
    p.vykresli();
    p.prepni();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(p.anglickyHodnoty));
    expect(mockToastError).not.toHaveBeenCalledWith(p.textHodnoty);
  });

  it('chyba v poli prepínača sa ukáže skôr ako chyba poľa hodnoty', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(
      chybaServera(
        { [p.poleHodnoty]: [p.textHodnoty], [p.polePrepinaca]: ['Hodnota prepínača nie je platná.'] },
        { [p.poleHodnoty]: [p.kodHodnoty], [p.polePrepinaca]: ['neznamy_kod_z_buducnosti'] },
      ),
    );
    p.vykresli();
    p.prepni();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('Hodnota prepínača nie je platná.'));
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it('chyba v inom poli ukáže preložené celkové hlásenie', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(
      chybaServera({ bio: ['Bio môže mať maximálne 150 znakov'] }, { bio: ['bio_too_long'] }),
    );
    p.vykresli();
    p.prepni();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('Invalid data'));
  });
});
