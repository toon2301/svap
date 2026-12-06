/**
 * Kontrola mena ešte pred zápisom do rozpracovanej úpravy profilu (nález 403, rozhodnutie R100).
 *
 * Okno Meno na mobile aj pole mena na počítači zapisujú meno len do konceptu a server ho overí až pri záverečnom
 * uložení. Server odmietne meno, ktoré má po orezaní menej ako 2 znaky (`validate_person_name`, kód `name_too_short`),
 * kým priezvisko smie mať aj jeden znak (rozhodnutie R105, nález 408: napríklad „Jana B“). Rovnaké pravidlo sa preto
 * skontroluje už pri potvrdení mena, aby používateľ nevidel meno „A“ ako prijaté a chybu zistil až pri záverečnom
 * uložení, a priezvisko z jedného písmena sa neodmietalo ani na mobile, ani na počítači.
 */

/** Najmenší počet znakov mena a názvu firmy; rovnaký ako na serveri (priezvisko nemá dolnú hranicu, stačí 1 znak). */
export const MIN_NAME_LENGTH = 2;

/**
 * Dĺžka sa počíta ako na serveri (Python `len` po zložení na NFC): podľa kódových bodov, nie podľa dvojíc UTF-16,
 * a rozložená diakritika (písmeno + kombinujúce znamienko, napríklad z kopírovania) sa berie ako jedno písmeno
 * (nález 409). Server meno pred kontrolou tiež zloží na NFC, takže počty znakov sa zhodujú.
 */
function nameLength(value: string): number {
  return Array.from(value.normalize('NFC')).length;
}

/**
 * Vráti `true`, ak je zadané meno príliš krátke.
 *
 * Osobný účet: hodnota sa delí rovnako ako v okne Meno a v poli mena na počítači (priezvisko je posledné slovo, meno
 * je zvyšok) a kontroluje sa len meno: musí mať aspoň 2 znaky. Priezvisko (posledné slovo) sa nekontroluje, smie mať aj
 * jeden znak. Slovo, ktoré je samo, sa berie ako meno. Firemný účet: kontroluje sa celý názov, lebo sa pri uložení
 * posiela aj ako `first_name`. Prázdna hodnota nie je „príliš krátka“, jej spracovanie sa tu nemení.
 */
export function isFullNameTooShort(value: string, accountType: 'personal' | 'business'): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (accountType === 'business') return nameLength(trimmed) < MIN_NAME_LENGTH;

  const parts = trimmed.split(/\s+/).filter(Boolean);
  const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0];
  return nameLength(firstName) < MIN_NAME_LENGTH;
}
