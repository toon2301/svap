/**
 * Riadok „Páči sa mi to“ v mobilnom detaile ponuky a dopytu (nález 262, krok A2): zapojenie bublinky do skutočného
 * `ProfileOfferDetailMobile` pod skutočným `LanguageProvider` (slovenčina a angličtina) a so skutočným zoznamom
 * lajkujúcich (mockuje sa len sieťový klient). Overuje sa väčšia mobilná bublinka (výška 32 px), počet formátovaný
 * podľa jazyka rozhrania (angličtina „1,234“), otvorenie zoznamu zo správnej adresy a hlavne to, že klik v zozname
 * ani klik na jeho pozadie detail nezavrie. Dopyty ukazujú v detaile len tento riadok (bez hodnotení).
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ProfileOfferDetailMobile } from './ProfileOfferDetailMobile';
import type { Offer } from './profileOffersTypes';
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

/** Očakávané texty sú zapísané výslovne pre každý jazyk (katalóg: `skills.likes`, `feed.likersTitle`). */
const TEXTY: Record<Jazyk, { riadok: string; nazov: (pocet: string | number) => string; hodnotenia: string; tisic: string }> = {
  sk: { riadok: 'Páči sa mi to', nazov: (pocet) => `Páči sa im to: ${pocet}`, hodnotenia: 'Hodnotenia', tisic: '1 234' },
  en: { riadok: 'Likes', nazov: (pocet) => `Liked by: ${pocet}`, hodnotenia: 'Ratings', tisic: '1,234' },
};

function ponuka(prepis: Partial<Offer> = {}): Offer {
  return {
    id: 7,
    category: 'Domácnosť',
    subcategory: 'Maliarske práce',
    description: '',
    detailed_description: 'Podrobný opis',
    likes_count: 17,
    is_liked_by_me: false,
    ...prepis,
  };
}

function liker(id: number, meno: string, slug: string | null = `u${id}`) {
  return { id, display_name: meno, slug, user_type: 'individual', avatar_url: null };
}

function vykresli(jazyk: Jazyk, offer: Offer) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const naZatvorenie = jest.fn();
  const vysledok = render(
    <LanguageProvider>
      <ProfileOfferDetailMobile offer={offer} accountType="personal" onClose={naZatvorenie} onShowHours={jest.fn()} />
    </LanguageProvider>,
  );
  return { ...vysledok, naZatvorenie };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  document.body.style.overflow = '';
});

describe.each<Jazyk>(['sk', 'en'])('Mobilný detail ponuky: riadok lajkov s bublinkou (%s)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it('riadok je tlačidlo s preloženým textom a väčšou bublinkou 32 px a počet 1234 je podľa jazyka rozhrania', () => {
    vykresli(jazyk, ponuka({ likes_count: 1234 }));

    const riadok = screen.getByText(texty.riadok, { exact: true }).parentElement!;
    expect(riadok).toBe(screen.getByRole('button', { name: texty.nazov(1234) }));
    expect(riadok).toHaveClass('gap-3', 'mt-2', 'mb-2');
    const bublinka = riadok.querySelector('span:last-of-type')!;
    expect(bublinka).toHaveClass('h-8', 'text-2xl', 'font-bold');
    expect(bublinka.textContent).toBe(texty.tisic);
  });

  it('dopyt ukáže v detaile len riadok lajkov bez hodnotení a riadok je rovnako otvárateľný', () => {
    vykresli(jazyk, ponuka({ is_seeking: true, urgency: 'low' }));

    expect(screen.queryByText(texty.hodnotenia)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: texty.nazov(17) })).toBeInTheDocument();
  });

  it('ťuk otvorí zoznam ľudí tejto ponuky, klik v zozname ani na jeho pozadie detail nezavrie', async () => {
    mockGet.mockResolvedValue({ data: { results: [liker(30, 'Tretia')], next: null, previous: null } });
    const { naZatvorenie } = vykresli(jazyk, ponuka({ id: 42 }));

    await userEvent.click(screen.getByText(texty.riadok, { exact: true }));

    expect(await screen.findByText('Tretia')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/auth/skills/42/likes/?page_size=20');
    expect(naZatvorenie).not.toHaveBeenCalled();

    // Klik na pozadie zoznamu zatvorí len zoznam: detail ostáva otvorený a jeho zatvorenie sa nespustí.
    fireEvent.click(screen.getByTestId('feed-likers-dialog'));
    await waitFor(() => expect(screen.queryByTestId('feed-likers-dialog')).not.toBeInTheDocument());
    expect(naZatvorenie).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: texty.nazov(17) })).toBeInTheDocument();
  });

  it('pri nule je bublinka s nulou a po ťuku sa nič neotvorí, detail ostáva', async () => {
    const { naZatvorenie } = vykresli(jazyk, ponuka({ likes_count: 0 }));

    const text = screen.getByText(texty.riadok, { exact: true });
    expect(text.parentElement).toHaveTextContent('0');
    await userEvent.click(text);

    expect(screen.queryByTestId('feed-likers-dialog')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
    expect(naZatvorenie).not.toHaveBeenCalled();
  });
});

describe('Mobilný detail ponuky: preklik na profil', () => {
  it('klik na človeka v zozname pošle okennú udalosť goToUserProfile so slugom a detail nezavrie', async () => {
    mockGet.mockResolvedValue({ data: { results: [liker(11, 'Jana', 'jana-novakova')], next: null, previous: null } });
    const naUdalost = jest.fn();
    window.addEventListener('goToUserProfile', naUdalost);
    try {
      const { naZatvorenie } = vykresli('sk', ponuka());
      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 17' }));
      await userEvent.click(await screen.findByTestId('feed-liker-11'));

      expect(naUdalost).toHaveBeenCalledTimes(1);
      expect((naUdalost.mock.calls[0][0] as CustomEvent).detail).toEqual({ identifier: 'jana-novakova' });
      expect(naZatvorenie).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('goToUserProfile', naUdalost);
    }
  });
});
