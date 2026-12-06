import { AxiosError } from 'axios';

import { getApiErrorMessage } from '../apiError';

/**
 * Odpoveď servera bez použiteľného textu (nález 412): knižnica axios pri odpovedi s chybovým stavom hlási anglickú
 * vetu („Request failed with status code 502“). Používateľ má dostať záložný text miesta, kde chyba vznikla.
 */

/** Chyba axiosu tak, ako ju knižnica hlási pri odpovedi s chybovým stavom: s `response` a anglickou hláškou. */
function chybaSOdpovedou(status: number, data: unknown): AxiosError {
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    data,
  } as never);
}

describe('getApiErrorMessage: odpoveď servera bez použiteľného textu', () => {
  it.each([
    ['502 s HTML z brány', 502, '<html><body><h1>502 Bad Gateway</h1></body></html>'],
    ['502 s prázdnym telom', 502, ''],
    ['504 s prázdnym telom', 504, ''],
    ['504 bez tela', 504, undefined],
    ['403 z ochrany CSRF s obyčajným textom', 403, 'CSRF token missing'],
    ['500 s prázdnym objektom', 500, {}],
    ['500 s objektom bez textu', 500, { code: 'INTERNAL_ERROR', timestamp: '2026-12-06T10:00:00Z' }],
    ['404 s telom null', 404, null],
  ])('%s vráti záložný text, nie anglickú vetu knižnice', (_nazov, status, data) => {
    const error = chybaSOdpovedou(status, data);

    expect(error.message).toBe(`Request failed with status code ${status}`);
    expect(getApiErrorMessage(error, 'Záložný text')).toBe('Záložný text');
  });

  it('prázdny alebo medzerový text servera nie je použiteľný, vráti sa záložný text', () => {
    const error = chybaSOdpovedou(502, { error: '   ', detail: '', message: ' ' });

    expect(getApiErrorMessage(error, 'Záložný text')).toBe('Záložný text');
  });

  it.each([
    ['error', { error: 'Chyba servera.' }, 'Chyba servera.'],
    ['detail', { detail: 'Neplatná požiadavka.' }, 'Neplatná požiadavka.'],
    ['message', { message: 'Správa servera.' }, 'Správa servera.'],
    ['chyba poľa žiadosti', { offer_id: ['Ponuka neexistuje.'] }, 'Ponuka neexistuje.'],
  ])('text servera (%s) má prednosť pred záložným textom aj pri stave 502', (_nazov, data, ocakavany) => {
    expect(getApiErrorMessage(chybaSOdpovedou(502, data), 'Záložný text')).toBe(ocakavany);
  });

  it('objekt s odpoveďou servera bez textu a s vlastnou správou vráti záložný text', () => {
    const error = { message: 'Anglická správa', response: { status: 502, data: '' } };

    expect(getApiErrorMessage(error, 'Záložný text')).toBe('Záložný text');
  });

  it('chyba bez odpovede servera s vlastnou správou ostáva ako doteraz', () => {
    expect(getApiErrorMessage(new Error('Odstránenie obrázka zlyhalo'), 'Záložný text')).toBe(
      'Odstránenie obrázka zlyhalo'
    );
    expect(getApiErrorMessage({ message: 'Vlastná správa' }, 'Záložný text')).toBe('Vlastná správa');
  });

  it('chyba bez odpovede servera a bez správy vráti záložný text', () => {
    expect(getApiErrorMessage(new Error(''), 'Záložný text')).toBe('Záložný text');
    expect(getApiErrorMessage(undefined, 'Záložný text')).toBe('Záložný text');
  });
});
