import { getServerErrorText } from '@/lib/apiError';
import { firstTranslatedFieldMessage, responseData } from '@/lib/apiFieldErrors';

/**
 * Text chyby pri nahraní a odstránení fotky profilu v jazyku rozhrania (nález 385, časť 5L, rozhodnutie R114).
 *
 * Fotka sa nahráva aj odstraňuje cez `PATCH /auth/profile/` (pole `avatar`). Poradie zdrojov textu:
 * 1. prázdne telo požiadavky (chyba iOS/WebKit, kód `empty_avatar_upload`) má vlastný preložený text `emptyUpload`,
 * 2. chyba poľa `avatar` preložená podľa kódu (`image_too_large` s najväčšou veľkosťou, `image_type_not_allowed` so
 *    zoznamom prípon, `image_invalid_content` a ďalšie); kód bez prekladu ukáže text zo servera,
 * 3. celková chyba servera (`error`) preložená podľa `error_code`, napríklad obmedzenie počtu požiadaviek,
 * 4. `fallback`: výpadok siete, odpoveď brány bez textu alebo chyba kódu. Správu výnimky (technickú anglickú vetu
 *    knižnice axios alebo prehliadača) funkcia nikdy neukáže.
 */
export function profilePhotoErrorMessage(
  error: unknown,
  { fallback, emptyUpload }: { fallback: string; emptyUpload?: string },
): string {
  const data = responseData(error);
  if (emptyUpload !== undefined && data?.code === 'empty_avatar_upload') return emptyUpload;
  return firstTranslatedFieldMessage(data, ['avatar']) ?? getServerErrorText(error) ?? fallback;
}
