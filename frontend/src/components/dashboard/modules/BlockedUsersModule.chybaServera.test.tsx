import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AxiosError } from 'axios';
import { LanguageProvider } from '@/contexts/LanguageContext';
import BlockedUsersModule from './BlockedUsersModule';
import { fetchBlockedUsers } from './userBlocksApi';

// Spoločné nastavenie Jestu dodáva slovenskú náhradu jazyka; tento súbor musí použiť skutočného poskytovateľa.
jest.unmock('@/contexts/LanguageContext');
jest.mock('./userBlocksApi', () => ({
  fetchBlockedUsers: jest.fn(),
  unblockUser: jest.fn(),
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

/**
 * Chyba servera bez použiteľného textu pri načítaní zoznamu (nález 412): používateľ má vidieť text miesta v jazyku
 * rozhrania, nie anglickú vetu knižnice axios. Očakávané texty sú zadané pevne, nie z katalógov, ktoré sa testujú.
 */
const textyNacitania = [
  ['sk', 'Blokovaných používateľov sa nepodarilo načítať.'],
  ['cs', 'Blokované uživatele se nepodařilo načíst.'],
  ['en', 'Blocked users could not be loaded.'],
  ['de', 'Blockierte Nutzer konnten nicht geladen werden.'],
  ['pl', 'Nie udało się wczytać zablokowanych użytkowników.'],
  ['hu', 'Nem sikerült betölteni a letiltott felhasználókat.'],
] as const;

const odpovedeServera = [
  ['502 s HTML z brány', 502, '<html><body><h1>502 Bad Gateway</h1></body></html>'],
  ['504 s prázdnym telom', 504, ''],
  ['403 z ochrany CSRF s obyčajným textom', 403, 'CSRF token missing'],
] as const;

function chybaServera(status: number, data: string): AxiosError {
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    data,
  } as never);
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

afterEach(() => localStorage.clear());

describe.each(textyNacitania)('zoznam blokovaných používateľov, chyba servera bez textu (%s)', (jazyk, ocakavanyText) => {
  it.each(odpovedeServera)('%s ukáže text miesta v jazyku rozhrania', async (_nazov, status, telo) => {
    localStorage.setItem('appLocale', jazyk);
    jest.mocked(fetchBlockedUsers).mockRejectedValueOnce(chybaServera(status, telo));

    render(
      <LanguageProvider>
        <BlockedUsersModule />
      </LanguageProvider>
    );

    expect(await screen.findByText(ocakavanyText)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('Request failed with status code');
  });
});
