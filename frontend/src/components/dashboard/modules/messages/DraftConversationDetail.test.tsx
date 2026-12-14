import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DraftConversationDetail } from './DraftConversationDetail';
import {
  getMessagingErrorCode,
  getMessagingErrorMessage,
  getMessagingErrorStatus,
  openConversation,
  sendDirectMessage,
} from './messagingApi';
import toast from 'react-hot-toast';
import {
  clearPassiveMessagingRefreshSuppression,
  isPassiveMessagingRefreshSuppressed,
} from './messagesEvents';

jest.mock('@emoji-mart/data', () => ({}));

jest.mock('@emoji-mart/react', () => ({
  __esModule: true,
  default: ({ onEmojiSelect }: { onEmojiSelect: (value: { native: string }) => void }) => (
    <button
      type="button"
      onClick={() => onEmojiSelect({ native: String.fromCodePoint(0x1f642) })}
    >
      Mock emoji
    </button>
  ),
}));

const replaceMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

jest.mock('@/hooks', () => ({
  __esModule: true,
  useIsMobile: jest.fn(),
}));

jest.mock('./messagingApi', () => ({
  __esModule: true,
  openConversation: jest.fn(),
  sendDirectMessage: jest.fn(),
  getMessagingErrorCode: jest.fn((error) => {
    const code = (error as { response?: { data?: { code?: unknown } } })?.response?.data?.code;
    return typeof code === 'string' ? code : null;
  }),
  getMessagingErrorStatus: jest.fn((error) => {
    const status = (error as { response?: { status?: unknown } })?.response?.status;
    return typeof status === 'number' ? status : null;
  }),
  getMessagingErrorMessage: jest.fn(),
}));

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const { useIsMobile } = jest.requireMock('@/hooks') as {
  useIsMobile: jest.Mock;
};
const createObjectURLMock = jest.fn();
const revokeObjectURLMock = jest.fn();

const draftResponse = {
  id: null,
  is_draft: true,
  target_user_id: 42,
  other_user: { id: 42, display_name: 'Test User' },
  last_message_preview: null,
  last_message_at: null,
  last_message_sender_id: null,
  last_read_at: null,
  has_unread: false,
  updated_at: null,
};

