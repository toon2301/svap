import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { createOfferImageTransportError } from '@/lib/offerImageUploadError';
import { getOfferImageUploadErrorMessage, isImageModerationRejection } from './offerSaveErrors';

/**
 * Chyby nahrávania fotky ponuky (nález 385, 3. oblasť a nález 397): dôvod zo servera sa ukáže v jazyku rozhrania podľa
 * kódu, moderáciu pozná okno aj podľa nového `error_code` a chyba mimo servera nikdy neukáže anglickú technickú hlášku.
 */

const PREKLADY: Record<string, string> = {
  image_too_large: 'The image is too large. The maximum size is {max_mb} MB.',
  image_invalid_type: 'Invalid file type.',
  image_decode_failed: 'The image could not be processed. Please try a different format.',
  skill_images_limit_reached: 'The maximum number of images is 6',
};

const preklad = (_kluc: string, zaloha: string) => zaloha;
const serverChyba = (data: unknown) => ({ response: { status: 400, data } });

describe('isImageModerationRejection s novým kódom', () => {
  it('pozná odmietnutie moderáciou aj podľa `error_code`', () => {
    expect(isImageModerationRejection(serverChyba({ error_code: 'image_moderation_rejected' }))).toBe(true);
  });

  it('pozná odmietnutie moderáciou, keď server pošle staršie `code` aj nový `error_code`', () => {
    expect(
      isImageModerationRejection(
        serverChyba({ code: 'image_moderation_rejected', error_code: 'image_moderation_rejected' }),
      ),
    ).toBe(true);
  });

  it('nečitateľná fotka (`image_decode_failed`) nie je moderácia ani podľa staršieho `code`', () => {
    expect(
      isImageModerationRejection(serverChyba({ code: 'image_decode_failed', error_code: 'image_decode_failed' })),
    ).toBe(false);
  });

  it('iný `error_code` nie je moderácia', () => {
    expect(isImageModerationRejection(serverChyba({ error_code: 'image_too_large' }))).toBe(false);
  });

  it('`error_code` len na samotnej chybe (nie v odpovedi servera) nie je moderácia', () => {
    expect(isImageModerationRejection({ error_code: 'image_moderation_rejected' })).toBe(false);
  });
});

describe('getOfferImageUploadErrorMessage s kódom chyby', () => {
  afterEach(() => setApiErrorTranslator(null));

  it('dôvod zo servera ukáže v jazyku rozhrania podľa kódu', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    const chyba = serverChyba({ error: 'Neplatný typ súboru.', error_code: 'image_invalid_type' });

    expect(getOfferImageUploadErrorMessage(chyba, 2, preklad)).toBe(
      'Chyba pri nahrávaní obrázka 2: Invalid file type.',
    );
  });

  it('do dôvodu dosadí najväčšiu veľkosť z parametrov', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    const chyba = serverChyba({
      error: 'Obrázok je príliš veľký. Maximálna veľkosť je 5MB.',
      error_code: 'image_too_large',
      error_params: { max_mb: 5 },
    });

    expect(getOfferImageUploadErrorMessage(chyba, 1, preklad)).toBe(
      'Chyba pri nahrávaní obrázka 1: The image is too large. The maximum size is 5 MB.',
    );
  });

  it('bez prekladača (slovenčina) ukáže text zo servera', () => {
    const chyba = serverChyba({ error: 'Neplatný typ súboru.', error_code: 'image_invalid_type' });

    expect(getOfferImageUploadErrorMessage(chyba, 1, preklad)).toBe(
      'Chyba pri nahrávaní obrázka 1: Neplatný typ súboru.',
    );
  });

  it('nečitateľná fotka ukáže vlastný dôvod, nie hlášku o nevhodnom obsahu', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    const chyba = serverChyba({
      error: 'Obrázok sa nepodarilo spracovať. Skúste iný formát.',
      error_code: 'image_decode_failed',
      code: 'image_decode_failed',
    });

    expect(getOfferImageUploadErrorMessage(chyba, 1, preklad)).toBe(
      'Chyba pri nahrávaní obrázka 1: The image could not be processed. Please try a different format.',
    );
  });

  it('moderácia s novým kódom ukáže vlastnú hlášku bez čísla fotky', () => {
    const chyba = serverChyba({ error: 'Fotka nebola prijatá kvôli nevhodnému obsahu.', error_code: 'image_moderation_rejected' });

    expect(getOfferImageUploadErrorMessage(chyba, 3, preklad)).toBe('Fotka nebola prijatá kvôli nevhodnému obsahu.');
  });
});

describe('getOfferImageUploadErrorMessage pri chybe mimo servera (nález 397)', () => {
  it.each([
    ['neplatná odpoveď prípravy nahrávania', 'Upload init failed: invalid response'],
    ['zlyhanie nahrania do úložiska', 'S3 upload failed (403)'],
    ['výpadok siete pri nahrávaní do úložiska', 'S3 upload failed (network)'],
  ])('%s ukáže záložný text, nie anglickú hlášku', (_nazov, hlaska) => {
    const text = getOfferImageUploadErrorMessage(createOfferImageTransportError(hlaska), 2, preklad);

    expect(text).toBe('Chyba pri nahrávaní obrázka 2: Nahrávanie obrázka zlyhalo');
    expect(text).not.toContain(hlaska);
  });

  it('obyčajná chyba s vlastným textom ostáva ako doteraz', () => {
    expect(getOfferImageUploadErrorMessage(new Error('Vlastný text'), 1, preklad)).toBe(
      'Chyba pri nahrávaní obrázka 1: Vlastný text',
    );
  });

  it('záložný text berie z prekladu rozhrania', () => {
    const preklady: Record<string, string> = {
      'skills.imageUploadError': 'Error uploading image',
      'skills.imageUploadFailed': 'Image upload failed',
    };
    const t = (kluc: string, zaloha: string) => preklady[kluc] ?? zaloha;

    expect(getOfferImageUploadErrorMessage(createOfferImageTransportError('S3 upload failed (500)'), 4, t)).toBe(
      'Error uploading image 4: Image upload failed',
    );
  });
});
