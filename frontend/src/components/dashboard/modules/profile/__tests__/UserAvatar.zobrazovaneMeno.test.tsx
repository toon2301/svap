/**
 * Iniciály a popis fotky v `UserAvatar` vychádzajú zo ZOBRAZOVANÉHO mena (nález 442).
 *
 * U firmy je zobrazované meno `company_name`; `first_name` ostáva po premenovaní firmy zastarané
 * (frontend pri premenovaní posiela len `company_name`). Avatar preto nesmie ukázať iniciály zo
 * zastaraného mena (príklad majiteľa: meno „Martin“ a avatar „TE“).
 */

import React from 'react';
import { render, screen } from '@testing-library/react';

import UserAvatar from '../UserAvatar';
import type { User } from '../../../../../types';

const zakladnyPouzivatel: User = {
  id: 1,
  username: 'test_user',
  email: 'test@example.com',
  first_name: 'Test',
  last_name: '',
  user_type: 'company',
  is_verified: true,
  is_public: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  profile_completeness: 50,
};

const pouzivatel = (extra: Partial<User>): User => ({ ...zakladnyPouzivatel, ...extra });

describe('UserAvatar – iniciály podľa zobrazovaného mena', () => {
  it('firma po premenovaní ukáže iniciály z názvu firmy, nie zo zastaraného mena', () => {
    render(<UserAvatar user={pouzivatel({ company_name: 'Martin' })} />);

    expect(screen.getByText('MA')).toBeInTheDocument();
    expect(screen.queryByText('TE')).not.toBeInTheDocument();
  });

  it('osoba s pozostatkom názvu firmy ukáže iniciály z mena a priezviska', () => {
    render(
      <UserAvatar
        user={pouzivatel({
          user_type: 'individual',
          first_name: 'Jana',
          last_name: 'Nováková',
          company_name: 'Martin',
        })}
      />,
    );

    expect(screen.getByText('JN')).toBeInTheDocument();
    expect(screen.queryByText('MA')).not.toBeInTheDocument();
  });

  it('po prepnutí osoby na firmu a premenovaní firmy sa iniciály prekreslia podľa nového názvu', () => {
    const osoba = pouzivatel({ user_type: 'individual', first_name: 'Test', last_name: 'Osoba' });
    const { rerender } = render(<UserAvatar user={osoba} />);
    expect(screen.getByText('TO')).toBeInTheDocument();

    rerender(<UserAvatar user={{ ...osoba, user_type: 'company', company_name: 'Martin' }} />);

    expect(screen.getByText('MA')).toBeInTheDocument();
    expect(screen.queryByText('TO')).not.toBeInTheDocument();
  });

  it('po prepnutí firmy späť na osobu sa vrátia iniciály z mena a priezviska', () => {
    const firma = pouzivatel({ first_name: 'Test', last_name: 'Osoba', company_name: 'Martin' });
    const { rerender } = render(<UserAvatar user={firma} />);
    expect(screen.getByText('MA')).toBeInTheDocument();

    rerender(<UserAvatar user={{ ...firma, user_type: 'individual' }} />);

    expect(screen.getByText('TO')).toBeInTheDocument();
  });

  it('staršia firma bez názvu ukáže iniciály z mena ako doteraz', () => {
    render(<UserAvatar user={pouzivatel({ first_name: 'Dávid', company_name: '' })} />);

    expect(screen.getByText('DÁ')).toBeInTheDocument();
  });
});

describe('UserAvatar – popis fotky (alt) podľa zobrazovaného mena', () => {
  const adresaFotky = 'https://cdn.example.com/avatars/fotka-1.webp';

  it('fotka firmy po premenovaní má popis podľa názvu firmy', () => {
    render(
      <UserAvatar user={pouzivatel({ company_name: 'Martin', avatar_url: adresaFotky })} />,
    );

    expect(screen.getByAltText('Martin')).toHaveAttribute('src', adresaFotky);
    expect(screen.queryByAltText('Test')).not.toBeInTheDocument();
  });

  it('fotka osoby má popis z mena a priezviska', () => {
    render(
      <UserAvatar
        user={pouzivatel({
          user_type: 'individual',
          first_name: 'Jana',
          last_name: 'Nováková',
          avatar_url: adresaFotky,
        })}
      />,
    );

    expect(screen.getByAltText('Jana Nováková')).toBeInTheDocument();
  });

  it.each([
    ['s prázdnym priezviskom', ''],
    ['bez priezviska vôbec', undefined],
  ])(
    'osoba iba s menom %s má v popise fotky presne meno, bez medzery a bez „undefined“',
    (_popis, priezvisko) => {
      render(
        <UserAvatar
          user={pouzivatel({
            user_type: 'individual',
            first_name: 'Jana',
            last_name: priezvisko,
            avatar_url: adresaFotky,
          })}
        />,
      );

      // Presná hodnota atribútu: `getByAltText` medzery na okrajoch zahodí, takže by samo nezachytilo „Jana “.
      expect(screen.getByAltText('Jana')).toHaveAttribute('alt', 'Jana');
    },
  );

  it('bez mena a názvu firmy sa v popise fotky použije používateľské meno', () => {
    render(
      <UserAvatar
        user={pouzivatel({
          user_type: 'individual',
          first_name: '',
          last_name: '',
          username: 'jana_n',
          avatar_url: adresaFotky,
        })}
      />,
    );

    expect(screen.getByAltText('jana_n')).toBeInTheDocument();
  });
});
