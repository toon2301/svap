/**
 * Okná Kontaktný email, Web a LinkedIn na mobile: všeobecné kódy DRF sa ukážu v jazyku rozhrania (audit K74).
 *
 * Server posiela pri neplatnej adrese sociálnej siete a kontaktného e-mailu kód `invalid` a pri adrese dlhšej ako
 * 200 znakov kód `max_length` (kontrola v Chromiu proti skutočnému backendu). Katalóg `apiErrors` pre ne nemal preklad,
 * takže v angličtine okno ukázalo slovenský text zo servera. Test beží so skutočným `LanguageProvider` a uloženým jazykom,
 * ako v prehliadači. E-mail sa tu skúša v režime priameho uloženia bez konceptu. Kódy a texty chýb sú tie,
 * ktoré posiela skutočný backend.
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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
import ProfileEditModals from '../ProfileEditModals';

jest.unmock('@/contexts/LanguageContext');

const patchMock = jest.fn();

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/lib/api', () => ({
  api: { patch: (...args: unknown[]) => patchMock(...args) },
}));

type Katalog = { common: { save: string }; apiErrors: Record<string, string> };
const KATALOGY = { sk, cs, pl, en, de, hu } as unknown as Record<'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu', Katalog>;
type Jazyk = keyof typeof KATALOGY;
const JAZYKY = Object.keys(KATALOGY) as Jazyk[];
/** V slovenčine ostáva text zo servera, ostatné jazyky ukazujú preklad z katalógu podľa kódu. */
const PRELOZENE_JAZYKY = JAZYKY.filter((jazyk) => jazyk !== 'sk');

const pouzivatel = {
  id: 4,
  username: 'tester',
  email: 'tester@example.com',
  first_name: 'Jana',
  last_name: 'Testová',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 50,
} as unknown as User;

/** Hodnoty polí, ktoré okná dostávajú (originály sú rovnaké, aby okno nehlásilo zmenu oproti uloženému stavu). */
const TEXTY: Record<string, string> = {
  FirstName: 'Jana', LastName: 'Testová', Bio: 'Text o mne', Location: 'Bratislava', District: 'Bratislava I',
  Ico: '12345678', Phone: '+421900000000', ContactEmail: 'jana@example.com', Profession: 'Murárka',
  Website: '', Instagram: '', Facebook: '', Linkedin: '', Youtube: '',
};
const BOOLEANY = ['IcoVisible', 'PhoneVisible', 'ContactEmailVisible', 'ProfessionVisible'];
const OKNA = ['Name', 'Bio', 'Location', 'Contact', 'Ico', 'ContactEmail', 'Profession', 'Website', 'Instagram', 'Facebook', 'Linkedin', 'YouTube'];

function mensiePismeno(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

type OknoProfilu = 'contactEmail' | 'website' | 'linkedin';
const OTVORENIE_OKNA: Record<OknoProfilu, string> = {
  contactEmail: 'ContactEmail',
  website: 'Website',
  linkedin: 'Linkedin',
};

/** Vykreslí okno cez `ProfileEditModals` ako v aplikácii (s konceptom profilu) a vráti sledované funkcie. */
function vykresliOkno(jazyk: Jazyk, okno: OknoProfilu, hodnota: string) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));

  const props: Record<string, unknown> = {
    user: pouzivatel,
    accountType: 'personal',
    onUserUpdate: jest.fn(),
    onEditableUserUpdate: okno === 'contactEmail' ? undefined : jest.fn(),
    additionalWebsites: [],
    originalAdditionalWebsites: [],
    setAdditionalWebsites: jest.fn(),
    setOriginalAdditionalWebsites: jest.fn(),
  };
  for (const [kluc, v] of Object.entries(TEXTY)) {
    props[mensiePismeno(kluc)] = v;
    props[`original${kluc}`] = v;
    props[`set${kluc}`] = jest.fn();
    props[`setOriginal${kluc}`] = jest.fn();
  }
  for (const kluc of BOOLEANY) {
    props[mensiePismeno(kluc)] = true;
    props[`original${kluc}`] = true;
    props[`set${kluc}`] = jest.fn();
    props[`setOriginal${kluc}`] = jest.fn();
  }
  for (const nazov of OKNA) {
    props[`is${nazov}ModalOpen`] = false;
    props[`setIs${nazov}ModalOpen`] = jest.fn();
  }
  props[okno] = hodnota;
  props[`is${OTVORENIE_OKNA[okno]}ModalOpen`] = true;

  render(
    <LanguageProvider>
      <ProfileEditModals {...(props as unknown as React.ComponentProps<typeof ProfileEditModals>)} />
    </LanguageProvider>,
  );
  return {
    onUserUpdate: props.onUserUpdate as jest.Mock,
    zatvorenieOkna: props[`setIs${OTVORENIE_OKNA[okno]}ModalOpen`] as jest.Mock,
  };
}

