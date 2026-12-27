'use client';

/**
 * Odber push tohto zariadenia viazaný na účet (nález 459).
 *
 * Odber patrí prehliadaču, nie účtu: na spoločnom zariadení ho preto smie zaregistrovať len účet, ktorý to sám potvrdil
 * (súhlas v `localStorage` podľa id účtu), a odhlásenie ho zruší. Registrácia po prihlásení, v Nastaveniach aj pri
 * zapnutí ide cez jednu funkciu, ktorá po zmene účtu ani počas odhlasovania nič neposiela. Zrušenie, ktoré presiahne
 * limit odhlásenia, beží ďalej, no po začatí ďalšej registrácie (aj v inej karte) odber už nezruší. Kým sa predošlé
 * zrušenie neskončí, ďalšia registrácia sa neodošle a ohlási chybu. Adresa zaregistrovaného odberu sa pamätá pri účte,
 * aby ju odhlásenie vedelo poslať serveru, aj keď prehliadač na čítanie odberu neodpovie (nález 475).
 */

import { api, endpoints, ensureSessionRefreshed } from '@/lib/api';
import { getCurrentAccountId } from '@/lib/currentAccount';
import { logClientError } from '@/utils/clientLogging';

import { mapApiPayloadToState, type NotificationPreferencesApiPayload } from './notificationPreferenceKeys';
import {
  detectBrowserPushSupport,
  ensureBrowserPushSubscription,
  getBrowserPushPermissionState,
  registerBrowserPushSubscription,
} from './pushBrowser';

const CONSENT_KEY_PREFIX = 'svaplyPushDeviceConsentV1:';
/** Posledný začiatok vypínania Správ podľa účtu, spoločný pre karty tohto prehliadača. */
const DISABLE_STAMP_KEY_PREFIX = 'svaplyPushDisableStampV1:';
/** Posledný začiatok registrácie v tomto prehliadači (spoločný pre karty), bez údajov o účte. */
const REGISTRATION_STAMP_KEY = 'svaplyPushRegistrationStampV1';
/** Adresa odberu, ktorý účet na tomto zariadení naposledy zaregistroval (nález 475). */
const ENDPOINT_KEY_PREFIX = 'svaplyPushDeviceEndpointV1:';
/** Najdlhšie čakanie odhlásenia na zrušenie miestneho odberu. */
export const LOGOUT_PUSH_TIMEOUT_MS = 2500;
/** Koľkokrát sa obnova po prihlásení skúsi (pri štarte a po obnovení pripojenia). */
export const MAX_DEVICE_SYNC_ATTEMPTS = 3;

let logoutInProgress = false;
let releaseSettled = true;
let pendingRegistration: { userId: number; requireConsent: boolean; promise: Promise<boolean> } | null = null;
let registrationsStarted = 0;
/** Práve bežiace `unsubscribe()` z odhlásenia. */
let unsubscribing: Promise<unknown> | null = null;

