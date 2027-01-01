/**
 * Tlačidlo „Otváracia doba“ sa na zadnej strane karty ani v mobilnom detaile ponuky neukáže, keď firma nemá zapnutý
 * ani jeden deň (nález 506). Beží so skutočným `LanguageProvider`.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import type { OpeningHours } from '../../skills/skillDescriptionModal/types';
import { activeOpeningHours } from '../activeOpeningHours';
import { OfferCardBack } from '../offerCard/OfferCardBack';
import { ProfileOfferDetailMobileContent } from '../ProfileOfferDetailMobileContent';
import type { Offer } from '../profileOffersTypes';

jest.unmock('@/contexts/LanguageContext');
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }), useSearchParams: () => new URLSearchParams() }));

const pondelok = { enabled: true, from: '08:00', to: '16:00' };

/** Stavy údajov, pri ktorých firma otváraciu dobu nastavenú nemá. */
const BEZ_HODIN: [string, OpeningHours | null | undefined][] = [
  ['údaj chýba', undefined],
  ['údaj je vymazaný (null)', null],
  ['údaj je prázdny objekt', {}],
  ['všetky dni sú vypnuté', { monday: { ...pondelok, enabled: false }, tuesday: { ...pondelok, enabled: false } }],
];

const ponuka = (opening_hours?: OpeningHours | null) =>
  ({ id: 7, category: 'Kategória', subcategory: 'Podkategória', description: 'Popis', opening_hours }) as unknown as Offer;

const NAZOV = { sk: 'Otváracia doba', en: 'Opening hours' } as const;
type Jazyk = keyof typeof NAZOV;

function vJazyku(jazyk: Jazyk, obsah: React.ReactElement) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  return render(<LanguageProvider>{obsah}</LanguageProvider>);
}

/** Zadná strana karty s prekladom z providera, ako na profile a vo výsledkoch. */
function ZadnaStrana({ offer, accountType = 'business', onOpen = jest.fn() }: {
  offer: Offer;
  accountType?: 'personal' | 'business';
  onOpen?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <OfferCardBack offer={offer} accountType={accountType} t={t} isFlipped onToggleFlip={jest.fn()} onOpenHoursClick={onOpen} />
  );
}

beforeEach(() => localStorage.clear());

describe('otváracia doba je nastavená len so zapnutým dňom', () => {
  it.each(BEZ_HODIN)('%s: nastavená nie je', (_stav, hodiny) => {
    expect(activeOpeningHours(hodiny)).toBeNull();
  });

  it('jeden zapnutý deň stačí a vráti sa pôvodný údaj', () => {
    const hodiny: OpeningHours = { sunday: pondelok };

    expect(activeOpeningHours(hodiny)).toBe(hodiny);
  });
});

describe.each(['sk', 'en'] as const)('tlačidlo otváracej doby (%s)', (jazyk) => {
  const tlacidlo = () => screen.queryByRole('button', { name: NAZOV[jazyk] });

  it.each(BEZ_HODIN)('zadná strana karty – %s: tlačidlo tam nie je', (_stav, hodiny) => {
    vJazyku(jazyk, <ZadnaStrana offer={ponuka(hodiny)} />);

    expect(tlacidlo()).not.toBeInTheDocument();
  });

  it('zadná strana karty so zapnutým dňom má tlačidlo, ktoré otvorí hodiny', () => {
    const onOpen = jest.fn();
    vJazyku(jazyk, <ZadnaStrana offer={ponuka({ monday: pondelok })} onOpen={onOpen} />);

    fireEvent.click(tlacidlo() as HTMLElement);

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('osobný účet tlačidlo nemá ani so zapnutým dňom', () => {
    vJazyku(jazyk, <ZadnaStrana offer={ponuka({ monday: pondelok })} accountType="personal" />);

    expect(tlacidlo()).not.toBeInTheDocument();
  });

  it.each(BEZ_HODIN)('mobilný detail – %s: tlačidlo tam nie je', (_stav, hodiny) => {
    vJazyku(jazyk, <ProfileOfferDetailMobileContent offer={ponuka(hodiny)} accountType="business" onShowHours={jest.fn()} />);

    expect(tlacidlo()).not.toBeInTheDocument();
  });

  it('mobilný detail so zapnutým dňom odovzdá hodiny na zobrazenie', () => {
    const hodiny: OpeningHours = { monday: pondelok };
    const onShowHours = jest.fn();
    vJazyku(jazyk, <ProfileOfferDetailMobileContent offer={ponuka(hodiny)} accountType="business" onShowHours={onShowHours} />);

    fireEvent.click(tlacidlo() as HTMLElement);

    expect(onShowHours).toHaveBeenCalledWith(hodiny);
  });
});
