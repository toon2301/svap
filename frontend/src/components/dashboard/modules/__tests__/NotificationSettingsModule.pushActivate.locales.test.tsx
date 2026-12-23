/**
 * Karta „Upozornenia na tomto zariadení“ s tlačidlom „Potvrdiť upozornenia“ v Nastaveniach → Upozornenia (nález 459)
 * pod skutočným `LanguageProvider` a uloženým jazykom (`appLocale`), vo všetkých šiestich jazykoch aplikácie. Globálny
 * mock jazyka z `jest.setup.js` vracia slovenčinu a chýbajúci preklad by skryl, preto sú nadpis, text aj tlačidlo
 * zapísané výslovne pre každý jazyk. Používa sa skutočný hook nastavení; mockuje sa len sieťový klient a prehliadač
 * s udeleným povolením bez aktivácie účtu.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

import NotificationSettingsModule from '../NotificationSettingsModule';

jest.unmock('@/contexts/LanguageContext');

jest.mock('@/lib/api', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
  endpoints: {
    push: {
      vapidPublicKey: '/auth/push/vapid-public-key/',
      subscriptions: '/auth/push/subscriptions/',
      subscriptionCurrent: '/auth/push/subscriptions/current/',
      preferences: '/auth/push/preferences/',
    },
  },
}));

const TEXTY = [
  [
    'sk',
    'Upozornenia na tomto zariadení',
    'Potvrď, že chceš na tomto zariadení dostávať upozornenia na nové správy.',
    'Potvrdiť upozornenia',
  ],
  [
    'en',
    'Notifications on this device',
    'Confirm that you want to get notifications about new messages on this device.',
    'Confirm notifications',
  ],
  [
    'cs',
    'Upozornění na tomto zařízení',
    'Potvrď, že chceš na tomto zařízení dostávat upozornění na nové zprávy.',
    'Potvrdit upozornění',
  ],
  [
    'de',
    'Benachrichtigungen auf diesem Gerät',
    'Bestätige, dass du auf diesem Gerät Benachrichtigungen über neue Nachrichten erhalten möchtest.',
    'Benachrichtigungen bestätigen',
  ],
  [
    'hu',
    'Értesítések ezen az eszközön',
    'Erősítsd meg, hogy ezen az eszközön szeretnél értesítéseket kapni az új üzenetekről.',
    'Értesítések megerősítése',
  ],
  [
    'pl',
    'Powiadomienia na tym urządzeniu',
    'Potwierdź, że chcesz otrzymywać na tym urządzeniu powiadomienia o nowych wiadomościach.',
    'Potwierdź powiadomienia',
  ],
] as const;

/** Prehliadač s podporou push, udeleným povolením a bez odberu; zariadenie účtu aktivované nie je. */
function setupBrowser() {
  const registration = { pushManager: { getSubscription: jest.fn().mockResolvedValue(null), subscribe: jest.fn() } };
  for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
    Object.defineProperty(target, 'Notification', { configurable: true, writable: true, value: { permission: 'granted' } });
    Object.defineProperty(target, 'PushManager', { configurable: true, writable: true, value: function PushManager() {} });
  }
  Object.defineProperty(window, 'isSecureContext', { configurable: true, writable: true, value: true });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    writable: true,
    value: { register: jest.fn().mockResolvedValue(registration) },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  setupBrowser();
  setCurrentAccountId(1);
  jest.mocked(api.get).mockResolvedValue({ data: { in_app_notifications: true, push_notifications: true } });
});

afterEach(() => {
  setCurrentAccountId(null);
  for (const target of [window, globalThis] as Array<Record<string, unknown>>) {
    Reflect.deleteProperty(target, 'Notification');
    Reflect.deleteProperty(target, 'PushManager');
  }
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe.each(TEXTY)('Karta aktivácie push na zariadení (%s)', (jazyk, nadpis, text, tlacidlo) => {
  it('ukáže nadpis, vysvetlenie a tlačidlo v zvolenom jazyku, bez „Nie teraz“', async () => {
    window.localStorage.setItem('appLocale', jazyk);
    window.localStorage.setItem(
      GEO_DETECTION_CACHE_KEY,
      JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
    );

    render(
      <LanguageProvider>
        <NotificationSettingsModule />
      </LanguageProvider>,
    );

    const karta = await waitFor(() => screen.getByTestId('notifications-push-prompt-desktop'));
    await waitFor(() => expect(within(karta).getByRole('button', { name: tlacidlo })).toBeEnabled());
    expect(within(karta).getByRole('heading', { name: nadpis })).toBeInTheDocument();
    expect(karta).toHaveTextContent(text);
    // Iné tlačidlo v karte nie je, takže ani „Nie teraz“.
    expect(within(karta).getAllByRole('button')).toHaveLength(1);
    // Bez aktivácie sa nič neregistruje.
    expect(api.post).not.toHaveBeenCalled();
  });
});
