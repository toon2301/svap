/**
 * Prepínače „Skryť kontakt“ a „Skryť profesiu“ v zozname polí úpravy profilu (mobil) ukážu chybu uloženia (nález 407).
 *
 * Prepínač sa ukladá hneď po ťuknutí (`PATCH /auth/profile/`), takže pri zlyhaní (výpadok siete, chyba servera, vypršané
 * prihlásenie) musí chybu ukázať oznámenie, ako pri prepínačoch IČO a kontaktného emailu. Predtým sa chyba zapísala len
 * do konzoly a používateľ nevedel, prečo sa nič nestalo. Test beží so skutočným `LanguageProvider` a uloženým jazykom
 * (slovenčina aj angličtina), ako v prehliadači: záložné hlášky aj preklad chýb poľa podľa kódu sa čítajú z katalógu
 * jazyka, takže preklep v kľúči by sa v angličtine prejavil slovenským textom. `api.patch` a `react-hot-toast` sa
 * mockujú. Prepínače IČO a kontaktného emailu pokrýva `ProfileEditFields.apiErrors.test.tsx`.
 */
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import type { User } from '@/types';
import en from '../../../../../messages/en.json';
import sk from '../../../../../messages/sk.json';
import ProfileEditFields from '../ProfileEditFields';

jest.unmock('@/contexts/LanguageContext');

