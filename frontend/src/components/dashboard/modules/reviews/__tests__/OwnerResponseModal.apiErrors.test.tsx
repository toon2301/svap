import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import en from '../../../../../../messages/en.json';
import sk from '../../../../../../messages/sk.json';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';

const mockApiPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { post: (...args: unknown[]) => mockApiPost(...args) },
  endpoints: { reviews: { respond: (id: number) => `reviews/${id}/respond` } },
}));

/** Zástupný `t` číta slovenský katalóg (rozhranie v slovenčine); preklad chýb servera rieši `setApiErrorTranslator`. */
jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({
    locale: 'sk',
    searchCountry: 'SK',
    t: (key: string, fallback?: string) => {
      const value = key
        .split('.')
        .reduce<unknown>(
          (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
          sk,
        );
      return typeof value === 'string' ? value : (fallback ?? key);
    },
  }),
}));

import { OwnerResponseModal } from '../OwnerResponseModal';

/**
 * Okno odpovede vlastníka na recenziu (nález 390): pri odmietnutí servera ukazovalo technickú hlášku knižnice
 * („Request failed with status code 403“) namiesto textu chyby. Teraz ukáže text zo servera, v jazyku rozhrania
 * podľa kódu (`review_reply_*` z nálezu 385).
 */
/** Chyba knižnice axios je `Error` s odpoveďou servera; práve preto ukazovalo okno jej technickú hlášku. */
const axiosChyba = (status: number, data: unknown) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    name: 'AxiosError',
    response: { status, data },
  });

function renderModal() {
  return render(
    <OwnerResponseModal
      open
      onClose={jest.fn()}
      reviewId={9}
      mode="edit"
      ownerResponse=""
      ownerRespondedAt={null}
      onSave={jest.fn()}
    />,
  );
}

async function napisAUloz() {
  fireEvent.change(screen.getByPlaceholderText(sk.reviews.ownerResponsePlaceholder), { target: { value: 'Ďakujem za recenziu' } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: sk.common.save }));
  });
}

describe('OwnerResponseModal: chyba servera pri uložení (nález 390)', () => {
  beforeEach(() => {
    mockApiPost.mockReset();
  });

  afterEach(() => {
    setApiErrorTranslator(null);
  });

  it('odmietnutie servera (403) ukáže text zo servera, nie technickú hlášku knižnice', async () => {
    mockApiPost.mockRejectedValue(
      axiosChyba(403, { error: 'Nemáš oprávnenie odpovedať na túto recenziu.', error_code: 'review_reply_forbidden' }),
    );
    renderModal();

    await napisAUloz();

    expect(screen.getByText('Nemáš oprávnenie odpovedať na túto recenziu.')).toBeInTheDocument();
    expect(screen.queryByText(/Request failed/)).not.toBeInTheDocument();
  });

  it('v anglickom rozhraní ukáže preklad podľa kódu chyby', async () => {
    setApiErrorTranslator((kod) => (en.apiErrors as Record<string, string>)[kod]);
    mockApiPost.mockRejectedValue(
      axiosChyba(400, { error: 'Odpoveď môže mať maximálne 700 znakov.', error_code: 'review_reply_too_long' }),
    );
    renderModal();

    await napisAUloz();

    expect(screen.getByText(en.apiErrors.review_reply_too_long)).toBeInTheDocument();
    expect(screen.queryByText('Odpoveď môže mať maximálne 700 znakov.')).not.toBeInTheDocument();
  });

  it('výpadok siete bez odpovede servera ukáže hlášku rozhrania, nie anglické „Network Error“', async () => {
    mockApiPost.mockRejectedValue(Object.assign(new Error('Network Error'), { isAxiosError: true, name: 'AxiosError' }));
    renderModal();

    await napisAUloz();

    expect(screen.getByText('Chyba pri ukladaní.')).toBeInTheDocument();
    expect(screen.queryByText('Network Error')).not.toBeInTheDocument();
  });

  it('prázdna odpoveď sa zachytí pred odoslaním, server sa nevolá', async () => {
    renderModal();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: sk.common.save }));
    });

    expect(mockApiPost).not.toHaveBeenCalled();
  });
});
