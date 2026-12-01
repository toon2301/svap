/**
 * Preklad chýb z nahlasovacích endpointov.
 *
 * Backend vracia stabilný `code` a k nemu technický `error` text – preklad je
 * na FE, rovnaký vzor ako `translatePortfolioApiError`. Bez toho by sa
 * používateľovi zobrazila hláška v jazyku servera, nie appky.
 */

import { translateApiErrorCode } from './apiErrorTranslation';

type Translator = (key: string, fallback: string) => string;

const CODE_KEYS: Record<string, { key: string; fallback: string }> = {
  description_required: {
    key: 'reports.descriptionRequired',
    fallback: 'Pri dôvode „iné" je popis povinný.',
  },
};

type ReportErrorData = { code?: string; error?: string; error_code?: unknown };

function apiErrorData(error: unknown): ReportErrorData | undefined {
  return (error as { response?: { data?: ReportErrorData } })?.response?.data;
}

export function translateReportError(
  t: Translator,
  error: unknown,
  fallback: string,
): string {
  const data = apiErrorData(error);
  const entry = data?.code ? CODE_KEYS[data.code] : undefined;
  if (entry) return t(entry.key, entry.fallback);
  // Kód z nálezu 385 (`error_code`, napr. `review_report_own`) má preklad v `apiErrors.*`; inak text zo servera.
  const translated = data?.error ? translateApiErrorCode(data.error_code) : undefined;
  return translated ?? (data?.error || fallback);
}
