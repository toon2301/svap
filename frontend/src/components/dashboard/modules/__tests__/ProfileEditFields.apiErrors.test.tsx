import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import en from '../../../../../messages/en.json';
import ContactEmailModal from '../profile-edit/modals/ContactEmailModal';

jest.mock('@/lib/api', () => ({ api: { patch: jest.fn() } }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));

const mockPatch = api.patch as jest.Mock;
const mockToastError = toast.error as jest.Mock;
const noop = jest.fn();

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
