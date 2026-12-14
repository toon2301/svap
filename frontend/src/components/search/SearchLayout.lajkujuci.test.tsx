/**
 * Klik na človeka v zozname lajkujúcich na stránke `/search` (nález 262, krok A2, rozhodnutie R86 iii): bublinka
 * v `SearchLayout` otvorí profil rovnako ako výsledok vyhľadávania (adresa `/dashboard/users/<slug>` cez
 * `router.push`) a neposiela okennú udalosť `goToUserProfile`, ktorú táto stránka nepočúva (počúva ju len počas
 * otvorených upozornení, takže by sa profil otvoril dvakrát alebo vôbec). Bez slugu sa použije číselné ID.
 */
import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LikersBubble } from '@/components/dashboard/modules/likers/LikersBubble';
import { SearchLayout } from './SearchLayout';

const mockPush = jest.fn();
const mockGet = jest.fn();

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 105, slug: 'test-user' }, logout: jest.fn() }),
}));
jest.mock('@/components/dashboard/contexts/RequestsNotificationsContext', () => ({
  RequestsNotificationsProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useRequestsNotifications: () => ({ unreadCount: 0, markAllRead: jest.fn() }),
  useMessagesNotifications: () => ({ unreadCount: 0 }),
  useNotificationsUnread: () => ({ unreadCount: 0 }),
}));

// Postranné menu a vyhľadávací panel sú mimo tohto testu: ostáva len skutočné rozloženie s jeho poskytovateľom.
jest.mock('@/components/dashboard/Sidebar', () => ({ __esModule: true, default: () => <nav aria-label="Menu" /> }));
jest.mock('@/components/dashboard/modules/SearchModule', () => ({
  __esModule: true,
  default: () => <div data-testid="search-child" />,
}));

jest.mock('@/lib/api', () => ({
  __esModule: true,
  api: { get: (...args: unknown[]) => mockGet(...args) },
  endpoints: {
    feed: {
      postLikers: (id: number) => `/auth/feed/posts/${id}/likes/`,
      postCommentLikers: (postId: number, commentId: number) =>
        `/auth/feed/posts/${postId}/comments/${commentId}/likes/`,
    },
  },
}));

jest.mock('@/lib/apiUrl', () => ({
  getConfiguredApiUrl: () => '/api',
}));

function liker(id: number, meno: string, slug: string | null) {
  return { id, display_name: meno, slug, user_type: 'individual', avatar_url: null };
}

function vykresliVysledky() {
  return render(
    <ThemeProvider>
      <SearchLayout>
        <LikersBubble kind="offer" id={7} count={2} label="Páči sa mi to" numberLocale="sk-SK" variant="row" />
      </SearchLayout>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  window.history.replaceState(null, '', '/search?q=te');
});

describe('SearchLayout: preklik na profil zo zoznamu lajkujúcich', () => {
  it.each<[string, string | null, string]>([
    ['so slugom', 'jana-novakova', '/dashboard/users/jana-novakova'],
    ['bez slugu (číselné ID)', null, '/dashboard/users/11'],
  ])('klik na človeka %s otvorí jeho profil cez router a nepošle okennú udalosť', async (_nazov, slug, adresa) => {
    mockGet.mockResolvedValue({ data: { results: [liker(11, 'Jana', slug)], next: null, previous: null } });
    const naUdalost = jest.fn();
    window.addEventListener('goToUserProfile', naUdalost);
    try {
      vykresliVysledky();

      await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 2' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Jana' }));

      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith(adresa);
      expect(naUdalost).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Páči sa im to' })).not.toBeInTheDocument());
    } finally {
      window.removeEventListener('goToUserProfile', naUdalost);
    }
  });

  it('samotné otvorenie a zatvorenie zoznamu nič nenavigujú', async () => {
    mockGet.mockResolvedValue({ data: { results: [liker(11, 'Jana', 'jana-novakova')], next: null, previous: null } });
    vykresliVysledky();

    await userEvent.click(screen.getByRole('button', { name: 'Páči sa im to: 2' }));
    expect(await screen.findByRole('button', { name: 'Jana' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Páči sa im to' })).not.toBeInTheDocument());

    expect(mockPush).not.toHaveBeenCalled();
  });
});
