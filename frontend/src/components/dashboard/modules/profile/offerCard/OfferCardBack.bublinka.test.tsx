/**
 * Riadok „Páči sa mi to“ na zadnej strane karty ponuky a dopytu (nález 262, krok A2): zapojenie bublinky do
 * `OfferCardBack` pod skutočným `LanguageProvider` (slovenčina a angličtina) a so skutočným zoznamom lajkujúcich
 * (mockuje sa len sieťový klient). Samotná bublinka je overená v `likers/LikersBubble.test.tsx`; tu sa overuje, že
 * karta jej dáva správne ID ponuky, okraje (ponuka a dopyt), preložený text a formát počtu a že ťuk na riadok
 * neotočí kartu. Počet sa na počítači formátuje dodnes vždy po slovensky (pôvodné správanie, nezmenené v kroku A2).
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { OfferCardBack } from './OfferCardBack';
import type { Offer } from '../profileOffersTypes';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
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

/** Očakávané texty sú zapísané výslovne pre každý jazyk (katalóg: `skills.likes`, `feed.likersTitle`, `profile.flipCard`). */
const TEXTY: Record<Jazyk, { riadok: string; nazov: (pocet: string | number) => string; otocit: string }> = {
  sk: { riadok: 'Páči sa mi to', nazov: (pocet) => `Páči sa im to: ${pocet}`, otocit: 'Otočiť' },
  en: { riadok: 'Likes', nazov: (pocet) => `Liked by: ${pocet}`, otocit: 'Flip' },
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

/** Zadná strana karty s prekladačom zo skutočného poskytovateľa, ako ju dostane produkčná karta. */
function Zadna({ offer, naOtocenie }: { offer: Offer; naOtocenie: () => void }) {
  const { t } = useLanguage();
  return <OfferCardBack offer={offer} accountType="personal" t={t} onToggleFlip={naOtocenie} isFlipped />;
}

function vykresli(jazyk: Jazyk, offer: Offer, naKlik: () => void = jest.fn()) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  const naOtocenie = jest.fn();
  const vysledok = render(
    <LanguageProvider>
      <div onClick={naKlik}>
        <Zadna offer={offer} naOtocenie={naOtocenie} />
      </div>
    </LanguageProvider>,
  );
  return { ...vysledok, naOtocenie };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each<Jazyk>(['sk', 'en'])('Zadná strana karty: riadok lajkov s bublinkou (%s)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it.each<[string, boolean, string]>([
    ['ponuka', false, 'mt-1 xl:mt-1'],
    ['dopyt', true, 'mt-8 xl:mt-10'],
  ])('%s: riadok je tlačidlo s preloženým textom, správnymi okrajmi a počtom z karty', (_nazov, hladam, okraje) => {
    vykresli(jazyk, ponuka({ is_seeking: hladam }));

    const text = screen.getByText(texty.riadok, { exact: true });
    const riadok = text.parentElement!;
    expect(riadok).toBe(screen.getByRole('button', { name: texty.nazov(17) }));
    expect(riadok).toHaveClass(...okraje.split(' '));
    expect(riadok).toHaveTextContent('17');
    expect(screen.queryByRole('button', { name: texty.riadok })).not.toBeInTheDocument();
  });

  it.each<[string, boolean]>([
    ['ponuka', false],
    ['dopyt', true],
  ])('%s: ťuk na riadok otvorí zoznam ľudí tejto karty a neotočí ju ani nespustí klik okolia', async (_nazov, hladam) => {
    mockGet.mockResolvedValue({ data: { results: [liker(30, 'Tretia'), liker(10, 'Prvá')], next: null, previous: null } });
    const naKlik = jest.fn();
    const { naOtocenie } = vykresli(jazyk, ponuka({ id: 42, is_seeking: hladam }), naKlik);

    await userEvent.click(screen.getByText(texty.riadok, { exact: true }));

    expect(await screen.findByText('Tretia')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/auth/skills/42/likes/?page_size=20');
    expect(naOtocenie).not.toHaveBeenCalled();
    expect(naKlik).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('feed-likers-dialog'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(naKlik).not.toHaveBeenCalled();

    // Skutočné otočenie karty ostalo na vlastnom tlačidle.
    await userEvent.click(screen.getByRole('button', { name: texty.otocit }));
    expect(naOtocenie).toHaveBeenCalledTimes(1);
  });

  it('počet 1234 sa na počítači formátuje po slovensky, aj keď je jazyk rozhrania iný (pôvodné správanie)', () => {
    vykresli(jazyk, ponuka({ likes_count: 1234 }));

    const bublinka = screen.getByRole('button', { name: texty.nazov(1234) }).querySelector('span:last-of-type')!;
    expect(bublinka.textContent).toBe('1 234');
  });

  it.each<[string, Partial<Offer>]>([
    ['bez počtu', { likes_count: undefined }],
    ['s nulou', { likes_count: 0 }],
    ['so záporným počtom', { likes_count: -10 }],
  ])('ponuka %s ukáže bublinku s nulou a nič sa po ťuku neotvorí', async (_nazov, prepis) => {
    vykresli(jazyk, ponuka(prepis));

    const text = screen.getByText(texty.riadok, { exact: true });
    expect(text.parentElement).toHaveTextContent('0');
    expect(screen.queryByRole('button', { name: /^(Páči sa im to|Liked by)/ })).not.toBeInTheDocument();
    await userEvent.click(text);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('karta bez ID (napríklad náhľad) ukáže počet, no zoznam sa nedá otvoriť a server sa nevolá', async () => {
    vykresli(jazyk, ponuka({ id: undefined as unknown as number }));

    const text = screen.getByText(texty.riadok, { exact: true });
    expect(text.parentElement).toHaveTextContent('17');
    await userEvent.click(text);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });
});
