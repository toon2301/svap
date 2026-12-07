import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Kódy chýb Nástenky (časť 5B nálezu 385): príspevky, komentáre, úpravy, označenia a zdieľanie v katalógoch
 * `apiErrors.<kód>` v šiestich jazykoch. Zhodu kódov a slovenských textov so serverom kontrolujú backendové testy
 * (`test_api_error_codes_catalogs.py`, `test_api_error_codes_feed*.py`). Tu sú pevné znenia: slovenské (rovnaké ako na
 * serveri) a preklady, ktoré čakajú na kontrolu rodenými hovorcami (nález 176); tichá zmena katalógu tak neprejde.
 */

type Katalog = { apiErrors: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);
const CUDZIE_JAZYKY = JAZYKY.filter((jazyk) => jazyk !== 'sk');

const KODY_NASTENKY = [
  'feed_login_required',
  'feed_post_not_found',
  'feed_comment_not_found',
  'feed_tag_not_found',
  'feed_post_delete_forbidden',
  'feed_comment_delete_forbidden',
  'feed_post_edit_forbidden',
  'feed_comment_edit_forbidden',
  'feed_comment_text_required',
  'feed_reply_parent_invalid',
  'feed_reply_parent_missing',
  'feed_reply_depth_exceeded',
  'feed_reply_anchor_invalid',
  'feed_reply_anchor_missing',
  'feed_comment_text_too_long',
  'feed_post_text_too_long',
  'feed_caption_required',
  'feed_cannot_remove_last_content',
  'feed_invalid_post_type',
  'feed_multiple_shared_sources',
  'feed_free_post_cannot_share',
  'feed_shared_source_required',
  'feed_shared_source_missing',
  'feed_invalid_tagged_user_ids',
  'feed_tag_blocked',
  'feed_tag_limit_reached',
] as const;

type KodNastenky = (typeof KODY_NASTENKY)[number];

/** Kódy, ktorých text nesie číslo zo servera (`error_params.max`): najviac znakov a najviac označených. */
const KODY_SO_ZNAKOM_MAX: readonly KodNastenky[] = [
  'feed_comment_text_too_long',
  'feed_post_text_too_long',
  'feed_tag_limit_reached',
];

/** Slovenské znenia, rovnaké ako na serveri (zástupný znak `{max}` server pred odoslaním dosadí). */
const SLOVENSKE_ZNENIA: Record<KodNastenky, string> = {
  feed_login_required: 'Prihlásenie je povinné.',
  feed_post_not_found: 'Príspevok nebol nájdený.',
  feed_comment_not_found: 'Komentár nebol nájdený.',
  feed_tag_not_found: 'Označenie nebolo nájdené.',
  feed_post_delete_forbidden: 'Na zmazanie príspevku nemáš oprávnenie.',
  feed_comment_delete_forbidden: 'Na zmazanie komentára nemáš oprávnenie.',
  feed_post_edit_forbidden: 'Na úpravu príspevku nemáš oprávnenie.',
  feed_comment_edit_forbidden: 'Na úpravu komentára nemáš oprávnenie.',
  feed_comment_text_required: 'Komentár nesmie byť prázdny.',
  feed_reply_parent_invalid: 'Neplatný komentár na odpoveď.',
  feed_reply_parent_missing: 'Komentár, na ktorý odpovedáš, neexistuje.',
  feed_reply_depth_exceeded: 'Na odpoveď sa už odpovedať nedá.',
  feed_reply_anchor_invalid: 'Neplatný odkaz na ďalšie odpovede.',
  feed_reply_anchor_missing: 'Odkaz na ďalšie odpovede nebol nájdený.',
  feed_comment_text_too_long: 'Komentár môže mať najviac {max} znakov.',
  feed_post_text_too_long: 'Text príspevku môže mať najviac {max} znakov.',
  feed_caption_required: 'Voľný príspevok musí mať text alebo fotku.',
  feed_cannot_remove_last_content: 'Príspevok nesmie ostať bez textu aj bez fotky.',
  feed_invalid_post_type: 'Neplatný typ príspevku.',
  feed_multiple_shared_sources: 'Zdieľať možno len jeden zdroj naraz.',
  feed_free_post_cannot_share: 'Voľný príspevok nemôže zdieľať obsah.',
  feed_shared_source_required: 'Chýba zdieľaný obsah.',
  feed_shared_source_missing: 'Zdieľaný obsah nie je dostupný.',
  feed_invalid_tagged_user_ids: 'Zoznam označených používateľov nie je platný.',
  feed_tag_blocked: 'Tohto používateľa nemožno označiť kvôli blokovaniu medzi vami.',
  feed_tag_limit_reached: 'V jednom príspevku možno označiť najviac {max} používateľov.',
};

