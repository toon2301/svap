import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { translatePortfolioApiError } from './portfolioApiErrors';

/**
 * Chyby nahrávania fotiek portfólia nesú nový kód `error_code` (nález 385, 3. oblasť): text sa ukáže v jazyku rozhrania
 * z `apiErrors.<kód>`, pri texte s číslom s hodnotami z `error_params`. Staršie `code` (položka alebo fotka nenájdená,
 * limit fotiek) sa prekladá ako doteraz.
 */

const PREKLADY: Record<string, string> = {
  image_too_large: 'The image is too large. The maximum size is {max_mb} MB.',
  image_invalid_type: 'Invalid file type.',
  image_moderation_rejected: 'Photo was not accepted due to inappropriate content.',
  upload_not_found: 'The upload was not found.',
  image_decode_failed: 'The image could not be processed. Please try a different format.',
};

const PORTFOLIO_PREKLADY: Record<string, string> = {
  'portfolio.maxPhotosLimit': 'You can add at most 8 photos',
  'portfolio.itemNotFound': 'Portfolio item not found.',
};

/** Rovnaké správanie ako `LanguageContext`: chýbajúci preklad vráti kľúč. */
const t = (kluc: string, zaloha?: string) => PORTFOLIO_PREKLADY[kluc] ?? zaloha ?? kluc;

const chyba = (data: unknown) => ({ response: { status: 400, data } });

describe('translatePortfolioApiError podľa `error_code`', () => {
  beforeEach(() => setApiErrorTranslator((kod) => PREKLADY[kod]));
  afterEach(() => setApiErrorTranslator(null));

  it('ukáže preklad podľa `error_code`', () => {
    expect(
      translatePortfolioApiError(t, chyba({ error: 'Neplatný typ súboru.', error_code: 'image_invalid_type' }), 'zaloha'),
    ).toBe('Invalid file type.');
  });

  it('dosadí najväčšiu veľkosť z `error_params`', () => {
    expect(
      translatePortfolioApiError(
        t,
        chyba({
          error: 'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
          error_code: 'image_too_large',
          error_params: { max_mb: 5 },
        }),
        'zaloha',
      ),
    ).toBe('The image is too large. The maximum size is 5 MB.');
  });

  it('odmietnutie moderáciou s oboma kódmi ukáže preklad podľa `error_code`', () => {
    expect(
      translatePortfolioApiError(
        t,
        chyba({
          error: 'Fotka nebola prijatá kvôli nevhodnému obsahu.',
          error_code: 'image_moderation_rejected',
          code: 'image_moderation_rejected',
        }),
        'zaloha',
      ),
    ).toBe('Photo was not accepted due to inappropriate content.');
  });

  it('nečitateľná fotka ukáže vlastný preklad, nie preklad nevhodného obsahu', () => {
    expect(
      translatePortfolioApiError(
        t,
        chyba({
          error: 'Obrázok sa nepodarilo spracovať. Skúste iný formát.',
          error_code: 'image_decode_failed',
          code: 'image_decode_failed',
        }),
        'zaloha',
      ),
    ).toBe('The image could not be processed. Please try a different format.');
  });

  it('preklad s chýbajúcou hodnotou parametra sa nepoužije a ostane text zo servera', () => {
    expect(
      translatePortfolioApiError(
        t,
        chyba({ error: 'Obrázok je príliš veľký.', error_code: 'image_too_large' }),
        'zaloha',
      ),
    ).toBe('Obrázok je príliš veľký.');
  });

  it('kód bez prekladu v katalógu ukáže text zo servera', () => {
    expect(translatePortfolioApiError(t, chyba({ error: 'Text servera', error_code: 'neznamy_kod' }), 'zaloha')).toBe(
      'Text servera',
    );
  });

  it('bez prekladača (slovenčina) ukáže text zo servera', () => {
    setApiErrorTranslator(null);
    expect(
      translatePortfolioApiError(t, chyba({ error: 'Neplatný typ súboru.', error_code: 'image_invalid_type' }), 'zaloha'),
    ).toBe('Neplatný typ súboru.');
  });

  it('odpoveď bez `error_code` ukáže text zo servera ako doteraz', () => {
    expect(translatePortfolioApiError(t, chyba({ error: 'Text servera' }), 'zaloha')).toBe('Text servera');
  });

  it('kód bez textu `error` sa nepreloží: ide záložný text', () => {
    expect(translatePortfolioApiError(t, chyba({ error_code: 'image_invalid_type' }), 'zaloha')).toBe('zaloha');
  });

  it('prázdny text `error` s kódom sa nepreloží: ide záložný text', () => {
    expect(
      translatePortfolioApiError(t, chyba({ error: '   ', error_code: 'image_invalid_type' }), 'zaloha'),
    ).toBe('zaloha');
  });

  it('staršie `code` portfólia má prednosť pred `error_code`, keď sú v odpovedi obe', () => {
    expect(
      translatePortfolioApiError(
        t,
        chyba({
          error: 'Maximalny pocet fotiek portfolia je 8.',
          code: 'portfolio_images_limit_reached',
          error_code: 'image_invalid_type',
        }),
        'zaloha',
      ),
    ).toBe('You can add at most 8 photos');
  });

  it('staršie `code` portfólia má prednosť a prekladá sa ako doteraz', () => {
    expect(
      translatePortfolioApiError(
        t,
        chyba({ error: 'Maximalny pocet fotiek portfolia je 8.', code: 'portfolio_images_limit_reached' }),
        'zaloha',
      ),
    ).toBe('You can add at most 8 photos');
    expect(
      translatePortfolioApiError(
        t,
        chyba({ error: 'Polozka portfolia nebola najdena', code: 'portfolio_item_not_found' }),
        'zaloha',
      ),
    ).toBe('Portfolio item not found.');
  });

  it.each([
    ['chyba bez odpovede servera', new Error('Network Error')],
    ['telo odpovede je text', { response: { data: '<Error><Code>AccessDenied</Code></Error>' } }],
    ['telo odpovede je null', { response: { data: null } }],
  ])('záložný text pri: %s', (_nazov, error) => {
    expect(translatePortfolioApiError(t, error, 'zaloha')).toBe('zaloha');
  });
});
