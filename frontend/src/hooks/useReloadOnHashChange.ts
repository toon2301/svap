import { useEffect } from 'react';

import { reloadPage } from '@/lib/reloadPage';

/**
 * Zmena fragmentu v tej istej karte (vloženie iného odkazu z e-mailu do adresného riadka) stránku nenačíta znova,
 * takže by pracovala so starým tokenom. Preto sa načíta znova (nález 508). Fragment sa z adresy neodstraňuje:
 * stránka sa vie obnoviť po zmene účtu (`reloadPage` v `AuthContext`) a token by sa tým stratil.
 */
export function useReloadOnHashChange(): void {
  useEffect(() => {
    const reload = () => reloadPage();
    window.addEventListener('hashchange', reload);
    return () => window.removeEventListener('hashchange', reload);
  }, []);
}
