/**
 * Toasty pri zlyhanom zmazaní fotky a karty ponuky ukážu text zo servera v jazyku rozhrania podľa kódu chyby
 * (nález 385, 3. oblasť). Bez prekladača (slovenčina) a bez kódu ostáva text zo servera ako doteraz.
 */

import { act, renderHook } from '@testing-library/react';
import toast from 'react-hot-toast';
import { api } from '../../../lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { useSkillsModals } from './useSkillsModals';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn() },
}));

jest.mock('../../../lib/api', () => ({
  api: { delete: jest.fn(), get: jest.fn() },
  endpoints: {
    skills: {
      list: '/auth/skills/',
      detail: (id: number) => `/auth/skills/${id}/`,
      imageDetail: (skillId: number, imageId: number) => `/auth/skills/${skillId}/images/${imageId}/`,
    },
  },
}));

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (_key: string, fallback: string) => fallback, country: 'SK' }),
}));

const PREKLADY: Record<string, string> = {
  skill_not_found: 'Skill not found',
  skill_image_not_found: 'Image not found',
};

const mockedDelete = api.delete as jest.Mock;
const mockedToastError = toast.error as jest.Mock;

const chyba404 = (error: string, error_code?: string) => ({ response: { status: 404, data: { error, error_code } } });

beforeEach(() => {
  jest.clearAllMocks();
  setApiErrorTranslator((kod) => PREKLADY[kod]);
});

afterEach(() => setApiErrorTranslator(null));

describe('useSkillsModals: chyby zmazania podľa kódu', () => {
  it('zmazanie fotky ukáže preklad `skill_image_not_found`', async () => {
    mockedDelete.mockRejectedValue(chyba404('Obrázok nebol nájdený', 'skill_image_not_found'));
    const { result } = renderHook(() => useSkillsModals());

    await act(async () => {
      await expect(result.current.handleRemoveSkillImage(7, 3)).rejects.toBeDefined();
    });

    expect(mockedToastError).toHaveBeenCalledWith('Image not found');
  });

  it.each([
    ['štandardnej', 'setStandardCategories', 'removeStandardCategory'],
    ['vlastnej', 'setCustomCategories', 'removeCustomCategory'],
  ] as const)('zmazanie %s karty ukáže preklad `skill_not_found`', async (_nazov, setList, remove) => {
    mockedDelete.mockRejectedValue(chyba404('Zručnosť nebola nájdená', 'skill_not_found'));
    const { result } = renderHook(() => useSkillsModals());
    act(() => {
      result.current[setList]([{ id: 5, category: 'IT', subcategory: 'Web' }]);
    });

    await act(async () => {
      await result.current[remove](0);
    });

    expect(mockedToastError).toHaveBeenCalledTimes(1);
    expect(mockedToastError).toHaveBeenCalledWith('Skill not found');
  });

  it('bez prekladača (slovenčina) ukáže text zo servera', async () => {
    setApiErrorTranslator(null);
    mockedDelete.mockRejectedValue(chyba404('Obrázok nebol nájdený', 'skill_image_not_found'));
    const { result } = renderHook(() => useSkillsModals());

    await act(async () => {
      await expect(result.current.handleRemoveSkillImage(7, 3)).rejects.toBeDefined();
    });

    expect(mockedToastError).toHaveBeenCalledWith('Obrázok nebol nájdený');
  });

  it('odpoveď bez kódu ukáže text zo servera aj pri aktívnom prekladači', async () => {
    mockedDelete.mockRejectedValue(chyba404('Text servera'));
    const { result } = renderHook(() => useSkillsModals());

    await act(async () => {
      await expect(result.current.handleRemoveSkillImage(7, 3)).rejects.toBeDefined();
    });

    expect(mockedToastError).toHaveBeenCalledWith('Text servera');
  });
});
