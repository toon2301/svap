import React, { useCallback, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useMobileOnboardingReconcile } from '../useMobileOnboardingReconcile';
import type { MobileOnboardingState } from '../mobileOnboardingStorage';

type Persist = (next: MobileOnboardingState) => Promise<MobileOnboardingState>;

const DOMOV: MobileOnboardingState = { version: 1, status: 'in_progress', step: 'home' };

/**
 * Strop počtu pokusov v simulácii: bez ochrany by sa zlyhávajúce uloženie opakovalo bez konca a test by
 * nikdy neskončil. Nad strop uloženie už nikdy neskončí, takže slučka sa zastaví a test ju vyhodnotí počtom.
 */
const STROP_POKUSOV = 25;

function zlyhavajuceUlozenie() {
  const persist = jest.fn<ReturnType<Persist>, Parameters<Persist>>(() =>
    persist.mock.calls.length > STROP_POKUSOV
      ? new Promise<MobileOnboardingState>(() => {})
      : Promise.reject(new Error('Sieť nie je dostupná')),
  );
  return persist;
}

function uspesneUlozenie() {
  return jest.fn<ReturnType<Persist>, Parameters<Persist>>((next) => Promise.resolve({ ...next }));
}

/** Prvé uloženie zlyhá (výpadok), každé ďalšie uspeje (sieť sa vrátila). */
function ulozenieSoZotavenim() {
  return jest.fn<ReturnType<Persist>, Parameters<Persist>>((next) =>
    Promise.resolve({ ...next }),
  ).mockImplementationOnce(() => Promise.reject(new Error('Sieť nie je dostupná')));
}

/**
 * Prvé uloženie ostane čakať, kým ho test nezamietne (zlyhá až po navigácii používateľa); každé ďalšie
 * uloženie uspeje (`dalsieZlyha: false`) alebo zlyhá hneď (`dalsieZlyha: true`).
 */
