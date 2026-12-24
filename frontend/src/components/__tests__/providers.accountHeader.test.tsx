/** `Providers` zapája hlavičku s účtom karty do spoločného klienta API (nález 480). */

import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import '@/components/providers';
import { trackShownAccount } from '@/lib/accountSwitch';
import { ACCOUNT_HEADER } from '@/lib/accountHeader';
import { api } from '@/lib/api';

it('po načítaní providerov nesú zápisy účet karty', async () => {
  const sent: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    sent.push(config);
    return { data: {}, status: 200, statusText: '', headers: {}, config };
  };
  api.defaults.adapter = adapter;
  trackShownAccount(7);

  await api.post('/auth/contact/', {});

  expect(sent[0]?.headers.get(ACCOUNT_HEADER)).toBe('7');
});
