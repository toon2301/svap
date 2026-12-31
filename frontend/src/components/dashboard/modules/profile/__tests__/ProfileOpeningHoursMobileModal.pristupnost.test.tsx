/**
 * Okno otváracích hodín z klávesnice a pre čítačku obrazovky (pripomienka CodeRabbit k PR #386).
 */

import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import type { OpeningHours } from '../../skills/skillDescriptionModal/types';
import type ProfileOfferCard from '../ProfileOfferCard';
import { ProfileOfferCardWithHours } from '../ProfileOfferCardWithHours';
import { ProfileOpeningHoursMobileModal } from '../ProfileOpeningHoursMobileModal';

jest.mock('../offerLikesApi', () => ({ setOfferLikeState: jest.fn() }));

const HODINY = { monday: { enabled: true, from: '08:00', to: '16:00' } } as unknown as OpeningHours;

/** Spúšťač a okno tak, ako ich spájajú ponuky na mobile a hodnotenia ponuky. */
function SoSpustacom({ hodiny = HODINY, onClose }: { hodiny?: OpeningHours; onClose?: () => void }) {
  const [otvorene, setOtvorene] = useState<OpeningHours | null>(null);
  return (
    <>
      <button type="button" onClick={() => setOtvorene(hodiny)}>
        Ukázať hodiny
      </button>
      <ProfileOpeningHoursMobileModal
        hours={otvorene}
        onClose={() => {
          onClose?.();
          setOtvorene(null);
        }}
      />
      <a href="#dalej">Odkaz za spúšťačom</a>
    </>
  );
}

const spustac = () => screen.getByRole('button', { name: 'Ukázať hodiny' });
const okno = () => screen.queryByRole('dialog');
const krizik = () => screen.getByRole('button', { name: 'Zavrieť' });

/** Otvorí okno tak ako používateľ: spúšťač má najprv fokus. */
function otvor() {
  spustac().focus();
  fireEvent.click(spustac());
}

describe('okno otváracích hodín z klávesnice a pre čítačku', () => {
  it('je to modálny dialóg pomenovaný nadpisom', () => {
    render(<SoSpustacom />);
    otvor();

    expect(okno()).toHaveAttribute('aria-modal', 'true');
    expect(okno()).toHaveAccessibleName('Otváracia doba');
  });

  it('po otvorení presunie fokus na krížik', () => {
    render(<SoSpustacom />);
    otvor();

    expect(krizik()).toHaveFocus();
  });

  it.each([
    ['Tab', false],
    ['Shift+Tab', true],
  ])('%s nepustí fokus z okna', (_klaves, shiftKey) => {
    render(<SoSpustacom />);
    otvor();

    const predvolene = fireEvent.keyDown(krizik(), { key: 'Tab', shiftKey });

    // Predvolený presun prehliadača je zrušený a fokus ostáva v okne.
    expect(predvolene).toBe(false);
    expect(krizik()).toHaveFocus();
  });

  it('keď fokus ujde do pozadia, Tab ho vráti do okna', () => {
    render(<SoSpustacom />);
    otvor();

    screen.getByRole('link', { name: 'Odkaz za spúšťačom' }).focus();
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });

    expect(krizik()).toHaveFocus();
  });

  it('Escape okno zavrie a vráti fokus na spúšťač', () => {
    const onClose = jest.fn();
    render(<SoSpustacom onClose={onClose} />);
    otvor();

    fireEvent.keyDown(krizik(), { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(okno()).not.toBeInTheDocument();
    expect(spustac()).toHaveFocus();
  });

  it('krížik okno zavrie a vráti fokus na spúšťač', () => {
    render(<SoSpustacom />);
    otvor();

    fireEvent.click(krizik());

    expect(okno()).not.toBeInTheDocument();
    expect(spustac()).toHaveFocus();
  });

  it('zatvorené okno na Escape nereaguje', () => {
    const onClose = jest.fn();
    render(<SoSpustacom onClose={onClose} />);

    fireEvent.keyDown(spustac(), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('vo výsledkoch vráti fokus na tlačidlo hodín na karte', () => {
    const vlastnosti = {
      offer: { id: 5, category: 'Kategória', subcategory: 'Podkategória', description: 'Popis', opening_hours: HODINY },
      accountType: 'business',
      t: (_key: string, fallback: string) => fallback,
      isFlipped: true,
      onToggleFlip: jest.fn(),
    } as unknown as React.ComponentProps<typeof ProfileOfferCard>;
    render(<ProfileOfferCardWithHours {...vlastnosti} />);
    const hodinyNaKarte = screen.getByRole('button', { name: 'Otváracie hodiny' });

    hodinyNaKarte.focus();
    fireEvent.click(hodinyNaKarte);
    expect(krizik()).toHaveFocus();
    fireEvent.keyDown(krizik(), { key: 'Escape' });

    expect(okno()).not.toBeInTheDocument();
    expect(hodinyNaKarte).toHaveFocus();
  });
});
