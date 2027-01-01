/**
 * Zhrnutie otváracej doby v editore (počítač aj mobil) v jazyku aplikácie.
 */

import { HOURS_DAYS } from '../../profile/profileOffersTypes';
import { weekdayLabel } from '@/lib/weekdayLabel';
import type { OpeningHours } from './types';

type Group = { from: string; to: string; days: string[] };

/**
 * Po sebe idúce zapnuté dni s rovnakým časom tvoria rozsah („Po–Pi: 08:00–16:00“). Zatvorený deň rozsah ukončí,
 * aby sa medzera nestratila („Po: …, St–Pi: …“). Poradie dní určuje `HOURS_DAYS`, nie poradie kľúčov v údajoch.
 */
export function openingHoursSummary(hours: OpeningHours, locale: string): string {
  const groups: Group[] = [];
  let open: Group | null = null;

  for (const day of HOURS_DAYS) {
    const data = hours[day.key];
    if (!data?.enabled) {
      open = null;
      continue;
    }
    const from = data.from || '00:00';
    const to = data.to || '23:59';
    const label = weekdayLabel(day.key, locale);
    if (open && open.from === from && open.to === to) {
      open.days.push(label);
    } else {
      open = { from, to, days: [label] };
      groups.push(open);
    }
  }

  return groups
    .map(({ from, to, days }) => {
      const range = days.length === 1 ? days[0] : `${days[0]}–${days[days.length - 1]}`;
      return `${range}: ${from}–${to}`;
    })
    .join(', ');
}
