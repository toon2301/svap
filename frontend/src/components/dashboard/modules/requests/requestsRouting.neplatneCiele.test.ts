/**
 * `parseRequestsTargetUrl`: adresy s inou cestou a nepriateľské vstupy (nález 23).
 *
 * Funkcia nemá `try/catch` okolo `new URL`, lebo predpona `/dashboard/requests`
 * zaručuje platnú adresu. Tento súbor to stráži: žiadny vstup s touto predponou
 * nesmie vyhodiť výnimku a cesta, ktorá nie je zoznam žiadostí, dá `null`.
 */

import { describe, expect, it } from '@jest/globals';
import { parseRequestsTargetUrl, type RequestsRouteSelection } from './requestsRouting';

const PREDPONY = [
  '/dashboard/requests',
  '/dashboard/requests?',
  '/dashboard/requests/',
  '/dashboard/requests#',
];

const NEPRIATELSKE_KUSY = [
  '',
  '%',
  '%zz',
  '%00',
  '\u0000',
  '\\',
  '\\\\',
  '//',
  '///',
  '@',
  ':',
  '::',
  '[',
  ']',
  '[::1',
  ' ',
  '\t',
  '\n',
  '\r',
  '\ud800',
  '\udfff',
  '\u{1F600}',
  '‮',
  '../',
  '..',
  '.',
  '?',
  '#',
  '&',
  '=',
  'http://',
  'https://[',
  '?status=%zz#%',
  'a'.repeat(5000),
];

/** Adresy, pri ktorých `new URL` zlyhá, ak pred ním nie je kontrola predpony. */
const ADRESY_KTORE_URL_ODMIETNE = ['//', 'http://', 'https://[', '//x:99999999', 'http://a b', 'http://[::'];

/** Opakovateľný „náhodný“ vstup: rovnaké reťazce pri každom behu. */
function nahodneRetazce(pocet: number): string[] {
  let stav = 123456789;
  const dalsie = () => {
    stav = (Math.imul(stav, 1664525) + 1013904223) >>> 0;
    return stav;
  };
  const vysledok: string[] = [];
  for (let i = 0; i < pocet; i += 1) {
    const dlzka = 1 + (dalsie() % 12);
    let retazec = '';
    for (let j = 0; j < dlzka; j += 1) retazec += String.fromCharCode(dalsie() % 0x10000);
    vysledok.push(retazec);
  }
  return vysledok;
}

function jeNullAleboPlatnyVyber(vysledok: RequestsRouteSelection | null): boolean {
  if (vysledok === null) return true;
  return (
    ['pending', 'active', 'completed', 'cancelled'].includes(vysledok.statusTab) &&
    ['received', 'sent'].includes(vysledok.tab)
  );
}

describe('parseRequestsTargetUrl: cesta, ktorá nie je zoznam žiadostí', () => {
  it.each([
    '/dashboard/requests/foo',
    '/dashboard/requests/foo/',
    '/dashboard/requests//',
    '/dashboard/requests/foo?status=active&tab=sent',
    '/dashboard/requests/../messages',
    '/dashboard/requests/%2e%2e/messages',
  ])('adresa %s dá null', (adresa) => {
    expect(parseRequestsTargetUrl(adresa)).toBeNull();
  });

  it('cesta s „../“, ktorá vedie späť na žiadosti, sa najprv zjednotí a potom prijme', () => {
    expect(parseRequestsTargetUrl('/dashboard/requests/../requests?tab=sent')).toEqual({
      statusTab: 'pending',
      tab: 'sent',
    });
  });
});

describe('parseRequestsTargetUrl: platné adresy', () => {
  it('fragment a prázdny dotaz výber nezmenia', () => {
    const predvoleny = { statusTab: 'pending', tab: 'received' };

    expect(parseRequestsTargetUrl('/dashboard/requests#sent')).toEqual(predvoleny);
    expect(parseRequestsTargetUrl('/dashboard/requests?#x')).toEqual(predvoleny);
  });

  it('lomka na konci cesty a fragment za dotazom sa prijmú', () => {
    expect(parseRequestsTargetUrl('/dashboard/requests/?status=cancelled&tab=sent#x')).toEqual({
      statusTab: 'cancelled',
      tab: 'sent',
    });
  });
});

describe('parseRequestsTargetUrl: nepriateľské vstupy', () => {
  it('s predponou žiadostí nikdy nevyhodí výnimku a vráti null alebo platný výber', () => {
    const vstupy: string[] = [];
    for (const predpona of PREDPONY) {
      for (const a of NEPRIATELSKE_KUSY) {
        vstupy.push(predpona + a);
        for (const b of NEPRIATELSKE_KUSY) vstupy.push(predpona + a + b);
      }
      for (const nahodny of nahodneRetazce(2000)) vstupy.push(predpona + nahodny);
    }

    const zlyhania: string[] = [];
    for (const vstup of vstupy) {
      try {
        if (!jeNullAleboPlatnyVyber(parseRequestsTargetUrl(vstup))) {
          zlyhania.push(`neplatný výber: ${JSON.stringify(vstup.slice(0, 40))}`);
        }
      } catch {
        zlyhania.push(`výnimka: ${JSON.stringify(vstup.slice(0, 40))}`);
      }
    }

    expect(vstupy.length).toBeGreaterThan(9000);
    expect(zlyhania).toEqual([]);
  });

  it('bez predpony žiadostí dá null aj pre adresy, ktoré `new URL` odmietne', () => {
    for (const adresa of ADRESY_KTORE_URL_ODMIETNE) {
      expect(() => new URL(adresa, 'https://swaply.local')).toThrow();
    }

    for (const adresa of ADRESY_KTORE_URL_ODMIETNE) {
      expect(parseRequestsTargetUrl(adresa)).toBeNull();
    }
  });
});
