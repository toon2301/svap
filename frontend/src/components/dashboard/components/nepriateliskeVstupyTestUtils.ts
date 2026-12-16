/**
 * Pomocníci pre testy nepriateľských vstupov v adresách dashboardu (nálezy 3 a 23).
 *
 * Jest ich nezbiera ako testy (nie sú v `__tests__` ani `*.test.*`). Vstupy sú pri každom behu
 * rovnaké, takže pád testu sa dá zopakovať.
 */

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
export const ADRESY_KTORE_URL_ODMIETNE = ['//', 'http://', 'https://[', '//x:99999999', 'http://a b', 'http://[::'];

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

/**
 * Pre každú predponu: predpona + 1 kus, predpona + 2 kusy a predpona + náhodný reťazec.
 * Slúži na dôkaz, že funkcia s danou predponou nikdy nevyhodí výnimku.
 */
export function nepriateliskeVstupy(predpony: readonly string[]): string[] {
  const vstupy: string[] = [];
  for (const predpona of predpony) {
    for (const a of NEPRIATELSKE_KUSY) {
      vstupy.push(predpona + a);
      for (const b of NEPRIATELSKE_KUSY) vstupy.push(predpona + a + b);
    }
    for (const nahodny of nahodneRetazce(2000)) vstupy.push(predpona + nahodny);
  }
  return vstupy;
}
