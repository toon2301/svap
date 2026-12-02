jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string, fallback?: string) => fallback ?? key }),
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }),
}));

jest.mock('./portfolioApi', () => ({
  uploadPortfolioImageInit: jest.fn(),
  uploadPortfolioImageToStorage: jest.fn(),
  uploadPortfolioImageComplete: jest.fn(),
}));

import { fireEvent, render, screen } from '@testing-library/react';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import {
  uploadPortfolioImageComplete,
  uploadPortfolioImageInit,
  uploadPortfolioImageToStorage,
} from './portfolioApi';
import type { PortfolioImage } from './portfolioTypes';
import { usePortfolioImageUploadQueue } from './usePortfolioImageUploadQueue';

/**
 * Chyby nahrávania fotky portfólia v riadku rady (nález 385, 3. oblasť a nález 398): dôvod zo servera v jazyku rozhrania
 * podľa kódu a telo odpovede, ktoré nie je JSON (odpoveď úložiska v XML, stránka s chybou), sa používateľovi neukáže.
 */

const SERVER_IMAGES: PortfolioImage[] = [];
const FILE = new File([new Uint8Array(16)], 'work.jpg', { type: 'image/jpeg' });
const INIT = { url: 'https://storage.example/upload', fields: {}, key: 'uploads/portfolio/7/work.jpg' };

function Harness() {
  const queue = usePortfolioImageUploadQueue({
    itemId: 7,
    activeImageCount: 0,
    serverImages: SERVER_IMAGES,
    onRefresh: jest.fn(),
  });
  return (
    <div>
      <button onClick={() => queue.uploadFiles([FILE])}>upload</button>
      {queue.items.map((item) => (
        <p key={item.id} data-testid="queue-row">{`${item.status} | ${item.error ?? ''}`}</p>
      ))}
    </div>
  );
}

/** Spustí nahrávanie jedného súboru a vráti text riadka rady po jeho zlyhaní. */
async function failedRowText(): Promise<string> {
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'upload' }));
  const row = await screen.findByText(/^failed \|/);
  return row.textContent ?? '';
}

const serverChyba = (data: unknown) => ({ response: { status: 400, data } });

describe('usePortfolioImageUploadQueue: chyba nahrávania v riadku rady', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (uploadPortfolioImageInit as jest.Mock).mockResolvedValue(INIT);
    (uploadPortfolioImageToStorage as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => setApiErrorTranslator(null));

  it('dôvod zo servera ukáže v jazyku rozhrania podľa kódu', async () => {
    setApiErrorTranslator((kod) => (kod === 'image_invalid_type' ? 'Invalid file type.' : undefined));
    (uploadPortfolioImageInit as jest.Mock).mockRejectedValue(
      serverChyba({ error: 'Neplatný typ súboru.', error_code: 'image_invalid_type' }),
    );

    expect(await failedRowText()).toBe('failed | Invalid file type.');
  });

  it('pri zlyhaní dokončenia dosadí najväčšiu veľkosť z parametrov', async () => {
    setApiErrorTranslator((kod) =>
      kod === 'image_too_large' ? 'The image is too large. The maximum size is {max_mb} MB.' : undefined,
    );
    (uploadPortfolioImageComplete as jest.Mock).mockRejectedValue(
      serverChyba({
        error: 'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
        error_code: 'image_too_large',
        error_params: { max_mb: 5 },
      }),
    );

    expect(await failedRowText()).toBe('failed | The image is too large. The maximum size is 5 MB.');
  });

  it('bez prekladača (slovenčina) ukáže text zo servera', async () => {
    (uploadPortfolioImageInit as jest.Mock).mockRejectedValue(
      serverChyba({ error: 'Neplatný typ súboru.', error_code: 'image_invalid_type' }),
    );

    expect(await failedRowText()).toBe('failed | Neplatný typ súboru.');
  });

  it('odpoveď úložiska v XML sa neukáže: ide záložný text', async () => {
    const xml = '<?xml version="1.0"?><Error><Code>AccessDenied</Code><Message>Invalid according to Policy</Message></Error>';
    (uploadPortfolioImageToStorage as jest.Mock).mockRejectedValue({ response: { status: 403, data: xml } });

    const text = await failedRowText();

    expect(text).toBe('failed | portfolio.photoUploadFailed');
    expect(text).not.toContain('AccessDenied');
  });

  it('stránka s chybou namiesto JSON sa neukáže: ide záložný text', async () => {
    (uploadPortfolioImageComplete as jest.Mock).mockRejectedValue({
      response: { status: 502, data: '<html><body>Bad Gateway</body></html>' },
    });

    const text = await failedRowText();

    expect(text).toBe('failed | portfolio.photoUploadFailed');
    expect(text).not.toContain('Bad Gateway');
  });

  it('chyba bez odpovede servera ukáže záložný text', async () => {
    (uploadPortfolioImageToStorage as jest.Mock).mockRejectedValue(new Error('Network Error'));

    expect(await failedRowText()).toBe('failed | portfolio.photoUploadFailed');
  });

  it('odpoveď s poľom chyby v JSON ukáže prvú chybu ako doteraz', async () => {
    (uploadPortfolioImageInit as jest.Mock).mockRejectedValue(serverChyba({ filename: ['Neplatný názov.'] }));

    expect(await failedRowText()).toBe('failed | Neplatný názov.');
  });
});
