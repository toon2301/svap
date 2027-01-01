/**
 * Zhrnutie otváracej doby v editore: rozsah tvoria len po sebe idúce zapnuté dni s rovnakým časom.
 */

import { openingHoursSummary } from '../skillDescriptionModal/openingHoursSummary';
import type { OpeningHours } from '../skillDescriptionModal/types';

const denne = { enabled: true, from: '08:00', to: '16:00' };
const doobeda = { enabled: true, from: '09:00', to: '12:00' };

const zhrnutie = (hodiny: OpeningHours) => openingHoursSummary(hodiny, 'sk');

describe('zhrnutie otváracej doby', () => {
  it('zatvorený utorok rozdelí rozsah na dve časti', () => {
    const hodiny = { monday: denne, wednesday: denne, thursday: denne, friday: denne };

    expect(zhrnutie(hodiny)).toBe('Po: 08:00–16:00, St–Pi: 08:00–16:00');
  });

  it('deň uložený ako vypnutý rozdelí rozsah rovnako ako chýbajúci', () => {
    const hodiny = { monday: denne, tuesday: { ...denne, enabled: false }, wednesday: denne };

    expect(zhrnutie(hodiny)).toBe('Po: 08:00–16:00, St: 08:00–16:00');
  });

  it('samotný pondelok a nedeľa netvoria rozsah', () => {
    expect(zhrnutie({ monday: denne, sunday: denne })).toBe('Po: 08:00–16:00, Ne: 08:00–16:00');
  });

  it('celý týždeň s rovnakým časom je jeden rozsah', () => {
    const hodiny = {
      monday: denne,
      tuesday: denne,
      wednesday: denne,
      thursday: denne,
      friday: denne,
      saturday: denne,
      sunday: denne,
    };

    expect(zhrnutie(hodiny)).toBe('Po–Ne: 08:00–16:00');
  });

  it('dva susedné dni na konci týždňa tvoria rozsah', () => {
    expect(zhrnutie({ saturday: doobeda, sunday: doobeda })).toBe('So–Ne: 09:00–12:00');
  });

  it('iný čas uprostred týždňa rozsah ukončí', () => {
    const hodiny = { monday: denne, tuesday: denne, wednesday: doobeda, thursday: denne, friday: denne };

    expect(zhrnutie(hodiny)).toBe('Po–Ut: 08:00–16:00, St: 09:00–12:00, Št–Pi: 08:00–16:00');
  });

  it('rovnaký začiatok s iným koncom netvorí rozsah', () => {
    expect(zhrnutie({ monday: denne, tuesday: { ...denne, to: '12:00' } })).toBe('Po: 08:00–16:00, Ut: 08:00–12:00');
  });

  it('poradie dní neurčuje poradie kľúčov v údajoch zo servera', () => {
    const hodiny = { friday: denne, wednesday: denne, monday: denne, thursday: denne };

    expect(zhrnutie(hodiny)).toBe('Po: 08:00–16:00, St–Pi: 08:00–16:00');
  });

  it('chýbajúci začiatok a koniec sa doplnia na celý deň', () => {
    expect(zhrnutie({ monday: { enabled: true, from: '', to: '' } })).toBe('Po: 00:00–23:59');
  });

  it('bez zapnutého dňa je zhrnutie prázdne', () => {
    expect(zhrnutie({})).toBe('');
    expect(zhrnutie({ monday: { ...denne, enabled: false } })).toBe('');
  });

  it('názvy dní sú v jazyku aplikácie', () => {
    expect(openingHoursSummary({ monday: denne, wednesday: denne, thursday: denne }, 'en')).toBe(
      'Mon: 08:00–16:00, Wed–Thu: 08:00–16:00',
    );
  });
});
