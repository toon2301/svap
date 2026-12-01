/**
 * Riadok označených používateľov (nálezy 359 a 372, rozhodnutie R94).
 *
 * Obyčajný text `@Meno` bez bubliny; najviac tri mená a od štvrtého „Viac“ (po ťuknutí všetci, potom „Menej“); vlastné
 * označenie prihláseného vždy medzi tromi, na prvom mieste, a „x“ len pri ňom; meno otvorí profil a pred odchodom zatvorí
 * obrazovku, z ktorej sa odchádza. Očakávané texty a triedy sú zapísané výslovne.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedPostTagsLine from '../FeedPostTagsLine';
import type { FeedTaggedUser } from '@/lib/feedApi';

const t = (_key: string, fallback?: string) => fallback ?? '';

function oznaceny(id: number, opravnenia: Partial<FeedTaggedUser> = {}): FeedTaggedUser {
  return {
    id,
    display_name: `Meno ${id}`,
    slug: `meno-${id}`,
    user_type: 'individual',
    avatar_url: null,
    can_remove_tag: false,
    ...opravnenia,
  };
}

function zoznam(pocet: number, vlastneId?: number): FeedTaggedUser[] {
  return Array.from({ length: pocet }, (_unused, index) =>
    oznaceny(index + 1, { can_remove_tag: vlastneId === index + 1 }),
  );
}

function vykresli(
  pouzivatelia: FeedTaggedUser[],
  vlastnosti: Partial<React.ComponentProps<typeof FeedPostTagsLine>> = {},
) {
  const onRemoveOwn = jest.fn();
  const view = render(
    <FeedPostTagsLine taggedUsers={pouzivatelia} onRemoveOwn={onRemoveOwn} t={t} {...vlastnosti} />,
  );
  return { ...view, onRemoveOwn };
}

/** Texty viditeľných mien v poradí, v akom ich riadok kreslí (bez tlačidla „Viac“ / „Menej“). */
function mena() {
  return screen
    .queryAllByTestId(/^feed-post-tag-\d+$/)
    .map((polozka) => polozka.textContent);
}

describe('vzhľad riadku označených', () => {
  it('nekreslí nič, keď nie je koho ukázať', () => {
    const { container } = vykresli([]);

    expect(container).toBeEmptyDOMElement();
  });

  it('meno je obyčajný text `@Meno` bez bubliny a bez pozadia', () => {
    vykresli(zoznam(1));

    const polozka = screen.getByTestId('feed-post-tag-1');
    expect(polozka).toHaveTextContent('@Meno 1');
    expect(polozka.className).not.toMatch(/rounded|bg-|px-2/);
    const meno = within(polozka).getByRole('button', { name: '@Meno 1' });
    expect(meno.className).not.toMatch(/rounded|bg-/);
  });

  it('písmo je 14 px polotučné, vo svetlom režime fialové `purple-700` a v tmavom `purple-300`', () => {
    vykresli(zoznam(1));

    expect(screen.getByTestId('feed-post-tags')).toHaveClass('text-sm');
    expect(screen.getByRole('button', { name: '@Meno 1' })).toHaveClass(
      'text-sm',
      'font-medium',
      'text-purple-700',
      'dark:text-purple-300',
    );
  });

  it('tlačidlá riadku rušia globálnu najmenšiu výšku tlačidla, aby riadok nebol vyšší ako text', () => {
    vykresli(zoznam(5, 2));

    expect(screen.getByRole('button', { name: '@Meno 1' })).toHaveClass('min-h-0');
    expect(screen.getByTestId('feed-post-tag-remove')).toHaveClass('min-h-0', 'h-5', 'w-5');
    expect(screen.getByTestId('feed-post-tags-toggle')).toHaveClass('min-h-0', 'text-sm');
  });

  it('mená sa zalamujú na ďalší riadok s medzerou 12 px medzi menami a 2 px medzi riadkami', () => {
    vykresli(zoznam(3));

    expect(screen.getByTestId('feed-post-tags')).toHaveClass(
      'flex',
      'flex-wrap',
      'gap-x-3',
      'gap-y-0.5',
    );
  });

  it('v prehliadači fotky (`onPhoto`) sú mená biele a „x“ aj „Viac“ sú tlmenejšie biele', () => {
    vykresli(zoznam(5, 2), { tone: 'onPhoto' });

    expect(screen.getByRole('button', { name: '@Meno 2' })).toHaveClass('text-white');
    expect(screen.getByRole('button', { name: '@Meno 2' })).not.toHaveClass('text-purple-700');
    expect(screen.getByTestId('feed-post-tag-remove')).toHaveClass('text-white/70');
    expect(screen.getByTestId('feed-post-tags-toggle')).toHaveClass('text-white/80');
  });
});

