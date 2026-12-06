import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import type { User } from '@/types';
import ProfileEditFormMobile from '../ProfileEditFormMobile';
import en from '../../../../../messages/en.json';
import sk from '../../../../../messages/sk.json';

jest.unmock('@/contexts/LanguageContext');
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { error: jest.fn() } }));
jest.mock('@/lib/api', () => ({ api: { patch: jest.fn() } }));

const profiles = {
  personal: [
    ['phone_visible', 'showContactPublic', 'contact'],
    ['job_title_visible', 'showProfessionPublic', 'profession'],
  ],
  business: [
    ['phone_visible', 'showContactPublic', 'contact'],
    ['ico_visible', 'hideIco', 'icoLabel'],
    ['contact_email_visible', 'hideContactEmail', 'email'],
  ],
} as const;

describe.each(['sk', 'en'] as const)('mobilný koncept súkromia (%s)', (locale) => {
  const messages = locale === 'sk' ? sk : en;
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem('appLocale', locale);
    localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: 'SK', detectedAt: Date.now(), status: 'ok' }));
  });

  it('firemný e-mail: chyba ostane v okne, späť zahodí zmeny a potvrdenie upraví len koncept', async () => {
    const owner = { email: 'owner@example.test', contact_email: 'old@example.test', contact_email_visible: true } as User;
    const save = jest.fn().mockResolvedValue(undefined);
    function Editor() {
      const [draft, setDraft] = useState(owner);
      return <ProfileEditFormMobile user={owner} editableUser={draft} accountType="business"
        onEditableUserUpdate={(patch) => setDraft((prev) => ({ ...prev, ...patch }))} onEditSave={save} />;
    }
    render(<LanguageProvider><Editor /></LanguageProvider>);
    const open = () => fireEvent.click(screen.getByText(messages.auth.email));
    const input = () => screen.getByRole('textbox');
    const toggleInModal = () => fireEvent.click(screen.getByRole('switch', { name: messages.profile.hideContactEmailPublic }));
    open();
    fireEvent.change(input(), { target: { value: 'abc' } });
    fireEvent.click(screen.getByLabelText(messages.common.save));
    expect(toast.error).toHaveBeenCalledWith(messages.apiErrors.email_invalid);
    expect(input()).toHaveValue('abc');
    toggleInModal();
    fireEvent.click(screen.getByLabelText(messages.common.back));
    expect(screen.getByRole('switch', { name: messages.profile.hideContactEmail })).toHaveAttribute('aria-checked', 'false');
    open();
    expect(input()).toHaveValue('old@example.test');
    fireEvent.change(input(), { target: { value: 'new@example.test' } });
    toggleInModal();
    fireEvent.click(screen.getByLabelText(messages.common.save));
    expect(screen.getByRole('switch', { name: messages.profile.hideContactEmail })).toHaveAttribute('aria-checked', 'true');
    expect(api.patch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: messages.common.save }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
      contact_email: 'new@example.test', contact_email_visible: false,
    })));
  });

  it.each(['personal', 'business'] as const)('%s: zrušenie zahodí koncept, návrat z poľa ho zachová a uloženie odošle nové hodnoty', async (accountType) => {
    const owner = {
      id: 1, email: 'owner@example.test', phone_visible: true, job_title_visible: true,
      ico_visible: true, contact_email_visible: true,
    } as User;
    const save = jest.fn().mockResolvedValue(undefined);
    function Editor() {
      const [draft, setDraft] = useState(owner);
      const [open, setOpen] = useState(true);
      if (!open) return <button onClick={() => setOpen(true)}>Edit</button>;
      return <ProfileEditFormMobile user={owner} editableUser={draft} accountType={accountType}
        onEditableUserUpdate={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
        onEditSave={save} onEditCancel={() => { setDraft(owner); setOpen(false); }} />;
    }
    render(<LanguageProvider><Editor /></LanguageProvider>);
    const fields = profiles[accountType];
    expect(screen.getAllByRole('switch')).toHaveLength(fields.length);
    for (const [, label] of fields) {
      fireEvent.click(screen.getByRole('switch', { name: messages.profile[label] }));
    }
    fireEvent.click(screen.getByRole('button', { name: messages.common.cancel }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Edit'));
    for (const [, label, row] of fields) {
      const toggle = screen.getByRole('switch', { name: messages.profile[label] });
      expect(toggle).toHaveAttribute('aria-checked', 'false');
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute('aria-checked', 'true');
      fireEvent.click(screen.getByText(row === 'email' ? messages.auth.email : messages.profile[row]));
      fireEvent.click(screen.getByRole('button', { name: messages.common.back }));
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    }
    // Opakované prepnutie jedného poľa nesmie zmeniť ostatné.
    const first = screen.getByRole('switch', { name: messages.profile[fields[0][1]] });
    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(first);
    expect(api.patch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: messages.common.save }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledWith(expect.objectContaining(
      Object.fromEntries(fields.map(([field]) => [field, false])),
    ));
  });
});
