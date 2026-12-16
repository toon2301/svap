/**
 * Zoznam lajkujúcich pre ponuku, portfólio a profil (nález 262, krok A1) pod skutočným `LanguageProvider` a so skutočným
 * `likersApi` (mockuje sa len sieťový klient). Overuje sa: tri adresy a stránkovanie, ľudia presne v poradí zo servera,
 * veta „Zoznam lajkujúcich nie je dostupný.“ (R56) pri 404 aj pri prázdnej odpovedi s lajkmi na karte, chyba načítania
 * pri 401, 5xx a výpadku siete, tiché zlyhanie „Zobraziť ďalšie“, preklik na profil cez `onOpenProfile` a nezmenené
 * správanie Nástenky. Globálny mock jazyka v `jest.setup.js` vracia vždy slovenský záložný text, takže by neodhalil
 * chýbajúci kľúč prekladu (veta R56 nemala kľúč v žiadnom jazyku), preto texty v slovenčine aj angličtine číta skutočný
 * poskytovateľ a očakávané znenia sú zapísané výslovne.
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedLikersDialog from '../FeedLikersDialog';
import type { LikersSource } from '../../likers/likersApi';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

const mockGet = jest.fn();

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: {
    feed: {
      postLikers: (id: number) => `/auth/feed/posts/${id}/likes/`,
      postCommentLikers: (postId: number, commentId: number) =>
        `/auth/feed/posts/${postId}/comments/${commentId}/likes/`,
    },
  },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

type Jazyk = 'sk' | 'en';

/** Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu. */
const TEXTY: Record<Jazyk, { skryty: string; prazdny: string; chyba: string; nadpis: string }> = {
  sk: {
    skryty: 'Zoznam lajkujúcich nie je dostupný.',
    prazdny: 'Zatiaľ nikto.',
    chyba: 'Zoznam sa nepodarilo načítať.',
    nadpis: 'Páči sa im to',
  },
  en: {
    skryty: 'The list of people who liked this is not available.',
    prazdny: 'Nobody yet.',
    chyba: 'The list could not be loaded.',
    nadpis: 'Liked by',
  },
};

const PONUKA: LikersSource = { kind: 'offer', id: 5 };

function liker(id: number, meno: string, slug: string | null = `u${id}`) {
  return { id, display_name: meno, slug, user_type: 'individual', avatar_url: null };
}

function stranka(ludia: ReturnType<typeof liker>[], next: string | null = null) {
  return { data: { results: ludia, next, previous: null } };
}

/** Čaká na načítanie a vráti poradie ľudí v zozname (podľa `feed-liker-<id>`). */
function poradieIdeciek(): number[] {
  return screen.queryAllByTestId(/^feed-liker-\d+$/).map((el) => Number(el.getAttribute('data-testid')?.split('-').pop()));
}

type DialogProps = Partial<React.ComponentProps<typeof FeedLikersDialog>>;

