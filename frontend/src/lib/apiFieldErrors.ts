/**
 * Chyby polí z odpovede servera s prekladom podľa kódu (nález 385, 2. oblasť: prihlásenie a registrácia).
 *
 * Server posiela pri neplatných údajoch obálku `{ error, error_code, validation_errors, details, error_codes }`:
 * `validation_errors` (rovnaký obsah má `details`) je slovník `pole -> zoznam textov`, chyby bez poľa sú pod
 * `non_field_errors` a `error_codes` má rovnakú štruktúru so zoznamami kódov v rovnakom poradí ako texty.
 *
 * Funkcie tu vrátia text chyby v jazyku rozhrania, ak je pre kód preklad (`translateApiErrorCode`), inak text zo servera
 * bez zmeny. Slovenčina ostáva pri texte zo servera. Nič z odpovede sa nevypisuje.
 *
 * Text s číslom alebo zoznamom (4. oblasť: fotka avatara pri uložení profilu) má pri poli hodnoty v `error_field_params`:
 * `{ avatar: [{ max_mb: 5 }] }`, v rovnakom poradí ako `error_codes`; chyba bez parametrov tam má `null`.
 */
import { translateApiErrorCode } from './apiErrorTranslation';

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as UnknownRecord) : undefined;
}

/** Telo chybovej odpovede axiosu (`error.response.data`) alebo `undefined`. */
export function responseData(error: unknown): UnknownRecord | undefined {
  return asRecord(asRecord(asRecord(error)?.response)?.data);
}

/** Chyby polí z odpovede: `validation_errors`, inak `details`, ak je to slovník (zoznam v `details` nie je chyba poľa). */
export function readFieldErrors(data: unknown): UnknownRecord | undefined {
  const body = asRecord(data);
  return asRecord(body?.validation_errors) ?? asRecord(body?.details);
}

/** Kód chyby na `index`-tom mieste zoznamu kódov daného poľa z `error_codes`, ak ho server poslal. */
export function fieldErrorCode(data: unknown, field: string, index: number): string | undefined {
  const codes = asRecord(asRecord(data)?.error_codes)?.[field];
  const code = Array.isArray(codes) ? codes[index] : undefined;
  return typeof code === 'string' ? code : undefined;
}

/** Parametre textu chyby poľa pre dosadenie do prekladu (`error_field_params[pole][index]`), ak ich server poslal. */
export function fieldErrorParams(data: unknown, field: string, index: number): unknown {
  const params = asRecord(asRecord(data)?.error_field_params)?.[field];
  return Array.isArray(params) ? params[index] : undefined;
}

/** Polia profilu s adresou (web, ďalšie weby a sociálne siete): server ich overuje poľom `URLField` s limitom 200 znakov. */
const URL_FIELDS: readonly string[] = ['website', 'additional_websites', 'linkedin', 'facebook', 'instagram', 'youtube'];

/** Pole e-mailu, ktoré pri neplatnom alebo príliš dlhom vstupe dostane od servera všeobecný kód DRF (nie len `contact_email`
 * z profilu, ale aj registrácia: `UserRegistrationSerializer.email` je `EmailField` a vlastný kód `email_invalid`,
 * resp. `email_too_long` nastaví až `validate_email`, PO vlastnej validácii DRF, takže vstup, ktorý DRF odmietne skôr
 * – zle tvarovaná adresa, ktorú prepustí len voľnejší klientský regex, alebo adresa dlhšia než 254 znakov bez limitu
 * na vstupe – dostane bez tejto zmeny všeobecný kód; nález 385, zvyšok 5N). */
const EMAIL_FIELDS: readonly string[] = ['contact_email', 'email'];

/**
 * Konkrétny kód chyby poľa. Server posiela pri neplatnej adrese a e-maile a pri dlhej adrese všeobecné kódy poľa DRF
 * (`invalid`, `max_length`), ktorým sa kód sám nevie priradiť k poľu, preto pre ne katalóg `apiErrors` nemá preklad
 * a v inom jazyku než slovenčina by ostal text zo servera (audit K74; e-mail doplnený v K82). Tu sa podľa poľa zmenia
 * na kód, ktorý preklad má; iný kód alebo pole ostáva bez zmeny.
 */
