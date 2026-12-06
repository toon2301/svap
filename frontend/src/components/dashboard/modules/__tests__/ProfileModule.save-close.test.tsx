import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { User } from '@/types';
import ProfileModule from '../ProfileModule';
import toast from 'react-hot-toast';

const patchMock = jest.fn();

interface MockProfileDesktopViewProps {
  editableUser?: User | null;
  isEditMode?: boolean;
  onEditSave?: (user?: User) => void | Promise<void>;
  onEditableUserUpdate?: (partial: Partial<User>) => void;
}

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/lib/api', () => ({
  api: {
    patch: (...args: unknown[]) => patchMock(...args),
  },
}));

jest.mock('../profile/ProfileDesktopView', () => ({
  __esModule: true,
  default: ({
    editableUser,
    isEditMode,
    onEditSave,
    onEditableUserUpdate,
  }: MockProfileDesktopViewProps) =>
    isEditMode && editableUser ? (
      <div>
        <span data-testid="editable-last-name">{editableUser.last_name || 'empty'}</span>
        <button type="button" onClick={() => onEditableUserUpdate?.({ last_name: '' })}>
          Clear last name
        </button>
        <button type="button" onClick={() => onEditableUserUpdate?.({ contact_email: '' })}>
          Vymazať kontaktný e-mail
        </button>
        <button type="button" onClick={() => onEditSave?.(editableUser)}>
          Save
        </button>
      </div>
    ) : (
      <div>Desktop profile</div>
    ),
}));

jest.mock('../profile/ProfileMobileView', () => ({
  __esModule: true,
  default: () => <div>Mobile profile</div>,
}));

jest.mock('../profile/ProfileAvatarActionsModal', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('../profile/ProfileWebsitesModal', () => ({
  __esModule: true,
  default: () => null,
}));

const baseUser: User = {
  id: 4,
  username: 'tester',
  email: 'tester@example.com',
  first_name: 'Test',
  last_name: 'User',
  slug: 'test-user',
  bio: 'Original bio',
  location: 'Bratislava',
  user_type: 'individual',
  is_verified: true,
  is_public: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  profile_completeness: 50,
};

describe('ProfileModule save close flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('closes edit mode with the latest saved user identity after successful save', async () => {
    const onUserUpdate = jest.fn();
    const onEditCancel = jest.fn();
    const savedUser: User = {
      ...baseUser,
      first_name: 'Updated',
      slug: 'updated-user',
      updated_at: '2024-01-01T00:00:00Z',
      profile_completeness: 90,
    };

    patchMock.mockResolvedValue({
      data: {
        user: savedUser,
      },
    });

    render(
      <ProfileModule
        user={baseUser}
        isEditMode
        onUserUpdate={onUserUpdate}
        onEditCancel={onEditCancel}
      />
    );

    const saveButton = await screen.findByRole('button', { name: 'Save' });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(patchMock).toHaveBeenCalledWith('/auth/profile/', expect.any(Object));
    });

    await waitFor(() => {
      expect(onEditCancel).toHaveBeenCalledWith(savedUser);
    });
  });

  it('sends an empty last_name when the user clears their surname', async () => {
    const onUserUpdate = jest.fn();
    const onEditCancel = jest.fn();
    const savedUser: User = {
      ...baseUser,
      last_name: '',
      updated_at: '2024-01-01T00:00:00Z',
    };

    patchMock.mockResolvedValue({
      data: {
        user: savedUser,
      },
    });

    render(
      <ProfileModule
        user={baseUser}
        isEditMode
        onUserUpdate={onUserUpdate}
        onEditCancel={onEditCancel}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Clear last name' }));

    await waitFor(() => {
      expect(screen.getByTestId('editable-last-name')).toHaveTextContent('empty');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(patchMock).toHaveBeenCalledWith(
        '/auth/profile/',
        expect.objectContaining({ last_name: '' })
      );
    });
  });

  it('pri vymazaní firemnej adresy odošle prázdny kontaktný e-mail a zachová jeho viditeľnosť', async () => {
    const company: User = { ...baseUser, user_type: 'company', contact_email: 'kontakt@example.test', contact_email_visible: true };
    const saved = { ...company, contact_email: '' };
    patchMock.mockResolvedValue({ data: { user: saved } });
    const onClose = jest.fn();
    render(<ProfileModule user={company} isEditMode onUserUpdate={jest.fn()} onEditCancel={onClose} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Vymazať kontaktný e-mail' }));
    expect(patchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledWith(saved));
    expect(patchMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('/auth/profile/', expect.objectContaining({
      contact_email: '', contact_email_visible: true,
    }));
  });

  it.each([undefined, ''])('pri uložení firmy bez pôvodnej adresy (%s) neodošle pokyn na vymazanie', async (email) => {
    const company: User = { ...baseUser, user_type: 'company', contact_email: email };
    patchMock.mockResolvedValue({ data: { user: company } });
    render(<ProfileModule user={company} isEditMode onUserUpdate={jest.fn()} onEditCancel={jest.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Vymazať kontaktný e-mail' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(1));
    expect(patchMock.mock.calls[0][1]).not.toHaveProperty('contact_email');
  });

  it('shows a backend name validation error in a toast', async () => {
    const onUserUpdate = jest.fn();
    const onEditCancel = jest.fn();
    const message = 'Meno musí mať aspoň 2 znaky';
    patchMock.mockRejectedValue({
      response: {
        data: {
          validation_errors: {
            first_name: [message],
          },
        },
      },
    });

    render(
      <ProfileModule
        user={baseUser}
        isEditMode
        onUserUpdate={onUserUpdate}
        onEditCancel={onEditCancel}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(screen.queryByText(message)).not.toBeInTheDocument();
    expect(onEditCancel).not.toHaveBeenCalled();
  });
});
