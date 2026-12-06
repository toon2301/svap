/**
 * Zmazanie účtu: chyba hesla sa pozná podľa kódu, nie podľa stavu 403 (nález 406).
 *
 * Server posiela pri zlom alebo prázdnom hesle 403 s kódom `account_password_wrong`. Iné 403 (chýbajúci ochranný token
 * CSRF s telom ako čistý text, zakázaný prístup bez kódu) nie je chyba hesla: používateľ nemá dostať zavádzajúce
 * „Nesprávne heslo“ a meniť heslo zbytočne, ale všeobecnú hlášku, že sa účet nepodarilo zmazať. Test beží so skutočným
 * `LanguageProvider` a uloženým jazykom, ako v prehliadači; `api.post`, `react-hot-toast` a prihlásenie sa mockujú.
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import en from '../../../../../../messages/en.json';
import sk from '../../../../../../messages/sk.json';
import type { User } from '@/types';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import DeleteAccountSection from '../DeleteAccountSection';

jest.unmock('@/contexts/LanguageContext');

const postMock = jest.fn();
const logoutMock = jest.fn();

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => postMock(...args) },
  endpoints: { auth: { deleteAccount: '/auth/account/', requestAccountDeletion: '/auth/request-account-deletion/' } },
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ logout: logoutMock }),
}));

type Katalog = {
  deleteAccount: {
    button: string;
    confirmButton: string;
    sendEmailButton: string;
    wrongPassword: string;
    errorToast: string;
    deletedToast: string;
    passwordRequired: string;
    emailSentTitle: string;
  };
};
const KATALOGY = { sk, en } as unknown as Record<'sk' | 'en', Katalog>;
const JAZYKY = Object.keys(KATALOGY) as Array<keyof typeof KATALOGY>;

const pouzivatel: User = {
  id: 7,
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
  has_password: true,
};

/** Chyba v tvare axiosu: stav a telo odpovede (telo môže byť objekt aj čistý text). */
function chybaServera(status: number, data: unknown) {
  return { response: { status, data } };
}

/** Vykreslí sekciu pod skutočným poskytovateľom jazyka s uloženým jazykom. */
function vykresli(jazyk: keyof typeof KATALOGY, uzivatel: User = pouzivatel) {
  localStorage.setItem('appLocale', jazyk);
  // Čerstvý odhad krajiny, aby provider nevolal sieť.
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  render(
    <LanguageProvider>
      <DeleteAccountSection user={uzivatel} />
    </LanguageProvider>,
  );
}

/** Otvorí okno na zmazanie účtu a vráti pole s heslom (okno je v portáli). */
function otvorOkno(jazyk: keyof typeof KATALOGY): HTMLInputElement | null {
  fireEvent.click(screen.getByRole('button', { name: KATALOGY[jazyk].deleteAccount.button }));
  return document.querySelector('input[type="password"]');
}

