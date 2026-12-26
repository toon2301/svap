'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api, endpoints, invalidateSession, isTransientAuthFailureError, setMayHaveRefreshCookie } from '@/lib/api';
import { clearMobileOnboardingPostponedForSession, clearMobileOnboardingResumePhase2 } from '@/lib/mobileOnboardingSession';
import { isShownAccountStale, trackShownAccount, watchShownAccount } from '@/lib/accountSwitch';
import { setCurrentAccountId } from '@/lib/currentAccount';
import { sendLogoutRequest } from '@/lib/logoutRequest';
import {
  announceDeferredLogout,
  forgetPendingLogout,
  rememberPendingLogout,
  setPendingLogoutEndpoint,
  withPendingLogoutSettled,
} from '@/lib/pendingLogout';
import { reloadPage } from '@/lib/reloadPage';
import { clearFeedReturn } from '@/components/dashboard/modules/feed/feedReturnState';
import { clearAllRecentSearches } from '@/components/dashboard/modules/search/recentSearchStorage';
import {
  finishDevicePushLogout,
  releaseDevicePushOnLogout,
} from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { clearAuthState } from '@/utils/auth';
import { fetchCsrfToken, hasCsrfToken } from '@/utils/csrf';
import { logClientError } from '@/utils/clientLogging';
import { SessionVerificationError } from '@/lib/authSessionVerification';
import { settlePendingLogoutBeforeRestore, usePendingLogoutRecovery } from '@/contexts/pendingLogoutRecovery';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  refreshUser: (options?: { force?: boolean; verifyLogin?: boolean }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthBootstrapSnapshot = {
  initialized: boolean;
  user: User | null;
};

// Keep the resolved auth bootstrap in memory for the current browser runtime.
// This avoids repeating the dashboard loading flash when shared providers remount
// during internal App Router navigations.
const authBootstrapSnapshot: AuthBootstrapSnapshot = {
  initialized: false,
  user: null,
};

function syncAuthBootstrapSnapshot(user: User | null, initialized = true) {
  authBootstrapSnapshot.initialized = initialized;
  authBootstrapSnapshot.user = user;
}

export function __resetAuthBootstrapSnapshotForTests() {
  syncAuthBootstrapSnapshot(null, false);
  trackShownAccount(null);
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(() =>
    authBootstrapSnapshot.initialized ? authBootstrapSnapshot.user : null,
  );
  const [isLoading, setIsLoading] = useState(() => !authBootstrapSnapshot.initialized);
  const router = useRouter();
  const userRef = useRef<User | null>(authBootstrapSnapshot.initialized ? authBootstrapSnapshot.user : null);

  // Deterministic /me refresh:
  // - Each refreshUser call gets a requestId and sets latestRequestId.
  // - Only the latest request is allowed to confirm user state.
  // - Forced refresh aborts any previous pending request.
  const meAbortControllerRef = useRef<AbortController | null>(null);
  const mePromiseRef = useRef<Promise<void> | null>(null);
  const refreshSeqRef = useRef(0);
  const latestRequestIdRef = useRef(0);
  const lastVerifiedUserRequestIdRef = useRef(0);
  const logoutInProgressRef = useRef(false);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const applyResolvedUser = useCallback((nextUser: User | null) => {
    userRef.current = nextUser;
    setUser(nextUser);
    syncAuthBootstrapSnapshot(nextUser, true);
    // Modulové úložiská mimo Reactu si podľa toho overia, komu ich obsah patrí.
    // Tadiaľto ide KAŽDÁ zmena účtu, takže stačí jedno miesto.
    setCurrentAccountId(nextUser?.id ?? null);
    // Iný účet bez odhlásenia: stránka začne od začiatku, jej zápisy dovtedy ostávajú pod pôvodným (nález 480).
    if (trackShownAccount(nextUser?.id ?? null)) reloadPage();
  }, []);

  // Zmena účtu v inej karte (nález 480).
  useEffect(() => watchShownAccount(() => logoutInProgressRef.current), []);

  /** Načíta prihláseného používateľa zo servera; nedokončené odhlásenie má prednosť (okrem overenia prihlásenia). */
  const refreshUser = useCallback(async (options?: { force?: boolean; verifyLogin?: boolean }) => {
    const mustVerifyLogin = Boolean(options?.verifyLogin);
    const force = Boolean(options?.force || mustVerifyLogin);
    // Explicit logout in progress => do not run /me requests.
    if (logoutInProgressRef.current) {
      if (mustVerifyLogin) throw new SessionVerificationError();
      return;
    }
    // Nedokončené odhlásenie má prednosť pred obnovením identity, aj keď oň žiada potomok, napríklad stránka overenia
    // e-mailu (nález 466). Overenia práve prebiehajúceho prihlásenia (`verifyLogin`) sa netýka.
    const pendingLogout = mustVerifyLogin ? null : settlePendingLogoutBeforeRestore();
    if (pendingLogout) {
      if (!(await pendingLogout) || logoutInProgressRef.current) return;
      // Novšia relácia na serveri: bez povolenej obnovy by ju vypršaný prístupový token odhlásil.
      setMayHaveRefreshCookie(true);
    }

    const requestId = ++refreshSeqRef.current;
    latestRequestIdRef.current = requestId;

    // Abort previous pending /me request when forcing (and optionally when a new refresh becomes "latest").
    // This prevents wasted work and ensures older responses cannot arrive later and overwrite state.
    if (force && meAbortControllerRef.current) {
      try {
        meAbortControllerRef.current.abort();
      } catch {
        // ignore
      }
    } else if (!force && meAbortControllerRef.current && mePromiseRef.current) {
      // Coalesce concurrent refreshes into the newest one.
      try {
        meAbortControllerRef.current.abort();
      } catch {
        // ignore
      }
    }

    const controller = new AbortController();
    meAbortControllerRef.current = controller;
    let loginUserVerified = false;

    const p: Promise<void> = (async () => {
      try {
        const resp = await api.get(endpoints.auth.me, { signal: controller.signal } as any);

        // Identity guard: ignore stale responses
        if (requestId !== latestRequestIdRef.current) return;
        if (logoutInProgressRef.current) return;

        if (resp?.status === 200 && resp.data) {
          applyResolvedUser(resp.data);
          setMayHaveRefreshCookie(true);
          loginUserVerified = true;
          lastVerifiedUserRequestIdRef.current = requestId;
          return;
        }

        applyResolvedUser(null);
      } catch (error: any) {
        // Ignore stale errors
        if (requestId !== latestRequestIdRef.current) return;
        if (logoutInProgressRef.current) return;

        // Abort/cancel should be a no-op (a newer request is already in charge)
        if (
          error?.name === 'CanceledError' ||
          error?.code === 'ERR_CANCELED' ||
          error?.name === 'AbortError'
        ) {
          return;
        }

        const status = error?.response?.status;
        if (isTransientAuthFailureError(error) || !status || status >= 500) {
          if (userRef.current) return;
          throw error;
        }

        // Pri 401 interceptor už skúsil refresh; ak zlyhal, markSessionInvalid() je zavolaný.
        // Iba nastav user=null – setMayHaveRefreshCookie nevoláme (interceptor to rieši).
        if (status === 401) {
          applyResolvedUser(null);
          // Aplikácia stratila prihlásenie. Po novom načítaní stránky ostáva história hľadaní z
          // predošlých relácií a nepozná sa účet, ktorému patrila, preto sa maže pre všetky účty
          // (nález 461). Prechodné zlyhania (sieť, 5xx, značka prechodného zlyhania obnovy) sem
          // nedôjdu, vyšli by skôr. Volanie je po nulovaní identity, aby ho nič nezastavilo.
          clearAllRecentSearches();
          return;
        }

        logClientError('Error refreshing user', error);
        if (userRef.current) return;
        applyResolvedUser(null);
      } finally {
        // Clear refs only if this request is still the latest in charge.
        if (requestId === latestRequestIdRef.current) {
          mePromiseRef.current = null;
        }
        if (meAbortControllerRef.current === controller) meAbortControllerRef.current = null;
      }
    })();

    mePromiseRef.current = p;
    try {
      await p;
      // Only this request's successful /me response can verify the login. A user
      // left by another concurrent request must not make a failed check succeed.
      if (mustVerifyLogin && (
        requestId !== latestRequestIdRef.current ||
        logoutInProgressRef.current ||
        !loginUserVerified ||
        !userRef.current
      )) {
        throw new SessionVerificationError();
      }
    } catch (error) {
      if (mustVerifyLogin) {
        // Clear all client identity through the shared setter, but never erase
        // an identity resolved by a newer request or interfere with logout.
        if (lastVerifiedUserRequestIdRef.current <= requestId && !logoutInProgressRef.current) {
          applyResolvedUser(null);
        }
        throw new SessionVerificationError();
      }
      throw error;
    }
  }, [applyResolvedUser]);

  // Cleanup: abort pending /me request on unmount
  useEffect(() => {
    return () => {
      try {
        meAbortControllerRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  /** Zruší identitu v tejto karte; z chránenej stránky presmeruje na úvod. */
  const dropSession = useCallback((afterReset?: () => void) => {
    // Abort any in-flight /me request and deterministically clear identity
    try {
      meAbortControllerRef.current?.abort();
    } catch {
      // ignore
    }
    meAbortControllerRef.current = null;
    mePromiseRef.current = null;

    applyResolvedUser(null);
    afterReset?.();
    // Rovnako ako pri explicitnom logoute: väzba snímky na účet ju cudziemu
    // nevydá, ale druhá vrstva platí pre KAŽDÚ cestu, ktorá účet nuluje –
    // vypršanie session je len menej častá z nich, nie menej dôležitá.
    clearFeedReturn();
    setIsLoading(false);

    // Presmerovať len ak sme na chránenej trase – na verejných (/register, /login, …) nepresmerovať
    const path = typeof window !== 'undefined' ? window.location.pathname : '';
    const isProtectedRoute = path.startsWith('/dashboard') || path.startsWith('/search');
    if (isProtectedRoute) {
      router.replace('/');
    }
  }, [applyResolvedUser, router]);

  // Hard-stop signal from axios interceptor (refresh 401)
  useEffect(() => {
    const handler = () => {
      if (logoutInProgressRef.current) return;
      setMayHaveRefreshCookie(false);
      // Aplikácia stratila prihlásenie (až po zlyhanom refreshi, nie pri prechodnom 401).
      // História hľadaní obsahuje údaje iných používateľov, preto sa maže pre všetky účty
      // v prehliadači, aj keď sa účet ešte nezistil, napríklad pri studenom štarte (nález 461).
      // Volanie je po nulovaní identity, aby ho nič nezastavilo.
      dropSession(clearAllRecentSearches);
    };
    window.addEventListener('auth:session-invalid', handler);
    return () => window.removeEventListener('auth:session-invalid', handler);
  }, [dropSession]);

  // Odhlásenie, o ktorom server ešte nevie, aj odhlásenie toho istého účtu v inej karte (nález 466).
  usePendingLogoutRecovery({
    atStartup: !authBootstrapSnapshot.initialized,
    getUserId: () => userRef.current?.id ?? null,
    isPaused: () => logoutInProgressRef.current,
    onLoggedOutElsewhere: () => {
      invalidateSession();
      dropSession();
    },
  });

  // Auth stav určujeme výhradne cez `/api/auth/me/` (HttpOnly cookies).
  useEffect(() => {
    if (authBootstrapSnapshot.initialized) {
      userRef.current = authBootstrapSnapshot.user;
      setUser(authBootstrapSnapshot.user);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const wait = async (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });

    /** Úvodné overenie prihlásenia po štarte; prechodnú chybu skúsi najviac trikrát. */
    const bootstrap = async () => {
      let attempt = 0;
      try {
        while (!cancelled) {
          try {
            await refreshUser();
            return;
          } catch (error: any) {
            const status = error?.response?.status;
            const retryable = isTransientAuthFailureError(error) || !status || status >= 500;

            attempt += 1;
            if (!retryable || attempt >= 3) {
              if (!retryable) {
                logClientError('Initial auth bootstrap failed', error);
              }
              return;
            }

            await wait(500 * attempt);
          }
        }
      } finally {
        if (!cancelled) {
          authBootstrapSnapshot.initialized = true;
          setIsLoading(false);
        }
      }
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Až po dokončení predošlého odhlásenia, inak by jeho neskorá odpoveď zasiahla nové prihlásenie (nález 466).
      await withPendingLogoutSettled(async () => {
        if (!hasCsrfToken()) {
          await fetchCsrfToken();
        }
        const response = await api.post(endpoints.auth.login, { email, password });
        if (!(response?.status >= 200 && response?.status < 300)) {
          throw new Error('Prihlásenie zlyhalo');
        }
        // Overenie cez /me/ (cookie auth) – jediný zdroj pravdy pre auth stav
        await refreshUser({ force: true, verifyLogin: true });
      });
      // Reset preferovaného modulu po prihlásení a nastav flag na vynútenie HOME
      if (typeof window !== 'undefined') {
        clearMobileOnboardingPostponedForSession();
        clearMobileOnboardingResumePhase2();
        localStorage.setItem('activeModule', 'home');
        sessionStorage.setItem('forceHome', '1');
      }
      router.push('/dashboard');
    } catch (error) {
      logClientError('Login error', error);
      throw error;
    }
  };

  const register = async (userData: any) => {
    try {
      if (!hasCsrfToken()) {
        await fetchCsrfToken();
      }
      const response = await api.post(endpoints.auth.register, userData);
      if (!(response?.status >= 200 && response?.status < 300)) {
        throw new Error('Registrácia zlyhala');
      }

      router.push(response.data?.email_verification_required === false ? '/' : '/verify-email');
    } catch (error) {
      logClientError('Registration error', error);
      throw error;
    }
  };

  const logout = () => {
    if (logoutInProgressRef.current) return;
    // Karta ukazuje iný účet než prehliadač: namiesto odhlásenia cudzieho účtu sa načíta znova (nález 480).
    if (isShownAccountStale()) {
      reloadPage();
      return;
    }
    logoutInProgressRef.current = true;
    // Zámer sa zapíše hneď: bez spojenia alebo po zatvorení karty ho aplikácia dokončí neskôr (nález 466).
    const pendingLogout = rememberPendingLogout(user?.id ?? null);

    // Deterministic: never allow refresh attempts after explicit logout
    invalidateSession();
    try {
      meAbortControllerRef.current?.abort();
    } catch {
      // ignore
    }
    meAbortControllerRef.current = null;
    mePromiseRef.current = null;

    // Vymazať posledné vyhľadávania odhlasovaného účtu. História iných účtov v prehliadači sa tu
    // nemaže: tú zmaže až strata prihlásenia (nález 461), nie odhlásenie používateľom.
    if (user?.id) {
      localStorage.removeItem(`searchRecentResults_${user.id}`);
    }

    localStorage.removeItem('activeModule');
    sessionStorage.removeItem('forceHome');
    // Snímka Nástenky je viazaná na účet, ktorý ju vytvoril, takže cudziemu sa
    // aj tak nezobrazí. Toto je druhá, nezávislá vrstva: obsah jedného účtu
    // nemá v karte po odhlásení ostať ležať ani na chvíľu. Zároveň to znamená,
    // že aj ten istý používateľ po opätovnom prihlásení dostane čerstvý feed –
    // snímka je návrat v rámci session a odhlásením sa session končí.
    clearFeedReturn();

    void (async () => {
      // Odber push tohto zariadenia sa zruší ešte pred odhlásením, server potom vymaže jeho riadok (nález 459).
      const pushEndpoint = await releaseDevicePushOnLogout((endpoint) =>
        setPendingLogoutEndpoint(pendingLogout, endpoint),
      );
      if (pushEndpoint) setPendingLogoutEndpoint(pendingLogout, pushEndpoint);
      // Zlyhanie požiadavky miestne odhlásenie nezastaví; na serveri sa dokončí neskôr (nález 466).
      const outcome = await sendLogoutRequest({ userId: user?.id ?? null, pushEndpoint });
      if (outcome === 'failed') {
        announceDeferredLogout();
      } else {
        forgetPendingLogout(pendingLogout);
      }
      if (outcome === 'session_kept') {
        // Cookies patria inému účtu, prihlásenému v inej karte: server ich nechal a táto karta ho načíta (nález 471).
        // Druhé čistenie odberu sa nespustí, odber v prehliadači už môže patriť jemu.
        setMayHaveRefreshCookie(true);
        reloadPage();
        return;
      }
      clearAuthState();
      applyResolvedUser(null);
      setIsLoading(false);
      // Účet je už vynulovaný, takže rozbehnutá registrácia nič nepošle ani po uvoľnení príznaku (nález 459).
      await finishDevicePushLogout();
      logoutInProgressRef.current = false;
      router.replace('/');
    })();
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      applyResolvedUser(updatedUser);
    }
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateUser,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
