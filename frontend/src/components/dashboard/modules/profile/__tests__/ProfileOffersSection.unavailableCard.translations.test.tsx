/**
 * Nález 176 (R88): okno „Karta nie je dostupná“ a popis tlačidla na zatvorenie otváracích hodín v desktopovej sekcii ponúk
 * mali pevné slovenské texty, takže používateľ s iným jazykom videl slovenčinu.
 *
 * Test vykreslí skutočnú sekciu so skutočnými katalógmi `messages/*.json` všetkých šiestich jazykov (karta ponuky je nahradená
 * tlačidlami, ktoré volajú jej funkcie) a overí texty v okne a popis tlačidla vo vybranom jazyku.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { api } from '@/lib/api';
import ProfileOffersSection from '../ProfileOffersSection';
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

// Karta má vlastné testy; tu ide o to, čo sekcia ukáže po jej tlačidlách.
jest.mock('../ProfileOfferCard', () => ({
  __esModule: true,
  default: ({
    offer,
    onMessageClick,
    onOpenHoursClick,
  }: {
    offer: { id: number };
    onMessageClick?: (offerId: number) => void;
    onOpenHoursClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  }) => (
    <div>
      <button type="button" onClick={() => onMessageClick?.(offer.id)}>
        message-{offer.id}
      </button>
      <button type="button" onClick={(event) => onOpenHoursClick?.(event)}>
        hours-{offer.id}
      </button>
    </div>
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
    opening_hours: { monday: { enabled: true, from: '08:00', to: '16:00' } },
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
  render(<ProfileOffersSection activeTab="offers" isOtherUserProfile ownerUserId={99} ownerProfileIdentifier="peter" />);
  fireEvent.click(await screen.findByText('message-64'));
}

describe('okno nedostupnej karty v desktopovej sekcii ponúk', () => {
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
    mockLocale = 'en';
    await openUnavailableWindow();

    fireEvent.click(await screen.findByRole('button', { name: catalogText('en', 'profile.unavailableCardConfirm') }));

    expect(screen.queryByText(catalogText('en', 'profile.unavailableCardTitle'))).not.toBeInTheDocument();
  });
});

describe('tlačidlo na zatvorenie otváracích hodín v desktopovej sekcii ponúk', () => {
  it.each(LOCALES)('má v jazyku %s popis z katalógu', async (locale) => {
    mockLocale = locale;
    render(
      <ProfileOffersSection
        activeTab="offers"
        accountType="business"
        isOtherUserProfile
        ownerUserId={99}
        ownerProfileIdentifier="peter"
      />,
    );

    fireEvent.click(await screen.findByText('hours-64'));

    expect(await screen.findByLabelText(catalogText(locale, 'skills.openingHours.close'))).toBeInTheDocument();
  });

  it('v slovenčine ostáva popis „Zatvoriť“', async () => {
    render(
      <ProfileOffersSection activeTab="offers" accountType="business" isOtherUserProfile ownerUserId={99} />,
    );

    fireEvent.click(await screen.findByText('hours-64'));

    expect(await screen.findByLabelText('Zatvoriť')).toBeInTheDocument();
  });
});
