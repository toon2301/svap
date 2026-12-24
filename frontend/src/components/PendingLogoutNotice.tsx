'use client';

import { useEffect } from 'react';
import toast from 'react-hot-toast';

import { useLanguage } from '@/contexts/LanguageContext';
import { LOGOUT_DEFERRED_EVENT } from '@/lib/pendingLogout';

/** Po odhlásení bez odpovede servera povie, že sa dokončí po obnovení pripojenia (nález 466, R156 A). */
export function PendingLogoutNotice(): null {
  const { t } = useLanguage();

  useEffect(() => {
    const show = () => {
      toast(t('auth.logoutDeferred'), { id: 'logout-deferred' });
    };
    window.addEventListener(LOGOUT_DEFERRED_EVENT, show);
    return () => window.removeEventListener(LOGOUT_DEFERRED_EVENT, show);
  }, [t]);

  return null;
}
