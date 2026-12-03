/**
 * Kontrola mena ešte pred zápisom do rozpracovanej úpravy profilu (nález 403, rozhodnutie R100).
 *
 * Okno Meno na mobile aj pole mena na počítači zapisujú meno len do konceptu a server ho overí až pri záverečnom
 * uložení. Server pritom odmietne meno aj priezvisko, ktoré má po orezaní menej ako 2 znaky
 * (`NameValidator.validate_name`, kód `name_too_short`). Rovnaké pravidlo sa preto skontroluje už pri potvrdení mena,
 * aby používateľ nevidel meno „A“ ako prijaté a chybu zistil až pri záverečnom uložení.
 */

/** Najmenší počet znakov mena a priezviska; rovnaký ako na serveri. */
export const MIN_NAME_LENGTH = 2;

/** Dĺžka sa počíta ako na serveri (Python `len`): podľa kódových bodov, nie podľa dvojíc UTF-16. */
function nameLength(value: string): number {
  return Array.from(value).length;
}

/**
 * Vráti `true`, ak je zadané meno príliš krátke.
 *
 * Osobný účet: hodnota sa delí rovnako ako v okne Meno a v poli mena na počítači (priezvisko je posledné slovo, meno
 * je zvyšok) a každá zadaná časť musí mať aspoň 2 znaky. Firemný účet: kontroluje sa celý názov, lebo sa pri uložení
 * posiela aj ako `first_name`. Prázdna hodnota nie je „príliš krátka“, jej spracovanie sa tu nemení.
 */
export function isFullNameTooShort(value: string, accountType: 'personal' | 'business'): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (accountType === 'business') return nameLength(trimmed) < MIN_NAME_LENGTH;

  const parts = trimmed.split(/\s+/).filter(Boolean);
  const lastName = parts.length > 1 ? parts[parts.length - 1] : '';
  const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0];
  return nameLength(firstName) < MIN_NAME_LENGTH || (lastName !== '' && nameLength(lastName) < MIN_NAME_LENGTH);
}