function specificFieldCode(field: string, code: string | undefined): string | undefined {
  if (code === 'invalid') {
    if (EMAIL_FIELDS.includes(field)) return 'email_invalid';
    if (URL_FIELDS.includes(field)) return 'url_invalid';
  }
  if (code === 'max_length') {
    if (URL_FIELDS.includes(field)) return 'url_too_long';
    if (EMAIL_FIELDS.includes(field)) return 'email_too_long';
  }
  return code;
}

/** Chyby položiek zoznamu DRF. Text a kód patria tej istej položke aj pri vynechaných indexoch. */
export function indexedFieldMessages(data: unknown, field: string): { index: number; message: string }[] {
  const errors = asRecord(readFieldErrors(data)?.[field]);
  const codes = asRecord(asRecord(data)?.error_codes)?.[field];
  const byIndex = asRecord(codes);
  const messages: { index: number; message: string }[] = [];
  for (const [key, items] of Object.entries(errors ?? {})) {
    if (!/^(0|[1-9]\d*)$/.test(key) || !Array.isArray(items)) continue;
    const itemCodes = byIndex?.[key];
    items.forEach((text, position) => {
      if (typeof text !== 'string' || !text.trim()) return;
      const code = Array.isArray(itemCodes) ? itemCodes[position] : undefined;
      const translated = translateApiErrorCode(specificFieldCode(field, typeof code === 'string' ? code : undefined));
      messages.push({ index: Number(key), message: translated ?? text });
    });
  }
  return messages;
}

/**
 * Texty chýb jedného poľa v jazyku rozhrania (v poradí zo servera). Prázdne alebo nepísané hodnoty sa vynechajú;
 * pole bez chyby dá prázdny zoznam.
 */
export function translatedFieldMessages(data: unknown, field: string): string[] {
  const list = readFieldErrors(data)?.[field];
  if (asRecord(list)) return indexedFieldMessages(data, field).map(({ message }) => message);
  const items = Array.isArray(list) ? list : typeof list === 'string' ? [list] : [];
  const messages: string[] = [];
  items.forEach((item, index) => {
    if (typeof item !== 'string' || item.trim() === '') return;
    messages.push(
      translateApiErrorCode(
        specificFieldCode(field, fieldErrorCode(data, field, index)),
        fieldErrorParams(data, field, index),
      ) ?? item,
    );
  });
  return messages;
}

/**
 * Prvá chyba spomedzi polí `fields` v jazyku rozhrania: text prvej chyby prvého poľa v zadanom poradí, ktoré nejakú má.
 * Používajú ju okná profilu, ktoré ukladajú jedno alebo dve polia a ukážu jedno hlásenie. Bez chyby v týchto poliach
 * je výsledok `undefined` a volajúci použije celkové hlásenie (`getApiErrorMessage`).
 */
export function firstTranslatedFieldMessage(data: unknown, fields: readonly string[]): string | undefined {
  for (const field of fields) {
    const [first] = translatedFieldMessages(data, field);
    if (first !== undefined) return first;
  }
  return undefined;
}

/**
 * Texty zo zoznamu `details` (reset hesla posiela dôvody zamietnutia ako zoznam textov) preložené podľa kódov
 * `error_codes[pole]` v rovnakom poradí; pole `details` v tvare slovníka alebo bez zoznamu dá prázdny zoznam.
 */
export function translatedDetailMessages(data: unknown, field: string): string[] {
  const list = asRecord(data)?.details;
  if (!Array.isArray(list)) return [];
  const messages: string[] = [];
  list.forEach((item, index) => {
    if (typeof item !== 'string' || item.trim() === '') return;
    messages.push(translateApiErrorCode(fieldErrorCode(data, field, index)) ?? item);
  });
  return messages;
}

/** Text celkovej chyby (`error`) v jazyku rozhrania; bez `error` je to `undefined`. */
export function translatedErrorText(data: unknown): string | undefined {
  const body = asRecord(data);
  const text = body?.error;
  if (typeof text !== 'string' || text.trim() === '') return undefined;
  return translateApiErrorCode(body?.error_code) ?? text;
}
