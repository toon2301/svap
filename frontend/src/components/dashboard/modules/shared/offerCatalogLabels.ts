import { slugifyLabel } from '../profile/profileOffersTypes';

/**
 * Názvy kategórie a podkategórie ponuky na zobrazenie (nález 384).
 *
 * Ponuka, žiadosť aj výsledok hľadania nesú uložený názov tak, ako ho používateľ vybral z katalógu `skillsCategories`
 * (slovenský identifikátor). Preklad do jazyka rozhrania je v katalógu `skillsCatalog` pod kľúčom z názvov bez
 * diakritiky (rovnako ako pri kartách v profile). Ak preklad chýba alebo nie je známa kategória, ostane uložený text,
 * takže sa nikdy nezobrazí prázdne pole ani surový kľúč. Do dát ani do porovnávania sa preložený názov nedostáva.
 */

/** Funkcia prekladu z `useLanguage()`: pri chýbajúcom kľúči vráti záložný text, ktorý jej pomocník vždy odovzdá. */
type Translate = (key: string, fallback: string) => string;

function cleaned(value?: string | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Názov kategórie ponuky v jazyku rozhrania; bez prekladu uložený text, bez kategórie prázdny text. */
export function offerCategoryLabel(t: Translate, category?: string | null): string {
  const stored = cleaned(category);
  const slug = slugifyLabel(stored);
  if (!slug) return stored;
  return t(`skillsCatalog.categories.${slug}`, stored);
}

/**
 * Názov podkategórie ponuky v jazyku rozhrania. Kľúč prekladu potrebuje aj kategóriu, preto sa odovzdáva spolu s ňou;
 * bez kategórie alebo bez prekladu ostane uložený text, bez podkategórie prázdny text.
 */
export function offerSubcategoryLabel(
  t: Translate,
  category?: string | null,
  subcategory?: string | null,
): string {
  const stored = cleaned(subcategory);
  if (!stored) return '';
  const storedCategory = cleaned(category);
  // Výber celej kategórie bez podkategórie ukladá názov kategórie aj do podkategórie.
  if (stored === storedCategory) return offerCategoryLabel(t, storedCategory);
  const categorySlug = slugifyLabel(storedCategory);
  const subcategorySlug = slugifyLabel(stored);
  if (!categorySlug || !subcategorySlug) return stored;
  return t(`skillsCatalog.subcategories.${categorySlug}.${subcategorySlug}`, stored);
}

/** Názov ponuky na zobrazenie: podkategória, a ak chýba, kategória; inak prázdny text. */
export function offerTitleLabel(
  t: Translate,
  category?: string | null,
  subcategory?: string | null,
): string {
  return offerSubcategoryLabel(t, category, subcategory) || offerCategoryLabel(t, category);
}
