/**
 * „Otváracie hodiny“ na karte ponuky vo výsledkoch vyhľadávania a Sledovaní na počítači (nález OW-14).
 *
 * Karta je skutočná (nie náhrada), preklady vracajú zdrojový text.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import SearchOfferCard from '@/components/search/SearchOfferCard';
import OfferWatchMatchGrid from '../offer-watch/results/OfferWatchMatchGrid';
import type { OfferWatchMatch } from '../offer-watch/types';
import type ProfileOfferCard from './ProfileOfferCard';
import { ProfileOfferCardWithHours } from './ProfileOfferCardWithHours';

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (_key: string, fallback: string) => fallback }),
}));
jest.mock('@/hooks/useIsMobile', () => ({ useIsMobileState: () => ({ isMobile: false, isResolved: true }) }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('./offerLikesApi', () => ({ setOfferLikeState: jest.fn() }));

const hodiny = (zapnute: boolean) => ({
  monday: { enabled: zapnute, from: '08:00', to: '16:00' },
  tuesday: { enabled: false, from: '09:00', to: '10:00' },
});

type Offer = React.ComponentProps<typeof ProfileOfferCard>['offer'];

const ponuka = (opening_hours?: unknown): Offer =>
  ({ id: 5, category: 'Kategória', subcategory: 'Podkategória', description: 'Popis', opening_hours }) as Offer;

const vlastnosti = (offer: Offer): React.ComponentProps<typeof ProfileOfferCard> => ({
  offer,
  accountType: 'business',
  t: (_key: string, fallback: string) => fallback,
  isFlipped: true,
  onToggleFlip: jest.fn(),
});

const tlacidlo = () => screen.getByRole('button', { name: 'Otváracie hodiny' });
const okno = () => screen.queryByRole('button', { name: 'Zatvoriť' });

describe('karta s otváracími hodinami', () => {
  it('ťuk na tlačidlo otvorí okno s dňami, ktoré sú zapnuté, a krížik ho zavrie', () => {
    render(<ProfileOfferCardWithHours {...vlastnosti(ponuka(hodiny(true)))} />);
    expect(okno()).not.toBeInTheDocument();

    fireEvent.click(tlacidlo());

    expect(screen.getByText('08:00 – 16:00')).toBeInTheDocument();
    expect(screen.queryByText('09:00 – 10:00')).not.toBeInTheDocument();

    fireEvent.click(okno() as HTMLElement);
    expect(screen.queryByText('08:00 – 16:00')).not.toBeInTheDocument();
  });

  it.each([
    ['ponuka nemá hodiny', undefined],
    ['nie je zapnutý žiadny deň', hodiny(false)],
  ])('keď %s, karta tlačidlo neukáže', (_pripad, hours) => {
    render(<ProfileOfferCardWithHours {...vlastnosti(ponuka(hours))} />);

    expect(screen.queryByRole('button', { name: 'Otváracie hodiny' })).not.toBeInTheDocument();
    expect(okno()).not.toBeInTheDocument();
  });

  it('vlastnú obsluhu volajúceho nenahrádza', () => {
    const onOpenHoursClick = jest.fn();
    render(<ProfileOfferCardWithHours {...vlastnosti(ponuka(hodiny(true)))} onOpenHoursClick={onOpenHoursClick} />);

    fireEvent.click(tlacidlo());

    expect(onOpenHoursClick).toHaveBeenCalledTimes(1);
    expect(okno()).not.toBeInTheDocument();
  });

  it('vo vyhľadávaní na počítači sa okno otvorí', () => {
    render(<SearchOfferCard {...vlastnosti(ponuka(hodiny(true)))} />);

    fireEvent.click(tlacidlo());

    expect(screen.getByText('08:00 – 16:00')).toBeInTheDocument();
  });

  it('vo výsledkoch Sledovaní sa okno otvorí', () => {
    const match = {
      offer: { ...ponuka(hodiny(true)), owner_user_type: 'company', user_display_name: 'Firma', owner_slug: 'firma' },
      matched_at: '2026-01-01T00:00:00Z',
    } as unknown as OfferWatchMatch;
    render(<OfferWatchMatchGrid matches={[match]} watchUpdatedAt="2026-01-01T00:00:00Z" />);

    fireEvent.click(tlacidlo());

    expect(screen.getByText('08:00 – 16:00')).toBeInTheDocument();
  });
});
