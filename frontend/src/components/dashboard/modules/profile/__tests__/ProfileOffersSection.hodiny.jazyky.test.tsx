/**
 * Popover otváracích hodín na profile (počítač) ukazuje dni v jazyku aplikácie, od pondelka.
 * Beží so skutočným `LanguageProvider` a uloženým `appLocale`; karta ponuky je zástupná.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import ProfileOffersSection from '../ProfileOffersSection';
import { invalidateOffersCache, makeOffersCacheKey, setOffersToCache } from '../profileOffersCache';
import type { Offer } from '../profileOffersTypes';

jest.unmock('@/contexts/LanguageContext');

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
const mockSearch = new URLSearchParams('');
const mockAuth = { user: null, updateUser: jest.fn() };

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => mockSearch,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

// Karta má vlastné testy; tu ide o popover, ktorý sekcia otvorí po kliknutí na hodiny.
jest.mock('../ProfileOfferCard', () => ({
  __esModule: true,
  default: ({ onOpenHoursClick }: { onOpenHoursClick?: React.MouseEventHandler<HTMLButtonElement> }) => (
    <button type="button" onClick={onOpenHoursClick}>
      hodiny
    </button>
  ),
}));

/** Skratky od pondelka; slovenské sú rovnaké ako doterajšie. */
const SKRATKY = {
  sk: 'Po Ut St Št Pi So Ne',
  cs: 'Po Út St Čt Pá So Ne',
  en: 'Mon Tue Wed Thu Fri Sat Sun',
  pl: 'Pon Wt Śr Czw Pt Sob Niedz',
  de: 'Mo Di Mi Do Fr Sa So',
  hu: 'H K Sze Cs P Szo V',
} as const;

const den = (from: string, to: string) => ({ enabled: true, from, to });

/** Od nedele zámerne naopak a s rôznymi časmi: popover musí deň zaradiť od pondelka a priradiť mu jeho čas. */
const HODINY = {
  sunday: den('07:00', '08:00'),
  saturday: den('06:00', '07:00'),
  friday: den('05:00', '06:00'),
  thursday: den('04:00', '05:00'),
  wednesday: den('03:00', '04:00'),
  tuesday: den('02:00', '03:00'),
  monday: den('01:00', '02:00'),
};

const CASY = [1, 2, 3, 4, 5, 6, 7].map((n) => `0${n}:00 – 0${n + 1}:00`);

const ponuka: Offer = {
  id: 55,
  category: 'Vzdelávanie',
  subcategory: 'sub-55',
  description: 'Ponuka 55',
  images: [],
  price_currency: 'EUR',
  is_hidden: false,
  tags: [],
  opening_hours: HODINY,
};

beforeEach(() => {
  localStorage.clear();
  invalidateOffersCache(99);
  setOffersToCache(makeOffersCacheKey(99), [ponuka]);
});

afterEach(() => invalidateOffersCache(99));

describe('popover otváracích hodín na profile v jazyku aplikácie', () => {
  it.each(Object.entries(SKRATKY))('jazyk %s: skratky dní od pondelka so správnymi časmi', (locale, skratky) => {
    localStorage.setItem('appLocale', locale);
    // Čerstvý odhad krajiny v úložisku zabráni tomu, aby provider volal sieť.
    localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));

    render(
      <LanguageProvider>
        <ProfileOffersSection activeTab="offers" accountType="business" isOtherUserProfile ownerUserId={99} />
      </LanguageProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'hodiny' }));

    const popover = document.querySelector('[data-opening-hours-popover]') as HTMLElement;
    const riadky = Array.from(popover.querySelectorAll('span.tabular-nums')).map((cas) => [
      cas.previousElementSibling?.textContent,
      cas.textContent,
    ]);
    expect(riadky).toEqual(skratky.split(' ').map((skratka, i) => [skratka, CASY[i]]));
  });
});
