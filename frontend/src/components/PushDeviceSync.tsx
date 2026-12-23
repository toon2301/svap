'use client';

import { useEffect } from 'react';

import { startPushDeviceSync } from '@/components/dashboard/modules/notifications/pushDeviceRegistration';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Po prihlásení a po štarte aplikácie znova zaregistruje push odber zariadenia, ktoré si účet aktivoval (nález 459),
 * aj bez návštevy Nastavení. Nič nevykresľuje.
 */
export default function PushDeviceSync() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      return;
    }
    return startPushDeviceSync(userId);
  }, [userId]);

  return null;
}
