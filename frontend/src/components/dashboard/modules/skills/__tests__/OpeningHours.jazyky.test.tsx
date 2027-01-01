/**
 * Editory otváracích hodín (počítač aj mobil) ukazujú dni v jazyku aplikácie, nie natvrdo po slovensky.
 * Beží so skutočným `LanguageProvider` a uloženým `appLocale`.
 */

import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import OpeningHoursContent from '../skillDescriptionModal/OpeningHoursContent';
import OpeningHoursModal from '../skillDescriptionModal/OpeningHoursModal';
import type { OpeningHours } from '../skillDescriptionModal/types';

jest.unmock('@/contexts/LanguageContext');

const LOCALES = ['sk', 'cs', 'en', 'pl', 'de', 'hu'] as const;
type Locale = (typeof LOCALES)[number];

/** Celé názvy a skratky od pondelka; slovenské sú rovnaké ako doterajšie. */
const DNI: Record<Locale, { cele: string; skratky: string }> = {
  sk: { cele: 'Pondelok Utorok Streda Štvrtok Piatok Sobota Nedeľa', skratky: 'Po Ut St Št Pi So Ne' },
  cs: { cele: 'Pondělí Úterý Středa Čtvrtek Pátek Sobota Neděle', skratky: 'Po Út St Čt Pá So Ne' },
  en: { cele: 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday', skratky: 'Mon Tue Wed Thu Fri Sat Sun' },
  pl: { cele: 'Poniedziałek Wtorek Środa Czwartek Piątek Sobota Niedziela', skratky: 'Pon Wt Śr Czw Pt Sob Niedz' },
  de: { cele: 'Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag', skratky: 'Mo Di Mi Do Fr Sa So' },
  hu: { cele: 'Hétfő Kedd Szerda Csütörtök Péntek Szombat Vasárnap', skratky: 'H K Sze Cs P Szo V' },
};

/** Pondelok až piatok rovnako, sobota inak: zhrnutie tak ukáže rozsah aj samostatný deň. */
const HODINY = {
  monday: { enabled: true, from: '09:00', to: '17:00' },
  tuesday: { enabled: true, from: '09:00', to: '17:00' },
  wednesday: { enabled: true, from: '09:00', to: '17:00' },
  thursday: { enabled: true, from: '09:00', to: '17:00' },
  friday: { enabled: true, from: '09:00', to: '17:00' },
  saturday: { enabled: true, from: '10:00', to: '12:00' },
} as OpeningHours;

const zhrnutie = (skratky: string) => {
  const d = skratky.split(' ');
  return `${d[0]}–${d[4]}: 09:00–17:00, ${d[5]}: 10:00–12:00`;
};

/** Vykreslí obsah v danom jazyku; čerstvý odhad krajiny zabráni tomu, aby provider volal sieť. */
function vJazyku(locale: Locale, obsah: React.ReactElement) {
  localStorage.setItem('appLocale', locale);
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  return render(<LanguageProvider>{obsah}</LanguageProvider>);
}

/** Mobilný editor drží hodiny u volajúceho rovnako ako `SkillsDescriptionMobileModals`. */
function MobilnyEditor({ pociatocne = HODINY }: { pociatocne?: OpeningHours }) {
  const [hodiny, setHodiny] = useState<OpeningHours>(pociatocne);
  return <OpeningHoursContent openingHours={hodiny} setOpeningHours={setHodiny} />;
}

const texty = (container: HTMLElement, selektor: string) =>
  Array.from(container.querySelectorAll(selektor)).map((prvok) => prvok.textContent);

beforeEach(() => localStorage.clear());

describe('editory otváracích hodín v jazyku aplikácie', () => {
  it.each(LOCALES)('jazyk %s: počítačový editor ukáže celé názvy, skratky aj zhrnutie', (locale) => {
    const { container } = vJazyku(
      locale,
      <OpeningHoursModal isOpen onClose={jest.fn()} onSave={jest.fn()} initialValue={HODINY} />,
    );

    expect(texty(container, 'span.sm\\:inline')).toEqual(DNI[locale].cele.split(' '));
    expect(texty(container, 'span.sm\\:hidden')).toEqual(DNI[locale].skratky.split(' '));
    expect(screen.getByText(zhrnutie(DNI[locale].skratky))).toBeInTheDocument();
  });

  it.each(LOCALES)('jazyk %s: mobilný editor ukáže celé názvy a zhrnutie', (locale) => {
    vJazyku(locale, <MobilnyEditor />);

    for (const den of DNI[locale].cele.split(' ')) {
      expect(screen.getAllByRole('button', { name: den }).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(zhrnutie(DNI[locale].skratky))).toBeInTheDocument();
  });
});

/** Pondelok až piatok s jedným časom – používateľ potom v editore vypne utorok. */
const PRACOVNE_DNI = Object.fromEntries(
  ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].map((den) => [den, { enabled: true, from: '08:00', to: '16:00' }]),
) as OpeningHours;

describe('zhrnutie po vypnutí dňa v editore', () => {
  const OCAKAVANE: Record<'sk' | 'en', { utorok: string; pred: string; po: string }> = {
    sk: { utorok: 'Utorok', pred: 'Po–Pi: 08:00–16:00', po: 'Po: 08:00–16:00, St–Pi: 08:00–16:00' },
    en: { utorok: 'Tuesday', pred: 'Mon–Fri: 08:00–16:00', po: 'Mon: 08:00–16:00, Wed–Fri: 08:00–16:00' },
  };

  /** Klikne na názov dňa (prepína ho rovnako ako prepínač vedľa neho). */
  const vypniDen = (nazov: string) => fireEvent.click(screen.getByText(nazov).closest('button') as HTMLButtonElement);

  it.each(['sk', 'en'] as const)('jazyk %s: počítačový editor ukáže medzeru', (locale) => {
    const { utorok, pred, po } = OCAKAVANE[locale];
    vJazyku(locale, <OpeningHoursModal isOpen onClose={jest.fn()} onSave={jest.fn()} initialValue={PRACOVNE_DNI} />);
    expect(screen.getByText(pred)).toBeInTheDocument();

    vypniDen(utorok);

    expect(screen.getByText(po)).toBeInTheDocument();
    expect(screen.queryByText(pred)).not.toBeInTheDocument();
  });

  it.each(['sk', 'en'] as const)('jazyk %s: mobilný editor ukáže medzeru', (locale) => {
    const { utorok, pred, po } = OCAKAVANE[locale];
    vJazyku(locale, <MobilnyEditor pociatocne={PRACOVNE_DNI} />);
    expect(screen.getByText(pred)).toBeInTheDocument();

    vypniDen(utorok);

    expect(screen.getByText(po)).toBeInTheDocument();
    expect(screen.queryByText(pred)).not.toBeInTheDocument();
  });
});
