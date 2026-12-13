'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { openConversation } from './messagingApi';

type Entry = { readers: number; request?: ReturnType<typeof openConversation> };
const Requests = createContext<Map<number, Entry> | null | undefined>(undefined);

export function DraftConversationRequests({ ownerId, children }: { ownerId: number | null; children: ReactNode }) {
  const requests = useMemo(() => ownerId == null ? null : new Map<number, Entry>(), [ownerId]);
  return <Requests.Provider value={requests}>{children}</Requests.Provider>;
}

/** Hlavička aj neskôr pripojený detail dostanú tú istú odpoveď počas otvorenia príjemcu. */
export function useDraftConversationRequest(targetId: number | null) {
  const requests = useContext(Requests);
  useEffect(() => {
    if (!requests || targetId == null) return;
    const entry = requests.get(targetId) ?? { readers: 0 };
    entry.readers++;
    requests.set(targetId, entry);
    return () => {
      entry.readers--;
      if (entry.readers === 0) requests.delete(targetId);
    };
  }, [requests, targetId]);

  const open = useCallback((id: number) => {
    const entry = requests?.get(id);
    if (!entry) return openConversation(id);
    entry.request ??= openConversation(id);
    return entry.request;
  }, [requests]);
  return requests === null ? null : open;
}