/** Preklady čakajúce na kontrolu rodenými hovorcami (nález 176). */
const PREKLADY: Record<string, Record<KodNastenky, string>> = {
  cs: {
    feed_login_required: 'Přihlášení je povinné.',
    feed_post_not_found: 'Příspěvek nebyl nalezen.',
    feed_comment_not_found: 'Komentář nebyl nalezen.',
    feed_tag_not_found: 'Označení nebylo nalezeno.',
    feed_post_delete_forbidden: 'Nemáš oprávnění smazat tento příspěvek.',
    feed_comment_delete_forbidden: 'Nemáš oprávnění smazat tento komentář.',
    feed_post_edit_forbidden: 'Nemáš oprávnění upravit tento příspěvek.',
    feed_comment_edit_forbidden: 'Nemáš oprávnění upravit tento komentář.',
    feed_comment_text_required: 'Komentář nesmí být prázdný.',
    feed_reply_parent_invalid: 'Neplatný komentář, na který odpovídáš.',
    feed_reply_parent_missing: 'Komentář, na který odpovídáš, neexistuje.',
    feed_reply_depth_exceeded: 'Na odpověď už nelze odpovídat.',
    feed_reply_anchor_invalid: 'Neplatný odkaz na další odpovědi.',
    feed_reply_anchor_missing: 'Odkaz na další odpovědi nebyl nalezen.',
    feed_comment_text_too_long: 'Komentář může mít nejvýše {max} znaků.',
    feed_post_text_too_long: 'Text příspěvku může mít nejvýše {max} znaků.',
    feed_caption_required: 'Volný příspěvek musí mít text nebo fotku.',
    feed_cannot_remove_last_content: 'Příspěvek nesmí zůstat bez textu i bez fotky.',
    feed_invalid_post_type: 'Neplatný typ příspěvku.',
    feed_multiple_shared_sources: 'Sdílet lze jen jeden obsah najednou.',
    feed_free_post_cannot_share: 'Volný příspěvek nemůže sdílet obsah.',
    feed_shared_source_required: 'Chybí sdílený obsah.',
    feed_shared_source_missing: 'Sdílený obsah není dostupný.',
    feed_invalid_tagged_user_ids: 'Seznam označených uživatelů není platný.',
    feed_tag_blocked: 'Tohoto uživatele nelze označit kvůli blokování mezi vámi.',
    feed_tag_limit_reached: 'V jednom příspěvku lze označit nejvýše {max} uživatelů.',
  },
  pl: {
    feed_login_required: 'Logowanie jest wymagane.',
    feed_post_not_found: 'Nie znaleziono posta.',
    feed_comment_not_found: 'Nie znaleziono komentarza.',
    feed_tag_not_found: 'Nie znaleziono oznaczenia.',
    feed_post_delete_forbidden: 'Nie masz uprawnień do usunięcia tego posta.',
    feed_comment_delete_forbidden: 'Nie masz uprawnień do usunięcia tego komentarza.',
    feed_post_edit_forbidden: 'Nie masz uprawnień do edycji tego posta.',
    feed_comment_edit_forbidden: 'Nie masz uprawnień do edycji tego komentarza.',
    feed_comment_text_required: 'Komentarz nie może być pusty.',
    feed_reply_parent_invalid: 'Nieprawidłowy komentarz, na który odpowiadasz.',
    feed_reply_parent_missing: 'Komentarz, na który odpowiadasz, nie istnieje.',
    feed_reply_depth_exceeded: 'Na odpowiedź nie można już odpowiadać.',
    feed_reply_anchor_invalid: 'Nieprawidłowy odnośnik do kolejnych odpowiedzi.',
    feed_reply_anchor_missing: 'Nie znaleziono odnośnika do kolejnych odpowiedzi.',
    feed_comment_text_too_long: 'Komentarz może mieć najwyżej {max} znaków.',
    feed_post_text_too_long: 'Tekst posta może mieć najwyżej {max} znaków.',
    feed_caption_required: 'Swobodny post musi mieć tekst lub zdjęcie.',
    feed_cannot_remove_last_content: 'Post nie może zostać bez tekstu i bez zdjęcia.',
    feed_invalid_post_type: 'Nieprawidłowy typ posta.',
    feed_multiple_shared_sources: 'Można udostępnić tylko jedną treść naraz.',
    feed_free_post_cannot_share: 'Swobodny post nie może udostępniać treści.',
    feed_shared_source_required: 'Brakuje udostępnianej treści.',
    feed_shared_source_missing: 'Udostępniana treść jest niedostępna.',
    feed_invalid_tagged_user_ids: 'Lista oznaczonych użytkowników jest nieprawidłowa.',
    feed_tag_blocked: 'Nie można oznaczyć tego użytkownika z powodu blokady między wami.',
    feed_tag_limit_reached: 'W jednym poście można oznaczyć najwyżej {max} użytkowników.',
  },
  en: {
    feed_login_required: 'You need to log in.',
    feed_post_not_found: 'Post not found.',
    feed_comment_not_found: 'Comment not found.',
    feed_tag_not_found: 'Tag not found.',
    feed_post_delete_forbidden: 'You don\'t have permission to delete this post.',
    feed_comment_delete_forbidden: 'You don\'t have permission to delete this comment.',
    feed_post_edit_forbidden: 'You don\'t have permission to edit this post.',
    feed_comment_edit_forbidden: 'You don\'t have permission to edit this comment.',
    feed_comment_text_required: 'The comment can\'t be empty.',
    feed_reply_parent_invalid: 'Invalid comment to reply to.',
    feed_reply_parent_missing: 'The comment you\'re replying to doesn\'t exist.',
    feed_reply_depth_exceeded: 'You can\'t reply to a reply.',
    feed_reply_anchor_invalid: 'Invalid link to more replies.',
    feed_reply_anchor_missing: 'The link to more replies wasn\'t found.',
    feed_comment_text_too_long: 'The comment can be at most {max} characters long.',
    feed_post_text_too_long: 'The post text can be at most {max} characters long.',
    feed_caption_required: 'A free-form post needs text or a photo.',
    feed_cannot_remove_last_content: 'A post can\'t be left without both text and a photo.',
    feed_invalid_post_type: 'Invalid post type.',
    feed_multiple_shared_sources: 'Only one piece of content can be shared at a time.',
    feed_free_post_cannot_share: 'A free-form post can\'t share content.',
    feed_shared_source_required: 'The content to share is missing.',
    feed_shared_source_missing: 'The shared content isn\'t available.',
    feed_invalid_tagged_user_ids: 'The list of tagged users isn\'t valid.',
    feed_tag_blocked: 'This user can\'t be tagged because of a block between you.',
    feed_tag_limit_reached: 'You can tag at most {max} users in one post.',
  },
  de: {
    feed_login_required: 'Du musst angemeldet sein.',
    feed_post_not_found: 'Beitrag nicht gefunden.',
    feed_comment_not_found: 'Kommentar nicht gefunden.',
    feed_tag_not_found: 'Markierung nicht gefunden.',
    feed_post_delete_forbidden: 'Du bist nicht berechtigt, diesen Beitrag zu löschen.',
    feed_comment_delete_forbidden: 'Du bist nicht berechtigt, diesen Kommentar zu löschen.',
    feed_post_edit_forbidden: 'Du bist nicht berechtigt, diesen Beitrag zu bearbeiten.',
    feed_comment_edit_forbidden: 'Du bist nicht berechtigt, diesen Kommentar zu bearbeiten.',
    feed_comment_text_required: 'Der Kommentar darf nicht leer sein.',
    feed_reply_parent_invalid: 'Ungültiger Kommentar für die Antwort.',
    feed_reply_parent_missing: 'Der Kommentar, auf den du antwortest, existiert nicht.',
    feed_reply_depth_exceeded: 'Auf eine Antwort kann nicht geantwortet werden.',
    feed_reply_anchor_invalid: 'Ungültiger Verweis auf weitere Antworten.',
    feed_reply_anchor_missing: 'Der Verweis auf weitere Antworten wurde nicht gefunden.',
    feed_comment_text_too_long: 'Der Kommentar darf höchstens {max} Zeichen lang sein.',
    feed_post_text_too_long: 'Der Beitragstext darf höchstens {max} Zeichen lang sein.',
    feed_caption_required: 'Ein freier Beitrag braucht Text oder ein Foto.',
    feed_cannot_remove_last_content: 'Ein Beitrag darf nicht ohne Text und ohne Foto bleiben.',
    feed_invalid_post_type: 'Ungültiger Beitragstyp.',
    feed_multiple_shared_sources: 'Es kann nur ein Inhalt auf einmal geteilt werden.',
    feed_free_post_cannot_share: 'Ein freier Beitrag kann keine Inhalte teilen.',
    feed_shared_source_required: 'Der zu teilende Inhalt fehlt.',
    feed_shared_source_missing: 'Der geteilte Inhalt ist nicht verfügbar.',
    feed_invalid_tagged_user_ids: 'Die Liste der markierten Personen ist ungültig.',
    feed_tag_blocked: 'Diese Person kann wegen einer Blockierung zwischen euch nicht markiert werden.',
    feed_tag_limit_reached: 'In einem Beitrag können höchstens {max} Personen markiert werden.',
  },
  hu: {
    feed_login_required: 'A bejelentkezés kötelező.',
    feed_post_not_found: 'A bejegyzés nem található.',
    feed_comment_not_found: 'A hozzászólás nem található.',
    feed_tag_not_found: 'A megjelölés nem található.',
    feed_post_delete_forbidden: 'Nincs jogosultságod ennek a bejegyzésnek a törlésére.',
    feed_comment_delete_forbidden: 'Nincs jogosultságod ennek a hozzászólásnak a törlésére.',
    feed_post_edit_forbidden: 'Nincs jogosultságod ennek a bejegyzésnek a szerkesztésére.',
    feed_comment_edit_forbidden: 'Nincs jogosultságod ennek a hozzászólásnak a szerkesztésére.',
    feed_comment_text_required: 'A hozzászólás nem lehet üres.',
    feed_reply_parent_invalid: 'Érvénytelen hozzászólás a válaszhoz.',
    feed_reply_parent_missing: 'A hozzászólás, amelyre válaszolsz, nem létezik.',
    feed_reply_depth_exceeded: 'Egy válaszra már nem lehet válaszolni.',
    feed_reply_anchor_invalid: 'Érvénytelen hivatkozás a további válaszokra.',
    feed_reply_anchor_missing: 'A további válaszokra mutató hivatkozás nem található.',
    feed_comment_text_too_long: 'A hozzászólás legfeljebb {max} karakter lehet.',
    feed_post_text_too_long: 'A bejegyzés szövege legfeljebb {max} karakter lehet.',
    feed_caption_required: 'A szabad bejegyzésnek tartalmaznia kell szöveget vagy fotót.',
    feed_cannot_remove_last_content: 'A bejegyzés nem maradhat szöveg és fotó nélkül.',
    feed_invalid_post_type: 'Érvénytelen bejegyzéstípus.',
    feed_multiple_shared_sources: 'Egyszerre csak egy tartalom osztható meg.',
    feed_free_post_cannot_share: 'A szabad bejegyzés nem oszthat meg tartalmat.',
    feed_shared_source_required: 'Hiányzik a megosztandó tartalom.',
    feed_shared_source_missing: 'A megosztott tartalom nem érhető el.',
    feed_invalid_tagged_user_ids: 'A megjelölt felhasználók listája érvénytelen.',
    feed_tag_blocked: 'Ez a felhasználó nem jelölhető meg a köztetek lévő letiltás miatt.',
    feed_tag_limit_reached: 'Egy bejegyzésben legfeljebb {max} felhasználó jelölhető meg.',
  },
};

