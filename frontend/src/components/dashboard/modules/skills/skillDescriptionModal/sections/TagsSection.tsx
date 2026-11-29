'use client';

import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

// Hook na detekciu mobilnej verzie
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024,
  );

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(typeof window !== 'undefined' && window.innerWidth < 1024);
    };
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile;
};

interface TagsSectionProps {
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  isOpen: boolean;
}

export interface TagsSectionRef {
  addTag: () => string[] | null;
  getTagInput: () => string;
  canAddTag: () => boolean;
}

const TagsSection = forwardRef<TagsSectionRef, TagsSectionProps>(
  ({ tags, onTagsChange, isOpen }, ref) => {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const [tagInput, setTagInput] = useState('');
  const [tagError, setTagError] = useState('');
  // Lokálna kópia tagov pre okamžité UI aktualizácie bez čakania na prop update od rodiča
  const [localTags, setLocalTags] = useState<string[]>(tags);

  // Posledný obsah props, s ktorým sa lokálna kópia zosúladila.
  const syncedTagsRef = useRef<string[]>(tags);

  // Rodič môže zoznam doplniť alebo zmeniť aj po prvom vykreslení (okno úpravy
  // ponuky sa otvorí s prázdnym zoznamom a uložené tagy dostane až v efekte).
  // Kópia sa preto zosúladí vždy, keď sa zmení OBSAH props; nové pole s rovnakým
  // obsahom ju nezmení, takže tag pridaný používateľom nezmizne pri nesúvisiacom
  // vykreslení rodiča.
  useEffect(() => {
    const synced = syncedTagsRef.current;
    if (synced.length === tags.length && synced.every((tag, i) => tag === tags[i])) return;
    syncedTagsRef.current = tags;
    setLocalTags(tags);
  }, [tags]);

  useEffect(() => {
    if (isOpen) {
      setTagInput('');
      setTagError('');
    }
  }, [isOpen]);

  const normalizeTag = (raw: string): string => raw.trim().replace(/,+$/g, '');
  const candidate = normalizeTag(tagInput);
  const canAdd =
    !!candidate &&
    !tagError &&
    candidate.length <= 15 &&
    !localTags.some((tag) => tag.toLowerCase() === candidate.toLowerCase()) &&
    localTags.length < 5;

  /**
   * Pridá zadaný tag, ak je platný, a vráti nový zoznam. Neplatný tag (dlhý, duplicitný) ukáže ako chybu pod poľom,
   * pri limite piatich tagov ukáže toast; v oboch prípadoch tag nepridá a vráti `null`.
   */
  const addTag = (): string[] | null => {
    const c = normalizeTag(tagInput);
    if (!c) return localTags;
    if (c.length > 15) {
      setTagError(t('skills.tagTooLong', 'Tag môže mať maximálne 15 znakov'));
      return null;
    }
    if (localTags.some((tag) => tag.toLowerCase() === c.toLowerCase())) {
      setTagError(t('skills.tagDuplicateError', 'Tento tag už máš pridaný'));
      return null;
    }
    if (localTags.length >= 5) {
      toast.error(t('skills.maxTagsAlert', 'Môžeš pridať maximálne 5 tagov.'));
      return null;
    }
    const nextTags = [...localTags, c];
    setLocalTags(nextTags);
    onTagsChange(nextTags);
    setTagInput('');
    setTagError('');
    return nextTags;
  };

  const removeTag = (tag: string) => {
    const nextTags = localTags.filter((t) => t !== tag);
    setLocalTags(nextTags);
    onTagsChange(nextTags);
  };

  useImperativeHandle(ref, () => ({
    addTag,
    getTagInput: () => tagInput,
    canAddTag: () => canAdd,
  }));

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        <div className="flex items-center gap-2">
          <span>{t('skills.tagsOptional', 'Tagy (voliteľné)')}</span>
          {!isMobile && (
            <div className="relative inline-flex group">
              <button
                type="button"
                className="rounded-full bg-gray-400 dark:bg-gray-500 text-white flex items-center justify-center hover:bg-gray-500 dark:hover:bg-gray-400 transition-colors cursor-help"
                style={{ width: '16px', height: '11px', minHeight: '11px', maxHeight: '11px' }}
                aria-label={t('skills.tagsInfo', 'Informácie o tagoch')}
              >
                <svg className="w-2 h-1.5" fill="currentColor" viewBox="0 0 20 20" style={{ height: '8px' }}>
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 pointer-events-none">
                <div className="bg-gray-900 dark:bg-gray-800 text-white text-xs rounded-lg px-3 py-2 shadow-xl max-w-[280px] leading-relaxed">
                  {t('skills.tagsInfoText', 'Hashtagy slúžia na lepšie vyhľadávanie vás a vašich ponúk v aplikácii.')}
                  <div className="absolute left-2 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900 dark:border-t-gray-800"></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </label>

      {localTags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-x-2 gap-y-1 skill-modal-tags leading-snug">
          {localTags.map((tag, idx) => (
            <span key={`${tag}-${idx}`} className="text-xs text-purple-700 dark:text-purple-300 leading-snug">
              #{tag}
              <button
                type="button"
                aria-label={t('skills.removeTagAria', 'Odstrániť tag {{tag}}').replace('{{tag}}', () => tag)}
                className="ml-1 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200 align-baseline"
                onClick={() => removeTag(tag)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <input
          type="text"
          value={tagInput}
          onChange={(e) => {
            if (e.target.value.length <= 15) {
              setTagInput(e.target.value);
              setTagError('');
            } else {
              setTagError(t('skills.tagTooLong', 'Tag môže mať maximálne 15 znakov'));
            }
          }}
          onKeyDown={(e) => {
            // Na desktop podporujeme Enter, na mobile nie
            if (!isMobile && (e.key === 'Enter' || e.key === ',')) {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={
            isMobile 
              ? t('skills.tagInputPlaceholderMobile', 'Napíš tag')
              : t('skills.tagInputPlaceholder', 'Napíš tag a stlač Enter alebo ,')
          }
          className="w-full border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-black text-gray-900 dark:text-white focus:ring-1 focus:ring-purple-300 focus:border-transparent px-3 py-2"
          aria-label={t('skills.tagInputAria', 'Vstup pre tagy')}
          maxLength={15}
        />
      </div>

      {isMobile && (
        <>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {t('skills.tagsInfoText', 'Hashtagy slúžia na lepšie vyhľadávanie vás a vašich ponúk v aplikácii.')}
          </p>
          <div className="flex justify-end mt-2">
            <button
              type="button"
              onClick={addTag}
              disabled={!canAdd}
              className="w-12 h-12 rounded-full bg-purple-500 dark:bg-purple-600 text-white shadow-lg disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:text-gray-400 dark:disabled:text-gray-500 disabled:cursor-not-allowed enabled:hover:bg-purple-600 dark:enabled:hover:bg-purple-700 transition-colors flex items-center justify-center"
              aria-label={t('skills.addTag', 'Pridať tag')}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </button>
          </div>
        </>
      )}

      {tagError && (
        <div className="mt-2 error-alert-modern text-sm py-2 px-3">{tagError}</div>
      )}
    </div>
  );
});

TagsSection.displayName = 'TagsSection';

export default TagsSection;