jest.mock('@/lib/api', () => ({ api: { patch: jest.fn() } }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

const mockPatch = api.patch as jest.Mock;
const mockToastError = toast.error as jest.Mock;
const mockToastSuccess = toast.success as jest.Mock;

type Jazyk = 'sk' | 'en';
type Katalog = {
  profile: { showContactPublic: string; showProfessionPublic: string; phoneSaveFailed: string; saveFailed: string };
  apiErrors: Record<string, string>;
};
const KATALOGY = { sk, en } as unknown as Record<Jazyk, Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Jazyk[];

const noop = () => undefined;

/** Osobný účet, ktorý má oba prepínače viditeľné (kontakt aj profesia sú zobrazené, takže skrývanie je vypnuté). */
const pouzivatel = {
  id: 7,
  username: 'tester',
  email: 'tester@example.com',
  first_name: 'Jana',
  last_name: 'Testová',
  slug: 'jana-testova',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 50,
  phone_visible: true,
  job_title_visible: true,
} as User;

/** Chyba axiosu bez odpovede servera (výpadok siete, zrušené spojenie). */
const chybaSiete = () => ({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

/** Chyba axiosu s odpoveďou servera: stav a telo (objekt alebo čistý text). */
const chybaServera = (status: number, data: unknown) => ({
  isAxiosError: true,
  message: `Request failed with status code ${status}`,
  response: { status, data },
});

type ChybaPola = { text: string; kod: string };

/** Telo odpovede 400 s chybami polí a ich kódmi, ako ho posiela server (`details`, `validation_errors`, `error_codes`). */
const telo400 = (polia: Record<string, ChybaPola>) => {
  const texty = Object.fromEntries(Object.entries(polia).map(([pole, chyba]) => [pole, [chyba.text]]));
  const kody = Object.fromEntries(Object.entries(polia).map(([pole, chyba]) => [pole, [chyba.kod]]));
  return {
    error: 'Neplatné údaje',
    error_code: 'invalid_data',
    details: texty,
    validation_errors: texty,
    error_codes: kody,
  };
};

type Vlastnosti = {
  uzivatel?: User;
  accountType?: 'personal' | 'business';
  onUserUpdate?: (user: User) => void;
};

/** Zoznam polí s rovnakými props ako v `ProfileEditFormMobile.tsx` (okná sa v tomto teste neotvárajú). */
function Polia({ uzivatel = pouzivatel, accountType = 'personal', onUserUpdate }: Vlastnosti) {
  return (
    <ProfileEditFields
      user={uzivatel}
      onUserUpdate={onUserUpdate}
      accountType={accountType}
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
    />
  );
}

/** Rodič, ktorý po úspešnom uložení prijme nového používateľa (ako `onUserUpdate`), a tak prepínač prekreslí. */
function RodicSoStavom() {
  const [uzivatel, setUzivatel] = useState<User>(pouzivatel);
  return <Polia uzivatel={uzivatel} onUserUpdate={setUzivatel} />;
}

/** Vykreslí pod skutočným poskytovateľom jazyka s uloženým jazykom (čerstvý odhad krajiny, aby nevolal sieť). */
function vykresli(jazyk: Jazyk, obsah: React.ReactElement = <Polia />) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  return render(<LanguageProvider>{obsah}</LanguageProvider>);
}

type Prepinac = {
  nazov: string;
  /** Viditeľný názov prepínača v katalógu jazyka. */
  nazovPrepinaca: (katalog: Katalog) => string;
  /** Záložná hláška pri chybe bez odpovede servera. */
  zalozna: (katalog: Katalog) => string;
  /** Pole, ktoré prepínač posiela serveru, a pole samotnej hodnoty (chyba prepínača sa ukáže skôr). */
  polePrepinaca: 'phone_visible' | 'job_title_visible';
  poleHodnoty: 'phone' | 'job_title';
  /** Kód chyby poľa hodnoty (existuje v katalógoch) a text, ktorý k nemu pošle server po slovensky. */
  kodHodnoty: string;
  textHodnoty: string;
};

const TEXT_POLA_PREPINACA = 'Hodnota prepínača nie je platná (text zo servera).';

const PREPINACE: Prepinac[] = [
  {
    nazov: 'Skryť kontakt',
    nazovPrepinaca: (katalog) => katalog.profile.showContactPublic,
    zalozna: (katalog) => katalog.profile.phoneSaveFailed,
    polePrepinaca: 'phone_visible',
    poleHodnoty: 'phone',
    kodHodnoty: 'phone_invalid',
    textHodnoty: 'Telefónne číslo nie je platné (text zo servera).',
  },
  {
    nazov: 'Skryť profesiu',
    nazovPrepinaca: (katalog) => katalog.profile.showProfessionPublic,
    zalozna: (katalog) => katalog.profile.saveFailed,
    polePrepinaca: 'job_title_visible',
    poleHodnoty: 'job_title',
    kodHodnoty: 'job_title_too_long',
    textHodnoty: 'Profesia je príliš dlhá (text zo servera).',
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockPatch.mockReset();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe.each(PREPINACE)('prepínač „$nazov“: chyba uloženia sa ukáže oznámením (nález 407)', (p) => {
  const prepinac = (jazyk: Jazyk) => screen.getByRole('switch', { name: p.nazovPrepinaca(KATALOGY[jazyk]) });
  const prepni = (jazyk: Jazyk) => fireEvent.click(prepinac(jazyk));

  it('katalóg angličtiny pozná kód chyby hodnoty a jeho preklad sa líši od textu zo servera', () => {
    expect(KATALOGY.en.apiErrors[p.kodHodnoty]).toBeTruthy();
    expect(KATALOGY.en.apiErrors[p.kodHodnoty]).not.toBe(p.textHodnoty);
  });

  it.each(JAZYKY)('jazyk %s: výpadok siete ukáže záložnú hlášku z katalógu a stav sa neaktualizuje', async (jazyk) => {
    mockPatch.mockRejectedValueOnce(chybaSiete());
    const onUserUpdate = jest.fn();
    vykresli(jazyk, <Polia onUserUpdate={onUserUpdate} />);

    prepni(jazyk);

    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    expect(mockToastError).toHaveBeenCalledWith(p.zalozna(KATALOGY[jazyk]));
    expect(onUserUpdate).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it('slovenčina: chyba 400 v poli hodnoty ukáže text zo servera', async () => {
    mockPatch.mockRejectedValueOnce(
      chybaServera(400, telo400({ [p.poleHodnoty]: { text: p.textHodnoty, kod: p.kodHodnoty } })),
    );
    vykresli('sk');

    prepni('sk');

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(p.textHodnoty));
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it('angličtina: chyba 400 v poli hodnoty ukáže preklad podľa kódu, nie text zo servera', async () => {
    mockPatch.mockRejectedValueOnce(
      chybaServera(400, telo400({ [p.poleHodnoty]: { text: p.textHodnoty, kod: p.kodHodnoty } })),
    );
    vykresli('en');

    prepni('en');

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(KATALOGY.en.apiErrors[p.kodHodnoty]));
    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockToastError).not.toHaveBeenCalledWith(p.textHodnoty);
  });

  it.each(JAZYKY)('jazyk %s: chyba poľa prepínača sa ukáže skôr ako chyba poľa hodnoty', async (jazyk) => {
    mockPatch.mockRejectedValueOnce(
      chybaServera(
        400,
        telo400({
          [p.poleHodnoty]: { text: p.textHodnoty, kod: p.kodHodnoty },
          [p.polePrepinaca]: { text: TEXT_POLA_PREPINACA, kod: 'neznamy_kod_z_buducnosti' },
        }),
      ),
    );
    vykresli(jazyk);

    prepni(jazyk);

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(TEXT_POLA_PREPINACA));
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['sk', 'Neplatné údaje'],
    ['en', en.apiErrors.invalid_data],
  ] as Array<[Jazyk, string]>)('jazyk %s: chyba v inom poli ukáže celkové hlásenie servera (v angličtine preložené)', async (jazyk, hlasenie) => {
    mockPatch.mockRejectedValueOnce(
      chybaServera(400, telo400({ bio: { text: 'Bio môže mať maximálne 150 znakov', kod: 'bio_too_long' } })),
    );
    vykresli(jazyk);

    prepni(jazyk);

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(hlasenie));
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it('slovenčina: chyba 500 s textom servera ukáže text zo servera', async () => {
    mockPatch.mockRejectedValueOnce(chybaServera(500, { error: 'Chyba servera pri ukladaní (text zo servera).' }));
    vykresli('sk');

    prepni('sk');

    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith('Chyba servera pri ukladaní (text zo servera).'));
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])('úspech (viditeľnosť pred ťuknutím: %s): pošle opačnú hodnotu, zavolá onUserUpdate a chybu neukáže', async (pred) => {
    const aktualizovany = { ...pouzivatel, [p.polePrepinaca]: !pred } as User;
    mockPatch.mockResolvedValueOnce({ data: { user: aktualizovany } });
    const onUserUpdate = jest.fn();
    vykresli('sk', <Polia uzivatel={{ ...pouzivatel, [p.polePrepinaca]: pred } as User} onUserUpdate={onUserUpdate} />);

    prepni('sk');

    await waitFor(() => expect(onUserUpdate).toHaveBeenCalledWith(aktualizovany));
    expect(mockPatch).toHaveBeenCalledTimes(1);
    expect(mockPatch).toHaveBeenCalledWith('/auth/profile/', { [p.polePrepinaca]: !pred });
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it('pri chybe sa prepínač nepohne a po ďalšom ťuknutí sa uloží a pohne', async () => {
    mockPatch
      .mockRejectedValueOnce(chybaSiete())
      .mockResolvedValueOnce({ data: { user: { ...pouzivatel, [p.polePrepinaca]: false } } });
    vykresli('sk', <RodicSoStavom />);
    expect(prepinac('sk')).toHaveAttribute('aria-checked', 'false');

    prepni('sk');
    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    expect(prepinac('sk')).toHaveAttribute('aria-checked', 'false');

    prepni('sk');
    await waitFor(() => expect(prepinac('sk')).toHaveAttribute('aria-checked', 'true'));
    expect(mockPatch).toHaveBeenCalledTimes(2);
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });

  it('bez onUserUpdate (mobilný formulár ho zatiaľ nedostáva, nález 413) chyba ukáže oznámenie a úspech nespadne', async () => {
    mockPatch
      .mockRejectedValueOnce(chybaSiete())
      .mockResolvedValueOnce({ data: { user: { ...pouzivatel, [p.polePrepinaca]: false } } });
    vykresli('sk');

    prepni('sk');
    await waitFor(() => expect(mockToastError).toHaveBeenCalledWith(p.zalozna(KATALOGY.sk)));

    prepni('sk');
    await waitFor(() => expect(mockPatch).toHaveBeenCalledTimes(2));
    expect(mockToastError).toHaveBeenCalledTimes(1);
  });
});

describe('prepínač „Skryť kontakt“ vo firemnom účte', () => {
  it.each(JAZYKY)('jazyk %s: výpadok siete ukáže záložnú hlášku o telefóne', async (jazyk) => {
    mockPatch.mockRejectedValueOnce(chybaSiete());
    vykresli(jazyk, <Polia accountType="business" />);

    fireEvent.click(screen.getByRole('switch', { name: KATALOGY[jazyk].profile.showContactPublic }));

    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    expect(mockToastError).toHaveBeenCalledWith(KATALOGY[jazyk].profile.phoneSaveFailed);
  });
});
