/**
 * Cudzí profil na mobile (nález 432, R129): bublinka zoznamu lajkujúcich má vlastný štvrtý stĺpec mriežky rovnako ako
 * menu na počítači (nález 429) a je rovnako vysoká a zaoblená ako ostatné tlačidlá v riadku (44 × 40 px, `rounded-2xl`).
 * Tlačidlo lajku je priamy prvok mriežky a vyplní zvyšok šírky. Pri nule lajkov bublinka nie je a mriežka ostane
 * trojstĺpcová. Skutočný `ProfileMobileView` pod skutočným `LanguageProvider` v šiestich jazykoch; očakávané znenia sú
 * zapísané výslovne. Jest nepočíta rozloženie, preto test porovnáva triedy, ktoré určujú rozmery a stĺpce; skutočné
 * rozmery sa merali v prehliadači (karta K88, časť 7). Správanie bublinky a tlačidla lajku (otvorenie zoznamu, prepnutie
 * lajku) overuje `ProfileMobileView.likersBubble.test.tsx`.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import type { User } from '@/types';
import ProfileMobileView from '../ProfileMobileView';
import { LanguageProvider } from '@/contexts/LanguageContext';

jest.unmock('@/contexts/LanguageContext');

jest.mock('../../ProfileEditFormMobile', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileOffersMobileSection', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfileFeedSection', () => ({ __esModule: true, default: () => null }));
jest.mock('../ProfilePortfolioSection', () => ({ __esModule: true, default: () => null }));

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: jest.fn() },
  endpoints: { feed: {} },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

type Jazyk = 'sk' | 'cs' | 'en' | 'pl' | 'de' | 'hu';

/** Názov bublinky (`feed.likersTitle`) a text tlačidla lajku profilu (`profile.likeProfile`) v každom jazyku. */
const TEXTY: Record<Jazyk, { bublinka: string; lajk: string }> = {
  sk: { bublinka: 'Páči sa im to', lajk: 'Páči sa mi profil' },
  cs: { bublinka: 'Líbí se jim to', lajk: 'Líbí se mi profil' },
  en: { bublinka: 'Liked by', lajk: 'Like profile' },
  pl: { bublinka: 'Polubili to', lajk: 'Polub profil' },
  de: { bublinka: 'Gefällt', lajk: 'Profil liken' },
  hu: { bublinka: 'Kedvelték', lajk: 'Profil kedvelése' },
};

const JAZYKY = Object.keys(TEXTY) as Jazyk[];

/** Štvorstĺpcová šablóna: tri rovnaké stĺpce a stĺpec bublinky (2,75 rem = 44 px) ako pri menu na počítači. */
const SABLONA_SO_STLPCOM_BUBLINKY = 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem]';

const baseUser = {
  id: 7,
  username: 'jana',
  email: 'j@example.com',
  first_name: 'Jana',
  last_name: 'Nováková',
  slug: 'jana',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 80,
} as User;

function vykresli(jazyk: Jazyk, pocetLajkov: number) {
  localStorage.setItem('appLocale', jazyk);
  const displayUser = { ...baseUser, profile_likes_count: pocetLajkov } as User;
  const props: ComponentProps<typeof ProfileMobileView> = {
    user: displayUser,
    displayUser,
    isEditMode: false,
    isUploading: false,
    onPhotoUpload: jest.fn(),
    onAvatarClick: jest.fn(),
    activeTab: 'offers',
    onChangeTab: jest.fn(),
    onTabsKeyDown: jest.fn(),
    onOpenAllWebsitesModal: jest.fn(),
    isOtherUserProfile: true,
    onToggleFavorite: jest.fn(),
    onToggleProfileLike: jest.fn(),
  };
  return render(
    <LanguageProvider>
      <ProfileMobileView {...props} />
    </LanguageProvider>,
  );
}

