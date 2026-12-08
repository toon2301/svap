import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Chybové kódy zo servera v katalógoch prekladov (nález 385, R96): `apiErrors.<kód>` v šiestich jazykoch. Kódy posiela backend
 * (`error_code`, `error_codes`); kontrola, že každý kód z backendu má preklad, je v backendových testoch
 * (`test_api_error_codes_catalogs.py`).
 */

type Katalog = { apiErrors?: Record<string, unknown> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const skKody = Object.keys(sk.apiErrors).sort();

/** Zástupný znak v preklade: `{max_mb}`. */
const ZASTUPNY_ZNAK = /\{(\w+)\}/g;

/**
 * Preklady s číslom alebo zoznamom (nález 385, 3. oblasť a časť 5B): server pošle hodnoty v `error_params` a `translateApiErrorCode`
 * ich dosadí; ak niektorá chýba, ukáže sa text zo servera, takže používateľ zástupný znak nikdy nevidí. Iný kód zástupný
 * znak nemá.
 */
const ZASTUPNE_ZNAKY_KODOV: Record<string, string[]> = {
  image_too_large: ['max_mb'],
  image_type_not_allowed: ['allowed'],
  // Nástenka (časť 5B): najväčší počet znakov a najväčší počet označených.
  feed_comment_text_too_long: ['max'],
  feed_post_text_too_long: ['max'],
  feed_tag_limit_reached: ['max'],
  // Vyhľadávanie (časť 5E): najväčší počet znakov hľadaného výrazu.
  search_query_too_long: ['max'],
  // Správy (časť 5D): najväčší počet účastníkov skupiny.
  messaging_group_limit_exceeded: ['max'],
};

/** Zástupné znaky v texte (bez zátvoriek) v abecednom poradí. */
const zastupneZnaky = (text: string) => [...text.matchAll(ZASTUPNY_ZNAK)].map((zhoda) => zhoda[1]).sort();

describe('katalógy chybových kódov apiErrors', () => {
  it('má aspoň 47 kódov z prvej oblasti (recenzie a žiadosti)', () => {
    expect(skKody.length).toBeGreaterThanOrEqual(47);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s má presne tie isté kódy ako slovenčina', (jazyk) => {
    const kody = Object.keys(KATALOGY[jazyk].apiErrors ?? {}).sort();
    expect(kody).toEqual(skKody);
  });

  it.each(skKody)('kód %s má tvar malých písmen, číslic a podčiarkovníkov', (kod) => {
    expect(kod).toMatch(/^[a-z][a-z0-9_]*$/);
  });

  it.each(Object.keys(KATALOGY))('jazyk %s: každý preklad je neprázdny text len s určenými zástupnými znakmi', (jazyk) => {
    for (const [kod, text] of Object.entries(KATALOGY[jazyk].apiErrors ?? {})) {
      expect({ kod, jazyk, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jazyk, jeText: true });
      expect({ kod, zastupne: zastupneZnaky(text as string) }).toEqual({ kod, zastupne: ZASTUPNE_ZNAKY_KODOV[kod] ?? [] });
      // Zátvorky mimo zástupného znaku by sa ukázali používateľovi.
      expect((text as string).replace(ZASTUPNY_ZNAK, '')).not.toMatch(/[{}]/);
    }
  });

  it('slovenské texty nemajú interné názvy polí a stavov (R96)', () => {
    for (const [kod, text] of Object.entries(sk.apiErrors)) {
      // Zástupný znak (`{max_mb}`) sa pred zobrazením nahradí hodnotou, preto sa tu nepočíta.
      const zobrazeny = text.replace(ZASTUPNY_ZNAK, '');
      expect({ kod, interneNazvy: /[a-z]+_[a-z_]+|\(accepted\)|\breason\b/.test(zobrazeny) }).toEqual({ kod, interneNazvy: false });
    }
  });

  it('štyri hlášky s internými názvami majú nové slovenské znenie (R96)', () => {
    expect(sk.apiErrors.review_report_reason_required).toBe('Dôvod je povinný a nesmie byť prázdny.');
    expect(sk.apiErrors.review_reply_required).toBe('Odpoveď je povinná a nesmie byť prázdna.');
    expect(sk.apiErrors.request_must_be_accepted).toBe('Ako dokončenú môžeš označiť len prijatú žiadosť.');
    expect(sk.apiErrors.request_must_be_completion_requested).toBe(
      'Dokončenie môžeš potvrdiť, až keď druhá strana označí výmenu ako dokončenú.',
    );
  });
});