function odlozeneZlyhanie(dalsieZlyha = false) {
  let zamietni: (chyba: Error) => void = () => {};
  const persist = jest
    .fn<ReturnType<Persist>, Parameters<Persist>>((next) =>
      dalsieZlyha ? Promise.reject(new Error('Sieť nie je dostupná')) : Promise.resolve({ ...next }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<MobileOnboardingState>((_, reject) => {
          zamietni = reject;
        }),
    );
  return { persist, zamietniPrve: () => zamietni(new Error('Sieť nie je dostupná')) };
}

/**
 * Kopíruje, ako `MobileOnboardingContext` ukladá zosúladený stav: stav sa zmení hneď, po zlyhaní sa vráti
 * pôvodný objekt a po úspechu ho nahradí odpoveď servera. Tlačidlo nahradí stav novým objektom s rovnakým
 * krokom (ako odpoveď servera).
 */
function Harness({
  persist,
  activeModule,
  isProfileEditMode = false,
  isEnabled = true,
}: {
  persist: Persist;
  activeModule: string;
  isProfileEditMode?: boolean;
  isEnabled?: boolean;
}) {
  const [stored, setStored] = useState<MobileOnboardingState>(DOMOV);
  const setState = useCallback(
    (next: MobileOnboardingState) => {
      const previous = stored;
      setStored(next);
      void persist(next).then(
        (serverNext) => setStored((current) => (current.step === next.step ? serverNext : current)),
        () => setStored((current) => (current.step === next.step ? previous : current)),
      );
    },
    [persist, stored],
  );

  useMobileOnboardingReconcile({
    isEnabled,
    stored,
    activeModule,
    isProfileEditMode,
    onReconcile: setState,
  });

  return (
    <div>
      <span data-testid="krok">{stored.step}</span>
      <button type="button" onClick={() => setStored({ ...stored })}>
        nahradiť stav
      </button>
    </div>
  );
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

describe('useMobileOnboardingReconcile (nález 252)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('po zlyhanom uložení ten istý pokus nezopakuje a krok ostane pôvodný', async () => {
    const persist = zlyhavajuceUlozenie();
    render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ step: 'profile_edit' }));
    expect(krok()).toBe('home');
  });

  it('po úspešnom uložení pošle jednu požiadavku a ostane na zosúladenom kroku', async () => {
    const persist = uspesneUlozenie();
    const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    for (let i = 0; i < 5; i += 1) {
      rerender(<Harness persist={persist} activeModule="profile" />);
    }
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('profile_edit');
  });

  it('mimo profilu nič neukladá', async () => {
    const persist = uspesneUlozenie();
    render(<Harness persist={persist} activeModule="home" />);
    await dobehni();

    expect(persist).not.toHaveBeenCalled();
    expect(krok()).toBe('home');
  });

  it('keď je zosúladenie vypnuté, nič neukladá; po zapnutí uloží raz', async () => {
    const persist = uspesneUlozenie();
    const { rerender } = render(<Harness persist={persist} activeModule="profile" isEnabled={false} />);
    await dobehni();
    expect(persist).not.toHaveBeenCalled();

    rerender(<Harness persist={persist} activeModule="profile" isEnabled />);
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('profile_edit');
  });

  it('po návrate siete (udalosť online) zlyhaný pokus skúsi znova a krok sa zosúladí', async () => {
    const persist = ulozenieSoZotavenim();
    render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('home');

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(2);
    expect(krok()).toBe('profile_edit');
  });

  it('udalosť online po opätovnom zlyhaní spustí práve jeden ďalší pokus, nie slučku', async () => {
    const persist = zlyhavajuceUlozenie();
    render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(2);
    expect(krok()).toBe('home');
  });

  it('udalosť online bez zlyhaného pokusu nič nové neuloží', async () => {
    const persist = uspesneUlozenie();
    render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(krok()).toBe('profile_edit');
  });

  it('po zmene režimu úprav skúsi uloženie znova (nové vstupy)', async () => {
    const persist = zlyhavajuceUlozenie();
    const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    rerender(<Harness persist={persist} activeModule="profile" isProfileEditMode />);
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(2);
    expect(persist).toHaveBeenLastCalledWith(expect.objectContaining({ step: 'edit_form' }));
  });

  it('po odchode z profilu a návrate skúsi uloženie znova', async () => {
    const persist = zlyhavajuceUlozenie();
    const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    rerender(<Harness persist={persist} activeModule="home" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    rerender(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(2);
  });

  it('po pozastavení a opätovnom zapnutí zlyhaný pokus skúsi znova', async () => {
    const persist = zlyhavajuceUlozenie();
    const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    rerender(<Harness persist={persist} activeModule="profile" isEnabled={false} />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    rerender(<Harness persist={persist} activeModule="profile" isEnabled />);
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(2);
  });

  it('po zlyhaní a nahradení stavu novým objektom (napríklad odpoveď servera) skúsi uloženie znova', async () => {
    const persist = zlyhavajuceUlozenie();
    render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();
    expect(persist).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'nahradiť stav' }));
    await dobehni();

    expect(persist).toHaveBeenCalledTimes(2);
  });

  it('po odpojení hooku odpojí aj poslucháča udalosti online', async () => {
    const pridaj = jest.spyOn(window, 'addEventListener');
    const odober = jest.spyOn(window, 'removeEventListener');
    const persist = zlyhavajuceUlozenie();
    const { unmount } = render(<Harness persist={persist} activeModule="profile" />);
    await dobehni();

    const pridany = pridaj.mock.calls.find(([typ]) => typ === 'online');
    expect(pridany).toBeDefined();

    unmount();

    expect(odober).toHaveBeenCalledWith('online', pridany?.[1]);
  });

  describe('odchod z profilu počas prebiehajúceho uloženia (kontrola PR 377)', () => {
    it('po návrate na profil a zlyhaní pôvodného uloženia sa krok zosúladí znova', async () => {
      const { persist, zamietniPrve } = odlozeneZlyhanie();
      const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
      await dobehni();
      expect(persist).toHaveBeenCalledTimes(1);
      expect(krok()).toBe('profile_edit');

      rerender(<Harness persist={persist} activeModule="home" />);
      await dobehni();
      rerender(<Harness persist={persist} activeModule="profile" />);
      await dobehni();
      expect(persist).toHaveBeenCalledTimes(1);

      await act(async () => {
        zamietniPrve();
      });
      await dobehni();

      expect(persist).toHaveBeenCalledTimes(2);
      expect(persist).toHaveBeenLastCalledWith(expect.objectContaining({ step: 'profile_edit' }));
      expect(krok()).toBe('profile_edit');
    });

    it('ak zlyhá aj nový pokus, ďalší sa nespustí (jeden dodatočný pokus, nie slučka)', async () => {
      const { persist, zamietniPrve } = odlozeneZlyhanie(true);
      const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
      await dobehni();

      rerender(<Harness persist={persist} activeModule="home" />);
      await dobehni();
      rerender(<Harness persist={persist} activeModule="profile" />);
      await dobehni();

      await act(async () => {
        zamietniPrve();
      });
      await dobehni();
      for (let i = 0; i < 5; i += 1) {
        rerender(<Harness persist={persist} activeModule="profile" />);
      }
      await dobehni();

      expect(persist).toHaveBeenCalledTimes(2);
      expect(krok()).toBe('home');
    });

    it('ak sa používateľ na profil nevráti, po zlyhaní uloženia sa nič nové neukladá', async () => {
      const { persist, zamietniPrve } = odlozeneZlyhanie();
      const { rerender } = render(<Harness persist={persist} activeModule="profile" />);
      await dobehni();

      rerender(<Harness persist={persist} activeModule="home" />);
      await dobehni();
      await act(async () => {
        zamietniPrve();
      });
      await dobehni();

      expect(persist).toHaveBeenCalledTimes(1);
      expect(krok()).toBe('home');
    });
  });
});
