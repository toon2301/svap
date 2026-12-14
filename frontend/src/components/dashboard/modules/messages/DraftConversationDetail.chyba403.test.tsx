/**
 * DraftConversationDetail: zlyhanie otvorenia konverzácie so stavom 403 (nález 423) pod skutočným `LanguageProvider` a so
 * skutočnými pomocníkmi chýb z `messagingApi` (mockuje sa len sieťové volanie). Pri otvorení konverzácie prichádza stav 403
 * jedine z ochrany CSRF (skutočný zákaz posiela server ako 404 alebo s kódom `recipient_unavailable`), takže ide o dočasné
 * zlyhanie: trvalá veta ani oznámenie nesmú tvrdiť, že používateľovi nemožno písať. Globálny mock jazyka v `jest.setup.js`
 * vracia vždy slovenský záložný text, takže by nezachytil text v jazyku rozhrania (rovnaký dôvod ako pri náleze 417,
 * `DraftConversationDetail.languageEffect.test.tsx`). Telá chýb sú rovnaké ako na serveri: ochrana CSRF pošle obyčajný text,
 * ostatné chyby obálku z `custom_exception_handler`.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import toast from 'react-hot-toast';
import { DraftConversationDetail } from './DraftConversationDetail';
import { openConversation } from './messagingApi';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

jest.mock('@emoji-mart/data', () => ({}));
jest.mock('@emoji-mart/react', () => ({ __esModule: true, default: () => null }));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
}));

jest.mock('@/hooks', () => ({
  __esModule: true,
  useIsMobile: () => false,
}));

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: jest.fn(), post: jest.fn() },
}));

jest.mock('./messagingApi', () => ({
  ...jest.requireActual('./messagingApi'),
  __esModule: true,
  openConversation: jest.fn(),
  sendDirectMessage: jest.fn(),
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

type Jazyk = 'sk' | 'en';

/** Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu. */
const TEXTY: Record<Jazyk, { zlyhalo: string; zakaz: string }> = {
  sk: {
    zlyhalo: 'Nepodarilo sa otvoriť konverzáciu. Skúste to znova.',
    zakaz: 'Používateľovi momentálne nie je možné napísať.',
  },
  en: {
    zlyhalo: 'Failed to open the conversation. Please try again.',
    zakaz: 'It is not possible to message this user right now.',
  },
};

/** Obálka chyby z `custom_exception_handler` (telo každej chyby DRF okrem 400). */
function obalkaChyby(status: number, code: string) {
  return {
    response: {
      status,
      data: {
        error: 'Došlo k chybe pri spracovaní požiadavky',
        error_code: 'request_failed',
        message: 'Došlo k chybe pri spracovaní požiadavky',
        code,
      },
    },
  };
}

const CSRF_403 = { response: { status: 403, data: 'CSRF token missing' } };
const ZAKAZ_403_S_KODOM = { response: { status: 403, data: { code: 'recipient_unavailable' } } };

/** Vykreslí skutočnú komponentu pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function otvor(jazyk: Jazyk) {
  localStorage.setItem('appLocale', jazyk);
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  return render(
    <LanguageProvider>
      <DraftConversationDetail targetUserId={42} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each<Jazyk>(['sk', 'en'])('DraftConversationDetail: chyba pri otvorení konverzácie, jazyk %s (nález 423)', (jazyk) => {
  const texty = TEXTY[jazyk];

  it('403 z ochrany CSRF ukáže trvalú vetu o zlyhaní otvorenia, nie vetu o zákaze písania', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(CSRF_403);

    otvor(jazyk);

    expect(await screen.findByText(texty.zlyhalo)).toBeInTheDocument();
    expect(screen.queryByText(texty.zakaz)).not.toBeInTheDocument();
  });

  it('403 z ochrany CSRF ukáže v oznámení tú istú vetu o zlyhaní, nie vetu o zákaze písania', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(CSRF_403);

    otvor(jazyk);

    await screen.findByText(texty.zlyhalo);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(texty.zlyhalo);
  });

  it('403 v obálke chyby bez kódu zákazu nie je zákaz: trvalá veta je veta o zlyhaní a oznámenie nehovorí o zákaze', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(obalkaChyby(403, 'FORBIDDEN'));

    otvor(jazyk);

    expect(await screen.findByText(texty.zlyhalo)).toBeInTheDocument();
    expect(screen.queryByText(texty.zakaz)).not.toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalledWith(texty.zakaz);
  });

  it('403 s kódom recipient_unavailable je zákaz: trvalá veta aj oznámenie ukážu vetu o zákaze', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(ZAKAZ_403_S_KODOM);

    otvor(jazyk);

    expect(await screen.findByText(texty.zakaz)).toBeInTheDocument();
    expect(screen.queryByText(texty.zlyhalo)).not.toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith(texty.zakaz);
  });

  it('404 s obálkou servera ukáže rovnakú neutrálnu vetu v oznámení aj na stránke', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(obalkaChyby(404, 'NOT_FOUND'));

    otvor(jazyk);

    expect(await screen.findByText(texty.zakaz)).toBeInTheDocument();
    expect(screen.queryByText(texty.zlyhalo)).not.toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(texty.zakaz);
  });
});
