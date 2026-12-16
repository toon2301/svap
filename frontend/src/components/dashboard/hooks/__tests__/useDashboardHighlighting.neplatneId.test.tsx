/**
 * ID zvýraznenia v adrese (`?highlight=` a `?offer=`) je celé číslo od 1 (nález 22).
 *
 * Hook číta parameter rovnako ako oznámenia a profil (`parseDashboardHighlightId`). Čokoľvek
 * iné – `0`, záporné číslo, desatinné číslo, nekonečno, medzera, text – sa ignoruje: nič sa
 * nezvýrazní a do `sessionStorage` sa nič nezapíše. Ignoruje sa rovnako ako `abc` pred opravou,
 * takže už zvýraznená karta ostáva zvýraznená.
 */

import { renderHook } from '@testing-library/react';
import '@testing-library/jest-dom';

const replaceMock = jest.fn();
let searchParams = new URLSearchParams();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => searchParams,
}));

import {
  __resetHighlightDocumentEntryForTests,
  useDashboardHighlighting,
} from '../useDashboardHighlighting';

/** Nastaví adresu cudzieho profilu s daným dotazom (skutočná adresa je pre hook autoritatívna). */
function nastavAdresu(dotaz: string) {
  window.history.replaceState(null, '', `/dashboard/users/peter${dotaz}`);
  searchParams = new URLSearchParams(dotaz);
}

function otvorProfilS(dotaz: string) {
  nastavAdresu(dotaz);
  return renderHook(() => useDashboardHighlighting({ activeModule: 'user-profile' }));
}

beforeEach(() => {
  // Každý test je nový dokument – obnova zo sessionStorage patrí len prvej aktivácii.
  __resetHighlightDocumentEntryForTests();
  replaceMock.mockClear();
  sessionStorage.clear();
});

describe('platné ID v adrese', () => {
  it.each(['highlight', 'offer'])('parameter ?%s=7 zvýrazní kartu a uloží zálohu', (nazov) => {
    const { result } = otvorProfilS(`?${nazov}=7`);

    expect(result.current.highlightedSkillId).toBe(7);
    expect(sessionStorage.getItem('highlightedSkillId')).toBe('7');
    expect(sessionStorage.getItem('highlightedSkillTime')).not.toBeNull();
  });
});

describe('neplatné ID v adrese', () => {
  it.each(['0', '-3', '1.5', '%20', 'Infinity', '1e400', 'abc'])(
    'parameter ?highlight=%s nezvýrazní nič a nič nezapíše',
    (hodnota) => {
      const { result } = otvorProfilS(`?highlight=${hodnota}`);

      expect(result.current.highlightedSkillId).toBeNull();
      expect(sessionStorage.getItem('highlightedSkillId')).toBeNull();
      expect(sessionStorage.getItem('highlightedSkillTime')).toBeNull();
      expect(replaceMock).not.toHaveBeenCalled();
    },
  );

  it('neplatné `offer` nepustí `highlight`: rozhoduje prvý prítomný parameter', () => {
    const { result } = otvorProfilS('?offer=0&highlight=7');

    expect(result.current.highlightedSkillId).toBeNull();
    expect(sessionStorage.getItem('highlightedSkillId')).toBeNull();
  });

  it('už zvýraznená karta ostane zvýraznená, keď sa adresa zmení na neplatné ID', () => {
    const { result, rerender } = otvorProfilS('?highlight=7');
    expect(result.current.highlightedSkillId).toBe(7);

    nastavAdresu('?highlight=0');
    rerender();

    expect(result.current.highlightedSkillId).toBe(7);
    expect(sessionStorage.getItem('highlightedSkillId')).toBe('7');
  });
});