/** Vykreslí skutočný dialóg pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function otvor(jazyk: Jazyk, props: DialogProps = {}) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const onClose = jest.fn();
  const vykresli = (nove: DialogProps) => (
    <LanguageProvider>
      <FeedLikersDialog open onClose={onClose} source={PONUKA} {...(nove as object)} />
    </LanguageProvider>
  );
  const vysledok = render(vykresli(props));
  return { ...vysledok, onClose, prekresli: (nove: DialogProps) => vysledok.rerender(vykresli(nove)) };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe('FeedLikersDialog: zdroje ponuka, portfólio a profil (nález 262, krok A1)', () => {
  it.each<[string, LikersSource, string]>([
    ['ponuka a dopyt', { kind: 'offer', id: 5 }, '/auth/skills/5/likes/?page_size=20'],
    ['položka portfólia', { kind: 'portfolio', id: 7 }, '/auth/portfolio/7/likes/?page_size=20'],
    ['profil', { kind: 'profile', id: 9 }, '/auth/dashboard/users/9/profile/likes/?page_size=20'],
  ])('%s načíta zoznam zo svojej adresy a ukáže ľudí v poradí zo servera', async (_nazov, zdroj, adresa) => {
    mockGet.mockResolvedValue(stranka([liker(30, 'Tretia'), liker(10, 'Prvá'), liker(20, 'Druhá')]));

    otvor('sk', { source: zdroj });

    expect(await screen.findByText('Tretia')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith(adresa);
    expect(poradieIdeciek()).toEqual([30, 10, 20]);
  });

  it('nadpis dialógu je v jazyku rozhrania', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));

    otvor('en');

    expect(await screen.findByRole('heading', { name: TEXTY.en.nadpis })).toBeInTheDocument();
  });

  it('tlačidlo „Zobraziť ďalšie“ načíta ďalšiu stránku z relatívnej adresy kurzora a po poslednej zmizne', async () => {
    mockGet
      .mockResolvedValueOnce(
        stranka([liker(1, 'Jana'), liker(2, 'Peter')], 'http://localhost/api/auth/skills/5/likes/?cursor=abc&page_size=20'),
      )
      .mockResolvedValueOnce(stranka([liker(2, 'Peter'), liker(3, 'Zuzana')]));

    otvor('sk');
    await screen.findByText('Jana');

    await userEvent.click(screen.getByTestId('feed-likers-load-more'));

    expect(await screen.findByText('Zuzana')).toBeInTheDocument();
    expect(mockGet).toHaveBeenLastCalledWith('/auth/skills/5/likes/?cursor=abc&page_size=20');
    // Človek z oboch stránok sa ukáže raz a poradie ostáva zo servera.
    expect(poradieIdeciek()).toEqual([1, 2, 3]);
    await waitFor(() => expect(screen.queryByTestId('feed-likers-load-more')).not.toBeInTheDocument());
  });

  it('chyba pri „Zobraziť ďalšie“ je tichá: zoznam ostane a tlačidlo sa dá skúsiť znova', async () => {
    mockGet
      .mockResolvedValueOnce(stranka([liker(1, 'Jana')], 'http://localhost/api/auth/skills/5/likes/?cursor=abc'))
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValueOnce(stranka([liker(2, 'Peter')]));

    otvor('sk');
    await screen.findByText('Jana');

    await userEvent.click(screen.getByTestId('feed-likers-load-more'));

    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Jana')).toBeInTheDocument();
    expect(screen.queryByText(TEXTY.sk.chyba)).not.toBeInTheDocument();
    expect(screen.queryByTestId('feed-likers-unavailable')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('feed-likers-load-more')).toBeEnabled());

    await userEvent.click(screen.getByTestId('feed-likers-load-more'));

    expect(await screen.findByText('Peter')).toBeInTheDocument();
  });

  it('nové vykreslenie s novým objektom source a rovnakým druhom a id nenačíta zoznam znova', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));

    const { prekresli } = otvor('sk', { source: { kind: 'offer', id: 5 } });
    await screen.findByText('Jana');

    prekresli({ source: { kind: 'offer', id: 5 } });
    prekresli({ source: { kind: 'offer', id: 5 }, expectedCount: 4 });

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Jana')).toBeInTheDocument();
  });

  it('iné id zdroja načíta zoznam znova z novej adresy', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));

    const { prekresli } = otvor('sk', { source: { kind: 'offer', id: 5 } });
    await screen.findByText('Jana');

    prekresli({ source: { kind: 'offer', id: 6 } });

    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
    expect(mockGet).toHaveBeenLastCalledWith('/auth/skills/6/likes/?page_size=20');
  });
});

describe.each<Jazyk>(['sk', 'en'])('FeedLikersDialog: skrytý zoznam a chyby, jazyk %s (R56)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it('404 ukáže vetu o nedostupnom zozname, nie „Zatiaľ nikto.“ a nikoho z ľudí', async () => {
    mockGet.mockRejectedValue({ response: { status: 404, data: { error: 'Ponuka nebola najdena' } } });

    otvor(jazyk, { expectedCount: 3 });

    expect(await screen.findByText(texty.skryty)).toBeInTheDocument();
    expect(screen.getByTestId('feed-likers-unavailable')).toHaveTextContent(texty.skryty);
    expect(screen.queryByText(texty.prazdny)).not.toBeInTheDocument();
    expect(screen.queryByText(texty.chyba)).not.toBeInTheDocument();
    expect(poradieIdeciek()).toEqual([]);
  });

  it('404 ukáže vetu o nedostupnom zozname aj bez počtu lajkov z karty', async () => {
    mockGet.mockRejectedValue({ response: { status: 404 } });

    otvor(jazyk);

    expect(await screen.findByText(texty.skryty)).toBeInTheDocument();
  });

  it('prázdna odpoveď pri lajkoch na karte znamená, že všetci lajkujúci sú skrytí: veta o nedostupnom zozname', async () => {
    mockGet.mockResolvedValue(stranka([]));

    otvor(jazyk, { expectedCount: 2 });

    expect(await screen.findByText(texty.skryty)).toBeInTheDocument();
    expect(screen.queryByText(texty.prazdny)).not.toBeInTheDocument();
  });

  it.each<[string, number | undefined]>([
    ['pri nule lajkov na karte', 0],
    ['bez počtu lajkov z karty', undefined],
    ['pri neplatnom počte z karty', Number.NaN],
    ['pri zápornom počte z karty', -1],
  ])('prázdna odpoveď %s ukáže „Zatiaľ nikto.“', async (_nazov, pocet) => {
    mockGet.mockResolvedValue(stranka([]));

    otvor(jazyk, { expectedCount: pocet });

    expect(await screen.findByText(texty.prazdny)).toBeInTheDocument();
    expect(screen.getByTestId('feed-likers-empty')).toBeInTheDocument();
    expect(screen.queryByText(texty.skryty)).not.toBeInTheDocument();
  });

  it('niekto z lajkujúcich je viditeľný: ukáže sa zoznam, nie veta o nedostupnom zozname', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));

    otvor(jazyk, { expectedCount: 3 });

    expect(await screen.findByText('Jana')).toBeInTheDocument();
    expect(screen.queryByText(texty.skryty)).not.toBeInTheDocument();
  });

  it.each<[string, unknown]>([
    ['401 pri neplatnej relácii', { response: { status: 401, data: { error: 'Neprihlásený' } } }],
    ['500 zo servera', { response: { status: 500 } }],
    ['429 pri obmedzení počtu požiadaviek', { response: { status: 429 } }],
    ['výpadok siete bez odpovede', { isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' }],
  ])('%s ukáže chybu načítania, nie vetu o nedostupnom zozname', async (_nazov, chyba) => {
    mockGet.mockRejectedValue(chyba);

    otvor(jazyk, { expectedCount: 3 });

    expect(await screen.findByText(texty.chyba)).toBeInTheDocument();
    expect(screen.queryByText(texty.skryty)).not.toBeInTheDocument();
    expect(screen.queryByText(texty.prazdny)).not.toBeInTheDocument();
  });

  it('neplatné id zdroja nevolá server a ukáže chybu načítania', async () => {
    otvor(jazyk, { source: { kind: 'offer', id: 0 } });

    expect(await screen.findByText(texty.chyba)).toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });
});

describe('FeedLikersDialog: preklik na profil (nález 262, krok A1)', () => {
  it('s onOpenProfile zavolá ho s identifikátorom, dialóg zavrie a okennú udalosť nepošle', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana', 'jana'), liker(2, 'Peter', null)]));
    const onOpenProfile = jest.fn();
    const udalosti: Event[] = [];
    const posluchac = (e: Event) => udalosti.push(e);
    window.addEventListener('goToUserProfile', posluchac);

    try {
      const { onClose } = otvor('sk', { onOpenProfile });
      await screen.findByText('Jana');

      await userEvent.click(screen.getByTestId('feed-liker-1'));

      expect(onOpenProfile).toHaveBeenCalledTimes(1);
      expect(onOpenProfile).toHaveBeenCalledWith('jana');
      expect(onClose).toHaveBeenCalled();
      expect(udalosti).toHaveLength(0);
    } finally {
      window.removeEventListener('goToUserProfile', posluchac);
    }
  });

  it('človek bez slugu sa otvorí podľa id', async () => {
    mockGet.mockResolvedValue(stranka([liker(2, 'Peter', null)]));
    const onOpenProfile = jest.fn();

    otvor('sk', { onOpenProfile });
    await screen.findByText('Peter');

    await userEvent.click(screen.getByTestId('feed-liker-2'));

    expect(onOpenProfile).toHaveBeenCalledWith('2');
  });

  it('bez onOpenProfile pošle okennú udalosť goToUserProfile ako doteraz (dashboard)', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana', 'jana')]));
    const udalosti: CustomEvent[] = [];
    const posluchac = (e: Event) => udalosti.push(e as CustomEvent);
    window.addEventListener('goToUserProfile', posluchac);

    try {
      const { onClose } = otvor('sk');
      await screen.findByText('Jana');

      await userEvent.click(screen.getByTestId('feed-liker-1'));

      expect(udalosti).toHaveLength(1);
      expect(udalosti[0].detail).toMatchObject({ identifier: 'jana' });
      expect(onClose).toHaveBeenCalled();
    } finally {
      window.removeEventListener('goToUserProfile', posluchac);
    }
  });

  it('bez onOpenProfile si pred odchodom uloží stav Nástenky pre návrat ako ostatné miesta (nález 256)', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana', 'jana')]));
    const zachytenia: CustomEvent[] = [];
    const posluchac = (e: Event) => zachytenia.push(e as CustomEvent);
    window.addEventListener('feed-return-capture', posluchac);

    try {
      otvor('sk');
      await screen.findByText('Jana');

      await userEvent.click(screen.getByTestId('feed-liker-1'));

      // Predtým dialóg posielal len `goToUserProfile` priamo – stav Nástenky na návrat (nutný pre Domov aj
      // Späť po vstupe z lajkujúcich) sa vôbec neuložil.
      expect(zachytenia).toHaveLength(1);
      expect(zachytenia[0].detail).toMatchObject({ entry: 'other-profile' });
    } finally {
      window.removeEventListener('feed-return-capture', posluchac);
    }
  });
});

describe('FeedLikersDialog: Nástenka ostáva bez zmeny (nález 262, krok A1)', () => {
  it('príspevok číta zoznam zo svojej adresy a 404 ukáže chybu načítania, nie vetu o nedostupnom zozname', async () => {
    mockGet.mockRejectedValue({ response: { status: 404 } });

    otvor('sk', { source: undefined, postId: 11 } as DialogProps);

    expect(await screen.findByText(TEXTY.sk.chyba)).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/feed/posts/11/likes/?page_size=20');
    expect(screen.queryByText(TEXTY.sk.skryty)).not.toBeInTheDocument();
  });

  it('komentár číta zoznam zo svojej adresy', async () => {
    mockGet.mockResolvedValue(stranka([liker(1, 'Jana')]));

    otvor('sk', { source: undefined, postId: 11, commentId: 4 } as DialogProps);

    expect(await screen.findByText('Jana')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/feed/posts/11/comments/4/likes/?page_size=20');
  });

  it('prázdna odpoveď s počtom lajkov z karty ukáže vetu o nedostupnom zozname aj pri Nástenke', async () => {
    mockGet.mockResolvedValue(stranka([]));

    otvor('sk', { source: undefined, postId: 11, expectedCount: 2 } as DialogProps);

    expect(await screen.findByText(TEXTY.sk.skryty)).toBeInTheDocument();
  });

  it('zatvorený dialóg nevolá server', () => {
    otvor('sk', { open: false });

    expect(mockGet).not.toHaveBeenCalled();
    expect(screen.queryByTestId('feed-likers-dialog')).not.toBeInTheDocument();
  });
});
