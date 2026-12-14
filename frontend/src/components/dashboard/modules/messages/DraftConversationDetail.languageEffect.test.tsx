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
import { DraftConversationRequests } from './DraftConversationRequests';
import { useMobileMessagePeer } from '../../hooks/useMobileMessagePeer';
import { openConversation, getMessagingErrorStatus } from './messagingApi';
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

function Hlavička({ targetUserId }: { targetUserId: number }) {
  const { t } = useLanguage();
  const { mobileMessagePeer } = useMobileMessagePeer({
    activeModule: 'messages', selectedConversationId: null, targetUserIdFromMessagesQuery: targetUserId, t,
  });
  return <output>{mobileMessagePeer?.display_name}</output>;
}

function Stránka({ targetUserId, ownerId = 1 }: { targetUserId: number; ownerId?: number | null }) {
  return (
    <LanguageProvider>
      <DraftConversationRequests ownerId={ownerId}>
        <Hlavička targetUserId={targetUserId} />
        <DraftConversationDetail key={targetUserId} targetUserId={targetUserId} />
      </DraftConversationRequests>
      <PrepniNaAngliccinu />
    </LanguageProvider>
  );
}

/** Vykreslí skutočnú komponentu pod skutočným poskytovateľom jazyka, bez geolokácie zo siete. */
function otvor(targetUserId: number) {
  localStorage.setItem('appLocale', 'sk');
  localStorage.setItem(
    GEO_DETECTION_CACHE_KEY,
    JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }),
  );
  return render(<Stránka targetUserId={targetUserId} />);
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
    // Sieťová chyba nie je skutočný zákaz písania (nález 416): všeobecná veta, nie trvalá.
    expect(
      await screen.findByText('Nepodarilo sa otvoriť konverzáciu. Skúste to znova.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText('prepni jazyk'));

    expect(
      await screen.findByText('Failed to open the conversation. Please try again.'),
    ).toBeInTheDocument();
    expect(openConversation).toHaveBeenCalledTimes(1);
  });

  it('skutočný zákaz (404) ukáže trvalú vetu aj po zmene jazyka (nález 416)', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce(new Error('zákaz'));
    (getMessagingErrorStatus as jest.Mock).mockReturnValueOnce(404);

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

    rerender(<Stránka targetUserId={43} />);

    await waitFor(() => expect(openConversation).toHaveBeenCalledTimes(2));
    expect(openConversation).toHaveBeenNthCalledWith(2, 43);
  });

  it('neskorá odpoveď pre predošlého príjemcu neprepíše hlavičku ani detail', async () => {
    let finishFirst!: (value: unknown) => void;
    (openConversation as jest.Mock)
      .mockReturnValueOnce(new Promise(resolve => { finishFirst = resolve; }))
      .mockResolvedValueOnce({ is_draft: true, other_user: { id: 43, display_name: 'Druhý' } });
    const view = otvor(42);
    view.rerender(<Stránka targetUserId={43} />);
    await screen.findByTestId('draft-conversation-header-trigger');
    await act(async () => finishFirst({ is_draft: true, other_user: { id: 42, display_name: 'Prvý' } }));
    expect(screen.getByRole('status')).toHaveTextContent('Druhý');
    expect(screen.getByTestId('draft-conversation-header-trigger')).toHaveTextContent('Druhý');
    expect(openConversation).toHaveBeenCalledTimes(2);
  });

  it('po chybe možno toho istého príjemcu znova otvoriť', async () => {
    (openConversation as jest.Mock)
      .mockRejectedValueOnce(new Error('sieť'))
      .mockResolvedValue({ is_draft: true, other_user: null });
    const view = otvor(42);
    // Sieťová chyba nie je skutočný zákaz písania (nález 416): všeobecná veta, nie trvalá.
    await screen.findByText('Nepodarilo sa otvoriť konverzáciu. Skúste to znova.');
    view.rerender(<Stránka targetUserId={43} />);
    await screen.findByTestId('draft-conversation-header-trigger');
    view.rerender(<Stránka targetUserId={42} />);
    await screen.findByTestId('draft-conversation-header-trigger');
    expect((openConversation as jest.Mock).mock.calls).toEqual([[42], [43], [42]]);
  });

  it('počká na potvrdenie účtu a pri zmene účtu načíta vlastnú odpoveď', async () => {
    (openConversation as jest.Mock).mockResolvedValue({ is_draft: true, other_user: null });
    const view = render(<Stránka targetUserId={42} ownerId={null} />);
    expect(openConversation).not.toHaveBeenCalled();
    view.rerender(<Stránka targetUserId={42} ownerId={1} />);
    await screen.findByTestId('draft-conversation-header-trigger');
    expect(openConversation).toHaveBeenCalledTimes(1);
    view.rerender(<Stránka targetUserId={42} ownerId={2} />);
    await waitFor(() => expect(openConversation).toHaveBeenCalledTimes(2));
  });
});
