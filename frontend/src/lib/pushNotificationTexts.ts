/**
 * Texty push upozornení v jazyku aplikácie pre service worker (nález 489, K101).
 *
 * Server posiela jeden text pre všetkých (jazyk používateľa nepozná) a `public/sw.js` nevidí `localStorage`. Aplikácia
 * preto pri každom nastavení jazyka uloží preložené texty do samostatnej cache a worker ich pri upozornení na správu
 * prečíta. Sú to len pevné texty rozhrania, žiadne osobné údaje, takže ich odhlásenie nemusí mazať.
 *
 * Názov cache a adresa záznamu musia byť rovnaké ako v `public/sw.js` (stráži to test `ServiceWorkerPush.jazyk`).
 */

export const PUSH_TEXTS_CACHE = 'svaply-push-texts';
export const PUSH_TEXTS_URL = '/__svaply/push-texts';

export type PushNotificationTexts = {
  title: string;
  body: string;
  open: string;
  close: string;
};

// Zápisy idú za sebou, aby pri rýchlej zmene jazyka neostal v cache starší text.
let pendingWrite: Promise<void> = Promise.resolve();

/**
 * Uloží preložené texty pre `public/sw.js`. Vo vývoji nerobí nič: `ServiceWorker.tsx` tam ruší service worker, maže
 * všetky cache `svaply-*` a po mazaní obnoví stránku, takže zápis spôsoboval opakované obnovovanie.
 */
export function savePushNotificationTexts(texts: PushNotificationTexts): Promise<void> {
  if (process.env.NODE_ENV === 'development') return Promise.resolve();
  pendingWrite = pendingWrite.then(async () => {
    try {
      // Cache API nie je na nezabezpečenom pôvode ani vo všetkých súkromných režimoch.
      if (typeof window === 'undefined' || !window.caches) return;
      const cache = await window.caches.open(PUSH_TEXTS_CACHE);
      await cache.put(
        PUSH_TEXTS_URL,
        new Response(JSON.stringify(texts), { headers: { 'Content-Type': 'application/json' } }),
      );
    } catch {
      // Bez uložených textov worker použije text zo servera, takže upozornenie príde aj tak.
    }
  });
  return pendingWrite;
}
