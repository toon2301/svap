/**
 * Kedy má ponuka nastavenú otváraciu dobu (tlačidlo „Otváracia doba“ na karte a v detaile ponuky, nález 506).
 */

import { HOURS_DAYS } from './profileOffersTypes';
import type { OpeningHours } from '../skills/skillDescriptionModal/types';

/**
 * Vráti otváraciu dobu, ak má aspoň jeden zapnutý deň v týždni, inak `null`. Prázdny objekt, `null` aj samé vypnuté
 * dni znamenajú, že nastavená nie je (editor vypnutý deň z údajov maže).
 */
export function activeOpeningHours(hours: OpeningHours | null | undefined): OpeningHours | null {
  return hours && HOURS_DAYS.some(({ key }) => hours[key]?.enabled === true) ? hours : null;
}
