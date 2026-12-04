/**
 * Okná Web a LinkedIn na mobile: chyba servera pri uložení sa ukáže ako v okne Kontaktný email (nález 400).
 *
 * Obe okná volajú server priamo (`ProfileEditModals` im nedáva `onEditableUserUpdate`), no chybu predtým len zapísali do
 * konzoly: okno ostalo otvorené bez akejkoľvek odozvy (kontrola v Chromiu proti skutočnému backendu v K74: PATCH 400,
 * žiadne oznámenie). Test beží so skutočným `LanguageProvider` a uloženým jazykom, ako v prehliadači, okná sú zapojené
 * cez `ProfileEditModals` tak, ako ich zapája aplikácia, a kódy aj texty chýb sú tie, ktoré posiela skutočný backend.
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

type Katalog = { common: { save: string }; apiErrors: Record<string, string>; profile: Record<string, string> };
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

type OknoProfilu = 'website' | 'linkedin';

interface HodnotyOkna {
  website?: string;
  additionalWebsites?: string[];
  linkedin?: string;
}

/** Vykreslí okno Web alebo LinkedIn cez `ProfileEditModals` ako v aplikácii (s konceptom profilu) a vráti sledované funkcie. */
function vykresliOkno(jazyk: Jazyk, okno: OknoProfilu, hodnoty: HodnotyOkna = {}) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));

  const props: Record<string, unknown> = {
    user: pouzivatel,
    accountType: 'personal',
    onUserUpdate: jest.fn(),
    onEditableUserUpdate: jest.fn(),
    additionalWebsites: hodnoty.additionalWebsites ?? [],
    originalAdditionalWebsites: [],
    setAdditionalWebsites: jest.fn(),
    setOriginalAdditionalWebsites: jest.fn(),
  };
  for (const [kluc, hodnota] of Object.entries(TEXTY)) {
    props[mensiePismeno(kluc)] = hodnota;
    props[`original${kluc}`] = hodnota;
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
  if (hodnoty.website !== undefined) props.website = hodnoty.website;
  if (hodnoty.linkedin !== undefined) props.linkedin = hodnoty.linkedin;
  props[okno === 'website' ? 'isWebsiteModalOpen' : 'isLinkedinModalOpen'] = true;

  render(
    <LanguageProvider>
      <ProfileEditModals {...(props as unknown as React.ComponentProps<typeof ProfileEditModals>)} />
    </LanguageProvider>,
  );
  return {
    setAdditionalWebsites: props.setAdditionalWebsites as jest.Mock,
    onUserUpdate: props.onUserUpdate as jest.Mock,
    onEditableUserUpdate: props.onEditableUserUpdate as jest.Mock,
    zatvorenieOkna: (okno === 'website' ? props.setIsWebsiteModalOpen : props.setIsLinkedinModalOpen) as jest.Mock,
    setOriginalWebsite: props.setOriginalWebsite as jest.Mock,
    setOriginalLinkedin: props.setOriginalLinkedin as jest.Mock,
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

const vypadokSiete = { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' };

/** Texty zo servera pri slovenských chybách (rovnaké ako vracia skutočný backend). */
const TEXT_WEB_NEPLATNY = 'Webová stránka nie je platná URL adresa';
const TEXT_WEB_SCHEMA = 'Webová stránka obsahuje nepodporovanú schému';
const TEXT_DALSI_WEB_NEPLATNY = 'Web 2 nie je platná URL adresa';
const TEXT_LINKEDIN_SCHEMA = 'LinkedIn musí začínať s http:// alebo https://';

beforeEach(() => {
  jest.clearAllMocks();
  patchMock.mockReset();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('okno Web: chyba servera pri uložení', () => {
  it.each(PRELOZENE_JAZYKY)('jazyk %s: neplatná adresa ukáže preklad podľa kódu url_invalid a okno ostane otvorené', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('website', TEXT_WEB_NEPLATNY, 'url_invalid')));
    const f = vykresliOkno(jazyk, 'website', { website: 'a b c' });

    await ulozit(jazyk);

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { website: 'a b c', additional_websites: [] });
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.url_invalid);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
    expect(f.setOriginalWebsite).not.toHaveBeenCalled();
    expect(f.onUserUpdate).not.toHaveBeenCalled();
  });

  it.each(PRELOZENE_JAZYKY)('jazyk %s: nepodporovaná schéma ukáže preklad podľa kódu url_scheme_unsupported', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('website', TEXT_WEB_SCHEMA, 'url_scheme_unsupported')));
    const f = vykresliOkno(jazyk, 'website', { website: 'javascript:alert(1)' });

    await ulozit(jazyk);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.url_scheme_unsupported);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('slovenčina ukáže text zo servera bez zmeny', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('website', TEXT_WEB_NEPLATNY, 'url_invalid')));
    const f = vykresliOkno('sk', 'website', { website: 'a b c' });

    await ulozit('sk');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(TEXT_WEB_NEPLATNY);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('pri šiestich adresách ponechá všetky vstupy a upozorní na limit', async () => {
    const extras = ['a.test', 'b.test', 'c.test', 'd.test', 'e.test'];
    const f = vykresliOkno('en', 'website', { website: 'main.test', additionalWebsites: extras });
    await ulozit('en');
    expect(toast.error).toHaveBeenCalledWith(en.apiErrors.websites_limit_reached);
    expect(screen.getAllByRole('textbox').map(input => (input as HTMLInputElement).value)).toEqual(['main.test', ...extras]);
    expect(f.setAdditionalWebsites).not.toHaveBeenCalled();
    expect(patchMock).not.toHaveBeenCalled();
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it.each(['main.test', ''])('pri piatich adresách odošle celý zoznam (hlavný web „%s“)', async website => {
    const extras = ['a.test', 'b.test', 'c.test', 'd.test'];
    if (!website) extras.push('e.test');
    patchMock.mockResolvedValueOnce({ data: {} });
    const f = vykresliOkno('en', 'website', { website, additionalWebsites: extras });
    await ulozit('en');
    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { website, additional_websites: extras });
    expect(f.zatvorenieOkna).toHaveBeenCalledTimes(1);
  });

  it('počas čakania uzamkne adresy a po odmietnutí zameria správny vstup a dovolí nové uloženie', async () => {
    let reject!: (reason: unknown) => void;
    patchMock.mockReturnValueOnce(new Promise((_, odmietni) => { reject = odmietni; }));
    vykresliOkno('en', 'website', { additionalWebsites: ['a.test', 'b.test'] });
    await ulozit('en');
    screen.getAllByRole('textbox').forEach(input => expect(input).toHaveAttribute('readonly'));
    screen.getAllByRole('button').forEach(button => expect(button).toBeDisabled());
    await ulozit('en');
    expect(patchMock).toHaveBeenCalledTimes(1);
    await act(async () => reject(chybaServera({
      validation_errors: { additional_websites: { 1: ['Chybná adresa'] } },
      error_codes: { additional_websites: { 1: ['invalid'] } },
    })));
    expect(screen.getAllByRole('textbox')[2]).toHaveFocus();
    expect(toast.error).toHaveBeenCalledWith(`${en.profile.website} 3: ${en.apiErrors.url_invalid}`);
    screen.getAllByRole('textbox').forEach(input => expect(input).not.toHaveAttribute('readonly'));
    screen.getAllByRole('button').forEach(button => expect(button).toBeEnabled());
    patchMock.mockResolvedValueOnce({ data: {} });
    await ulozit('en');
    expect(patchMock).toHaveBeenCalledTimes(2);
  });

  it('príliš dlhý druhý web označí pri uložení a neodošle ho', async () => {
    const f = vykresliOkno('en', 'website', { additionalWebsites: ['ok.example', 'a'.repeat(201)] });
    await ulozit('en');
    expect(screen.getAllByRole('textbox')[2]).toHaveFocus();
    expect(toast.error).toHaveBeenCalledWith(`${en.profile.website} 3: ${en.apiErrors.url_too_long}`);
    expect(patchMock).not.toHaveBeenCalled();
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('chybu druhého odoslaného webu priradí k správnemu vstupu aj po vynechaní prázdneho', async () => {
    patchMock.mockRejectedValueOnce(chybaServera({
      validation_errors: { additional_websites: { 1: ['Chybná adresa'] } },
      error_codes: { additional_websites: { 1: ['invalid'] } },
    }));
    vykresliOkno('en', 'website', { additionalWebsites: ['', 'ok.example', 'iný web'] });
    await ulozit('en');
    expect(screen.getAllByRole('textbox')[3]).toHaveFocus();
    expect(toast.error).toHaveBeenCalledWith(`${en.profile.website} 4: ${en.apiErrors.url_invalid}`);
  });

  it('chyba v dodatočnom webe sa ukáže preložená', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('additional_websites', TEXT_DALSI_WEB_NEPLATNY, 'url_invalid')));
    const f = vykresliOkno('en', 'website', { website: '', additionalWebsites: ['a b c'] });

    await ulozit('en');

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { website: '', additional_websites: ['a b c'] });
    expect(toast.error).toHaveBeenCalledWith(en.apiErrors.url_invalid);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('odpoveď bez kódov (starý server) ukáže text zo servera aj v anglickom rozhraní', async () => {
    patchMock.mockRejectedValueOnce(
      chybaServera({ error: 'Neplatné údaje', details: { website: [TEXT_WEB_NEPLATNY] }, validation_errors: { website: [TEXT_WEB_NEPLATNY] } }),
    );
    vykresliOkno('en', 'website', { website: 'a b c' });

    await ulozit('en');

    expect(toast.error).toHaveBeenCalledWith(TEXT_WEB_NEPLATNY);
  });

  it.each(JAZYKY)('jazyk %s: výpadok siete ukáže pôvodnú správu okna v jazyku rozhrania, nie hlášku knižnice', async (jazyk) => {
    patchMock.mockRejectedValueOnce(vypadokSiete);
    const f = vykresliOkno(jazyk, 'website', { website: 'example.com' });

    await ulozit(jazyk);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].profile.saveFailed);
    expect(toast.error).not.toHaveBeenCalledWith('Network Error');
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('chyba v poli, ktoré okno neukladá, ukáže preložené celkové hlásenie', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('bio', 'Bio môže mať maximálne 150 znakov', 'bio_too_long')));
    vykresliOkno('en', 'website', { website: 'example.com' });

    await ulozit('en');

    expect(toast.error).toHaveBeenCalledWith(en.apiErrors.invalid_data);
  });

  it('platná adresa sa uloží priamo na server, okno sa zavrie a nič sa nezapíše do konceptu', async () => {
    patchMock.mockResolvedValueOnce({ data: { user: { ...pouzivatel, website: 'https://example.com' } } });
    const f = vykresliOkno('sk', 'website', { website: 'example.com' });

    await ulozit('sk');

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { website: 'example.com', additional_websites: [] });
    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onUserUpdate).toHaveBeenCalledWith(expect.objectContaining({ website: 'https://example.com' }));
    expect(f.setOriginalWebsite).toHaveBeenCalledWith('example.com');
    expect(f.zatvorenieOkna).toHaveBeenCalledWith(false);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
  });
});

