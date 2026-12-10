/**
 * Zmena a odstránenie avatara: chyby servera sa ukážu v jazyku rozhrania (nález 385, časť 5L, rozhodnutie R114).
 *
 * Server posiela pri zlom súbore kód fotky (`image_invalid_content`, `image_type_not_allowed`, `image_too_large`) popri
 * slovenskej vete; modul ju ukáže preloženú podľa kódu z katalógu `apiErrors`. Slovenčina ostáva pri texte zo servera
 * a výpadok siete ukáže záložný text akcie z katalógu `profile` skúšaného jazyka. Skúška prebieha so skutočnými
 * katalógmi: `apiErrors` číta prekladač chýb a `profile` funkcia `t` (rovnako ako v `LanguageProvider`), takže záložný
 * text v angličtine je anglická veta z katalógu, nie slovenský text zadaný pri volaní `t`.
 */

import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import cs from '../../../../../messages/cs.json';
import en from '../../../../../messages/en.json';
import sk from '../../../../../messages/sk.json';
import type { User } from '@/types';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import ProfileModule from '../ProfileModule';
import { resetProfileActionLock } from '../profile/useProfileActionLock';

type Katalog = { apiErrors: Record<string, string>; profile: Record<string, string> };
const EN = en as unknown as Katalog;
const CS = cs as unknown as Katalog;
const SK = sk as unknown as Katalog;

const POVOLENE_PRIPONY = '.jpg, .jpeg, .png, .gif, .webp, .heic, .heif';

const patchMock = jest.fn();
let uploadPhoto: ((file: File) => void) | undefined;
let removeAvatar: (() => void) | undefined;

/** Katalóg a jazyk, v ktorom skúška práve beží: `useLanguage` (nižšie) z nich skladá `t` a `locale` ako `LanguageProvider`. */
let skusanyKatalog: unknown = SK;
let skusanyJazyk = 'sk';

/** Hodnota podľa bodkovej cesty v katalógu, rovnako ako `getByPath` v `LanguageContext.tsx`. */
function hodnotaPodlaKluca(katalog: unknown, kluc: string): unknown {
  let aktualny: unknown = katalog;
  for (const cast of kluc.split('.')) {
    if (!aktualny || typeof aktualny !== 'object') return undefined;
    aktualny = (aktualny as Record<string, unknown>)[cast];
  }
  return aktualny;
}

/** Prepne skúšaný jazyk: texty `t` aj `locale` podľa katalógu a prekladač chýb servera (`sk` je bez prekladača). */
function pouziJazyk(jazyk: 'sk' | 'cs' | 'en'): void {
  const katalog = { sk: SK, cs: CS, en: EN }[jazyk];
  skusanyKatalog = katalog;
  skusanyJazyk = jazyk;
  setApiErrorTranslator(jazyk === 'sk' ? null : (kod) => katalog.apiErrors[kod]);
}

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/lib/api', () => ({
  api: { patch: (...args: unknown[]) => patchMock(...args) },
}));

jest.mock('@/hooks', () => ({
  ...jest.requireActual('@/hooks'),
  useIsMobile: () => false,
}));

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (kluc: string, zaloha?: string) => {
      const hodnota = hodnotaPodlaKluca(skusanyKatalog, kluc);
      return typeof hodnota === 'string' ? hodnota : (zaloha ?? kluc);
    },
    locale: skusanyJazyk,
  }),
}));

interface MockViewProps {
  onPhotoUpload: (file: File) => void;
}

jest.mock('../profile/ProfileDesktopView', () => ({
  __esModule: true,
  default: (props: MockViewProps) => {
    uploadPhoto = props.onPhotoUpload;
    return <div>Profile</div>;
  },
}));

jest.mock('../profile/ProfileMobileView', () => ({
  __esModule: true,
  default: (props: MockViewProps) => {
    uploadPhoto = props.onPhotoUpload;
    return <div>Profile</div>;
  },
}));

jest.mock('../profile/ProfileAvatarActionsModal', () => ({
  __esModule: true,
  default: (props: { onRemoveAvatar: () => void }) => {
    removeAvatar = props.onRemoveAvatar;
    return null;
  },
}));
jest.mock('../profile/ProfileWebsitesModal', () => ({ __esModule: true, default: () => null }));

const user: User = {
  id: 4,
  username: 'tester',
  email: 'tester@example.com',
  first_name: 'Test',
  last_name: 'User',
  slug: 'test-user',
  bio: '',
  location: 'Bratislava',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 50,
};

/** Odpoveď 400 servera pri uložení profilu s chybou fotky: obálka `validation_envelope_response` v skutočnom tvare. */
function chybaFotky(kod: string, text: string, parametre?: unknown) {
  const data: Record<string, unknown> = {
    error: 'Neplatné údaje',
    error_code: 'invalid_data',
    details: { avatar: [text] },
    validation_errors: { avatar: [text] },
    error_codes: { avatar: [kod] },
  };
  if (parametre !== undefined) data.error_field_params = { avatar: [parametre] };
  return { isAxiosError: true, response: { status: 400, data } };
}

/** Odpoveď 429 servera: celková chyba s kódom, bez chyby poľa. */
const obmedzenie = {
  isAxiosError: true,
  response: { status: 429, data: { error: SK.apiErrors.rate_limited, error_code: 'rate_limited' } },
};

