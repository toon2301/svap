import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import { api } from '@/lib/api';
import { reloadPage } from '@/lib/reloadPage';

import ConfirmDeletionPage from './page';

jest.mock('@/lib/api', () => ({
  api: { post: jest.fn() },
  endpoints: { auth: { confirmAccountDeletion: '/auth/account/confirm-deletion/' } },
}));

jest.mock('@/lib/reloadPage', () => ({ reloadPage: jest.fn() }));

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;
const mockReload = reloadPage as jest.MockedFunction<typeof reloadPage>;

const TOKEN = '33333333-3333-3333-3333-333333333333';

/** Nastaví adresu stránky bez toho, aby sa spustila udalosť `hashchange`. */
const otvor = (adresa: string) => window.history.replaceState(null, '', adresa);

/** Potvrdenie zmazania účtu číta token z fragmentu aj zo staršieho parametra (nález 508). */
describe('ConfirmDeletionPage: token z odkazu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApiPost.mockResolvedValue({ data: {} } as never);
  });

  afterEach(() => otvor('/'));

  it.each([
    ['z fragmentu', `/delete-account/confirm#token=${TOKEN}`],
    ['zo staršieho tvaru s parametrom', `/delete-account/confirm?token=${TOKEN}`],
  ])('po kliknutí pošle token %s v tele', async (_popis, adresa) => {
    otvor(adresa);
    render(<ConfirmDeletionPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Áno, natrvalo zmazať účet' }));

    await waitFor(() =>
      expect(mockApiPost).toHaveBeenCalledWith('/auth/account/confirm-deletion/', { token: TOKEN }),
    );
    await waitFor(() => expect(screen.getByText('Účet bol zmazaný')).toBeInTheDocument());
  });

  it('bez tokenu nič neposiela', async () => {
    otvor('/delete-account/confirm');
    render(<ConfirmDeletionPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Áno, natrvalo zmazať účet' }));

    await waitFor(() => expect(screen.getByText('Odkaz je neplatný – chýba token.')).toBeInTheDocument());
    expect(mockApiPost).not.toHaveBeenCalled();
  });

  it('po zmene fragmentu v tej istej karte stránku načíta znova', () => {
    otvor(`/delete-account/confirm#token=${TOKEN}`);
    render(<ConfirmDeletionPage />);

    act(() => {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(mockReload).toHaveBeenCalledTimes(1);
  });
});