/** Zadá heslo (ak je pole) a stlačí potvrdzovacie tlačidlo v okne. */
async function potvrd(jazyk: keyof typeof KATALOGY, heslo: string | null, tlacidlo: 'confirmButton' | 'sendEmailButton' = 'confirmButton') {
  const pole = document.querySelector('input[type="password"]') as HTMLInputElement | null;
  if (pole && heslo !== null) fireEvent.change(pole, { target: { value: heslo } });
  // Pri účte bez hesla má tlačidlo v okne rovnaký názov ako tlačidlo, ktoré okno otvára; okno je v portáli na konci
  // dokumentu, takže je to posledné zo zhodných tlačidiel.
  const tlacidla = screen.getAllByRole('button', { name: KATALOGY[jazyk].deleteAccount[tlacidlo] });
  await act(async () => {
    fireEvent.click(tlacidla[tlacidla.length - 1]);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  postMock.mockReset();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('DeleteAccountSection: zlé heslo sa pozná podľa kódu `account_password_wrong` (nález 406)', () => {
  it.each(JAZYKY)('jazyk %s: 403 s kódom zlého hesla ukáže v okne hlášku o hesle, okno ostane otvorené a nič sa nezmaže', async (jazyk) => {
    postMock.mockRejectedValue(chybaServera(403, { error: 'Nesprávne heslo.', error_code: 'account_password_wrong' }));
    vykresli(jazyk);
    otvorOkno(jazyk);

    await potvrd(jazyk, 'zle-heslo');

    expect(screen.getByText(KATALOGY[jazyk].deleteAccount.wrongPassword)).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(logoutMock).not.toHaveBeenCalled();
    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith('/auth/account/', { password: 'zle-heslo' });
    expect(document.querySelector('input[type="password"]')).toBeInTheDocument();
  });

  it.each(JAZYKY)('jazyk %s: 403 s telom ako čistý text (chýbajúci token CSRF) ukáže všeobecnú hlášku a nie hlášku o hesle', async (jazyk) => {
    postMock.mockRejectedValue(chybaServera(403, 'CSRF token missing'));
    vykresli(jazyk);
    otvorOkno(jazyk);

    await potvrd(jazyk, 'spravne-heslo');

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].deleteAccount.errorToast);
    expect(screen.queryByText(KATALOGY[jazyk].deleteAccount.wrongPassword)).not.toBeInTheDocument();
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it.each(JAZYKY)('jazyk %s: 403 bez kódu (zakázaný prístup) ukáže všeobecnú hlášku', async (jazyk) => {
    postMock.mockRejectedValue(chybaServera(403, { code: 'FORBIDDEN', message: 'Prístup zamietnutý' }));
    vykresli(jazyk);
    otvorOkno(jazyk);

    await potvrd(jazyk, 'spravne-heslo');

    expect(toast.error).toHaveBeenCalledWith(KATALOGY[jazyk].deleteAccount.errorToast);
    expect(screen.queryByText(KATALOGY[jazyk].deleteAccount.wrongPassword)).not.toBeInTheDocument();
  });

  it('403 s iným kódom ako zlé heslo ukáže všeobecnú hlášku', async () => {
    postMock.mockRejectedValue(chybaServera(403, { error: 'Zakázané', error_code: 'forbidden' }));
    vykresli('sk');
    otvorOkno('sk');

    await potvrd('sk', 'spravne-heslo');

    expect(toast.error).toHaveBeenCalledWith(sk.deleteAccount.errorToast);
    expect(screen.queryByText(sk.deleteAccount.wrongPassword)).not.toBeInTheDocument();
  });

  it.each([
    ['chyba servera 500', chybaServera(500, { error: 'Chyba servera' })],
    ['výpadok siete (bez odpovede)', new Error('Network Error')],
    ['odpoveď 400 bez kódu', chybaServera(400, { error: 'Neplatná požiadavka' })],
  ])('%s ukáže všeobecnú hlášku', async (_nazov, chyba) => {
    postMock.mockRejectedValue(chyba);
    vykresli('sk');
    otvorOkno('sk');

    await potvrd('sk', 'spravne-heslo');

    expect(toast.error).toHaveBeenCalledWith(sk.deleteAccount.errorToast);
    expect(screen.queryByText(sk.deleteAccount.wrongPassword)).not.toBeInTheDocument();
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it('účet bez hesla: 403 ukáže všeobecnú hlášku (vetva bez hesla sa nemení)', async () => {
    postMock.mockRejectedValue(chybaServera(403, { error: 'Nesprávne heslo.', error_code: 'account_password_wrong' }));
    vykresli('sk', { ...pouzivatel, has_password: false });
    otvorOkno('sk');

    await potvrd('sk', null, 'sendEmailButton');

    expect(postMock).toHaveBeenCalledWith('/auth/request-account-deletion/', {});
    expect(toast.error).toHaveBeenCalledWith(sk.deleteAccount.errorToast);
    expect(screen.queryByText(sk.deleteAccount.wrongPassword)).not.toBeInTheDocument();
  });

  it('účet bez hesla: úspech ukáže, že e-mail bol odoslaný (nezmenené správanie)', async () => {
    postMock.mockResolvedValue({ data: {} });
    vykresli('sk', { ...pouzivatel, has_password: false });
    otvorOkno('sk');

    await potvrd('sk', null, 'sendEmailButton');

    expect(screen.getByText(sk.deleteAccount.emailSentTitle)).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('DeleteAccountSection: ostatné správanie sa nemení', () => {
  it.each(JAZYKY)('jazyk %s: úspešné zmazanie ukáže oznámenie a odhlási', async (jazyk) => {
    postMock.mockResolvedValue({ data: {} });
    vykresli(jazyk);
    otvorOkno(jazyk);

    await potvrd(jazyk, 'spravne-heslo');

    expect(toast.success).toHaveBeenCalledWith(KATALOGY[jazyk].deleteAccount.deletedToast);
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('prázdne heslo sa zachytí pred odoslaním', async () => {
    vykresli('sk');
    otvorOkno('sk');

    await potvrd('sk', '   ');

    expect(screen.getByText(sk.deleteAccount.passwordRequired)).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('po chybe sa tlačidlo odblokuje a dá sa odoslať znova', async () => {
    postMock.mockRejectedValueOnce(chybaServera(403, 'CSRF token missing')).mockResolvedValueOnce({ data: {} });
    vykresli('sk');
    otvorOkno('sk');

    await potvrd('sk', 'spravne-heslo');
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: sk.deleteAccount.confirmButton })).toBeEnabled();

    await potvrd('sk', null);

    expect(postMock).toHaveBeenCalledTimes(2);
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('po zlom hesle sa chyba skryje pri písaní a opravené heslo sa odošle', async () => {
    postMock
      .mockRejectedValueOnce(chybaServera(403, { error: 'Nesprávne heslo.', error_code: 'account_password_wrong' }))
      .mockResolvedValueOnce({ data: {} });
    vykresli('sk');
    otvorOkno('sk');

    await potvrd('sk', 'zle-heslo');
    expect(screen.getByText(sk.deleteAccount.wrongPassword)).toBeInTheDocument();

    const pole = document.querySelector('input[type="password"]') as HTMLInputElement;
    fireEvent.change(pole, { target: { value: 'spravne-heslo' } });
    expect(screen.queryByText(sk.deleteAccount.wrongPassword)).not.toBeInTheDocument();

    await potvrd('sk', null);

    expect(postMock).toHaveBeenLastCalledWith('/auth/account/', { password: 'spravne-heslo' });
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
