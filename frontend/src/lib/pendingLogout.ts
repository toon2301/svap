/**
 * Odhlásenie, ktoré server ešte nepotvrdil (nález 466). Zámer sa zapíše pri kliknutí na „Odhlásiť sa“ a zmaže sa, keď ho
 * server prijme. Dovtedy ho aplikácia dokončí pri štarte, po obnovení pripojenia, pri návrate na kartu a pred ďalším
 * prihlásením. Dokončenie posiela, ako dávno používateľ rozhodol, aby server neukončil reláciu, ktorá vznikla neskôr.
 * Každý zámer má vlastný kľúč: zápis a zmazanie jednej karty tak nezmaže zámer, ktorý medzitým zapísala iná.
 */

import { sendLogoutRequest, type LogoutOutcome } from '@/lib/logoutRequest';

/** Predpona kľúčov so zámermi; za ňou je čas rozhodnutia a účet. */
export const PENDING_LOGOUT_KEY = 'svaplyPendingLogoutV1';
/** Udalosť, po ktorej rozhranie povie, že odhlásenie sa na serveri dokončí neskôr. */
export const LOGOUT_DEFERRED_EVENT = 'svaply:logout-deferred';
/** Obnovovací token platí 7 dní; po nich už nie je čo ukončiť. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type PendingLogout = {
  /** Odhlasovaný účet; `null`, ak sa pred kliknutím nezistil. */
  userId: number | null;
  /** Adresa push odberu zariadenia, ktorú má server vymazať (nález 459). */
  endpoint: string | null;
  /** Kedy používateľ o odhlásení rozhodol (`Date.now()`). */
  at: number;
};

type StoredIntent = { key: string; record: PendingLogout };

/** `none`: niet čo dokončiť, alebo práve beží prihlásenie, ktoré by odpoveď mohla zasiahnuť. */
export type PendingLogoutResult = LogoutOutcome | 'none';

let settling: Promise<PendingLogoutResult> | null = null;
let loginsInProgress = 0;

/** Uloží záznam pod kľúč; bez úložiska ostáva len okamžité odhlásenie. */
function write(key: string, record: PendingLogout): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Úložisko nie je dostupné.
  }
}

/** Zmaže kľúč so zámerom. */
function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Úložisko nie je dostupné.
  }
}

/** Záznam z textu úložiska, alebo `null`, keď nemá očakávaný tvar. */
function parse(raw: string): PendingLogout | null {
  try {
    const { userId, endpoint, at } = JSON.parse(raw) as Partial<PendingLogout>;
    const valid =
      (userId === null || typeof userId === 'number') &&
      (endpoint === null || typeof endpoint === 'string') &&
      typeof at === 'number';
    return valid ? { userId, endpoint, at } : null;
  } catch {
    return null;
  }
}

/** Platné zámery od najnovšieho; neplatné a vypršané záznamy zmaže. */
function storedIntents(): StoredIntent[] {
  const intents: StoredIntent[] = [];
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
    for (const key of keys) {
      if (!key?.startsWith(PENDING_LOGOUT_KEY)) continue;
      const record = parse(storage.getItem(key) ?? '');
      if (record && Date.now() - record.at <= MAX_AGE_MS) {
        intents.push({ key, record });
      } else {
        remove(key);
      }
    }
  } catch {
    // Úložisko nie je dostupné.
  }
  return intents.sort((a, b) => b.record.at - a.record.at);
}

/** Najnovšie nedokončené odhlásenie, alebo `null`. */
export function readPendingLogout(): PendingLogout | null {
  return storedIntents()[0]?.record ?? null;
}

/**
 * Zámer, ktorý udalosť `storage` priniesla z inej karty. Berie sa z udalosti, lebo rýchla odpoveď servera ho mohla
 * z úložiska medzitým zmazať, a karta toho istého účtu by ostala prihlásená.
 */
export function pendingLogoutFromStorageEvent(event: StorageEvent): PendingLogout | null {
  return event.key?.startsWith(PENDING_LOGOUT_KEY) && event.newValue ? parse(event.newValue) : null;
}

/** Či ide o ten istý zámer odhlásiť sa. */
function isSame(a: PendingLogout, b: PendingLogout): boolean {
  return a.userId === b.userId && a.at === b.at;
}

/** Zapíše zámer odhlásiť sa a vráti záznam na neskoršie doplnenie a zmazanie. */
export function rememberPendingLogout(userId: number | null): PendingLogout {
  const record: PendingLogout = { userId, endpoint: null, at: Date.now() };
  write(`${PENDING_LOGOUT_KEY}:${record.at}:${userId}`, record);
  return record;
}

/** Doplní adresu push odberu do toho istého záznamu. */
export function setPendingLogoutEndpoint(record: PendingLogout, endpoint: string): void {
  storedIntents()
    .filter((intent) => isSame(intent.record, record))
    .forEach((intent) => write(intent.key, { ...intent.record, endpoint }));
}

/** Zmaže záznamy toho istého zámeru; zámery z iných kliknutí ostanú. */
export function forgetPendingLogout(record: PendingLogout): void {
  storedIntents()
    .filter((intent) => isSame(intent.record, record))
    .forEach((intent) => remove(intent.key));
}

/** Dokončí nedokončené odhlásenie; súbežné volania zdieľajú jeden pokus. */
export function settlePendingLogout(): Promise<PendingLogoutResult> {
  if (settling) {
    return settling;
  }
  const record = loginsInProgress > 0 ? null : readPendingLogout();
  if (!record) {
    return Promise.resolve('none');
  }
  settling = sendLogoutRequest({ userId: record.userId, pushEndpoint: record.endpoint, intentAt: record.at })
    .then((outcome) => {
      if (outcome !== 'failed') {
        forgetPendingLogout(record);
      }
      return outcome;
    })
    .finally(() => {
      settling = null;
    });
  return settling;
}

/**
 * Spustí prihlásenie až po pokuse dokončiť predošlé odhlásenie a počas neho ďalší pokus nespustí. Po úspechu zmaže
 * zámery spred prihlásenia: predošlú reláciu toho istého prehliadača server pri prihlásení ukončí sám (nález 471).
 */
export async function withPendingLogoutSettled<T>(login: () => Promise<T>): Promise<T> {
  await settlePendingLogout();
  const unfinished = storedIntents();
  loginsInProgress += 1;
  try {
    const result = await login();
    unfinished.forEach((intent) => remove(intent.key));
    return result;
  } finally {
    loginsInProgress -= 1;
  }
}

/** Oznámi rozhraniu, že odhlásenie sa na serveri dokončí neskôr. */
export function announceDeferredLogout(): void {
  window.dispatchEvent(new Event(LOGOUT_DEFERRED_EVENT));
}
