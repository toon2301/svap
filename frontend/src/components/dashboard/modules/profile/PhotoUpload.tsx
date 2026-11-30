'use client';

import React, { useState, useRef } from 'react';
import { CameraIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/contexts/LanguageContext';

interface PhotoUploadProps {
  onPhotoSelect: (file: File) => void;
  isUploading?: boolean;
}

/**
 * Dôvod odmietnutia súboru. V stave je typ chyby, nie text: text sa prekladá až pri vykresľovaní, takže sa po zmene jazyka preloží aj už
 * zobrazená chyba (pripomienka CodeRabbitu k PR #350).
 */
type PhotoError = 'notImage' | 'tooLarge';

export default function PhotoUpload({ onPhotoSelect, isUploading = false }: PhotoUploadProps) {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<PhotoError | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    
    if (!file) return;

    // Validácia typu súboru
    if (!file.type.startsWith('image/')) {
      setError('notImage');
      return;
    }

    // Validácia veľkosti (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('tooLarge');
      return;
    }

    setError(null);
    onPhotoSelect(file);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const errorText =
    error === 'notImage'
      ? t('profile.photoSelectImage', 'Prosím vyber obrázok (JPG, PNG, GIF)')
      : error === 'tooLarge'
        ? t('messages.imageTooLarge', 'Obrázok je príliš veľký. Maximálna veľkosť je {size} MB.').replace('{size}', '5')
        : '';

  return (
    <div className="relative">
      <button
        onClick={handleClick}
        disabled={isUploading}
        className="bg-purple-600 hover:bg-purple-700 text-white p-2 rounded-full shadow-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        title={t('feed.editAddPhoto', 'Pridať fotku')}
      >
        {isUploading ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
        ) : (
          <CameraIcon className="w-4 h-4" />
        )}
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {errorText && (
        <div className="absolute top-full mt-2 error-alert-modern text-sm z-10">
          {errorText}
        </div>
      )}
    </div>
  );
}
