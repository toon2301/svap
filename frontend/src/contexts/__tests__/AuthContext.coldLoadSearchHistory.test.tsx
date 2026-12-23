import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { AuthProvider, __resetAuthBootstrapSnapshotForTests, useAuth } from '../AuthContext';
import { api, isTransientAuthFailureError } from '@/lib/api';
import { fetchCsrfToken, hasCsrfToken } from '@/utils/csrf';

const replace = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace }),
}));

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  endpoints: { auth: { me: '/auth/me/', login: '/auth/login/', logout: '/auth/logout/' } },
  invalidateSession: jest.fn(),
  isTransientAuthFailureError: jest.fn(() => false),
  setMayHaveRefreshCookie: jest.fn(),
}));

jest.mock('@/utils/csrf', () => ({
  fetchCsrfToken: jest.fn(),
  hasCsrfToken: jest.fn(),
}));

jest.mock('@/utils/auth', () => ({ clearAuthState: jest.fn() }));

const get = api.get as jest.Mock;
const post = api.post as jest.Mock;
const isTransient = isTransientAuthFailureError as jest.Mock;

const user = { id: 71, email: 'historia@example.test', is_verified: true };
const HISTORIA = JSON.stringify([{ users: [{ id: 9, display_name: 'Iný používateľ' }], skills: [] }]);

/** Zodpovedá kľúčom, ktoré spravuje `recentSearchStorage` (história hľadaní jednotlivých účtov). */
function kluceHistorie(): string[] {
  return Object.keys(localStorage)
    .filter((kluc) => kluc === 'searchRecentResults' || kluc.startsWith('searchRecentResults_'))
    .sort();
}

/** Pozostatok z predchádzajúcich relácií: dva účty, starý kľúč bez prípony a nesúvisiace kľúče. */
function zasejPozostatok() {
  localStorage.setItem('searchRecentResults_5', HISTORIA);
  localStorage.setItem('searchRecentResults_71', HISTORIA);
  localStorage.setItem('searchRecentResults', HISTORIA);
  localStorage.setItem('activeModule', 'home');
  localStorage.setItem('appLocale', 'sk');
}

const VSETKY_KLUCE = ['searchRecentResults', 'searchRecentResults_5', 'searchRecentResults_71'];

/**
 * Pri chybe, ktorú treba zopakovať, začiatočné načítanie zopáli /me trikrát (čakania 500 a 1000 ms),
 * kým sa skončí. Negatívne tvrdenie („história ostala“) sa smie overiť až po konci tejto slučky,
 * inak by test prešiel len preto, že sa mazanie ešte nestihlo. Preto dlhší limit než predvolená 1 s.
 */
const PO_OPAKOVANIACH = { timeout: 5000 };
const POKUSOV_ZAVEDENIA = 3;

/** Počká na koniec začiatočného načítania: `isLoading` sa vypne až po poslednom pokuse. */
async function pockajNaKoniecNacitania() {
  await waitFor(
    () => expect(screen.getByTestId('identita')).not.toHaveTextContent('nacitava'),
    PO_OPAKOVANIACH,
  );
}

