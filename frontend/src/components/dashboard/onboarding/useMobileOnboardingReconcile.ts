'use client';

import { useEffect, useRef, useState } from 'react';
import { reconcileOnboardingState, type MobileOnboardingState } from './mobileOnboardingStorage';

type ReconcileAttempt = {
  from: MobileOnboardingState;
  to: MobileOnboardingState;
  isProfileEditMode: boolean;
};

type UseMobileOnboardingReconcileOptions = {
  /** Zosúladenie beží len pri pripravenom úložisku a nepozastavenom sprievodcovi. */
  isEnabled: boolean;
  stored: MobileOnboardingState;
  activeModule: string;
  isProfileEditMode: boolean;
  /** Uloží zosúladený stav (v Contexte `setState`: lokálna zmena, cache a `PATCH` na server). */
  onReconcile: (next: MobileOnboardingState) => void;
};

/**
 * Drží kroky tutoriálu viditeľné na scéne profilu bez návratu na začiatok.
 *
 * Ochrana proti opakovaniu (nález 252): keď uloženie zlyhá, Context vráti pôvodný stav, efekt sa spustí
 * znova s rovnakými vstupmi a bez ochrany by sa uloženie opakovalo bez konca. Preto sa pokus zapamätá
 * ako (objekt stavu pred, objekt stavu po, režim úprav) a ten istý pokus sa nezopakuje. Po zlyhaní sa
 * vráti presne ten istý objekt stavu, kým každá iná zmena (akcia používateľa, odpoveď servera, iný režim
 * úprav) prinesie nový objekt alebo nové vstupy, a teda aj nový pokus. Modul v pokuse nie je: zosúladenie
 * sa týka len profilu, takže je pri každom pokuse rovnaký; odchod z profilu pamäť zahodí (nižšie).
 *
 * Pamäť sa zahodí, keď už nie je čo zosúlaďovať a stav nie je výsledok prebiehajúceho pokusu (pozastavenie,
 * úspech), a vždy pri odchode z profilu, aj počas prebiehajúceho uloženia: mimo profilu sa nič nezosúlaďuje,
 * takže tam opakovanie nehrozí. Ak uloženie zlyhá, kým je používateľ inde alebo kým sa na profil vracia,
 * ďalší vstup na profil je nový pokus (najviac jeden za každý odchod a návrat, potom opäť platí ochrana).
 * Po návrate siete (`online`) sa zlyhaný pokus skúsi znova, aby tutoriál po výpadku neostal skrytý.
 * Žiadne časovače.
 */
export function useMobileOnboardingReconcile({
  isEnabled,
  stored,
  activeModule,
  isProfileEditMode,
  onReconcile,
}: UseMobileOnboardingReconcileOptions): void {
  const lastAttemptRef = useRef<ReconcileAttempt | null>(null);
  const [reconnectCount, setReconnectCount] = useState(0);

  useEffect(() => {
    const retryAfterReconnect = () => {
      lastAttemptRef.current = null;
      setReconnectCount((count) => count + 1);
    };
    window.addEventListener('online', retryAfterReconnect);
    return () => window.removeEventListener('online', retryAfterReconnect);
  }, []);

  useEffect(() => {
    const last = lastAttemptRef.current;
    if (!isEnabled) {
      lastAttemptRef.current = null;
      return;
    }

    const reconciled = reconcileOnboardingState(stored, activeModule, isProfileEditMode);
    if (reconciled.step === stored.step) {
      // Na profile stav, ktorý je práve výsledkom pokusu (uloženie ešte beží), pamäť zachová: po zlyhaní sa
      // vráti pôvodný. Mimo profilu ju zahodí vždy: zlyhanie uloženia počas odchodu a návratu nesmie
      // ponechať tutoriál skrytý (návrat na profil spraví nový pokus).
      if (last && (activeModule !== 'profile' || last.to !== stored)) lastAttemptRef.current = null;
      return;
    }

    if (last && last.from === stored && last.isProfileEditMode === isProfileEditMode) return;

    lastAttemptRef.current = { from: stored, to: reconciled, isProfileEditMode };
    onReconcile(reconciled);
  }, [activeModule, isEnabled, isProfileEditMode, onReconcile, reconnectCount, stored]);
}
