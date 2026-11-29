import cs from '../../messages/cs.json';
import de from '../../messages/de.json';
import en from '../../messages/en.json';
import hu from '../../messages/hu.json';
import pl from '../../messages/pl.json';
import sk from '../../messages/sk.json';
import allowlistRaw from './allowlist.json';
import {
  TARGET_LOCALES,
  checkTranslationQuality,
  findStaleAllowlistEntries,
  flattenStrings,
  parseAllowlist,
  type Dictionary,
  type TargetLocale,
} from './checks';

/**
 * Kontrola kvality na skutočných súboroch prekladov (nález 176, krok 2): rovnaké pravidlá ako `npm run check:translation-quality`, ale v Jeste, takže
 * zlyhajú aj lokálne a v kroku „Run frontend tests“, nielen v samostatnom kroku CI. Test zároveň dokazuje, že kontrola naozaj niečo chytí: na kópii
 * skutočných prekladov vráti slovenský text do jazyka, vloží písmeno, ktoré jazyk nepoužíva, odstráni zástupný znak, pridá kľúč s bodkou a vyradí
 * výnimku zo zoznamu.
 */

type Locale = 'sk' | TargetLocale;

const MESSAGES = { sk, cs, pl, en, de, hu } as unknown as Record<Locale, Dictionary>;
const ALLOWLIST = parseAllowlist(allowlistRaw);

/** Hlboká kópia skutočných prekladov, ktorú môže test pokaziť bez dosahu na ostatné testy. */
function copyOfMessages(): Record<Locale, Dictionary> {
  return JSON.parse(JSON.stringify(MESSAGES)) as Record<Locale, Dictionary>;
}

/** Nastaví hodnotu podľa cesty rozloženej po bodkách (len pre existujúce cesty v kópii). */
function setValue(dictionary: Dictionary, path: string, value: string): void {
  const segments = path.split('.');
  const last = segments.pop() as string;
  let node = dictionary as Record<string, unknown>;
  for (const segment of segments) node = node[segment] as Record<string, unknown>;
  node[last] = value;
}

const SOURCE = flattenStrings(MESSAGES.sk);

/** Kľúč s dlhším slovenským textom, ktorý nie je medzi výnimkami (ak by ich bolo málo, test by zlyhal na prázdnom výbere). */
function keyWithTextOutsideAllowlist(locale: TargetLocale, predicate: (text: string) => boolean): string {
  const allowed = new Set(ALLOWLIST[locale] ?? []);
  const found = [...SOURCE.entries()].find(([key, text]) => !allowed.has(key) && predicate(text));
  if (!found) throw new Error(`Test nenašiel vhodný kľúč pre jazyk ${locale}`);
  return found[0];
}

describe('kontrola kvality prekladov na skutočných súboroch (nález 176)', () => {
  it('skutočné preklady prechádzajú kontrolou bez jedinej chyby', () => {
    expect(checkTranslationQuality(MESSAGES, ALLOWLIST)).toEqual([]);
  });

  it('zoznam výnimok nemá zbytočné položky (kľúč, ktorý neexistuje alebo sa už nezhoduje so slovenčinou)', () => {
    const targets = Object.fromEntries(TARGET_LOCALES.map((locale) => [locale, flattenStrings(MESSAGES[locale])])) as Record<
      TargetLocale,
      Map<string, string>
    >;

    expect(findStaleAllowlistEntries(SOURCE, targets, ALLOWLIST)).toEqual([]);
  });

  it('zoznam výnimok je zoradený a bez opakovaných kľúčov, aby sa dal kontrolovať vo zmenách', () => {
    for (const locale of TARGET_LOCALES) {
      const keys = ALLOWLIST[locale] ?? [];

      expect([...keys].sort()).toEqual(keys);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it.each(TARGET_LOCALES)('slovenský text vrátený do jazyka %s kontrola zachytí ako nepreložený', (locale) => {
    const key = keyWithTextOutsideAllowlist(locale, (text) => /^[A-Za-zÁ-ž][^{}$]{12,}$/.test(text));
    const copy = copyOfMessages();
    setValue(copy[locale], key, SOURCE.get(key) as string);

    const failures = checkTranslationQuality(copy, ALLOWLIST);

    expect(failures).toContainEqual({ rule: 'identical', locale, key });
  });

  it('vyradenie výnimky zo zoznamu sa prejaví chybou (zoznam je skutočne v platnosti)', () => {
    const [vynimka] = ALLOWLIST.cs ?? [];
    const bezVynimky = { ...ALLOWLIST, cs: (ALLOWLIST.cs ?? []).filter((key) => key !== vynimka) };

    expect(checkTranslationQuality(MESSAGES, bezVynimky)).toContainEqual({ rule: 'identical', locale: 'cs', key: vynimka });
  });

  it.each([
    ['cs', 'ľ'],
    ['pl', 'ľ'],
    ['en', 'ô'],
    ['de', 'ť'],
    ['hu', 'ä'],
  ] as const)('jazyk %s: vložené písmeno „%s“, ktoré jazyk nepoužíva, kontrola zachytí', (locale, letter) => {
    const key = keyWithTextOutsideAllowlist(locale, (text) => /^[A-Za-z][^{}$]{12,}$/.test(text));
    const copy = copyOfMessages();
    const translated = flattenStrings(copy[locale]).get(key) as string;
    setValue(copy[locale], key, `${translated} ${letter}`);

    expect(checkTranslationQuality(copy, ALLOWLIST)).toContainEqual({ rule: 'slovak-letters', locale, key });
  });

  it('odstránený zástupný znak {{count}} v preklade kontrola zachytí', () => {
    const key = 'skills.experienceYears.other';
    const copy = copyOfMessages();
    setValue(copy.de, key, 'Jahre');

    expect(checkTranslationQuality(copy, ALLOWLIST)).toContainEqual({ rule: 'placeholders', locale: 'de', key });
  });

  it('kľúč s bodkou v názve (nález 382) kontrola zachytí v slovenčine aj v inom jazyku', () => {
    const copy = copyOfMessages();
    const skills = copy.sk.skills as Record<string, unknown>;
    skills['experience.oneYear'] = '1 rok';
    (copy.pl.skills as Record<string, unknown>)['experience.oneYear'] = '1 rok';
    skills.experience = 'Prax';
    (copy.pl.skills as Record<string, unknown>).experience = 'Prax';

    const failures = checkTranslationQuality(copy, ALLOWLIST);

    expect(failures).toContainEqual({ rule: 'unreachable', locale: 'sk', key: 'skills.experience.oneYear' });
    expect(failures).toContainEqual({ rule: 'unreachable', locale: 'pl', key: 'skills.experience.oneYear' });
  });
});
