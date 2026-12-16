/**
 * Čítanie cieľovej adresy v dashboarde: nepriateľské vstupy (nález 3).
 *
 * `getDashboardModuleFromTarget` nemá `try/catch` okolo `new URL`, lebo predpona `/dashboard`
 * zaručuje platnú adresu. Zvyšné dve čítačky (`getDashboardUserIdentifierFromTarget` a
 * `getDashboardHighlightIdFromTarget`) `try/catch` potrebujú: `new URL` odmietne napríklad `//`
 * alebo `http://[::`. Tento súbor stráži obe tvrdenia.
 */

import { describe, expect, it } from '@jest/globals';
import {
  getDashboardHighlightIdFromTarget,
  getDashboardModuleFromTarget,
  getDashboardUserIdentifierFromTarget,
} from './dashboardTargetUrl';
import { ADRESY_KTORE_URL_ODMIETNE, nepriateliskeVstupy } from './nepriateliskeVstupyTestUtils';

const PREDPONY = [
  '/dashboard/',
  '/dashboard/users/',
  '/dashboard/users/jana/portfolio/',
  '/dashboard/requests/',
];

describe('getDashboardModuleFromTarget: nepriateľské vstupy bez try/catch', () => {
  it('s predponou dashboardu nikdy nevyhodí výnimku a vráti názov modulu alebo null', () => {
    const vstupy = ['/dashboard', ...nepriateliskeVstupy(PREDPONY)];

    const zlyhania: string[] = [];
    for (const vstup of vstupy) {
      try {
        const modul = getDashboardModuleFromTarget(vstup);
        if (modul !== null && modul.length === 0) {
          zlyhania.push(`prázdny modul: ${JSON.stringify(vstup.slice(0, 40))}`);
        }
      } catch {
        zlyhania.push(`výnimka: ${JSON.stringify(vstup.slice(0, 40))}`);
      }
    }

    expect(vstupy.length).toBeGreaterThan(9000);
    expect(zlyhania).toEqual([]);
  });

  it('bez predpony dashboardu dá null aj pre adresy, ktoré `new URL` odmietne', () => {
    for (const adresa of ADRESY_KTORE_URL_ODMIETNE) {
      expect(() => new URL(adresa, 'https://swaply.local')).toThrow();
    }

    for (const adresa of ADRESY_KTORE_URL_ODMIETNE) {
      expect(getDashboardModuleFromTarget(adresa)).toBeNull();
    }
  });
});

describe('čítačky adresy, ktoré try/catch potrebujú', () => {
  it.each(ADRESY_KTORE_URL_ODMIETNE)(
    'adresu %j `new URL` odmietne, no čítačky vrátia null',
    (adresa) => {
      expect(() => new URL(adresa, 'https://swaply.local')).toThrow();

      expect(getDashboardUserIdentifierFromTarget(adresa)).toBeNull();
      expect(getDashboardHighlightIdFromTarget(adresa)).toBeNull();
    },
  );
});
