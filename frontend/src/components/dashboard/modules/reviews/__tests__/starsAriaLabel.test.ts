import cs from '../../../../../../messages/cs.json';
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { starsAriaLabel } from '../addReviewModalShared';

/**
 * Prístupný názov tlačidla hviezdičky v okne „Pridať recenziu“ (nález 176): text je v jazyku rozhrania so správnym tvarom slova podľa počtu.
 * Pred opravou bol pevne po slovensky („1 hviezdička“, inak „hviezdičky“ aj pre 5). Očakávané texty sú zapísané výslovne pre každý jazyk.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const SLOVNIKY = { sk, cs, pl, en, de, hu } as unknown as Record<Locale, Record<string, unknown>>;

/** Preklad podľa bodkovej cesty v súbore jazyka ako `t()` v `LanguageContext`; kľúč, ktorý neexistuje, vráti záložný text. */
function prekladac(locale: Locale) {
  return (key: string, fallback: string): string => {
    const hodnota = key
      .split('.')
      .reduce<unknown>(
        (uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined),
        SLOVNIKY[locale],
      );
    return typeof hodnota === 'string' ? hodnota : fallback;
  };
}

const OCAKAVANE: Record<Locale, Record<number, string>> = {
  sk: { 1: '1 hviezdička', 2: '2 hviezdičky', 3: '3 hviezdičky', 4: '4 hviezdičky', 5: '5 hviezdičiek' },
  cs: { 1: '1 hvězdička', 2: '2 hvězdičky', 3: '3 hvězdičky', 4: '4 hvězdičky', 5: '5 hvězdiček' },
  pl: { 1: '1 gwiazdka', 2: '2 gwiazdki', 3: '3 gwiazdki', 4: '4 gwiazdki', 5: '5 gwiazdek', 22: '22 gwiazdki', 12: '12 gwiazdek' },
  en: { 1: '1 star', 2: '2 stars', 5: '5 stars' },
  de: { 1: '1 Stern', 2: '2 Sterne', 5: '5 Sterne' },
  hu: { 1: '1 csillag', 2: '2 csillag', 5: '5 csillag' },
};

const PRIPADY = (Object.keys(OCAKAVANE) as Locale[]).flatMap((locale) =>
  Object.entries(OCAKAVANE[locale]).map(([pocet, text]) => [locale, Number(pocet), text] as const),
);

describe('starsAriaLabel: názov tlačidla hviezdičky v jazyku rozhrania (nález 176)', () => {
  it.each(PRIPADY)('jazyk %s: %i hviezdičiek sa ohlási ako „%s“', (locale, pocet, text) => {
    expect(starsAriaLabel(prekladac(locale), locale, pocet)).toBe(text);
  });

  it('bez prekladov použije slovenský záložný text so správnym tvarom (1 hviezdička, 2 až 4 hviezdičky, 5 hviezdičiek)', () => {
    const bez = (_key: string, fallback: string) => fallback;

    expect(starsAriaLabel(bez, 'sk', 1)).toBe('1 hviezdička');
    expect(starsAriaLabel(bez, 'sk', 4)).toBe('4 hviezdičky');
    expect(starsAriaLabel(bez, 'sk', 5)).toBe('5 hviezdičiek');
  });

  it('každý jazyk má všetky štyri tvary so zástupným znakom {{count}}', () => {
    for (const locale of Object.keys(SLOVNIKY) as Locale[]) {
      const tvary = (SLOVNIKY[locale].reviews as { starsAria: Record<string, string> }).starsAria;

      expect(Object.keys(tvary).sort()).toEqual(['few', 'many', 'one', 'other']);
      for (const text of Object.values(tvary)) expect(text).toContain('{{count}}');
    }
  });
});