describe('najviac tri mená a „Viac“', () => {
  it.each([1, 2, 3])('pri %i označených ukáže všetkých a „Viac“ nie je', (pocet) => {
    vykresli(zoznam(pocet));

    expect(mena()).toHaveLength(pocet);
    expect(screen.queryByTestId('feed-post-tags-toggle')).not.toBeInTheDocument();
  });

  it('pri štyroch označených ukáže tri mená a „Viac“', () => {
    vykresli(zoznam(4));

    expect(mena()).toEqual(['@Meno 1', '@Meno 2', '@Meno 3']);
    expect(screen.getByTestId('feed-post-tags-toggle')).toHaveTextContent('Viac');
  });

  it('„Viac“ ukáže všetkých a „Menej“ ich zase zbalí na tri', async () => {
    vykresli(zoznam(5));
    const prepinac = screen.getByTestId('feed-post-tags-toggle');

    await userEvent.click(prepinac);
    expect(mena()).toEqual(['@Meno 1', '@Meno 2', '@Meno 3', '@Meno 4', '@Meno 5']);
    expect(prepinac).toHaveTextContent('Menej');
    expect(prepinac).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(prepinac);
    expect(mena()).toEqual(['@Meno 1', '@Meno 2', '@Meno 3']);
    expect(prepinac).toHaveTextContent('Viac');
    expect(prepinac).toHaveAttribute('aria-expanded', 'false');
  });

  it('pri desiatich označených ukáže tri mená a po „Viac“ všetkých desať', async () => {
    vykresli(zoznam(10));

    expect(mena()).toHaveLength(3);
    await userEvent.click(screen.getByTestId('feed-post-tags-toggle'));
    expect(mena()).toHaveLength(10);
  });

  it('tlačidlo „Viac“ pre čítač obrazovky uvádza, koľko mien je skrytých', async () => {
    vykresli(zoznam(10));
    const prepinac = screen.getByTestId('feed-post-tags-toggle');

    expect(prepinac).toHaveAccessibleName('Viac (7)');
    await userEvent.click(prepinac);
    expect(prepinac).toHaveAccessibleName('Menej (7)');
  });

  it('slová „Viac“ a „Menej“ sa berú z existujúcich kľúčov textu príspevku', async () => {
    const kluce = (key: string) => key;
    vykresli(zoznam(4), { t: kluce });
    const prepinac = screen.getByTestId('feed-post-tags-toggle');

    expect(prepinac).toHaveTextContent('feed.captionMore');
    await userEvent.click(prepinac);
    expect(prepinac).toHaveTextContent('feed.captionLess');
  });

  it('po odstránení označenia zo štyroch na tri „Viac“ zmizne a mená ostanú', () => {
    const { rerender, onRemoveOwn } = vykresli(zoznam(4));
    expect(screen.getByTestId('feed-post-tags-toggle')).toBeInTheDocument();

    rerender(<FeedPostTagsLine taggedUsers={zoznam(3)} onRemoveOwn={onRemoveOwn} t={t} />);

    expect(screen.queryByTestId('feed-post-tags-toggle')).not.toBeInTheDocument();
    expect(mena()).toHaveLength(3);
  });
});

