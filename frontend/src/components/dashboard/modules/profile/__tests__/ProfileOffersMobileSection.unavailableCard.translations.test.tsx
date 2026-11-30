/**
 * Nález 176 (R88): okno „Karta nie je dostupná“ v mobilnej sekcii ponúk malo pevné slovenské texty (nadpis, text aj tlačidlo),
 * takže používateľ s iným jazykom videl slovenčinu.
 *
 * Test vykreslí skutočnú sekciu so skutočnými katalógmi `messages/*.json` všetkých šiestich jazykov (karta ponuky je nahradená
 * tlačidlom, ktoré volá jej funkciu) a overí texty v okne vo vybranom jazyku.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { api } from '@/lib/api';
import ProfileOffersMobileSection from '../ProfileOffersMobileSection';
import { invalidateOffersCache, makeOffersCacheKey, setOffersToCache } from '../profileOffersCache';
import type { Offer } from '../profileOffersTypes';
import sk from '../../../../../../messages/sk.json';
import cs from '../../../../../../messages/cs.json';
import pl from '../../../../../../messages/pl.json';
import en from '../../../../../../messages/en.json';
import de from '../../../../../../messages/de.json';
import hu from '../../../../../../messages/hu.json';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
const mockAuth = { user: null, updateUser: jest.fn() };
const mockCatalogs: Record<string, unknown> = { sk, cs, pl, en, de, hu };
let mockLocale = 'sk';

/** Preklad podľa bodkovej cesty v katalógu aktuálneho jazyka; ak kľúč chýba, vráti záložný text z kódu. */
const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => new URLSearchParams(''),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));

// Karta má vlastné testy; tu ide o to, čo sekcia ukáže po ťuknutí na tlačidlo správy.
jest.mock('../ProfileOfferCardMobile', () => ({
  ProfileOfferCardMobile: ({
    offer,
    onMessageClick,
  }: {
    offer: { id: number };
    onMessageClick?: (offerId: number) => void;
  }) => (
    <button type="button" onClick={() => onMessageClick?.(offer.id)}>
      message-{offer.id}
    </button>
  ),
}));

const LOCALES = ['sk', 'cs', 'pl', 'en', 'de', 'hu'] as const;

/** Text z katalógu daného jazyka; chýbajúci kľúč zlyhá hneď, aby sa nedal zamieňať so záložným textom. */
function catalogText(locale: string, key: string): string {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[locale],
    );
  expect(typeof value).toBe('string');
  return value as string;
}

function makeOffer(id: number): Offer {
  return {
    id,
    category: 'Vzdelávanie',
    subcategory: `sub-${id}`,
    description: `Ponuka ${id}`,
    images: [],
    price_currency: 'EUR',
    is_hidden: false,
    tags: [],
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLocale = 'sk';
  invalidateOffersCache(99);
  setOffersToCache(makeOffersCacheKey(99), [makeOffer(64)]);
  // Zoznam kariet vlastníka je prázdny, takže karta 64 už nie je dostupná.
  jest.spyOn(api, 'get').mockResolvedValue({ data: [] } as never);
});

afterEach(() => {
  jest.restoreAllMocks();
  invalidateOffersCache(99);
});

async function openUnavailableWindow() {
  render(<ProfileOffersMobileSection isOtherUserProfile ownerUserId={99} ownerProfileIdentifier="peter" />);
  fireEvent.click(await screen.findByText('message-64'));
}

describe('okno nedostupnej karty v mobilnej sekcii ponúk', () => {
  it.each(LOCALES)('v jazyku %s ukáže nadpis, text a tlačidlo z katalógu', async (locale) => {
    mockLocale = locale;

    await openUnavailableWindow();

    expect(await screen.findByText(catalogText(locale, 'profile.unavailableCardTitle'))).toBeInTheDocument();
    expect(screen.getByText(catalogText(locale, 'profile.unavailableCardMessage'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: catalogText(locale, 'profile.unavailableCardConfirm') })).toBeInTheDocument();
  });

  it('v slovenčine ostávajú pôvodné texty bez zmeny', async () => {
    await openUnavailableWindow();

    expect(await screen.findByText('Karta nie je dostupná')).toBeInTheDocument();
    expect(screen.getByText('Táto karta už nie je dostupná.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rozumiem' })).toBeInTheDocument();
  });

  it.each(['cs', 'en', 'de', 'hu', 'pl'] as const)('v jazyku %s sa nezobrazí slovenský nadpis ani slovenský text', async (locale) => {
    mockLocale = locale;

    await openUnavailableWindow();

    await screen.findByText(catalogText(locale, 'profile.unavailableCardTitle'));
    expect(screen.queryByText('Karta nie je dostupná')).not.toBeInTheDocument();
    expect(screen.queryByText('Táto karta už nie je dostupná.')).not.toBeInTheDocument();
  });

  it('tlačidlo potvrdenia okno zatvorí', async () => {
    mockLocale = 'de';
    await openUnavailableWindow();

    fireEvent.click(await screen.findByRole('button', { name: catalogText('de', 'profile.unavailableCardConfirm') }));

    expect(screen.queryByText(catalogText('de', 'profile.unavailableCardTitle'))).not.toBeInTheDocument();
  });
});
