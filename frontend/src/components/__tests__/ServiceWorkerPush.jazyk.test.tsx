/**
 * Push upozornenie v jazyku aplikácie (nález 489, K101): aplikácia uloží preložené texty do cache a `public/sw.js` ich
 * pri upozornení na správu použije. Testy spájajú obe strany cez jednu atrapu `caches`, aby sa nerozišli názov cache,
 * adresa záznamu ani tvar textov; jazyk nastavuje skutočný `LanguageProvider` so skutočnými katalógmi.
 */

import React from 'react';
import fs from 'fs';
import path from 'path';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { cleanupDevelopmentServiceWorkers } from '@/components/ServiceWorker';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { PUSH_TEXTS_CACHE, PUSH_TEXTS_URL, savePushNotificationTexts } from '@/lib/pushNotificationTexts';

// Globálny mock z `jest.setup.js` je vždy slovenský; tu treba skutočný provider a katalógy.
jest.unmock('@/contexts/LanguageContext');

const ORIGIN = 'https://svaply.com';
/** Presne to, čo posiela `webpush_delivery.py` – náhradné slovenské texty. */
const SPRAVA_ZO_SERVERA = {
  type: 'message_push',
  conversationId: 42,
  url: '/dashboard/messages?conversationId=42',
  title: 'Nová správa',
  body: 'Máte novú správu v aplikácii Svaply.',
  tag: 'messages-conversation-42',
};

class OdpovedAtrapa {
  constructor(private readonly telo: string) {}
  async text() {
    return this.telo;
  }
  async json() {
    return JSON.parse(this.telo);
  }
}

function vytvorCaches() {
  const sklady = new Map<string, Map<string, string>>();
  const kluc = (adresa: string) => new URL(adresa, ORIGIN).pathname;
  return {
    sklady,
    open: jest.fn(async (nazov: string) => {
      const sklad = sklady.get(nazov) ?? new Map<string, string>();
      sklady.set(nazov, sklad);
      return {
        put: async (adresa: string, odpoved: OdpovedAtrapa) => {
          sklad.set(kluc(adresa), await odpoved.text());
        },
        match: async (adresa: string) => {
          const telo = sklad.get(kluc(adresa));
          return telo === undefined ? undefined : new OdpovedAtrapa(telo);
        },
        add: async () => undefined,
      };
    }),
    keys: jest.fn(async () => [...sklady.keys()]),
    delete: jest.fn(async (nazov: string) => sklady.delete(nazov)),
  };
}

type Caches = ReturnType<typeof vytvorCaches>;

/** Načíta `public/sw.js` nad atrapami a vráti jeho obsluhy udalostí. */
function nacitajWorker(caches: unknown) {
  const zdroj = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8');
  const obsluhy: Record<string, (udalost: unknown) => void> = {};
  const showNotification = jest.fn().mockResolvedValue(undefined);
  const self = {
    skipWaiting: jest.fn(),
    addEventListener: (typ: string, obsluha: (udalost: unknown) => void) => {
      obsluhy[typ] = obsluha;
    },
    registration: { showNotification },
    clients: { claim: jest.fn().mockResolvedValue(undefined) },
    location: { origin: ORIGIN },
  };
  new Function('self', 'caches', 'console', zdroj)(self, caches, { log: jest.fn(), warn: jest.fn() });

  async function spusti(typ: string, udalost: Record<string, unknown> = {}) {
    const cakanie: Promise<unknown>[] = [];
    obsluhy[typ]({ ...udalost, waitUntil: (slub: Promise<unknown>) => cakanie.push(slub) });
    await Promise.all(cakanie);
  }

  const posliPush = (sprava: unknown = SPRAVA_ZO_SERVERA) => spusti('push', { data: { json: () => sprava } });

  /** Posledné zobrazené upozornenie v tvare, ktorý vidí používateľ. */
  const zobrazene = () => {
    const [nadpis, volby] = showNotification.mock.calls.at(-1) as [string, { body: string; actions: { title: string }[] }];
    return { nadpis, text: volby.body, tlacidla: volby.actions.map((akcia) => akcia.title) };
  };

  return { showNotification, spusti, posliPush, zobrazene };
}

