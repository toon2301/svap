/** `Providers` zobrazuje hlášku o odhlásení, ktoré sa dokončí neskôr (nález 466). */

import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { AxiosAdapter } from 'axios';
import toast from 'react-hot-toast';

import sk from '../../../messages/sk.json';
import { Providers } from '@/components/providers';
import { api } from '@/lib/api';
import { announceDeferredLogout } from '@/lib/pendingLogout';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/',
}));

beforeAll(() => {
  const adapter: AxiosAdapter = async (config) => ({ data: {}, status: 200, statusText: '', headers: {}, config });
  api.defaults.adapter = adapter;
});

afterEach(() => act(() => toast.remove()));

it('po udalosti o odloženom odhlásení ukáže hlášku', async () => {
  render(
    <Providers>
      <p>Obsah</p>
    </Providers>,
  );
  await screen.findByText('Obsah');

  act(() => announceDeferredLogout());

  expect(await screen.findByText(sk.auth.logoutDeferred)).toBeInTheDocument();
});
