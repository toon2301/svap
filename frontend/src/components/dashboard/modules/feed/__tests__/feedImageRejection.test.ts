import { translateImageRejection } from '../feedImageRejection';

/**
 * Preklad dôvodu zamietnutia fotky (nález 396): spracovanie fotiek ponúk ukladá dôvod po anglicky a bez prekladu by
 * ho používateľ čítal na zamietnutej fotke v každom jazyku. Neznámy text sa nikdy neukáže priamo.
 */

const PREKLADY: Record<string, string> = {
  'feed.imageRejectedContent': 'Obsah: preklad',
  'feed.imageRejectedFormat': 'Formát: preklad',
  'feed.imageRejectedProcessing': 'Spracovanie: preklad',
  'feed.imageRejectedGeneric': 'Všeobecný: preklad',
};

/** Preklad, ktorý pozná len naše kľúče; iné vráti záložný text. */
const t = (kluc: string, zaloha: string) => PREKLADY[kluc] ?? zaloha;

describe('translateImageRejection', () => {
  it.each([
    ['Image rejected by content moderation.', 'Obsah: preklad'],
    ['Invalid or unsupported image format.', 'Formát: preklad'],
  ])('anglický dôvod zo spracovania fotiek ponúk „%s“ sa preloží', (dovod, ocakavany) => {
    expect(translateImageRejection(t, dovod)).toBe(ocakavany);
  });

  it.each([
    ['image_rejected_content', 'Obsah: preklad'],
    ['image_rejected_format', 'Formát: preklad'],
    ['image_rejected_processing', 'Spracovanie: preklad'],
  ])('stabilný kód %s sa preloží', (kod, ocakavany) => {
    expect(translateImageRejection(t, kod)).toBe(ocakavany);
  });

  it.each([
    ['Obrazok bol zamietnuty kvoli nevhodnemu obsahu.', 'Obsah: preklad'],
    ['Neplatny alebo nepodporovany format obrazka.', 'Formát: preklad'],
    ['Spracovanie fotky sa nepodarilo spustit. Skus fotku nahrat znova.', 'Spracovanie: preklad'],
  ])('doterajší text bez diakritiky „%s“ sa preloží ako predtým', (dovod, ocakavany) => {
    expect(translateImageRejection(t, dovod)).toBe(ocakavany);
  });

  it('okolité medzery v dôvode nevadia', () => {
    expect(translateImageRejection(t, '  Image rejected by content moderation.  ')).toBe('Obsah: preklad');
  });

  it.each([
    ['neznámy text', 'Nejaký iný dôvod z administrácie'],
    ['anglický text s inou veľkosťou písmen', 'image rejected by content moderation.'],
    ['názov z prototypu objektu', 'constructor'],
    ['názov __proto__', '__proto__'],
    ['prázdny text', ''],
    ['null', null],
    ['undefined', undefined],
  ])('%s dá všeobecnú hlášku, nikdy surový text', (_nazov, dovod) => {
    expect(translateImageRejection(t, dovod)).toBe('Všeobecný: preklad');
  });

  it('bez prekladu kľúča ukáže záložný slovenský text', () => {
    expect(translateImageRejection((_kluc, zaloha) => zaloha, 'Image rejected by content moderation.')).toBe(
      'Táto fotka nespĺňa pravidlá obsahu.',
    );
  });
});
