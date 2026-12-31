/**
 * Okno otváracích hodín v jazyku aplikácie (pripomienky CodeRabbit k PR #386): nadpis, krížik a skratky dní.
 * Beží so skutočným `LanguageProvider`, skutočnými súbormi s textami a uloženým `appLocale`.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import type { OpeningHours } from '../../skills/skillDescriptionModal/types';
import type ProfileOfferCard from '../ProfileOfferCard';
import { ProfileOfferCardWithHours } from '../ProfileOfferCardWithHours';
import { ProfileOpeningHoursMobileModal } from '../ProfileOpeningHoursMobileModal';

jest.unmock('@/contexts/LanguageContext');
jest.mock('../offerLikesApi', () => ({ setOfferLikeState: jest.fn() }));

const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;
type Locale = (typeof LOCALES)[number];

/** Očakávané texty; slovenské skratky sú rovnaké ako doterajšie. */
const TEXTY: Record<Locale, { nadpis: string; zavriet: string; dni: string; prazdne: string }> = {
  sk: {
    nadpis: 'Otváracia doba',
    zavriet: 'Zavrieť',
    dni: 'Po Ut St Št Pi So Ne',
    prazdne: 'Otváracie hodiny zatiaľ nie sú nastavené alebo je prevádzka zatvorená.',
  },
  cs: {
    nadpis: 'Otevírací doba',
    zavriet: 'Zavřít',
    dni: 'Po Út St Čt Pá So Ne',
    prazdne: 'Otevírací doba zatím není nastavena nebo je provozovna zavřená.',
  },
  en: {
    nadpis: 'Opening hours',
    zavriet: 'Close',
    dni: 'Mon Tue Wed Thu Fri Sat Sun',
    prazdne: 'Opening hours are not set yet or the service is closed.',
  },
  pl: {
    nadpis: 'Godziny otwarcia',
    zavriet: 'Zamknij',
    dni: 'Pon Wt Śr Czw Pt Sob Niedz',
    prazdne: 'Godziny otwarcia nie są jeszcze ustawione lub placówka jest zamknięta.',
  },
  de: {
    nadpis: 'Öffnungszeiten',
    zavriet: 'Schließen',
    dni: 'Mo Di Mi Do Fr Sa So',
    prazdne: 'Öffnungszeiten sind noch nicht eingestellt oder geschlossen.',
  },
  hu: {
    nadpis: 'Nyitvatartás',
    zavriet: 'Bezárás',
    dni: 'H K Sze Cs P Szo V',
    prazdne: 'A nyitvatartás még nincs beállítva, vagy zárt.',
  },
};

/** Každý deň má iný čas, aby sa dalo overiť priradenie; kľúče sú zámerne od nedele, server poradie nezaručuje. */
const HODINY = {
  sunday: { enabled: true, from: '07:00', to: '08:00' },
  saturday: { enabled: true, from: '06:00', to: '07:00' },
  friday: { enabled: true, from: '05:00', to: '06:00' },
  thursday: { enabled: true, from: '04:00', to: '05:00' },
  wednesday: { enabled: true, from: '03:00', to: '04:00' },
  tuesday: { enabled: true, from: '02:00', to: '03:00' },
  monday: { enabled: true, from: '01:00', to: '02:00' },
} as OpeningHours;

/** Riadky od pondelka po nedeľu tak, ako ich okno musí ukázať. */
const riadkyPre = (dni: string) =>
  dni.split(' ').map((den, i) => [den, `0${i + 1}:00 – 0${i + 2}:00`]);

/** Karta dostáva preklad z providera rovnako ako vo výsledkoch vyhľadávania. */
function Karta() {
  const { t } = useLanguage();
  const vlastnosti = {
    offer: { id: 5, category: 'Kategória', subcategory: 'Podkategória', description: 'Popis', opening_hours: HODINY },
    accountType: 'business',
    t,
    isFlipped: true,
    onToggleFlip: jest.fn(),
  } as unknown as React.ComponentProps<typeof ProfileOfferCard>;
  return <ProfileOfferCardWithHours {...vlastnosti} />;
}

/** Vykreslí obsah v danom jazyku; čerstvý odhad krajiny zabráni tomu, aby provider volal sieť. */
function vJazyku(locale: Locale, obsah: React.ReactElement) {
  localStorage.setItem('appLocale', locale);
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  return render(<LanguageProvider>{obsah}</LanguageProvider>);
}

/** Dvojice „deň, čas“ v poradí, v akom ich okno ukazuje. */
const riadky = () =>
  Array.from(screen.getByRole('dialog').querySelectorAll('.tabular-nums')).map((cas) => [
    cas.previousElementSibling?.textContent,
    cas.textContent,
  ]);

beforeEach(() => localStorage.clear());

describe('otváracie hodiny v jazyku aplikácie', () => {
  it.each(LOCALES)('jazyk %s: karta vo výsledkoch otvorí preložené okno s dňami od pondelka', (locale) => {
    const { nadpis, zavriet, dni } = TEXTY[locale];
    vJazyku(locale, <Karta />);

    fireEvent.click(screen.getByRole('button', { name: nadpis }));

    expect(screen.getByRole('dialog')).toHaveAccessibleName(nadpis);
    expect(screen.getByRole('button', { name: zavriet })).toBeInTheDocument();
    expect(riadky()).toEqual(riadkyPre(dni));
  });

  it.each(LOCALES)('jazyk %s: okno bez zapnutého dňa ukáže preložený prázdny stav', (locale) => {
    const zatvorene = { monday: { enabled: false, from: '01:00', to: '02:00' } } as OpeningHours;
    vJazyku(locale, <ProfileOpeningHoursMobileModal hours={zatvorene} onClose={jest.fn()} />);

    expect(screen.getByRole('dialog')).toHaveTextContent(TEXTY[locale].prazdne);
    expect(riadky()).toEqual([]);
  });
});
