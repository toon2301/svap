/**
 * Poistka názvov súborov (nález 381): v jednom priečinku `src` sa žiadne dva súbory nesmú líšiť len veľkosťou písmen v názve
 * (`FeedKeyboardDiagnostics.tsx` a `feedKeyboardDiagnostics.ts`, alebo `Foo.test.tsx` a `foo.test.tsx`).
 *
 * Prečo: na Linuxe (CI aj Railway) také súbory vedľa seba fungujú, no na Windows a predvolene aj na macOS sa nedajú rozlíšiť:
 * `tsc` hlási TS1149, TS1261 a TS1192 a čerstvý checkout ukazuje miestnu zmenu jedného z nich, lebo druhý ho prepíše. Na Linuxe
 * túto chybu nezachytí nič iné než táto poistka.
 *
 * Poistka prejde celý strom `src` a porovná názvy bez poslednej prípony; hlási aj dva súbory, ktorých celé názvy sa líšia len
 * veľkosťou písmen (`Foo.ts` a `Foo.TS`), lebo na Windows a macOS je to jedna cesta. Rovnaký názov s inou príponou (`Foo.ts` a
 * `Foo.tsx`), súbor a jeho test (`foo.ts` a `foo.test.ts`) ani súbory s rovnakým názvom v rôznych priečinkoch kolíziou nie sú.
 *
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';

const SRC_DIR = path.join(process.cwd(), 'src');
const IGNORED_DIRECTORIES = new Set(['node_modules', '.next']);

/** Relatívne cesty všetkých súborov pod `directory` (lomky ako v gite), bez ignorovaných priečinkov. */
function listFiles(directory: string, relativeTo: string): string[] {
  const result: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) result.push(...listFiles(path.join(directory, entry.name), relativeTo));
    } else {
      result.push(path.relative(relativeTo, path.join(directory, entry.name)).split(path.sep).join('/'));
    }
  }
  return result;
}

/** Názov súboru bez poslednej prípony (`Foo.test.tsx` → `Foo.test`). */
function stemOf(file: string): string {
  return path.posix.basename(file, path.posix.extname(file));
}

/**
 * Je skupina súborov z jedného priečinka, ktorých názov bez poslednej prípony je po zmenšení písmen rovnaký, kolíziou? Je ňou,
 * ak sa v nej líšia názvy bez prípony (`Foo.tsx` a `foo.ts`), alebo ak sa dva celé názvy líšia len veľkosťou písmen (`Foo.ts` a
 * `Foo.TS`): cesty sú jedinečné, takže menej rôznych názvov po zmenšení písmen než súborov znamená presne to.
 */
function isCollision(group: string[]): boolean {
  const differentStems = new Set(group.map(stemOf)).size > 1;
  const lowerCaseNames = new Set(group.map((file) => path.posix.basename(file).toLowerCase()));
  return differentStems || lowerCaseNames.size < group.length;
}

/**
 * Skupiny súborov z jedného priečinka, ktorých názov bez poslednej prípony je po zmenšení písmen rovnaký a ktoré sú kolíziou
 * (`isCollision`). Cesty v skupine sú zoradené.
 */
function findCaseCollisions(files: string[]): string[][] {
  const byKey = new Map<string, string[]>();
  for (const file of files) {
    const key = `${path.posix.dirname(file)}/${stemOf(file).toLowerCase()}`;
    byKey.set(key, [...(byKey.get(key) ?? []), file]);
  }
  return [...byKey.values()].filter(isCollision).map((group) => [...group].sort());
}

describe('názvy súborov v `src`', () => {
  it('v žiadnom priečinku sa dva súbory nelíšia len veľkosťou písmen v názve', () => {
    const files = listFiles(SRC_DIR, SRC_DIR);

    // Prázdny zoznam by prešiel vždy: poistka musí naozaj prejsť strom (inak by tichá zmena cesty vypla kontrolu).
    expect(files.length).toBeGreaterThan(500);
    expect(findCaseCollisions(files)).toEqual([]);
  });
});

describe('hľadanie kolízií názvov súborov', () => {
  it('nájde komponent a modul, ktoré sa líšia len veľkosťou prvého písmena (vzor z nálezu 381)', () => {
    const files = ['feed/FeedKeyboardDiagnostics.tsx', 'feed/feedKeyboardDiagnostics.ts', 'feed/FeedPhotoViewer.tsx'];

    expect(findCaseCollisions(files)).toEqual([['feed/FeedKeyboardDiagnostics.tsx', 'feed/feedKeyboardDiagnostics.ts']]);
  });

  it('nájde aj dva súbory testov s rovnakým názvom v rôznej veľkosti písmen', () => {
    const files = ['feed/__tests__/FeedKeyboardDiagnostics.test.tsx', 'feed/__tests__/feedKeyboardDiagnostics.test.tsx'];

    expect(findCaseCollisions(files)).toHaveLength(1);
  });

  it('nájde aj súbory, ktoré sa líšia len veľkosťou písmen v prípone (`Foo.ts` a `Foo.TS`)', () => {
    const files = ['a/Foo.ts', 'a/Foo.TS'];

    expect(findCaseCollisions(files)).toEqual([[...files].sort()]);
  });

  it('nehlási dve rôzne prípony, ani keď sa líšia aj veľkosťou písmen (`Foo.ts` a `Foo.TSX`)', () => {
    const files = ['a/Foo.ts', 'a/Foo.TSX'];

    expect(findCaseCollisions(files)).toEqual([]);
  });

  it('nehlási rovnaký názov s inou príponou, súbor a jeho test ani rovnaký názov v rôznych priečinkoch', () => {
    const files = [
      'a/Foo.ts',
      'a/Foo.tsx',
      'a/foo.test.ts',
      'a/bar.ts',
      'a/bar.test.ts',
      'b/Foo.ts',
      'b/foo.test.ts',
      'c/foo.ts',
    ];

    expect(findCaseCollisions(files)).toEqual([]);
  });

  it('rozlíši názvy s viacerými bodkami podľa poslednej prípony', () => {
    const files = ['x/FeedPhotoViewer.diagnostika.test.tsx', 'x/feedphotoviewer.diagnostika.test.tsx'];

    expect(findCaseCollisions(files)).toEqual([[...files].sort()]);
  });
});
