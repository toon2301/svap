/**
 * Chyba pri načítaní zoznamu ponúk v mobilnej sekcii (nález 385, 3. oblasť): text zo servera sa ukáže v jazyku
 * rozhrania podľa kódu chyby a technická anglická hláška knižnice (`Network Error`) sa nikdy neukáže, vtedy ide
 * preklad `profile.offersLoadError`.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProfileOffersMobileSection from '../ProfileOffersMobileSection';
import { invalidateOffersCache } from '../profileOffersCache';
import { api } from '../../../../../lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
const mockAuth = { user: null, updateUser: jest.fn() };
const mockT = (key: string, fallback?: string) => fallback ?? key;

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => new URLSearchParams(''),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: mockT }),
}));

jest.mock('../../../../../lib/api', () => ({
  api: { get: jest.fn() },
  endpoints: {
    skills: { list: '/auth/skills/' },
    dashboard: { userSkills: (id: number) => `/dashboard/users/${id}/skills/` },
  },
}));

const mockedGet = api.get as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  invalidateOffersCache(undefined);
});

afterEach(() => {
  setApiErrorTranslator(null);
  invalidateOffersCache(undefined);
});

const NACITANIE_ZLYHALO = 'Nepodarilo sa načítať ponuky. Skús to znova.';

describe('ProfileOffersMobileSection: chyba pri načítaní ponúk', () => {
  it('text zo servera ukáže v jazyku rozhrania podľa kódu chyby', async () => {
    setApiErrorTranslator((kod) => (kod === 'skill_not_found' ? 'Skill not found' : undefined));
    mockedGet.mockRejectedValue({
      response: { status: 404, data: { error: 'Zručnosť nebola nájdená', error_code: 'skill_not_found' } },
    });

    render(<ProfileOffersMobileSection />);

    expect(await screen.findByText('Skill not found')).toBeInTheDocument();
    expect(screen.queryByText('Zručnosť nebola nájdená')).not.toBeInTheDocument();
  });

  it('bez prekladača (slovenčina) ukáže text zo servera', async () => {
    mockedGet.mockRejectedValue({
      response: { status: 404, data: { error: 'Zručnosť nebola nájdená', error_code: 'skill_not_found' } },
    });

    render(<ProfileOffersMobileSection />);

    expect(await screen.findByText('Zručnosť nebola nájdená')).toBeInTheDocument();
  });

  it('chyba bez odpovede servera (výpadok siete) ukáže preklad, nie anglické „Network Error“', async () => {
    mockedGet.mockRejectedValue(Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' }));

    render(<ProfileOffersMobileSection />);

    expect(await screen.findByText(NACITANIE_ZLYHALO)).toBeInTheDocument();
    expect(screen.queryByText('Network Error')).not.toBeInTheDocument();
  });

  it('text `detail` zo servera sa ukáže ako doteraz', async () => {
    mockedGet.mockRejectedValue({ response: { status: 403, data: { detail: 'Prístup zamietnutý.' } } });

    render(<ProfileOffersMobileSection />);

    expect(await screen.findByText('Prístup zamietnutý.')).toBeInTheDocument();
  });

  it('po zlyhaní sa chyba ukáže len raz a bez ponúk', async () => {
    mockedGet.mockRejectedValue({ response: { status: 500, data: { error: 'Chyba servera' } } });

    render(<ProfileOffersMobileSection />);

    await waitFor(() => expect(screen.getAllByText('Chyba servera')).toHaveLength(1));
  });
});
