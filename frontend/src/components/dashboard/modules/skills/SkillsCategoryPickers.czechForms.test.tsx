import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { skillsCategories } from '@/constants/skillsCategories';
import SkillsCategoryModal from './SkillsCategoryModal';
import SkillsCategoryScreen from './SkillsCategoryScreen';

/**
 * Výber podkategórie na počítači (modál) aj v mobile (obrazovka) zobrazuje opravený slovenský názov, no do `onSelect`
 * posiela pôvodný uložený identifikátor (nález 383, možnosť A z R87). Jest v tomto projekte používa skutočný slovenský
 * slovník, takže test overuje to, čo vidí používateľ so slovenským rozhraním.
 */

type OpravenyNazov = {
  kategoria: string;
  identifikator: string;
  zobrazeny: string;
  /** Hľadaný text bez diakritiky, ktorý nájde práve túto podkategóriu. */
  dotaz: string;
};

const OPRAVENE_NAZVY: OpravenyNazov[] = [
  {
    kategoria: 'Finančné a právne poradenstvo',
    identifikator: 'Daně a daňové poradenstvo',
    zobrazeny: 'Dane a daňové poradenstvo',
    dotaz: 'dane a danove',
  },
  {
    kategoria: 'Marketing a obchod',
    identifikator: 'Věrnostné programy',
    zobrazeny: 'Vernostné programy',
    dotaz: 'vernostne programy',
  },
  {
    kategoria: 'Remeslá a výroba',
    identifikator: 'Výroba kovových nábytkových prvkov (skříně, regály)',
    zobrazeny: 'Výroba kovových nábytkových prvkov (skrine, regály)',
    dotaz: 'nabytkovych prvkov (skrine',
  },
];

const PLACEHOLDER = 'Hľadať podkategóriu...';

type Zobrazenie = {
  nazov: string;
  vykresli: (onSelect: jest.Mock) => void;
};

const ZOBRAZENIA: Zobrazenie[] = [
  {
    nazov: 'modál na počítači',
    vykresli: (onSelect) => {
      render(<SkillsCategoryModal isOpen onClose={jest.fn()} categories={skillsCategories} onSelect={onSelect} />);
    },
  },
  {
    nazov: 'obrazovka v mobile',
    vykresli: (onSelect) => {
      render(<SkillsCategoryScreen categories={skillsCategories} onSelect={onSelect} onBack={jest.fn()} />);
    },
  },
];

describe.each(ZOBRAZENIA)('výber podkategórie: $nazov (nález 383)', ({ vykresli }) => {
  it.each(OPRAVENE_NAZVY)(
    'po otvorení kategórie zobrazí „$zobrazeny“ a nezobrazí český tvar',
    ({ kategoria, identifikator, zobrazeny }) => {
      vykresli(jest.fn());

      fireEvent.click(screen.getByText(kategoria));

      expect(screen.getByText(zobrazeny)).toBeInTheDocument();
      expect(screen.queryByText(identifikator)).not.toBeInTheDocument();
    },
  );

  it.each(OPRAVENE_NAZVY)(
    'po kliknutí na „$zobrazeny“ pošle do onSelect pôvodný identifikátor kategórie a podkategórie',
    ({ kategoria, identifikator, zobrazeny }) => {
      const onSelect = jest.fn();
      vykresli(onSelect);

      fireEvent.click(screen.getByText(kategoria));
      fireEvent.click(screen.getByText(zobrazeny));

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith(kategoria, identifikator);
    },
  );

  it.each(OPRAVENE_NAZVY)(
    'hľadanie „$dotaz“ nájde „$zobrazeny“ a po kliknutí pošle pôvodný identifikátor',
    ({ kategoria, identifikator, zobrazeny, dotaz }) => {
      const onSelect = jest.fn();
      vykresli(onSelect);

      fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), { target: { value: dotaz } });

      expect(screen.getByText(zobrazeny)).toBeInTheDocument();
      expect(screen.queryByText(identifikator)).not.toBeInTheDocument();

      fireEvent.click(screen.getByText(zobrazeny));

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith(kategoria, identifikator);
    },
  );

  it('hľadanie napísané českým pravopisom nájde tú istú podkategóriu ako slovenský zápis', () => {
    vykresli(jest.fn());

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), { target: { value: 'Věrnostné programy' } });

    expect(screen.getByText('Vernostné programy')).toBeInTheDocument();
  });
});
