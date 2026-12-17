export interface ProfileInitialsSource {
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  user_type?: string | null;
  email?: string | null;
}

function clean(value?: string | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Pravidlo písmen avatara bez fotky: meno a priezvisko dajú ich prvé písmená, samotné meno prvé dve písmená
 * prvého slova a samotné priezvisko jeho prvé písmeno. Bez mena aj priezviska vráti `null`.
 */
function initialsFromNames(firstName: string, lastName: string): string | null {
  if (firstName && lastName) return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  if (firstName) {
    const base = firstName.split(/\s+/).filter(Boolean)[0] || firstName;
    return base.slice(0, 2).toUpperCase();
  }
  if (lastName) return lastName.charAt(0).toUpperCase();
  return null;
}

/**
 * Iniciály avatara bez fotky podľa zobrazovaného mena (nález 442).
 *
 * Firma s názvom ich berie z `company_name`: pri premenovaní firmy rozhranie posiela len `company_name`,
 * takže `first_name` firmy ostáva pôvodný názov a iniciály z neho by nezodpovedali zobrazenému názvu.
 * Osoba a staršia firma bez `company_name` používajú meno a priezvisko ako doteraz. Bez mena sa použije prvé
 * písmeno e-mailu, inak `U`.
 */
export function getProfileInitials(user: ProfileInitialsSource): string {
  const companyName = clean(user.company_name);
  const isCompany = clean(user.user_type) === 'company';
  const fromNames =
    isCompany && companyName
      ? initialsFromNames(companyName, '')
      : initialsFromNames(clean(user.first_name), clean(user.last_name));
  return fromNames ?? (user.email?.charAt(0).toUpperCase() || 'U');
}
