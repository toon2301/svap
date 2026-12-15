/** Oneskorené stránky nesmú meniť iný zdroj ani nové otvorenie toho istého zoznamu. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FeedLikersDialog from '../FeedLikersDialog';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');
const mockGet = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: { feed: {
    postLikers: (id: number) => `/auth/feed/posts/${id}/likes/`,
    postCommentLikers: (id: number, comment: number) => `/auth/feed/posts/${id}/comments/${comment}/likes/`,
  } },
}));
jest.mock('@/lib/apiUrl', () => ({ getConfiguredApiUrl: () => '/api' }));

type Zdroj =
  | { source: { kind: 'offer' | 'portfolio' | 'profile'; id: number } }
  | { postId: number; commentId?: number };

function stranka(id: number, next: string | null = null) {
  return { data: { results: [{ id, display_name: `Osoba ${id}`, slug: `u${id}`, avatar_url: null }], next } };
}

function odlozenaStranka() {
  let resolve!: (page: ReturnType<typeof stranka>) => void;
  const promise = new Promise<ReturnType<typeof stranka>>((done) => { resolve = done; });
  return { promise, resolve };
}

function vykresli(zdroj: Zdroj) {
  const obsah = (novy: Zdroj, open = true) => (
    <LanguageProvider><FeedLikersDialog open={open} onClose={jest.fn()} {...novy} /></LanguageProvider>
  );
  const view = render(obsah(zdroj));
  return { prekresli: (novy: Zdroj, open = true) => view.rerender(obsah(novy, open)) };
}

beforeEach(() => {
  mockGet.mockReset();
  localStorage.clear();
  localStorage.setItem('appLocale', 'sk');
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
});

const PRVY: Zdroj = { source: { kind: 'offer', id: 5 } };
const KURZOR = '/auth/skills/5/likes/?cursor=prvy';

describe('Zoznam lajkujúcich: oneskorené dočítavanie', () => {
  it.each<[string, Zdroj, Zdroj]>([
    ['druh zdroja', PRVY, { source: { kind: 'portfolio', id: 7 } }],
    ['ID ponuky', PRVY, { source: { kind: 'offer', id: 6 } }],
    ['príspevok', { postId: 5 }, { postId: 6 }],
    ['komentár', { postId: 5, commentId: 1 }, { postId: 5, commentId: 2 }],
  ])('zmena cez %s zahodí starých ľudí aj starý kurzor', async (_nazov, prvy, druhy) => {
    const stara = odlozenaStranka();
    mockGet.mockResolvedValueOnce(stranka(1, KURZOR)).mockReturnValueOnce(stara.promise).mockResolvedValueOnce(stranka(2));
    const view = vykresli(prvy);
    await screen.findByRole('button', { name: 'Osoba 1' });
    await userEvent.click(screen.getByRole('button', { name: 'Zobraziť ďalšie' }));
    view.prekresli(druhy);
    await screen.findByRole('button', { name: 'Osoba 2' });
    await act(async () => { stara.resolve(stranka(3, '/auth/skills/5/likes/?cursor=stary')); });
    expect(screen.queryByRole('button', { name: 'Osoba 3' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Zobraziť ďalšie' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Osoba 2' })).toBeInTheDocument();
  });

  it('stará odpoveď neuvoľní tlačidlo, kým sa dočítava nový zdroj', async () => {
    const stara = odlozenaStranka();
    const nova = odlozenaStranka();
    mockGet.mockResolvedValueOnce(stranka(1, KURZOR)).mockReturnValueOnce(stara.promise)
      .mockResolvedValueOnce(stranka(2, '/auth/skills/6/likes/?cursor=druhy')).mockReturnValueOnce(nova.promise);
    const view = vykresli(PRVY);
    await screen.findByRole('button', { name: 'Osoba 1' });
    await userEvent.click(screen.getByRole('button', { name: 'Zobraziť ďalšie' }));
    view.prekresli({ source: { kind: 'offer', id: 6 } });
    await screen.findByRole('button', { name: 'Osoba 2' });
    await userEvent.click(screen.getByRole('button', { name: 'Zobraziť ďalšie' }));
    const tlacidlo = screen.getByTestId('feed-likers-load-more');
    expect(tlacidlo).toBeDisabled();
    await act(async () => { stara.resolve(stranka(3)); });
    expect(tlacidlo).toBeDisabled();
    await act(async () => { nova.resolve(stranka(4)); });
    expect(await screen.findByRole('button', { name: 'Osoba 4' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Osoba 3' })).not.toBeInTheDocument();
  });

  it('zatvorenie a nové otvorenie rovnakého zdroja zneplatní pôvodné dočítavanie', async () => {
    const stara = odlozenaStranka();
    mockGet.mockResolvedValueOnce(stranka(1, KURZOR)).mockReturnValueOnce(stara.promise).mockResolvedValueOnce(stranka(2));
    const view = vykresli(PRVY);
    await screen.findByRole('button', { name: 'Osoba 1' });
    await userEvent.click(screen.getByRole('button', { name: 'Zobraziť ďalšie' }));
    view.prekresli(PRVY, false);
    view.prekresli(PRVY);
    await screen.findByRole('button', { name: 'Osoba 2' });
    await act(async () => { stara.resolve(stranka(3)); });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Osoba 3' })).not.toBeInTheDocument());
  });
});
