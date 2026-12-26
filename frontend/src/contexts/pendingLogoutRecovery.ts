/**
 * Dokončovanie odhlásenia, o ktorom server ešte nevie (nález 466): pri štarte, po obnovení pripojenia a pri návrate na
 * kartu. Karta, ktorej účet sa odhlásil v inej karte, sa odhlási hneď, aj bez spojenia so serverom.
 */

import { useEffect, useRef, useState } from 'react';

import { invalidateSession, setMayHaveRefreshCookie } from '@/lib/api';
import { pendingLogoutFromStorageEvent, readPendingLogout, settlePendingLogout } from '@/lib/pendingLogout';
import { reloadPage } from '@/lib/reloadPage';

type Options = {
  /** Aplikácia sa ešte len spúšťa (identita nie je overená). */
  atStartup: boolean;
  getUserId: () => number | null;
  /** Počas vlastného odhlasovania karty sa nič nerobí. */
  isPaused: () => boolean;
  /** Zruší identitu v tejto karte bez požiadavky na server. */
  onLoggedOutElsewhere: () => void;
};

/**
 * Pred obnovením identity (pri štarte aj na žiadosť potomka) dokončí čakajúce odhlásenie; `null`, keď nič nečaká
 * (obnovenie sa nezdrží). Výsledok `false` znamená ostať odhlásený a reláciu neoverovať, `true`, že server hlási
 * novšiu reláciu.
 */
export function settlePendingLogoutBeforeRestore(): Promise<boolean> | null {
  if (!readPendingLogout()) {
    return null;
  }
  return settlePendingLogout().then((result) => {
    if (result !== 'session_kept') {
      return false;
    }
    setMayHaveRefreshCookie(true);
    return true;
  });
}

/** Sleduje čakajúce odhlásenie počas behu karty; pozri `lib/pendingLogout.ts`. */
export function usePendingLogoutRecovery(options: Options): void {
  const latest = useRef(options);
  latest.current = options;

  // S nedokončeným odhlásením sa relácia nesmie obnoviť ani požiadavkami potomkov, ktorých efekty bežia skôr než
  // efekty providera (nález 466).
  useState(() => {
    if (options.atStartup && readPendingLogout()) {
      invalidateSession();
    }
  });

  useEffect(() => {
    const check = async (event: Event) => {
      const { getUserId, isPaused, onLoggedOutElsewhere } = latest.current;
      // Obnovenie zo spätnej vyrovnávacej pamäte; prvé načítanie stránky rieši štart aplikácie.
      if (event.type === 'pageshow' && !(event as PageTransitionEvent).persisted) {
        return;
      }
      const fromOtherTab = event.type === 'storage';
      const record = fromOtherTab ? pendingLogoutFromStorageEvent(event as StorageEvent) : readPendingLogout();
      if (!record || isPaused()) {
        return;
      }
      if (record.userId !== null && record.userId === getUserId()) {
        onLoggedOutElsewhere();
      }
      // Dokončiť to vie karta, ktorá odhlasuje; ostatné to skúsia po obnovení pripojenia alebo po návrate na ne.
      if (fromOtherTab || (event.type === 'visibilitychange' && document.visibilityState === 'hidden')) {
        return;
      }
      // Novšia relácia v prehliadači: odhlásená karta sa načíta znova a ukáže ju.
      if ((await settlePendingLogout()) === 'session_kept' && latest.current.getUserId() === null) {
        reloadPage();
      }
    };
    const handle = (event: Event) => void check(event);
    window.addEventListener('storage', handle);
    window.addEventListener('online', handle);
    window.addEventListener('pageshow', handle);
    document.addEventListener('visibilitychange', handle);
    return () => {
      window.removeEventListener('storage', handle);
      window.removeEventListener('online', handle);
      window.removeEventListener('pageshow', handle);
      document.removeEventListener('visibilitychange', handle);
    };
  }, []);
}
