/**
 * Kontrola mena: dĺžka sa počíta po zložení diakritiky na NFC (nález 409, rozhodnutie R106 A).
 *
 * Server pred kontrolou zloží meno na NFC (`validate_person_name`), takže „Á“ zapísané ako písmeno `A` a kombinujúce
 * znamienko má dĺžku 1. Frontend musí počítať rovnako, inak by kontrola v okne Meno a v poli mena rozhodla inak ako
 * server. Kombinujúce znamienka sa píšu cez `String.fromCharCode`, aby sa v zdrojovom kóde nedali zameniť s hotovým
 * písmenom „Á“.
 */
import { isFullNameTooShort } from '../fullNameCheck';

/** Kombinujúce akútové znamienko (U+0301): `A` + znamienko je rozložené „Á“. */
const AKUT = String.fromCharCode(0x0301);
/** Kombinujúce dve bodky (U+0308): `a` + znamienko je rozložené „ä“. */
const DVE_BODKY = String.fromCharCode(0x0308);

const ROZLOZENE_A_AKUT = `A${AKUT}`;
/** Hotové písmeno „Á“ (U+00C1) v jednom znaku. */
const HOTOVE_A_AKUT = String.fromCharCode(0x00c1);
/** Ligatúra fi (U+FB01) je jedno písmeno; NFKC by ju rozložilo na dve písmená, NFC nie. */
const LIGATURA_FI = String.fromCharCode(0xfb01);

describe('isFullNameTooShort: rozložená diakritika (nález 409, NFC)', () => {
  it('rozložené „Á“ má dve časti, ale ako meno je to jedno písmeno, takže je príliš krátke', () => {
    expect(ROZLOZENE_A_AKUT.length).toBe(2);
    expect(isFullNameTooShort(ROZLOZENE_A_AKUT, 'personal')).toBe(true);
  });

  it('rozložené „Ál“ ako meno je dvojpísmenové, takže nie je príliš krátke', () => {
    expect(isFullNameTooShort(`${ROZLOZENE_A_AKUT}l`, 'personal')).toBe(false);
  });

  it('rozložené „Á“ ako meno pred priezviskom je príliš krátke', () => {
    expect(isFullNameTooShort(`${ROZLOZENE_A_AKUT} Nováková`, 'personal')).toBe(true);
  });

  it('rozložené „Á“ ako priezvisko je platné (priezvisko smie mať jedno písmeno)', () => {
    expect(isFullNameTooShort(`Jana ${ROZLOZENE_A_AKUT}`, 'personal')).toBe(false);
  });

  it('rozložené „ä“ v mene sa neráta dvakrát: „Mä“ je dvojpísmenové meno', () => {
    expect(isFullNameTooShort(`Ma${DVE_BODKY}`, 'personal')).toBe(false);
  });

  it('firemný účet: rozložené „Á“ je príliš krátky názov, rozložené „Ál“ nie', () => {
    expect(isFullNameTooShort(ROZLOZENE_A_AKUT, 'business')).toBe(true);
    expect(isFullNameTooShort(`${ROZLOZENE_A_AKUT}l`, 'business')).toBe(false);
  });

  it('ligatúra fi je jedno písmeno (NFC ju nerozkladá ako NFKC), takže ako meno je príliš krátka', () => {
    expect(LIGATURA_FI.length).toBe(1);
    expect(isFullNameTooShort(LIGATURA_FI, 'personal')).toBe(true);
    expect(isFullNameTooShort(`${LIGATURA_FI}a`, 'personal')).toBe(false);
  });

  it('hotové „Á“ sa správa rovnako ako rozložené', () => {
    expect(isFullNameTooShort(HOTOVE_A_AKUT, 'personal')).toBe(true);
    expect(isFullNameTooShort(`${HOTOVE_A_AKUT}l`, 'personal')).toBe(false);
  });
});
