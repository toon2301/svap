import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../messages/cs.json';
import de from '../../../../messages/de.json';
import en from '../../../../messages/en.json';
import hu from '../../../../messages/hu.json';
import pl from '../../../../messages/pl.json';
import sk from '../../../../messages/sk.json';
import MobileTopNav from '../MobileTopNav';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku, `locale` určuje tvary množného čísla. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';
let mockRequestsUnreadCount = 0;
let mockMessageUnreadCount = 0;

const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));
jest.mock('../contexts/RequestsNotificationsContext', () => ({
  __esModule: true,
  useRequestsNotifications: () => ({ unreadCount: mockRequestsUnreadCount }),
  useMessagesNotifications: () => ({ unreadCount: mockMessageUnreadCount }),
  useNotificationsUnread: () => ({ unreadCount: 0 }),
}));

/**
 * Spodná navigácia na mobile v šiestich jazykoch (nález 176): popisy tlačidiel („Domov“, „Hľadať“, „Správy“, „Spolupráce“, „Upozornenia“) a popisy
 * odznakov s počtom nových správ a žiadostí boli pevne po slovensky; počty majú správny tvar slova (1, 2 až 4, 5 a viac). V slovenčine sa mení len tvar
 * pre 5 a viac: bolo „5 nové správy“, správne je „5 nových správ“. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const NAV: Record<Locale, string[]> = {
  sk: ['Domov', 'Hľadať', 'Správy', 'Spolupráce', 'Upozornenia'],
  cs: ['Domů', 'Hledat', 'Zprávy', 'Žádosti', 'Upozornění'],
  pl: ['Strona główna', 'Szukaj', 'Wiadomości', 'Prośby', 'Powiadomienia'],
  en: ['Home', 'Search', 'Messages', 'Requests', 'Notifications'],
  de: ['Startseite', 'Suchen', 'Nachrichten', 'Anfragen', 'Benachrichtigungen'],
  hu: ['Főoldal', 'Keresés', 'Üzenetek', 'Kérések', 'Értesítések'],
};

/** Popisy odznaku pre 1, 2 a 5 nových správ a žiadostí. */
const BADGES: Record<Locale, { messages: [string, string, string]; requests: [string, string, string] }> = {
  sk: { messages: ['1 nová správa', '2 nové správy', '5 nových správ'], requests: ['1 nová žiadosť', '2 nové žiadosti', '5 nových žiadostí'] },
  cs: { messages: ['1 nová zpráva', '2 nové zprávy', '5 nových zpráv'], requests: ['1 nová žádost', '2 nové žádosti', '5 nových žádostí'] },
  pl: { messages: ['1 nowa wiadomość', '2 nowe wiadomości', '5 nowych wiadomości'], requests: ['1 nowa prośba', '2 nowe prośby', '5 nowych próśb'] },
  en: { messages: ['1 new message', '2 new messages', '5 new messages'], requests: ['1 new request', '2 new requests', '5 new requests'] },
  de: { messages: ['1 neue Nachricht', '2 neue Nachrichten', '5 neue Nachrichten'], requests: ['1 neue Anfrage', '2 neue Anfragen', '5 neue Anfragen'] },
  hu: { messages: ['1 új üzenet', '2 új üzenet', '5 új üzenet'], requests: ['1 új kérés', '2 új kérés', '5 új kérés'] },
};
const COUNTS = [1, 2, 5] as const;

describe.each(LOCALES)('MobileTopNav, jazyk %s (nález 176)', (locale) => {
  beforeEach(() => {
    mockLocale = locale;
    mockRequestsUnreadCount = 0;
    mockMessageUnreadCount = 0;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('tlačidlá navigácie majú popisy v jazyku rozhrania', () => {
    render(<MobileTopNav activeItem="home" onItemClick={jest.fn()} />);

    for (const name of NAV[locale]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it.each(COUNTS.map((count, index) => [count, index] as const))('odznak %i nových správ má správny tvar slova', (count, index) => {
    mockMessageUnreadCount = count;
    render(<MobileTopNav activeItem="home" onItemClick={jest.fn()} />);

    expect(screen.getByLabelText(BADGES[locale].messages[index])).toBeInTheDocument();
  });

  it.each(COUNTS.map((count, index) => [count, index] as const))('odznak %i nových žiadostí má správny tvar slova', (count, index) => {
    mockRequestsUnreadCount = count;
    render(<MobileTopNav activeItem="home" onItemClick={jest.fn()} />);

    expect(screen.getByLabelText(BADGES[locale].requests[index])).toBeInTheDocument();
  });
});
