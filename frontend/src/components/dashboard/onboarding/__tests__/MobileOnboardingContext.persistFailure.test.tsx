import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { MobileOnboardingProvider, useMobileOnboarding } from '../MobileOnboardingContext';
import { updateMobileOnboardingState } from '../mobileOnboardingApi';
import { logClientError } from '@/utils/clientLogging';
import type { MobileOnboardingState } from '../mobileOnboardingStorage';

const mockUpdateUser = jest.fn();

jest.mock('@/hooks/useIsMobile', () => ({
  useIsMobileState: () => ({ isMobile: true, isResolved: true }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ updateUser: mockUpdateUser }),
}));

jest.mock('../mobileOnboardingApi', () => ({
  updateMobileOnboardingState: jest.fn(),
}));

jest.mock('@/utils/clientLogging', () => ({
  logClientError: jest.fn(),
}));

const mockUpdateState = jest.mocked(updateMobileOnboardingState);
const mockLogError = jest.mocked(logClientError);

const DOMOV: MobileOnboardingState = { version: 1, status: 'in_progress', step: 'home' };

/**
 * Strop počtu požiadaviek v simulácii: bez ochrany by sa zlyhávajúce uloženie opakovalo bez konca a test by
 * nikdy neskončil. Nad strop požiadavka nikdy neskončí, takže sa slučka zastaví a test ju vyhodnotí počtom.
 */
const STROP_POKUSOV = 25;

function Sonda() {
  const { step } = useMobileOnboarding();
  return <span data-testid="krok">{step}</span>;
}

function renderProvider(activeModule: string, isProfileEditMode = false) {
  const element = (module: string, editMode: boolean) => (
    <MobileOnboardingProvider
      activeModule={module}
      isProfileEditMode={editMode}
      onOpenHome={jest.fn()}
      onOpenProfile={jest.fn()}
      onOpenEditProfile={jest.fn()}
      onOpenSearch={jest.fn()}
      onOpenRequests={jest.fn()}
      onOpenMessages={jest.fn()}
      serverState={DOMOV}
      userId={7}
    >
      <Sonda />
    </MobileOnboardingProvider>
  );
  const view = render(element(activeModule, isProfileEditMode));
  return { ...view, prekresli: (module: string, editMode = false) => view.rerender(element(module, editMode)) };
}

/** Nechá dobehnúť všetky sľuby aj nasledujúce prekreslenia (jeden macrotask vyprázdni mikroúlohy). */
async function dobehni(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function krok(): string {
  return screen.getByTestId('krok').textContent ?? '';
}

function zlyhavajuceUkladanie() {
  mockUpdateState.mockImplementation(() =>
    mockUpdateState.mock.calls.length > STROP_POKUSOV
      ? new Promise<MobileOnboardingState>(() => {})
      : Promise.reject(new Error('Sieť nie je dostupná')),
  );
}

describe('MobileOnboardingProvider: zlyhanie uloženia zosúladeného kroku (nález 252)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    mockUpdateState.mockReset();
    mockLogError.mockClear();
    mockUpdateUser.mockClear();
  });

  it('pri trvalo zlyhávajúcom uložení pošle jednu požiadavku a jednu chybu do protokolu, nie slučku', async () => {
    zlyhavajuceUkladanie();
    renderProvider('profile');
    await dobehni();

    expect(mockUpdateState).toHaveBeenCalledTimes(1);
    expect(mockUpdateState).toHaveBeenCalledWith(expect.objectContaining({ step: 'profile_edit' }));
    expect(mockLogError).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('home');
  });

  it('pri funkčnom uložení pošle presne jednu požiadavku a krok sa zosúladí', async () => {
    mockUpdateState.mockImplementation((next) => Promise.resolve({ ...next }));
    const { prekresli } = renderProvider('profile');
    await dobehni();
    prekresli('profile');
    prekresli('profile');
    await dobehni();

    expect(mockUpdateState).toHaveBeenCalledTimes(1);
    expect(mockLogError).not.toHaveBeenCalled();
    expect(krok()).toBe('profile_edit');
    expect(mockUpdateUser).toHaveBeenCalledWith({
      mobile_onboarding: expect.objectContaining({ step: 'profile_edit' }),
    });
  });

  it('po výpadku a návrate siete sa krok zosúladí bez obnovenia stránky', async () => {
    mockUpdateState
      .mockImplementationOnce(() => Promise.reject(new Error('Sieť nie je dostupná')))
      .mockImplementation((next) => Promise.resolve({ ...next }));
    renderProvider('profile');
    await dobehni();
    expect(mockUpdateState).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('home');

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await dobehni();

    expect(mockUpdateState).toHaveBeenCalledTimes(2);
    expect(krok()).toBe('profile_edit');
    expect(mockLogError).toHaveBeenCalledTimes(1);
  });

  it('po zlyhaní a opätovnom vstupe na profil skúsi uloženie znova (nie je zaseknutý)', async () => {
    mockUpdateState
      .mockImplementationOnce(() => Promise.reject(new Error('Sieť nie je dostupná')))
      .mockImplementation((next) => Promise.resolve({ ...next }));
    const { prekresli } = renderProvider('profile');
    await dobehni();
    expect(mockUpdateState).toHaveBeenCalledTimes(1);

    prekresli('home');
    await dobehni();
    expect(mockUpdateState).toHaveBeenCalledTimes(1);

    prekresli('profile');
    await dobehni();

    expect(mockUpdateState).toHaveBeenCalledTimes(2);
    expect(krok()).toBe('profile_edit');
  });

  it('po odchode z profilu a návrate počas prebiehajúceho uloženia sa po jeho zlyhaní krok zosúladí znova', async () => {
    let zamietni: (chyba: Error) => void = () => {};
    mockUpdateState
      .mockImplementationOnce(
        () =>
          new Promise<MobileOnboardingState>((_, reject) => {
            zamietni = reject;
          }),
      )
      .mockImplementation((next) => Promise.resolve({ ...next }));
    const { prekresli } = renderProvider('profile');
    await dobehni();
    expect(mockUpdateState).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('profile_edit');

    prekresli('home');
    await dobehni();
    prekresli('profile');
    await dobehni();
    expect(mockUpdateState).toHaveBeenCalledTimes(1);

    await act(async () => {
      zamietni(new Error('Sieť nie je dostupná'));
    });
    await dobehni();

    expect(mockUpdateState).toHaveBeenCalledTimes(2);
    expect(krok()).toBe('profile_edit');
    expect(mockLogError).toHaveBeenCalledTimes(1);
  });

  it('mimo profilu nič neukladá', async () => {
    mockUpdateState.mockImplementation((next) => Promise.resolve({ ...next }));
    renderProvider('home');
    await dobehni();

    expect(mockUpdateState).not.toHaveBeenCalled();
    expect(krok()).toBe('home');
  });
});