/** Nechá riadiť, kedy sa zamokovaná požiadavka skončí, aby boli kontroly poradia deterministické. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((finish, fail) => {
    resolve = finish;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function Ovladanie() {
  const { user: aktualny, isLoading, login, logout, refreshUser } = useAuth();

  return (
    <>
      <span data-testid="identita">{isLoading ? 'nacitava' : aktualny?.email ?? 'anonym'}</span>
      <button onClick={() => void login(user.email, 'heslo-na-test').catch(() => undefined)}>Prihlasit</button>
      <button onClick={logout}>Odhlasit</button>
      <button onClick={() => void refreshUser({ force: true })}>Obnovit</button>
    </>
  );
}

function pripoj() {
  return render(
    <AuthProvider>
      <Ovladanie />
    </AuthProvider>,
  );
}

describe('AuthContext: história hľadaní pri strate prihlásenia (nález 461)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetAuthBootstrapSnapshotForTests();
    localStorage.clear();
    sessionStorage.clear();
    get.mockRejectedValue({ response: { status: 401 } });
    post.mockResolvedValue({ status: 200, data: {} });
    (fetchCsrfToken as jest.Mock).mockResolvedValue(undefined);
    (hasCsrfToken as jest.Mock).mockReturnValue(true);
    isTransient.mockReturnValue(false);
  });

  describe('prihlásenie je stratené', () => {
    it('zmaže históriu všetkých účtov, keď udalosť neplatnej relácie príde pri neznámom účte', async () => {
      // Studený štart: /me ešte beží, účet sa nepozná, takže sa nedá mazať len „svoj“ kľúč.
      get.mockImplementation(() => new Promise(() => undefined));
      zasejPozostatok();
      pripoj();
      expect(screen.getByTestId('identita')).toHaveTextContent('nacitava');
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);

      act(() => {
        window.dispatchEvent(new Event('auth:session-invalid'));
      });

      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      expect(kluceHistorie()).toEqual([]);
      expect(localStorage.getItem('activeModule')).toBe('home');
      expect(localStorage.getItem('appLocale')).toBe('sk');
    });

    it('zmaže históriu všetkých účtov aj pri známom účte (zneplatnenie za behu)', async () => {
      get.mockResolvedValueOnce({ status: 200, data: user });
      zasejPozostatok();
      pripoj();
      await screen.findByText(user.email);

      act(() => {
        window.dispatchEvent(new Event('auth:session-invalid'));
      });

      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      expect(kluceHistorie()).toEqual([]);
      expect(localStorage.getItem('activeModule')).toBe('home');
    });

    it('zmaže históriu všetkých účtov, keď /me vráti 401 (bez udalosti neplatnej relácie)', async () => {
      get.mockRejectedValue({ response: { status: 401 } });
      zasejPozostatok();
      pripoj();

      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      expect(get).toHaveBeenCalledTimes(1);
      expect(kluceHistorie()).toEqual([]);
      expect(localStorage.getItem('activeModule')).toBe('home');
      expect(localStorage.getItem('appLocale')).toBe('sk');
    });

    it('zmaže históriu všetkých účtov aj pri opätovnom overení, keď /me vráti 401 už prihlásenému účtu', async () => {
      get.mockResolvedValueOnce({ status: 200, data: user });
      pripoj();
      await screen.findByText(user.email);
      zasejPozostatok();
      get.mockRejectedValueOnce({ response: { status: 401 } });

      fireEvent.click(screen.getByRole('button', { name: 'Obnovit' }));

      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      expect(kluceHistorie()).toEqual([]);
    });

    it('zmaže históriu aj vtedy, keď /me vráti 401 hneď po prihlásení (prihlásenie sa nepodarilo)', async () => {
      pripoj();
      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      zasejPozostatok();
      get.mockRejectedValueOnce({ response: { status: 401 } });

      fireEvent.click(screen.getByRole('button', { name: 'Prihlasit' }));

      await waitFor(() => expect(kluceHistorie()).toEqual([]));
      expect(screen.getByTestId('identita')).toHaveTextContent('anonym');
    });
  });

  describe('dočasný výpadok alebo platné prihlásenie', () => {
    it('nezmaže históriu pri výpadku siete (chyba bez stavu) ani po všetkých pokusoch o načítanie', async () => {
      get.mockRejectedValue(new Error('sieť je nedostupná'));
      zasejPozostatok();
      pripoj();

      await pockajNaKoniecNacitania();
      expect(get).toHaveBeenCalledTimes(POKUSOV_ZAVEDENIA);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('nezmaže históriu, keď chybu označí kontrola prechodného zlyhania obnovy (aj so stavom 401)', async () => {
      // Prechodnosť sa rozhoduje podľa konkrétnej chyby, nie globálne pre celý test.
      const oznacena = { response: { status: 401 } };
      isTransient.mockImplementation((chyba: unknown) => chyba === oznacena);
      get.mockRejectedValue(oznacena);
      zasejPozostatok();
      pripoj();

      await pockajNaKoniecNacitania();
      expect(isTransient).toHaveBeenCalledWith(oznacena);
      expect(get).toHaveBeenCalledTimes(POKUSOV_ZAVEDENIA);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('nezmaže históriu pri chybe servera 503 ani po všetkých pokusoch o načítanie', async () => {
      get.mockRejectedValue({ response: { status: 503 } });
      zasejPozostatok();
      pripoj();

      await pockajNaKoniecNacitania();
      expect(get).toHaveBeenCalledTimes(POKUSOV_ZAVEDENIA);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it.each([
      ['príliš veľa požiadaviek 429', 429],
      ['zákaz 403', 403],
      ['nenájdené 404', 404],
    ])('nezmaže históriu pri odpovedi: %s', async (_nazov, stav) => {
      get.mockRejectedValue({ response: { status: stav } });
      zasejPozostatok();
      pripoj();

      await pockajNaKoniecNacitania();
      expect(get).toHaveBeenCalledTimes(1);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('nezmaže históriu, keď /me vráti 200 bez údajov o účte', async () => {
      get.mockResolvedValue({ status: 200, data: null });
      zasejPozostatok();
      pripoj();

      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      expect(get).toHaveBeenCalledTimes(1);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('nezmaže históriu pri platnom prihlásení ani históriu iných účtov', async () => {
      get.mockResolvedValue({ status: 200, data: user });
      zasejPozostatok();
      pripoj();

      await screen.findByText(user.email);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('nezmaže históriu pri dočasnej chybe, keď je účet už prihlásený', async () => {
      get.mockResolvedValueOnce({ status: 200, data: user });
      pripoj();
      await screen.findByText(user.email);
      zasejPozostatok();
      get.mockRejectedValueOnce({ response: { status: 503 } });

      fireEvent.click(screen.getByRole('button', { name: 'Obnovit' }));

      await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
      expect(screen.getByTestId('identita')).toHaveTextContent(user.email);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('nezmaže históriu, keď po prihlásení zlyhá overenie /me výpadkom siete', async () => {
      pripoj();
      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      zasejPozostatok();
      get.mockRejectedValueOnce(new Error('sieť je nedostupná'));

      fireEvent.click(screen.getByRole('button', { name: 'Prihlasit' }));

      await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.getByTestId('identita')).toHaveTextContent('anonym');
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });

    it('starú odpoveď 401 po novšom úspešnom overení ignoruje a históriu nemaže', async () => {
      get.mockResolvedValueOnce({ status: 200, data: user });
      pripoj();
      await screen.findByText(user.email);
      zasejPozostatok();
      const stara = deferred<unknown>();
      const nova = deferred<unknown>();
      get.mockImplementationOnce(() => stara.promise);
      get.mockImplementationOnce(() => nova.promise);

      fireEvent.click(screen.getByRole('button', { name: 'Obnovit' }));
      fireEvent.click(screen.getByRole('button', { name: 'Obnovit' }));
      await waitFor(() => expect(get).toHaveBeenCalledTimes(3));

      await act(async () => {
        nova.resolve({ status: 200, data: user });
        await nova.promise;
      });
      await act(async () => {
        stara.reject({ response: { status: 401 } });
        await stara.promise.catch(() => undefined);
      });

      expect(screen.getByTestId('identita')).toHaveTextContent(user.email);
      expect(kluceHistorie()).toEqual(VSETKY_KLUCE);
    });
  });

  describe('odhlásenie používateľom', () => {
    it('zmaže len históriu odhlasovaného účtu, história iných účtov ostane (správanie sa nemení)', async () => {
      get.mockResolvedValueOnce({ status: 200, data: user });
      zasejPozostatok();
      pripoj();
      await screen.findByText(user.email);

      fireEvent.click(screen.getByRole('button', { name: 'Odhlasit' }));

      await waitFor(() => expect(localStorage.getItem('searchRecentResults_71')).toBeNull());
      expect(kluceHistorie()).toEqual(['searchRecentResults', 'searchRecentResults_5']);
    });

    it('udalosť neplatnej relácie počas odhlasovania nezmaže históriu iných účtov', async () => {
      get.mockResolvedValueOnce({ status: 200, data: user });
      zasejPozostatok();
      pripoj();
      await screen.findByText(user.email);
      const odhlasenie = deferred<unknown>();
      post.mockImplementationOnce(() => odhlasenie.promise);

      fireEvent.click(screen.getByRole('button', { name: 'Odhlasit' }));
      await waitFor(() => expect(post).toHaveBeenCalled());
      act(() => {
        window.dispatchEvent(new Event('auth:session-invalid'));
      });

      // Odhlasovanie ešte beží: obsluha neplatnej relácie sa preskočí a nemaže nič navyše.
      expect(kluceHistorie()).toEqual(['searchRecentResults', 'searchRecentResults_5']);

      await act(async () => {
        odhlasenie.resolve({ status: 200, data: {} });
        await odhlasenie.promise;
      });
      await waitFor(() => expect(screen.getByTestId('identita')).toHaveTextContent('anonym'));
      expect(kluceHistorie()).toEqual(['searchRecentResults', 'searchRecentResults_5']);
    });
  });
});
