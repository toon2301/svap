/**
 * DraftConversationDetail so skutočným `LanguageProvider` (nález 417): účinok, ktorý otvára konverzáciu, nesmie volať
 * server znova len pri zmene jazyka rozhrania (napríklad pri doplnení uloženého jazyka hneď po prvom vykreslení) – má
 * reagovať jedine na zmenu príjemcu (`targetUserId`). Globálny mock jazyka v `jest.setup.js` má vždy rovnaký `t`, takže
 * by túto chybu nezachytil (rovnaký dôvod ako pri náleze 401, `page.languageTiming.test.tsx`).
 */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DraftConversationDetail } from './DraftConversationDetail';
import { openConversation } from './messagingApi';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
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

jest.mock('./messagingApi', () => ({
  __esModule: true,
  openConversation: jest.fn(),
  sendDirectMessage: jest.fn(),
  getMessagingErrorCode: jest.fn(() => null),
  getMessagingErrorStatus: jest.fn(() => null),
  getMessagingErrorMessage: jest.fn(() => 'chyba'),
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn(), success: jest.fn() },
}));

/** Tlačidlo, ktoré ako používateľ prepne jazyk rozhrania na angličtinu až po zobrazení stránky. */
function PrepniNaAngliccinu() {
  const { setLocale } = useLanguage();
  return <button onClick={() => setLocale('en')}>prepni jazyk</button>;
}

/** Vykreslí skutočnú komponentu pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function otvor(targetUserId: number) {
  localStorage.setItem('appLocale', 'sk');
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  return render(
    <LanguageProvider>
      <DraftConversationDetail targetUserId={targetUserId} />
      <PrepniNaAngliccinu />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe('DraftConversationDetail: účinok otvorenia konverzácie a jazyk (nález 417)', () => {
  it('zmena jazyka počas načítavania nevyvolá druhé volanie openConversation', async () => {
    let resolveOpen: (value: unknown) => void = () => {};
    (openConversation as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveOpen = resolve;
      }),
    );

    otvor(42);

    expect(await screen.findByText('Načítavam…')).toBeInTheDocument();
    expect(openConversation).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('prepni jazyk'));

    expect(await screen.findByText('Loading…')).toBeInTheDocument();
    expect(openConversation).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveOpen({ is_draft: true, other_user: null });
    });

    expect(openConversation).toHaveBeenCalledTimes(1);
  });

  it('zmena jazyka po chybe otvorenia nevyvolá druhé volanie openConversation', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(new Error('zlyhanie siete'));

    otvor(42);

    await waitFor(() => expect(openConversation).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText('Používateľovi momentálne nie je možné napísať.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText('prepni jazyk'));

    expect(
      await screen.findByText('It is not possible to message this user right now.'),
    ).toBeInTheDocument();
    expect(openConversation).toHaveBeenCalledTimes(1);
  });

  it('zmena príjemcu vyvolá nové volanie openConversation s novým id', async () => {
    (openConversation as jest.Mock).mockResolvedValue({ is_draft: true, other_user: null });

    const { rerender } = otvor(42);
    await waitFor(() => expect(openConversation).toHaveBeenCalledTimes(1));
    expect(openConversation).toHaveBeenNthCalledWith(1, 42);

    rerender(
      <LanguageProvider>
        <DraftConversationDetail targetUserId={43} />
        <PrepniNaAngliccinu />
      </LanguageProvider>,
    );

    await waitFor(() => expect(openConversation).toHaveBeenCalledTimes(2));
    expect(openConversation).toHaveBeenNthCalledWith(2, 43);
  });
});
