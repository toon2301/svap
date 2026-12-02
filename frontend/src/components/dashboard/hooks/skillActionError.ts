import { translateApiErrorCode } from '@/lib/apiErrorTranslation';

/**
 * Text chyby z odpovede API (`response.data.error`, potom `detail`); ak chýba, vráti `fallback`.
 * Text `error` sa pri kóde `error_code` ukáže v jazyku rozhrania (nález 385, `translateApiErrorCode`).
 */

export function getSkillActionErrorMessage(error: unknown, fallback: string): string {
  const data = (
    error as {
      response?: { data?: { error?: unknown; error_code?: unknown; error_params?: unknown; detail?: unknown } };
    }
  )?.response?.data;
  if (typeof data?.error === 'string' && data.error.trim()) {
    return translateApiErrorCode(data.error_code, data.error_params) ?? data.error;
  }
  if (typeof data?.detail === 'string' && data.detail.trim()) return data.detail;
  return fallback;
}
