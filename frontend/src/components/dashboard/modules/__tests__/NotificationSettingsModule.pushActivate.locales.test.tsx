/**
 * Karta „Aktivovať na tomto zariadení“ v Nastaveniach → Upozornenia (nález 459) pod skutočným `LanguageProvider` a
 * uloženým jazykom (`appLocale`), vo všetkých šiestich jazykoch aplikácie. Globálny mock jazyka z `jest.setup.js` vracia
 * slovenčinu a chýbajúci preklad by skryl, preto sú názvy karty a tlačidla zapísané výslovne pre každý jazyk. Používa sa
 * skutočný hook nastavení; mockuje sa len sieťový klient a prehliadač s udeleným povolením bez aktivácie účtu.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LanguageProvider } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { setCurrentAccountId } from '@/lib/currentAccount';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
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
  ['sk', sk, 'Upozornenia na tomto zariadení', 'Aktivovať na tomto zariadení'],
  ['en', en, 'Notifications on this device', 'Activate on this device'],
  ['cs', cs, 'Upozornění na tomto zařízení', 'Aktivovat na tomto zařízení'],
  ['de', de, 'Benachrichtigungen auf diesem Gerät', 'Auf diesem Gerät aktivieren'],
  ['hu', hu, 'Értesítések ezen az eszközön', 'Aktiválás ezen az eszközön'],
  ['pl', pl, 'Powiadomienia na tym urządzeniu', 'Aktywuj na tym urządzeniu'],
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

describe.each(TEXTY)('Karta aktivácie push na zariadení (%s)', (jazyk, katalog, nadpis, tlacidlo) => {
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
    expect(karta).toHaveTextContent(katalog.notifications.pushActivateBody);
    // Iné tlačidlo v karte nie je, takže ani „Nie teraz“.
    expect(within(karta).getAllByRole('button')).toHaveLength(1);
    // Bez aktivácie sa nič neregistruje.
    expect(api.post).not.toHaveBeenCalled();
  });
});