describe('vlastné označenie a „x“', () => {
  it('vlastné označenie na siedmom mieste je medzi tromi na prvom mieste a „x“ je na dosah', () => {
    vykresli(zoznam(10, 7));

    expect(mena()).toEqual(['@Meno 7', '@Meno 1', '@Meno 2']);
    expect(
      within(screen.getByTestId('feed-post-tag-7')).getByTestId('feed-post-tag-remove'),
    ).toBeInTheDocument();
  });

  it('po rozbalení ostáva vlastné označenie na prvom mieste a ostatní idú v poradí zo servera', async () => {
    vykresli(zoznam(5, 5));

    await userEvent.click(screen.getByTestId('feed-post-tags-toggle'));

    expect(mena()).toEqual(['@Meno 5', '@Meno 1', '@Meno 2', '@Meno 3', '@Meno 4']);
  });

  it('„x“ je len pri vlastnom označení', () => {
    vykresli(zoznam(3, 2));

    expect(screen.getAllByTestId('feed-post-tag-remove')).toHaveLength(1);
    expect(
      within(screen.getByTestId('feed-post-tag-2')).getByTestId('feed-post-tag-remove'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('feed-post-tag-1')).queryByTestId('feed-post-tag-remove'),
    ).not.toBeInTheDocument();
  });

  it('bez vlastného označenia nie je „x“ nikde', () => {
    vykresli(zoznam(5));

    expect(screen.queryByTestId('feed-post-tag-remove')).not.toBeInTheDocument();
  });

  it('ťuk na „x“ zavolá odstránenie vlastného označenia a nepreklikne na profil', async () => {
    const udalosti: string[] = [];
    const sluchac = () => udalosti.push('profil');
    window.addEventListener('goToUserProfile', sluchac);
    try {
      const { onRemoveOwn } = vykresli(zoznam(3, 1));

      await userEvent.click(screen.getByTestId('feed-post-tag-remove'));

      expect(onRemoveOwn).toHaveBeenCalledTimes(1);
      expect(udalosti).toEqual([]);
    } finally {
      window.removeEventListener('goToUserProfile', sluchac);
    }
  });

  it('„x“ má názov z existujúceho kľúča a dotykový cieľ 44 px (pseudoprvok o 12 px väčší na každú stranu)', () => {
    vykresli(zoznam(2, 1), { t: (key) => key });

    const odstranit = screen.getByTestId('feed-post-tag-remove');
    expect(odstranit).toHaveAccessibleName('feed.tagRemoveAction');
    expect(odstranit).toHaveAttribute('title', 'feed.tagRemoveAction');
    expect(odstranit).toHaveClass('relative', 'before:absolute', 'before:-inset-3');
  });

  it('„x“ má vo svetlom režime kontrast aspoň 3 : 1 (sivá `gray-500`) a v tmavom `gray-400`', () => {
    vykresli(zoznam(2, 1));

    expect(screen.getByTestId('feed-post-tag-remove')).toHaveClass('text-gray-500', 'dark:text-gray-400');
  });
});

describe('meno otvorí profil', () => {
  /** Zachytí signál `goToUserProfile` a poradie voči zatvoreniu obrazovky. */
  function zachyt() {
    const poradie: string[] = [];
    const identifikatory: string[] = [];
    const sluchac = (udalost: Event) => {
      poradie.push('profil');
      identifikatory.push((udalost as CustomEvent<{ identifier: string }>).detail.identifier);
    };
    window.addEventListener('goToUserProfile', sluchac);
    return {
      poradie,
      identifikatory,
      zatvorenie: () => poradie.push('zatvorenie'),
      odpoj: () => window.removeEventListener('goToUserProfile', sluchac),
    };
  }

  it('ťuk na meno otvorí profil podľa adresy profilu a pred odchodom zatvorí obrazovku', async () => {
    const zachytene = zachyt();
    try {
      vykresli(zoznam(3), { beforeNavigate: zachytene.zatvorenie });

      await userEvent.click(screen.getByRole('button', { name: '@Meno 2' }));

      expect(zachytene.identifikatory).toEqual(['meno-2']);
      expect(zachytene.poradie).toEqual(['zatvorenie', 'profil']);
    } finally {
      zachytene.odpoj();
    }
  });

  it('bez adresy profilu sa použije id označeného', async () => {
    const zachytene = zachyt();
    try {
      vykresli([oznaceny(41, { slug: null })]);

      await userEvent.click(screen.getByRole('button', { name: '@Meno 41' }));

      expect(zachytene.identifikatory).toEqual(['41']);
    } finally {
      zachytene.odpoj();
    }
  });

  it('bez `beforeNavigate` sa profil otvorí bez zatvárania čohokoľvek', async () => {
    const zachytene = zachyt();
    try {
      vykresli(zoznam(1));

      await userEvent.click(screen.getByRole('button', { name: '@Meno 1' }));

      expect(zachytene.poradie).toEqual(['profil']);
    } finally {
      zachytene.odpoj();
    }
  });

  it('označený bez adresy profilu aj bez id je obyčajný text bez tlačidla', () => {
    vykresli([oznaceny(0, { slug: null, display_name: 'Bez profilu' })]);

    expect(screen.getByTestId('feed-post-tag-0')).toHaveTextContent('@Bez profilu');
    expect(screen.queryByRole('button', { name: '@Bez profilu' })).not.toBeInTheDocument();
  });
});
