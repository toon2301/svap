import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  SOURCE_LOCALE,
  TARGET_LOCALES,
  checkTranslationQuality,
  findStaleAllowlistEntries,
  flattenStrings,
  parseAllowlist,
  type Allowlist,
  type Dictionary,
  type Failure,
  type FailureRule,
  type TargetLocale,
} from './translation-quality/checks';

/**
 * Kontrola kvality prekladov (nález 176, krok 2): `npm run check:translation-quality`.
 *
 * Dopĺňa `check:missing-translations` (len prítomnosť kľúčov). Zlyhá, ak je v cs, pl, en, de alebo hu text zhodný so `sk.json` a kľúč nie je vo
 * zozname výnimiek, ak v ňom ostalo písmeno, ktoré jazyk nepoužíva, ak sa líšia zástupné znaky alebo ak kľúč `t()` nenájde (bodka v názve).
 *
 * Zoznam výnimok `scripts/translation-quality/allowlist.json` má tvar `{ "cs": ["cesta.kluca", ...], ... }`. Pridáva sa doň len kľúč, ktorého
 * hodnota je v danom jazyku správne rovnaká ako po slovensky (značka, technický názov, prevzaté slovo) a to po kontrole rodeným hovorcom alebo
 * majiteľom. Pri novom preklade sa výnimka nepridáva: text sa preloží. Výpis obsahuje len kľúče a počty, nikdy texty.
 *
 * Kódy: 0 = bez chýb, 1 = nájdené chyby kvality, 2 = chýba alebo je pokazený súbor.
 */

const FRONTEND_DIR = process.cwd();
const MESSAGES_DIR = path.join(FRONTEND_DIR, 'messages');
const ALLOWLIST_FILE = path.join(FRONTEND_DIR, 'scripts', 'translation-quality', 'allowlist.json');
const LIST_LIMIT = 40;

const RULE_TITLES: Record<FailureRule, string> = {
  identical: 'hodnota zhodná so slovenčinou (nepreložený text alebo chýbajúca výnimka)',
  'slovak-letters': 'písmeno, ktoré jazyk nepoužíva (slovenský alebo český text)',
  placeholders: 'zástupné znaky sa líšia od slovenčiny',
  unreachable: 'kľúč, ktorý `t()` nenájde (bodka v názve kľúča alebo reťazec na ceste)',
};

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function loadMessages(): Record<typeof SOURCE_LOCALE | TargetLocale, Dictionary> {
  const locales = [SOURCE_LOCALE, ...TARGET_LOCALES] as const;
  const messages = {} as Record<typeof SOURCE_LOCALE | TargetLocale, Dictionary>;
  for (const locale of locales) {
    const file = path.join(MESSAGES_DIR, `${locale}.json`);
    if (!existsSync(file)) throw new Error(`Chýba súbor prekladov: messages/${locale}.json`);
    messages[locale] = readJson(file) as Dictionary;
  }
  return messages;
}

function loadAllowlist(): Allowlist {
  if (!existsSync(ALLOWLIST_FILE)) return {};
  return parseAllowlist(readJson(ALLOWLIST_FILE));
}

function printFailures(failures: Failure[], showAll: boolean): void {
  for (const locale of [SOURCE_LOCALE, ...TARGET_LOCALES] as const) {
    for (const rule of Object.keys(RULE_TITLES) as FailureRule[]) {
      const keys = failures.filter((f) => f.locale === locale && f.rule === rule).map((f) => f.key);
      if (keys.length === 0) continue;
      console.log(`\n[${locale}] ${RULE_TITLES[rule]}: ${keys.length}`);
      const shown = showAll ? keys : keys.slice(0, LIST_LIMIT);
      shown.forEach((key) => console.log(`  - ${key}`));
      if (shown.length < keys.length) console.log(`  … a ďalších ${keys.length - shown.length} (všetky: --all)`);
    }
  }
}

function main(): void {
  const showAll = process.argv.includes('--all');
  let messages: Record<typeof SOURCE_LOCALE | TargetLocale, Dictionary>;
  let allowlist: Allowlist;
  try {
    messages = loadMessages();
    allowlist = loadAllowlist();
  } catch (error) {
    console.error(`Kontrola kvality prekladov: ${(error as Error).message}`);
    process.exit(2);
  }

  const failures = checkTranslationQuality(messages, allowlist);
  console.log('Kontrola kvality prekladov (zdroj sk; cs, pl, en, de, hu)');
  for (const locale of [SOURCE_LOCALE, ...TARGET_LOCALES] as const) {
    const count = failures.filter((f) => f.locale === locale).length;
    console.log(`  - ${locale}: ${count === 0 ? 'bez chýb' : `${count} chýb`}`);
  }

  const targets = Object.fromEntries(TARGET_LOCALES.map((locale) => [locale, flattenStrings(messages[locale])])) as Record<
    TargetLocale,
    Map<string, string>
  >;
  const stale = findStaleAllowlistEntries(flattenStrings(messages[SOURCE_LOCALE]), targets, allowlist);
  if (stale.length > 0) {
    console.log(`\nUpozornenie: ${stale.length} výnimiek už nie je potrebných (kľúč neexistuje alebo sa už nezhoduje so slovenčinou):`);
    stale.slice(0, LIST_LIMIT).forEach(({ locale, key }) => console.log(`  - [${locale}] ${key}`));
    if (stale.length > LIST_LIMIT) console.log(`  … a ďalších ${stale.length - LIST_LIMIT}`);
  }

  if (failures.length > 0) {
    printFailures(failures, showAll);
    console.error(`\nKontrola kvality prekladov zlyhala: ${failures.length} chýb.`);
    process.exit(1);
  }
  console.log('\nKontrola kvality prekladov prešla.');
}

main();