/** Stlačí ✓ v okne (názov tlačidla je v jazyku rozhrania) a počká, kým dobehne odpoveď servera. */
async function ulozit(jazyk: Jazyk) {
  await act(async () => {
    fireEvent.click(screen.getByLabelText(KATALOGY[jazyk].common.save));
  });
}

/** Obálka chýb servera pri neplatných údajoch profilu: `invalid_data` a chyba jedného poľa s kódom. */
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

/** Texty zo servera pri slovenských chybách (rovnaké ako vracia skutočný backend). */
const TEXT_URL_NEPLATNA = 'Zadajte platnú URL adresu.';
const TEXT_EMAIL_NEPLATNY = 'Vložte správnu emailovú adresu.';
const TEXT_DLHA_ADRESA = 'Uistite sa, že toto pole nemá viac ako 200 znakov.';

beforeEach(() => {
  jest.clearAllMocks();
  patchMock.mockReset();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('okno LinkedIn: všeobecné kódy DRF', () => {
  it.each(PRELOZENE_JAZYKY)('jazyk %s: neplatná adresa „abc“ (kód invalid) ukáže preklad url_invalid a okno ostane otvorené', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', TEXT_URL_NEPLATNA, 'invalid')));
    const f = vykresliOkno(jazyk, 'linkedin', 'abc');

    await ulozit(jazyk);

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { linkedin: 'abc' });
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.url_invalid);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
    expect(f.onUserUpdate).not.toHaveBeenCalled();
  });

  it.each(PRELOZENE_JAZYKY)('jazyk %s: adresa dlhšia ako 200 znakov (kód max_length) ukáže preklad url_too_long', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', TEXT_DLHA_ADRESA, 'max_length')));
    const f = vykresliOkno(jazyk, 'linkedin', `https://example.com/${'a'.repeat(190)}`);

    await ulozit(jazyk);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.url_too_long);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('slovenčina ukáže text zo servera bez zmeny pri oboch kódoch', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', TEXT_URL_NEPLATNA, 'invalid')));
    vykresliOkno('sk', 'linkedin', 'abc');
    await ulozit('sk');
    expect(toast.error).toHaveBeenLastCalledWith(TEXT_URL_NEPLATNA);

    cleanup();
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', TEXT_DLHA_ADRESA, 'max_length')));
    vykresliOkno('sk', 'linkedin', `https://example.com/${'a'.repeat(190)}`);
    await ulozit('sk');
    expect(toast.error).toHaveBeenLastCalledWith(TEXT_DLHA_ADRESA);
  });
});

describe('okno Kontaktný email: všeobecný kód DRF', () => {
  it.each(PRELOZENE_JAZYKY)('jazyk %s: neplatný e-mail „abc“ (kód invalid) ukáže preklad email_invalid a okno ostane otvorené', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('contact_email', TEXT_EMAIL_NEPLATNY, 'invalid')));
    const f = vykresliOkno(jazyk, 'contactEmail', 'abc');

    await ulozit(jazyk);

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { contact_email: 'abc', contact_email_visible: true });
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.email_invalid);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
    expect(f.onUserUpdate).not.toHaveBeenCalled();
  });

  it('slovenčina ukáže text zo servera bez zmeny', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('contact_email', TEXT_EMAIL_NEPLATNY, 'invalid')));
    vykresliOkno('sk', 'contactEmail', 'abc');

    await ulozit('sk');

    expect(toast.error).toHaveBeenCalledWith(TEXT_EMAIL_NEPLATNY);
  });
});

describe('okno Web: všeobecný kód DRF pri dlhej adrese', () => {
  it.each(PRELOZENE_JAZYKY)('jazyk %s: adresa dlhšia ako 200 znakov (kód max_length) ukáže preklad url_too_long', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('website', TEXT_DLHA_ADRESA, 'max_length')));
    const f = vykresliOkno(jazyk, 'website', `https://example.com/${'a'.repeat(190)}`);

    await ulozit(jazyk);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.url_too_long);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });
});
