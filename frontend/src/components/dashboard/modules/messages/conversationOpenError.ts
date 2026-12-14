import { getMessagingErrorMessage } from './messagingApi';

/** Pri potvrdenej nedostupnosti pri otvorení zjednotí oznámenie s neutrálnou trvalou vetou (nález 424). */
export function getConversationOpenErrorMessage(
  error: unknown,
  options: Parameters<typeof getMessagingErrorMessage>[1],
  unavailable: boolean,
): string {
  return unavailable
    ? options.unavailableFallback || options.fallback
    : getMessagingErrorMessage(error, options);
}
