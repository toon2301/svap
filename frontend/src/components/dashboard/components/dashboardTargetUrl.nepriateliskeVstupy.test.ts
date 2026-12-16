/**
 * Čítanie cieľovej adresy v dashboarde: nepriateľské vstupy (nálezy 3 a 26).
 *
 * `getDashboardModuleFromTarget` nemá `try/catch` okolo `new URL`, lebo predpona `/dashboard`
 * zaručuje platnú adresu. Zvyšné dve čítačky (`getDashboardUserIdentifierFromTarget` a
 * `getDashboardHighlightIdFromTarget`) `try/catch` potrebujú: `new URL` odmietne napríklad `//`
 * alebo `http://[::`. `parseDashboardHighlightId` nekontroluje `Number.isFinite`, lebo
 * `Number.isInteger` odmietne `NaN` aj nekonečno samo. Tento súbor stráži všetky tri tvrdenia.
 */

import { describe, expect, it } from '@jest/globals';
import {
  getDashboardHighlightIdFromTarget,
  getDashboardModuleFromTarget,
  getDashboardUserIdentifierFromTarget,
  parseDashboardHighlightId,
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

describe('parseDashboardHighlightId: nekonečno a text, ktorý sa naň prevedie', () => {
  it.each([-Infinity, 'Infinity', '-Infinity', 'NaN', '1e400', '-1e400'])(
    'hodnotu %p odmietne (null)',
    (hodnota) => {
      expect(parseDashboardHighlightId(hodnota)).toBeNull();
    },
  );

  it.each([
    ['007', 7],
    [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  ])('platnú hodnotu %p prijme ako %p', (hodnota, ocakavane) => {
    expect(parseDashboardHighlightId(hodnota)).toBe(ocakavane);
  });

  it.each([
    '/dashboard/profile?highlight=Infinity',
    '/dashboard/profile?highlight=1e400',
    '/dashboard/profile?offer=-Infinity',
    '/dashboard/profile?offer=NaN',
  ])('z adresy %s sa ID nezistí', (adresa) => {
    expect(getDashboardHighlightIdFromTarget(adresa)).toBeNull();
  });
});
