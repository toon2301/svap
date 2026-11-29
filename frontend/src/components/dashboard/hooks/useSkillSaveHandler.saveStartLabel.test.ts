/**
 * Popis ukladania ponuky v šiestich jazykoch (nález 176): udalosť `offer-save-start`, ktorú obrazovka Spolupráce a ponúk ukáže ako
 * stav „Ukladám ponuku...“, niesla pevný slovenský popis. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */

import { act, renderHook } from '@testing-library/react';
import { api } from '@/lib/api';
import cs from '../../../../messages/cs.json';
import de from '../../../../messages/de.json';
import en from '../../../../messages/en.json';
import hu from '../../../../messages/hu.json';
import pl from '../../../../messages/pl.json';
import sk from '../../../../messages/sk.json';
import { useSkillSaveHandler } from './useSkillSaveHandler';
import type { DashboardSkill } from './useSkillsModals';

jest.mock('@/lib/api', () => ({
  api: { post: jest.fn(), patch: jest.fn(), get: jest.fn() },
  endpoints: {
    skills: { list: '/skills/', detail: (id: number) => `/skills/${id}/` },
  },
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

jest.mock('@/lib/offerImageUpload', () => ({ uploadOfferImage: jest.fn() }));

jest.mock('../modules/profile/profileOffersCache', () => ({
  invalidateOffersCache: jest.fn(),
}));

jest.mock('../modules/profile/profileOfferEvents', () => ({
  dispatchProfileOffersRefresh: jest.fn(),
}));

type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const CATALOGS: Record<Locale, unknown> = { sk, cs, pl, en, de, hu };

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

const SAVING_LABEL: Record<Locale, string> = {
  sk: 'Ukladám ponuku...',
  cs: 'Ukládám nabídku...',
  pl: 'Zapisywanie oferty...',
  en: 'Saving offer...',
  de: 'Angebot wird gespeichert...',
  hu: 'Ajánlat mentése...',
};

/** Zástupný `t` čítajúci skutočný jazykový súbor vybraného jazyka. */
function translator(locale: Locale) {
  return (key: string, fallback: string): string => {
    const value = key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
        CATALOGS[locale],
      );
    return typeof value === 'string' ? value : fallback;
  };
}

const draft = {
  category: 'IT',
  subcategory: 'Web',
  description: 'Popis',
  country_code: 'SK',
  district_code: 'nitra',
  district: 'Nitra',
  location: 'Nitra',
  is_seeking: false,
} as unknown as DashboardSkill;

const mockedPost = api.post as jest.Mock;

/** Spustí uloženie ponuky a vráti popisy z udalostí `offer-save-start`. */
async function saveAndCollectLabels(t: (key: string, fallback: string) => string): Promise<unknown[]> {
  const labels: unknown[] = [];
  const listener = (event: Event) => labels.push((event as CustomEvent).detail?.label);
  window.addEventListener('offer-save-start', listener);
  try {
    const { result } = renderHook(() =>
      useSkillSaveHandler({
        selectedSkillsCategory: draft,
        activeModule: 'skills-offer',
        setActiveModule: jest.fn(),
        toLocalSkill: (apiSkill: unknown) => apiSkill as DashboardSkill,
        applySkillUpdate: jest.fn(),
        loadSkills: jest.fn(),
        fetchSkillDetail: jest.fn(),
        t,
        setSelectedSkillsCategory: jest.fn(),
      }),
    );
    await act(async () => {
      await result.current();
    });
  } finally {
    window.removeEventListener('offer-save-start', listener);
  }
  return labels;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedPost.mockResolvedValue({ data: { id: 77, category: 'IT' } });
});

describe('popis ukladania ponuky v udalosti offer-save-start (nález 176)', () => {
  it.each(LOCALES)('jazyk %s: udalosť začiatku ukladania nesie popis v jazyku rozhrania', async (locale) => {
    const labels = await saveAndCollectLabels(translator(locale));

    expect(labels).toEqual([SAVING_LABEL[locale]]);
  });

  it('bez prekladu kľúča ostáva slovenský záložný text', async () => {
    const labels = await saveAndCollectLabels((_key, fallback) => fallback);

    expect(labels).toEqual(['Ukladám ponuku...']);
  });
});
