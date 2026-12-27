/** Hláška o odhlásení, ktoré sa dokončí po obnovení pripojenia (nález 466, R156 A), so skutočným jazykom. */

import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast, { Toaster } from 'react-hot-toast';

import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { announceDeferredLogout } from '@/lib/pendingLogout';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import { PendingLogoutNotice } from '../PendingLogoutNotice';

jest.unmock('@/contexts/LanguageContext');

const TEXTY = {
  sk: sk.auth.logoutDeferred,
  cs: cs.auth.logoutDeferred,
  en: en.auth.logoutDeferred,
  de: de.auth.logoutDeferred,
  hu: hu.auth.logoutDeferred,
  pl: pl.auth.logoutDeferred,
};

beforeEach(() => {
  localStorage.clear();
  // Čerstvý výsledok zisťovania krajiny v úložisku (bez volania `ipapi.co`).
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }));
});

afterEach(() => act(() => toast.remove()));

describe('hláška o odhlásení, ktoré sa dokončí neskôr', () => {
  it.each(Object.entries(TEXTY))('v jazyku %s ukáže preklad z katalógu', async (jazyk, text) => {
    localStorage.setItem('appLocale', jazyk);
    render(
      <LanguageProvider>
        <PendingLogoutNotice />
        <Toaster />
      </LanguageProvider>,
    );

    act(() => announceDeferredLogout());

    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('každý jazyk má vlastný text', () => {
    expect(new Set(Object.values(TEXTY)).size).toBe(6);
  });
});