describe('DraftConversationDetail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearPassiveMessagingRefreshSuppression();
    useIsMobile.mockReturnValue(false);
    (getMessagingErrorCode as jest.Mock).mockImplementation((error) => {
      const code = (error as { response?: { data?: { code?: unknown } } })?.response?.data?.code;
      return typeof code === 'string' ? code : null;
    });
    (getMessagingErrorStatus as jest.Mock).mockImplementation((error) => {
      const status = (error as { response?: { status?: unknown } })?.response?.status;
      return typeof status === 'number' ? status : null;
    });
    (getMessagingErrorMessage as jest.Mock).mockReturnValue('Friendly messaging error');
    createObjectURLMock.mockReturnValue('blob:draft-preview');
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURLMock,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURLMock,
    });
  });

  it('shows the other side in a header that opens their profile (desktop)', async () => {
    (openConversation as jest.Mock).mockResolvedValue({
      ...draftResponse,
      other_user: { id: 42, display_name: 'Test User', slug: 'test-user', avatar_url: null },
    });
    const opened: unknown[] = [];
    const listener = (event: Event) =>
      opened.push((event as CustomEvent<{ identifier?: unknown }>).detail?.identifier);
    window.addEventListener('goToUserProfile', listener);

    render(<DraftConversationDetail targetUserId={42} />);
    const trigger = await screen.findByTestId('draft-conversation-header-trigger');
    fireEvent.click(trigger);
    window.removeEventListener('goToUserProfile', listener);

    expect(within(trigger).getByText('Test User')).toBeInTheDocument();
    expect(opened).toEqual(['test-user']);
  });

  it('opens the profile by id when the other side has no slug (desktop)', async () => {
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);
    const opened: unknown[] = [];
    const listener = (event: Event) =>
      opened.push((event as CustomEvent<{ identifier?: unknown }>).detail?.identifier);
    window.addEventListener('goToUserProfile', listener);

    render(<DraftConversationDetail targetUserId={42} />);
    fireEvent.click(await screen.findByTestId('draft-conversation-header-trigger'));
    window.removeEventListener('goToUserProfile', listener);

    expect(opened).toEqual(['42']);
  });

  it('does not let a deleted account be opened from the header (desktop)', async () => {
    (openConversation as jest.Mock).mockResolvedValue({
      ...draftResponse,
      other_user: { id: 42, display_name: 'Zmazaný', is_deleted: true },
    });

    render(<DraftConversationDetail targetUserId={42} />);

    expect(await screen.findByTestId('draft-conversation-header-trigger')).toBeDisabled();
  });

  it('has no header on mobile (the top bar of the dashboard shows the other side there)', async () => {
    useIsMobile.mockReturnValue(true);
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);

    render(<DraftConversationDetail targetUserId={42} />);
    await screen.findByRole('textbox');

    expect(screen.queryByTestId('draft-conversation-header')).not.toBeInTheDocument();
  });

  it('shows the permanent "cannot message" sentence only for a real ban (nález 416)', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce({
      response: { status: 404, data: {} },
    });

    render(<DraftConversationDetail targetUserId={42} />);

    expect(
      await screen.findByText('Používateľovi momentálne nie je možné napísať.'),
    ).toBeInTheDocument();
  });

  it('shows the general "failed to open" sentence for a temporary failure, not the permanent ban text (nález 416)', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce({
      response: { status: 500, data: {} },
    });

    render(<DraftConversationDetail targetUserId={42} />);

    expect(
      await screen.findByText('Nepodarilo sa otvoriť konverzáciu. Skúste to znova.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Používateľovi momentálne nie je možné napísať.'),
    ).not.toBeInTheDocument();
  });

  it('shows the permanent "cannot message" sentence for error_code recipient_unavailable even without a matching status (nález 416)', async () => {
    (openConversation as jest.Mock).mockRejectedValueOnce({
      response: { status: 400, data: { code: 'recipient_unavailable' } },
    });

    render(<DraftConversationDetail targetUserId={42} />);

    expect(
      await screen.findByText('Používateľovi momentálne nie je možné napísať.'),
    ).toBeInTheDocument();
  });

  it('suppresses passive refreshes after a forbidden send error', async () => {
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);
    (sendDirectMessage as jest.Mock).mockRejectedValueOnce({
      response: {
        status: 403,
        data: {},
      },
    });

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Tretia sprava' } });
    fireEvent.click(screen.getByRole('button', { name: /odosla/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Friendly messaging error');
    });

    expect(isPassiveMessagingRefreshSuppressed()).toBe(true);
    expect(window.location.pathname + window.location.search).not.toBe(
      '/dashboard/messages?conversationId=91',
    );
  });

  it('gives the error mapper the message for a photo that never reached the server', async () => {
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);
    (sendDirectMessage as jest.Mock).mockRejectedValueOnce({
      response: { status: 400, data: { code: 'empty_message_upload' } },
    });

    render(<DraftConversationDetail targetUserId={42} />);

    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Fotka' } });
    fireEvent.click(screen.getByRole('button', { name: /odosla/i }));

    await waitFor(() => {
      expect(getMessagingErrorMessage).toHaveBeenCalledWith(
        expect.objectContaining({ response: expect.objectContaining({ status: 400 }) }),
        expect.objectContaining({
          emptyUploadFallback: 'Fotka sa nedostala na server. Skúste ju odoslať znova.',
        }),
      );
    });
  });

  it('redirects immediately when a started conversation already exists', async () => {
    (openConversation as jest.Mock).mockResolvedValue({
      id: 77,
      is_draft: false,
      target_user_id: 42,
      other_user: { id: 42, display_name: 'Test User' },
      last_message_preview: 'Ahoj',
      last_message_at: '2026-03-30T10:00:00Z',
      last_read_at: '2026-03-30T10:00:00Z',
      has_unread: false,
      updated_at: '2026-03-30T10:00:00Z',
    });

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(window.location.pathname + window.location.search).toBe(
        '/dashboard/messages?conversationId=77',
      );
    });
  });

  it('keeps the draft conversation root stretched to the available width on mobile', async () => {
    useIsMobile.mockReturnValue(true);
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);

    const { container } = render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    expect(container.firstElementChild).toHaveClass('w-full');
    expect(container.firstElementChild).toHaveClass('max-w-4xl');
    expect(container.firstElementChild).toHaveClass('mx-auto');
  });

  it('uses the compact mobile composer spacing in the draft conversation', async () => {
    useIsMobile.mockReturnValue(true);
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);

    render(<DraftConversationDetail targetUserId={42} />);

    const composer = await screen.findByTestId('draft-conversation-composer');

    expect(composer.className).not.toContain('mt-1.5');
    expect(composer.className).not.toContain('pt-2');
    expect(composer.className).not.toContain('pt-1');
    expect(composer.className).toContain('mt-1');
  });

  it('shows the request offer picker in a draft conversation when the target has offers', async () => {
    (openConversation as jest.Mock).mockResolvedValue({
      ...draftResponse,
      has_requestable_offers: true,
    });

    render(<DraftConversationDetail targetUserId={42} />);

    expect(await screen.findByTestId('chat-request-offer-picker-toggle')).toBeInTheDocument();
  });

  it('sends the first draft message on the first mobile tap', async () => {
    useIsMobile.mockReturnValue(true);
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);
    (sendDirectMessage as jest.Mock).mockResolvedValue({ conversation_id: 91 });

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ahoj' } });
    fireEvent.focus(input);

    const sendButton = await screen.findByRole('button', { name: /odosla/i });
    const pointerDownEvent = createEvent.pointerDown(sendButton, { bubbles: true, cancelable: true });
    fireEvent(sendButton, pointerDownEvent);

    expect(pointerDownEvent.defaultPrevented).toBe(true);

    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(sendDirectMessage).toHaveBeenCalledWith(42, 'Ahoj');
      expect(window.location.pathname + window.location.search).toBe(
        '/dashboard/messages?conversationId=91',
      );
    });
  });

  it('keeps draft composer attachment icons inside the input field before and after typing', async () => {
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    const imageTrigger = await screen.findByTestId('draft-image-picker-trigger');
    const input = screen.getByRole('textbox') as HTMLInputElement;

    expect(imageTrigger.className).toContain('absolute');
    expect(input.className).toContain('pr-24');

    fireEvent.change(input, { target: { value: 'Ahoj' } });

    expect(imageTrigger.className).toContain('absolute');
    expect(input.className).toContain('pr-24');
    expect(input.className).not.toMatch(/\bpx-2\b/);
  });

  it('keeps mobile draft composer attachment icons inside the input pill', async () => {
    useIsMobile.mockReturnValue(true);
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    const imageTrigger = await screen.findByTestId('draft-image-picker-trigger');
    const input = screen.getByRole('textbox') as HTMLInputElement;

    expect(imageTrigger.className).not.toContain('right-10');
    expect(input.className).toContain('pr-[4.5rem]');

    fireEvent.change(input, { target: { value: 'Ahoj' } });

    expect(input.className).toContain('pr-[4.5rem]');
    expect(screen.getByTestId('draft-send-button')).toBeInTheDocument();
  });

  it('keeps the desktop draft send button compact and bottom-aligned when an image preview is shown', async () => {
    const attachment = new File(['draft-image'], 'draft-photo.png', { type: 'image/png' });
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    fireEvent.change(await screen.findByTestId('draft-image-picker-input'), {
      target: { files: [attachment] },
    });

    await screen.findByTestId('message-composer-image-preview');

    const composerRow = screen.getByTestId('draft-conversation-composer-row');
    expect(composerRow.className).toContain('items-end');

    const sendButton = screen.getByRole('button', { name: /odosla/i });
    expect(sendButton.className).toContain('self-end');
    expect(sendButton.className).toContain('shrink-0');
  });

  it('sends the first draft message with an attached image', async () => {
    const attachment = new File(['draft-image'], 'draft-photo.png', { type: 'image/png' });
    (openConversation as jest.Mock).mockResolvedValue(draftResponse);
    (sendDirectMessage as jest.Mock).mockResolvedValue({ conversation_id: 91 });

    render(<DraftConversationDetail targetUserId={42} />);

    await waitFor(() => {
      expect(openConversation).toHaveBeenCalledWith(42);
    });

    fireEvent.change(await screen.findByTestId('draft-image-picker-input'), {
      target: { files: [attachment] },
    });

    const preview = await screen.findByTestId('message-composer-image-preview');
    const previewImage = within(preview).getByRole('img');
    expect(previewImage.className).toContain('object-contain');
    expect(previewImage.className).not.toContain('object-cover');
    expect(previewImage.className).toContain('max-h-40');

    fireEvent.click(screen.getByRole('button', { name: /odosla/i }));

    await waitFor(() => {
      expect(sendDirectMessage).toHaveBeenCalledWith(
        42,
        expect.objectContaining({
          text: '',
          image: attachment,
        }),
      );
      expect(window.location.pathname + window.location.search).toBe(
        '/dashboard/messages?conversationId=91',
      );
      expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:draft-preview');
    });
  });
});
