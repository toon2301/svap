/**
 * Výber viditeľných označených používateľov (nálezy 359 a 372, rozhodnutie R94).
 *
 * Majiteľ 30. 11. 2026: zbalený riadok ukáže najviac tri mená, od štvrtého sa ukáže „Viac“. Vlastné označenie prihláseného sa
 * ukáže vždy medzi tromi, na prvom mieste (aby mal „x“ na dosah); pri troch a menej označených sa poradie nemení.
 */

import type { FeedTaggedUser } from '@/lib/feedApi';
import { splitVisibleTagged, VISIBLE_TAGGED_LIMIT, withoutOwnTag } from '../feedTaggedVisible';

function oznaceny(id: number, vlastne?: boolean): FeedTaggedUser {
  return {
    id,
    display_name: `Označený ${id}`,
    slug: `oznaceny-${id}`,
    user_type: 'individual',
    avatar_url: null,
    can_remove_tag: vlastne,
  };
}

function zoznam(pocet: number, vlastneId?: number): FeedTaggedUser[] {
  return Array.from({ length: pocet }, (_unused, index) =>
    oznaceny(index + 1, vlastneId === index + 1 ? true : undefined),
  );
}

const idecka = (pouzivatelia: FeedTaggedUser[]) => pouzivatelia.map((pouzivatel) => pouzivatel.id);

describe('výber viditeľných označených', () => {
  it('zbalený riadok ukáže najviac tri mená', () => {
    expect(VISIBLE_TAGGED_LIMIT).toBe(3);
  });

  it.each([0, 1, 2, 3])('pri %i označených sa nič neskryje a poradie ostane zo servera', (pocet) => {
    const rozdelenie = splitVisibleTagged(zoznam(pocet));

    expect(idecka(rozdelenie.visible)).toEqual(idecka(zoznam(pocet)));
    expect(rozdelenie.hidden).toEqual([]);
  });

  it('pri štyroch označených ukáže prvé tri a štvrtého skryje', () => {
    const rozdelenie = splitVisibleTagged(zoznam(4));

    expect(idecka(rozdelenie.visible)).toEqual([1, 2, 3]);
    expect(idecka(rozdelenie.hidden)).toEqual([4]);
  });

  it('pri desiatich označených ukáže prvé tri a sedem skryje v poradí zo servera', () => {
    const rozdelenie = splitVisibleTagged(zoznam(10));

    expect(idecka(rozdelenie.visible)).toEqual([1, 2, 3]);
    expect(idecka(rozdelenie.hidden)).toEqual([4, 5, 6, 7, 8, 9, 10]);
  });

  it('vlastné označenie na siedmom mieste ide medzi viditeľných na prvé miesto', () => {
    const rozdelenie = splitVisibleTagged(zoznam(10, 7));

    expect(idecka(rozdelenie.visible)).toEqual([7, 1, 2]);
    expect(idecka(rozdelenie.hidden)).toEqual([3, 4, 5, 6, 8, 9, 10]);
  });

  it('vlastné označenie na štvrtom mieste vytlačí z viditeľných posledného cudzieho, nie seba', () => {
    const rozdelenie = splitVisibleTagged(zoznam(4, 4));

    expect(idecka(rozdelenie.visible)).toEqual([4, 1, 2]);
    expect(idecka(rozdelenie.hidden)).toEqual([3]);
  });

  it('vlastné označenie na prvom mieste ostáva prvé', () => {
    const rozdelenie = splitVisibleTagged(zoznam(6, 1));

    expect(idecka(rozdelenie.visible)).toEqual([1, 2, 3]);
    expect(idecka(rozdelenie.hidden)).toEqual([4, 5, 6]);
  });

  it('pri troch označených sa vlastné označenie nepresúva', () => {
    const rozdelenie = splitVisibleTagged(zoznam(3, 3));

    expect(idecka(rozdelenie.visible)).toEqual([1, 2, 3]);
    expect(rozdelenie.hidden).toEqual([]);
  });

  it('viditeľní a skrytí spolu dajú všetkých označených bez straty a bez opakovania', () => {
    for (const vlastne of [undefined, 1, 5, 10]) {
      const rozdelenie = splitVisibleTagged(zoznam(10, vlastne));
      const spolu = [...rozdelenie.visible, ...rozdelenie.hidden];

      expect([...idecka(spolu)].sort((a, b) => a - b)).toEqual(idecka(zoznam(10)));
    }
  });

  it('príznak `can_remove_tag: false` ani chýbajúci príznak nepovažuje označenie za vlastné', () => {
    const pouzivatelia = zoznam(5);
    pouzivatelia[4] = { ...pouzivatelia[4], can_remove_tag: false };

    expect(idecka(splitVisibleTagged(pouzivatelia).visible)).toEqual([1, 2, 3]);
  });

  it('vstupný zoznam sa nemení', () => {
    const pouzivatelia = zoznam(8, 6);
    const kopia = idecka(pouzivatelia);

    splitVisibleTagged(pouzivatelia);

    expect(idecka(pouzivatelia)).toEqual(kopia);
  });

  it('vlastný limit rozdelí zoznam podľa zadanej hranice', () => {
    const rozdelenie = splitVisibleTagged(zoznam(5), 2);

    expect(idecka(rozdelenie.visible)).toEqual([1, 2]);
    expect(idecka(rozdelenie.hidden)).toEqual([3, 4, 5]);
  });
});

describe('označení bez vlastného označenia', () => {
  it('odstráni len označenie s príznakom `can_remove_tag: true`', () => {
    expect(idecka(withoutOwnTag(zoznam(4, 2)))).toEqual([1, 3, 4]);
  });

  it('bez vlastného označenia vráti rovnaký obsah a vstup nezmení', () => {
    const pouzivatelia = zoznam(4);

    expect(idecka(withoutOwnTag(pouzivatelia))).toEqual([1, 2, 3, 4]);
    expect(idecka(pouzivatelia)).toEqual([1, 2, 3, 4]);
  });

  it('prázdny zoznam ostane prázdny', () => {
    expect(withoutOwnTag([])).toEqual([]);
  });
});
