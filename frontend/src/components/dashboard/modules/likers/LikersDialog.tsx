'use client';

/**
 * Zoznam lajkujúcich otvorený z karty (nález 262): `FeedLikersDialog` s napojením, ktoré karty potrebujú.
 *
 * - Profil sa otvorí podľa okolia (`useLikersProfileOpener`): na stránke `/search` ho zabezpečí `SearchLayout`, inde
 *   ostáva predvolená okenná udalosť dashboardu.
 * - Dialóg sa vykresľuje do `document.body`, ale udalosti React idú ďalej cez strom komponentov, teda aj do klikateľnej
 *   karty alebo mobilného detailu, ktorých potomkom spúšťač je. Preto obal zastaví `click` (klik na pozadie dialógu
 *   by inak otočil kartu alebo otvoril jej detail). `keydown` sa zámerne nezastavuje: Escape a Tab počúvajú dialógy
 *   na `window` a zastavenie by ich vypol.
 * - Dialóg sa montuje len počas otvorenia, takže každé otvorenie načíta čerstvý zoznam.
 */

import FeedLikersDialog from '../feed/FeedLikersDialog';
import type { LikersSource } from './likersApi';
import { useLikersProfileOpener } from './LikersProfileOpenerContext';

type LikersDialogProps = {
  open: boolean;
  onClose: () => void;
  source: LikersSource;
  /** Počet lajkov z karty: prázdny zoznam pri nenulovom počte znamená, že všetci lajkujúci sú skrytí (R56). */
  count: number;
};

export function LikersDialog({ open, onClose, source, count }: LikersDialogProps) {
  const openProfile = useLikersProfileOpener();
  if (!open) return null;

  return (
    <span className="contents" onClick={(event) => event.stopPropagation()}>
      <FeedLikersDialog
        open
        onClose={onClose}
        source={source}
        expectedCount={count}
        onOpenProfile={openProfile}
      />
    </span>
  );
}
