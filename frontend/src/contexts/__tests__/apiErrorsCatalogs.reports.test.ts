import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Kódy chýb nahlasovania fotiek a príspevkov (časť 5A nálezu 385) v katalógoch `apiErrors.<kód>` v šiestich jazykoch.
 * Zhodu kódov a slovenských textov so serverom kontrolujú backendové testy (`test_api_error_codes_catalogs.py`,
 * `test_api_error_codes_photo_feed_reports.py`). Tu sú pevné znenia: slovenské (rovnaké ako na serveri) a preklady, ktoré
 * čakajú na kontrolu rodenými hovorcami (nález 176); tichá zmena katalógu tak neprejde.
 */

type Katalog = { apiErrors: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);
const CUDZIE_JAZYKY = JAZYKY.filter((jazyk) => jazyk !== 'sk');

const KODY_NAHLASOVANIA = [
  'report_reason_required',
  'report_reason_too_long',
  'report_description_too_long',
  'photo_report_duplicate',
  'photo_report_not_found',
  'photo_report_own',
  'feed_post_report_duplicate',
] as const;

type Kod = (typeof KODY_NAHLASOVANIA)[number];

const SLOVENSKE_ZNENIA: Record<Kod, string> = {
  report_reason_required: 'Dôvod je povinný a nesmie byť prázdny.',
  report_reason_too_long: 'Dôvod môže mať maximálne 100 znakov.',
  report_description_too_long: 'Popis môže mať maximálne 2000 znakov.',
  photo_report_duplicate: 'Túto fotku si už nahlásil.',
  photo_report_not_found: 'Fotka nebola nájdená.',
  photo_report_own: 'Nemôžeš nahlásiť vlastnú fotku.',
  feed_post_report_duplicate: 'Tento príspevok si už nahlásil.',
};

const PREKLADY: Record<string, Record<Kod, string>> = {
  cs: {
    report_reason_required: 'Důvod je povinný a nesmí být prázdný.',
    report_reason_too_long: 'Důvod může mít maximálně 100 znaků.',
    report_description_too_long: 'Popis může mít maximálně 2000 znaků.',
    photo_report_duplicate: 'Tuto fotku jsi už nahlásil(a).',
    photo_report_not_found: 'Fotka nebyla nalezena.',
    photo_report_own: 'Nemůžeš nahlásit vlastní fotku.',
    feed_post_report_duplicate: 'Tento příspěvek jsi už nahlásil(a).',
  },
  pl: {
    report_reason_required: 'Powód jest wymagany i nie może być pusty.',
    report_reason_too_long: 'Powód może mieć maksymalnie 100 znaków.',
    report_description_too_long: 'Opis może mieć maksymalnie 2000 znaków.',
    photo_report_duplicate: 'To zdjęcie zostało już przez Ciebie zgłoszone.',
    photo_report_not_found: 'Nie znaleziono zdjęcia.',
    photo_report_own: 'Nie możesz zgłosić własnego zdjęcia.',
    feed_post_report_duplicate: 'Ten post został już przez Ciebie zgłoszony.',
  },
  en: {
    report_reason_required: "A reason is required and can't be empty.",
    report_reason_too_long: 'The reason can be at most 100 characters long.',
    report_description_too_long: 'The description can be at most 2000 characters long.',
    photo_report_duplicate: 'You have already reported this photo.',
    photo_report_not_found: 'Photo not found.',
    photo_report_own: "You can't report your own photo.",
    feed_post_report_duplicate: 'You have already reported this post.',
  },
  de: {
    report_reason_required: 'Ein Grund ist erforderlich und darf nicht leer sein.',
    report_reason_too_long: 'Der Grund darf höchstens 100 Zeichen lang sein.',
    report_description_too_long: 'Die Beschreibung darf höchstens 2000 Zeichen lang sein.',
    photo_report_duplicate: 'Du hast dieses Foto bereits gemeldet.',
    photo_report_not_found: 'Foto nicht gefunden.',
    photo_report_own: 'Du kannst dein eigenes Foto nicht melden.',
    feed_post_report_duplicate: 'Du hast diesen Beitrag bereits gemeldet.',
  },
  hu: {
    report_reason_required: 'Az ok megadása kötelező, és nem lehet üres.',
    report_reason_too_long: 'Az ok legfeljebb 100 karakter lehet.',
    report_description_too_long: 'A leírás legfeljebb 2000 karakter lehet.',
    photo_report_duplicate: 'Ezt a fotót már jelentetted.',
    photo_report_not_found: 'A fotó nem található.',
    photo_report_own: 'A saját fotódat nem jelentheted.',
    feed_post_report_duplicate: 'Ezt a bejegyzést már jelentetted.',
  },
};