async function uploadAndWait(): Promise<void> {
  render(<ProfileModule user={user} onUserUpdate={jest.fn()} />);
  await act(async () => {
    uploadPhoto?.(new File([new Uint8Array([1, 2, 3])], 'image.jpg', { type: 'image/jpeg' }));
  });
}

async function removeAndWait(): Promise<void> {
  render(<ProfileModule user={user} onUserUpdate={jest.fn()} />);
  await act(async () => {
    removeAvatar?.();
  });
}

describe('ProfileModule: chyby avatara podľa kódu', () => {
  beforeAll(() => {
    // jsdom nemá `URL.createObjectURL` (modul ním robí okamžitý náhľad avatara).
    Object.defineProperty(URL, 'createObjectURL', { value: jest.fn(() => 'blob:preview'), configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: jest.fn(), configurable: true });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    patchMock.mockReset();
    resetProfileActionLock();
    uploadPhoto = undefined;
    removeAvatar = undefined;
    pouziJazyk('sk');
  });

  afterEach(() => {
    setApiErrorTranslator(null);
  });

  describe('nahratie fotky v angličtine', () => {
    beforeEach(() => {
      pouziJazyk('en');
    });

    it('súbor, ktorý nie je obrázok, ukáže anglickú vetu a nie slovenskú zo servera', async () => {
      patchMock.mockRejectedValue(chybaFotky('image_invalid_content', SK.apiErrors.image_invalid_content));

      await uploadAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.apiErrors.image_invalid_content));
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    it('neznáma prípona ukáže anglickú vetu so zoznamom povolených prípon zo servera', async () => {
      patchMock.mockRejectedValue(
        chybaFotky(
          'image_type_not_allowed',
          SK.apiErrors.image_type_not_allowed.replace('{allowed}', POVOLENE_PRIPONY),
          { allowed: POVOLENE_PRIPONY },
        ),
      );

      await uploadAndWait();

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          EN.apiErrors.image_type_not_allowed.replace('{allowed}', POVOLENE_PRIPONY),
        ),
      );
    });

    it('príliš veľká fotka ukáže anglickú vetu s najväčšou veľkosťou zo servera', async () => {
      patchMock.mockRejectedValue(
        chybaFotky('image_too_large', SK.apiErrors.image_too_large.replace('{max_mb}', '5'), { max_mb: 5 }),
      );

      await uploadAndWait();

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(EN.apiErrors.image_too_large.replace('{max_mb}', '5')),
      );
    });

    it('obmedzenie počtu požiadaviek ukáže preloženú celkovú chybu', async () => {
      patchMock.mockRejectedValue(obmedzenie);

      await uploadAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.apiErrors.rate_limited));
    });

    it('výpadok siete ukáže záložný text akcie z anglického katalógu a nie anglickú vetu knižnice', async () => {
      patchMock.mockRejectedValue({ isAxiosError: true, code: 'ERR_NETWORK', message: 'Network Error' });

      await uploadAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.profile.photoUploadError));
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(EN.profile.photoUploadError).not.toBe(SK.profile.photoUploadError);
    });

    it('prázdne telo požiadavky (chyba iOS/WebKit) ukáže vlastný anglický text nahratia a nie záložný', async () => {
      patchMock.mockRejectedValue({ isAxiosError: true, response: { status: 400, data: { code: 'empty_avatar_upload' } } });

      await uploadAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.profile.photoUploadEmpty));
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(EN.profile.photoUploadEmpty).not.toBe(SK.profile.photoUploadEmpty);
    });
  });

  describe('nahratie fotky v češtine', () => {
    it('súbor, ktorý nie je obrázok, ukáže českú vetu z katalógu', async () => {
      pouziJazyk('cs');
      patchMock.mockRejectedValue(chybaFotky('image_invalid_content', SK.apiErrors.image_invalid_content));

      await uploadAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(CS.apiErrors.image_invalid_content));
      expect(CS.apiErrors.image_invalid_content).not.toBe(SK.apiErrors.image_invalid_content);
    });
  });

  describe('nahratie fotky v slovenčine (bez prekladača)', () => {
    it('veta zo servera sa ukáže bez zmeny', async () => {
      patchMock.mockRejectedValue(chybaFotky('image_invalid_content', SK.apiErrors.image_invalid_content));

      await uploadAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(SK.apiErrors.image_invalid_content));
    });
  });

  describe('odstránenie fotky v angličtine', () => {
    beforeEach(() => {
      pouziJazyk('en');
    });

    it('obmedzenie počtu požiadaviek ukáže preloženú celkovú chybu', async () => {
      patchMock.mockRejectedValue(obmedzenie);

      await removeAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.apiErrors.rate_limited));
    });

    it('chyba poľa `avatar` ukáže preloženú vetu', async () => {
      patchMock.mockRejectedValue(chybaFotky('image_invalid_content', SK.apiErrors.image_invalid_content));

      await removeAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.apiErrors.image_invalid_content));
    });

    it('výpadok siete ukáže záložný text odstránenia fotky z anglického katalógu', async () => {
      patchMock.mockRejectedValue(new Error('Network Error'));

      await removeAndWait();

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(EN.profile.photoRemovedError));
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(EN.profile.photoRemovedError).not.toBe(SK.profile.photoRemovedError);
    });
  });
});
