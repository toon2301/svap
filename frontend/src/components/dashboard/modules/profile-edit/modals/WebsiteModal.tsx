'use client';

import React from 'react';
import toast from 'react-hot-toast';
import { User } from '@/types';
import { api } from '@/lib/api';
import { useLanguage } from '@/contexts/LanguageContext';
import MobileFullScreenModal from '../shared/MobileFullScreenModal';
import { getApiErrorMessage } from '../../requests/requestsApi';
import { firstTranslatedFieldMessage, indexedFieldMessages, responseData } from '@/lib/apiFieldErrors';

interface WebsiteModalProps {
  isOpen: boolean;
  website: string;
  additionalWebsites: string[];
  originalWebsite: string;
  originalAdditionalWebsites: string[];
  setWebsite: (v: string) => void;
  setAdditionalWebsites: (v: string[]) => void;
  setOriginalWebsite?: (v: string) => void;
  setOriginalAdditionalWebsites?: (v: string[]) => void;
  onClose: () => void;
  onUserUpdate?: (u: User) => void;
  onEditableUserUpdate?: (partial: Partial<User>) => void;
}

export default function WebsiteModal({ isOpen, website, additionalWebsites, originalWebsite, originalAdditionalWebsites, setWebsite, setAdditionalWebsites, setOriginalWebsite, setOriginalAdditionalWebsites, onClose, onUserUpdate, onEditableUserUpdate }: WebsiteModalProps) {
  const { t } = useLanguage();
  const safeAdditionalWebsites = Array.isArray(additionalWebsites) ? additionalWebsites : [];
  const safeOriginalAdditionalWebsites = Array.isArray(originalAdditionalWebsites) ? originalAdditionalWebsites : [];

  const [saving, setSaving] = React.useState(false);
  const pending = React.useRef(false);
  const additionalInputs = React.useRef<(HTMLInputElement | null)[]>([]);
  const showAdditionalError = (index: number, message: string) => {
    additionalInputs.current[index]?.focus();
    toast.error(`${t('profile.website', 'Web')} ${index + 2}: ${message}`);
  };

  const handleSave = async () => {
    if (pending.current) return;
    const submitted = safeAdditionalWebsites.map((url, index) => ({ url, index })).filter(row => row.url.trim());
    const main = (website || '').trim();
    if (submitted.length + (main ? 1 : 0) > 5) {
      toast.error(t('apiErrors.websites_limit_reached'));
      return;
    }
    const tooLong = submitted.find(row => Array.from(row.url.trim()).length > 200);
    if (tooLong) {
      showAdditionalError(tooLong.index, t('apiErrors.url_too_long'));
      return;
    }
    const extras = submitted.map(row => row.url);
    try {
      if (onEditableUserUpdate) {
        onEditableUserUpdate({ website: main, additional_websites: extras });
        setOriginalWebsite?.(main);
        setOriginalAdditionalWebsites?.(extras);
        onClose();
        return;
      }
      pending.current = true;
      setSaving(true);
      const response = await api.patch('/auth/profile/', { website: main, additional_websites: extras });
      onUserUpdate && response.data?.user && onUserUpdate(response.data.user);
      setOriginalWebsite && setOriginalWebsite(main);
      setOriginalAdditionalWebsites && setOriginalAdditionalWebsites(extras);
      onClose();
    } catch (e: unknown) {
      // Chyba servera (napr. neplatná adresa) sa ukáže ako v okne Kontaktný email; okno ostane otvorené (nález 400).
      const data = responseData(e);
      const mainError = firstTranslatedFieldMessage(data, ['website']);
      const [item] = indexedFieldMessages(data, 'additional_websites');
      if (!mainError && item && submitted[item.index]) {
        showAdditionalError(submitted[item.index].index, item.message);
        return;
      }
      const msg = mainError ?? firstTranslatedFieldMessage(data, ['additional_websites']);
      toast.error(msg ?? getApiErrorMessage(e, t('profile.saveFailed', 'Nepodarilo sa uložiť.')));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    setWebsite(originalWebsite);
    setAdditionalWebsites(safeOriginalAdditionalWebsites);
    onClose();
  };

  return (
    <MobileFullScreenModal isOpen={isOpen} title={t('profile.website', 'Web')} busy={saving} onBack={handleBack} onSave={handleSave}>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('profile.website', 'Web')}</label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly={saving}
            inputMode="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            maxLength={255}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-black text-gray-900 dark:text-white focus:ring-1 focus:ring-purple-300 focus:border-transparent"
            placeholder="example.com"
          />
          <button disabled={saving}
            onClick={() => {
              const mainCount = (website || '').trim() ? 1 : 0;
              const total = mainCount + safeAdditionalWebsites.length;
              if (total >= 5) return;
              setAdditionalWebsites([...safeAdditionalWebsites, '']);
            }}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>
      </div>
      {safeAdditionalWebsites.map((additionalWebsite, index) => (
        <div key={index} className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('profile.website', 'Web')} {index + 2}</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly={saving}
              inputMode="url"
              ref={node => { additionalInputs.current[index] = node; }}
              aria-label={`${t('profile.website', 'Web')} ${index + 2}`}
              value={additionalWebsite}
              onChange={(e) => {
                const newWebsites = [...safeAdditionalWebsites];
                newWebsites[index] = e.target.value;
                setAdditionalWebsites(newWebsites);
              }}
              maxLength={255}
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-black text-gray-900 dark:text-white focus:ring-1 focus:ring-purple-300 focus:border-transparent"
              placeholder="example.com"
            />
            <button disabled={saving}
              onClick={() => {
                const newWebsites = safeAdditionalWebsites.filter((_, i) => i !== index);
                setAdditionalWebsites(newWebsites);
              }}
              className="p-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      ))}
      <div className="mt-3">
        <p className="text-xs text-gray-500 dark:text-gray-400">{t('profile.websiteDescription', 'Zadajte URL vašej webovej stránky, portfólia alebo ľubovoľného odkazu, ktorý chcete zdieľať s ostatnými používateľmi.')}</p>
      </div>
    </MobileFullScreenModal>
  );
}


