import { skillsCategories } from '@/constants/skillsCategories';
import { offerCategoryLabel, offerSubcategoryLabel } from '../shared/offerCatalogLabels';

/**
 * Hľadanie podľa preloženého názvu kategórie a podkategórie (nález 386, rozhodnutie R90, možnosť A).
 *
 * Ponuka nesie uložený názov z katalógu `skillsCategories` (slovenský identifikátor) a server hľadá len v ňom. Používateľ s iným
 * jazykom rozhrania však vidí preložený názov („Loyalty programs“), takže by ho po jeho zadaní nenašiel. Pomocník preto z hľadaného
 * textu nájde názvy katalógu, ktorých preklad v jazyku rozhrania hľadaný text obsahuje, a vráti ich ULOŽENÉ tvary (aj tam, kde sa
 * uložený názov líši od zobrazeného slovenského, napr. „Věrnostné programy“). Frontend ich pošle v parametri `catalog_names`
 * a server ich porovná presne a len s poľami `category` a `subcategory`.
 *
 * Prečo osobitný parameter a nie pripojenie názvov k hľadanému textu: server text rozdelí na slová a každé hľadá ako alternatívu
 * aj v popisoch ponúk a medzi používateľmi, takže slovo „programy“ alebo spojka „a“ z názvu by priniesli nesúvisiace výsledky.
 *
 * Pravidlá, ktoré obmedzujú nerelevantné výsledky:
 * - slovenské rozhranie nedoplňuje nič (zobrazený názov je slovenský a server ho nájde sám),
 * - hľadaný text musí mať aspoň `MIN_CATALOG_QUERY_LENGTH` znaky,
 * - každé zadané slovo musí byť ZAČIATKOM niektorého slova v preloženom názve („loy“ nájde „Loyalty programs“, ale nie „Employee“),
 * - pri viacerých slovách (oddelených medzerou, čiarkou alebo pomlčkou) musí každé slovo sedieť v tom istom preloženom názve,
 *   v ľubovoľnom poradí (nie ako alternatíva, ako to robí server pre text ponúk),
 * - porovnáva sa bez diakritiky a bez ohľadu na veľkosť písmen,
 * - ak názvov vyjde viac než `MAX_CATALOG_SEARCH_NAMES`, výraz je príliš všeobecný a nedoplní sa nič (hľadá sa ako doteraz).
 */

/** Funkcia prekladu z `useLanguage()`. */
type Translate = (key: string, fallback: string) => string;

/** Uložený názov, ktorý sa pošle serveru, a slová jeho prekladu v jazyku rozhrania (bez diakritiky, malými písmenami). */
type CatalogEntry = { stored: string; words: string[] };

/** Najmenší počet písmen a číslic v hľadanom texte, od ktorého sa názvy katalógu dopĺňajú. */
export const MIN_CATALOG_QUERY_LENGTH = 3;

/** Najviac uložených názvov v jednom dopyte; rovnaká hranica je na serveri (`MAX_CATALOG_SEARCH_NAMES`). */
export const MAX_CATALOG_SEARCH_NAMES = 60;

const SPECIAL_LETTERS: Record<string, string> = {
  ł: 'l', đ: 'd', ø: 'o', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i',
};

/** Text na porovnanie: malé písmená, bez diakritiky (aj bez poľského „ł“ či nemeckého „ß“). */
export function foldSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[łđøßæœı]/g, (letter) => SPECIAL_LETTERS[letter] ?? letter);
}

/** Slová zjednodušeného textu: súvislé skupiny písmen a číslic (medzera, čiarka, pomlčka či zátvorka slová oddelia). */
function searchWords(folded: string): string[] {
  return folded.split(/[^a-z0-9]+/).filter(Boolean);
}

const entriesByTranslate = new WeakMap<Translate, CatalogEntry[]>();

/** Všetky kategórie a podkategórie katalógu v jazyku daného prekladu (počíta sa raz pre jednu funkciu prekladu). */
function catalogEntries(t: Translate): CatalogEntry[] {
  const cached = entriesByTranslate.get(t);
  if (cached) return cached;
  const entries: CatalogEntry[] = [];
  for (const [category, subcategories] of Object.entries(skillsCategories)) {
    entries.push({ stored: category, words: searchWords(foldSearchText(offerCategoryLabel(t, category))) });
    for (const subcategory of subcategories) {
      entries.push({
        stored: subcategory,
        words: searchWords(foldSearchText(offerSubcategoryLabel(t, category, subcategory))),
      });
    }
  }
  entriesByTranslate.set(t, entries);
  return entries;
}

/**
 * Uložené názvy kategórií a podkategórií, ktorých preklad v jazyku rozhrania obsahuje každé slovo hľadaného textu ako začiatok
 * niektorého svojho slova. Pre slovenské alebo neznáme rozhranie, príliš krátky text alebo príliš všeobecný výraz vráti prázdne pole.
 */
export function findCatalogSearchNames(query: string, t: Translate, locale?: string): string[] {
  if (!locale || locale === 'sk') return [];
  const words = searchWords(foldSearchText(query));
  if (words.join('').length < MIN_CATALOG_QUERY_LENGTH) return [];
  const names = new Set<string>();
  for (const entry of catalogEntries(t)) {
    if (words.every((word) => entry.words.some((entryWord) => entryWord.startsWith(word)))) names.add(entry.stored);
  }
  return names.size > MAX_CATALOG_SEARCH_NAMES ? [] : [...names];
}