/** Aktivoval účet upozornenia na tomto zariadení? Bez úložiska nie (nič sa samo neregistruje). */
export function hasPushDeviceConsent(userId: number | null): boolean {
  if (userId === null) {
    return false;
  }
  try {
    return window.localStorage.getItem(`${CONSENT_KEY_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

/** Zapamätá súhlas účtu po výslovnom zapnutí; odhlásenie ho ponechá. */
export function grantPushDeviceConsent(userId: number): void {
  try {
    window.localStorage.setItem(`${CONSENT_KEY_PREFIX}${userId}`, '1');
  } catch {
    // Bez úložiska sa po prihlásení nič neobnoví a Nastavenia ponúknu aktiváciu znova.
  }
}

/** Zruší súhlas po výslovnom vypnutí na tomto zariadení; rozbehnutá automatická registrácia sa potom zastaví. */
export function revokePushDeviceConsent(userId: number): void {
  try {
    const key = `${CONSENT_KEY_PREFIX}${userId}`;
    window.localStorage.removeItem(key);
    // Pri každom vypnutí nová hodnota, aby ho zbadalo aj zapínanie rozbehnuté v inej karte.
    window.localStorage.setItem(key, `0:${Math.random()}`);
  } catch {
    // Bez úložiska niet čo mazať.
  }
}

/** Surová hodnota súhlasu účtu vrátane značky po vypnutí. */
function readConsentValue(userId: number): string | null {
  try {
    return window.localStorage.getItem(`${CONSENT_KEY_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

/**
 * Zapíše, že účet na tomto zariadení začal Správy vypínať, ešte pred zápisom voľby na server: zapínanie rozbehnuté
 * v inej karte tak vypnutie neprebije, ani keď ono na odpoveď ešte čaká (nález 470).
 */
export function markPushDisableStart(userId: number): void {
  try {
    window.localStorage.setItem(`${DISABLE_STAMP_KEY_PREFIX}${userId}`, String(Math.random()));
  } catch {
    // Bez úložiska sa karty o sebe nedozvedia.
  }
}

/** Značka posledného začiatku vypínania účtu. */
function readDisableStamp(userId: number): string | null {
  try {
    return window.localStorage.getItem(`${DISABLE_STAMP_KEY_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

/**
 * Zapamätá si stav; vrátená funkcia povie, či odvtedy niekto na tomto zariadení súhlas zrušil alebo začal Správy
 * vypínať (aj v inej karte).
 */
export function watchPushDeviceConsent(userId: number): () => boolean {
  const before = readConsentValue(userId);
  const disableBefore = readDisableStamp(userId);
  return () => {
    const value = readConsentValue(userId);
    return (value !== '1' && value !== before) || readDisableStamp(userId) !== disableBefore;
  };
}

/** Stav začiatkov registrácie: v tejto karte z pamäte, z ostatných kariet z úložiska. */
function readRegistrationMark(): string {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(REGISTRATION_STAMP_KEY);
  } catch {
    // Bez úložiska ostáva počítadlo tejto karty.
  }
  return `${registrationsStarted}:${stored}`;
}

/** Zapíše začiatok registrácie, po ktorom môže odber patriť novému účtu. */
function markRegistrationStart(): void {
  registrationsStarted += 1;
  try {
    window.localStorage.setItem(REGISTRATION_STAMP_KEY, String(Math.random()));
  } catch {
    // Bez úložiska ostáva počítadlo tejto karty.
  }
}

/** Po úspešnej registrácii si zapamätá adresu odberu účtu. */
function rememberDeviceEndpoint(userId: number, endpoint: string): void {
  try {
    window.localStorage.setItem(`${ENDPOINT_KEY_PREFIX}${userId}`, endpoint);
  } catch {
    // Bez úložiska ostáva len adresa, ktorú pri odhlásení prečíta prehliadač.
  }
}

/** Zapamätaná adresa odberu účtu, alebo `null`. */
function readDeviceEndpoint(userId: number | null): string | null {
  if (userId === null) {
    return null;
  }
  try {
    return window.localStorage.getItem(`${ENDPOINT_KEY_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

/** Server odmietol registráciu, lebo relácia sa nezhoduje (napr. práve rotovala refresh cookie). */
function isSessionMismatch(error: unknown): boolean {
  const response = (error as { response?: { status?: number; data?: { error_code?: string } } } | null)?.response;
  return response?.status === 403 && response.data?.error_code === 'push_session_mismatch';
}

/**
 * Jeden beh registrácie; pred odberom aj pred odoslaním overí, že sa účet nezmenil, neodhlasuje sa a pri `requireConsent`
 * súhlas stále platí.
 */
async function runRegistration(userId: number, requireConsent: boolean): Promise<boolean> {
  const isCurrent = () =>
    !logoutInProgress && getCurrentAccountId() === userId && (!requireConsent || hasPushDeviceConsent(userId));
  if (!isCurrent()) {
    return false;
  }
  markRegistrationStart();
  if (unsubscribing || !releaseSettled) {
    // Predošlý odber sa ešte ruší alebo sa ho odhlásenie nedočkalo: nový účet ho nesmie prevziať, ani keď jeho
    // registrácia zlyhá.
    const settled = await settlesWithin(unsubscribing ?? unsubscribeExisting(), LOGOUT_PUSH_TIMEOUT_MS);
    if (!isCurrent()) {
      return false;
    }
    releaseSettled = settled;
    if (!settled) {
      // Popri nedokončenom zrušení sa neregistruje: mohlo by nový odber dodatočne zrušiť alebo by ho účet prevzal.
      throw new Error('Previous push subscription is still being released');
    }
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
  rememberDeviceEndpoint(userId, subscription.endpoint);
  return true;
}

/**
 * Zaregistruje odber tohto zariadenia pre účet `userId`; súbežné volania pre ten istý účet zdieľajú jeden beh.
 * Automatické cesty posielajú `requireConsent`, aby sa po zrušení súhlasu nič neobnovilo. Vráti `false`, ak sa účet
 * medzitým zmenil, beží odhlásenie alebo chýba vyžadovaný súhlas. Chyby prehliadača a servera vyhodí volajúcemu.
 */
export function registerThisDevice(userId: number, { requireConsent = false } = {}): Promise<boolean> {
  // Výslovné zapnutie nezdieľa automatický beh, lebo ten sa po zrušení súhlasu zastaví.
  if (pendingRegistration?.userId === userId && (requireConsent || !pendingRegistration.requireConsent)) {
    return pendingRegistration.promise;
  }
  const promise: Promise<boolean> = runRegistration(userId, requireConsent).finally(() => {
    if (pendingRegistration?.promise === promise) {
      pendingRegistration = null;
    }
  });
  pendingRegistration = { userId, requireConsent, promise };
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
  const mark = readRegistrationMark();
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) {
    return;
  }
  onEndpoint?.(subscription.endpoint);
  // Začala ďalšia registrácia (po limite odhlásenia alebo v inej karte): odber už môže patriť novému účtu (nález 459).
  if (readRegistrationMark() !== mark) {
    return;
  }
  unsubscribing = subscription.unsubscribe().finally(() => {
    unsubscribing = null;
  });
  await unsubscribing;
}

/**
 * Pred odhlásením zruší miestny odber tohto zariadenia a vráti jeho endpoint, ktorý server vymaže. Od tejto chvíle sa
 * registrácia neposiela. Odhlásenie na prehliadač nečaká dlhšie než `LOGOUT_PUSH_TIMEOUT_MS`; ak adresu dovtedy
 * neprečíta, vráti zapamätanú adresu odhlasovaného účtu (server maže len jeho riadok). `onRemembered` ju dostane hneď,
 * ešte pred prvým čakaním, aby sa dala zapísať k nedokončenému odhláseniu (nález 466).
 */
export async function releaseDevicePushOnLogout(onRemembered?: (endpoint: string) => void): Promise<string | null> {
  const userId = getCurrentAccountId();
  logoutInProgress = true;
  pendingRegistration = null;
  const remembered = readDeviceEndpoint(userId);
  if (remembered) {
    onRemembered?.(remembered);
  }
  let endpoint: string | null = null;
  releaseSettled = await settlesWithin(
    unsubscribeExisting((found) => {
      endpoint = found;
    }),
    LOGOUT_PUSH_TIMEOUT_MS,
  );
  return endpoint ?? readDeviceEndpoint(userId);
}

/**
 * Po odpovedi servera: ešte jedno miestne zrušenie zachytí odber, ktorý rozbehnutá registrácia vytvorila až po prvom
 * (na zaseknutý prehliadač sa znova nečaká), a registrácie sa znova povolia. Značku číta zámerne nanovo: odpoveď na
 * odhlásenie maže cookies celého prehliadača, takže odber zaregistrovaný počas čakania (aj v inej karte) zaniknúť má.
 */
export async function finishDevicePushLogout(): Promise<void> {
  if (releaseSettled) {
    await settlesWithin(unsubscribeExisting(), LOGOUT_PUSH_TIMEOUT_MS);
  }
  logoutInProgress = false;
}

/**
 * Po prihlásení a po štarte aplikácie znova zaregistruje zariadenie, ktoré si účet aktivoval (napr. po obnove hesla
 * server odber zmazal). Bez podpory, povolenia alebo súhlasu neposiela nič, pri vypnutej voľbe neregistruje. Po
 * zlyhaní skúsi znova, keď sa obnoví pripojenie, spolu najviac `MAX_DEVICE_SYNC_ATTEMPTS`-krát. Vráti funkciu, ktorá
 * čakanie zruší.
 */
export function startPushDeviceSync(userId: number): () => void {
  if (getBrowserPushPermissionState() !== 'granted' || !hasPushDeviceConsent(userId)) {
    return () => undefined;
  }

  let attempts = 0;
  let stopped = false;

  /** Prestane čakať na obnovenie pripojenia. */
  function stop() {
    stopped = true;
    window.removeEventListener('online', attempt);
  }

  /** Jeden pokus: prečíta voľbu a pri „Zapnuté“ zaregistruje zariadenie. */
  async function attempt() {
    if (stopped || attempts >= MAX_DEVICE_SYNC_ATTEMPTS) {
      return;
    }
    attempts += 1;
    try {
      const response = await api.get<NotificationPreferencesApiPayload>(endpoints.push.preferences);
      if (!stopped && mapApiPayloadToState(response.data).pushNotifications) {
        await registerThisDevice(userId, { requireConsent: true });
      }
      stop();
    } catch (error) {
      logClientError('Push device sync failed', error);
    }
  }

  window.addEventListener('online', attempt);
  void attempt();
  return stop;
}
