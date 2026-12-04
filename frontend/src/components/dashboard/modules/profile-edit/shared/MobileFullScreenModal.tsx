'use client';

import React, { ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

interface MobileFullScreenModalProps {
  isOpen: boolean;
  title: ReactNode;
  onBack: () => void;
  onSave: () => void;
  busy?: boolean;
  children: ReactNode;
}

export default function MobileFullScreenModal({ isOpen, title, onBack, onSave, busy = false, children }: MobileFullScreenModalProps) {
  const { t } = useLanguage();
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex flex-col">
      <div className="bg-white dark:bg-black border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <button disabled={busy} onClick={onBack} aria-label={t('common.back', 'Späť')} className="p-2 -ml-2 min-w-[44px] flex justify-start">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <div className="flex-1 text-center px-2">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white leading-tight line-clamp-2">
            {title}
          </h2>
        </div>
        <button disabled={busy} onClick={onSave} aria-label={t('common.save', 'Uložiť')} className="p-2 -mr-2 min-w-[44px] flex justify-end">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </button>
      </div>
      <div className="flex-1 bg-white dark:bg-black p-4 overflow-y-auto min-h-0">{children}</div>
    </div>
  );
}


