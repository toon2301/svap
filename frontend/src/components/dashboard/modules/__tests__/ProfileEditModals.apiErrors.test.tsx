/**
 * Chyby servera pri uložení profilu (nález 385, 4. oblasť): okná mena, bio, kontaktu, lokality, IČO a kontaktného emailu
 * ukážu chybu poľa v jazyku rozhrania podľa kódu z `error_codes`; v slovenčine ostáva text zo servera. Chyba v poli,
 * ktoré okno neukladá, ukáže celkové hlásenie `invalid_data`, tiež preložené.
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import type { User } from '@/types';
import en from '../../../../../messages/en.json';
import BioModal from '../profile-edit/modals/BioModal';
import ContactEmailModal from '../profile-edit/modals/ContactEmailModal';
import ContactModal from '../profile-edit/modals/ContactModal';
import IcoModal from '../profile-edit/modals/IcoModal';
import LocationModal from '../profile-edit/modals/LocationModal';
import NameModal from '../profile-edit/modals/NameModal';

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

/** Obálka chýb zo servera pri neplatných údajoch profilu: `invalid_data` a chyba jedného poľa s kódom. */
const obalka = (pole: string, text: string, kod: string) => ({
  error: 'Neplatné údaje',
  error_code: 'invalid_data',
  details: { [pole]: [text] },
  validation_errors: { [pole]: [text] },
  error_codes: { [pole]: [kod] },
});

const chybaServera = (data: unknown) => ({
  isAxiosError: true,
  message: 'Request failed with status code 400',
  response: { status: 400, data },
});

type Okno = { nazov: string; vykresli: () => React.ReactElement; pole: string; text: string; kod: string; anglicky: string };

const OKNA: Okno[] = [
  {
    nazov: 'meno',
    // Meno s jedným písmenom okno odmietne ešte pred serverom (nález 403), preto sa tu server odmieta pre nepovolené znaky.
    vykresli: () => (
      <NameModal isOpen firstName="Jana <b>" lastName="Testová" originalFirstName="" originalLastName="" setFirstName={noop} setLastName={noop} onClose={noop} user={{} as User} />
    ),
    pole: 'first_name',
    text: 'Meno môže obsahovať len písmená, čísla, medzery a pomlčky',
    kod: 'name_invalid_characters',
    anglicky: 'The name can only contain letters, numbers, spaces and hyphens',
  },
  {
    nazov: 'názov firmy',
    vykresli: () => (
      <NameModal isOpen accountType="business" firstName="" lastName="" originalFirstName="Firma" originalLastName="" setFirstName={noop} setLastName={noop} onClose={noop} user={{} as User} />
    ),
    pole: 'company_name',
    text: 'Názov firmy je povinný.',
    kod: 'company_name_required',
    anglicky: 'The company name is required.',
  },
  {
    nazov: 'bio',
    vykresli: () => <BioModal isOpen bio="Dlhé bio" originalBio="" setBio={noop} onClose={noop} />,
    pole: 'bio',
    text: 'Bio môže mať maximálne 150 znakov',
    kod: 'bio_too_long',
    anglicky: 'The bio can be at most 150 characters long',
  },
  {
    nazov: 'kontakt',
    vykresli: () => (
      <ContactModal isOpen phone="abc" phoneVisible originalPhone="" originalPhoneVisible setPhone={noop} setPhoneVisible={noop} onClose={noop} />
    ),
    pole: 'phone',
    text: 'Zadajte platné telefónne číslo',
    kod: 'phone_invalid',
    anglicky: 'Enter a valid phone number',
  },
  {
    nazov: 'lokalita',
    vykresli: () => (
      <LocationModal isOpen location="Bratislava" district="" originalLocation="" originalDistrict="" setLocation={noop} setDistrict={noop} onClose={noop} />
    ),
    pole: 'location',
    text: 'Lokácia môže mať maximálne 25 znakov',
    kod: 'location_too_long',
    anglicky: 'The location can be at most 25 characters long',
  },
  {
    nazov: 'okres',
    vykresli: () => (
      <LocationModal isOpen location="Bratislava" district="Okres" originalLocation="Bratislava" originalDistrict="" setLocation={noop} setDistrict={noop} onClose={noop} />
    ),
    pole: 'district',
    text: 'Okres môže mať maximálne 100 znakov',
    kod: 'district_too_long',
    anglicky: 'The district can be at most 100 characters long',
  },
  {
    nazov: 'IČO',
    vykresli: () => (
      <IcoModal isOpen ico="abcdefgh" icoVisible originalIco="" originalIcoVisible setIco={noop} setIcoVisible={noop} onClose={noop} />
    ),
    pole: 'ico',
    text: 'IČO môže obsahovať iba číslice',
    kod: 'ico_not_numeric',
    anglicky: 'Company ID can only contain digits',
  },
];

const ulozit = () => fireEvent.click(screen.getByLabelText('Uložiť'));

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  setApiErrorTranslator(null);
});

