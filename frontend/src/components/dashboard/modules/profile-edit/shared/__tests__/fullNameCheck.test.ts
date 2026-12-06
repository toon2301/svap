import { isFullNameTooShort, MIN_NAME_LENGTH } from '../fullNameCheck';

describe('isFullNameTooShort: kontrola mena pred uložením (nález 403, R100)', () => {
  it('najmenšia dĺžka je rovnaká ako na serveri (2 znaky)', () => {
    expect(MIN_NAME_LENGTH).toBe(2);
  });

  it.each([
    ['A', 'jedno písmeno'],
    ['  A  ', 'jedno písmeno s medzerami okolo'],
    ['Á', 'jedno písmeno s diakritikou'],
    ['A Nováková', 'meno z jedného písmena'],
    ['\u{1D400}', 'jeden znak mimo základnej roviny (server ho počíta ako jeden znak)'],
  ])('osobný účet: „%s“ (%s) je príliš krátke', (hodnota) => {
    expect(isFullNameTooShort(hodnota, 'personal')).toBe(true);
  });

  it.each([
    ['Jo', 'meno z dvoch písmen'],
    ['Jana', 'jedno meno'],
    ['Jana Nováková', 'meno a priezvisko'],
    ['Jana Mária Nováková', 'dve mená a priezvisko'],
    ['Anna-Mária', 'meno s pomlčkou'],
    ['Jo Ka', 'najkratšie meno aj priezvisko'],
    ['Jana T', 'priezvisko z jedného písmena (R105)'],
    ['Jana Mária T', 'priezvisko z jedného písmena pri dvoch menách (R105)'],
    ['\u{1D400}\u{1D401}', 'dva znaky mimo základnej roviny'],
  ])('osobný účet: „%s“ (%s) nie je príliš krátke', (hodnota) => {
    expect(isFullNameTooShort(hodnota, 'personal')).toBe(false);
  });

  it.each(['', '   '])('prázdne meno „%s“ sa nepovažuje za príliš krátke (jeho spracovanie sa nemení)', (hodnota) => {
    expect(isFullNameTooShort(hodnota, 'personal')).toBe(false);
    expect(isFullNameTooShort(hodnota, 'business')).toBe(false);
  });

  it.each([
    ['A', true],
    ['  A ', true],
    ['Ab', false],
    ['A B', false],
    ['Studio Anton', false],
  ])('firemný účet: názov „%s“ je príliš krátky = %s (kontroluje sa celý názov)', (hodnota, ocakavane) => {
    expect(isFullNameTooShort(hodnota, 'business')).toBe(ocakavane);
  });
});