describe('okno LinkedIn: chyba servera pri uložení', () => {
  it.each(PRELOZENE_JAZYKY)('jazyk %s: adresa so schémou ftp ukáže preklad podľa kódu url_scheme_required a okno ostane otvorené', async (jazyk) => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', TEXT_LINKEDIN_SCHEMA, 'url_scheme_required')));
    const f = vykresliOkno(jazyk, 'linkedin', { linkedin: 'ftp://example.com/x' });

    await ulozit(jazyk);

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { linkedin: 'ftp://example.com/x' });
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].apiErrors.url_scheme_required);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
    expect(f.setOriginalLinkedin).not.toHaveBeenCalled();
    expect(f.onUserUpdate).not.toHaveBeenCalled();
  });

  it('slovenčina ukáže text zo servera bez zmeny', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', TEXT_LINKEDIN_SCHEMA, 'url_scheme_required')));
    const f = vykresliOkno('sk', 'linkedin', { linkedin: 'ftp://example.com/x' });

    await ulozit('sk');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(TEXT_LINKEDIN_SCHEMA);
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('všeobecný kód invalid v slovenčine ukáže text zo servera (neplatná adresa „abc“)', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('linkedin', 'Zadajte platnú URL adresu.', 'invalid')));
    const f = vykresliOkno('sk', 'linkedin', { linkedin: 'abc' });

    await ulozit('sk');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Zadajte platnú URL adresu.');
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it.each(JAZYKY)('jazyk %s: výpadok siete ukáže pôvodnú správu okna v jazyku rozhrania, nie hlášku knižnice', async (jazyk) => {
    patchMock.mockRejectedValueOnce(vypadokSiete);
    const f = vykresliOkno(jazyk, 'linkedin', { linkedin: 'https://linkedin.com/in/jana' });

    await ulozit(jazyk);

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].profile.saveFailed);
    expect(toast.error).not.toHaveBeenCalledWith('Network Error');
    expect(f.zatvorenieOkna).not.toHaveBeenCalled();
  });

  it('chyba v poli, ktoré okno neukladá, ukáže preložené celkové hlásenie', async () => {
    patchMock.mockRejectedValueOnce(chybaServera(obalka('bio', 'Bio môže mať maximálne 150 znakov', 'bio_too_long')));
    vykresliOkno('en', 'linkedin', { linkedin: 'https://linkedin.com/in/jana' });

    await ulozit('en');

    expect(toast.error).toHaveBeenCalledWith(en.apiErrors.invalid_data);
  });

  it('platná adresa sa uloží priamo na server, okno sa zavrie a nič sa nezapíše do konceptu', async () => {
    patchMock.mockResolvedValueOnce({ data: { user: { ...pouzivatel, linkedin: 'https://linkedin.com/in/jana' } } });
    const f = vykresliOkno('sk', 'linkedin', { linkedin: 'https://linkedin.com/in/jana' });

    await ulozit('sk');

    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', { linkedin: 'https://linkedin.com/in/jana' });
    expect(toast.error).not.toHaveBeenCalled();
    expect(f.onUserUpdate).toHaveBeenCalledWith(expect.objectContaining({ linkedin: 'https://linkedin.com/in/jana' }));
    expect(f.setOriginalLinkedin).toHaveBeenCalledWith('https://linkedin.com/in/jana');
    expect(f.zatvorenieOkna).toHaveBeenCalledWith(false);
    expect(f.onEditableUserUpdate).not.toHaveBeenCalled();
  });
});