describe.each(OKNA)('okno $nazov: chyba servera pri uložení', ({ vykresli, pole, text, kod, anglicky }) => {
  it('v slovenčine ukáže text zo servera bez zmeny', async () => {
    mockPatch.mockRejectedValueOnce(chybaServera(obalka(pole, text, kod)));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(text));
  });

  it('v anglickom rozhraní ukáže preklad podľa kódu poľa', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(chybaServera(obalka(pole, text, kod)));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(anglicky));
    expect(mockToastError).not.toHaveBeenCalledWith(text);
  });

  it('kód bez prekladu ukáže text zo servera', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(chybaServera(obalka(pole, text, 'neznamy_kod_z_buducnosti')));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(text));
  });

  it('odpoveď bez kódov (starý server) ukáže text zo servera aj v anglickom rozhraní', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(
      chybaServera({ error: 'Neplatné údaje', details: { [pole]: [text] }, validation_errors: { [pole]: [text] } }),
    );
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(text));
  });

  it('chyba v poli, ktoré okno neukladá, ukáže preložené celkové hlásenie', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(chybaServera(obalka('website', 'Webová stránka nie je platná URL adresa', 'url_invalid')));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('Invalid data'));
  });

  it('výpadok siete ukáže pôvodnú správu okna, nie anglickú hlášku knižnice', async () => {
    mockPatch.mockRejectedValueOnce({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    expect(mockToastError).not.toHaveBeenCalledWith('Network Error');
  });
});

describe('okno kontaktného emailu: chyba servera pri uložení', () => {
  const vykresli = () => (
    <ContactEmailModal
      isOpen
      contactEmail="nie-je-email"
      contactEmailVisible
      originalContactEmail=""
      originalContactEmailVisible
      setContactEmail={noop}
      setContactEmailVisible={noop}
      onClose={noop}
    />
  );
  const TEXT = 'Vložte správnu emailovú adresu.';

  it('v slovenčine ukáže text zo servera', async () => {
    mockPatch.mockRejectedValueOnce(chybaServera(obalka('contact_email', TEXT, 'invalid')));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(TEXT));
  });

  it('predvolený kód DRF sa preloží podľa poľa, takže anglické rozhranie ukáže anglický text (audit K74)', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(chybaServera(obalka('contact_email', TEXT, 'invalid')));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(en.apiErrors.email_invalid));
  });

  it('kód z katalógu sa preloží (kontaktný email používa rovnakú cestu ako ostatné okná)', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(chybaServera(obalka('contact_email', 'Text zo servera', 'url_invalid')));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('The address is not valid'));
  });

  it('chyba iného poľa ukáže preložené celkové hlásenie', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(chybaServera(obalka('bio', 'Bio môže mať maximálne 150 znakov', 'bio_too_long')));
    render(vykresli());
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('Invalid data'));
  });
});

describe('okná s dvoma poľami: server vráti chyby oboch polí naraz', () => {
  /** Obálka s chybou v dvoch poliach; okno ukáže jedno hlásenie, a to chybu prvého poľa podľa svojho poradia. */
  const obalkaDvochPoli = (prve: [string, string, string], druhe: [string, string, string]) => ({
    error: 'Neplatné údaje',
    error_code: 'invalid_data',
    details: { [prve[0]]: [prve[1]], [druhe[0]]: [druhe[1]] },
    validation_errors: { [prve[0]]: [prve[1]], [druhe[0]]: [druhe[1]] },
    error_codes: { [prve[0]]: [prve[2]], [druhe[0]]: [druhe[2]] },
  });

  it('okno mena ukáže najprv chybu mena a až potom priezviska', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(
      chybaServera(
        obalkaDvochPoli(
          ['last_name', 'Meno môže mať maximálne 50 znakov', 'name_too_long'],
          ['first_name', 'Meno môže obsahovať len písmená, čísla, medzery a pomlčky', 'name_invalid_characters'],
        ),
      ),
    );
    render(
      <NameModal isOpen firstName="Jana <b>" lastName="Testová" originalFirstName="" originalLastName="" setFirstName={noop} setLastName={noop} onClose={noop} user={{} as User} />,
    );
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(en.apiErrors.name_invalid_characters));
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).not.toHaveBeenCalledWith(en.apiErrors.name_too_long);
  });

  it('okno lokality ukáže najprv chybu lokality a až potom okresu', async () => {
    setApiErrorTranslator(anglickyPrekladac);
    mockPatch.mockRejectedValueOnce(
      chybaServera(
        obalkaDvochPoli(
          ['district', 'Okres môže mať maximálne 100 znakov', 'district_too_long'],
          ['location', 'Lokácia môže mať maximálne 25 znakov', 'location_too_long'],
        ),
      ),
    );
    render(
      <LocationModal isOpen location="Bratislava" district="Okres" originalLocation="" originalDistrict="" setLocation={noop} setDistrict={noop} onClose={noop} />,
    );
    ulozit();

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(en.apiErrors.location_too_long));
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).not.toHaveBeenCalledWith(en.apiErrors.district_too_long);
  });
});
