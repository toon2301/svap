import { useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { findCatalogSearchNames } from '@/components/dashboard/modules/search/catalogSearchNames';

/**
 * Nález 388 (rozhodnutie R92): stránka výsledkov `/search` nájde ponuku podľa preloženého názvu kategórie a podkategórie
 * rovnako ako panel hľadania (nález 386, rozhodnutie R90).
 *
 * Z hľadaného textu nájde uložené názvy katalógu, ktorých preklad v jazyku rozhrania text obsahuje (pravidlá sú v
 * `findCatalogSearchNames`), a vráti ich ako JSON pole pre parameter `catalog_names` oboch serverov stránky
 * (`/auth/search/` aj `/auth/search/global/`). Keď sa nič nedopĺňa (slovenské rozhranie, príliš krátky alebo príliš
 * všeobecný výraz), vráti `undefined` a parameter sa neposiela, takže dopyt ostane rovnaký ako predtým.
 */
export function useCatalogNamesParam(query: string): string | undefined {
  const { t, locale } = useLanguage();
  return useMemo(() => {
    const names = findCatalogSearchNames(query.trim(), t, locale);
    return names.length > 0 ? JSON.stringify(names) : undefined;
  }, [query, t, locale]);
}