describe('katalógy chybových kódov apiErrors: Nástenka (časť 5B)', () => {
  it('oblasť má 26 kódov bez opakovania a katalóg má spolu aspoň 185 kľúčov', () => {
    expect(KODY_NASTENKY).toHaveLength(26);
    expect(new Set(KODY_NASTENKY).size).toBe(26);
    expect(Object.keys(sk.apiErrors).length).toBeGreaterThanOrEqual(185);
  });

  it.each(JAZYKY)('jazyk %s má preklad každého kódu ako neprázdny text', (jazyk) => {
    for (const kod of KODY_NASTENKY) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      expect({ kod, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jeText: true });
    }
  });

  it.each(JAZYKY)('jazyk %s: zástupný znak {max} majú práve tri kódy a žiadny iný', (jazyk) => {
    for (const kod of KODY_NASTENKY) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      const zastupne = [...text.matchAll(/\{(\w+)\}/g)].map((zhoda) => zhoda[1]);
      expect({ kod, zastupne }).toEqual({ kod, zastupne: KODY_SO_ZNAKOM_MAX.includes(kod) ? ['max'] : [] });
      // Zátvorky mimo zástupného znaku by sa ukázali používateľovi.
      expect(text.replace(/\{max\}/, '')).not.toMatch(/[{}]/);
    }
  });

  it('slovenské znenia sa zhodujú s textami, ktoré posiela server', () => {
    for (const kod of KODY_NASTENKY) {
      expect({ kod, text: sk.apiErrors[kod] }).toEqual({ kod, text: SLOVENSKE_ZNENIA[kod] });
    }
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s má pevné znenie každého kódu', (jazyk) => {
    for (const kod of KODY_NASTENKY) {
      expect({ kod, text: KATALOGY[jazyk].apiErrors[kod] }).toEqual({ kod, text: PREKLADY[jazyk][kod] });
    }
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s: žiadny preklad oblasti nie je totožný so slovenčinou', (jazyk) => {
    const rovnake = KODY_NASTENKY.filter((kod) => KATALOGY[jazyk].apiErrors[kod] === sk.apiErrors[kod]);
    expect(rovnake).toEqual([]);
  });

  it.each(JAZYKY)('jazyk %s: žiadne dva kódy oblasti nemajú rovnaký text, takže sa nezamenia', (jazyk) => {
    const texty = KODY_NASTENKY.map((kod) => KATALOGY[jazyk].apiErrors[kod]);
    expect(new Set(texty).size).toBe(texty.length);
  });
});
