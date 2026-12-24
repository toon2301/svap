/** Prihlasovací formulár po odhlásení, o ktorom server ešte nevie (nález 466): najprv ho dokončí, potom prihlási. */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';

import { api } from '@/lib/api';
import { PENDING_LOGOUT_KEY, readPendingLogout } from '@/lib/pendingLogout';
import { sendLogoutRequest } from '@/lib/logoutRequest';
import { useAuth } from '@/contexts/AuthContext';

import LoginForm from '../LoginForm';

jest.mock('next/navigation', () => ({ useRouter: jest.fn() }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/utils/csrf', () => ({ fetchCsrfToken: jest.fn(), hasCsrfToken: jest.fn(() => true) }));
jest.mock('@/lib/logoutRequest', () => ({ sendLogoutRequest: jest.fn() }));
jest.mock('@/lib/api', () => ({
  api: { post: jest.fn(), defaults: { baseURL: '' } },
  endpoints: { auth: { login: '/auth/login/' } },
}));

const post = jest.mocked(api.post);
const send = jest.mocked(sendLogoutRequest);

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  window.localStorage.setItem(PENDING_LOGOUT_KEY, JSON.stringify({ userId: 7, endpoint: null, at: Date.now() }));
  jest.mocked(useRouter).mockReturnValue({ push: jest.fn() } as never);
  jest.mocked(useAuth).mockReturnValue({ refreshUser: jest.fn().mockResolvedValue(undefined) } as never);
  post.mockResolvedValue({ status: 200, data: {} } as never);
});

describe('LoginForm po nedokončenom odhlásení', () => {
  it('pred prihlásením skúsi odhlásenie dokončiť a po úspechu záznam zahodí', async () => {
    send.mockResolvedValue('failed');
    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@example.test' } });
    fireEvent.change(screen.getByLabelText('Heslo'), { target: { value: 'Heslo12345!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prihlásiť sa' }));

    await waitFor(() => expect(readPendingLogout()).toBeNull());
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ userId: 7 }));
    expect(send.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
  });
});
