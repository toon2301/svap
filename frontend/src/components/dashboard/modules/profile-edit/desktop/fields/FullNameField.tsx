'use client';

import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { User } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { isFullNameTooShort } from '../../shared/fullNameCheck';

interface FullNameFieldProps {
  editableUser: User;
  accountType: 'personal' | 'business';
  firstName: string;
  lastName: string;
  setFirstName: (v: string) => void;
  setLastName: (v: string) => void;
  onEditableUserUpdate: (partial: Partial<User>) => void;
  onBlur?: () => void;
}

/** Posledné prijaté meno z rozpracovanej úpravy, tak ako sa ukazuje v poli (pri načítaní aj pri návrate po odmietnutí). */
function acceptedFullName(
  accountType: 'personal' | 'business',
  companyName: string | undefined,
  draftFirstName: string | undefined,
  firstName: string,
  lastName: string,
): string {
  if (accountType === 'business') return companyName || '';
  const firstNameToUse = firstName || draftFirstName || '';
  return firstNameToUse && lastName ? `${firstNameToUse} ${lastName}` : firstNameToUse || lastName || '';
}

/**
 * Meno / Názov field (desktop) – používa editableUser, sync na blur bez API.
 * - personal: parsovanie do first_name/last_name
 * - business: ukladanie do company_name
 * Meno s jedným písmenom sa odmietne hneď (R100): hláška a návrat na posledné prijaté meno.
 */
export default function FullNameField({
  editableUser,
  accountType,
  firstName,
  lastName,
  setFirstName,
  setLastName,
  onEditableUserUpdate,
  onBlur,
}: FullNameFieldProps) {
  const { t } = useLanguage();

  const [fullNameInput, setFullNameInput] = useState('');

  useEffect(() => {
    setFullNameInput(acceptedFullName(accountType, editableUser.company_name, editableUser.first_name, firstName, lastName));
  }, [firstName, lastName, accountType, editableUser.company_name, editableUser.first_name, editableUser.last_name]);

  const handleBlur = () => {
    const trimmedValue = fullNameInput.trim().slice(0, 25);

    // Nezmenené meno sa neposudzuje, aby samotné prejdenie poľa nevyvolalo hlášku pri starom uloženom mene.
    const accepted = acceptedFullName(accountType, editableUser.company_name, editableUser.first_name, firstName, lastName);
    if (trimmedValue !== accepted.trim() && isFullNameTooShort(trimmedValue, accountType)) {
      toast.error(accountType === 'business'
        ? t('apiErrors.company_name_too_short', 'Názov firmy musí mať aspoň 2 znaky.')
        : t('apiErrors.name_too_short', 'Meno musí mať aspoň 2 znaky'));
      setFullNameInput(accepted);
      return;
    }

    if (accountType === 'business') {
      const newCompanyName = trimmedValue;
      if (newCompanyName === (editableUser.company_name || '').trim()) return;

      setFirstName(newCompanyName);
      setLastName('');
      onEditableUserUpdate({
        company_name: newCompanyName,
        first_name: newCompanyName,
        last_name: '',
      });
      onBlur?.();
      return;
    }

    const parts = trimmedValue.split(/\s+/).filter(Boolean);
    let newFirstName = '';
    let newLastName = '';
    if (parts.length === 0) {
      newFirstName = '';
      newLastName = '';
    } else if (parts.length === 1) {
      newFirstName = parts[0];
      newLastName = '';
    } else {
      newFirstName = parts.slice(0, -1).join(' ');
      newLastName = parts[parts.length - 1];
    }

    const f = newFirstName.trim();
    const l = newLastName.trim();
    if (f === (editableUser.first_name || '').trim() && l === (editableUser.last_name || '').trim()) {
      setFirstName(newFirstName);
      setLastName(newLastName);
      return;
    }

    setFirstName(newFirstName);
    setLastName(newLastName);
    onEditableUserUpdate({
      first_name: f,
      last_name: l,
      company_name: '',
    });
    onBlur?.();
  };

  return (
    <div className="mb-4">
      <label className="block text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
        {accountType === 'business' ? t('profile.nameBusiness', 'Meno / Názov') : t('profile.fullName', 'Meno')}
      </label>
      <input
        id="fullName"
        type="text"
        value={fullNameInput}
        onChange={(e) => {
          const value = e.target.value;
          if (value.length <= 25) setFullNameInput(value);
        }}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleBlur();
        }}
        maxLength={25}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-black text-gray-900 dark:text-white focus:ring-1 focus:ring-purple-300 focus:border-transparent"
        placeholder={t('profile.enterName', 'Zadajte svoje meno a priezvisko')}
      />
      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-right">
        {fullNameInput.length}/25 {t('skills.charsSuffix', 'znakov')}
      </div>
    </div>
  );
}
