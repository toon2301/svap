/**
 * Nahrávanie fotky ponuky cez úložisko (nález 385, 3. oblasť a nález 397): vývojová záloha cez multipart sa pozná
 * podľa kódu `storage_not_configured`, nie len podľa slovenskej vety, a chyby mimo servera nenesú text pre používateľa.
 * Každý test načíta modul odznova, lebo si pamätá, že sa vývojová záloha už použila.
 */

import { isOfferImageTransportError } from './offerImageUploadError';

const INIT = { url: 'https://upload.example', fields: { key: 'hodnota' }, key: 'uploads/offers/7/foto.jpg', expires_in: 120 };
const SUBOR = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });

type ApiMock = { post: jest.Mock };

function nacitaj() {
  let uploadOfferImage!: (skillId: number, file: File) => Promise<unknown>;
  let api!: ApiMock;
  jest.isolateModules(() => {
    jest.doMock('./api', () => ({
      __esModule: true,
      default: { post: jest.fn() },
      endpoints: {
        skills: {
          imageUploadInit: (id: number) => `/skills/${id}/images/upload-init/`,
          imageUploadComplete: (id: number) => `/skills/${id}/images/upload-complete/`,
          images: (id: number) => `/skills/${id}/images/`,
        },
      },
    }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    uploadOfferImage = require('./offerImageUpload').uploadOfferImage;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    api = require('./api').default;
  });
  return { uploadOfferImage, api };
}

const serverChyba = (status: number, data: unknown) => ({ response: { status, data } });

describe('uploadOfferImage: vývojová záloha pri nenastavenom úložisku', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('pozná nenastavené úložisko podľa kódu `storage_not_configured` a nahrá fotku cez multipart', async () => {
    const { uploadOfferImage, api } = nacitaj();
    api.post
      .mockRejectedValueOnce(serverChyba(500, { error: 'Iný text', error_code: 'storage_not_configured' }))
      .mockResolvedValueOnce({ data: { id: 5 } });

    await expect(uploadOfferImage(7, SUBOR)).resolves.toEqual({ id: 5 });

    expect(api.post).toHaveBeenCalledTimes(2);
    expect(api.post.mock.calls[1][0]).toBe('/skills/7/images/');
  });

  it('pozná nenastavené úložisko aj podľa slovenskej vety, keď odpoveď kód nemá', async () => {
    const { uploadOfferImage, api } = nacitaj();
    api.post
      .mockRejectedValueOnce(serverChyba(500, { error: 'Storage nie je nakonfigurované.' }))
      .mockResolvedValueOnce({ data: { id: 6 } });

    await expect(uploadOfferImage(7, SUBOR)).resolves.toEqual({ id: 6 });
    expect(api.post.mock.calls[1][0]).toBe('/skills/7/images/');
  });

  it.each([
    ['iný kód chyby servera', serverChyba(500, { error: 'Nepodarilo sa pripraviť upload.', error_code: 'upload_prepare_failed' })],
    ['kód nenastaveného úložiska so stavom 400', serverChyba(400, { error: 'x', error_code: 'storage_not_configured' })],
    ['chyba bez odpovede servera', new Error('Network Error')],
  ])('%s multipart nespustí a pôvodnú chybu hodí ďalej', async (_nazov, chyba) => {
    const { uploadOfferImage, api } = nacitaj();
    api.post.mockRejectedValueOnce(chyba);

    await expect(uploadOfferImage(7, SUBOR)).rejects.toBe(chyba);
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});

describe('uploadOfferImage: chyby mimo servera', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('neplatná odpoveď prípravy nahrávania je chyba mimo servera', async () => {
    const { uploadOfferImage, api } = nacitaj();
    api.post.mockResolvedValueOnce({ data: { url: '', fields: null, key: '' } });

    const chyba = await uploadOfferImage(7, SUBOR).catch((e: unknown) => e);

    expect(isOfferImageTransportError(chyba)).toBe(true);
  });

  it('výpadok siete pri nahrávaní do úložiska je chyba mimo servera', async () => {
    const { uploadOfferImage, api } = nacitaj();
    api.post.mockResolvedValueOnce({ data: INIT });
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;

    const chyba = await uploadOfferImage(7, SUBOR).catch((e: unknown) => e);

    expect(isOfferImageTransportError(chyba)).toBe(true);
    expect((chyba as Error).message).not.toContain('Failed to fetch');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('odmietnutie úložiskom je chyba mimo servera a dokončenie sa nevolá', async () => {
    const { uploadOfferImage, api } = nacitaj();
    api.post.mockResolvedValueOnce({ data: INIT });
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 403 }) as unknown as typeof fetch;

    const chyba = await uploadOfferImage(7, SUBOR).catch((e: unknown) => e);

    expect(isOfferImageTransportError(chyba)).toBe(true);
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('chyba dokončenia zo servera ostáva chybou servera, nie chybou mimo servera', async () => {
    const { uploadOfferImage, api } = nacitaj();
    const chybaServera = serverChyba(400, { error: 'Upload nebol nájdený.', error_code: 'upload_not_found' });
    api.post.mockResolvedValueOnce({ data: INIT }).mockRejectedValueOnce(chybaServera);
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204 }) as unknown as typeof fetch;

    const chyba = await uploadOfferImage(7, SUBOR).catch((e: unknown) => e);

    expect(chyba).toBe(chybaServera);
    expect(isOfferImageTransportError(chyba)).toBe(false);
  });

  it('úspešné nahranie vráti odpoveď dokončenia', async () => {
    const { uploadOfferImage, api } = nacitaj();
    api.post.mockResolvedValueOnce({ data: INIT }).mockResolvedValueOnce({ data: { id: 9, status: 'pending' } });
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204 }) as unknown as typeof fetch;

    await expect(uploadOfferImage(7, SUBOR)).resolves.toEqual({ id: 9, status: 'pending' });
    expect(api.post.mock.calls[1][0]).toBe('/skills/7/images/upload-complete/');
    expect(api.post.mock.calls[1][1]).toEqual({ key: INIT.key, filename: 'foto.jpg' });
  });
});

describe('isOfferImageTransportError', () => {
  it.each([
    ['obyčajná chyba', new Error('x')],
    ['chyba servera', { response: { status: 500, data: {} } }],
    ['null', null],
    ['text', 'S3 upload failed'],
    ['označenie s inou hodnotou', Object.assign(new Error('x'), { offerImageTransportError: 'áno' })],
  ])('nepovažuje za chybu mimo servera: %s', (_nazov, chyba) => {
    expect(isOfferImageTransportError(chyba)).toBe(false);
  });
});