describe('katalógy chybových kódov apiErrors: nahlasovanie fotiek a príspevkov (časť 5A)', () => {
  it('oblasť má 7 kódov a katalóg má spolu aspoň 159 kľúčov', () => {
    expect(KODY_NAHLASOVANIA).toHaveLength(7);
    expect(new Set(KODY_NAHLASOVANIA).size).toBe(7);
    expect(Object.keys(sk.apiErrors).length).toBeGreaterThanOrEqual(159);
  });

  it.each(JAZYKY)('jazyk %s má preklad každého kódu ako neprázdny text bez zástupných znakov', (jazyk) => {
    for (const kod of KODY_NAHLASOVANIA) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      const jeTextBezZastupnych = typeof text === 'string' && text.trim() !== '' && !/[{}]/.test(text);
      expect({ kod, jeTextBezZastupnych }).toEqual({ kod, jeTextBezZastupnych: true });
    }
  });

  it('slovenské znenia sa zhodujú s textami, ktoré posiela server', () => {
    for (const kod of KODY_NAHLASOVANIA) {
      expect({ kod, text: sk.apiErrors[kod] }).toEqual({ kod, text: SLOVENSKE_ZNENIA[kod] });
    }
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s má pevné znenie každého kódu', (jazyk) => {
    for (const kod of KODY_NAHLASOVANIA) {
      expect({ kod, text: KATALOGY[jazyk].apiErrors[kod] }).toEqual({ kod, text: PREKLADY[jazyk][kod] });
    }
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s: žiadny preklad oblasti nie je totožný so slovenčinou', (jazyk) => {
    const rovnake = KODY_NAHLASOVANIA.filter((kod) => KATALOGY[jazyk].apiErrors[kod] === sk.apiErrors[kod]);
    expect(rovnake).toEqual([]);
  });

  it.each(JAZYKY)('jazyk %s: texty fotky a príspevku sa líšia, takže sa nezamenia', (jazyk) => {
    const { apiErrors } = KATALOGY[jazyk];
    expect(apiErrors.photo_report_duplicate).not.toBe(apiErrors.feed_post_report_duplicate);
  });

  it.each(JAZYKY)(
    'jazyk %s: dôvod a popis majú rovnaké znenie ako pri nahlásení používateľa, aby sa tá istá chyba nečítala dvojako',
    (jazyk) => {
      const { apiErrors } = KATALOGY[jazyk];
      expect(apiErrors.report_reason_required).toBe(apiErrors.user_report_reason_required);
      expect(apiErrors.report_reason_too_long).toBe(apiErrors.user_report_reason_too_long);
      expect(apiErrors.report_description_too_long).toBe(apiErrors.user_report_description_too_long);
    },
  );

  it('texty o dĺžke nesú čísla, ktoré server skutočne vynucuje (100 znakov dôvodu, 2000 znakov popisu)', () => {
    for (const jazyk of JAZYKY) {
      const { apiErrors } = KATALOGY[jazyk];
      expect({ jazyk, dovod: /\b100\b/.test(apiErrors.report_reason_too_long) }).toEqual({ jazyk, dovod: true });
      expect({ jazyk, popis: /\b2000\b/.test(apiErrors.report_description_too_long) }).toEqual({ jazyk, popis: true });
    }
  });
});
