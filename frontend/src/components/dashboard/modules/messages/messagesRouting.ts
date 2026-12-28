import { carryMessagesProfileOrigin, createOriginHistoryState } from './messagesProfileOrigin';

export function parseConversationId(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseTargetUserId(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function buildMessagesUrl(
  conversationId?: number | null,
  options?: { targetUserId?: number | null },
): string {
  const normalizedId =
    typeof conversationId === 'number' && Number.isInteger(conversationId) && conversationId > 0
      ? conversationId
      : null;

  if (normalizedId) {
    return `/dashboard/messages?conversationId=${normalizedId}`;
  }

  const normalizedTargetId =
    typeof options?.targetUserId === 'number' &&
    Number.isInteger(options.targetUserId) &&
    options.targetUserId > 0
      ? options.targetUserId
      : null;

  return normalizedTargetId
    ? `/dashboard/messages?targetUserId=${normalizedTargetId}`
    : '/dashboard/messages';
}

/** Prehliadač ukazuje zoznam konverzácií: holú adresu Správ, bez konverzácie, adresáta či iných parametrov. */
function isShowingMessagesList(): boolean {
  return window.location.pathname + window.location.search === buildMessagesUrl();
}

/** Prehliadač ukazuje niektorú obrazovku Správ (zoznam aj konverzáciu), nie inú časť dashboardu. */
export function isShowingMessages(): boolean {
  const base = buildMessagesUrl();
  const { pathname } = window.location;
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Odchod z otvorenej (aj rozpísanej) konverzácie na zoznam. Jej záznam sa vtedy nahradí, aby sa na zmazanú
 * konverzáciu nedalo vrátiť krokom Späť (nález 458).
 */
function isLeavingConversationForList(url: string): boolean {
  return url === buildMessagesUrl() && isShowingMessages() && !isShowingMessagesList();
}

/**
 * Stav histórie pre záznam, ktorý `navigateMessagesUrl` zapisuje.
 *
 * Zoznam (bez konverzácie) značku pôvodu nenesie. Nahradenie záznamu konverzácie
 * (prvá správa, existujúca konverzácia) nesmie zahodiť pôvod z profilu ani zo zoznamu.
 * Nový záznam konverzácie nad zoznamom dostane značku, aby šípka späť mohla urobiť
 * skutočný krok späť na ten zoznam (nález 14). Inde (z konverzácie, z profilu) nie.
 */
function historyStateFor(url: string, isReplace: boolean) {
  if (url === buildMessagesUrl()) return null;
  if (isReplace) return carryMessagesProfileOrigin();
  return isShowingMessagesList() ? createOriginHistoryState() : null;
}

export function navigateMessagesUrl(
  conversationId?: number | null,
  options?: { targetUserId?: number | null; mode?: 'push' | 'replace' },
): string {
  const url = buildMessagesUrl(conversationId, options);

  if (typeof window !== 'undefined') {
    // Bez uvedeného režimu pribudne nový záznam, okrem odchodu z konverzácie na zoznam.
    const isReplace = options?.mode ? options.mode === 'replace' : isLeavingConversationForList(url);
    window.history[isReplace ? 'replaceState' : 'pushState'](historyStateFor(url, isReplace), '', url);
  }

  return url;
}
