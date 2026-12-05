/**
 * Kontrola mena: priezvisko z jedného písmena je platné, meno z jedného písmena nie (nález 408, rozhodnutie R105).
 *
 * Mobil (okno Meno) aj počítač (pole mena) používajú tú istú funkciu, takže pravidlo platí na oboch. Server prijme
 * priezvisko od 1 znaku a meno od 2 znakov (`validate_person_name`), preto sa tu kontroluje len meno.
 */
import { isFullNameTooShort, MIN_NAME_LENGTH } from '../fullNameCheck';

describe('isFullNameTooShort: priezvisko z jedného písmena (nález 408, R105)', () => {
  it('meno aj názov firmy majú najmenej 2 znaky', () => {
    expect(MIN_NAME_LENGTH).toBe(2);
  });

  it.each([
    ['Jana T', 'meno a priezvisko z jedného písmena'],
    ['Jana Mária T', 'dve mená a priezvisko z jedného písmena'],
    ['A Mária T', 'meno je všetko okrem posledného slova, takže „A Mária“ stačí'],
    ['Anna-Mária T', 'meno s pomlčkou a priezvisko z jedného písmena'],
    ['Jana Á', 'priezvisko z jedného písmena s diakritikou'],
    ['Jo B', 'najkratšie meno a priezvisko z jedného písmena'],
    ['  Jana    T  ', 'medzery okolo a medzi slovami'],
    ['Jana \u{1D400}', 'priezvisko z jedného znaku mimo základnej roviny'],
  ])('osobný účet: „%s“ (%s) nie je príliš krátke', (hodnota) => {
    expect(isFullNameTooShort(hodnota, 'personal')).toBe(false);
  });

  it.each([
    ['A Nováková', 'meno z jedného písmena a dlhé priezvisko'],
    ['A T', 'meno aj priezvisko z jedného písmena'],
    ['  A   T  ', 'meno z jedného písmena s medzerami okolo'],
    ['A', 'jedno samostatné písmeno sa berie ako meno'],
    ['\u{1D400} Nováková', 'meno z jedného znaku mimo základnej roviny'],
  ])('osobný účet: „%s“ (%s) ostáva príliš krátke', (hodnota) => {
    expect(isFullNameTooShort(hodnota, 'personal')).toBe(true);
  });

  it.each([
    ['A', true],
    ['Ab', false],
    ['A B', false],
  ])('firemný účet: názov „%s“ je príliš krátky = %s (názov firmy od 2 znakov)', (hodnota, ocakavane) => {
    expect(isFullNameTooShort(hodnota, 'business')).toBe(ocakavane);
  });
});
