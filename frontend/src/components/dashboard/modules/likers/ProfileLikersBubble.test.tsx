/**
 * Bublinka „Palec hore • N“ na vlastnom profile (nález 262, krok A4) pod skutočným `LanguageProvider`, so skutočným
 * `LikersDialog` a `likersApi`; mockuje sa len sieťový klient. Overuje sa nula/neplatné vstupy (nič sa nevykreslí),
 * ikona palca (nie srdce), formátovanie počtu, že ťuk otvorí zoznam zo správnej adresy profilu a varianty veľkosti.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ProfileLikersBubble } from './ProfileLikersBubble';
import { LanguageProvider } from '@/contexts/LanguageContext';

jest.unmock('@/contexts/LanguageContext');

const mockGet = jest.fn();

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: { feed: {} },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

function liker(id: number, meno: string) {
  return { id, display_name: meno, slug: `u${id}`, user_type: 'individual', avatar_url: null };
}

type Props = Partial<React.ComponentProps<typeof ProfileLikersBubble>>;

function vykresli(props: Props = {}) {
  return render(
    <LanguageProvider>
      <ProfileLikersBubble userId={7} count={3} variant="desktop" {...props} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  // Slovenčina je predvolená pre túto sadu testov (formát čísla a text sú zapísané v slovenčine).
  localStorage.setItem('appLocale', 'sk');
});

describe('ProfileLikersBubble: nula lajkov a neplatné vstupy', () => {
  it.each([
    ['nula lajkov', { count: 0 }],
    ['chýbajúci počet', { count: null }],
    ['záporný počet', { count: -2 }],
    ['chýbajúce ID', { userId: null }],
    ['neplatné ID', { userId: 0 }],
  ])('%s: bublinka sa nevykreslí a server sa nevolá', (_nazov, prepis) => {
    vykresli(prepis as Props);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });
});

describe('ProfileLikersBubble: vzhľad a obsah', () => {
  it('ikona je palec (nie srdce), číslo je naformátované podľa jazyka rozhrania', () => {
    vykresli({ count: 1234 });

    const tlacidlo = screen.getByRole('button', { name: 'Páči sa im to: 1234' });
    expect(tlacidlo).toHaveTextContent('1 234');
    expect(tlacidlo.querySelector('svg')).not.toBeNull();
  });

  it('varianty desktop a mobile majú rôzne rozmery ikony', () => {
    const { rerender } = render(
      <LanguageProvider>
        <ProfileLikersBubble userId={7} count={2} variant="desktop" />
      </LanguageProvider>,
    );
    expect(screen.getByRole('button').querySelector('svg')).toHaveClass('h-5', 'w-5');

    rerender(
      <LanguageProvider>
        <ProfileLikersBubble userId={7} count={2} variant="mobile" />
      </LanguageProvider>,
    );
    expect(screen.getByRole('button').querySelector('svg')).toHaveClass('h-4', 'w-4');
  });
});

describe('ProfileLikersBubble: otvorenie zoznamu', () => {
  it('ťuk otvorí zoznam lajkujúcich profilu zo správnej adresy', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({
      data: { results: [liker(1, 'Aneta'), liker(2, 'Boris')], next: null, previous: null },
    });
    vykresli({ userId: 7, count: 2 });

    await user.click(screen.getByRole('button', { name: 'Páči sa im to: 2' }));

    expect(await screen.findByText('Aneta')).toBeInTheDocument();
    expect(screen.getByText('Boris')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/dashboard/users/7/profile/likes/?page_size=20');
  });
});
