/**
 * Tlačidlo lajkujúcich v tvare `variant="actionButton"` (nález 429, R124): na cudzom profile na počítači je rovnako
 * veľké a zaoblené ako menu vedľa neho (44 × 40 px, `rounded-2xl`), palec má 16 px a farby ostávajú farbami bublinky
 * (R51). Pod skutočným `LanguageProvider` v šiestich jazykoch (očakávané názvy sú zapísané výslovne, nie odvodené z
 * kódu), so skutočným `LikersDialog` a `likersApi`; mockuje sa len sieťový klient. Predvolený tvar (kruh 28 px, ktorý
 * používa portfólio a mobilný profil) sa týmto nesmie zmeniť, preto ho tu stráži samostatný test.
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { LikersHeartButton } from './LikersHeartButton';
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

type Jazyk = 'sk' | 'cs' | 'en' | 'pl' | 'de' | 'hu';

/** Znenie „Páči sa im to“ (kľúč `feed.likersTitle`) v každom jazyku rozhrania. */
const NAZOV: Record<Jazyk, string> = {
  sk: 'Páči sa im to',
  cs: 'Líbí se jim to',
  en: 'Liked by',
  pl: 'Polubili to',
  de: 'Gefällt',
  hu: 'Kedvelték',
};

const JAZYKY = Object.keys(NAZOV) as Jazyk[];

const SRDCE = 'path[d^="M20.84 4.61"]';

type HeartProps = Partial<React.ComponentProps<typeof LikersHeartButton>>;

/** Vykreslí tlačidlo pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function vykresli(jazyk: Jazyk, props: HeartProps = {}) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  return render(
    <LanguageProvider>
      <LikersHeartButton kind="profile" id={7} count={3} icon="thumb" variant="actionButton" {...props} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each(JAZYKY)('Tlačidlo lajkujúcich 44 × 40 px na cudzom profile (%s)', (jazyk) => {
  it('má názov s počtom aj tooltip bez počtu v jazyku rozhrania a otvára dialóg', () => {
    vykresli(jazyk, { count: 12 });

    const tlacidlo = screen.getByRole('button', { name: `${NAZOV[jazyk]}: 12` });
    expect(tlacidlo).toHaveAttribute('title', NAZOV[jazyk]);
    expect(tlacidlo).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

describe('Tlačidlo lajkujúcich 44 × 40 px na cudzom profile: tvar podľa schváleného vzhľadu (R124)', () => {
  it('je jedno tlačidlo 44 × 40 px so zaoblením ako menu, bez vnútorného kruhu', () => {
    vykresli('sk');

    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 3' });
    // `min-h-0`: globálne CSS dáva každému button výšku aspoň 36 px (v jsdom sa `globals.css` nenačíta).
    expect(tlacidlo).toHaveClass('h-10', 'w-11', 'min-h-0', 'rounded-2xl');
    expect(tlacidlo).not.toHaveClass('rounded-full', 'h-8', 'w-8');
    expect(tlacidlo.querySelector('span')).toBeNull();
    expect(tlacidlo.textContent).toBe('');
  });

  it('farby ostávajú farbami bublinky: svetlofialová s okrajom, v tmavom režime tmavosivá, ikona fialová', () => {
    vykresli('sk');

    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 3' });
    expect(tlacidlo).toHaveClass('border', 'border-violet-200', 'bg-violet-100');
    expect(tlacidlo).toHaveClass('dark:border-transparent', 'dark:bg-[#343740]');
    expect(tlacidlo).toHaveClass('text-purple-600', 'dark:text-purple-300');
  });

  it('palec má 16 px (nie 13 px ako v kruhu) a farbu preberá z tlačidla', () => {
    vykresli('sk');

    const ikona = screen.getByRole('button', { name: 'Páči sa im to: 3' }).querySelector('svg')!;
    expect(ikona).toHaveClass('h-4', 'w-4');
    expect(ikona).not.toHaveClass('h-[13px]', 'w-[13px]');
    expect(ikona).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector(SRDCE)).toBeNull();
  });

  it('bez ikony palca je to srdiečko, tiež 16 px a plné', () => {
    vykresli('sk', { icon: 'heart' });

    const srdce = document.querySelector(SRDCE)!.parentElement!;
    expect(srdce).toHaveClass('h-4', 'w-4');
    expect(srdce).toHaveAttribute('fill', 'currentColor');
    expect(srdce).toHaveAttribute('aria-hidden', 'true');
  });

  it('poloha od volajúceho sa pridá k tvaru a tvar neprepíše', () => {
    vykresli('sk', { className: 'justify-self-center' });

    expect(screen.getByRole('button', { name: 'Páči sa im to: 3' })).toHaveClass(
      'justify-self-center',
      'h-10',
      'w-11',
      'rounded-2xl',
    );
  });

  it('ťuk na ikonu otvorí zoznam lajkujúcich (tlačidlo je celá plocha 44 × 40 px)', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        results: [{ id: 5, display_name: 'Aneta', slug: 'aneta', user_type: 'individual', avatar_url: null }],
        next: null,
        previous: null,
      },
    });
    vykresli('sk');

    fireEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 3' }).querySelector('svg')!);

    expect(await screen.findByText('Aneta')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/7/profile/likes/?page_size=20');
  });

  it('pri nule lajkov ani bez platného ID nevykreslí nič', () => {
    const { rerender } = vykresli('sk', { count: 0 });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <LikersHeartButton kind="profile" id={null} count={3} icon="thumb" variant="actionButton" />
      </LanguageProvider>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('Tlačidlo lajkujúcich: predvolený tvar sa nálezom 429 nezmenil', () => {
  it('bez `variant` ostáva dotykový cieľ 32 px s kruhom 28 px a ikonou 13 px (portfólio, mobilný profil)', () => {
    vykresli('sk', { variant: undefined, className: 'shrink-0' });

    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 3' });
    expect(tlacidlo).toHaveClass('h-8', 'w-8', 'min-h-0', 'rounded-full', 'shrink-0');
    expect(tlacidlo).not.toHaveClass('h-10', 'w-11', 'rounded-2xl');
    const kruh = tlacidlo.querySelector('span')!;
    expect(kruh).toHaveClass('h-7', 'w-7', 'rounded-full', 'border-violet-200', 'bg-violet-100');
    expect(kruh.querySelector('svg')).toHaveClass('h-[13px]', 'w-[13px]');
  });

  it('`variant="bubble"` je to isté ako bez `variant`', () => {
    vykresli('sk', { variant: 'bubble' });

    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 3' });
    expect(tlacidlo).toHaveClass('h-8', 'w-8', 'rounded-full');
    expect(tlacidlo.querySelector('span')).not.toBeNull();
  });
});
