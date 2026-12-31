/**
 * Prázdny stav ponúk v profile neblikne (nález 283).
 *
 * Prvý obraz (pred načítaním) sa zisťuje serverovým vykreslením, ktoré efekty nespúšťa: rovnaký stav vidí
 * prehliadač do prvého efektu. Kým sa nevie, či ponuky sú, ukazuje sa kostra.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { renderToString } from 'react-dom/server';

import ProfileOffersMobileSection from '../ProfileOffersMobileSection';
import ProfileOffersSection from '../ProfileOffersSection';
import { invalidateOffersCache } from '../profileOffersCache';
import { api } from '../../../../../lib/api';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
const mockAuth = { user: null, updateUser: jest.fn() };
const mockT = (key: string, fallback?: string) => fallback ?? key;

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => new URLSearchParams(''),
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ t: mockT }) }));
jest.mock('../../../../../lib/api', () => ({
  api: { get: jest.fn() },
  endpoints: {
    skills: { list: '/auth/skills/' },
    dashboard: { userSkills: (id: number) => `/dashboard/users/${id}/skills/` },
  },
}));
jest.mock('../ProfileOfferCardSkeleton', () => ({
  ProfileOfferCardSkeleton: () => <div data-testid="kostra-ponuky" />,
}));
jest.mock('../ProfileOffersEmptyState', () => ({
  ProfileOffersEmptyState: () => <div data-testid="prazdny-stav" />,
}));

const mockedGet = api.get as jest.Mock;

const SEKCIE: [string, () => React.ReactElement][] = [
  ['mobilná', () => <ProfileOffersMobileSection />],
  ['desktopová', () => <ProfileOffersSection activeTab="offers" />],
];

beforeEach(() => {
  jest.clearAllMocks();
  invalidateOffersCache(undefined);
});

afterEach(() => invalidateOffersCache(undefined));

describe.each(SEKCIE)('%s sekcia ponúk', (_nazov, sekcia) => {
  it('pri prvom vykreslení ukazuje kostru, nie prázdny stav', () => {
    const html = renderToString(sekcia());

    expect(html).toContain('kostra-ponuky');
    expect(html).not.toContain('prazdny-stav');
  });

  it('keď server nevráti žiadnu ponuku, po načítaní ukáže prázdny stav', async () => {
    mockedGet.mockResolvedValue({ data: [] });

    render(sekcia());

    expect(await screen.findByTestId('prazdny-stav')).toBeInTheDocument();
    expect(screen.queryByTestId('kostra-ponuky')).not.toBeInTheDocument();
  });
});
