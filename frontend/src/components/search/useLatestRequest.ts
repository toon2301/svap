import { useCallback, useEffect, useRef } from 'react';

/**
 * Poradové číslo požiadavky (nález 388, tretie kolo kontroly Rabbitom na PR #351).
 *
 * Stránka výsledkov spúšťa novú požiadavku vždy, keď sa zmení hľadaný výraz, filter, strana alebo názvy katalógu podľa jazyka
 * rozhrania. Provider jazyka štartuje so slovenčinou a až po načítaní nastaví uložený jazyk, takže pri otvorení stránky v inom
 * jazyku vzniknú dve požiadavky po sebe (bez názvov a s nimi). Staršia požiadavka sa môže dokončiť neskôr, a keby zapísala výsledky,
 * chybu alebo stav načítavania, prepísala by novšiu.
 *
 * Volanie funkcie, ktorú hook vráti, spustí novú požiadavku (všetky predošlé tým prestanú byť aktuálne) a vráti funkciu
 * `isCurrent`. Do stavu smie zapisovať len požiadavka, pre ktorú `isCurrent()` vráti `true`: tá je stále posledná spustená a
 * stránka sa medzitým neodmontovala.
 */
export function useLatestRequest(): () => () => boolean {
  const sequence = useRef(0);

  useEffect(() => {
    return () => {
      // Po odmontovaní stránky už žiadna neskorá odpoveď nič nezapíše.
      sequence.current += 1;
    };
  }, []);

  return useCallback(() => {
    sequence.current += 1;
    const mine = sequence.current;
    return () => mine === sequence.current;
  }, []);
}
