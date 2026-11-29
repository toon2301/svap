import sk from '../../../messages/sk.json';
import cs from '../../../messages/cs.json';
import pl from '../../../messages/pl.json';
import en from '../../../messages/en.json';
import de from '../../../messages/de.json';
import hu from '../../../messages/hu.json';

/**
 * Nález 176, kontrola vetvy K66-B (kolo 2): preklady osmich hlášok majú vo všetkých jazykoch rovnaký význam ako slovenský originál.
 *
 * České, poľské a maďarské texty týchto hlášok hovorili niečo iné než originál: namiesto popisku tlačidla „Ukladám ponuku…“ celú vetu
 * „Uloženie ponuky môže chvíľu trvať. Prosím čakajte.“, namiesto „Nahrávam fotky, môže to trvať pár sekúnd…“ vetu „môže to trvať dlhšie“,
 * a pri chybe uloženia mena chýbala výzva „Skontrolujte zadané údaje“. Anglický a nemecký preklad boli v poriadku. Maďarský text vlastnej
 * vymazanej správy („Törölte az üzenetet“) nehovoril, kto správu vymazal.
 *
 * Test nepripína presné znenie (to robia testy diakritiky), ale to, čo sa pri týchto hláškach pokazilo: počet viet, dĺžku popiskov na
 * tlačidlách a podmet v texte o vlastnom vymazaní správy.
 */

type Slovnik = Record<string, unknown>;

const JAZYKY: ReadonlyArray<readonly [string, Slovnik]> = [
  ['cs', cs],
  ['pl', pl],
  ['en', en],
  ['de', de],
  ['hu', hu],
];

const HLASKY = [
  'requests.toastRequestCancelled',
  'requests.chatProfileRedirectHint',
  'requests.loadOffersFailed',
  'skills.savingOfferLong',
  'skills.uploadingPhotosLong',
  'skills.uploadingPhotosMayTake',
  'skills.deletingPhotosLong',
  'profile.nameSaveFailed',
] as const;

/** Popisky, ktoré sa zobrazia na tlačidle alebo v stavovom pruhu počas uloženia (`SkillDescriptionModal`, `SkillsScreen`). */
const POPISKY = [
  'skills.savingOfferLong',
  'skills.uploadingPhotosLong',
  'skills.uploadingPhotosMayTake',
  'skills.deletingPhotosLong',
] as const;

/** Celé slovo bez ohľadu na diakritiku okolo neho (`\b` v JavaScripte pozná len ASCII, takže pri „Ön“ by nefungoval). */
function slovo(text: string): RegExp {
  return new RegExp(`(?<!\\p{L})${text}(?!\\p{L})`, 'u');
}

/** Značka, ktorá v texte o vlastnom vymazaní správy ukazuje na používateľa („vy ste“, „Ciebie“, „You“ …). */
const PODMET_VLASTNEJ_SPRAVY: ReadonlyArray<readonly [string, Slovnik, RegExp]> = [
  ['sk', sk, slovo('ste')],
  ['cs', cs, slovo('jste')],
  ['pl', pl, slovo('Ciebie')],
  ['en', en, slovo('You')],
  ['de', de, slovo('Sie')],
  ['hu', hu, slovo('Ön')],
];

/** Hodnota podľa cesty rozloženej po bodkách, rovnako ako ju hľadá `t()` v `LanguageContext`. */
function hodnota(slovnik: unknown, cesta: string): string {
  const najdena = cesta
    .split('.')
    .reduce<unknown>((uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined), slovnik);
  if (typeof najdena !== 'string') throw new Error(`Kľúč ${cesta} nie je text`);
  return najdena;
}

/** Počet viet: koncová bodka, výkričník alebo otáznik pred medzerou alebo koncom; tri bodky a „…“ (znak „prebieha“) vetu neukončujú. */
function pocetViet(text: string): number {
  const bezTriBodiek = text.replace(/\.{3}|…/g, '');
  return (bezTriBodiek.match(/[.!?](?:\s|$)/g) ?? []).length;
}

describe('preklady hlášok majú rovnaký význam ako slovenský originál (nález 176, K66-B)', () => {
  describe.each(JAZYKY)('jazyk %s', (_jazyk, slovnik) => {
    it.each(HLASKY)('hláška %s má rovnaký počet viet ako slovenčina', (kluc) => {
      expect(pocetViet(hodnota(slovnik, kluc))).toBe(pocetViet(hodnota(sk, kluc)));
    });

    it.each(POPISKY)('popisok %s nie je dlhší než dvojnásobok slovenského textu', (kluc) => {
      expect(hodnota(slovnik, kluc).length).toBeLessThanOrEqual(2 * hodnota(sk, kluc).length);
    });
  });

  it.each(PODMET_VLASTNEJ_SPRAVY)('text vlastnej vymazanej správy (%s) uvádza, že ju vymazal sám používateľ', (_jazyk, slovnik, podmet) => {
    const text = hodnota(slovnik, 'messages.deletedPreviewSelf');
    expect(text).toMatch(podmet);
    expect(text).not.toContain('{name}');
  });

  it.each(PODMET_VLASTNEJ_SPRAVY)('text správy vymazanej iným používateľom (%s) obsahuje jeho meno', (_jazyk, slovnik) => {
    expect(hodnota(slovnik, 'messages.deletedPreviewOther')).toContain('{name}');
  });

  it('hlášky majú päť jazykov bez opakovania a osem kľúčov bez opakovania', () => {
    expect(JAZYKY.map(([jazyk]) => jazyk)).toEqual(['cs', 'pl', 'en', 'de', 'hu']);
    expect(new Set(HLASKY).size).toBe(8);
    expect(POPISKY.every((kluc) => (HLASKY as readonly string[]).includes(kluc))).toBe(true);
  });
});