function PrepinacJazyka() {
  const { setLocale } = useLanguage();
  return (
    <>
      <button type="button" onClick={() => setLocale('de')}>
        de
      </button>
      <button type="button" onClick={() => setLocale('hu')}>
        hu
      </button>
    </>
  );
}

describe('push upozornenie v jazyku aplikácie', () => {
  let caches: Caches;
  const povodnaResponse = (global as { Response?: unknown }).Response;
  const povodnyFetch = (global as { fetch?: unknown }).fetch;

  beforeEach(() => {
    caches = vytvorCaches();
    Object.defineProperty(window, 'caches', { value: caches, configurable: true });
    (global as { Response?: unknown }).Response = OdpovedAtrapa;
    // Zisťovanie krajiny podľa IP v teste neprebieha.
    (global as { fetch?: unknown }).fetch = jest.fn().mockRejectedValue(new Error('offline'));
    window.localStorage.clear();
  });

  afterEach(() => {
    delete (window as { caches?: unknown }).caches;
    (global as { Response?: unknown }).Response = povodnaResponse;
    (global as { fetch?: unknown }).fetch = povodnyFetch;
    jest.useRealTimers();
  });

  const ulozene = () => caches.sklady.get(PUSH_TEXTS_CACHE)?.get(PUSH_TEXTS_URL);

  it.each([
    ['slovenčina', 'sk', 'Nová správa', 'Máte novú správu v aplikácii Svaply.', 'Otvoriť', 'Zavrieť'],
    ['angličtina', 'en', 'New message', 'You have a new message on Svaply.', 'Open', 'Close'],
    ['čeština', 'cs', 'Nová zpráva', 'Máte novou zprávu v aplikaci Svaply.', 'Otevřít', 'Zavřít'],
    ['poľština', 'pl', 'Nowa wiadomość', 'Masz nową wiadomość w aplikacji Svaply.', 'Otwórz', 'Zamknij'],
    ['nemčina', 'de', 'Neue Nachricht', 'Sie haben eine neue Nachricht in Svaply.', 'Öffnen', 'Schließen'],
    ['maďarčina', 'hu', 'Új üzenet', 'Új üzenete érkezett a Svaply alkalmazásban.', 'Megnyitás', 'Bezárás'],
  ])('jazyk aplikácie %s: upozornenie je celé v ňom', async (_nazov, jazyk, nadpis, text, otvorit, zavriet) => {
    window.localStorage.setItem('appLocale', jazyk);
    render(<LanguageProvider>{null}</LanguageProvider>);
    await waitFor(() => expect(ulozene()).toContain(JSON.stringify(text)));

    const worker = nacitajWorker(caches);
    await worker.posliPush();

    expect(worker.zobrazene()).toEqual({ nadpis, text, tlacidla: [otvorit, zavriet] });
  });

  it('po zmene jazyka použije posledný zvolený jazyk', async () => {
    render(
      <LanguageProvider>
        <PrepinacJazyka />
      </LanguageProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'de' }));
    fireEvent.click(screen.getByRole('button', { name: 'hu' }));
    await waitFor(() => expect(ulozene()).toContain('Új üzenet'));

    const worker = nacitajWorker(caches);
    await worker.posliPush();

    expect(worker.zobrazene().nadpis).toBe('Új üzenet');
  });

  it('pomalší skorší zápis neprepíše neskorší jazyk', async () => {
    const otvor = caches.open.getMockImplementation() as (nazov: string) => Promise<unknown>;
    caches.open.mockImplementationOnce(async (nazov: string) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return otvor(nazov) as ReturnType<typeof caches.open>;
    });
    const texty = { title: 'skorší', body: 'b', open: 'o', close: 'c' };

    const skorsi = savePushNotificationTexts(texty);
    const neskorsi = savePushNotificationTexts({ ...texty, title: 'neskorší' });
    await Promise.all([skorsi, neskorsi]);
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(ulozene()).toContain('neskorší');
  });

  it('bez uložených textov zobrazí text zo servera a slovenské tlačidlá', async () => {
    const worker = nacitajWorker(caches);
    await worker.posliPush();

    expect(worker.zobrazene()).toEqual({
      nadpis: 'Nová správa',
      text: 'Máte novú správu v aplikácii Svaply.',
      tlacidla: ['Otvoriť', 'Zavrieť'],
    });
  });

  it.each([
    ['poškodený záznam', 'nie je JSON'],
    ['záznam iného tvaru', '42'],
    ['prázdne hodnoty', '{"title":"  ","body":"","open":7}'],
  ])('%s nahradí textom zo servera', async (_nazov, telo) => {
    caches.sklady.set(PUSH_TEXTS_CACHE, new Map([[PUSH_TEXTS_URL, telo]]));

    const worker = nacitajWorker(caches);
    await worker.posliPush();

    expect(worker.zobrazene()).toEqual({
      nadpis: 'Nová správa',
      text: 'Máte novú správu v aplikácii Svaply.',
      tlacidla: ['Otvoriť', 'Zavrieť'],
    });
  });

  it('keď cache zlyhá, upozornenie sa zobrazí', async () => {
    const worker = nacitajWorker({ open: jest.fn().mockRejectedValue(new Error('SecurityError')) });
    await worker.posliPush();

    expect(worker.zobrazene().nadpis).toBe('Nová správa');
  });

  it('keď cache neodpovedá, upozornenie sa po chvíli zobrazí bez nej', async () => {
    jest.useFakeTimers();
    const worker = nacitajWorker({ open: jest.fn(() => new Promise(() => undefined)) });
    const push = worker.posliPush();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    await push;

    expect(worker.zobrazene().nadpis).toBe('Nová správa');
  });

  it('iný druh upozornenia si ponechá texty zo servera', async () => {
    window.localStorage.setItem('appLocale', 'en');
    render(<LanguageProvider>{null}</LanguageProvider>);
    await waitFor(() => expect(ulozene()).toContain('New message'));

    const worker = nacitajWorker(caches);
    await worker.posliPush({ type: 'ine', title: 'Iný nadpis', body: 'Iný text' });

    expect(worker.zobrazene()).toEqual({ nadpis: 'Iný nadpis', text: 'Iný text', tlacidla: ['Otvoriť', 'Zavrieť'] });
  });

  it('aktivácia novej verzie workera uložené texty nezmaže', async () => {
    caches.sklady.set(PUSH_TEXTS_CACHE, new Map([[PUSH_TEXTS_URL, '{}']]));
    caches.sklady.set('svaply-static-v1', new Map());

    const worker = nacitajWorker(caches);
    await worker.spusti('activate');

    expect([...caches.sklady.keys()]).toEqual([PUSH_TEXTS_CACHE]);
  });

  it('vo vývoji sa texty neukladajú, takže vývojové upratovanie stránku neobnoví', async () => {
    const prostredie = jest.replaceProperty(process.env, 'NODE_ENV', 'development');
    try {
      window.localStorage.setItem('appLocale', 'en');
      window.sessionStorage.clear();
      render(<LanguageProvider>{null}</LanguageProvider>);
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

      const reload = jest.fn();
      await cleanupDevelopmentServiceWorkers({
        serviceWorker: { getRegistrations: async () => [], controller: null },
        cacheStorage: caches,
        sessionStorage: window.sessionStorage,
        reload,
      });

      expect(ulozene()).toBeUndefined();
      expect(reload).not.toHaveBeenCalled();
    } finally {
      prostredie.restore();
    }
  });

  it('v produkcii sa texty ukladajú a worker ich použije', async () => {
    const prostredie = jest.replaceProperty(process.env, 'NODE_ENV', 'production');
    try {
      window.localStorage.setItem('appLocale', 'en');
      render(<LanguageProvider>{null}</LanguageProvider>);
      await waitFor(() => expect(ulozene()).toContain('New message'));

      const worker = nacitajWorker(caches);
      await worker.posliPush();

      expect(worker.zobrazene().nadpis).toBe('New message');
    } finally {
      prostredie.restore();
    }
  });
});
