/**
 * Rozpozná technickú odpoveď ochrany CSRF bez zmeny významu ostatných zákazov 403 (nález 425).
 * Serverové kódy majú prednosť; neznámy alebo prázdny zákaz sa nepovažuje automaticky za CSRF.
 */
export function isMessagingCsrfError(error: unknown): boolean {
  const response = (error as { response?: { status?: unknown; data?: unknown } } | null)?.response;
  if (response?.status !== 403) return false;
  const data = response.data;
  const isCsrfText = (text: unknown) => typeof text === 'string' && (
    /^\s*CSRF(?:\s+token\s+missing|\s+Failed:|\s+verification\s+failed)/i.test(text)
    // „verifikázia“ je presné znenie slovenského prekladu v pripnutom Django 5.2.18.
    || (/<(?:!doctype|html)\b/i.test(text) && /CSRF (?:verification failed|verifikázia zlyhala)/i.test(text))
  );
  if (typeof data === 'string') return isCsrfText(data);
  if (!data || typeof data !== 'object') return false;
  const body = data as { code?: unknown; error_code?: unknown; detail?: unknown; error?: unknown; message?: unknown };
  if (body.code || body.error_code) return false;
  return [body.detail, body.error, body.message].some(isCsrfText);
}