/** Mriežka s tlačidlami akcií cudzieho profilu: rodič tlačidla lajku. */
function mriezkaAkcii(jazyk: Jazyk, pocetLajkov: number) {
  const lajk = screen.getByRole('button', { name: `${TEXTY[jazyk].lajk} (${pocetLajkov})` });
  return { lajk, mriezka: lajk.parentElement as HTMLElement };
}

/** Triedy, ktoré určujú výšku, šírku a zaoblenie prvku; vykričník (`!`) sa pri tlačidle lajku odstráni. */
function rozmeryZTried(prvok: HTMLElement) {
  return Array.from(prvok.classList)
    .map((trieda) => trieda.replace(/^!/, ''))
    .filter((trieda) => /^(h|w|rounded)-/.test(trieda))
    .sort();
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each(JAZYKY)('Cudzí profil na mobile: bublinka lajkujúcich vo vlastnom stĺpci (%s)', (jazyk) => {
  it('bublinka je štvrté dieťa tej istej štvorstĺpcovej mriežky ako tlačidlo lajku', () => {
    vykresli(jazyk, 3);

    const bublinka = screen.getByRole('button', { name: `${TEXTY[jazyk].bublinka}: 3` });
    const { lajk, mriezka } = mriezkaAkcii(jazyk, 3);

    expect(mriezka.className).toContain(SABLONA_SO_STLPCOM_BUBLINKY);
    expect(mriezka.className).not.toContain('grid-cols-3');
    expect(mriezka.children).toHaveLength(4);
    expect(mriezka.children[2]).toBe(lajk);
    expect(mriezka.children[3]).toBe(bublinka);
  });

  it('bublinka má 44 × 40 px a zaoblenie ako ostatné tlačidlá riadku, tlačidlo lajku vyplní svoj stĺpec', () => {
    vykresli(jazyk, 3);

    const bublinka = screen.getByRole('button', { name: `${TEXTY[jazyk].bublinka}: 3` });
    const { lajk, mriezka } = mriezkaAkcii(jazyk, 3);

    expect(rozmeryZTried(bublinka)).toEqual(['h-10', 'rounded-2xl', 'w-11']);
    expect(bublinka.textContent).toBe('');
    for (const tlacidlo of [mriezka.children[0], mriezka.children[1], lajk] as HTMLElement[]) {
      expect(rozmeryZTried(tlacidlo)).toEqual(expect.arrayContaining(['h-10', 'rounded-2xl']));
    }
    expect(rozmeryZTried(lajk)).toContain('w-full');
    // Na mobile tlačidlo lajku ukazuje ikonu a číslo; text v jazyku rozhrania nesie jeho názov (`mriezkaAkcii` ho podľa neho hľadá).
    expect(lajk).toHaveTextContent('3');
    expect(lajk).not.toBe(bublinka);
  });

  it('pri nule lajkov bublinka nie je a mriežka ostane trojstĺpcová', () => {
    vykresli(jazyk, 0);

    expect(screen.queryByRole('button', { name: new RegExp(TEXTY[jazyk].bublinka) })).toBeNull();
    const { mriezka } = mriezkaAkcii(jazyk, 0);
    expect(mriezka.className).toContain('grid-cols-3');
    expect(mriezka.className).not.toContain('2.75rem');
    expect(mriezka.children).toHaveLength(3);
  });
});

describe('Cudzí profil na mobile: veľký počet lajkov v bublinke', () => {
  it('bublinka nenesie číslo, takže veľký počet (milióny) nemení jej rozmery ani stĺpec', () => {
    vykresli('sk', 1234567);

    const bublinka = screen.getByRole('button', { name: 'Páči sa im to: 1234567' });
    expect(bublinka.textContent).toBe('');
    expect(rozmeryZTried(bublinka)).toEqual(['h-10', 'rounded-2xl', 'w-11']);
    expect(bublinka.parentElement?.className).toContain(SABLONA_SO_STLPCOM_BUBLINKY);
  });
});
