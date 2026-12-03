import { firstTranslatedFieldMessage, readFieldErrors, responseData } from '@/lib/apiFieldErrors';

/**
 * Text chyby pri záverečnom uložení profilu v jazyku rozhrania (nález 402, rozhodnutie R99).
 *
 * Okná úprav (meno, telefón, bio a ďalšie) len zapisujú do rozpracovanej úpravy; na server ide všetko naraz až pri
 * záverečnom uložení (`PATCH /auth/profile/`). Pri neplatných údajoch server pošle chyby po poliach (`validation_errors`,
 * rovnaký obsah má `details`) a ku každej kód v `error_codes`. Ukáže sa prvá chyba prvého poľa v poradí zo servera,
 * preložená podľa kódu (slovenčina ostáva pri texte zo servera). Ak server žiadnu chybu poľa neposlal (výpadok siete,
 * zlyhanie servera), výsledok je `fallback`.
 */
export function profileSaveErrorMessage(error: unknown, fallback: string): string {
  const data = responseData(error);
  const fields = Object.keys(readFieldErrors(data) ?? {});
  return firstTranslatedFieldMessage(data, fields) ?? fallback;
}
