'use client';

/**
 * Odber push tohto zariadenia viazaný na účet (nález 459).
 *
 * Odber patrí prehliadaču, nie účtu, preto ho odhlásenie zruší. Registrácia ide cez jednu funkciu, ktorá po zmene účtu
 * ani počas odhlasovania nič neposiela.
 */

import { ensureSessionRefreshed } from '@/lib/api';
import { getCurrentAccountId } from '@/lib/currentAccount';

import {
  detectBrowserPushSupport,
  ensureBrowserPushSubscription,
  registerBrowserPushSubscription,
} from './pushBrowser';

/** Najdlhšie čakanie odhlásenia na zrušenie miestneho odberu. */
export const LOGOUT_PUSH_TIMEOUT_MS = 2500;

let logoutInProgress = false;
let releaseSettled = true;
let pendingRegistration: { userId: number; promise: Promise<boolean> } | null = null;

/** Server odmietol registráciu, lebo relácia sa nezhoduje (napr. práve rotovala refresh cookie). */
function isSessionMismatch(error: unknown): boolean {
  const response = (error as { response?: { status?: number; data?: { error_code?: string } } } | null)?.response;
  return response?.status === 403 && response.data?.error_code === 'push_session_mismatch';
}

/** Jeden beh registrácie; pred odberom aj pred odoslaním overí, že sa účet nezmenil a neodhlasuje sa. */
async function runRegistration(userId: number): Promise<boolean> {
  const isCurrent = () => !logoutInProgress && getCurrentAccountId() === userId;
  if (!isCurrent()) {
    return false;
  }
  const subscription = await ensureBrowserPushSubscription();
  if (!isCurrent()) {
    return false;
  }
  try {
    await registerBrowserPushSubscription(subscription, userId);
  } catch (error) {
    // Jeden opakovaný pokus po obnove relácie, nikdy viac.
    if (!isSessionMismatch(error) || (await ensureSessionRefreshed()) !== 'refreshed') {
      throw error;
    }
    if (!isCurrent()) {
      return false;
    }
    await registerBrowserPushSubscription(subscription, userId);
  }
  return true;
}

/**
 * Zaregistruje odber tohto zariadenia pre účet `userId`; súbežné volania pre ten istý účet zdieľajú jeden beh.
 * Vráti `false`, ak sa účet medzitým zmenil alebo beží odhlásenie (vtedy nič neposiela). Chyby prehliadača a servera
 * vyhodí volajúcemu.
 */
export function registerThisDevice(userId: number): Promise<boolean> {
  if (pendingRegistration?.userId === userId) {
    return pendingRegistration.promise;
  }
  const promise: Promise<boolean> = runRegistration(userId).finally(() => {
    if (pendingRegistration?.promise === promise) {
      pendingRegistration = null;
    }
  });
  pendingRegistration = { userId, promise };
  return promise;
}

/** `true`, ak úloha do `ms` skončila (úspechom aj chybou); `false`, ak ešte beží. Nikdy nezlyhá. */
function settlesWithin(task: Promise<unknown>, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(false), ms);
    const done = () => {
      window.clearTimeout(timer);
      resolve(true);
    };
    task.then(done, done);
  });
}

/** Zruší existujúci odber bez registrácie service workera; `onEndpoint` dostane adresu ešte pred zrušením. */
async function unsubscribeExisting(onEndpoint?: (endpoint: string) => void): Promise<void> {
  if (!detectBrowserPushSupport().supported) {
    return;
  }
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) {
    return;
  }
  onEndpoint?.(subscription.endpoint);
  await subscription.unsubscribe();
}

/**
 * Pred odhlásením zruší miestny odber tohto zariadenia a vráti jeho endpoint, ktorý server vymaže. Od tejto chvíle sa
 * registrácia neposiela. Odhlásenie na prehliadač nečaká dlhšie než `LOGOUT_PUSH_TIMEOUT_MS`.
 */
export async function releaseDevicePushOnLogout(): Promise<string | null> {
  logoutInProgress = true;
  pendingRegistration = null;
  let endpoint: string | null = null;
  releaseSettled = await settlesWithin(
    unsubscribeExisting((found) => {
      endpoint = found;
    }),
    LOGOUT_PUSH_TIMEOUT_MS,
  );
  return endpoint;
}

/**
 * Po odpovedi servera: ešte jedno miestne zrušenie zachytí odber, ktorý rozbehnutá registrácia vytvorila až po prvom
 * (na zaseknutý prehliadač sa znova nečaká), a registrácie sa znova povolia.
 */
export async function finishDevicePushLogout(): Promise<void> {
  if (releaseSettled) {
    await settlesWithin(unsubscribeExisting(), LOGOUT_PUSH_TIMEOUT_MS);
  }
  logoutInProgress = false;
}
